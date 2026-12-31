// سجلات تجريبية واقعية تغطي جميع الأقسام والمعاملات حسب التقديرات
// ملاحظة: تم ترميز بيانات الصور التجريبية بصيغة SVG مصغرة لتعمل فوراً بدون إنترنت
function makeSampleDocSvg(title, refNum, dateStr, accent) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
    <rect width="800" height="520" fill="#f8fafc"/>
    <rect x="28" y="28" width="744" height="464" rx="14" fill="#ffffff" stroke="${accent}" stroke-width="3"/>
    <rect x="28" y="28" width="744" height="86" rx="12" fill="${accent}"/>
    <text x="400" y="68" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">الجمهورية العربية السورية - مديرية النظافة</text>
    <text x="400" y="98" font-family="Arial, sans-serif" font-size="16" fill="#e2e8f0" text-anchor="middle">نموذج مرفق تجريبي للمعاينة</text>
    <text x="720" y="168" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#0f172a" text-anchor="end">${title}</text>
    <line x1="80" y1="190" x2="720" y2="190" stroke="#cbd5e1" stroke-width="2"/>
    <text x="720" y="238" font-family="Arial, sans-serif" font-size="18" fill="#334155" text-anchor="end">الرقم المرجعي: ${refNum}</text>
    <text x="720" y="276" font-family="Arial, sans-serif" font-size="18" fill="#334155" text-anchor="end">التاريخ: ${dateStr}</text>
    <rect x="80" y="310" width="640" height="16" rx="6" fill="#e2e8f0"/>
    <rect x="160" y="344" width="560" height="16" rx="6" fill="#e2e8f0"/>
    <rect x="240" y="378" width="480" height="16" rx="6" fill="#e2e8f0"/>
    <circle cx="170" cy="415" r="46" fill="none" stroke="${accent}" stroke-width="4" stroke-dasharray="8 4" opacity="0.7"/>
    <text x="170" y="421" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="${accent}" text-anchor="middle">مؤرشف</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

