/* نظام الإدخال والأرشفة الإلكترونية - مديرية النظافة
 * متوافق بالكامل مع نموذج KoboToolbox: diwan_hr_archive_2026_v4
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'hygiene_dir_archive_records_v1';
  const SETTINGS_KEY = 'hygiene_dir_kobo_settings_v1';
  const MAX_IMAGE_DIM = 2048;

  const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const ARABIC_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  // ====== State ======
  const state = {
    records: [],
    activeTab: 'dashboard',
    recordsView: 'table', // 'table' | 'cards'
    auth: {
      department: '',
      employee: '',
      pin: '',
      ok: false
    },
    editingId: null,
    formData: {},
    pendingImport: null,
    activeDetailRecord: null,
    deferredInstallPrompt: null,
    showDemoHints: true,
    supabase: null,
    supabaseReady: false,
    realtimeSyncTimer: null,
    lastKoboSubmissionId: null
  };

  // ====== Utility Helpers ======
  const $ = (id) => document.getElementById(id);
  const esc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const xmlEsc = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function toArabicDigits(str) {
    return String(str ?? '').replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
  }

  function isArabicDigitsOnly(str) {
    return /^[٠-٩]+$/.test(String(str ?? '').trim());
  }

  function isHourCounter(str) {
    return /^[0-9]{1,5}:[0-5][0-9]$/.test(String(str ?? '').trim());
  }

  function parseDateUTC(dateStr) {
    if (!dateStr) return null;
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  }

  function dayDiffInclusive(startStr, endStr) {
    const a = parseDateUTC(startStr);
    const b = parseDateUTC(endStr);
    if (a === null || b === null) return null;
    return Math.round((b - a) / 86400000) + 1;
  }

  function getArabicDayName(dateStr) {
    const parts = (dateStr || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return '';
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return ARABIC_DAYS[d.getDay()] || '';
  }

  function formatNumber(n) {
    if (n === '' || n === null || n === undefined || isNaN(Number(n))) return '';
    return Number(n).toLocaleString('en-US');
  }

  function getChoiceLabel(listName, value) {
    if (value === undefined || value === null || value === '') return '';
    const list = window.KOBO_CHOICES[listName] || [];
    const found = list.find((c) => c.name === String(value));
    return found ? found.label : String(value);
  }

  function getMultiLabels(listName, values) {
    if (!Array.isArray(values) || values.length === 0) return '';
    return values.map((v) => getChoiceLabel(listName, v)).join('، ');
  }

  function getDeptMeta(dept) {
    return window.KOBO_CHOICES.dept_list.find((d) => d.name === dept) || {
      name: dept, label: dept, short: dept, color: '#0f766e'
    };
  }

  function getSubtypeLabel(record) {
    if (record.source === 'kobo') {
      if (record.department === 'diwan_docs') return 'توثيق المراسلات مع الديوان — من Kobo';
      if (record.department === 'diwan') return `${getChoiceLabel('diwan_type_list', record.subtype || record.data?.diwan_record_type)} — من Kobo`;
      if (record.department === 'hr') return `${getChoiceLabel('hr_type_list', record.subtype || record.data?.hr_record_type)} — من Kobo`;
      if (record.department === 'hygiene') return `${getChoiceLabel('hygiene_type_list', record.subtype || record.data?.hygiene_record_type)} — من Kobo`;
      if (record.department === 'fleet') return 'حركة الآليات اليومي — من Kobo';
      if (record.department === 'fleet_repair') return 'إصلاح الآليات — من Kobo';
      if (record.department === 'warehouse') return 'قسم المستودع — من Kobo';
    }
    if (record.department === 'diwan_docs') return 'توثيق المراسلات مع الديوان';
    if (record.department === 'fleet') return 'حركة الآليات اليومي';
    if (record.department === 'fleet_repair') return 'إصلاح الآليات';
    if (record.department === 'warehouse') return 'قسم المستودع';
    if (record.department === 'diwan') return getChoiceLabel('diwan_type_list', record.subtype || record.data?.diwan_record_type);
    if (record.department === 'hr') return getChoiceLabel('hr_type_list', record.subtype || record.data?.hr_record_type);
    if (record.department === 'hygiene') return getChoiceLabel('hygiene_type_list', record.subtype || record.data?.hygiene_record_type);
    return record.subtype || '';
  }

  function getVehiclePlate(code) {
    const v = window.KOBO_CHOICES.vehicle_list.find((x) => x.name === code);
    return v ? v.plate : '';
  }

  function genId() {
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `REC-${stamp}-${rand}`;
  }

  function showToast(msg, type = 'info') {
    const container = $('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️';
    el.innerHTML = `<span>${icon}</span><span>${esc(msg)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(10px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  // ====== Persistence ======
  function initSupabase() {
    const cfg = window.SUPABASE_CONFIG || {};
    if (!cfg.url || !cfg.publishableKey || !window.supabase) return false;
    try {
      state.supabase = window.supabase.createClient(cfg.url, cfg.publishableKey);
      state.supabaseReady = true;
      return true;
    } catch (err) {
      console.warn('Supabase initialization failed:', err);
      return false;
    }
  }

  async function fetchRemoteRecords() {
    if (!state.supabaseReady) return [];
    const { data, error } = await state.supabase
      .from('records')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) {
      console.warn('Could not fetch remote records:', error);
    }
    const appRecords = (data || []).map((row) => ({
      id: row.id,
      isSample: Boolean(row.is_sample),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      department: row.department,
      subtype: row.subtype,
      enteredBy: row.entered_by,
      data: row.data || {}
    }));

    const { data: koboRows, error: koboError } = await state.supabase
      .from('kobo_submissions')
      .select('*')
      .order('submitted_at', { ascending: false });
    if (koboError) {
      console.warn('Could not fetch Kobo submissions:', koboError);
      return appRecords;
    }

    const koboRecords = (koboRows || []).map((row) => {
      const source = row.data || {};
      const department = String(source.department || 'diwan_docs');
      const normalized = {};
      Object.entries(source).forEach(([key, value]) => {
        if (key.includes('/')) {
          const leaf = key.split('/').pop();
          normalized[leaf] = value;
        } else {
          normalized[key] = value;
        }
      });

      if (department === 'diwan_docs') {
        normalized.doc_book_num = normalized.doc_book_num ?? source['grp_diwan_docs/doc_book_num'] ?? '';
        normalized.doc_delivery_date = normalized.doc_delivery_date ?? source['grp_diwan_docs/doc_delivery_date'] ?? '';
        normalized.doc_recipient_name = normalized.doc_recipient_name ?? source['grp_diwan_docs/doc_recipient_name'] ?? '';
        normalized.doc_dept_book_num = normalized.doc_dept_book_num ?? source['grp_diwan_docs/doc_dept_book_num'] ?? '';
      }
      const subtype = normalized.diwan_record_type || department;
      return {
        id: `KOBO-${row.submission_uuid || row.id}`,
        isSample: false,
        source: 'kobo',
        createdAt: row.submitted_at || row.synced_at,
        updatedAt: row.synced_at || row.submitted_at,
        department,
        subtype,
        enteredBy: source.select_one_am9ho97 || source.entered_by || '',
        data: normalized
      };
    });

    const combined = [...koboRecords, ...appRecords];
    const unique = new Map();
    combined.forEach((record) => unique.set(record.id, record));
    return Array.from(unique.values());
  }

  async function loadRecords() {
    initSupabase();
    startRealtimeSync();
    const remoteRecords = await fetchRemoteRecords();
    if (remoteRecords.length > 0) {
      const remoteIds = new Set(remoteRecords.map((r) => r.id));
      const localOnly = state.records.filter((r) => r && r.isSample !== true && !remoteIds.has(r.id));
      state.records = [...remoteRecords, ...localOnly];
      saveRecords();
      await syncLocalRecordsToSupabase();
      return;
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          state.records = parsed;
          await syncLocalRecordsToSupabase();
          return;
        }
      }
    } catch (err) {
      console.warn('Error loading records:', err);
    }
    // أول تشغيل: تحميل الأمثلة التجريبية تلقائياً ليرى المستخدم شكل التطبيق فوراً
    state.records = JSON.parse(JSON.stringify(window.SAMPLE_RECORDS || []));
    saveRecords();
  }

  async function refreshKoboRecords() {
  if (!state.supabaseReady) return;
  const remoteRecords = await fetchRemoteRecords();
  if (!Array.isArray(remoteRecords) || remoteRecords.length === 0) return;
  const remoteIds = remoteRecords.map((r) => r.id).join('|');
  const currentIds = state.records.map((r) => r.id).join('|');
  if (remoteIds === currentIds) return;
  const remoteIdsSet = new Set(remoteRecords.map((r) => r.id));
  const localOnly = state.records.filter((r) =>
    r && r.isSample !== true && r.source !== 'kobo' && !remoteIdsSet.has(r.id)
  );
  state.records = [...remoteRecords, ...localOnly];
  saveRecords();
  renderDashboard();
  renderRecords();
  }

  function startRealtimeSync() {
  if (!state.supabaseReady) return;

  const channel = state.supabase
    .channel('hygiene-kobo-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'kobo_submissions' }, refreshKoboRecords)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, refreshKoboRecords)
    .subscribe();

  state.realtimeSyncTimer = setInterval(refreshKoboRecords, 30000);
  }

  function saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
    } catch (err) {
      showToast('تنبيه: مساحة التخزين في المتصفح ممتلئة! يُنصح بتنزيل نسخة JSON احتياطية وتقليل حجم الصور المرفقة.', 'warning');
    }
    updateNavBadge();
    if (state.supabaseReady) {
      clearTimeout(window.__supabaseSyncTimer);
      window.__supabaseSyncTimer = setTimeout(() => syncLocalRecordsToSupabase(), 250);
    }
  }

  async function uploadRecordImage(recordId, fieldName, dataUrl) {
    if (!state.supabaseReady || !String(dataUrl).startsWith('data:image')) return dataUrl;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const extension = blob.type.includes('png') ? 'png' : 'jpg';
      const path = `${recordId}/${fieldName}-${Date.now()}.${extension}`;
      const { error } = await state.supabase.storage
        .from('record-images')
        .upload(path, blob, { contentType: blob.type, upsert: true });
      if (error) throw error;
      const { data } = state.supabase.storage.from('record-images').getPublicUrl(path);
      return data.publicUrl;
    } catch (err) {
      console.warn(`Could not upload image ${fieldName}:`, err);
      showToast('تعذر رفع الصورة إلى قاعدة البيانات. سيتم الاحتفاظ بها في المتصفح مؤقتاً.', 'warning');
      return dataUrl;
    }
  }

  async function prepareRecordDataImages(recordId, value, keyName = 'image') {
    if (typeof value === 'string') {
      return String(value).startsWith('data:image')
        ? uploadRecordImage(recordId, keyName, value)
        : value;
    }
    if (Array.isArray(value)) {
      const result = [];
      for (let i = 0; i < value.length; i++) {
        result[i] = await prepareRecordDataImages(recordId, value[i], `${keyName}_${i}`);
      }
      return result;
    }
    if (value && typeof value === 'object') {
      const result = {};
      for (const [key, child] of Object.entries(value)) {
        result[key] = await prepareRecordDataImages(recordId, child, key);
      }
      return result;
    }
    return value;
  }

  async function syncRecordToSupabase(record) {
    if (!state.supabaseReady || !record || record.isSample || record.source === 'kobo') return;
    const data = await prepareRecordDataImages(record.id, record.data || {}, 'image');
    const remoteRecord = {
      id: record.id,
      is_sample: false,
      created_at: record.createdAt,
      updated_at: record.updatedAt,
      department: record.department,
      subtype: record.subtype || record.department,
      entered_by: record.enteredBy,
      data
    };
    const { error } = await state.supabase.from('records').upsert(remoteRecord, { onConflict: 'id' });
    if (error) {
      console.warn('Could not sync record:', error);
      showToast('تعذر مزامنة السجل مع قاعدة البيانات.', 'warning');
      return;
    }
    const index = state.records.findIndex((r) => r.id === record.id);
    if (index >= 0) {
      state.records[index] = { ...record, data, updatedAt: record.updatedAt };
    }
  }

  async function syncLocalRecordsToSupabase() {
    if (!state.supabaseReady) return;
    for (const record of [...state.records]) {
      if (record && !record.isSample) await syncRecordToSupabase(record);
    }
  }

  async function deleteRemoteRecord(recordId) {
    if (!state.supabaseReady) return;
    const { error } = await state.supabase.from('records').delete().eq('id', recordId);
    if (error) console.warn('Could not delete remote record:', error);
  }

  function updateNavBadge() {
    $('navRecordCount').textContent = state.records.length;
    const ioBadge = $('ioTotalBadge');
    if (ioBadge) ioBadge.textContent = `إجمالي السجلات: ${state.records.length}`;
  }

  function loadKoboSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if ($('koboServerUrl')) $('koboServerUrl').value = s.serverUrl || '';
        if ($('koboAssetId')) $('koboAssetId').value = s.assetId || '';
      }
    } catch (e) {}
  }

  // ====== Navigation ======
  window.switchTab = function (tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.view-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });
    if (tabName === 'dashboard') renderDashboard();
    if (tabName === 'records') renderRecords();
    if (tabName === 'io') updateNavBadge();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.openDeptForm = function (dept, subtype) {
    state.editingId = null;
    $('editingBanner').classList.add('hidden');
    // اختيار مستخدم لديه صلاحية للوصول السريع إن لم يكن هناك دخول مفعل
    if (state.auth.department !== dept || !state.auth.ok) {
      const candidate = window.KOBO_CHOICES.lx9ad87.find((e) => e.allowed_depts.includes(dept));
      state.auth.department = dept;
      if (candidate) {
        state.auth.employee = candidate.name;
        state.auth.pin = candidate.pin;
      }
      syncAuthInputs();
      checkAuth();
    }
    if (subtype) {
      if (dept === 'diwan') state.formData.diwan_record_type = subtype;
      if (dept === 'hr') state.formData.hr_record_type = subtype;
      if (dept === 'hygiene') state.formData.hygiene_record_type = subtype;
      renderDynamicForm();
    }
    switchTab('form');
  };

  // ====== Record Display Extraction Helpers ======
  function getRecordDate(r) {
    const d = r.data || {};
    return (
      d.doc_delivery_date ||
      d.out_date ||
      d.in_receive_date ||
      d.int_mgr_date ||
      d.admin_leave_start ||
      d.hourly_leave_date ||
      d.mission_date ||
      d.fleet_date ||
      d.worker_book_date ||
      d.grant_book_date ||
      d.gov_out_date ||
      d.containers_book_date ||
      d.boq_book_date ||
      d.repair_date ||
      d.wh_date ||
      (r.createdAt || '').slice(0, 10)
    );
  }

  function getRecordRef(r) {
    const d = r.data || {};
    if (r.department === 'diwan_docs') return d.doc_book_num || '—';
    if (r.subtype === 'out') return d.out_serial_num || '—';
    if (r.subtype === 'in') return d.in_directorate_num || '—';
    if (r.subtype === 'internal_mgr') return d.int_mgr_num || '—';
    if (r.department === 'fleet') return d.fleet_vehicle_num || getVehiclePlate(d.fleet_vehicle) || '—';
    if (r.subtype === 'worker_hiring') return d.worker_book_num || '—';
    if (r.subtype === 'financial_grant') return d.grant_book_num || '—';
    if (r.subtype === 'gov_out_processed') return d.gov_out_serial_num || '—';
    if (r.subtype === 'containers_need') return d.containers_book_num || '—';
    if (r.subtype === 'est_boq') return d.boq_book_num || '—';
    if (r.department === 'hr') return r.subtype === 'hourly_leave' ? `${d.hourly_leave_hours || 0} ساعة` : (d.admin_leave_days ? `${d.admin_leave_days} يوم` : '—');
    if (r.department === 'fleet_repair') return d.repair_vehicle ? getChoiceLabel('vehicle_list', d.repair_vehicle) : '—';
    if (r.department === 'warehouse') return d.wh_move ? getChoiceLabel('wh_move_list', d.wh_move) : '—';
    return '—';
  }

  function getRecordSummary(r) {
    const d = r.data || {};
    if (r.department === 'diwan_docs') {
      return `المستلم: ${d.doc_recipient_name || '—'}${d.doc_dept_book_num ? ' | رقم القسم: ' + d.doc_dept_book_num : ''}`;
    }
    if (r.subtype === 'out') return d.out_subject || '';
    if (r.subtype === 'in') return d.in_subject || '';
    if (r.subtype === 'internal_mgr') return `${getChoiceLabel('internal_mgr_type_list', d.int_mgr_type)}: ${d.int_mgr_content || ''}`;
    if (r.department === 'hr') {
      const emp = d.emp_name === 'other_emp' ? d.emp_other_name : getChoiceLabel('emp_list', d.emp_name);
      if (r.subtype === 'admin_leave') return `${emp} — إجازة ${getChoiceLabel('leave_type_list', d.leave_type)} (${d.admin_leave_days || '?'} يوم)`;
      if (r.subtype === 'hourly_leave') return `${emp} — إجازة ساعية (${d.hourly_leave_hours || 0} ساعة)`;
      if (r.subtype === 'daily_mission') return `${emp} — مهمة إلى: ${d.mission_destination || '—'}`;
    }
    if (r.department === 'fleet') {
      const veh = getChoiceLabel('vehicle_list', d.fleet_vehicle);
      const drv = d.fleet_driver === 'other_driver' ? d.fleet_driver_other : getChoiceLabel('driver_list', d.fleet_driver);
      return `${veh} (${drv}) — مسافة ${d.fleet_distance_km || 0} كم | وقود ${d.fleet_fuel_qty || 0} لتر`;
    }
    if (r.subtype === 'worker_hiring') return d.worker_book_content || '';
    if (r.subtype === 'financial_grant') return `${d.grant_beneficiary_unit || ''} — ${formatNumber(d.grant_amount_syp)} ل.س | ${d.grant_book_content || ''}`;
    if (r.subtype === 'gov_out_processed') return d.gov_out_subject || '';
    if (r.subtype === 'containers_need') return `${d.containers_beneficiary_unit || ''} — ${d.containers_needed_count || 0} حاوية | ${d.containers_book_content || ''}`;
    if (r.subtype === 'est_boq') return `${d.boq_beneficiary_unit || ''}${d.boq_value_syp ? ' — ' + formatNumber(d.boq_value_syp) + ' ل.س' : ''} | ${d.boq_book_content || ''}`;
    if (r.department === 'fleet_repair') {
      if (d.repair_request_type === 'maintenance') return `${getChoiceLabel('repair_cat_list', d.repair_category)} — ${d.repair_description || d.repair_fault_other || ''}`;
      return `غيار زيت ${getChoiceLabel('oil_kind_list', d.oil_kind)} — ${d.oil_qty || 0} لتر`;
    }
    if (r.department === 'warehouse') {
      const items = Array.isArray(d.wh_items) ? d.wh_items.map((item) => {
        const name = item.wh_item === 'other' ? item.wh_item_other : getChoiceLabel('wh_item_list', item.wh_item);
        return `${name || 'مادة'} (${item.wh_qty || 0} ${getChoiceLabel('wh_unit_list', item.wh_unit)})`;
      }) : [];
      return items.join(' | ');
    }
    return '';
  }

  function getRecordStatusInfo(r) {
    const d = r.data || {};
    let code = '';
    if (r.subtype === 'in') code = d.in_process_status;
    else if (r.department === 'fleet') code = d.fleet_tech_status;
    else if (r.subtype === 'worker_hiring') code = d.worker_approval_status;
    else if (r.subtype === 'financial_grant') code = d.grant_approval_status;
    else if (r.subtype === 'containers_need') code = d.containers_approval_status;
    else if (r.subtype === 'est_boq') code = d.boq_approval_status;

    const map = {
      approved: { code, label: 'موافق عليه', cls: 'badge-success' },
      pending: { code, label: 'قيد الدراسة', cls: 'badge-warning' },
      rejected: { code, label: 'مرفوض', cls: 'badge-danger' },
      in_progress: { code, label: 'أُرسل للقسم المعني', cls: 'badge-info' },
      processed: { code, label: 'حفظ', cls: 'badge-teal' },
      good: { code, label: 'جيدة', cls: 'badge-success' },
      needs_maint: { code, label: 'بحاجة صيانة', cls: 'badge-warning' },
      out_of_service: { code, label: 'معطلة', cls: 'badge-danger' }
    };
    return map[code] || { code: '', label: 'مؤرشف', cls: 'badge-gray' };
  }

  function getRecordImage(r) {
    const d = r.data || {};
    return d.image_ao1xr29 || d.image_oy8os80 || d.int_mgr_image || d.leave_doc_image || d.gov_out_image || d.wh_doc || '';
  }

  function resolveRegionUnit(data, key, regionKey) {
    const regionCode = data[regionKey];
    if (!regionCode) return { region: '', unit: '' };
    const region = getChoiceLabel('cn5qu29', regionCode);
    const fieldName = window.REGION_FIELD_SUFFIX_MAP[key]?.[regionCode];
    const listName = window.REGION_UNIT_LIST_MAP[regionCode];
    const unitCode = fieldName ? data[fieldName] : '';
    const unit = unitCode && listName ? getChoiceLabel(listName, unitCode) : '';
    return { region, unit };
  }

  // ====== Dashboard ======
  function renderDashboard() {
    const recs = state.records;
    const total = recs.length;
    const pendingCount = recs.filter((r) => {
      const s = getRecordStatusInfo(r).code;
      return s === 'pending' || s === 'in_progress' || s === 'needs_maint';
    }).length;
    const totalGrants = recs.reduce((acc, r) => r.subtype === 'financial_grant' ? acc + (Number(r.data?.grant_amount_syp) || 0) : acc, 0);
    const totalBoq = recs.reduce((acc, r) => r.subtype === 'est_boq' ? acc + (Number(r.data?.boq_value_syp) || 0) : acc, 0);
    const totalContainers = recs.reduce((acc, r) => r.subtype === 'containers_need' ? acc + (Number(r.data?.containers_needed_count) || 0) : acc, 0);
    const totalKm = recs.reduce((acc, r) => r.department === 'fleet' ? acc + (Number(r.data?.fleet_distance_km) || 0) : acc, 0);
    const totalFuel = recs.reduce((acc, r) => r.department === 'fleet' ? acc + (Number(r.data?.fleet_fuel_qty) || 0) : acc, 0);
    const totalAttachments = recs.filter((r) => !!getRecordImage(r)).length;

    $('kpiGrid').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#ccfbf1;color:#0f766e;">🗂️</div>
        <div>
          <div class="kpi-label">إجمالي المعاملات المؤرشفة</div>
          <div class="kpi-value">${total}</div>
          <div class="kpi-sub">${totalAttachments} منها مرفقة بصورة</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#fef3c7;color:#b45309;">⏳</div>
        <div>
          <div class="kpi-label">قيد المتابعة / الصيانة</div>
          <div class="kpi-value">${pendingCount}</div>
          <div class="kpi-sub">بانتظار موافقة أو معالجة</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#dcfce7;color:#15803d;">🗑️</div>
        <div>
          <div class="kpi-label">إجمالي الحاويات المطلوبة</div>
          <div class="kpi-value">${formatNumber(totalContainers)}</div>
          <div class="kpi-sub">من طلبات قسم النظافة</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#e0f2fe;color:#0369a1;">🚛</div>
        <div>
          <div class="kpi-label">المسافة / المحروقات</div>
          <div class="kpi-value">${formatNumber(Math.round(totalKm))} <span style="font-size:0.85rem;font-weight:700;">كم</span></div>
          <div class="kpi-sub">إجمالي الوقود: ${formatNumber(Math.round(totalFuel * 10) / 10)} لتر</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="background:#ede9fe;color:#6d28d9;">💰</div>
        <div>
          <div class="kpi-label">الإعانات والكشوف التقديرية</div>
          <div class="kpi-value" style="font-size:1.18rem;">${formatNumber(totalGrants + totalBoq)}</div>
          <div class="kpi-sub">ليرة سورية جديدة</div>
        </div>
      </div>
    `;

    const deptDescs = {
      diwan_docs: 'توثيق تسليم الكتب للأقسام المعنية مع أرقام القسم واسم المستلم.',
      diwan: 'سجلات الصادر والوارد ومراسلات المدير الداخلية مع المرفقات.',
      hr: 'طلبات الإجازات الإدارية والساعية وسجل المهمات اليومية.',
      fleet: 'تتبع العدادات والساعات والمحروقات والمعايرة اليومية للآليات.',
      hygiene: 'تعيين العمال، الإعانات، صادر المحافظة، الحاويات، والكشوف التقديرية.',
      fleet_repair: 'طلبات الصيانة وغيارات الزيت الخاصة بالآليات.',
      warehouse: 'إدخال وإخراج المواد، المواد المكتبية والأصول والمستلزمات.'
    };

    $('deptGrid').innerHTML = window.KOBO_CHOICES.dept_list.map((d) => {
      const count = recs.filter((r) => r.department === d.name).length;
      return `
        <button type="button" class="dept-tile" style="--tile-color:${d.color}" onclick="openDeptForm('${d.name}')">
          <div class="dept-tile-head">
            <span class="dept-tile-title">${esc(d.short)}</span>
            <span class="dept-tile-count">${count}</span>
          </div>
          <div class="dept-tile-desc">${esc(deptDescs[d.name] || '')}</div>
          <div class="dept-tile-foot">
            <span>إضافة معاملة جديدة</span>
            <span>←</span>
          </div>
        </button>
      `;
    }).join('');

    const recent = [...recs].sort((a, b) => (getRecordDate(b) || '').localeCompare(getRecordDate(a) || '') || (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 7);
    if (recent.length === 0) {
      $('recentList').innerHTML = `<div class="empty-state"><div class="empty-icon">📭</div><div>لا توجد معاملات بعد. ابدأ بإضافة معاملة جديدة!</div></div>`;
    } else {
      $('recentList').innerHTML = recent.map((r) => {
        const dm = getDeptMeta(r.department);
        const st = getRecordStatusInfo(r);
        return `
          <div class="recent-item" onclick="openDetailModal('${esc(r.id)}')">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="badge" style="background:${dm.color}18;color:${dm.color};">${esc(dm.short)}</span>
                <strong style="font-size:0.9rem;">${esc(getSubtypeLabel(r))}</strong>
                <span class="text-sm text-muted">(${esc(getRecordRef(r))})</span>
              </div>
              <div class="text-sm text-muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">
                ${esc(getRecordSummary(r))}
              </div>
            </div>
            <div style="text-align:left;flex-shrink:0;">
              <div class="text-sm" style="font-weight:700;color:var(--text-muted);">${esc(getRecordDate(r))}</div>
              <span class="badge ${st.cls}" style="margin-top:3px;">${esc(st.label)}</span>
            </div>
          </div>
        `;
      }).join('');
    }

    const totalForBar = Math.max(total, 1);
    const unpaidDays = recs.reduce((acc, r) => r.subtype === 'admin_leave' && r.data?.leave_type === 'unpaid' ? acc + (Number(r.data?.admin_leave_days) || 0) : acc, 0);
    const totalTrips = recs.reduce((acc, r) => r.department === 'fleet' ? acc + (Number(r.data?.fleet_trips_count) || 0) : acc, 0);

    $('statsBreakdown').innerHTML = window.KOBO_CHOICES.dept_list.map((d) => {
      const count = recs.filter((r) => r.department === d.name).length;
      const pct = Math.round((count / totalForBar) * 100);
      return `
        <div class="bar-row">
          <div class="bar-head">
            <span>${esc(d.short)}</span>
            <span>${count} (${pct}%)</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct}%;background:${d.color};"></div>
          </div>
        </div>
      `;
    }).join('') + `
      <div style="margin-top:16px;padding-top:14px;border-top:1px dashed var(--border);display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:0.84rem;">
        <div class="detail-item">
          <div class="detail-label">إجمالي النقلات (آليات)</div>
          <div class="detail-value">${totalTrips} نقلة</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">أيام حسم (بلا أجر)</div>
          <div class="detail-value">${unpaidDays} يوم</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">مجموع الإعانات</div>
          <div class="detail-value">${formatNumber(totalGrants)} ل.س</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">مجموع الكشوف التقديرية</div>
          <div class="detail-value">${formatNumber(totalBoq)} ل.س</div>
        </div>
      </div>
    `;
  }

  // ====== Auth Gate ======
  function initAuthUI() {
    $('authDeptPills').innerHTML = window.KOBO_CHOICES.dept_list.map((d) => `
      <label class="option-pill">
        <input type="radio" name="authDeptRadio" value="${esc(d.name)}" />
        <span>${esc(d.label)}</span>
      </label>
    `).join('');

    $('authEmployee').innerHTML = '<option value="">-- اختر اسمك --</option>' +
      window.KOBO_CHOICES.lx9ad87.map((e) => `<option value="${esc(e.name)}">${esc(e.label)}</option>`).join('');

    $('demoChips').innerHTML = window.KOBO_CHOICES.lx9ad87.map((e) => `
      <button type="button" class="demo-chip" data-emp="${esc(e.name)}">
        ${esc(e.label)} — رمز: <span class="ltr">${esc(e.pin)}</span>
        (${e.allowed_depts.length === 5 ? 'كل الأقسام' : e.allowed_depts.map((d) => getDeptMeta(d).short).join(' + ')})
      </button>
    `).join('');

    document.querySelectorAll('input[name="authDeptRadio"]').forEach((r) => {
      r.addEventListener('change', (e) => {
        state.auth.department = e.target.value;
        checkAuth();
      });
    });

    $('authEmployee').addEventListener('change', (e) => {
      state.auth.employee = e.target.value;
      checkAuth();
    });

    $('authPin').addEventListener('input', (e) => {
      state.auth.pin = e.target.value.trim();
      checkAuth();
    });

    $('btnTogglePinVis').addEventListener('click', () => {
      const inp = $('authPin');
      const isPw = inp.type === 'password';
      inp.type = isPw ? 'text' : 'password';
      $('btnTogglePinVis').textContent = isPw ? 'إخفاء' : 'إظهار';
    });

    $('btnToggleDemoHints').addEventListener('click', () => {
      state.showDemoHints = !state.showDemoHints;
      $('demoQuickBox').classList.toggle('hidden', !state.showDemoHints);
    });

    $('demoChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.demo-chip');
      if (!chip) return;
      const emp = window.KOBO_CHOICES.lx9ad87.find((x) => x.name === chip.dataset.emp);
      if (!emp) return;
      if (!state.auth.department || !emp.allowed_depts.includes(state.auth.department)) {
        state.auth.department = emp.allowed_depts[0];
      }
      state.auth.employee = emp.name;
      state.auth.pin = emp.pin;
      syncAuthInputs();
      checkAuth();
      showToast(`تم تسجيل الدخول التجريبي باسم: ${emp.label}`, 'success');
    });
  }

  function syncAuthInputs() {
    document.querySelectorAll('input[name="authDeptRadio"]').forEach((r) => {
      r.checked = r.value === state.auth.department;
    });
    $('authEmployee').value = state.auth.employee || '';
    $('authPin').value = state.auth.pin || '';
  }

  function checkAuth() {
    const bar = $('authStatusBar');
    const badge = $('headerSessionBadge');
    const form = $('koboForm');
    const { department, employee, pin } = state.auth;

    if (!department || !employee || !pin) {
      state.auth.ok = false;
      bar.className = 'auth-status-bar idle';
      bar.innerHTML = '<span>اختر القسم واسمك ثم أدخل الرمز الشخصي لإظهار حقول المعاملة.</span>';
      form.classList.add('hidden');
      badge.classList.add('hidden');
      return;
    }

    const empObj = window.KOBO_CHOICES.lx9ad87.find((e) => e.name === employee);
    const valid = empObj && empObj.pin === pin && empObj.allowed_depts.includes(department);

    if (valid) {
      const wasOk = state.auth.ok;
      state.auth.ok = true;
      const dm = getDeptMeta(department);
      bar.className = 'auth-status-bar ok';
      bar.innerHTML = `<span>✅ تم التحقق بنجاح — مرحباً ${esc(empObj.label)} | القسم النشط: ${esc(dm.label)}</span>`;
      badge.classList.remove('hidden');
      $('headerSessionText').textContent = `${empObj.label} • ${dm.short}`;
      form.classList.remove('hidden');
      if (!wasOk || !form.dataset.renderedDept || form.dataset.renderedDept !== department) {
        form.dataset.renderedDept = department;
        renderDynamicForm();
      }
    } else {
      state.auth.ok = false;
      bar.className = 'auth-status-bar fail';
      bar.innerHTML = '<span>⛔ الرمز غير صحيح، أو ليس لديك صلاحية لهذا القسم.</span>';
      form.classList.add('hidden');
      badge.classList.add('hidden');
    }
  }

  // ====== Dynamic Form Rendering Helpers ======
  function fieldWrap({ name, label, hint, required, span = 1, content, errorMsg = '' }) {
    const spanCls = span === 2 ? 'span-2' : span === 3 ? 'span-3' : '';
    return `
      <div class="field ${spanCls}" data-field-wrap="${esc(name)}">
        <label for="fld_${esc(name)}">
          ${label}
          ${required ? '<span class="req-star" title="حقل إجباري">*</span>' : ''}
        </label>
        ${content}
        ${hint ? `<span class="field-hint">${esc(hint)}</span>` : ''}
        <span class="field-error" data-error-for="${esc(name)}">${esc(errorMsg)}</span>
      </div>
    `;
  }

  function renderTextInput(name, label, opts = {}) {
    const val = state.formData[name] ?? '';
    const arabicBtn = opts.arabicDigits
      ? `<button type="button" class="input-helper-btn" onclick="convertFieldToArabicDigits('${esc(name)}')" title="تحويل الأرقام إلى العربية ٠-٩">تحويل ٠-٩</button>`
      : '';
    const inputEl = `<input type="text" id="fld_${esc(name)}" data-kobo="${esc(name)}" value="${esc(val)}" placeholder="${esc(opts.placeholder || (opts.arabicDigits ? 'مثال: ١٢٤٥' : ''))}" />`;
    return fieldWrap({
      name, label, hint: opts.hint || (opts.arabicDigits ? 'أرقام عربية فقط (٠-٩) — أو اضغط زر التحويل.' : ''), required: opts.required, span: opts.span,
      content: opts.arabicDigits ? `<div class="input-with-action">${inputEl}${arabicBtn}</div>` : inputEl
    });
  }

  function renderTextarea(name, label, opts = {}) {
    const val = state.formData[name] ?? '';
    return fieldWrap({
      name, label, hint: opts.hint, required: opts.required, span: opts.span || 2,
      content: `<textarea id="fld_${esc(name)}" data-kobo="${esc(name)}" placeholder="${esc(opts.placeholder || '')}">${esc(val)}</textarea>`
    });
  }

  function renderDateInput(name, label, opts = {}) {
    const val = state.formData[name] ?? '';
    const maxAttr = opts.maxToday ? `max="${todayStr()}"` : '';
    return fieldWrap({
      name, label, hint: opts.hint, required: opts.required, span: opts.span,
      content: `<input type="date" id="fld_${esc(name)}" data-kobo="${esc(name)}" value="${esc(val)}" ${maxAttr} />`
    });
  }

  function renderNumberInput(name, label, opts = {}) {
    const val = state.formData[name] ?? '';
    const step = opts.isInteger ? '1' : 'any';
    return fieldWrap({
      name, label, hint: opts.hint, required: opts.required, span: opts.span,
      content: `<input type="number" step="${step}" ${opts.min !== undefined ? `min="${opts.min}"` : ''} ${opts.max !== undefined ? `max="${opts.max}"` : ''} id="fld_${esc(name)}" data-kobo="${esc(name)}" value="${esc(val)}" placeholder="${esc(opts.placeholder || '')}" />`
    });
  }

  function renderSelect(name, label, listName, opts = {}) {
    const val = String(state.formData[name] ?? '');
    const items = window.KOBO_CHOICES[listName] || [];
    const optionsHtml = '<option value="">-- اختر --</option>' + items.map((item) =>
      `<option value="${esc(item.name)}" ${val === item.name ? 'selected' : ''}>${esc(item.label)}</option>`
    ).join('');
    return fieldWrap({
      name, label, hint: opts.hint, required: opts.required, span: opts.span,
      content: `<select id="fld_${esc(name)}" data-kobo="${esc(name)}">${optionsHtml}</select>`
    });
  }

  function renderRadioPills(name, label, listName, opts = {}) {
    const val = String(state.formData[name] ?? '');
    const items = window.KOBO_CHOICES[listName] || [];
    const pills = items.map((item) => `
      <label class="option-pill">
        <input type="radio" name="fld_${esc(name)}" data-kobo="${esc(name)}" value="${esc(item.name)}" ${val === item.name ? 'checked' : ''} />
        <span>${esc(item.label)}</span>
      </label>
    `).join('');
    return fieldWrap({
      name, label, hint: opts.hint, required: opts.required, span: opts.span || 2,
      content: `<div class="option-pills ${opts.vertical ? 'vertical' : ''}">${pills}</div>`
    });
  }

  function renderCheckboxPills(name, label, listName, opts = {}) {
    const vals = Array.isArray(state.formData[name]) ? state.formData[name] : [];
    const items = window.KOBO_CHOICES[listName] || [];
    const pills = items.map((item) => `
      <label class="option-pill">
        <input type="checkbox" name="fld_${esc(name)}" data-kobo="${esc(name)}" data-multi="1" value="${esc(item.name)}" ${vals.includes(item.name) ? 'checked' : ''} />
        <span>${esc(item.label)}</span>
      </label>
    `).join('');
    return fieldWrap({
      name, label, hint: opts.hint, required: opts.required, span: opts.span || 2,
      content: `<div class="option-pills ${opts.vertical ? 'vertical' : ''}">${pills}</div>`
    });
  }

  function renderImageInput(name, label, opts = {}) {
    const dataUrl = state.formData[name] || '';
    const previewHtml = dataUrl ? `
      <div class="image-preview-wrap">
        <img src="${esc(dataUrl)}" alt="معاينة الصورة" onclick="openLightbox('${esc(name)}', '${esc(label)}')" />
        <div style="flex:1;min-width:160px;">
          <div style="font-weight:700;font-size:0.88rem;color:var(--success);">✅ تم إرفاق الصورة بنجاح</div>
          <div class="text-sm text-muted">اضغط على الصورة للتكبير أو استخدم الأزرار أدناه.</div>
          <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="openLightbox('${esc(name)}', '${esc(label)}')">🔍 تكبير</button>
            <button type="button" class="btn btn-danger btn-sm" onclick="removeImageField('${esc(name)}')">🗑️ حذف</button>
          </div>
        </div>
      </div>
    ` : '';

    return fieldWrap({
      name, label, hint: opts.hint || 'الحد الأقصى للدقة: 2048px (يتم الضغط تلقائياً لسرعة الحفظ)', required: opts.required, span: opts.span || 2,
      content: `
        <div class="image-uploader">
          <div class="image-uploader-actions">
            <label class="btn btn-primary btn-sm" style="cursor:pointer;">
              📷 التقاط بالكاميرا
              <input type="file" accept="image/*" capture="environment" class="hidden" data-image-field="${esc(name)}" />
            </label>
            <label class="btn btn-outline btn-sm" style="cursor:pointer;">
              📁 اختيار صورة من الجهاز
              <input type="file" accept="image/*" class="hidden" data-image-field="${esc(name)}" />
            </label>
          </div>
          ${previewHtml}
        </div>
      `
    });
  }

  function renderRegionGroup(prefixKey, regionFieldName, sourceEntityValue, title) {
    if (String(sourceEntityValue) !== '13') return '';
    const regionVal = String(state.formData[regionFieldName] ?? '');
    const unitListName = window.REGION_UNIT_LIST_MAP[regionVal];
    const unitFieldName = window.REGION_FIELD_SUFFIX_MAP[prefixKey]?.[regionVal];
    return `
      <div class="subgroup-box">
        <div class="subgroup-title">📍 ${esc(title)}</div>
        <div class="form-grid">
          ${renderSelect(regionFieldName, 'اسم المنطقة', 'cn5qu29')}
          ${unitListName && unitFieldName ? renderSelect(unitFieldName, 'اسم الوحدة الادارية', unitListName) : '<div class="field"><label>اسم الوحدة الادارية</label><div class="field-hint" style="padding:10px 0;">اختر المنطقة أولاً لإظهار الوحدات الإدارية التابعة لها.</div></div>'}
        </div>
      </div>
    `;
  }

  window.convertFieldToArabicDigits = function (name) {
    const inp = $(`fld_${name}`);
    if (!inp) return;
    const converted = toArabicDigits(inp.value).replace(/[^٠-٩]/g, '');
    inp.value = converted;
    state.formData[name] = converted;
    clearFieldError(name);
  };

  window.removeImageField = function (name) {
    state.formData[name] = '';
    renderDynamicForm();
  };

  window.openRecordImageLightbox = function (recordId, title = 'معاينة المرفق') {
    const r = state.records.find((x) => x.id === recordId) || (state.activeDetailRecord?.id === recordId ? state.activeDetailRecord : null);
    const src = r ? getRecordImage(r) : '';
    if (!src) return;
    $('lightboxTitle').textContent = title;
    $('lightboxImg').src = src;
    $('lightboxDownload').href = src;
    $('lightboxDownload').download = `${(recordId || 'attachment')}.png`;
    $('lightboxBackdrop').classList.add('open');
  };

  window.openLightbox = function (fieldNameOrSrc, title = 'معاينة المرفق') {
    const src = fieldNameOrSrc.startsWith('data:') ? fieldNameOrSrc : (state.formData[fieldNameOrSrc] || '');
    if (!src) return;
    $('lightboxTitle').textContent = title;
    $('lightboxImg').src = src;
    $('lightboxDownload').href = src;
    $('lightboxDownload').download = `${title.replace(/\s+/g, '_')}.png`;
    $('lightboxBackdrop').classList.add('open');
  };

  // ====== Render Complete Form By Department ======
  function renderDynamicForm() {
    const container = $('dynamicFormContainer');
    const dept = state.auth.department;
    const d = state.formData;
    let html = '';

    // --- 1. توثيق المراسلات مع الديوان ---
    if (dept === 'diwan_docs') {
      html = `
        <div class="form-section">
          <div class="form-section-header">
            <h3>📄 توثيق المراسلات مع الديوان</h3>
            <span class="badge badge-teal">جميع الخانات متوفرة</span>
          </div>
          <div class="form-section-body">
            <div class="form-grid">
              ${renderTextInput('doc_book_num', 'رقم الكتاب:', { required: true, arabicDigits: true })}
              ${renderDateInput('doc_delivery_date', 'تاريخ تسليم للقسم المعني:', { required: true, maxToday: true })}
              ${renderTextInput('doc_recipient_name', 'اسم المستلم:', { required: true, hint: 'إدخال يدوي لاسم المستلم' })}
              ${renderTextInput('doc_dept_book_num', 'رقم الكتاب لدى القسم المعين:', { required: false, arabicDigits: true })}
            </div>
          </div>
        </div>
      `;
    }

    // --- 2. قسم الديوان ---
    else if (dept === 'diwan') {
      html += `
        <div class="form-section">
          <div class="form-section-header">
            <h3>🏛️ قسم الديوان (سجل الصادر والوارد والمراسلات الداخلية)</h3>
          </div>
          <div class="form-section-body">
            <div class="form-grid">
              ${renderRadioPills('diwan_record_type', 'نوع السجل في الديوان:', 'diwan_type_list', { required: true })}
            </div>
          </div>
        </div>
      `;

      // 2a. صادر
      if (d.diwan_record_type === 'out') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>📤 الديوان - سجل الصادر</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderSelect('out_mail_kind', 'نوع البريد الصادر:', 'out_mail_kind_list', { required: true })}
                ${d.out_mail_kind === 'else' ? renderTextInput('text_xb8wf15', 'ما هو نوع البريد اذا كان اخرى') : ''}
                ${renderTextInput('out_serial_num', 'الرقم الصادر من مديرية النظافة:', { required: true, arabicDigits: true })}
                ${renderDateInput('out_date', 'تاريخ الصادر:', { required: true, maxToday: true })}
                ${renderSelect('out_destination', 'الجهة المرسل إليها:', 'entity_list', { required: true })}
                ${renderRegionGroup('out', 'name_region', d.out_destination, 'تفاصيل المنطقة والوحدة الإدارية (صادر)')}
                ${d.out_destination === '12' ? renderTextInput('out_other_entity', 'حدد الجهة الأخرى:', { required: true, span: 2 }) : ''}
                ${renderTextarea('out_subject', 'مضمون الكتاب / المذكرة:', { required: true, hint: 'يذكر اسم الجهات المراد ارسال الكتاب لها ويذكر ملخص واضح ودقيق عن الكتاب' })}
                ${renderTextInput('out_link_in', 'ربط برقم الوارد (إن وجد):', { arabicDigits: true, hint: 'اكتب الرقم المتسلسل للوارد المرتبط بهذه المعاملة (أرقام عربية ٠-٩)' })}
                ${renderCheckboxPills('out_workflow_steps', 'مراحل الإنجاز والتدقيق المنجزة:', 'out_workflow_list', { required: true, hint: 'اختر جميع المراحل التي تمت للكتاب' })}
                ${renderCheckboxPills('select_multiple_js9cr87', 'طريقة النسخ والتسليم:', 'ui0id99', { vertical: true })}
                ${renderTextarea('out_notes', 'ملاحظات الديوان (صادر):')}
                ${renderImageInput('image_ao1xr29', 'ارفاق صورة للكتاب', { hint: 'ربطها بالكاميرا بشكل مباشر أو اختيار ملف (max-pixels=2048)' })}
              </div>
            </div>
          </div>
        `;
      }

      // 2b. وارد
      else if (d.diwan_record_type === 'in') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>📥 الديوان - سجل الوارد</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderSelect('select_one_lj3xd89', 'نوع الوارد', 'xs8hj46')}
                ${renderTextInput('in_directorate_num', 'الرقم المتسلسل من قبل المديرية:', { required: true, arabicDigits: true })}
                ${renderDateInput('in_receive_date', 'تاريخ الاستلام في المديرية:', { required: true, maxToday: true })}
                ${renderTextInput('in_gov_num', 'الرقم الوارد من المحافظة أو المديرية:', { arabicDigits: true })}
                ${renderDateInput('in_gov_date', 'تاريخه بالمحافظة:', { maxToday: true })}
                ${renderSelect('out_destination_001', 'الجهة الوارد منها:', 'au8wl73', { required: true })}
                ${renderRegionGroup('in', 'name_region_in', d.out_destination_001, 'تفاصيل المنطقة والوحدة الإدارية (وارد)')}
                ${(d.out_destination_001 === '13' || d.out_destination_001 === '12') ? renderDateInput('date_ds8vb76', 'تاريخه من جهته الاساسية:', { maxToday: true }) : ''}
                ${renderTextarea('in_subject', 'مضمون الكتاب الوارد:', { required: true, hint: 'تحدد الجهات الوارد منها الكتاب كاملة مع وصف دقيق لمضمون الكتاب' })}
                ${renderRadioPills('in_process_status', 'حالة المعالجة:', 'in_status_list', { required: true })}
                ${d.in_process_status === 'in_progress' ? renderSelect('select_one_mm0jz51', 'تحديد القسم المعني', 'ye8hi73') : ''}
                ${renderImageInput('image_oy8os80', 'صورة عن الكتاب الوارد', { hint: 'ربطها بالكاميرا بشكل مباشر أو اختيار ملف (max-pixels=2048)' })}
              </div>
            </div>
          </div>
        `;
      }

      // 2c. مراسلات داخلية للمدير
      else if (d.diwan_record_type === 'internal_mgr') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>🗂️ الديوان - مراسلات داخلية للمدير</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderDateInput('int_mgr_date', '1- التاريخ:', { required: true, maxToday: true })}
                ${renderTextInput('int_mgr_num', '2- الرقم:', { required: true, arabicDigits: true })}
                ${renderSelect('int_mgr_type', '3- نوع المراسلات الداخلية للمدير:', 'internal_mgr_type_list', { required: true })}
                ${d.int_mgr_type === 'éAUTOMATIC' ? renderTextInput('text_ck9uo34', 'اذا كانت هناك اخرى ما نوع المراسلة') : ''}
                ${renderTextarea('int_mgr_content', '4- المضمون:', { required: true })}
                ${renderImageInput('int_mgr_image', '5- صورة عنه:', { hint: 'ربطها بالكاميرا بشكل مباشر أو اختيار ملف (max-pixels=2048)' })}
              </div>
            </div>
          </div>
        `;
      }
    }

    // --- 3. قسم الذاتية وشؤون الموظفين ---
    else if (dept === 'hr') {
      html += `
        <div class="form-section">
          <div class="form-section-header"><h3>👥 قسم الذاتية وشؤون الموظفين</h3></div>
          <div class="form-section-body">
            <div class="form-grid">
              ${renderRadioPills('hr_record_type', 'اختر نوع المعاملة في الذاتية:', 'hr_type_list', { required: true })}
              ${renderSelect('emp_name', 'اسم الموظف:', 'emp_list', { required: true })}
              ${d.emp_name === 'other_emp' ? renderTextInput('emp_other_name', 'اكتب اسم الموظف (إذا لم يكن بالقائمة):', { required: true }) : ''}
            </div>
          </div>
        </div>
      `;

      // 3a. إجازة إدارية
      if (d.hr_record_type === 'admin_leave') {
        const leaveDays = dayDiffInclusive(d.admin_leave_start, d.admin_leave_end);
        const docNameMap = {
          sick: 'التقرير الطبي المصدق',
          maternity: 'بيان الولادة',
          nursing: 'بيان الولادة',
          death: 'تقرير الوفاة',
          marriage: 'شهادة الزواج'
        };
        const docName = docNameMap[d.leave_type] || '';
        const needsDoc = Boolean(docName);

        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>🗓️ الذاتية - طلب إجازة إدارية</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderSelect('leave_type', 'نوع الإجازة:', 'leave_type_list', { required: true, span: 2 })}
                ${renderDateInput('admin_leave_start', 'تاريخ بداية الإجازة:', { required: true })}
                ${renderDateInput('admin_leave_end', 'تاريخ نهاية الإجازة:', { required: true })}
                ${leaveDays !== null && leaveDays > 0 ? `<div class="calc-banner"><span>مدة الإجازة المحسوبة تلقائياً:</span><strong>${leaveDays} يوم</strong></div>` : ''}
                ${d.leave_type === 'unpaid' ? `<div class="calc-banner warning"><span>⚠️ تنبيه: إجازة بلا أجر، تُخصم <strong>${leaveDays > 0 ? leaveDays : 0} يوم</strong> من الراتب.</span></div>` : ''}
                ${d.leave_type === 'sick' ? renderCheckboxPills('leave_sick_approvals', 'التصديقات على التقرير الطبي:', 'sick_approval_list', { required: true, hint: 'يجب تحديد التصديقين معاً: مديرية الصحة ولجنة العاملين في المحافظة.' }) : ''}
                ${needsDoc ? renderImageInput('leave_doc_image', `أرفق صورة: ${docName}`, { required: true, hint: 'لا يمكن إرسال الطلب دون إرفاق الوثيقة المطلوبة' }) : ''}
                ${renderCheckboxPills('admin_signatures', 'حالة التواقيع المعتمدة:', 'sig_list', { required: true, hint: 'حدد التواقيع المنجزة على الطلب الورقي' })}
              </div>
            </div>
          </div>
        `;
      }

      // 3b. إجازة ساعية
      else if (d.hr_record_type === 'hourly_leave') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>⏱️ الذاتية - طلب إجازة ساعية</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderDateInput('hourly_leave_date', 'تاريخ الإجازة الساعية:', { required: true })}
                ${renderNumberInput('hourly_leave_hours', 'عدد الساعات:', { required: true, min: 0.5, max: 8, hint: 'مثال: 1 أو 2.5 (بين 0.5 و 8 ساعات)' })}
                ${renderCheckboxPills('hourly_signatures', 'حالة التواقيع المعتمدة:', 'sig_list', { required: true, hint: 'حدد التواقيع المنجزة' })}
              </div>
            </div>
          </div>
        `;
      }

      // 3c. مهمات يومية
      else if (d.hr_record_type === 'daily_mission') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>🧭 الذاتية - سجل المهمات اليومية</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderTextInput('mission_destination', 'الجهة الموفد إليها:', { required: true })}
                ${renderDateInput('mission_date', 'تاريخ المهمة:', { required: true })}
                ${renderCheckboxPills('select_multiple_dq0jl86', 'اليوم:', 'ze1ua86')}
                ${renderTextarea('mission_reason', 'السبب / الغاية من المهمة:', { required: true })}
                ${renderCheckboxPills('mission_signatures', 'حالة التواقيع المعتمدة:', 'sig_list', { required: true, hint: 'حدد التواقيع المنجزة' })}
              </div>
            </div>
          </div>
        `;
      }
    }

    // --- 4. حركة الآليات اليومي ---
    else if (dept === 'fleet') {
      const calcs = computeFleetCalculations(d);
      html = `
        <div class="form-section">
          <div class="form-section-header">
            <h3>🚛 قسم حركة الآليات اليومي</h3>
            <span class="badge badge-warning">حسابات تلقائية فورية</span>
          </div>
          <div class="form-section-body">
            <div class="form-grid">
              ${renderDateInput('fleet_date', 'التاريخ:', { required: true })}
              <div class="field">
                <label>اليوم المحدد تلقائياً</label>
                <div class="calc-banner" style="padding:10px 12px;">
                  <strong>${esc(calcs.day || '— اختر التاريخ —')}</strong>
                </div>
              </div>

              ${renderSelect('fleet_vehicle', 'الآلية:', 'vehicle_list', { required: true })}
              <div class="field">
                <label>رقم الآلية (تلقائي)</label>
                <div class="calc-banner" style="padding:10px 12px;">
                  <strong class="ltr">${esc(calcs.vehicleNum || '— اختر الآلية —')}</strong>
                </div>
              </div>

              ${renderSelect('fleet_driver', 'اسم السائق:', 'driver_list', { required: true })}
              ${d.fleet_driver === 'other_driver' ? renderTextInput('fleet_driver_other', 'اكتب اسم السائق (في حال التغيير أو سائق جديد):', { required: true }) : '<div></div>'}

              ${renderNumberInput('fleet_odo_start', 'عداد الكيلومتراج - البدء:')}
              ${renderNumberInput('fleet_odo_end', 'عداد الكيلومتراج - الانتهاء:')}
              ${calcs.hasDistance ? `<div class="calc-banner ${calcs.distanceKm < 0 ? 'warning' : ''}"><span>المسافة المقطوعة (تلقائياً):</span><strong>${calcs.distanceKm} كم</strong></div>` : ''}

              ${renderTextInput('fleet_hr_start', 'عداد ساعة البدء (دقائق:ثواني):', { placeholder: '13208:53', hint: 'مثال: 13208:53 (حتى 5 أرقام للدقائق ثم : ثم رقمين للثواني)' })}
              ${renderTextInput('fleet_hr_end', 'عداد ساعة الانتهاء (دقائق:ثواني):', { placeholder: '14012:24', hint: 'مثال: 14012:24 (حتى 5 أرقام للدقائق ثم : ثم رقمين للثواني)' })}
              ${calcs.hasHours ? `<div class="calc-banner ${calcs.diffSec < 0 ? 'warning' : ''}"><span>عدد ساعات العمل المحسوبة تلقائياً:</span><strong>${calcs.workHours} ساعة و ${calcs.workMinutes} دقيقة و ${calcs.workSeconds} ثانية (الإجمالي: ${calcs.workTotalMinutes} دقيقة)</strong></div>` : ''}

              ${renderNumberInput('fleet_fuel_qty', 'كمية المحروقات (لتر):', { min: 0 })}
              ${renderRadioPills('fleet_fuel_source', 'مصدر التعبئة:', 'fuel_source_list', { span: 1 })}
              ${(d.fleet_fuel_source === 'admin_unit' || d.fleet_fuel_source === 'gas_station') ? renderTextInput('fleet_fuel_source_detail', 'حدد اسم الوحدة الإدارية أو الكازية:', { required: true, span: 2 }) : ''}

              ${renderTextInput('fleet_work_location', 'مكان العمل:')}
              ${renderNumberInput('fleet_trips_count', 'عدد النقلات:', { isInteger: true, min: 0 })}
              ${renderRadioPills('fleet_tech_status', 'الحالة الفنية:', 'tech_status_list')}
              ${renderTextarea('fleet_notes', 'ملاحظات:')}
              ${calcs.calibration !== '' ? `<div class="calc-banner"><span>المعايرة اليومية (المحروقات ÷ الكيلومتراج):</span><strong>${calcs.calibration} لتر/كم</strong></div>` : ''}
            </div>
          </div>
        </div>
      `;
    }

    // --- 5. قسم النظافة ---
    else if (dept === 'hygiene') {
      html += `
        <div class="form-section">
          <div class="form-section-header"><h3>✨ قسم النظافة</h3></div>
          <div class="form-section-body">
            <div class="form-grid">
              ${renderRadioPills('hygiene_record_type', 'اختر نوع المعاملة في قسم النظافة:', 'hygiene_type_list', { required: true })}
            </div>
          </div>
        </div>
      `;

      // 5a. تعيين عمال
      if (d.hygiene_record_type === 'worker_hiring') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>👷 قسم النظافة - تعيين عمال</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderTextInput('worker_book_num', 'رقم الكتاب:', { required: true, arabicDigits: true })}
                ${renderDateInput('worker_book_date', 'تاريخ الكتاب:', { required: true, maxToday: true })}
                ${renderSelect('worker_source_entity', 'الجهة الوارد منها:', 'au8wl73', { required: true })}
                ${renderDateInput('worker_draft_date', 'تاريخ تحريره:')}
                ${renderRegionGroup('worker', 'name_region_worker', d.worker_source_entity, 'تفاصيل المنطقة والوحدة الإدارية (تعيين عمال)')}
                ${d.worker_source_entity === '12' ? renderTextInput('worker_other_entity', 'حدد الجهة الأخرى:', { required: true, span: 2 }) : ''}
                ${renderTextarea('worker_book_content', 'محتوى الكتاب:', { required: true })}
                ${renderRadioPills('worker_approval_status', 'حالة الموافقة:', 'approval_status_list', { required: true })}
                ${renderTextarea('worker_notes', 'ملاحظات إن وجد:')}
              </div>
            </div>
          </div>
        `;
      }

      // 5b. إعانة مالية
      else if (d.hygiene_record_type === 'financial_grant') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>💵 قسم النظافة - إعانة مالية</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderTextInput('grant_book_num', 'رقم الكتاب:', { required: true, arabicDigits: true })}
                ${renderDateInput('grant_book_date', 'تاريخ الكتاب:', { required: true, maxToday: true })}
                ${renderSelect('grant_source_entity', 'الجهة الوارد منها:', 'au8wl73', { required: true })}
                ${renderTextInput('grant_beneficiary_unit', 'الوحدة الإدارية المستفيدة:', { required: true })}
                ${renderRegionGroup('grant', 'name_region_grant', d.grant_source_entity, 'تفاصيل المنطقة والوحدة الإدارية (إعانة مالية)')}
                ${d.grant_source_entity === '12' ? renderTextInput('grant_other_entity', 'حدد الجهة الأخرى:', { required: true, span: 2 }) : ''}
                ${renderTextarea('grant_book_content', 'محتوى الكتاب:', { required: true })}
                ${renderNumberInput('grant_amount_syp', 'قيمة الإعانة بالليرة السورية الجديدة:', { required: true, min: 0 })}
                ${renderDateInput('grant_draft_date', 'تاريخ تحريره:')}
                ${renderRadioPills('grant_approval_status', 'حالة الموافقة:', 'approval_status_list', { required: true })}
                ${renderTextarea('grant_notes', 'ملاحظات إن وجد:')}
              </div>
            </div>
          </div>
        `;
      }

      // 5c. صادر المحافظة (كتب تمت معالجتها)
      else if (d.hygiene_record_type === 'gov_out_processed') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>📬 قسم النظافة - صادر المحافظة (كتب تمت معالجتها)</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                <div class="note-info">نفس صادر الديوان (يتم توثيق بيانات الصادر المعالج وفق سجل صادر الديوان).</div>
                ${renderSelect('gov_out_mail_kind', 'نوع البريد الصادر:', 'out_mail_kind_list', { required: true })}
                ${renderTextInput('gov_out_serial_num', 'الرقم الصادر من مديرية النظافة:', { required: true, arabicDigits: true })}
                ${renderDateInput('gov_out_date', 'تاريخ الصادر:', { required: true, maxToday: true })}
                ${renderSelect('gov_out_destination', 'الجهة المرسل إليها:', 'entity_list', { required: true })}
                ${renderRegionGroup('gov_out', 'name_region_gov_out', d.gov_out_destination, 'تفاصيل المنطقة والوحدة الإدارية (صادر المحافظة)')}
                ${d.gov_out_destination === '12' ? renderTextInput('gov_out_other_entity', 'حدد الجهة الأخرى:', { required: true, span: 2 }) : ''}
                ${renderTextarea('gov_out_subject', 'مضمون الكتاب / المذكرة:', { required: true })}
                ${renderTextInput('gov_out_link_in', 'ربط برقم الوارد (إن وجد):', { arabicDigits: true })}
                ${renderCheckboxPills('gov_out_workflow_steps', 'مراحل الإنجاز والتدقيق المنجزة:', 'out_workflow_list', { required: true })}
                ${renderCheckboxPills('select_multiple_ls9xk71', 'طريقة النسخ والتسليم:', 'wa47w14', { vertical: true })}
                ${renderTextarea('gov_out_notes', 'ملاحظات (صادر المحافظة):')}
                ${renderImageInput('gov_out_image', 'إرفاق صورة للكتاب:', { hint: 'ربطها بالكاميرا بشكل مباشر أو اختيار ملف (max-pixels=2048)' })}
              </div>
            </div>
          </div>
        `;
      }

      // 5d. حاجة حاويات
      else if (d.hygiene_record_type === 'containers_need') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>🗑️ قسم النظافة - حاجة حاويات</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderTextInput('containers_book_num', 'رقم الكتاب:', { required: true, arabicDigits: true })}
                ${renderDateInput('containers_book_date', 'تاريخ الكتاب:', { required: true, maxToday: true })}
                ${renderSelect('containers_source_entity', 'الجهة الوارد منها:', 'au8wl73', { required: true })}
                ${renderTextInput('containers_beneficiary_unit', 'الوحدة الإدارية المستفيدة:', { required: true })}
                ${renderRegionGroup('containers', 'name_region_containers', d.containers_source_entity, 'تفاصيل المنطقة والوحدة الإدارية (حاويات)')}
                ${d.containers_source_entity === '12' ? renderTextInput('containers_other_entity', 'حدد الجهة الأخرى:', { required: true, span: 2 }) : ''}
                ${renderTextarea('containers_book_content', 'محتوى الكتاب:', { required: true })}
                ${renderNumberInput('containers_needed_count', 'عدد المطلوب للحاويات:', { required: true, isInteger: true, min: 0 })}
                ${renderDateInput('containers_draft_date', 'تاريخ تحريره:')}
                ${renderRadioPills('containers_approval_status', 'حالة الموافقة:', 'approval_status_list', { required: true })}
                ${renderTextarea('containers_notes', 'ملاحظات إن وجد:')}
              </div>
            </div>
          </div>
        `;
      }

      // 5e. كشوف تقديرية
      else if (d.hygiene_record_type === 'est_boq') {
        html += `
          <div class="form-section">
            <div class="form-section-header"><h3>📑 قسم النظافة - كشوف تقديرية</h3></div>
            <div class="form-section-body">
              <div class="form-grid">
                ${renderTextInput('boq_basis_type', 'حالة الأساس للكشف التقديري:', { span: 2, placeholder: 'مثال: له أساس / ليس له أساس' })}
                ${renderTextInput('boq_book_num', 'رقم الكتاب:', { required: true, arabicDigits: true })}
                ${renderDateInput('boq_book_date', 'تاريخ الكتاب:', { required: true, maxToday: true })}
                ${renderSelect('boq_source_entity', 'الجهة الوارد منها:', 'au8wl73', { required: true })}
                ${renderTextInput('boq_beneficiary_unit', 'الوحدة الإدارية المستفيدة:', { required: true })}
                ${renderRegionGroup('boq', 'name_region_boq', d.boq_source_entity, 'تفاصيل المنطقة والوحدة الإدارية (كشوف تقديرية)')}
                ${d.boq_source_entity === '12' ? renderTextInput('boq_other_entity', 'حدد الجهة الأخرى:', { required: true, span: 2 }) : ''}
                ${renderTextarea('boq_book_content', 'محتوى الكتاب:', { required: true })}
                ${renderNumberInput('boq_value_syp', 'قيمة الكشف إن وجد بالليرة السورية الجديدة:', { min: 0 })}
                ${renderDateInput('boq_draft_date', 'تاريخ تحريره:')}
                ${renderRadioPills('boq_approval_status', 'حالة الموافقة:', 'approval_status_list', { required: true })}
                ${renderTextarea('boq_notes', 'ملاحظات إن وجد:')}
              </div>
            </div>
          </div>
        `;
      }
    }

    // --- 6. قسم إصلاح الآليات ---
    else if (dept === 'fleet_repair') {
      const repairVehicleNum = d.repair_vehicle ? getVehiclePlate(d.repair_vehicle) : '';
      const sinceLast = d.oil_last_counter !== '' && d.oil_last_counter !== undefined &&
        d.oil_current_counter !== '' && d.oil_current_counter !== undefined
        ? Number(d.oil_current_counter) - Number(d.oil_last_counter)
        : null;
      html = `
        <div class="form-section">
          <div class="form-section-header"><h3>🔧 قسم إصلاح الآليات</h3></div>
          <div class="form-section-body">
            <div class="form-grid">
              ${renderDateInput('repair_date', 'تاريخ الطلب:', { required: true, maxToday: true })}
              ${renderTextInput('repair_requester', 'مقدم الطلب:', { required: true })}
              ${renderSelect('repair_vehicle', 'اسم الآلية ونوعها:', 'vehicle_list', { required: true })}
              <div class="field">
                <label>رقم اللوحة (تلقائي)</label>
                <div class="calc-banner" style="padding:10px 12px;"><strong class="ltr">${esc(repairVehicleNum || '— اختر الآلية —')}</strong></div>
              </div>
              ${renderRadioPills('repair_request_type', 'نوع الطلب:', 'repair_request_list', { required: true })}
              ${d.repair_request_type === 'maintenance' ? `
                ${renderSelect('repair_category', 'نوع الصيانة:', 'repair_cat_list', { required: true })}
                ${d.repair_category === 'other' ? renderTextInput('repair_category_other', 'حدد نوع الصيانة:', { required: true }) : ''}
                ${d.repair_category && d.repair_category !== 'other' ? (() => {
                  const vals = Array.isArray(d.repair_faults) ? d.repair_faults : [];
                  const items = window.KOBO_CHOICES.repair_fault_list.filter((x) => x.cat === d.repair_category || x.name === 'other');
                  const pills = items.map((item) => `
                    <label class="option-pill"><input type="checkbox" name="fld_repair_faults" data-kobo="repair_faults" data-multi="1" value="${esc(item.name)}" ${vals.includes(item.name) ? 'checked' : ''} /><span>${esc(item.label)}</span></label>
                  `).join('');
                  return fieldWrap({ name:'repair_faults', label:'ما هو العطل؟', required:true, hint:'اختر الأعطال المتاحة لنوع الصيانة المحدد.', span:2, content:`<div class="option-pills vertical">${pills}</div>` });
                })() : ''}
                ${Array.isArray(d.repair_faults) && d.repair_faults.includes('other') ? renderTextInput('repair_fault_other', 'حدد العطل الآخر:', { required: true }) : ''}
                ${renderRadioPills('repair_can_move', 'هل الآلية قادرة على الحركة؟', 'yes_no_list', { required: true })}
                ${renderTextarea('repair_description', 'شرح عن العطل:', { required: true })}
              ` : ''}
              ${d.repair_request_type === 'oil' ? `
                ${renderSelect('oil_kind', 'الزيت المطلوب تبديله:', 'oil_kind_list', { required: true })}
                ${d.oil_kind === 'other' ? renderTextInput('oil_kind_other', 'حدد نوع الزيت الآخر:', { required: true }) : ''}
                ${renderSelect('oil_grade', 'درجة / مواصفة الزيت:', 'oil_grade_list', { required: true })}
                ${d.oil_grade === 'other' ? renderTextInput('oil_grade_other', 'حدد الدرجة:', { required: true }) : ''}
                ${renderNumberInput('oil_qty', 'كمية الزيت (لتر):', { required: true, min: 0.01 })}
                ${renderCheckboxPills('oil_filters', 'الفلاتر المبدلة:', 'oil_filter_list', { hint: 'يمكن اختيار أكثر من فلتر.' })}
                ${renderDateInput('oil_last_date', 'تاريخ آخر تبديل زيت:', { hint: 'اتركه فارغاً إذا لم يكن معروفاً', maxToday: true })}
                ${renderNumberInput('oil_last_counter', 'قراءة العداد عند آخر تبديل (كم أو ساعة):', { isInteger: true, min: 0 })}
                ${renderNumberInput('oil_current_counter', 'قراءة العداد الحالية (بنفس الوحدة):', { required: true, isInteger: true, min: 0 })}
                ${sinceLast !== null ? `<div class="calc-banner ${sinceLast < 0 ? 'warning' : ''}"><span>المقطوع منذ آخر تبديل:</span><strong>${sinceLast} وحدة</strong></div>` : ''}
                ${renderTextarea('oil_notes', 'ملاحظات:')}
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }

    // --- 7. قسم المستودع ---
    else if (dept === 'warehouse') {
      if (!Array.isArray(d.wh_items) || d.wh_items.length === 0) d.wh_items = [{}];
      const itemCards = d.wh_items.map((item, index) => {
        const filteredItems = (window.KOBO_CHOICES.wh_item_list || []).filter((x) => x.cat === item.wh_category || x.name === 'other');
        const itemOptions = '<option value="">-- اختر المادة --</option>' + filteredItems.map((x) =>
          `<option value="${esc(x.name)}" ${item.wh_item === x.name ? 'selected' : ''}>${esc(x.label)}</option>`
        ).join('');
        const categoryOptions = '<option value="">-- اختر التصنيف --</option>' + window.KOBO_CHOICES.wh_cat_list.map((x) =>
          `<option value="${esc(x.name)}" ${item.wh_category === x.name ? 'selected' : ''}>${esc(x.label)}</option>`
        ).join('');
        const unitOptions = '<option value="">-- اختر الوحدة --</option>' + window.KOBO_CHOICES.wh_unit_list.map((x) =>
          `<option value="${esc(x.name)}" ${item.wh_unit === x.name ? 'selected' : ''}>${esc(x.label)}</option>`
        ).join('');
        const stateOptions = '<option value="">-- اختر الحالة --</option>' + window.KOBO_CHOICES.wh_state_list.map((x) =>
          `<option value="${esc(x.name)}" ${item.wh_state === x.name ? 'selected' : ''}>${esc(x.label)}</option>`
        ).join('');
        return `
          <div class="subgroup-box" style="margin-bottom:12px;">
            <div class="subgroup-title">📦 مادة ${index + 1}</div>
            <div class="form-grid">
              ${fieldWrap({ name:`wh_items_${index}_category`, label:'تصنيف المادة:', required:true, content:`<select id="fld_wh_items_${index}_category" data-wh-item-field="wh_category" data-wh-item-index="${index}">${categoryOptions}</select>` })}
              ${fieldWrap({ name:`wh_items_${index}_item`, label:'المادة:', required:true, content:`<select id="fld_wh_items_${index}_item" data-wh-item-field="wh_item" data-wh-item-index="${index}">${itemOptions}</select>` })}
              ${item.wh_item === 'other' ? fieldWrap({ name:`wh_items_${index}_item_other`, label:'اسم المادة:', required:true, content:`<input type="text" id="fld_wh_items_${index}_item_other" data-wh-item-field="wh_item_other" data-wh-item-index="${index}" value="${esc(item.wh_item_other || '')}" />` }) : ''}
              ${fieldWrap({ name:`wh_items_${index}_unit`, label:'وحدة القياس:', required:true, content:`<select id="fld_wh_items_${index}_unit" data-wh-item-field="wh_unit" data-wh-item-index="${index}">${unitOptions}</select>` })}
              ${fieldWrap({ name:`wh_items_${index}_qty`, label:'الكمية:', required:true, content:`<input type="number" min="0.01" step="any" id="fld_wh_items_${index}_qty" data-wh-item-field="wh_qty" data-wh-item-index="${index}" value="${esc(item.wh_qty || '')}" />` })}
              ${fieldWrap({ name:`wh_items_${index}_state`, label:'الحالة:', required:true, content:`<select id="fld_wh_items_${index}_state" data-wh-item-field="wh_state" data-wh-item-index="${index}">${stateOptions}</select>` })}
            </div>
            ${d.wh_items.length > 1 ? `<button type="button" class="btn btn-danger btn-sm" onclick="removeWarehouseItem(${index})">حذف هذه المادة</button>` : ''}
          </div>
        `;
      }).join('');
      html = `
        <div class="form-section">
          <div class="form-section-header"><h3>📦 قسم المستودع</h3></div>
          <div class="form-section-body">
            <div class="form-grid">
              ${renderDateInput('wh_date', 'التاريخ:', { required: true, maxToday: true })}
              ${renderRadioPills('wh_move', 'نوع الحركة:', 'wh_move_list', { required: true })}
              ${renderSelect('wh_giver', 'المُسلِّم:', 'wh_party_list', { required: true })}
              ${d.wh_giver === 'other' ? renderTextInput('wh_giver_other', 'اسم المُسلِّم:', { required: true }) : ''}
              ${renderSelect('wh_taker', 'المستلم:', 'wh_party_list', { required: true })}
              ${d.wh_taker === 'other' ? renderTextInput('wh_taker_other', 'اسم المستلم:', { required: true }) : ''}
              ${d.wh_move === 'out' ? renderSelect('wh_section', 'القسم المستلم للمواد:', 'wh_section_list', { required: true }) : ''}
              ${renderImageInput('wh_doc', 'صورة عن الطلب أو الفاتورة:', { required: true })}
            </div>
            <div class="subgroup-box mt-3">
              <div class="subgroup-title">المواد</div>
              ${itemCards}
              <button type="button" class="btn btn-outline btn-sm" onclick="addWarehouseItem()">➕ إضافة مادة أخرى</button>
            </div>
          </div>
        </div>
      `;
    }

    container.innerHTML = html;
    bindDynamicFormEvents();
  }

  window.addWarehouseItem = function () {
    if (!Array.isArray(state.formData.wh_items)) state.formData.wh_items = [];
    state.formData.wh_items.push({});
    renderDynamicForm();
  };

  window.removeWarehouseItem = function (index) {
    if (!Array.isArray(state.formData.wh_items)) return;
    state.formData.wh_items.splice(index, 1);
    if (state.formData.wh_items.length === 0) state.formData.wh_items = [{}];
    renderDynamicForm();
  };

  function computeFleetCalculations(d) {
    const day = getArabicDayName(d.fleet_date);
    const vehicleNum = getVehiclePlate(d.fleet_vehicle);
    const hasOdoStart = d.fleet_odo_start !== '' && d.fleet_odo_start !== undefined && d.fleet_odo_start !== null;
    const hasOdoEnd = d.fleet_odo_end !== '' && d.fleet_odo_end !== undefined && d.fleet_odo_end !== null;
    const hasDistance = hasOdoStart && hasOdoEnd;
    const distanceKm = hasDistance ? Math.round((Number(d.fleet_odo_end) - Number(d.fleet_odo_start)) * 100) / 100 : 0;

    let startSec = 0, endSec = 0, diffSec = 0, hasHours = false;
    let workHours = 0, workMinutes = 0, workSeconds = 0, workTotalMinutes = 0;
    if (isHourCounter(d.fleet_hr_start) && isHourCounter(d.fleet_hr_end)) {
      const [sm, ss] = d.fleet_hr_start.split(':').map(Number);
      const [em, es] = d.fleet_hr_end.split(':').map(Number);
      startSec = sm * 60 + ss;
      endSec = em * 60 + es;
      diffSec = endSec - startSec;
      hasHours = true;
      const absSec = Math.abs(diffSec);
      workHours = Math.floor(absSec / 3600);
      workMinutes = Math.floor((absSec % 3600) / 60);
      workSeconds = absSec % 60;
      workTotalMinutes = Math.round((diffSec / 60) * 100) / 100;
    }

    const hasFuel = d.fleet_fuel_qty !== '' && d.fleet_fuel_qty !== undefined && d.fleet_fuel_qty !== null;
    const calibration = hasFuel && hasDistance && distanceKm > 0
      ? Math.round((Number(d.fleet_fuel_qty) / distanceKm) * 1000) / 1000
      : '';

    return {
      day, vehicleNum, hasDistance, distanceKm,
      hasHours, startSec, endSec, diffSec, workHours, workMinutes, workSeconds, workTotalMinutes,
      calibration
    };
  }

  // Fields that trigger conditional re-render on change
  const RERENDER_FIELDS = new Set([
    'diwan_record_type', 'out_mail_kind', 'out_destination', 'name_region',
    'out_destination_001', 'name_region_in', 'in_process_status', 'int_mgr_type',
    'hr_record_type', 'emp_name', 'leave_type', 'admin_leave_start', 'admin_leave_end',
    'fleet_date', 'fleet_vehicle', 'fleet_driver', 'fleet_odo_start', 'fleet_odo_end',
    'fleet_hr_start', 'fleet_hr_end', 'fleet_fuel_qty', 'fleet_fuel_source',
    'hygiene_record_type', 'worker_source_entity', 'name_region_worker',
    'grant_source_entity', 'name_region_grant', 'gov_out_destination', 'name_region_gov_out',
    'containers_source_entity', 'name_region_containers', 'boq_source_entity', 'name_region_boq',
    'repair_request_type', 'repair_category', 'oil_kind', 'oil_grade'
  ]);

  function bindDynamicFormEvents() {
    const container = $('dynamicFormContainer');

    container.querySelectorAll('[data-kobo]').forEach((el) => {
      const name = el.dataset.kobo;
      const isMulti = el.dataset.multi === '1';
      const evtName = (el.tagName === 'SELECT' || el.type === 'radio' || el.type === 'checkbox' || el.type === 'date') ? 'change' : 'input';

      el.addEventListener(evtName, () => {
        if (isMulti) {
          const arr = Array.from(container.querySelectorAll(`input[data-kobo="${name}"]:checked`)).map((x) => x.value);
          state.formData[name] = arr;
        } else {
          state.formData[name] = el.value;
        }
        clearFieldError(name);

        if (RERENDER_FIELDS.has(name)) {
          // For text/number inputs that trigger calc banners, only re-render on blur/change except dropdowns/radios/dates
          if (evtName === 'change') {
            renderDynamicForm();
          }
        }
      });

      if (evtName === 'input' && RERENDER_FIELDS.has(name)) {
        el.addEventListener('change', () => {
          renderDynamicForm();
        });
      }
    });

    container.querySelectorAll('[data-wh-item-field]').forEach((el) => {
      const index = Number(el.dataset.whItemIndex);
      const field = el.dataset.whItemField;
      const evtName = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evtName, () => {
        if (!Array.isArray(state.formData.wh_items)) state.formData.wh_items = [];
        if (!state.formData.wh_items[index]) state.formData.wh_items[index] = {};
        state.formData.wh_items[index][field] = el.value;
        if (field === 'wh_category' || field === 'wh_item') renderDynamicForm();
      });
    });

    // Image handlers (resize to max 2048px)
    container.querySelectorAll('[data-image-field]').forEach((inp) => {
      inp.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const fieldName = inp.dataset.imageField;
        try {
          const resizedDataUrl = await resizeImageFile(file, MAX_IMAGE_DIM);
          state.formData[fieldName] = resizedDataUrl;
          showToast('تم إرفاق وضغط الصورة بنجاح', 'success');
          renderDynamicForm();
        } catch (err) {
          showToast('تعذّر قراءة ملف الصورة. تأكد من أن الملف صورة صالحة.', 'error');
        }
      });
    });
  }

  function resizeImageFile(file, maxDim) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function clearFieldError(name) {
    const wrap = document.querySelector(`[data-field-wrap="${name}"]`);
    if (wrap) wrap.classList.remove('has-error');
  }

  function setFieldError(name, msg) {
    const wrap = document.querySelector(`[data-field-wrap="${name}"]`);
    const errEl = document.querySelector(`[data-error-for="${name}"]`);
    if (wrap) wrap.classList.add('has-error');
    if (errEl) errEl.textContent = msg;
  }

  // ====== Validation (Exact Kobo Constraints) ======
  function validateCurrentForm() {
    document.querySelectorAll('.field.has-error').forEach((el) => el.classList.remove('has-error'));
    const errors = [];
    const dept = state.auth.department;
    const d = state.formData;
    const today = todayStr();

    const reqText = (name, label) => {
      if (!String(d[name] ?? '').trim()) {
        errors.push([name, `هذا الحقل إجباري: ${label}`]);
        return false;
      }
      return true;
    };
    const reqMulti = (name, label) => {
      if (!Array.isArray(d[name]) || d[name].length === 0) {
        errors.push([name, `يرجى اختيار خيار واحد على الأقل: ${label}`]);
        return false;
      }
      return true;
    };
    const checkArabicDigits = (name, msg = 'ادخل رقم الكتاب بالعربي (٠-٩)') => {
      const v = String(d[name] ?? '').trim();
      if (v && !isArabicDigitsOnly(v)) errors.push([name, msg]);
    };
    const checkDateNotFuture = (name) => {
      const v = String(d[name] ?? '').trim();
      if (v && v > today) errors.push([name, 'التاريخ لا يمكن أن يكون بعد تاريخ اليوم.']);
    };

    if (dept === 'diwan_docs') {
      reqText('doc_book_num', 'رقم الكتاب');
      checkArabicDigits('doc_book_num', 'فقط ادخل رقم الكتاب بالعربي');
      reqText('doc_delivery_date', 'تاريخ تسليم للقسم المعني');
      checkDateNotFuture('doc_delivery_date');
      reqText('doc_recipient_name', 'اسم المستلم');
      checkArabicDigits('doc_dept_book_num', 'ادخل فقط رقم الكتاب بالعربي');
    } else if (dept === 'diwan') {
      if (!reqText('diwan_record_type', 'نوع السجل في الديوان')) {
        // stop
      } else if (d.diwan_record_type === 'out') {
        reqText('out_mail_kind', 'نوع البريد الصادر');
        reqText('out_serial_num', 'الرقم الصادر');
        checkArabicDigits('out_serial_num');
        reqText('out_date', 'تاريخ الصادر');
        checkDateNotFuture('out_date');
        reqText('out_destination', 'الجهة المرسل إليها');
        if (d.out_destination === '12') reqText('out_other_entity', 'حدد الجهة الأخرى');
        reqText('out_subject', 'مضمون الكتاب / المذكرة');
        checkArabicDigits('out_link_in');
        reqMulti('out_workflow_steps', 'مراحل الإنجاز والتدقيق المنجزة');
      } else if (d.diwan_record_type === 'in') {
        reqText('in_directorate_num', 'الرقم المتسلسل من قبل المديرية');
        checkArabicDigits('in_directorate_num');
        reqText('in_receive_date', 'تاريخ الاستلام في المديرية');
        checkDateNotFuture('in_receive_date');
        checkArabicDigits('in_gov_num');
        checkDateNotFuture('in_gov_date');
        reqText('out_destination_001', 'الجهة الوارد منها');
        checkDateNotFuture('date_ds8vb76');
        reqText('in_subject', 'مضمون الكتاب الوارد');
        reqText('in_process_status', 'حالة المعالجة');
      } else if (d.diwan_record_type === 'internal_mgr') {
        reqText('int_mgr_date', 'التاريخ');
        checkDateNotFuture('int_mgr_date');
        reqText('int_mgr_num', 'الرقم');
        checkArabicDigits('int_mgr_num');
        reqText('int_mgr_type', 'نوع المراسلات الداخلية للمدير');
        reqText('int_mgr_content', 'المضمون');
      }
    } else if (dept === 'hr') {
      reqText('hr_record_type', 'نوع المعاملة في الذاتية');
      reqText('emp_name', 'اسم الموظف');
      if (d.emp_name === 'other_emp') reqText('emp_other_name', 'اسم الموظف (يدوي)');

      if (d.hr_record_type === 'admin_leave') {
        reqText('leave_type', 'نوع الإجازة');
        reqText('admin_leave_start', 'تاريخ بداية الإجازة');
        reqText('admin_leave_end', 'تاريخ نهاية الإجازة');
        if (d.admin_leave_start && d.admin_leave_end) {
          const days = dayDiffInclusive(d.admin_leave_start, d.admin_leave_end);
          if (days !== null && days < 1) {
            errors.push(['admin_leave_end', 'تاريخ النهاية يجب ألا يسبق تاريخ البداية.']);
          } else if (d.leave_type === 'marriage' && days > 5) {
            errors.push(['admin_leave_end', 'إجازة الزواج خمسة أيام كحد أقصى.']);
          }
        }
        if (d.leave_type === 'sick') {
          const approvals = Array.isArray(d.leave_sick_approvals) ? d.leave_sick_approvals : [];
          if (approvals.length !== 2) {
            errors.push(['leave_sick_approvals', 'لا تقبل الإجازة الصحية إلا بتصديق مديرية الصحة ولجنة العاملين في المحافظة.']);
          }
        }
        if (['sick', 'maternity', 'nursing', 'death', 'marriage'].includes(d.leave_type)) {
          if (!d.leave_doc_image) errors.push(['leave_doc_image', 'لا يمكن إرسال الطلب دون إرفاق الوثيقة المطلوبة.']);
        }
        reqMulti('admin_signatures', 'حالة التواقيع المعتمدة');
      } else if (d.hr_record_type === 'hourly_leave') {
        reqText('hourly_leave_date', 'تاريخ الإجازة الساعية');
        if (reqText('hourly_leave_hours', 'عدد الساعات')) {
          const h = Number(d.hourly_leave_hours);
          if (isNaN(h) || h <= 0 || h > 8) errors.push(['hourly_leave_hours', 'عدد الساعات يجب أن يكون بين 0.5 و 8 ساعات']);
        }
        reqMulti('hourly_signatures', 'حالة التواقيع المعتمدة');
      } else if (d.hr_record_type === 'daily_mission') {
        reqText('mission_destination', 'الجهة الموفد إليها');
        reqText('mission_date', 'تاريخ المهمة');
        reqText('mission_reason', 'السبب / الغاية من المهمة');
        reqMulti('mission_signatures', 'حالة التواقيع المعتمدة');
      }
    } else if (dept === 'fleet') {
      reqText('fleet_date', 'التاريخ');
      reqText('fleet_vehicle', 'الآلية');
      reqText('fleet_driver', 'اسم السائق');
      if (d.fleet_driver === 'other_driver') reqText('fleet_driver_other', 'اسم السائق (يدوي)');
      if (d.fleet_odo_start !== '' && d.fleet_odo_start !== undefined && d.fleet_odo_end !== '' && d.fleet_odo_end !== undefined) {
        if (Number(d.fleet_odo_end) < Number(d.fleet_odo_start)) {
          errors.push(['fleet_odo_end', 'عداد الانتهاء يجب أن يكون أكبر أو يساوي عداد البدء!']);
        }
      }
      if (d.fleet_hr_start && !isHourCounter(d.fleet_hr_start)) {
        errors.push(['fleet_hr_start', 'يرجى الإدخال بصيغة دقائق:ثواني مثل 13208:53 (الثواني بين 00 و 59)']);
      }
      if (d.fleet_hr_end && !isHourCounter(d.fleet_hr_end)) {
        errors.push(['fleet_hr_end', 'يرجى الإدخال بصيغة دقائق:ثواني مثل 14012:24 (الثواني بين 00 و 59)']);
      }
      if (d.fleet_fuel_source === 'admin_unit' || d.fleet_fuel_source === 'gas_station') {
        reqText('fleet_fuel_source_detail', 'حدد اسم الوحدة الإدارية أو الكازية');
      }
      if (d.fleet_trips_count !== '' && d.fleet_trips_count !== undefined && Number(d.fleet_trips_count) < 0) {
        errors.push(['fleet_trips_count', 'عدد النقلات يجب أن يكون صفر أو أكثر.']);
      }
    } else if (dept === 'fleet_repair') {
      reqText('repair_date', 'تاريخ الطلب');
      checkDateNotFuture('repair_date');
      reqText('repair_requester', 'مقدم الطلب');
      reqText('repair_vehicle', 'اسم الآلية ونوعها');
      reqText('repair_request_type', 'نوع الطلب');
      if (d.repair_request_type === 'maintenance') {
        reqText('repair_category', 'نوع الصيانة');
        if (d.repair_category === 'other') reqText('repair_category_other', 'حدد نوع الصيانة');
        reqMulti('repair_faults', 'ما هو العطل');
        if (Array.isArray(d.repair_faults) && d.repair_faults.includes('other')) reqText('repair_fault_other', 'حدد العطل الآخر');
        reqText('repair_can_move', 'هل الآلية قادرة على الحركة');
        reqText('repair_description', 'شرح عن العطل');
      } else if (d.repair_request_type === 'oil') {
        reqText('oil_kind', 'الزيت المطلوب تبديله');
        if (d.oil_kind === 'other') reqText('oil_kind_other', 'حدد نوع الزيت الآخر');
        reqText('oil_grade', 'درجة / مواصفة الزيت');
        if (d.oil_grade === 'other') reqText('oil_grade_other', 'حدد الدرجة');
        if (reqText('oil_qty', 'كمية الزيت')) {
          if (Number(d.oil_qty) <= 0) errors.push(['oil_qty', 'أدخل كمية أكبر من صفر.']);
        }
        if (d.oil_last_date && d.repair_date && d.oil_last_date > d.repair_date) {
          errors.push(['oil_last_date', 'يجب ألا يكون تاريخ آخر تبديل زيت بعد تاريخ الطلب.']);
        }
        reqText('oil_current_counter', 'قراءة العداد الحالية');
        if (d.oil_last_counter !== '' && d.oil_last_counter !== undefined &&
            d.oil_current_counter !== '' && d.oil_current_counter !== undefined &&
            Number(d.oil_current_counter) < Number(d.oil_last_counter)) {
          errors.push(['oil_current_counter', 'العداد الحالي يجب ألا يقل عن قراءة آخر تبديل.']);
        }
      }
    } else if (dept === 'warehouse') {
      reqText('wh_date', 'التاريخ');
      checkDateNotFuture('wh_date');
      reqText('wh_move', 'نوع الحركة');
      reqText('wh_giver', 'المُسلِّم');
      if (d.wh_giver === 'other') reqText('wh_giver_other', 'اسم المُسلِّم');
      reqText('wh_taker', 'المستلم');
      if (d.wh_taker === 'other') reqText('wh_taker_other', 'اسم المستلم');
      if (d.wh_move === 'out') reqText('wh_section', 'القسم المستلم للمواد');
      if (!d.wh_doc) errors.push(['wh_doc', 'صورة عن الطلب أو الفاتورة إجباريّة.']);
      if (!Array.isArray(d.wh_items) || d.wh_items.length === 0) {
        errors.push(['wh_items_0_category', 'يجب إضافة مادة واحدة على الأقل.']);
      } else {
        d.wh_items.forEach((item, index) => {
          if (!item.wh_category) errors.push([`wh_items_${index}_category`, 'تصنيف المادة إجباري.']);
          if (!item.wh_item) errors.push([`wh_items_${index}_item`, 'المادة إجبارية.']);
          if (item.wh_item === 'other' && !String(item.wh_item_other || '').trim()) errors.push([`wh_items_${index}_item_other`, 'اسم المادة إجباري.']);
          if (!item.wh_unit) errors.push([`wh_items_${index}_unit`, 'وحدة القياس إجباريّة.']);
          const qty = Number(item.wh_qty);
          if (!item.wh_qty || !Number.isFinite(qty) || qty <= 0) errors.push([`wh_items_${index}_qty`, 'الكمية يجب أن تكون أكبر من صفر.']);
          if (!item.wh_state) errors.push([`wh_items_${index}_state`, 'حالة المادة إجباريّة.']);
        });
      }
    } else if (dept === 'hygiene') {
      reqText('hygiene_record_type', 'نوع المعاملة في قسم النظافة');
      const t = d.hygiene_record_type;
      if (t === 'worker_hiring') {
        reqText('worker_book_num', 'رقم الكتاب');
        checkArabicDigits('worker_book_num');
        reqText('worker_book_date', 'تاريخ الكتاب');
        checkDateNotFuture('worker_book_date');
        reqText('worker_source_entity', 'الجهة الوارد منها');
        if (d.worker_source_entity === '12') reqText('worker_other_entity', 'حدد الجهة الأخرى');
        reqText('worker_book_content', 'محتوى الكتاب');
        reqText('worker_approval_status', 'حالة الموافقة');
      } else if (t === 'financial_grant') {
        reqText('grant_book_num', 'رقم الكتاب');
        checkArabicDigits('grant_book_num');
        reqText('grant_book_date', 'تاريخ الكتاب');
        checkDateNotFuture('grant_book_date');
        reqText('grant_source_entity', 'الجهة الوارد منها');
        if (d.grant_source_entity === '12') reqText('grant_other_entity', 'حدد الجهة الأخرى');
        reqText('grant_beneficiary_unit', 'الوحدة الإدارية المستفيدة');
        reqText('grant_book_content', 'محتوى الكتاب');
        if (reqText('grant_amount_syp', 'قيمة الإعانة')) {
          if (Number(d.grant_amount_syp) < 0) errors.push(['grant_amount_syp', 'يرجى إدخال قيمة صحيحة غير سالبة.']);
        }
        reqText('grant_approval_status', 'حالة الموافقة');
      } else if (t === 'gov_out_processed') {
        reqText('gov_out_mail_kind', 'نوع البريد الصادر');
        reqText('gov_out_serial_num', 'الرقم الصادر');
        checkArabicDigits('gov_out_serial_num');
        reqText('gov_out_date', 'تاريخ الصادر');
        checkDateNotFuture('gov_out_date');
        reqText('gov_out_destination', 'الجهة المرسل إليها');
        if (d.gov_out_destination === '12') reqText('gov_out_other_entity', 'حدد الجهة الأخرى');
        reqText('gov_out_subject', 'مضمون الكتاب / المذكرة');
        checkArabicDigits('gov_out_link_in');
        reqMulti('gov_out_workflow_steps', 'مراحل الإنجاز والتدقيق المنجزة');
      } else if (t === 'containers_need') {
        reqText('containers_book_num', 'رقم الكتاب');
        checkArabicDigits('containers_book_num');
        reqText('containers_book_date', 'تاريخ الكتاب');
        checkDateNotFuture('containers_book_date');
        reqText('containers_source_entity', 'الجهة الوارد منها');
        if (d.containers_source_entity === '12') reqText('containers_other_entity', 'حدد الجهة الأخرى');
        reqText('containers_beneficiary_unit', 'الوحدة الإدارية المستفيدة');
        reqText('containers_book_content', 'محتوى الكتاب');
        if (reqText('containers_needed_count', 'عدد المطلوب للحاويات')) {
          if (Number(d.containers_needed_count) < 0) errors.push(['containers_needed_count', 'يرجى إدخال عدد صحيح غير سالب.']);
        }
        reqText('containers_approval_status', 'حالة الموافقة');
      } else if (t === 'est_boq') {
        reqText('boq_book_num', 'رقم الكتاب');
        checkArabicDigits('boq_book_num');
        reqText('boq_book_date', 'تاريخ الكتاب');
        checkDateNotFuture('boq_book_date');
        reqText('boq_source_entity', 'الجهة الوارد منها');
        if (d.boq_source_entity === '12') reqText('boq_other_entity', 'حدد الجهة الأخرى');
        reqText('boq_beneficiary_unit', 'الوحدة الإدارية المستفيدة');
        reqText('boq_book_content', 'محتوى الكتاب');
        if (d.boq_value_syp !== '' && d.boq_value_syp !== undefined && Number(d.boq_value_syp) < 0) {
          errors.push(['boq_value_syp', 'يرجى إدخال قيمة صحيحة غير سالبة.']);
        }
        reqText('boq_approval_status', 'حالة الموافقة');
      }
    }

    if (errors.length > 0) {
      errors.forEach(([name, msg]) => setFieldError(name, msg));
      const firstWrap = document.querySelector(`[data-field-wrap="${errors[0][0]}"]`);
      if (firstWrap) firstWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast(`يوجد ${errors.length} ملاحظة بحاجة للتصحيح قبل الرفع.`, 'error');
      return false;
    }
    return true;
  }

  function buildRecordFromForm() {
    const dept = state.auth.department;
    const d = JSON.parse(JSON.stringify(state.formData));

    // تطبيق كافة الحسابات التلقائية تماماً مثل الكوبو
    let subtype = dept;
    if (dept === 'diwan') subtype = d.diwan_record_type || 'diwan';
    if (dept === 'hr') {
      subtype = d.hr_record_type || 'hr';
      if (subtype === 'admin_leave') {
        const days = dayDiffInclusive(d.admin_leave_start, d.admin_leave_end);
        d.admin_leave_days = days > 0 ? days : 0;
        d.leave_salary_deduction_days = d.leave_type === 'unpaid' ? d.admin_leave_days : 0;
        const docMap = { sick: 'التقرير الطبي المصدق', maternity: 'بيان الولادة', nursing: 'بيان الولادة', death: 'تقرير الوفاة', marriage: 'شهادة الزواج' };
        d.leave_doc_name = docMap[d.leave_type] || '';
      }
    }
    if (dept === 'fleet') {
      const calcs = computeFleetCalculations(d);
      d.fleet_day = calcs.day;
      d.fleet_vehicle_num = calcs.vehicleNum;
      d.fleet_distance_km = calcs.hasDistance ? calcs.distanceKm : '';
      d.fleet_start_total_sec = calcs.hasHours ? calcs.startSec : '';
      d.fleet_end_total_sec = calcs.hasHours ? calcs.endSec : '';
      d.fleet_diff_sec = calcs.hasHours ? calcs.diffSec : '';
      d.fleet_work_hours = calcs.hasHours ? calcs.workHours : '';
      d.fleet_work_minutes = calcs.hasHours ? calcs.workMinutes : '';
      d.fleet_work_seconds = calcs.hasHours ? calcs.workSeconds : '';
      d.fleet_work_total_minutes = calcs.hasHours ? calcs.workTotalMinutes : '';
      d.fleet_calibration = calcs.calibration;
    }
    if (dept === 'hygiene') subtype = d.hygiene_record_type || 'hygiene';

    const now = new Date().toISOString();
    return {
      id: state.editingId || genId(),
      isSample: false,
      createdAt: state.editingId ? (state.records.find((r) => r.id === state.editingId)?.createdAt || now) : now,
      updatedAt: now,
      department: dept,
      subtype,
      enteredBy: state.auth.employee,
      data: d
    };
  }

  // ====== Archive Rendering & Filtering ======
  function getFilteredRecords() {
    const q = ($('filterSearch')?.value || '').trim().toLowerCase();
    const dept = $('filterDept')?.value || '';
    const status = $('filterStatus')?.value || '';
    const dateFrom = $('filterDateFrom')?.value || '';

    return [...state.records]
      .filter((r) => {
        if (dept && r.department !== dept) return false;
        if (status && getRecordStatusInfo(r).code !== status) return false;
        const rDate = getRecordDate(r);
        if (dateFrom && rDate && rDate < dateFrom) return false;
        if (q) {
          const hay = [
            r.id,
            getDeptMeta(r.department).label,
            getSubtypeLabel(r),
            getRecordRef(r),
            getRecordSummary(r),
            getChoiceLabel('lx9ad87', r.enteredBy),
            rDate,
            ...Object.values(r.data || {}).filter((v) => typeof v === 'string' && !v.startsWith('data:image'))
          ].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (getRecordDate(b) || '').localeCompare(getRecordDate(a) || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
  }

  function renderRecords() {
    const list = getFilteredRecords();
    $('recordsShownCount').textContent = `عرض ${list.length} من أصل ${state.records.length} سجل`;

    const tableWrap = $('recordsTableContainer');
    const cardsWrap = $('recordsCardsContainer');

    if (state.recordsView === 'table') {
      tableWrap.classList.remove('hidden');
      cardsWrap.classList.add('hidden');
      if (list.length === 0) {
        tableWrap.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><div>لا توجد سجلات مطابقة لمعايير البحث الحالية.</div></div>`;
        return;
      }
      tableWrap.innerHTML = `
        <table class="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>القسم / نوع المعاملة</th>
              <th>الرقم / المرجع</th>
              <th>التاريخ</th>
              <th>الملخص الواضح</th>
              <th>مُدخل البيانات</th>
              <th>الحالة</th>
              <th>مرفق</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            ${list.map((r, i) => {
              const dm = getDeptMeta(r.department);
              const st = getRecordStatusInfo(r);
              const hasImg = Boolean(getRecordImage(r));
              return `
                <tr>
                  <td><strong>${i + 1}</strong></td>
                  <td>
                    <span class="badge" style="background:${dm.color}18;color:${dm.color};">${esc(dm.short)}</span>
                    <div class="text-sm" style="font-weight:700;margin-top:3px;">${esc(getSubtypeLabel(r))}</div>
                    ${r.isSample ? '<span class="badge badge-gray" style="font-size:0.66rem;margin-top:2px;">مثال تجريبي</span>' : ''}
                  </td>
                  <td style="font-weight:700;">${esc(getRecordRef(r))}</td>
                  <td style="white-space:nowrap;">${esc(getRecordDate(r))}</td>
                  <td class="td-summary" title="${esc(getRecordSummary(r))}">${esc(getRecordSummary(r))}</td>
                  <td style="white-space:nowrap;">${esc(getChoiceLabel('lx9ad87', r.enteredBy))}</td>
                  <td><span class="badge ${st.cls}">${esc(st.label)}</span></td>
                  <td style="text-align:center;">${hasImg ? '📎' : '—'}</td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="btn btn-primary btn-sm" onclick="openDetailModal('${esc(r.id)}')">عرض</button>
                      <button type="button" class="btn btn-outline btn-sm" onclick="editRecord('${esc(r.id)}')">تعديل</button>
                      <button type="button" class="btn btn-danger btn-sm" onclick="deleteRecord('${esc(r.id)}')">حذف</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    } else {
      tableWrap.classList.add('hidden');
      cardsWrap.classList.remove('hidden');
      if (list.length === 0) {
        cardsWrap.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🔍</div><div>لا توجد سجلات مطابقة لمعايير البحث الحالية.</div></div>`;
        return;
      }
      cardsWrap.innerHTML = list.map((r) => {
        const dm = getDeptMeta(r.department);
        const st = getRecordStatusInfo(r);
        const img = getRecordImage(r);
        return `
          <div class="record-card" style="--rc-color:${dm.color};">
            <div class="record-card-top">
              <div>
                <span class="badge" style="background:${dm.color}18;color:${dm.color};">${esc(dm.short)}</span>
                ${r.isSample ? '<span class="badge badge-gray">مثال تجريبي</span>' : ''}
                <div class="record-card-title mt-2">${esc(getSubtypeLabel(r))}</div>
              </div>
              <span class="badge ${st.cls}">${esc(st.label)}</span>
            </div>
            <div class="record-card-meta">
              <span>📅 ${esc(getRecordDate(r))}</span>
              <span>🔢 ${esc(getRecordRef(r))}</span>
              <span>👤 ${esc(getChoiceLabel('lx9ad87', r.enteredBy))}</span>
            </div>
            <div class="record-card-summary">${esc(getRecordSummary(r))}</div>
            ${img ? `<img src="${esc(img)}" alt="مرفق" style="width:100%;height:120px;object-fit:cover;border-radius:6px;border:1px solid var(--border);cursor:zoom-in;" onclick="openRecordImageLightbox('${esc(r.id)}', '${esc(getSubtypeLabel(r))}')" />` : ''}
            <div class="record-card-foot">
              <button type="button" class="btn btn-primary btn-sm" onclick="openDetailModal('${esc(r.id)}')">عرض التفاصيل</button>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-outline btn-sm" onclick="editRecord('${esc(r.id)}')">تعديل</button>
                <button type="button" class="btn btn-danger btn-sm" onclick="deleteRecord('${esc(r.id)}')">حذف</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // ====== Record Detail Modal (Shows Every Single Field Clearly) ======
  function buildDetailRows(r) {
    const d = r.data || {};
    const rows = [
      { label: 'مُعرّف السجل', value: r.id, cls: '' },
      { label: 'القسم', value: getDeptMeta(r.department).label, cls: '' },
      { label: 'نوع المعاملة', value: getSubtypeLabel(r), cls: '' },
      { label: 'مُدخل البيانات', value: getChoiceLabel('lx9ad87', r.enteredBy), cls: '' },
      ...(r.source === 'kobo' ? [{ label: 'المصدر', value: 'مشروع Kobo', cls: '' }] : [])
    ];

    const add = (label, value, full = false, highlight = false, isImage = false) => {
      if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) return;
      rows.push({ label, value, full, highlight, isImage });
    };

    if (r.department === 'diwan_docs') {
      add('رقم الكتاب', d.doc_book_num);
      add('تاريخ تسليم للقسم المعني', d.doc_delivery_date);
      add('اسم المستلم', d.doc_recipient_name);
      add('رقم الكتاب لدى القسم المعين', d.doc_dept_book_num);
    } else if (r.subtype === 'out') {
      add('نوع البريد الصادر', getChoiceLabel('out_mail_kind_list', d.out_mail_kind));
      add('نوع البريد (أخرى)', d.text_xb8wf15);
      add('الرقم الصادر من مديرية النظافة', d.out_serial_num);
      add('تاريخ الصادر', d.out_date);
      add('الجهة المرسل إليها', getChoiceLabel('entity_list', d.out_destination));
      const ru = resolveRegionUnit(d, 'out', 'name_region');
      add('المنطقة / الوحدة الإدارية', [ru.region, ru.unit].filter(Boolean).join(' - '));
      add('الجهة الأخرى', d.out_other_entity);
      add('ربط برقم الوارد', d.out_link_in);
      add('مضمون الكتاب / المذكرة', d.out_subject, true);
      add('مراحل الإنجاز والتدقيق المنجزة', getMultiLabels('out_workflow_list', d.out_workflow_steps), true);
      add('طريقة النسخ والتسليم', getMultiLabels('ui0id99', d.select_multiple_js9cr87), true);
      add('ملاحظات الديوان (صادر)', d.out_notes, true);
      add('صورة للكتاب', d.image_ao1xr29, true, false, true);
    } else if (r.subtype === 'in') {
      add('نوع الوارد', getChoiceLabel('xs8hj46', d.select_one_lj3xd89));
      add('الرقم المتسلسل من قبل المديرية', d.in_directorate_num);
      add('تاريخ الاستلام في المديرية', d.in_receive_date);
      add('الرقم الوارد من المحافظة أو المديرية', d.in_gov_num);
      add('تاريخه بالمحافظة', d.in_gov_date);
      add('الجهة الوارد منها', getChoiceLabel('au8wl73', d.out_destination_001));
      const ru = resolveRegionUnit(d, 'in', 'name_region_in');
      add('المنطقة / الوحدة الإدارية', [ru.region, ru.unit].filter(Boolean).join(' - '));
      add('تاريخه من جهته الأساسية', d.date_ds8vb76);
      add('مضمون الكتاب الوارد', d.in_subject, true);
      add('حالة المعالجة', getChoiceLabel('in_status_list', d.in_process_status));
      add('القسم المعني', getChoiceLabel('ye8hi73', d.select_one_mm0jz51));
      add('صورة عن الكتاب الوارد', d.image_oy8os80, true, false, true);
    } else if (r.subtype === 'internal_mgr') {
      add('1- التاريخ', d.int_mgr_date);
      add('2- الرقم', d.int_mgr_num);
      add('3- نوع المراسلات الداخلية للمدير', getChoiceLabel('internal_mgr_type_list', d.int_mgr_type));
      add('نوع المراسلة (أخرى)', d.text_ck9uo34);
      add('4- المضمون', d.int_mgr_content, true);
      add('5- صورة عنه', d.int_mgr_image, true, false, true);
    } else if (r.department === 'hr') {
      const emp = d.emp_name === 'other_emp' ? d.emp_other_name : getChoiceLabel('emp_list', d.emp_name);
      add('اسم الموظف', emp, false, true);
      if (r.subtype === 'admin_leave') {
        add('نوع الإجازة', getChoiceLabel('leave_type_list', d.leave_type));
        add('تاريخ البداية', d.admin_leave_start);
        add('تاريخ النهاية', d.admin_leave_end);
        add('مدة الإجازة (محسوب تلقائياً)', d.admin_leave_days ? `${d.admin_leave_days} يوم` : '', false, true);
        if (d.leave_type === 'unpaid') add('أيام الخصم من الراتب', `${d.leave_salary_deduction_days || d.admin_leave_days || 0} يوم`, false, true);
        add('التصديقات على التقرير الطبي', getMultiLabels('sick_approval_list', d.leave_sick_approvals), true);
        add('حالة التواقيع المعتمدة', getMultiLabels('sig_list', d.admin_signatures), true);
        add(`الوثيقة المرفقة: ${d.leave_doc_name || ''}`, d.leave_doc_image, true, false, true);
      } else if (r.subtype === 'hourly_leave') {
        add('تاريخ الإجازة الساعية', d.hourly_leave_date);
        add('عدد الساعات', d.hourly_leave_hours ? `${d.hourly_leave_hours} ساعة` : '', false, true);
        add('حالة التواقيع المعتمدة', getMultiLabels('sig_list', d.hourly_signatures), true);
      } else if (r.subtype === 'daily_mission') {
        add('الجهة الموفد إليها', d.mission_destination);
        add('تاريخ المهمة', d.mission_date);
        add('اليوم', getMultiLabels('ze1ua86', d.select_multiple_dq0jl86));
        add('السبب / الغاية من المهمة', d.mission_reason, true);
        add('حالة التواقيع المعتمدة', getMultiLabels('sig_list', d.mission_signatures), true);
      }
    } else if (r.department === 'fleet') {
      add('التاريخ', d.fleet_date);
      add('اليوم (تلقائي)', d.fleet_day);
      add('الآلية', getChoiceLabel('vehicle_list', d.fleet_vehicle), false, true);
      add('رقم الآلية (تلقائي)', d.fleet_vehicle_num || getVehiclePlate(d.fleet_vehicle), false, true);
      add('اسم السائق', d.fleet_driver === 'other_driver' ? d.fleet_driver_other : getChoiceLabel('driver_list', d.fleet_driver));
      add('الحالة الفنية', getChoiceLabel('tech_status_list', d.fleet_tech_status));
      add('عداد الكيلومتراج - البدء', d.fleet_odo_start);
      add('عداد الكيلومتراج - الانتهاء', d.fleet_odo_end);
      add('المسافة المقطوعة (تلقائياً)', d.fleet_distance_km !== '' && d.fleet_distance_km !== undefined ? `${d.fleet_distance_km} كم` : '', false, true);
      add('عدد النقلات', d.fleet_trips_count);
      add('عداد ساعة البدء', d.fleet_hr_start);
      add('عداد ساعة الانتهاء', d.fleet_hr_end);
      if (d.fleet_work_hours !== '' && d.fleet_work_hours !== undefined) {
        add('ساعات العمل المحسوبة تلقائياً', `${d.fleet_work_hours} ساعة و ${d.fleet_work_minutes} دقيقة و ${d.fleet_work_seconds} ثانية (الإجمالي: ${d.fleet_work_total_minutes} دقيقة)`, true, true);
      }
      add('كمية المحروقات (لتر)', d.fleet_fuel_qty ? `${d.fleet_fuel_qty} لتر` : '');
      add('مصدر التعبئة', getChoiceLabel('fuel_source_list', d.fleet_fuel_source));
      add('الوحدة الإدارية / الكازية', d.fleet_fuel_source_detail);
      add('المعايرة اليومية (تلقائي)', d.fleet_calibration !== '' && d.fleet_calibration !== undefined ? `${d.fleet_calibration} لتر/كم` : '', false, true);
      add('مكان العمل', d.fleet_work_location, true);
      add('ملاحظات', d.fleet_notes, true);
    } else if (r.subtype === 'worker_hiring') {
      add('رقم الكتاب', d.worker_book_num);
      add('تاريخ الكتاب', d.worker_book_date);
      add('الجهة الوارد منها', getChoiceLabel('au8wl73', d.worker_source_entity));
      const ru = resolveRegionUnit(d, 'worker', 'name_region_worker');
      add('المنطقة / الوحدة الإدارية', [ru.region, ru.unit].filter(Boolean).join(' - '));
      add('الجهة الأخرى', d.worker_other_entity);
      add('حالة الموافقة', getChoiceLabel('approval_status_list', d.worker_approval_status), false, true);
      add('تاريخ تحريره', d.worker_draft_date);
      add('محتوى الكتاب', d.worker_book_content, true);
      add('ملاحظات', d.worker_notes, true);
    } else if (r.subtype === 'financial_grant') {
      add('رقم الكتاب', d.grant_book_num);
      add('تاريخ الكتاب', d.grant_book_date);
      add('الجهة الوارد منها', getChoiceLabel('au8wl73', d.grant_source_entity));
      const ru = resolveRegionUnit(d, 'grant', 'name_region_grant');
      add('المنطقة / الوحدة الإدارية', [ru.region, ru.unit].filter(Boolean).join(' - '));
      add('الجهة الأخرى', d.grant_other_entity);
      add('الوحدة الإدارية المستفيدة', d.grant_beneficiary_unit);
      add('قيمة الإعانة (ل.س جديدة)', `${formatNumber(d.grant_amount_syp)} ل.س`, false, true);
      add('حالة الموافقة', getChoiceLabel('approval_status_list', d.grant_approval_status), false, true);
      add('تاريخ تحريره', d.grant_draft_date);
      add('محتوى الكتاب', d.grant_book_content, true);
      add('ملاحظات', d.grant_notes, true);
    } else if (r.subtype === 'gov_out_processed') {
      add('نوع البريد الصادر', getChoiceLabel('out_mail_kind_list', d.gov_out_mail_kind));
      add('الرقم الصادر من مديرية النظافة', d.gov_out_serial_num);
      add('تاريخ الصادر', d.gov_out_date);
      add('الجهة المرسل إليها', getChoiceLabel('entity_list', d.gov_out_destination));
      const ru = resolveRegionUnit(d, 'gov_out', 'name_region_gov_out');
      add('المنطقة / الوحدة الإدارية', [ru.region, ru.unit].filter(Boolean).join(' - '));
      add('الجهة الأخرى', d.gov_out_other_entity);
      add('ربط برقم الوارد', d.gov_out_link_in);
      add('مضمون الكتاب / المذكرة', d.gov_out_subject, true);
      add('مراحل الإنجاز والتدقيق المنجزة', getMultiLabels('out_workflow_list', d.gov_out_workflow_steps), true);
      add('طريقة النسخ والتسليم', getMultiLabels('wa47w14', d.select_multiple_ls9xk71), true);
      add('ملاحظات (صادر المحافظة)', d.gov_out_notes, true);
      add('صورة للكتاب', d.gov_out_image, true, false, true);
    } else if (r.subtype === 'containers_need') {
      add('رقم الكتاب', d.containers_book_num);
      add('تاريخ الكتاب', d.containers_book_date);
      add('الجهة الوارد منها', getChoiceLabel('au8wl73', d.containers_source_entity));
      const ru = resolveRegionUnit(d, 'containers', 'name_region_containers');
      add('المنطقة / الوحدة الإدارية', [ru.region, ru.unit].filter(Boolean).join(' - '));
      add('الجهة الأخرى', d.containers_other_entity);
      add('الوحدة الإدارية المستفيدة', d.containers_beneficiary_unit);
      add('عدد الحاويات المطلوبة', `${formatNumber(d.containers_needed_count)} حاوية`, false, true);
      add('حالة الموافقة', getChoiceLabel('approval_status_list', d.containers_approval_status), false, true);
      add('تاريخ تحريره', d.containers_draft_date);
      add('محتوى الكتاب', d.containers_book_content, true);
      add('ملاحظات', d.containers_notes, true);
    } else if (r.subtype === 'est_boq') {
      add('حالة الأساس للكشف التقديري', d.boq_basis_type, true);
      add('رقم الكتاب', d.boq_book_num);
      add('تاريخ الكتاب', d.boq_book_date);
      add('الجهة الوارد منها', getChoiceLabel('au8wl73', d.boq_source_entity));
      const ru = resolveRegionUnit(d, 'boq', 'name_region_boq');
      add('المنطقة / الوحدة الإدارية', [ru.region, ru.unit].filter(Boolean).join(' - '));
      add('الجهة الأخرى', d.boq_other_entity);
      add('الوحدة الإدارية المستفيدة', d.boq_beneficiary_unit);
      add('قيمة الكشف (ل.س جديدة)', d.boq_value_syp ? `${formatNumber(d.boq_value_syp)} ل.س` : '', false, true);
      add('حالة الموافقة', getChoiceLabel('approval_status_list', d.boq_approval_status), false, true);
      add('تاريخ تحريره', d.boq_draft_date);
      add('محتوى الكتاب', d.boq_book_content, true);
      add('ملاحظات', d.boq_notes, true);
    } else if (r.department === 'fleet_repair') {
      add('تاريخ الطلب', d.repair_date);
      add('مقدم الطلب', d.repair_requester);
      add('اسم الآلية ونوعها', getChoiceLabel('vehicle_list', d.repair_vehicle), false, true);
      add('رقم اللوحة (تلقائي)', d.repair_vehicle ? getVehiclePlate(d.repair_vehicle) : '');
      add('نوع الطلب', getChoiceLabel('repair_request_list', d.repair_request_type));
      if (d.repair_request_type === 'maintenance') {
        add('نوع الصيانة', d.repair_category === 'other' ? d.repair_category_other : getChoiceLabel('repair_cat_list', d.repair_category));
        add('الأعطال', getMultiLabels('repair_fault_list', d.repair_faults), true);
        add('العطل الآخر', d.repair_fault_other);
        add('هل الآلية قادرة على الحركة؟', getChoiceLabel('yes_no_list', d.repair_can_move));
        add('شرح عن العطل', d.repair_description, true);
      } else if (d.repair_request_type === 'oil') {
        add('الزيت المطلوب تبديله', d.oil_kind === 'other' ? d.oil_kind_other : getChoiceLabel('oil_kind_list', d.oil_kind));
        add('درجة / مواصفة الزيت', d.oil_grade === 'other' ? d.oil_grade_other : getChoiceLabel('oil_grade_list', d.oil_grade));
        add('كمية الزيت', d.oil_qty ? `${d.oil_qty} لتر` : '');
        add('الفلاتر المبدلة', getMultiLabels('oil_filter_list', d.oil_filters), true);
        add('تاريخ آخر تبديل زيت', d.oil_last_date);
        add('قراءة العداد عند آخر تبديل', d.oil_last_counter);
        add('قراءة العداد الحالية', d.oil_current_counter);
        if (d.oil_last_counter !== '' && d.oil_current_counter !== '' && d.oil_last_counter !== undefined && d.oil_current_counter !== undefined) {
          add('المقطوع منذ آخر تبديل', `${Number(d.oil_current_counter) - Number(d.oil_last_counter)} وحدة`, false, true);
        }
        add('ملاحظات', d.oil_notes, true);
      }
    } else if (r.department === 'warehouse') {
      add('التاريخ', d.wh_date);
      add('نوع الحركة', getChoiceLabel('wh_move_list', d.wh_move), false, true);
      add('المُسلِّم', d.wh_giver === 'other' ? d.wh_giver_other : getChoiceLabel('wh_party_list', d.wh_giver));
      add('المستلم', d.wh_taker === 'other' ? d.wh_taker_other : getChoiceLabel('wh_party_list', d.wh_taker));
      add('القسم المستلم للمواد', getChoiceLabel('wh_section_list', d.wh_section));
      if (Array.isArray(d.wh_items)) {
        d.wh_items.forEach((item, index) => {
          const itemName = item.wh_item === 'other' ? item.wh_item_other : getChoiceLabel('wh_item_list', item.wh_item);
          add(`المادة ${index + 1}`, `${getChoiceLabel('wh_cat_list', item.wh_category)} — ${itemName || '—'} — ${item.wh_qty || 0} ${getChoiceLabel('wh_unit_list', item.wh_unit)} — حالة: ${getChoiceLabel('wh_state_list', item.wh_state)}`, true);
        });
      }
      add('صورة عن الطلب أو الفاتورة', d.wh_doc, true, false, true);
    }

    return rows;
  }

  function renderDetailGridHtml(r) {
    const rows = buildDetailRows(r);
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;padding-bottom:10px;border-bottom:2px solid var(--primary);flex-wrap:wrap;">
        <div>
          <div style="font-size:1.1rem;font-weight:800;color:var(--primary-dark);">مديرية النظافة — ${esc(getSubtypeLabel(r))}</div>
          <div class="text-sm text-muted">تاريخ الحفظ: ${esc((r.updatedAt || r.createdAt || '').slice(0, 16).replace('T', ' '))}</div>
        </div>
        <span class="badge ${getRecordStatusInfo(r).cls}" style="font-size:0.86rem;padding:6px 12px;">${esc(getRecordStatusInfo(r).label)}</span>
      </div>
      <div class="detail-grid">
        ${rows.map((row) => `
          <div class="detail-item ${row.full ? 'full' : ''} ${row.highlight ? 'highlight' : ''}">
            <div class="detail-label">${esc(row.label)}</div>
            ${row.isImage
              ? `<img src="${esc(row.value)}" class="detail-image" alt="${esc(row.label)}" onclick="openRecordImageLightbox('${esc(r.id)}', '${esc(row.label)}')" />`
              : `<div class="detail-value">${esc(row.value)}</div>`
            }
          </div>
        `).join('')}
      </div>
    `;
  }

  window.openDetailModal = function (id, draftRecord = null) {
    const r = draftRecord || state.records.find((x) => x.id === id);
    if (!r) return;
    state.activeDetailRecord = r;
    $('detailModalTitle').textContent = draftRecord ? 'معاينة المعاملة قبل الرفع' : `تفاصيل المعاملة: ${getRecordRef(r)}`;
    $('detailModalBody').innerHTML = renderDetailGridHtml(r);
    $('detailModalFooter').innerHTML = draftRecord
      ? `
        <button type="button" class="btn btn-outline" data-close-modal="detailModalBackdrop">العودة للتعديل</button>
        <button type="button" class="btn btn-success" id="btnConfirmSaveFromPreview">⬆️ تأكيد الحفظ والرفع</button>
      `
      : `
        <button type="button" class="btn btn-outline" onclick="window.print()">🖨️ طباعة / PDF</button>
        <button type="button" class="btn btn-outline" onclick="exportSingleRecordJson('${esc(r.id)}')">💾 تنزيل JSON</button>
        <button type="button" class="btn btn-primary" onclick="closeModal('detailModalBackdrop');editRecord('${esc(r.id)}')">✏️ تعديل</button>
        <button type="button" class="btn btn-outline" data-close-modal="detailModalBackdrop">إغلاق</button>
      `;
    if (draftRecord) {
      $('btnConfirmSaveFromPreview').addEventListener('click', () => {
        closeModal('detailModalBackdrop');
        submitFormAction();
      });
    }
    $('detailModalBackdrop').classList.add('open');
  };

  window.editRecord = function (id) {
    const r = state.records.find((x) => x.id === id);
    if (!r) return;
    state.editingId = r.id;
    state.formData = JSON.parse(JSON.stringify(r.data || {}));
    state.auth.department = r.department;
    const emp = window.KOBO_CHOICES.lx9ad87.find((e) => e.name === r.enteredBy && e.allowed_depts.includes(r.department))
      || window.KOBO_CHOICES.lx9ad87.find((e) => e.allowed_depts.includes(r.department));
    if (emp) {
      state.auth.employee = emp.name;
      state.auth.pin = emp.pin;
    }
    syncAuthInputs();
    checkAuth();
    $('koboForm').dataset.renderedDept = r.department;
    renderDynamicForm();
    $('editingBannerText').textContent = `أنت تقوم الآن بتعديل السجل (${r.id}) — ${getSubtypeLabel(r)}`;
    $('editingBanner').classList.remove('hidden');
    $('btnSubmitForm').textContent = '💾 حفظ التعديلات على السجل';
    switchTab('form');
  };

  window.deleteRecord = function (id) {
    const r = state.records.find((x) => x.id === id);
    if (!r) return;
    if (!confirm(`هل أنت متأكد من حذف المعاملة (${getRecordRef(r)} - ${getSubtypeLabel(r)})؟`)) return;
    state.records = state.records.filter((x) => x.id !== id);
    saveRecords();
    deleteRemoteRecord(id);
    renderRecords();
    renderDashboard();
    showToast('تم حذف السجل بنجاح.', 'info');
  };

  window.closeModal = function (id) {
    $(id)?.classList.remove('open');
  };

  // ====== Export Helpers (Excel Multi-Sheet, CSV, JSON) ======
  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 250);
  }

  // جميع أعمدة التصدير الجدولي (CSV & Excel)
  const CSV_COLUMNS = [
    { key: 'id', label: 'معرف_السجل' },
    { key: 'department', label: 'كود_القسم' },
    { key: 'department_label', label: 'القسم' },
    { key: 'subtype', label: 'كود_المعاملة' },
    { key: 'subtype_label', label: 'نوع_المعاملة' },
    { key: 'enteredBy', label: 'كود_المدخل' },
    { key: 'enteredBy_label', label: 'مدخل_البيانات' },
    { key: 'ref_num', label: 'الرقم_المرجعي' },
    { key: 'record_date', label: 'التاريخ_الرئيسي' },
    { key: 'region_label', label: 'المنطقة' },
    { key: 'admin_unit_label', label: 'الوحدة_الإدارية' },
    { key: 'status_label', label: 'الحالة' },
    { key: 'summary', label: 'الملخص' },
    { key: 'createdAt', label: 'وقت_الإنشاء' },
    // All Kobo data fields (without massive base64 image data in CSV)
    { key: 'doc_book_num', label: 'doc_book_num' },
    { key: 'doc_delivery_date', label: 'doc_delivery_date' },
    { key: 'doc_recipient_name', label: 'doc_recipient_name' },
    { key: 'doc_dept_book_num', label: 'doc_dept_book_num' },
    { key: 'out_mail_kind', label: 'out_mail_kind' },
    { key: 'text_xb8wf15', label: 'text_xb8wf15' },
    { key: 'out_serial_num', label: 'out_serial_num' },
    { key: 'out_date', label: 'out_date' },
    { key: 'out_destination', label: 'out_destination' },
    { key: 'name_region', label: 'name_region' },
    { key: 'out_other_entity', label: 'out_other_entity' },
    { key: 'out_subject', label: 'out_subject' },
    { key: 'out_link_in', label: 'out_link_in' },
    { key: 'out_workflow_steps', label: 'out_workflow_steps' },
    { key: 'select_multiple_js9cr87', label: 'select_multiple_js9cr87' },
    { key: 'out_notes', label: 'out_notes' },
    { key: 'select_one_lj3xd89', label: 'select_one_lj3xd89' },
    { key: 'in_directorate_num', label: 'in_directorate_num' },
    { key: 'in_receive_date', label: 'in_receive_date' },
    { key: 'in_gov_num', label: 'in_gov_num' },
    { key: 'in_gov_date', label: 'in_gov_date' },
    { key: 'out_destination_001', label: 'out_destination_001' },
    { key: 'name_region_in', label: 'name_region_in' },
    { key: 'date_ds8vb76', label: 'date_ds8vb76' },
    { key: 'in_subject', label: 'in_subject' },
    { key: 'in_process_status', label: 'in_process_status' },
    { key: 'select_one_mm0jz51', label: 'select_one_mm0jz51' },
    { key: 'int_mgr_date', label: 'int_mgr_date' },
    { key: 'int_mgr_num', label: 'int_mgr_num' },
    { key: 'int_mgr_type', label: 'int_mgr_type' },
    { key: 'text_ck9uo34', label: 'text_ck9uo34' },
    { key: 'int_mgr_content', label: 'int_mgr_content' },
    { key: 'hr_record_type', label: 'hr_record_type' },
    { key: 'emp_name', label: 'emp_name' },
    { key: 'emp_other_name', label: 'emp_other_name' },
    { key: 'leave_type', label: 'leave_type' },
    { key: 'admin_leave_start', label: 'admin_leave_start' },
    { key: 'admin_leave_end', label: 'admin_leave_end' },
    { key: 'admin_leave_days', label: 'admin_leave_days' },
    { key: 'leave_salary_deduction_days', label: 'leave_salary_deduction_days' },
    { key: 'leave_sick_approvals', label: 'leave_sick_approvals' },
    { key: 'admin_signatures', label: 'admin_signatures' },
    { key: 'hourly_leave_date', label: 'hourly_leave_date' },
    { key: 'hourly_leave_hours', label: 'hourly_leave_hours' },
    { key: 'hourly_signatures', label: 'hourly_signatures' },
    { key: 'mission_destination', label: 'mission_destination' },
    { key: 'mission_date', label: 'mission_date' },
    { key: 'select_multiple_dq0jl86', label: 'select_multiple_dq0jl86' },
    { key: 'mission_reason', label: 'mission_reason' },
    { key: 'mission_signatures', label: 'mission_signatures' },
    { key: 'fleet_date', label: 'fleet_date' },
    { key: 'fleet_day', label: 'fleet_day' },
    { key: 'fleet_vehicle', label: 'fleet_vehicle' },
    { key: 'fleet_vehicle_num', label: 'fleet_vehicle_num' },
    { key: 'fleet_driver', label: 'fleet_driver' },
    { key: 'fleet_driver_other', label: 'fleet_driver_other' },
    { key: 'fleet_odo_start', label: 'fleet_odo_start' },
    { key: 'fleet_odo_end', label: 'fleet_odo_end' },
    { key: 'fleet_distance_km', label: 'fleet_distance_km' },
    { key: 'fleet_hr_start', label: 'fleet_hr_start' },
    { key: 'fleet_hr_end', label: 'fleet_hr_end' },
    { key: 'fleet_work_hours', label: 'fleet_work_hours' },
    { key: 'fleet_work_minutes', label: 'fleet_work_minutes' },
    { key: 'fleet_work_seconds', label: 'fleet_work_seconds' },
    { key: 'fleet_work_total_minutes', label: 'fleet_work_total_minutes' },
    { key: 'fleet_fuel_qty', label: 'fleet_fuel_qty' },
    { key: 'fleet_fuel_source', label: 'fleet_fuel_source' },
    { key: 'fleet_fuel_source_detail', label: 'fleet_fuel_source_detail' },
    { key: 'fleet_work_location', label: 'fleet_work_location' },
    { key: 'fleet_trips_count', label: 'fleet_trips_count' },
    { key: 'fleet_tech_status', label: 'fleet_tech_status' },
    { key: 'fleet_notes', label: 'fleet_notes' },
    { key: 'fleet_calibration', label: 'fleet_calibration' },
    { key: 'worker_book_num', label: 'worker_book_num' },
    { key: 'worker_book_date', label: 'worker_book_date' },
    { key: 'worker_source_entity', label: 'worker_source_entity' },
    { key: 'name_region_worker', label: 'name_region_worker' },
    { key: 'worker_other_entity', label: 'worker_other_entity' },
    { key: 'worker_book_content', label: 'worker_book_content' },
    { key: 'worker_approval_status', label: 'worker_approval_status' },
    { key: 'worker_notes', label: 'worker_notes' },
    { key: 'worker_draft_date', label: 'worker_draft_date' },
    { key: 'grant_book_num', label: 'grant_book_num' },
    { key: 'grant_book_date', label: 'grant_book_date' },
    { key: 'grant_source_entity', label: 'grant_source_entity' },
    { key: 'name_region_grant', label: 'name_region_grant' },
    { key: 'grant_other_entity', label: 'grant_other_entity' },
    { key: 'grant_beneficiary_unit', label: 'grant_beneficiary_unit' },
    { key: 'grant_book_content', label: 'grant_book_content' },
    { key: 'grant_amount_syp', label: 'grant_amount_syp' },
    { key: 'grant_approval_status', label: 'grant_approval_status' },
    { key: 'grant_notes', label: 'grant_notes' },
    { key: 'grant_draft_date', label: 'grant_draft_date' },
    { key: 'gov_out_mail_kind', label: 'gov_out_mail_kind' },
    { key: 'gov_out_serial_num', label: 'gov_out_serial_num' },
    { key: 'gov_out_date', label: 'gov_out_date' },
    { key: 'gov_out_destination', label: 'gov_out_destination' },
    { key: 'name_region_gov_out', label: 'name_region_gov_out' },
    { key: 'gov_out_other_entity', label: 'gov_out_other_entity' },
    { key: 'gov_out_subject', label: 'gov_out_subject' },
    { key: 'gov_out_link_in', label: 'gov_out_link_in' },
    { key: 'gov_out_workflow_steps', label: 'gov_out_workflow_steps' },
    { key: 'select_multiple_ls9xk71', label: 'select_multiple_ls9xk71' },
    { key: 'gov_out_notes', label: 'gov_out_notes' },
    { key: 'containers_book_num', label: 'containers_book_num' },
    { key: 'containers_book_date', label: 'containers_book_date' },
    { key: 'containers_source_entity', label: 'containers_source_entity' },
    { key: 'name_region_containers', label: 'name_region_containers' },
    { key: 'containers_other_entity', label: 'containers_other_entity' },
    { key: 'containers_beneficiary_unit', label: 'containers_beneficiary_unit' },
    { key: 'containers_book_content', label: 'containers_book_content' },
    { key: 'containers_needed_count', label: 'containers_needed_count' },
    { key: 'containers_approval_status', label: 'containers_approval_status' },
    { key: 'containers_notes', label: 'containers_notes' },
    { key: 'containers_draft_date', label: 'containers_draft_date' },
    { key: 'boq_basis_type', label: 'boq_basis_type' },
    { key: 'boq_book_num', label: 'boq_book_num' },
    { key: 'boq_book_date', label: 'boq_book_date' },
    { key: 'boq_source_entity', label: 'boq_source_entity' },
    { key: 'name_region_boq', label: 'name_region_boq' },
    { key: 'boq_other_entity', label: 'boq_other_entity' },
    { key: 'boq_beneficiary_unit', label: 'boq_beneficiary_unit' },
    { key: 'boq_book_content', label: 'boq_book_content' },
    { key: 'boq_value_syp', label: 'boq_value_syp' },
    { key: 'boq_approval_status', label: 'boq_approval_status' },
    { key: 'boq_notes', label: 'boq_notes' },
    { key: 'boq_draft_date', label: 'boq_draft_date' }
  ];

  function getRegionUnitForRecord(r) {
    const d = r.data || {};
    const pairs = [
      ['out', 'name_region'],
      ['in', 'name_region_in'],
      ['worker', 'name_region_worker'],
      ['grant', 'name_region_grant'],
      ['gov_out', 'name_region_gov_out'],
      ['containers', 'name_region_containers'],
      ['boq', 'name_region_boq']
    ];
    for (const [key, rField] of pairs) {
      if (d[rField]) return resolveRegionUnit(d, key, rField);
    }
    return { region: '', unit: '' };
  }

  function flattenRecord(r) {
    const d = r.data || {};
    const ru = getRegionUnitForRecord(r);
    const out = {
      id: r.id,
      department: r.department,
      department_label: getDeptMeta(r.department).short,
      subtype: r.subtype,
      subtype_label: getSubtypeLabel(r),
      enteredBy: r.enteredBy,
      enteredBy_label: getChoiceLabel('lx9ad87', r.enteredBy),
      ref_num: getRecordRef(r),
      record_date: getRecordDate(r),
      region_label: ru.region,
      admin_unit_label: ru.unit,
      status_label: getRecordStatusInfo(r).label,
      summary: getRecordSummary(r),
      createdAt: r.createdAt || ''
    };
    for (const [k, v] of Object.entries(d)) {
      if (typeof v === 'string' && v.startsWith('data:image')) continue;
      out[k] = Array.isArray(v) ? v.join(' ') : (v ?? '');
    }
    return out;
  }

  function exportCsv(records, filename) {
    const csvCell = (val) => {
      const s = String(val ?? '');
      if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const header = CSV_COLUMNS.map((c) => csvCell(c.label)).join(',');
    const lines = records.map((r) => {
      const flat = flattenRecord(r);
      return CSV_COLUMNS.map((c) => csvCell(flat[c.key] ?? '')).join(',');
    });
    const bom = '\uFEFF';
    downloadBlob(bom + [header, ...lines].join('\r\n'), filename, 'text/csv;charset=utf-8;');
    showToast(`تم تنزيل ملف CSV (${records.length} سجل).`, 'success');
  }

  function buildWorksheetXml(sheetName, headers, rows) {
    const safeName = xmlEsc(sheetName).slice(0, 31);
    const headerRow = `<Row ss:StyleID="Header">${headers.map((h) => `<Cell><Data ss:Type="String">${xmlEsc(h)}</Data></Cell>`).join('')}</Row>`;
    const bodyRows = rows.map((row) =>
      `<Row>${row.map((val) => {
        const isNum = typeof val === 'number' && !isNaN(val);
        return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${xmlEsc(val ?? '')}</Data></Cell>`;
      }).join('')}</Row>`
    ).join('');
    return `
      <Worksheet ss:Name="${safeName}" ss:RightToLeft="1">
        <Table>
          ${headerRow}
          ${bodyRows}
        </Table>
        <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
          <DisplayRightToLeft/>
        </WorksheetOptions>
      </Worksheet>
    `;
  }

  function exportExcelWorkbook(records, filename) {
    const sheets = [];

    // 1. الملخص العام
    sheets.push(buildWorksheetXml(
      'الملخص العام',
      ['المعرف', 'القسم', 'نوع المعاملة', 'المرجع', 'التاريخ', 'الملخص', 'مدخل البيانات', 'الحالة'],
      records.map((r) => [
        r.id, getDeptMeta(r.department).short, getSubtypeLabel(r),
        getRecordRef(r), getRecordDate(r), getRecordSummary(r),
        getChoiceLabel('lx9ad87', r.enteredBy), getRecordStatusInfo(r).label
      ])
    ));

    // 2. توثيق الديوان
    const diwanDocs = records.filter((r) => r.department === 'diwan_docs');
    if (diwanDocs.length) {
      sheets.push(buildWorksheetXml('توثيق الديوان',
        ['المعرف', 'رقم الكتاب', 'تاريخ التسليم', 'اسم المستلم', 'رقم الكتاب لدى القسم', 'المدخل'],
        diwanDocs.map((r) => [r.id, r.data.doc_book_num, r.data.doc_delivery_date, r.data.doc_recipient_name, r.data.doc_dept_book_num, getChoiceLabel('lx9ad87', r.enteredBy)])
      ));
    }

    // 3. صادر الديوان
    const dOut = records.filter((r) => r.subtype === 'out');
    if (dOut.length) {
      sheets.push(buildWorksheetXml('صادر الديوان',
        ['المعرف', 'نوع البريد', 'أخرى', 'الرقم الصادر', 'التاريخ', 'الجهة المرسل إليها', 'المنطقة', 'الوحدة الإدارية', 'جهة أخرى', 'المضمون', 'ربط بالوارد', 'مراحل الإنجاز', 'النسخ والتسليم', 'ملاحظات'],
        dOut.map((r) => {
          const ru = resolveRegionUnit(r.data, 'out', 'name_region');
          return [r.id, getChoiceLabel('out_mail_kind_list', r.data.out_mail_kind), r.data.text_xb8wf15, r.data.out_serial_num, r.data.out_date, getChoiceLabel('entity_list', r.data.out_destination), ru.region, ru.unit, r.data.out_other_entity, r.data.out_subject, r.data.out_link_in, getMultiLabels('out_workflow_list', r.data.out_workflow_steps), getMultiLabels('ui0id99', r.data.select_multiple_js9cr87), r.data.out_notes];
        })
      ));
    }

    // 4. وارد الديوان
    const dIn = records.filter((r) => r.subtype === 'in');
    if (dIn.length) {
      sheets.push(buildWorksheetXml('وارد الديوان',
        ['المعرف', 'نوع الوارد', 'الرقم المتسلسل', 'تاريخ الاستلام', 'رقم المحافظة', 'تاريخ المحافظة', 'الجهة الوارد منها', 'المنطقة', 'الوحدة الإدارية', 'تاريخ الجهة الأساسية', 'المضمون', 'حالة المعالجة', 'القسم المعني'],
        dIn.map((r) => {
          const ru = resolveRegionUnit(r.data, 'in', 'name_region_in');
          return [r.id, getChoiceLabel('xs8hj46', r.data.select_one_lj3xd89), r.data.in_directorate_num, r.data.in_receive_date, r.data.in_gov_num, r.data.in_gov_date, getChoiceLabel('au8wl73', r.data.out_destination_001), ru.region, ru.unit, r.data.date_ds8vb76, r.data.in_subject, getChoiceLabel('in_status_list', r.data.in_process_status), getChoiceLabel('ye8hi73', r.data.select_one_mm0jz51)];
        })
      ));
    }

    // 5. مراسلات المدير
    const dMgr = records.filter((r) => r.subtype === 'internal_mgr');
    if (dMgr.length) {
      sheets.push(buildWorksheetXml('مراسلات المدير',
        ['المعرف', 'التاريخ', 'الرقم', 'النوع', 'أخرى', 'المضمون'],
        dMgr.map((r) => [r.id, r.data.int_mgr_date, r.data.int_mgr_num, getChoiceLabel('internal_mgr_type_list', r.data.int_mgr_type), r.data.text_ck9uo34, r.data.int_mgr_content])
      ));
    }

    // 6. الذاتية
    const hrRecs = records.filter((r) => r.department === 'hr');
    if (hrRecs.length) {
      sheets.push(buildWorksheetXml('الذاتية والموظفين',
        ['المعرف', 'نوع المعاملة', 'الموظف', 'تفصيل/نوع الإجازة', 'البداية/التاريخ', 'النهاية', 'الأيام', 'أيام الخصم', 'الساعات', 'الجهة الموفد إليها', 'السبب', 'التواقيع'],
        hrRecs.map((r) => {
          const d = r.data;
          const emp = d.emp_name === 'other_emp' ? d.emp_other_name : getChoiceLabel('emp_list', d.emp_name);
          const sigs = getMultiLabels('sig_list', d.admin_signatures || d.hourly_signatures || d.mission_signatures);
          return [r.id, getSubtypeLabel(r), emp, getChoiceLabel('leave_type_list', d.leave_type), d.admin_leave_start || d.hourly_leave_date || d.mission_date, d.admin_leave_end, d.admin_leave_days ?? '', d.leave_salary_deduction_days ?? '', d.hourly_leave_hours ?? '', d.mission_destination, d.mission_reason, sigs];
        })
      ));
    }

    // 7. حركة الآليات
    const fleetRecs = records.filter((r) => r.department === 'fleet');
    if (fleetRecs.length) {
      sheets.push(buildWorksheetXml('حركة الآليات',
        ['المعرف', 'التاريخ', 'اليوم', 'الآلية', 'رقم الآلية', 'السائق', 'عداد البدء', 'عداد الانتهاء', 'المسافة (كم)', 'ساعة البدء', 'ساعة الانتهاء', 'ساعات العمل (دقيقة)', 'المحروقات (لتر)', 'المعايرة (لتر/كم)', 'مصدر التعبئة', 'تفصيل المصدر', 'مكان العمل', 'عدد النقلات', 'الحالة الفنية', 'ملاحظات'],
        fleetRecs.map((r) => {
          const d = r.data;
          const drv = d.fleet_driver === 'other_driver' ? d.fleet_driver_other : getChoiceLabel('driver_list', d.fleet_driver);
          return [r.id, d.fleet_date, d.fleet_day, getChoiceLabel('vehicle_list', d.fleet_vehicle), d.fleet_vehicle_num, drv, d.fleet_odo_start, d.fleet_odo_end, d.fleet_distance_km, d.fleet_hr_start, d.fleet_hr_end, d.fleet_work_total_minutes, d.fleet_fuel_qty, d.fleet_calibration, getChoiceLabel('fuel_source_list', d.fleet_fuel_source), d.fleet_fuel_source_detail, d.fleet_work_location, d.fleet_trips_count, getChoiceLabel('tech_status_list', d.fleet_tech_status), d.fleet_notes];
        })
      ));
    }

    // 8. قسم النظافة
    const hygRecs = records.filter((r) => r.department === 'hygiene');
    if (hygRecs.length) {
      sheets.push(buildWorksheetXml('قسم النظافة',
        ['المعرف', 'النوع', 'رقم الكتاب', 'التاريخ', 'الوحدة المستفيدة', 'المضمون', 'العدد/القيمة', 'الحالة', 'ملاحظات'],
        hygRecs.map((r) => {
          const d = r.data;
          const val = r.subtype === 'financial_grant' ? d.grant_amount_syp : r.subtype === 'containers_need' ? d.containers_needed_count : r.subtype === 'est_boq' ? d.boq_value_syp : '';
          const ben = d.grant_beneficiary_unit || d.containers_beneficiary_unit || d.boq_beneficiary_unit || '';
          const notes = d.worker_notes || d.grant_notes || d.gov_out_notes || d.containers_notes || d.boq_notes || '';
          return [r.id, getSubtypeLabel(r), getRecordRef(r), getRecordDate(r), ben, getRecordSummary(r), val, getRecordStatusInfo(r).label, notes];
        })
      ));
    }

    // 9. إصلاح الآليات
    const repairRecs = records.filter((r) => r.department === 'fleet_repair');
    if (repairRecs.length) {
      sheets.push(buildWorksheetXml('إصلاح الآليات',
        ['المعرف', 'التاريخ', 'مقدم الطلب', 'الآلية', 'رقم اللوحة', 'نوع الطلب', 'نوع الصيانة', 'الأعطال', 'العطل الآخر', 'قادرة على الحركة', 'شرح العطل', 'الزيت', 'الدرجة', 'الكمية', 'الفلاتر', 'تاريخ آخر تبديل', 'العداد السابق', 'العداد الحالي', 'المقطوع', 'ملاحظات'],
        repairRecs.map((r) => {
          const d = r.data;
          const since = d.oil_last_counter !== '' && d.oil_current_counter !== '' && d.oil_last_counter !== undefined && d.oil_current_counter !== undefined
            ? Number(d.oil_current_counter) - Number(d.oil_last_counter) : '';
          return [r.id, d.repair_date, d.repair_requester, getChoiceLabel('vehicle_list', d.repair_vehicle), d.repair_vehicle ? getVehiclePlate(d.repair_vehicle) : '',
            getChoiceLabel('repair_request_list', d.repair_request_type), d.repair_category === 'other' ? d.repair_category_other : getChoiceLabel('repair_cat_list', d.repair_category),
            getMultiLabels('repair_fault_list', d.repair_faults), d.repair_fault_other, getChoiceLabel('yes_no_list', d.repair_can_move), d.repair_description,
            d.oil_kind === 'other' ? d.oil_kind_other : getChoiceLabel('oil_kind_list', d.oil_kind), d.oil_grade === 'other' ? d.oil_grade_other : getChoiceLabel('oil_grade_list', d.oil_grade),
            d.oil_qty, getMultiLabels('oil_filter_list', d.oil_filters), d.oil_last_date, d.oil_last_counter, d.oil_current_counter, since, d.oil_notes];
        })
      ));
    }

    // 10. المستودع
    const warehouseRecs = records.filter((r) => r.department === 'warehouse');
    if (warehouseRecs.length) {
      sheets.push(buildWorksheetXml('المستودع',
        ['المعرف', 'التاريخ', 'نوع الحركة', 'المُسلِّم', 'المستلم', 'القسم المستلم', 'المواد', 'صورة الطلب'],
        warehouseRecs.map((r) => {
          const d = r.data;
          const giver = d.wh_giver === 'other' ? d.wh_giver_other : getChoiceLabel('wh_party_list', d.wh_giver);
          const taker = d.wh_taker === 'other' ? d.wh_taker_other : getChoiceLabel('wh_party_list', d.wh_taker);
          const items = Array.isArray(d.wh_items) ? d.wh_items.map((item) => {
            const name = item.wh_item === 'other' ? item.wh_item_other : getChoiceLabel('wh_item_list', item.wh_item);
            return `${getChoiceLabel('wh_cat_list', item.wh_category)}: ${name} (${item.wh_qty} ${getChoiceLabel('wh_unit_list', item.wh_unit)}, ${getChoiceLabel('wh_state_list', item.wh_state)})`;
          }).join(' | ') : '';
          return [r.id, d.wh_date, getChoiceLabel('wh_move_list', d.wh_move), giver, taker, getChoiceLabel('wh_section_list', d.wh_section), items, d.wh_doc ? 'مرفقة' : ''];
        })
      ));
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Font ss:FontName="Arial" ss:Size="11"/>
      <Alignment ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
    </Style>
    <Style ss:ID="Header">
      <Font ss:FontName="Arial" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#0F766E" ss:Pattern="Solid"/>
      <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:ReadingOrder="RightToLeft"/>
    </Style>
  </Styles>
  ${sheets.join('\n')}
</Workbook>`;
    downloadBlob(xml, filename, 'application/vnd.ms-excel;charset=utf-8;');
    showToast(`تم تنزيل مصنف Excel (${records.length} سجل / ${sheets.length} أوراق).`, 'success');
  }

  function exportJson(records, filename) {
    const payload = {
      app: 'hygiene-directorate-app',
      kobo_id_string: window.KOBO_META.id_string,
      exportedAt: new Date().toISOString(),
      count: records.length,
      records
    };
    downloadBlob(JSON.stringify(payload, null, 2), filename, 'application/json;charset=utf-8;');
    showToast(`تم تنزيل نسخة JSON الاحتياطية (${records.length} سجل).`, 'success');
  }

  window.exportSingleRecordJson = function (id) {
    const r = state.records.find((x) => x.id === id);
    if (!r) return;
    exportJson([r], `hygiene_record_${r.id}.json`);
  };

  // ====== Import Helpers (JSON & CSV) ======
  function parseCsvText(text) {
    const rows = [];
    let cur = '';
    let row = [];
    let inQuotes = false;
    const clean = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') { cur += '"'; i++; }
        else if (ch === '"') { inQuotes = false; }
        else { cur += ch; }
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ',') { row.push(cur); cur = ''; }
        else if (ch === '\n' || (ch === '\r' && next === '\n')) {
          row.push(cur); cur = '';
          if (row.some((c) => c.trim() !== '')) rows.push(row);
          row = [];
          if (ch === '\r') i++;
        } else if (ch !== '\r') {
          cur += ch;
        }
      }
    }
    row.push(cur);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
    return rows;
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        let imported = [];
        if (file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
          const parsed = JSON.parse(text);
          imported = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.records) ? parsed.records : [parsed]);
          imported = imported.filter((r) => r && r.department && r.data);
        } else {
          const matrix = parseCsvText(text);
          if (matrix.length < 2) throw new Error('ملف CSV فارغ أو لا يحتوي على صفوف بيانات.');
          const headers = matrix[0].map((h) => h.trim());
          const labelToKey = {};
          CSV_COLUMNS.forEach((c) => { labelToKey[c.label] = c.key; labelToKey[c.key] = c.key; });
          const multiKeys = new Set(['out_workflow_steps', 'select_multiple_js9cr87', 'leave_sick_approvals', 'admin_signatures', 'hourly_signatures', 'select_multiple_dq0jl86', 'mission_signatures', 'gov_out_workflow_steps', 'select_multiple_ls9xk71']);

          imported = matrix.slice(1).map((cols) => {
            const obj = {};
            headers.forEach((h, idx) => {
              const key = labelToKey[h] || h;
              obj[key] = cols[idx] ?? '';
            });
            const dept = obj.department || 'diwan_docs';
            const data = {};
            for (const [k, v] of Object.entries(obj)) {
              if (['id', 'department', 'department_label', 'subtype', 'subtype_label', 'enteredBy', 'enteredBy_label', 'ref_num', 'record_date', 'status_label', 'summary', 'createdAt'].includes(k)) continue;
              if (v === '') continue;
              data[k] = multiKeys.has(k) ? String(v).split(/\s+/).filter(Boolean) : v;
            }
            return {
              id: obj.id || genId(),
              isSample: false,
              createdAt: obj.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              department: dept,
              subtype: obj.subtype || data.diwan_record_type || data.hr_record_type || data.hygiene_record_type || dept,
              enteredBy: obj.enteredBy || 'alaa_ahmad',
              data
            };
          });
        }

        if (imported.length === 0) {
          showToast('لم يتم العثور على سجلات صالحة داخل الملف.', 'warning');
          return;
        }
        state.pendingImport = imported;
        showImportPreview(imported, file.name);
      } catch (err) {
        showToast(`خطأ أثناء قراءة الملف: ${err.message}`, 'error');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function showImportPreview(records, fileName) {
    $('importPreviewBox').classList.remove('hidden');
    $('importPreviewText').textContent = `تمت قراءة الملف "${fileName}" — يحتوي على ${records.length} سجل جاهز للرفع إلى التطبيق:`;
    const sample = records.slice(0, 8);
    $('importPreviewTable').innerHTML = `
      <table class="data-table">
        <thead>
          <tr><th>المعرف</th><th>القسم</th><th>نوع المعاملة</th><th>المرجع</th><th>التاريخ</th><th>الملخص</th></tr>
        </thead>
        <tbody>
          ${sample.map((r) => `
            <tr>
              <td>${esc(r.id)}</td>
              <td>${esc(getDeptMeta(r.department).short)}</td>
              <td>${esc(getSubtypeLabel(r))}</td>
              <td>${esc(getRecordRef(r))}</td>
              <td>${esc(getRecordDate(r))}</td>
              <td class="td-summary">${esc(getRecordSummary(r))}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${records.length > 8 ? `<div class="text-sm text-muted mt-2">... و ${records.length - 8} سجلات إضافية.</div>` : ''}
    `;
  }

  // ====== PWA Install Guide ======
  function renderInstallGuide(containerId) {
    const canInstallNow = Boolean(state.deferredInstallPrompt);
    $(containerId).innerHTML = `
      ${canInstallNow ? `
        <div class="auth-status-bar ok" style="margin-top:0;margin-bottom:14px;">
          <span>✅ متصفحك يدعم التثبيت المباشر للتطبيق بضغطة واحدة!</span>
          <button type="button" class="btn btn-success btn-sm" onclick="triggerPwaInstall()">تثبيت التطبيق الآن</button>
        </div>
      ` : ''}
      <p class="text-sm text-muted">يعمل هذا التطبيق كتطبيق ويب تقدمي (<strong>PWA</strong>) يمكن تثبيته على شاشة الهاتف أو سطح المكتب ويفتح بدون إنترنت مع حفظ كافة البيانات على الجهاز:</p>
      <div class="install-grid">
        <div class="install-box">
          <h4>📱 أندرويد (Google Chrome)</h4>
          <ol>
            <li>افتح رابط التطبيق في متصفح <strong>Chrome</strong>.</li>
            <li>اضغط على قائمة النقاط الثلاث <strong>(⋮)</strong> أعلى الشاشة.</li>
            <li>اختر <strong>"إضافة إلى الشاشة الرئيسية"</strong> أو <strong>"تثبيت التطبيق"</strong>.</li>
            <li>اضغط <strong>تثبيت</strong> ليظهر التطبيق بأيقونته بجانب تطبيقاتك.</li>
          </ol>
        </div>
        <div class="install-box">
          <h4>🍎 آيفون وآيباد (Safari)</h4>
          <ol>
            <li>افتح رابط التطبيق عبر متصفح <strong>Safari</strong>.</li>
            <li>اضغط على زر المشاركة <strong>(Share ⬆️)</strong> في الأسفل.</li>
            <li>اختر <strong>"إضافة إلى الشاشة الرئيسية" (Add to Home Screen)</strong>.</li>
            <li>اضغط <strong>إضافة (Add)</strong> لتثبيت التطبيق فوراً.</li>
          </ol>
        </div>
        <div class="install-box">
          <h4>💻 الحاسوب (Chrome / Edge)</h4>
          <ol>
            <li>افتح التطبيق في <strong>Google Chrome</strong> أو <strong>Microsoft Edge</strong>.</li>
            <li>اضغط على أيقونة التثبيت <strong>(⊕)</strong> داخل شريط العنوان أعلى اليمين/اليسار.</li>
            <li>أكد الضغط على <strong>تثبيت</strong> ليفتح كبرنامج مستقل على سطح المكتب.</li>
          </ol>
        </div>
        <div class="install-box">
          <h4>☁️ رفع التطبيق على رابط دائم (اختياري)</h4>
          <ol>
            <li>لتشغيله على هواتف الفريق، ارفع مجلد المشروع إلى خدمة مجانية مثل <strong>Netlify Drop</strong> أو <strong>GitHub Pages</strong> أو <strong>Firebase Hosting</strong>.</li>
            <li>شارك الرابط (HTTPS) مع الموظفين ليثبتوه على هواتفهم بسهولة.</li>
          </ol>
        </div>
      </div>
    `;
  }

  window.triggerPwaInstall = async function () {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    const res = await state.deferredInstallPrompt.userChoice;
    if (res.outcome === 'accepted') {
      showToast('تم تثبيت التطبيق بنجاح!', 'success');
    }
    state.deferredInstallPrompt = null;
    renderInstallGuide('inlineInstallGuide');
    renderInstallGuide('installModalBody');
  };

  // ====== Submit Flow ======
  async function submitFormAction() {
    if (!validateCurrentForm()) return;
    const rec = buildRecordFromForm();
    const wasEditing = Boolean(state.editingId);
    if (wasEditing) {
      const idx = state.records.findIndex((r) => r.id === state.editingId);
      if (idx >= 0) state.records[idx] = rec;
      else state.records.unshift(rec);
    } else {
      state.records.unshift(rec);
    }
    saveRecords();
    await syncRecordToSupabase(rec);
    state.editingId = null;
    state.formData = {};
    $('editingBanner').classList.add('hidden');
    $('btnSubmitForm').textContent = '⬆️ حفظ ورفع المعاملة إلى الأرشيف';
    renderDynamicForm();
    renderDashboard();
    renderRecords();
    showToast(wasEditing ? 'تم تحديث السجل بنجاح!' : 'تم حفظ ورفع المعاملة إلى الأرشيف بنجاح!', 'success');
    switchTab('records');
    setTimeout(() => openDetailModal(rec.id), 250);
  }

  // ====== Initialize Everything ======
  async function init() {
    await loadRecords();
    loadKoboSettings();
    updateNavBadge();

    // Populate filter dept dropdown
    $('filterDept').innerHTML = '<option value="">جميع الأقسام</option>' +
      window.KOBO_CHOICES.dept_list.map((d) => `<option value="${esc(d.name)}">${esc(d.short)}</option>`).join('');

    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Init Auth
    initAuthUI();

    // Form submit & buttons
    $('koboForm').addEventListener('submit', (e) => {
      e.preventDefault();
      submitFormAction();
    });

    $('btnPreviewDraft').addEventListener('click', () => {
      if (!validateCurrentForm()) return;
      const draft = buildRecordFromForm();
      openDetailModal(null, draft);
    });

    $('btnResetCurrentForm').addEventListener('click', () => {
      if (!confirm('هل تريد مسح جميع الحقول المدخلة حالياً؟')) return;
      state.formData = {};
      renderDynamicForm();
      showToast('تم مسح الحقول.', 'info');
    });

    $('btnCancelEdit').addEventListener('click', () => {
      state.editingId = null;
      state.formData = {};
      $('editingBanner').classList.add('hidden');
      $('btnSubmitForm').textContent = '⬆️ حفظ ورفع المعاملة إلى الأرشيف';
      renderDynamicForm();
    });

    // Records view switches & filters
    $('btnViewTable').addEventListener('click', () => {
      state.recordsView = 'table';
      $('btnViewTable').classList.add('active');
      $('btnViewCards').classList.remove('active');
      renderRecords();
    });
    $('btnViewCards').addEventListener('click', () => {
      state.recordsView = 'cards';
      $('btnViewCards').classList.add('active');
      $('btnViewTable').classList.remove('active');
      renderRecords();
    });
    ['filterSearch', 'filterDept', 'filterStatus', 'filterDateFrom'].forEach((id) => {
      $(id).addEventListener('input', renderRecords);
      $(id).addEventListener('change', renderRecords);
    });
    $('btnClearFilters').addEventListener('click', () => {
      $('filterSearch').value = '';
      $('filterDept').value = '';
      $('filterStatus').value = '';
      $('filterDateFrom').value = '';
      renderRecords();
    });

    // Export buttons
    const dateTag = todayStr();
    $('btnQuickExportExcel').addEventListener('click', () => exportExcelWorkbook(getFilteredRecords(), `hygiene_archive_${dateTag}.xls`));
    $('btnQuickPrintAll').addEventListener('click', () => window.print());
    $('btnExportXlsAll').addEventListener('click', () => exportExcelWorkbook(state.records, `hygiene_archive_all_${dateTag}.xls`));
    $('btnExportXlsFiltered').addEventListener('click', () => exportExcelWorkbook(getFilteredRecords(), `hygiene_archive_filtered_${dateTag}.xls`));
    $('btnExportCsvAll').addEventListener('click', () => exportCsv(state.records, `hygiene_archive_${dateTag}.csv`));
    $('btnExportCsvTemplate').addEventListener('click', () => exportCsv([], `hygiene_archive_template.csv`));
    $('btnExportJson').addEventListener('click', () => exportJson(state.records, `hygiene_backup_${dateTag}.json`));
    $('btnPrintReport').addEventListener('click', () => { switchTab('records'); setTimeout(() => window.print(), 200); });

    // Import Dropzone
    const dz = $('importDropzone');
    const fi = $('importFileInput');
    $('btnChooseImportFile').addEventListener('click', (e) => { e.stopPropagation(); fi.click(); });
    dz.addEventListener('click', () => fi.click());
    fi.addEventListener('change', (e) => { handleImportFile(e.target.files?.[0]); fi.value = ''; });
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      handleImportFile(e.dataTransfer.files?.[0]);
    });

    $('btnConfirmImportMerge').addEventListener('click', () => {
      if (!state.pendingImport) return;
      const existingIds = new Set(state.records.map((r) => r.id));
      let added = 0;
      state.pendingImport.forEach((r) => {
        if (existingIds.has(r.id)) r.id = genId();
        state.records.unshift(r);
        added++;
      });
      saveRecords();
      state.pendingImport = null;
      $('importPreviewBox').classList.add('hidden');
      renderDashboard();
      renderRecords();
      showToast(`تم دمج وإضافة ${added} سجل بنجاح!`, 'success');
      switchTab('records');
    });

    $('btnConfirmImportReplace').addEventListener('click', () => {
      if (!state.pendingImport) return;
      if (!confirm('سيؤدي هذا إلى استبدال جميع السجلات الحالية بالملف المرفوع. هل أنت متأكد؟')) return;
      state.records = state.pendingImport;
      saveRecords();
      state.pendingImport = null;
      $('importPreviewBox').classList.add('hidden');
      renderDashboard();
      renderRecords();
      showToast(`تم استبدال السجلات بنجاح (${state.records.length} سجل).`, 'success');
      switchTab('records');
    });

    $('btnCancelImport').addEventListener('click', () => {
      state.pendingImport = null;
      $('importPreviewBox').classList.add('hidden');
    });

    // Data management buttons
    $('btnReloadSamples').addEventListener('click', () => {
      const sampleIds = new Set((window.SAMPLE_RECORDS || []).map((s) => s.id));
      const userRecs = state.records.filter((r) => !r.isSample && !sampleIds.has(r.id));
      state.records = [...JSON.parse(JSON.stringify(window.SAMPLE_RECORDS || [])), ...userRecs];
      saveRecords();
      renderDashboard();
      renderRecords();
      showToast('تمت إعادة تحميل الـ 18 مثالاً التجريبياً.', 'success');
    });

    $('btnRemoveSamplesOnly').addEventListener('click', () => {
      const before = state.records.length;
      state.records = state.records.filter((r) => !r.isSample);
      saveRecords();
      renderDashboard();
      renderRecords();
      showToast(`تم حذف ${before - state.records.length} مثالاً تجريبياً.`, 'info');
    });

    $('btnClearAllData').addEventListener('click', () => {
      if (!confirm('تحذير: سيتم مسح جميع السجلات المحفوظة نهائياً من هذا المتصفح. هل أنت متأكد؟')) return;
      state.records = [];
      saveRecords();
      renderDashboard();
      renderRecords();
      showToast('تم مسح جميع السجلات.', 'warning');
    });

    // Kobo settings
    $('btnSaveKoboSettings').addEventListener('click', () => {
      const s = {
        serverUrl: $('koboServerUrl').value.trim(),
        assetId: $('koboAssetId').value.trim()
      };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
      showToast('تم حفظ إعدادات خادم الكوبو.', 'success');
    });

    $('btnCopyKoboPayload').addEventListener('click', async () => {
      const payload = JSON.stringify({
        form_id: window.KOBO_META.id_string,
        submissions: state.records.map((r) => ({ _id: r.id, ...r.data }))
      }, null, 2);
      try {
        await navigator.clipboard.writeText(payload);
        showToast('تم نسخ حمولة Kobo JSON إلى الحافظة.', 'success');
      } catch (e) {
        exportJson(state.records, `kobo_payload_${dateTag}.json`);
      }
    });

    // Install modal & PWA prompt
    $('btnInstallApp').addEventListener('click', () => {
      renderInstallGuide('installModalBody');
      $('installModalBackdrop').classList.add('open');
    });
    renderInstallGuide('inlineInstallGuide');

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      renderInstallGuide('inlineInstallGuide');
    });

    // Close modals (event delegation so dynamically generated footer buttons always work)
    document.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) {
        closeModal(closeBtn.dataset.closeModal);
      }
    });
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.remove('open');
      });
    });

    // Register Service Worker (only on http/https)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }

    // Initial render
    renderDashboard();
    renderRecords();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
