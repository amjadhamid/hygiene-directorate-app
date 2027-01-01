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

function safeFileName(value: string) {
  return value
    .replace(/[^\w.-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 180) || "attachment";
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const koboUrl = Deno.env.get("KOBO_API_URL") || "https://kf.kobotoolbox.org";
  const assetUid = Deno.env.get("KOBO_ASSET_UID") || "aZtRgbTm7dRfYkvtwgj8ZW";
  const koboToken = Deno.env.get("KOBO_API_TOKEN");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!koboToken) return jsonResponse({ error: "KOBO_API_TOKEN is not configured" }, 500);
  if (!supabaseUrl || !serviceRoleKey) return jsonResponse({ error: "Supabase service environment is missing" }, 500);

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  let runId: number | null = null;

  const { data: run, error: runError } = await supabase
    .from("kobo_sync_runs")
    .insert({ asset_uid: assetUid, status: "running" })
    .select("id")
    .single();

  if (runError) return jsonResponse({ error: `Could not start sync run: ${runError.message}` }, 500);
  runId = run.id;

  try {
    await supabase.storage.createBucket("kobo-attachments", {
      public: true,
      fileSizeLimit: "50MB",
    }).catch(() => undefined);

    let nextUrl: string | null =
      `${koboUrl.replace(/\/$/, "")}/api/v2/assets/${encodeURIComponent(assetUid)}/data/?format=json&limit=100`;
    let importedCount = 0;
    let pageCount = 0;

    while (nextUrl && pageCount < 100) {
      const response = await fetch(nextUrl, {
        headers: { Authorization: `Token ${koboToken}`, Accept: "application/json" },
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Kobo API ${response.status}: ${text}`);
      }

      const payload = await response.json();
      const submissions = Array.isArray(payload.results) ? payload.results : [];

      for (const submission of submissions) {
        const submissionId = Number(submission._id);
        const submissionUuid = String(submission._uuid || submission._id);
        const storedAttachments: Array<Record<string, unknown>> = [];

        const attachments = Array.isArray(submission._attachments) ? submission._attachments : [];
        for (const attachment of attachments) {
          const downloadUrl = String(attachment.download_url || "");
          const originalName = String(attachment.filename || attachment.name || "attachment");
          if (!downloadUrl) continue;

          const attachmentResponse = await fetch(downloadUrl, {
            headers: { Authorization: `Token ${koboToken}` },
          });
          if (!attachmentResponse.ok) continue;

          const blob = await attachmentResponse.blob();
          const fileName = safeFileName(originalName);
          const path = `${assetUid}/${submissionUuid}/${fileName}`;
          const contentType = blob.type || String(attachment.mimetype || "application/octet-stream");

          const { error: uploadError } = await supabase.storage
            .from("kobo-attachments")
            .upload(path, blob, { contentType, upsert: true });

          if (!uploadError) {
            const { data: publicUrl } = supabase.storage
              .from("kobo-attachments")
              .getPublicUrl(path);
            storedAttachments.push({
              name: originalName,
              mimetype: contentType,
              url: publicUrl.publicUrl,
              path,
            });
          }
        }

        const cleanSubmission = {
          id: submissionId,
          submission_uuid: submissionUuid,
          asset_uid: assetUid,
          submitted_at: submission._submission_time || submission.end || submission.start || null,
          data: submission,
          attachments: storedAttachments,
          synced_at: new Date().toISOString(),
        };

        const { error: upsertError } = await supabase
          .from("kobo_submissions")
          .upsert(cleanSubmission, { onConflict: "id" });

        if (upsertError) throw upsertError;
        importedCount++;
      }

      nextUrl = payload.next ? String(payload.next) : null;
      pageCount++;
    }

    await supabase
      .from("kobo_sync_runs")
      .update({
        finished_at: new Date().toISOString(),
        imported_count: importedCount,
        status: "success",
      })
      .eq("id", runId);

    return jsonResponse({ success: true, assetUid, importedCount });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await supabase
      .from("kobo_sync_runs")
      .update({
        finished_at: new Date().toISOString(),
        status: "error",
        error: message,
      })
      .eq("id", runId);
    return jsonResponse({ success: false, error: message }, 500);
  }
});