window.SAMPLE_RECORDS = [
  // 1. توثيق المراسلات مع الديوان
  {
    id: 'SMP-001',
    isSample: true,
    createdAt: '2026-12-28T09:15:00.000Z',
    updatedAt: '2026-12-28T09:15:00.000Z',
    department: 'diwan_docs',
    subtype: 'diwan_docs',
    enteredBy: 'hala_jamaan',
    data: {
      doc_book_num: '١٤٢٥',
      doc_delivery_date: '2026-12-28',
      doc_recipient_name: 'محمد خالد مبارك',
      doc_dept_book_num: '٣٨٩'
    }
  },
  // 2. الديوان - سجل صادر (إدارة منطقة -> الغوطة الشرقية -> دوما)
  {
    id: 'SMP-002',
    isSample: true,
    createdAt: '2026-12-27T11:30:00.000Z',
    updatedAt: '2026-12-27T11:30:00.000Z',
    department: 'diwan',
    subtype: 'out',
    enteredBy: 'alaa_ahmad',
    data: {
      diwan_record_type: 'out',
      out_mail_kind: 'memo',
      text_xb8wf15: '',
      out_serial_num: '٨١٤',
      out_date: '2026-12-27',
      out_destination: '13',
      name_region: '5',
      select_one_rf3ih65: '13',
      out_other_entity: '',
      out_subject: 'مذكرة موجّهة إلى إدارة منطقة الغوطة الشرقية - مدينة دوما بخصوص تنظيم جدول ترحيل النفايات اليومي وتخصيص ضاغطة إضافية للقطاع الشرقي.',
      out_link_in: '١٢٠٣',
      out_workflow_steps: ['visa_dept', 'sign_dir', 'reg_out', 'hard_copy', 'soft_copy'],
      select_multiple_js9cr87: ['é', '"', "'"],
      out_notes: 'تم التسليم للمراسل وإرفاق النسخة الإلكترونية بالأرشيف الرقمي.',
      image_ao1xr29: makeSampleDocSvg('كتاب صادر - تنظيم ترحيل النفايات', '٨١٤', '2026-12-27', '#0369a1')
    }
  },
  // 3. الديوان - سجل صادر (جهة أخرى)
  {
    id: 'SMP-003',
    isSample: true,
    createdAt: '2026-12-22T10:10:00.000Z',
    updatedAt: '2026-12-22T10:10:00.000Z',
    department: 'diwan',
    subtype: 'out',
    enteredBy: 'hala_jamaan',
    data: {
      diwan_record_type: 'out',
      out_mail_kind: 'dir_out',
      text_xb8wf15: '',
      out_serial_num: '٧٩٢',
      out_date: '2026-12-22',
      out_destination: '12',
      out_other_entity: 'مؤسسة مياه الشرب والصرف الصحي بريف دمشق',
      out_subject: 'طلب التنسيق الميداني لتنظيف الفوهات المطرية وتجهيز محيط مجاري التصريف قبل المنخفض الجوي.',
      out_link_in: '',
      out_workflow_steps: ['visa_dept', 'sign_dir', 'reg_out'],
      select_multiple_js9cr87: ['&', '"'],
      out_notes: 'عاجل - للتنفيذ خلال ٤٨ ساعة.',
      image_ao1xr29: ''
    }
  },
  // 4. الديوان - سجل وارد (مرسل للقسم المعني)
  {
    id: 'SMP-004',
    isSample: true,
    createdAt: '2026-12-29T08:40:00.000Z',
    updatedAt: '2026-12-29T08:40:00.000Z',
    department: 'diwan',
    subtype: 'in',
    enteredBy: 'hala_jamaan',
    data: {
      diwan_record_type: 'in',
      select_one_lj3xd89: '&',
      in_directorate_num: '١٢٤٨',
      in_receive_date: '2026-12-29',
      in_gov_num: '٥٤١٢',
      in_gov_date: '2026-12-28',
      out_destination_001: '13',
      name_region_in: '3',
      select_one_od7ss56_in: '2',
      date_ds8vb76: '2026-12-26',
      in_subject: 'كتاب وارد من إدارة منطقة داريا - بلدة معضمية الشام يتضمن طلب زيادة عدد الحاويات المعدنية في الأحياء الشمالية والسوق الرئيسي.',
      in_process_status: 'in_progress',
      select_one_mm0jz51: 'é',
      image_oy8os80: makeSampleDocSvg('كتاب وارد - طلب حاويات معضمية الشام', '١٢٤٨', '2026-12-29', '#0f766e')
    }
  },
  // 5. الديوان - مراسلات داخلية للمدير
  {
    id: 'SMP-005',
    isSample: true,
    createdAt: '2026-12-26T12:00:00.000Z',
    updatedAt: '2026-12-26T12:00:00.000Z',
    department: 'diwan',
    subtype: 'internal_mgr',
    enteredBy: 'amjad_hamid',
    data: {
      diwan_record_type: 'internal_mgr',
      int_mgr_date: '2026-12-26',
      int_mgr_num: '٢٠٩',
      int_mgr_type: 'committee',
      text_ck9uo34: '',
      int_mgr_content: 'تشكيل لجنة جرد فني لمطابقة كميات المحروقات المستهلكة مع عدادات الكيلومتراج وساعات العمل للآليات الثقيلة عن الربع الأخير من عام 2026.',
      int_mgr_image: makeSampleDocSvg('قرار تشكيل لجنة جرد فني', '٢٠٩', '2026-12-26', '#4338ca')
    }
  },
  // 6. الذاتية - إجازة إدارية (عادية)
  {
    id: 'SMP-006',
    isSample: true,
    createdAt: '2026-12-24T09:05:00.000Z',
    updatedAt: '2026-12-24T09:05:00.000Z',
    department: 'hr',
    subtype: 'admin_leave',
    enteredBy: 'aya_abboud',
    data: {
      hr_record_type: 'admin_leave',
      emp_name: 'emp_05',
      emp_other_name: '',
      leave_type: 'regular',
      admin_leave_start: '2026-12-27',
      admin_leave_end: '2026-12-29',
      admin_leave_days: 3,
      leave_salary_deduction_days: 0,
      leave_sick_approvals: [],
      leave_doc_name: '',
      leave_doc_image: '',
      admin_signatures: ['applicant', 'vice_director', 'director']
    }
  },
  // 7. الذاتية - إجازة إدارية (صحية مصدقة مع وثيقة)
  {
    id: 'SMP-007',
    isSample: true,
    createdAt: '2026-12-21T09:50:00.000Z',
    updatedAt: '2026-12-21T09:50:00.000Z',
    department: 'hr',
    subtype: 'admin_leave',
    enteredBy: 'aya_abboud',
    data: {
      hr_record_type: 'admin_leave',
      emp_name: 'emp_14',
      emp_other_name: '',
      leave_type: 'sick',
      admin_leave_start: '2026-12-20',
      admin_leave_end: '2026-12-22',
      admin_leave_days: 3,
      leave_salary_deduction_days: 0,
      leave_sick_approvals: ['health_dir', 'workers_committee'],
      leave_doc_name: 'التقرير الطبي المصدق',
      leave_doc_image: makeSampleDocSvg('التقرير الطبي المصدق - وضاح حمدان', 'ط-٨٨', '2026-12-20', '#7c3aed'),
      admin_signatures: ['applicant', 'vice_director', 'director']
    }
  },
  // 8. الذاتية - إجازة إدارية (بلا أجر تُخصم من الراتب)
  {
    id: 'SMP-008',
    isSample: true,
    createdAt: '2026-12-19T13:15:00.000Z',
    updatedAt: '2026-12-19T13:15:00.000Z',
    department: 'hr',
    subtype: 'admin_leave',
    enteredBy: 'aya_abboud',
    data: {
      hr_record_type: 'admin_leave',
      emp_name: 'emp_19',
      emp_other_name: '',
      leave_type: 'unpaid',
      admin_leave_start: '2026-12-21',
      admin_leave_end: '2026-12-25',
      admin_leave_days: 5,
      leave_salary_deduction_days: 5,
      leave_sick_approvals: [],
      leave_doc_name: '',
      leave_doc_image: '',
      admin_signatures: ['applicant', 'director']
    }
  },
  // 9. الذاتية - إجازة ساعية
  {
    id: 'SMP-009',
    isSample: true,
    createdAt: '2026-12-29T10:20:00.000Z',
    updatedAt: '2026-12-29T10:20:00.000Z',
    department: 'hr',
    subtype: 'hourly_leave',
    enteredBy: 'aya_abboud',
    data: {
      hr_record_type: 'hourly_leave',
      emp_name: 'emp_08',
      emp_other_name: '',
      hourly_leave_date: '2026-12-29',
      hourly_leave_hours: 2.5,
      hourly_signatures: ['applicant', 'vice_director']
    }
  },
  // 10. الذاتية - مهمة يومية
  {
    id: 'SMP-010',
    isSample: true,
    createdAt: '2026-12-30T07:45:00.000Z',
    updatedAt: '2026-12-30T07:45:00.000Z',
    department: 'hr',
    subtype: 'daily_mission',
    enteredBy: 'aya_abboud',
    data: {
      hr_record_type: 'daily_mission',
      emp_name: 'emp_10',
      emp_other_name: '',
      mission_destination: 'مديرية الخدمات الفنية ومحافظة ريف دمشق',
      mission_date: '2026-12-30',
      select_multiple_dq0jl86: ['wed'],
      mission_reason: 'متابعة ملف الكشوف التقديرية لصيانة الآليات وتوقيع محضر الاستلام المبدئي مع الشعبة الفنية.',
      mission_signatures: ['applicant', 'vice_director', 'director']
    }
  },
  // 11. حركة الآليات - ضاغطة مرسيدس خضراء
  {
    id: 'SMP-011',
    isSample: true,
    createdAt: '2026-12-30T14:30:00.000Z',
    updatedAt: '2026-12-30T14:30:00.000Z',
    department: 'fleet',
    subtype: 'fleet',
    enteredBy: 'alaa_qasem',
    data: {
      fleet_date: '2026-12-30',
      fleet_day: 'الأربعاء',
      fleet_vehicle: 'comp_merc_green',
      fleet_vehicle_num: '895/1367',
      fleet_driver: 'adel_mohamed',
      fleet_driver_other: '',
      fleet_odo_start: 145210,
      fleet_odo_end: 145305,
      fleet_distance_km: 95,
      fleet_hr_start: '13208:15',
      fleet_hr_end: '13650:45',
      fleet_start_total_sec: 792495,
      fleet_end_total_sec: 819045,
      fleet_diff_sec: 26550,
      fleet_work_hours: 7,
      fleet_work_minutes: 22,
      fleet_work_seconds: 30,
      fleet_work_total_minutes: 442.5,
      fleet_fuel_qty: 38,
      fleet_fuel_source: 'directorate_tank',
      fleet_fuel_source_detail: '',
      fleet_work_location: 'جرمانا - المحور الشرقي والساحة الرئيسية',
      fleet_trips_count: 3,
      fleet_tech_status: 'good',
      fleet_notes: 'العمل سار بشكل طبيعي وتم تفريغ الحمولة في المكب المعتمد.',
      fleet_calibration: 0.4
    }
  },
  // 12. حركة الآليات - ضاغطة فولفو كحلي (بحاجة صيانة)
  {
    id: 'SMP-012',
    isSample: true,
    createdAt: '2026-12-29T15:10:00.000Z',
    updatedAt: '2026-12-29T15:10:00.000Z',
    department: 'fleet',
    subtype: 'fleet',
    enteredBy: 'alaa_qasem',
    data: {
      fleet_date: '2026-12-29',
      fleet_day: 'الثلاثاء',
      fleet_vehicle: 'comp_volvo_navy',
      fleet_vehicle_num: '895/6202',
      fleet_driver: 'suhail_doukan',
      fleet_driver_other: '',
      fleet_odo_start: 98420,
      fleet_odo_end: 98484,
      fleet_distance_km: 64,
      fleet_hr_start: '9410:00',
      fleet_hr_end: '9740:30',
      fleet_start_total_sec: 564600,
      fleet_end_total_sec: 584430,
      fleet_diff_sec: 19830,
      fleet_work_hours: 5,
      fleet_work_minutes: 30,
      fleet_work_seconds: 30,
      fleet_work_total_minutes: 330.5,
      fleet_fuel_qty: 29,
      fleet_fuel_source: 'gas_station',
      fleet_fuel_source_detail: 'كازية دوما المركزية',
      fleet_work_location: 'قدسيا - قدسيا الجديدة والهامة',
      fleet_trips_count: 2,
      fleet_tech_status: 'needs_maint',
      fleet_notes: 'يوجد تسرب بسيط في خرطوم الهيدروليك الخلفي، تم رفع بلاغ للورشة الفنية.',
      fleet_calibration: 0.453
    }
  },
  // 13. حركة الآليات - قلاب فولفو اصفر
  {
    id: 'SMP-013',
    isSample: true,
    createdAt: '2026-12-28T16:00:00.000Z',
    updatedAt: '2026-12-28T16:00:00.000Z',
    department: 'fleet',
    subtype: 'fleet',
    enteredBy: 'alaa_qasem',
    data: {
      fleet_date: '2026-12-28',
      fleet_day: 'الاثنين',
      fleet_vehicle: 'dump_volvo_yellow',
      fleet_vehicle_num: '61/93787',
      fleet_driver: 'idris_hamed',
      fleet_driver_other: '',
      fleet_odo_start: 211300,
      fleet_odo_end: 211378,
      fleet_distance_km: 78,
      fleet_hr_start: '18200:10',
      fleet_hr_end: '18595:20',
      fleet_start_total_sec: 1092010,
      fleet_end_total_sec: 1115720,
      fleet_diff_sec: 23710,
      fleet_work_hours: 6,
      fleet_work_minutes: 35,
      fleet_work_seconds: 10,
      fleet_work_total_minutes: 395.17,
      fleet_fuel_qty: 34,
      fleet_fuel_source: 'gov_card',
      fleet_fuel_source_detail: '',
      fleet_work_location: 'التل - طريق منين وترحيل الأنقاض',
      fleet_trips_count: 4,
      fleet_tech_status: 'good',
      fleet_notes: 'حالة الإطارات والمكابح جيدة.',
      fleet_calibration: 0.436
    }
  },
  // 14. قسم النظافة - تعيين عمال
  {
    id: 'SMP-014',
    isSample: true,
    createdAt: '2026-12-25T10:15:00.000Z',
    updatedAt: '2026-12-25T10:15:00.000Z',
    department: 'hygiene',
    subtype: 'worker_hiring',
    enteredBy: 'romuz_assaf',
    data: {
      hygiene_record_type: 'worker_hiring',
      worker_book_num: '٩١٥',
      worker_book_date: '2026-12-24',
      worker_source_entity: '13',
      name_region_worker: '1',
      name_region_worker_134: '3',
      worker_other_entity: '',
      worker_book_content: 'طلب الموافقة على التعاقد الموسمي مع ١٢ عامل نظافة لتغطية قطاع جديدة عرطوز والصبورة لمدة ثلاثة أشهر.',
      worker_approval_status: 'approved',
      worker_notes: 'تم التأكد من الاعتماد المالي ضمن بند الأجور الموسمية.',
      worker_draft_date: '2026-12-25'
    }
  },
  // 15. قسم النظافة - إعانة مالية
  {
    id: 'SMP-015',
    isSample: true,
    createdAt: '2026-12-23T11:45:00.000Z',
    updatedAt: '2026-12-23T11:45:00.000Z',
    department: 'hygiene',
    subtype: 'financial_grant',
    enteredBy: 'bashar_salame',
    data: {
      hygiene_record_type: 'financial_grant',
      grant_book_num: '٨٦٢',
      grant_book_date: '2026-12-22',
      grant_source_entity: '13',
      name_region_grant: '2',
      select_one_ak0th66_grant: '11',
      grant_other_entity: '',
      grant_beneficiary_unit: 'بلدية النبك',
      grant_book_content: 'صرف إعانة مالية عاجلة لتغطية تكاليف المحروقات وصيانة آليات جمع النفايات في مدينة النبك.',
      grant_amount_syp: 1500000,
      grant_approval_status: 'pending',
      grant_notes: 'بانتظار توقيع مديرية المالية والمصادقة النهائية.',
      grant_draft_date: '2026-12-23'
    }
  },
  // 16. قسم النظافة - صادر المحافظة (كتب تمت معالجتها)
  {
    id: 'SMP-016',
    isSample: true,
    createdAt: '2026-12-27T13:10:00.000Z',
    updatedAt: '2026-12-27T13:10:00.000Z',
    department: 'hygiene',
    subtype: 'gov_out_processed',
    enteredBy: 'romuz_assaf',
    data: {
      hygiene_record_type: 'gov_out_processed',
      gov_out_mail_kind: 'memo',
      gov_out_serial_num: '٨٢٠',
      gov_out_date: '2026-12-27',
      gov_out_destination: '2',
      gov_out_other_entity: '',
      gov_out_subject: 'رفع تقرير المعالجة النهائي حول خطة النظافة الشتوية لمحاور السيدة زينب والكسوة وجرمانا.',
      gov_out_link_in: '١١٨٩',
      gov_out_workflow_steps: ['visa_dept', 'sign_dir', 'reg_out', 'hard_copy'],
      select_multiple_ls9xk71: ['é', '"'],
      gov_out_notes: 'تمت الأرشفة وإرسال نسخة لقسم المتابعة.',
      gov_out_image: makeSampleDocSvg('صادر المحافظة - خطة النظافة الشتوية', '٨٢٠', '2026-12-27', '#15803d')
    }
  },
  // 17. قسم النظافة - حاجة حاويات
  {
    id: 'SMP-017',
    isSample: true,
    createdAt: '2026-12-28T12:25:00.000Z',
    updatedAt: '2026-12-28T12:25:00.000Z',
    department: 'hygiene',
    subtype: 'containers_need',
    enteredBy: 'bashar_salame',
    data: {
      hygiene_record_type: 'containers_need',
      containers_book_num: '٩٤٠',
      containers_book_date: '2026-12-28',
      containers_source_entity: '13',
      name_region_containers: '7',
      select_one_cl3re47_containers: '2',
      containers_other_entity: '',
      containers_beneficiary_unit: 'بلدية مضايا وبلودان',
      containers_book_content: 'تأمين حاويات معدنية سعة ١١٠٠ لتر لاستبدال الحاويات المتضررة وتغطية النقاط السياحية والسكنية الجديدة.',
      containers_needed_count: 35,
      containers_approval_status: 'approved',
      containers_notes: 'التسليم على دفعتين خلال شهر كانون الثاني.',
      containers_draft_date: '2026-12-28'
    }
  },
  // 18. قسم النظافة - كشوف تقديرية
  {
    id: 'SMP-018',
    isSample: true,
    createdAt: '2026-12-26T09:40:00.000Z',
    updatedAt: '2026-12-26T09:40:00.000Z',
    department: 'hygiene',
    subtype: 'est_boq',
    enteredBy: 'romuz_assaf',
    data: {
      hygiene_record_type: 'est_boq',
      boq_basis_type: 'بموجب أساس - محضر كشف فني مشترك',
      boq_book_num: '٩٠٢',
      boq_book_date: '2026-12-25',
      boq_source_entity: '13',
      name_region_boq: '6',
      select_one_wd8is12_boq: '9',
      boq_other_entity: '',
      boq_beneficiary_unit: 'مدينة الكسوة',
      boq_book_content: 'كشف تقديري لأعمال إعادة تأهيل وصيانة ثلاث ضاغطات وتبديل إطارات أمامية وخلفية مع زيوت هيدروليك.',
      boq_value_syp: 2450000,
      boq_approval_status: 'pending',
      boq_notes: 'أُحيل للدراسة والتدقيق الحسابي.',
      boq_draft_date: '2026-12-26'
    }
  }
];
