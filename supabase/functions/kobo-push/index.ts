import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function escapeXml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function safeFileName(value: string) {
  return value.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 180) || "attachment.jpg";
}

function groupName(department: string) {
  const map: Record<string, string> = {
    diwan_docs: "grp_diwan_docs",
    diwan: "grp_diwan",
    hr: "grp_hr",
    fleet: "grp_fleet",
    hygiene: "grp_hygiene",
    fleet_repair: "grp_fleet_repair",
    warehouse: "grp_warehouse",
  };
  return map[department] || `grp_${department}`;
}

function xmlScalar(key: string, value: unknown) {
  if (value === null || value === undefined || value === "") return "";
  if (Array.isArray(value)) {
    return `<${key}>${escapeXml(value.join(" "))}</${key}>`;
  }
  if (typeof value === "object") return "";
  return `<${key}>${escapeXml(value)}</${key}>`;
}

function buildRepeatItems(items: unknown[]) {
  return items.map((item) => {
    if (!item || typeof item !== "object") return "<wh_items/>";
    const record = item as Record<string, unknown>;
    return `<wh_items>${Object.entries(record).map(([key, value]) =>
      xmlScalar(key, value),
    ).join("")}</wh_items>`;
  }).join("");
}

function buildGroupXml(department: string, data: Record<string, unknown>) {
  const name = groupName(department);
  if (department === "warehouse" && Array.isArray(data.wh_items)) {
    const scalarEntries = Object.entries(data).filter(([key]) => key !== "wh_items");
    const scalarXml = scalarEntries.map(([key, value]) => xmlScalar(key, value)).join("");
    return `<${name}>${scalarXml}${buildRepeatItems(data.wh_items as unknown[])}${data.wh_doc ? "" : ""}</${name}>`;
  }
  const fieldsXml = Object.entries(data).map(([key, value]) => xmlScalar(key, value)).join("");
  return `<${name}>${fieldsXml}</${name}>`;
}

async function fetchImage(value: string) {
  const response = await fetch(value);
  if (!response.ok) return null;
  return await response.blob();
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const koboUrl = Deno.env.get("KOBO_API_URL") || "https://kf.kobotoolbox.org";
  const assetUidForRequest = Deno.env.get("KOBO_ASSET_UID") || "aZtRgbTm7dRfYkvtwgj8ZW";
  const formId = Deno.env.get("KOBO_FORM_ID") || "diwan_hr_archive_2026_v4";
  const koboToken = Deno.env.get("KOBO_API_TOKEN");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!koboToken) return jsonResponse({ error: "KOBO_API_TOKEN is not configured" }, 500);
  if (!supabaseUrl || !serviceRoleKey) return jsonResponse({ error: "Supabase service environment is missing" }, 500);

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const { data: queueRows, error: queueError } = await supabase
    .from("kobo_push_queue")
    .select("id,record_id,kobo_submission_uuid")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(50);

  if (queueError) return jsonResponse({ error: queueError.message }, 500);

  let sent = 0;
  const results: Array<Record<string, unknown>> = [];
  let koboUsername = "amjadhamid";
  try {
    const assetResponse = await fetch(
      `${koboUrl.replace(/\/$/, "")}/api/v2/assets/${encodeURIComponent(assetUidForRequest)}/`,
      { headers: { Authorization: `Token ${koboToken}`, Accept: "application/json" } },
    );
    if (assetResponse.ok) {
      const asset = await assetResponse.json();
      const ownerUsername =
        asset.owner__username ||
        asset.owner?.username ||
        asset.owner?.name ||
        (typeof asset.owner === "string" ? asset.owner.match(/\/([^/]+)\/?$/)?.[1] : null);
      if (ownerUsername) koboUsername = String(ownerUsername);
    }
  } catch (_) {
    // Keep the default username fallback.
  }

  for (const queue of queueRows || []) {
    await supabase
      .from("kobo_push_queue")
      .update({ attempts: 1, status: "sending" })
      .eq("id", queue.id);

    const { data: record, error: recordError } = await supabase
      .from("records")
      .select("id,department,subtype,entered_by,data")
      .eq("id", queue.record_id)
      .single();

    if (recordError || !record) {
      await supabase
        .from("kobo_push_queue")
        .update({ status: "error", last_error: recordError?.message || "Record not found" })
        .eq("id", queue.id);
      continue;
    }

    const data = (record.data || {}) as Record<string, unknown>;
    const instanceUuid = queue.kobo_submission_uuid || `uuid:${crypto.randomUUID()}`;
    const form = new FormData();
    const mediaNames: string[] = [];
    const dataForXml: Record<string, unknown> = { ...data };
    for (const [key, value] of Object.entries(data)) {
      if (typeof value !== "string") continue;
      if (!value.startsWith("data:image") && !value.startsWith("http://") && !value.startsWith("https://")) continue;
      if (!value.startsWith("data:image") && !value.includes("supabase")) continue;

      const blob = value.startsWith("data:")
        ? await (await fetch(value)).blob()
        : await fetchImage(value);
      if (!blob) continue;
      const fileName = safeFileName(`${record.id}_${key}.${blob.type.includes("png") ? "png" : "jpg"}`);
      form.append(fileName, blob, fileName);
      mediaNames.push(fileName);
      dataForXml[key] = fileName;
    }

    const groupXml = buildGroupXml(record.department, dataForXml);
    const xml = `<?xml version="1.0"?>
<${formId} id="${escapeXml(formId)}">
  <department>${escapeXml(record.department)}</department>
  <auth_ok>yes</auth_ok>
  ${groupXml}
  <meta><instanceID>${escapeXml(instanceUuid)}</instanceID></meta>
</${formId}>`;
    form.append("xml_submission_file", new Blob([xml], { type: "text/xml" }), "submission.xml");

    const submissionUrls = [
      `${koboUrl.replace(/\/$/, "")}/${encodeURIComponent(koboUsername)}/submission`,
      `https://kc.kobotoolbox.org/${encodeURIComponent(koboUsername)}/submission`,
      `https://kc.kobotoolbox.org/${encodeURIComponent(koboUsername)}/bulk-submission-form`,
      `${koboUrl.replace(/\/$/, "")}/api/v2/assets/${encodeURIComponent(assetUidForRequest)}/data/`,
      `${koboUrl.replace(/\/$/, "")}/api/v2/assets/${encodeURIComponent(assetUidForRequest)}/submission`,
    ];

    let response: Response | null = null;
    let lastResponseText = "";
    for (const submissionUrl of submissionUrls) {
      const candidateForm = new FormData();
      for (const [name, value] of form.entries()) {
        candidateForm.append(name, value);
      }
      const candidate = await fetch(submissionUrl, {
        method: "POST",
        headers: { Authorization: `Token ${koboToken}` },
        body: candidateForm,
      });
      lastResponseText = await candidate.text();
      if (candidate.ok || candidate.status === 201 || candidate.status === 202) {
        response = candidate;
        break;
      }
      if (candidate.status !== 404 && candidate.status !== 410) {
        response = candidate;
        break;
      }
    }

    if (!response) {
      response = new Response(lastResponseText, { status: 404 });
    }

    const responseText = await response.text();
    if (!response.ok) {
      await supabase
        .from("kobo_push_queue")
        .update({
          status: "error",
          attempts: 1,
          last_error: `${response.status}: ${responseText}`,
        })
        .eq("id", queue.id);
      results.push({
        recordId: queue.record_id,
        success: false,
        status: response.status,
        ownerUsername: koboUsername,
        submissionUrls,
        response: lastResponseText.slice(0, 500),
      });
      continue;
    }

    await supabase
      .from("kobo_push_queue")
      .update({
        status: "sent",
        sent_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("id", queue.id);
    sent++;
    results.push({
      recordId: queue.record_id,
      success: true,
      mediaCount: mediaNames.length,
      ownerUsername: koboUsername,
      submissionUrls,
    });
  }

  return jsonResponse({ success: true, sent, results });
});
