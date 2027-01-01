// جميع القوائم والخيارات المستخرجة حرفياً من ملف الكوبو (diwan_hr_archive_2026_v4)
window.KOBO_META = {
  id_string: 'diwan_hr_archive_2026_v4',
  style: 'theme-grid',
  default_language: 'Arabic (ar)',
  title: 'نظام الإدخال والأرشفة الإلكترونية - مديرية النظافة',
  subtitle: 'إدارة المراسلات والديوان، الذاتية، حركة الآليات، وقسم النظافة'
};

window.KOBO_CHOICES = {
  dept_list: [
    { name: 'diwan_docs', label: 'توثيق المراسلات مع الديوان', short: 'توثيق الديوان', icon: 'file-check', color: '#0f766e' },
    { name: 'diwan', label: 'الديوان (صادر ووارد مراسلات داخلية)', short: 'الديوان', icon: 'inbox', color: '#0369a1' },
    { name: 'hr', label: 'الذاتية (إجازات ومهمات)', short: 'الذاتية', icon: 'users', color: '#7c3aed' },
    { name: 'fleet', label: 'حركة الآليات', short: 'حركة الآليات', icon: 'truck', color: '#b45309' },
    { name: 'hygiene', label: 'قسم النظافة', short: 'قسم النظافة', icon: 'sparkles', color: '#15803d' },
    { name: 'fleet_repair', label: 'إصلاح الآليات', short: 'إصلاح الآليات', icon: 'wrench', color: '#dc2626' },
    { name: 'warehouse', label: 'المستودع', short: 'المستودع', icon: 'warehouse', color: '#475569' }
  ],

  lx9ad87: [
    { name: 'alaa_ahmad', label: 'علاء أحمد الأحمد', pin: '3411', allowed_depts: ['diwan_docs', 'diwan', 'hr', 'fleet', 'hygiene', 'fleet_repair', 'warehouse'] },
    { name: 'alaa_qasem', label: 'علاء يوسف قاسم', pin: '5076', allowed_depts: ['fleet'] },
    { name: 'aya_abboud', label: 'آية حبيب عبود', pin: '8540', allowed_depts: ['hr'] },
    { name: 'amjad_hamid', label: 'أمجد عارف حميد', pin: '4876', allowed_depts: ['diwan_docs', 'diwan', 'hr', 'fleet', 'hygiene', 'fleet_repair', 'warehouse'] },
    { name: 'hala_jamaan', label: 'هلا جمعان', pin: '3164', allowed_depts: ['diwan_docs', 'diwan'] },
    { name: 'romuz_assaf', label: 'رموز أبو عساف', pin: '5589', allowed_depts: ['hygiene'] },
    { name: 'bashar_salame', label: 'بشار سلامة', pin: '7229', allowed_depts: ['hygiene'] },
    { name: 'mohammed_mubarak', label: 'محمد خالد مبارك', pin: '8666', allowed_depts: ['fleet_repair'] },
    { name: 'abdullah_ghazil', label: 'عبدالله ناصر غزيل', pin: '6318', allowed_depts: ['warehouse'] }
  ],

  diwan_type_list: [
    { name: 'out', label: 'سجل صادر' },
    { name: 'in', label: 'سجل وارد' },
    { name: 'internal_mgr', label: 'مراسلات داخلية للمدير' }
  ],

  out_mail_kind_list: [
    { name: 'dir_out', label: 'صادر من المديرية بدون اساس' },
    { name: 'memo', label: 'صادر من المديرية بموجب اساس' },
    { name: 'tech_vice_gov', label: 'مذكرات' },
    { name: 'else', label: 'اخرى' }
  ],

  entity_list: [
    { name: '1', label: 'السيد المحافظ' },
    { name: '2', label: 'معاون المحافظ للشؤون الفنية' },
    { name: '3', label: 'معاون المحافظ للشؤون الادارية' },
    { name: '4', label: 'الامين العام' },
    { name: '5', label: 'مديرية التنمية الإدارية' },
    { name: '6', label: 'مديرية المالية' },
    { name: '7', label: 'مديرية القانونية' },
    { name: '8', label: 'مديرية المجالس' },
    { name: '9', label: 'شعبة الآليات' },
    { name: '10', label: 'مكتب التعاون الدولي' },
    { name: '11', label: 'مديرية الخدمات الفنية' },
    { name: '12', label: 'جهة أخرى (تحديد يدوي)' },
    { name: '13', label: 'ادارة المنطقة' },
    { name: '14', label: 'وزارة الادارة المحلية' },
    { name: '15', label: 'محافظه دمشق' }
  ],

  au8wl73: [
    { name: '1', label: 'السيد المحافظ' },
    { name: '2', label: 'معاون المحافظ للشؤون الفنية' },
    { name: '3', label: 'معاون المحافظ للشؤون الادارية' },
    { name: '4', label: 'الامين العام' },
    { name: '5', label: 'مديرية التنمية الإدارية' },
    { name: '6', label: 'مديرية المالية' },
    { name: '7', label: 'مديرية القانونية' },
    { name: '8', label: 'مديرية المجالس' },
    { name: '9', label: 'شعبة الآليات' },
    { name: '10', label: 'مكتب التعاون الدولي' },
    { name: '11', label: 'مديرية الخدمات الفنية' },
    { name: '12', label: 'جهة أخرى (تحديد يدوي)' },
    { name: '13', label: 'ادارة المنطقة' },
    { name: '14', label: 'محافظه دمشق' },
    { name: '15', label: 'وزارة الادارة المحلية' }
  ],

  cn5qu29: [
    { name: '1', label: 'قطنا' },
    { name: '2', label: 'النبك ويبرود' },
    { name: '3', label: 'داريا' },
    { name: '4', label: 'القطيفة' },
    { name: '5', label: 'الغوطة الشرقية' },
    { name: '6', label: 'الكسوة وجنوب دمشق' },
    { name: '7', label: 'الزبداني' },
    { name: '8', label: 'قدسيا' },
    { name: '9', label: 'التل' }
  ],

  qy4cj07: [
    { name: '1', label: 'قطنا' },
    { name: '2', label: 'الصبورة' },
    { name: '3', label: 'جديدة عرطوز' },
    { name: '4', label: 'رخلة' },
    { name: '5', label: 'قلعة جندل' },
    { name: '6', label: 'بقعسم' },
    { name: '7', label: 'منشية خان الشيح' },
    { name: '8', label: 'دروشا' },
    { name: '9', label: 'مزرعة النفور' },
    { name: '10', label: 'عرطوز' },
    { name: '11', label: 'ضاحية يوسف العظمة' },
    { name: '12', label: 'مزرعة بيت جن' },
    { name: '13', label: 'حينة' },
    { name: '14_1', label: 'عرنة' },
    { name: '15', label: 'دربل' },
    { name: '16', label: 'كفر حور' },
    { name: '17', label: 'دير ماكر' },
    { name: '18', label: 'دورين' },
    { name: '19', label: 'بيت سابر' },
    { name: '20', label: 'سعسع' },
    { name: '21', label: 'بيت تيما' },
    { name: '22', label: 'كناكر' }
  ],

  ic6ep98: [
    { name: '1', label: 'يبرود' },
    { name: '2', label: 'رأس المعرة' },
    { name: '3', label: 'عسال الورد' },
    { name: '4', label: 'الجبة' },
    { name: '5', label: 'رأس العين' },
    { name: '6', label: 'الصرخة' },
    { name: '7', label: 'المشرّفة' },
    { name: '8', label: 'السحل' },
    { name: '9', label: 'القسطل' },
    { name: '10', label: 'المراح' },
    { name: '11', label: 'النبك' },
    { name: '12', label: 'دير عطية' },
    { name: '13', label: 'قارة' },
    { name: '14', label: 'الجراجير' }
  ],

  uz0rb92: [
    { name: '1', label: 'داريا' },
    { name: '2', label: 'معضمية الشام' },
    { name: '3', label: 'الحجر الأسود' },
    { name: '4', label: 'صحنايا' },
    { name: '5', label: 'أشرفية صحنايا' },
    { name: '6', label: 'ضاحية السلام' }
  ],

  la84i09: [
    { name: '1', label: 'الدريج' },
    { name: '2', label: 'التل' },
    { name: '3', label: 'صيدنايا' },
    { name: '4', label: 'منين' },
    { name: '5', label: 'حلبون' },
    { name: '6', label: 'حفير الفوقا' },
    { name: '7', label: 'بدا' },
    { name: '8', label: 'رنكوس' },
    { name: '9', label: 'معربا' },
    { name: '10', label: 'تلفيتا' },
    { name: '11', label: 'عكوبر' },
    { name: '12', label: 'معرة صيدنايا' },
    { name: '13', label: 'حوش عرب' }
  ],

  ev7ym58: [
    { name: '1', label: 'الزبداني' },
    { name: '2', label: 'مضايا' },
    { name: '3', label: 'سرغايا' },
    { name: '4', label: 'بلودان' },
    { name: '5', label: 'الروضة' },
    { name: '6', label: 'عين حور' },
    { name: '7', label: 'بقين' },
    { name: '8', label: 'هريرة' }
  ],

  ds4zp63: [
    { name: '1', label: 'معضمية القلمون' },
    { name: '2', label: 'القطيفة' },
    { name: '3', label: 'الرحيبة' },
    { name: '4', label: 'جيرود' },
    { name: '5', label: 'معلولا' },
    { name: '6', label: 'حلا' },
    { name: '7', label: 'جبعدين' },
    { name: '8', label: 'التواني' },
    { name: '9', label: 'الناصرية' },
    { name: '10', label: 'عين التينة' }
  ],

  xw32o64: [
    { name: '1', label: 'قدسيا' },
    { name: '2', label: 'قدسيا الجديدة' },
    { name: '3', label: 'الهامة' },
    { name: '4', label: 'عين الفيجة' },
    { name: '5', label: 'قرى  الشام' },
    { name: '6', label: 'جديدة الوادي' },
    { name: '7', label: 'ضاحية الفردوس' },
    { name: '8', label: 'الديماس' },
    { name: '9', label: 'كفير يابوس' },
    { name: '10', label: 'كفير الزيت' },
    { name: '11', label: 'دير قانون' },
    { name: '12', label: 'دير مقرن' },
    { name: '13', label: 'إفرة' },
    { name: '14', label: 'سوق وادي بردى' }
  ],

  xb0yh66: [
    { name: '1', label: 'شبعا' },
    { name: '2', label: 'المليحة' },
    { name: '3', label: 'زبدين' },
    { name: '4', label: 'دير العصافير' },
    { name: '5', label: 'حتيتة التركمان' },
    { name: '6', label: 'سقبا' },
    { name: '7', label: 'كفر بطنا' },
    { name: '8', label: 'جسرين' },
    { name: '9', label: 'حزة' },
    { name: '10', label: 'بيت سوا' },
    { name: '11', label: 'عين ترما' },
    { name: '12', label: 'حمورة' },
    { name: '13', label: 'دوما' },
    { name: '14_1', label: 'الضمير' },
    { name: '15', label: 'حرستا' },
    { name: '16', label: 'عربين' },
    { name: '17', label: 'زملكا' },
    { name: '18', label: 'حوش الضواهرة' },
    { name: '19', label: 'الشيفونية' },
    { name: '20', label: 'الريحان' },
    { name: '21', label: 'أوتايا' },
    { name: '22', label: 'عدرا' },
    { name: '23', label: 'ضاحية عدرا العمالية' },
    { name: '24', label: 'ميدعا' },
    { name: '25', label: 'حفير التحتا' },
    { name: '26', label: 'مديرا' },
    { name: '27', label: 'ضاحية الشام' },
    { name: '28', label: 'مسرابا' },
    { name: '29', label: 'العتيبة' },
    { name: '30', label: 'حران العواميد' },
    { name: '31', label: 'الباركة' },
    { name: '32', label: 'العبادة' },
    { name: '33', label: 'جديدة الخاص' },
    { name: '34', label: 'الكفرين' },
    { name: '35', label: 'البلالية' },
    { name: '36', label: 'القيسا' },
    { name: '37', label: 'القاسمية' },
    { name: '38', label: 'مرج السلطان' },
    { name: '39', label: 'الجربا' },
    { name: '40', label: 'ميدعاني' },
    { name: '41', label: 'دير سلمان' },
    { name: '42', label: 'الغزلانية' },
    { name: '43', label: 'قرحتا' },
    { name: '44', label: 'الغسولة' },
    { name: '45', label: 'الهيجانة' },
    { name: '46', label: 'ضاحية العاملين بالمطار' },
    { name: '47', label: 'البيطارية' },
    { name: '48', label: 'عين التينة' },
    { name: '49', label: 'حوش نصري' },
    { name: '50', label: 'جرمانا' }
  ],

  hd1ct99: [
    { name: '1', label: 'جرمانا' },
    { name: '2', label: 'السيدة زينب' },
    { name: '3', label: 'ببيلا' },
    { name: '4', label: 'يلدا' },
    { name: '5', label: 'بيت سحم' },
    { name: '6', label: 'الحرجلة' },
    { name: '7', label: 'العادلية' },
    { name: '8', label: 'دير علي' },
    { name: '9', label: 'الكسوة' },
    { name: '10', label: 'زاكية' },
    { name: '11', label: 'البويضة' },
    { name: '12', label: 'الحسينية' },
    { name: '13', label: 'حجيرة' },
    { name: '14_1', label: 'السبينة' },
    { name: '15', label: 'عقربا' },
    { name: '16', label: 'خيار الدنون' },
    { name: '17', label: 'الطيبة' },
    { name: '18', label: 'المقلبية' },
    { name: '19', label: 'الزريقية' },
    { name: '20', label: 'الدير خبية' }
  ],

  out_workflow_list: [
    { name: 'visa_dept', label: 'تأشيرة من قبل القسم المعني' },
    { name: 'sign_dir', label: 'توقيع السيد المدير' },
    { name: 'reg_out', label: 'تسجيل في سجل الصادر' },
    { name: 'hard_copy', label: 'نسخة ورقية' },
    { name: 'soft_copy', label: 'نسخة إلكترونية' }
  ],

  ui0id99: [
    { name: '&', label: '2 نسخة موقعة تذهب إلى المحافظة (من قبل المراسل) للكتب خارج المحافظة' },
    { name: 'é', label: '1 نسخة الى المحافظة حصرا للكتب الداخلية' },
    { name: '"', label: 'نسخة موقعة للقسم المعني' },
    { name: "'", label: 'نسخة الكترونية  ( سكانر )' }
  ],

  wa47w14: [
    { name: '&', label: '2 نسخة موقعة تذهب إلى المحافظة (من قبل المراسل) للكتب خارج المحافظة' },
    { name: 'é', label: '1 نسخة الى المحافظة حصرا للكتب الداخلية' },
    { name: '"', label: 'نسخة موقعة للقسم المعني' },
    { name: "'", label: 'نسخة الكترونية  ( سكانر )' }
  ],

  xs8hj46: [
    { name: '&', label: 'كتاب' },
    { name: 'é', label: 'صورة' }
  ],

  in_status_list: [
    { name: 'in_progress', label: 'تم الارسال الى القسم المعني' },
    { name: 'processed', label: 'حفظ' }
  ],

  ye8hi73: [
    { name: '&', label: 'شعبة الاليات' },
    { name: 'é', label: 'شعبة النظافة' }
  ],

  internal_mgr_type_list: [
    { name: 'decision', label: 'قرار' },
    { name: 'circular', label: 'تعميم' },
    { name: 'committee', label: 'تشكيل لجنة' },
    { name: 'commencement', label: 'امر مباشرة' },
    { name: 'assignment', label: 'تكليف' },
    { name: 'written_warning', label: 'انذار خطي' },
    { name: 'written_notice', label: 'تنبيه خطي' },
    { name: '&AUTOMATIC', label: 'توقيع محاضر' },
    { name: 'éAUTOMATIC', label: 'اخرى' }
  ],

  hr_type_list: [
    { name: 'admin_leave', label: 'إجازات إدارية' },
    { name: 'hourly_leave', label: 'إجازات ساعية' },
    { name: 'daily_mission', label: 'مهمات يومية' }
  ],

  emp_list: [
    { name: 'ramouz', label: 'رموز أبو عساف' },
    { name: 'alaa_qasem', label: 'علاء قاسم' },
    { name: 'bashar_salama', label: 'بشار سلامة' },
    { name: 'tabarak', label: 'تبارك سرية' },
    { name: 'emp_01', label: 'لؤي مصطفى محمود' },
    { name: 'emp_02', label: 'علاء احمد الأحمد' },
    { name: 'emp_05', label: 'حسن احمد القادري' },
    { name: 'emp_06', label: 'عبدالله ناصر غزيل' },
    { name: 'emp_08', label: 'مريم ماجد القدور' },
    { name: 'emp_09', label: 'اية حبيب عبود' },
    { name: 'emp_10', label: 'امجد عارف حميد' },
    { name: 'emp_11', label: 'محمد خالد مبارك' },
    { name: 'emp_12', label: 'محمد ديب عمر خليل' },
    { name: 'emp_13', label: 'عبدالله عوض العوض' },
    { name: 'emp_14', label: 'وضاح عثمان حمدان' },
    { name: 'emp_15', label: 'ياسر محمد بشير الشيخ' },
    { name: 'emp_16', label: 'خلدون احمد غياض' },
    { name: 'emp_17', label: 'عمر احمد الأحمد' },
    { name: 'emp_18', label: 'وليد حسين القادري' },
    { name: 'emp_19', label: 'محمد وائل مدلل' },
    { name: 'emp_20', label: 'محمد عبد الوهاب صالح' },
    { name: 'emp_21', label: 'علي حسن محمود' },
    { name: 'emp_22', label: 'سهيل خالد دوكان' },
    { name: 'emp_23', label: 'ادريس خالد حميد' },
    { name: 'emp_24', label: 'هيثم علي الرحيل' },
    { name: 'emp_25', label: 'قاسم محمد المصري' },
    { name: 'emp_26', label: 'يوسف حسين القادري' },
    { name: 'emp_27', label: 'حسين احمد الرحيل' },
    { name: 'emp_28', label: 'إبراهيم خالد ناعسة' },
    { name: 'emp_29', label: 'سليمان خالد الخطيب' },
    { name: 'emp_30', label: 'حسين علي العبيد' },
    { name: 'emp_31', label: 'عادل احمد محمد' },
    { name: 'emp_32', label: 'ايهم محمد صالح' },
    { name: 'emp_34', label: 'نوار انوار هليل' },
    { name: 'emp_35', label: 'هلا جمعان' },
    { name: 'other_emp', label: 'موظف آخر / عقود' }
  ],

  leave_type_list: [
    { name: 'regular', label: 'عادية' },
    { name: 'sick', label: 'صحية (تقرير طبي مصدق)' },
    { name: 'maternity', label: 'أمومة (بيان ولادة)' },
    { name: 'nursing', label: 'ساعة رضاعة (بيان ولادة)' },
    { name: 'death', label: 'وفاة (تقرير وفاة)' },
    { name: 'hajj', label: 'حج / عمرة' },
    { name: 'unpaid', label: 'بلا أجر (تخصم من الراتب)' },
    { name: 'marriage', label: 'زواج - خمسة أيام (شهادة زواج)' }
  ],

  sick_approval_list: [
    { name: 'health_dir', label: 'مديرية الصحة' },
    { name: 'workers_committee', label: 'لجنة العاملين في المحافظة' }
  ],

  sig_list: [
    { name: 'applicant', label: 'توقيع صاحب الطلب' },
    { name: 'vice_director', label: 'توقيع المعاون' },
    { name: 'director', label: 'توقيع المدير' }
  ],

  ze1ua86: [
    { name: 'sun', label: 'الأحد' },
    { name: 'mon', label: 'الاثنين' },
    { name: 'tue', label: 'الثلاثاء' },
    { name: 'wed', label: 'الأربعاء' },
    { name: 'thu', label: 'الخميس' },
    { name: 'fri', label: 'الجمعة' },
    { name: 'sat', label: 'السبت' }
  ],

  vehicle_list: [
    { name: 'bobcat_maxwell', label: 'بوك ماكس ويل', plate: '890/4122' },
    { name: 'trax_mid_volvo', label: 'تركس وسط فولفو', plate: '890/4121' },
    { name: 'trax_large_exigima', label: 'تركس كبير اكسيجيما', plate: 'مصادرات' },
    { name: 'comp_merc_green', label: 'ضاغطة مرسيدس خضراء', plate: '895/1367' },
    { name: 'comp_merc_blue', label: 'ضاغطة مرسيدس زرقاء', plate: '859/1369' },
    { name: 'comp_merc_white', label: 'ضاغطة مرسيدس بيضاء', plate: '895/2276' },
    { name: 'comp_volvo_navy', label: 'ضاغطة فولفو كحلي', plate: '895/6202' },
    { name: 'comp_foton_white', label: 'ضاغطة فتون بيضاء', plate: 'قيد التنمير' },
    { name: 'comp_dongfeng', label: 'ضاغطة دونغ كونغ', plate: 'قيد التنمير' },
    { name: 'dump_merc_grey', label: 'قلاب مرسيدس رمادي', plate: 'قيد التنمير' },
    { name: 'dump_volvo_yellow', label: 'قلاب فولفو اصفر', plate: '61/93787' }
  ],

  driver_list: [
    { name: 'idris_hamed', label: 'ادريس حميد' },
    { name: 'hussein_obaid', label: 'حسين عبيد' },
    { name: 'adel_mohamed', label: 'عادل محمد' },
    { name: 'suhail_doukan', label: 'سهيل دوكان' },
    { name: 'sulaiman_khatib', label: 'سليمان الخطيب' },
    { name: 'ali_mahmoud', label: 'علي محمود' },
    { name: 'qasem_masri', label: 'قاسم المصري' },
    { name: 'haitham_rahil', label: 'هيثم الرحيل' },
    { name: 'hussein_rahil', label: 'حسين الرحيل' },
    { name: 'other_driver', label: 'سائق آخر / جديد (تحديد يدوي)' }
  ],

  fuel_source_list: [
    { name: 'gov_card', label: 'بطاقة حكومية' },
    { name: 'admin_unit', label: 'وحدة إدارية' },
    { name: 'directorate_tank', label: 'خزان المديرية' },
    { name: 'gas_station', label: 'كازية' }
  ],

  tech_status_list: [
    { name: 'good', label: 'جيدة' },
    { name: 'needs_maint', label: 'بحاجة صيانة' },
    { name: 'out_of_service', label: 'معطلة' }
  ],

  hygiene_type_list: [
    { name: 'worker_hiring', label: 'تعيين عمال' },
    { name: 'financial_grant', label: 'إعانة مالية' },
    { name: 'gov_out_processed', label: 'صادر المحافظة (كتب تمت معالجتها)' },
    { name: 'containers_need', label: 'حاجة حاويات' },
    { name: 'est_boq', label: 'كشوف تقديرية (له أساس أو ليس له أساس)' }
  ],

  approval_status_list: [
    { name: 'approved', label: 'موافق عليه' },
    { name: 'pending', label: 'قيد الدراسة / بانتظار الموافقة' },
    { name: 'rejected', label: 'مرفوض' }
  ],

  repair_request_list: [
    { name: 'maintenance', label: 'صيانة' },
    { name: 'oil', label: 'غيار زيت' }
  ],

  repair_cat_list: [
    { name: 'mechanic', label: 'ميكانيك' },
    { name: 'engine', label: 'محرك' },
    { name: 'electric', label: 'كهرباء' },
    { name: 'brakes', label: 'فرامل' },
    { name: 'tires', label: 'إطارات' },
    { name: 'hydraulic', label: 'هيدروليك' },
    { name: 'cooling', label: 'تبريد' },
    { name: 'body', label: 'هيكل وحدادة ولحام' },
    { name: 'other', label: 'أخرى' }
  ],

  repair_fault_list: [
    { name: 'mechanic_1', label: 'الكلتش', cat: 'mechanic' },
    { name: 'mechanic_2', label: 'علبة السرعة', cat: 'mechanic' },
    { name: 'mechanic_3', label: 'الدفرنس', cat: 'mechanic' },
    { name: 'mechanic_4', label: 'الدوزان / المقود', cat: 'mechanic' },
    { name: 'mechanic_5', label: 'نظام التعليق (الرفاصات)', cat: 'mechanic' },
    { name: 'engine_1', label: 'لا يقلع', cat: 'engine' },
    { name: 'engine_2', label: 'ارتفاع الحرارة', cat: 'engine' },
    { name: 'engine_3', label: 'تهريب زيت', cat: 'engine' },
    { name: 'engine_4', label: 'دخان من العادم', cat: 'engine' },
    { name: 'engine_5', label: 'ضعف في العزم', cat: 'engine' },
    { name: 'engine_6', label: 'صوت غير طبيعي', cat: 'engine' },
    { name: 'electric_1', label: 'البطارية', cat: 'electric' },
    { name: 'electric_2', label: 'المارش', cat: 'electric' },
    { name: 'electric_3', label: 'الدينمو', cat: 'electric' },
    { name: 'electric_4', label: 'الإنارة', cat: 'electric' },
    { name: 'electric_5', label: 'الأسلاك والفيوزات', cat: 'electric' },
    { name: 'electric_6', label: 'الحساسات ولوحة العدادات', cat: 'electric' },
    { name: 'brakes_1', label: 'ضعف الفرامل', cat: 'brakes' },
    { name: 'brakes_2', label: 'تهريب هواء أو زيت', cat: 'brakes' },
    { name: 'brakes_3', label: 'تبديل الأقمشة', cat: 'brakes' },
    { name: 'brakes_4', label: 'فرامل اليد', cat: 'brakes' },
    { name: 'tires_1', label: 'ثقب', cat: 'tires' },
    { name: 'tires_2', label: 'تبديل إطار', cat: 'tires' },
    { name: 'tires_3', label: 'تلف الجنط', cat: 'tires' },
    { name: 'tires_4', label: 'وزن وترصيص', cat: 'tires' },
    { name: 'hydraulic_1', label: 'تهريب هيدروليك', cat: 'hydraulic' },
    { name: 'hydraulic_2', label: 'مضخة الهيدروليك', cat: 'hydraulic' },
    { name: 'hydraulic_3', label: 'أسطوانات الرفع', cat: 'hydraulic' },
    { name: 'hydraulic_4', label: 'خراطيم تالفة', cat: 'hydraulic' },
    { name: 'hydraulic_5', label: 'آلية الضغط أو القلب', cat: 'hydraulic' },
    { name: 'cooling_1', label: 'الرديتر', cat: 'cooling' },
    { name: 'cooling_2', label: 'مضخة الماء', cat: 'cooling' },
    { name: 'cooling_3', label: 'المروحة', cat: 'cooling' },
    { name: 'cooling_4', label: 'تهريب ماء', cat: 'cooling' },
    { name: 'body_1', label: 'لحام', cat: 'body' },
    { name: 'body_2', label: 'تلف الصندوق', cat: 'body' },
    { name: 'body_3', label: 'الأبواب والزجاج', cat: 'body' },
    { name: 'body_4', label: 'دهان', cat: 'body' },
    { name: 'other', label: 'أخرى', cat: 'other' }
  ],

  oil_kind_list: [
    { name: 'engine', label: 'زيت محرك' },
    { name: 'gearbox', label: 'زيت علبة السرعة' },
    { name: 'diff', label: 'زيت الدفرنس' },
    { name: 'hydraulic', label: 'زيت هيدروليك' },
    { name: 'steering', label: 'زيت المقود' },
    { name: 'brake', label: 'زيت الفرامل' },
    { name: 'other', label: 'أخرى' }
  ],

  oil_grade_list: [
    { name: 'g5w30', label: '5W-30' },
    { name: 'g10w40', label: '10W-40' },
    { name: 'g15w40', label: '15W-40' },
    { name: 'g20w50', label: '20W-50' },
    { name: 'g80w90', label: '80W-90' },
    { name: 'g85w140', label: '85W-140' },
    { name: 'h46', label: 'هيدروليك 46' },
    { name: 'h68', label: 'هيدروليك 68' },
    { name: 'atf', label: 'ATF' },
    { name: 'dot4', label: 'DOT 4' },
    { name: 'other', label: 'أخرى' }
  ],

  oil_filter_list: [
    { name: 'oil', label: 'فلتر الزيت' },
    { name: 'fuel', label: 'فلتر المازوت' },
    { name: 'air', label: 'فلتر الهواء' },
    { name: 'hyd', label: 'فلتر الهيدروليك' }
  ],

  yes_no_list: [
    { name: 'yes', label: 'نعم' },
    { name: 'no', label: 'لا' }
  ],

  wh_move_list: [
    { name: 'in', label: 'إدخال' },
    { name: 'out', label: 'إخراج' }
  ],

  wh_party_list: [
    { name: 'p1', label: 'رموز أبو عساف' }, { name: 'p2', label: 'علاء قاسم' },
    { name: 'p3', label: 'بشار سلامة' }, { name: 'p4', label: 'تبارك سرية' },
    { name: 'p5', label: 'لؤي مصطفى محمود' }, { name: 'p6', label: 'علاء احمد الأحمد' },
    { name: 'p7', label: 'حسن احمد القادري' }, { name: 'p8', label: 'عبدالله ناصر غزيل' },
    { name: 'p9', label: 'مريم ماجد القدور' }, { name: 'p10', label: 'اية حبيب عبود' },
    { name: 'p11', label: 'امجد عارف حميد' }, { name: 'p12', label: 'محمد خالد مبارك' },
    { name: 'p13', label: 'محمد ديب عمر خليل' }, { name: 'p14', label: 'عبدالله عوض العوض' },
    { name: 'p15', label: 'وضاح عثمان حمدان' }, { name: 'p16', label: 'ياسر محمد بشير الشيخ' },
    { name: 'p17', label: 'خلدون احمد غياض' }, { name: 'p18', label: 'عمر احمد الأحمد' },
    { name: 'p19', label: 'وليد حسين القادري' }, { name: 'p20', label: 'محمد وائل مدلل' },
    { name: 'p21', label: 'محمد عبد الوهاب صالح' }, { name: 'p22', label: 'علي حسن محمود' },
    { name: 'p23', label: 'سهيل خالد دوكان' }, { name: 'p24', label: 'ادريس خالد حميد' },
    { name: 'p25', label: 'هيثم علي الرحيل' }, { name: 'p26', label: 'قاسم محمد المصري' },
    { name: 'p27', label: 'يوسف حسين القادري' }, { name: 'p28', label: 'حسين احمد الرحيل' },
    { name: 'p29', label: 'إبراهيم خالد ناعسة' }, { name: 'p30', label: 'سليمان خالد الخطيب' },
    { name: 'p31', label: 'حسين علي العبيد' }, { name: 'p32', label: 'عادل احمد محمد' },
    { name: 'p33', label: 'ايهم محمد صالح' }, { name: 'p34', label: 'نوار انوار هليل' },
    { name: 'p35', label: 'هلا جمعان' }, { name: 'p36', label: 'المحافظة' },
    { name: 'p37', label: 'المورّد' }, { name: 'other', label: 'آخر' }
  ],

  wh_section_list: [
    { name: 'sec1', label: 'مكتب المدير' }, { name: 'sec2', label: 'الديوان' },
    { name: 'sec3', label: 'الذاتية' }, { name: 'sec4', label: 'حركة الآليات' },
    { name: 'sec5', label: 'إصلاح الآليات' }, { name: 'sec6', label: 'قسم النظافة' },
    { name: 'sec7', label: 'المستودع' }
  ],

  wh_cat_list: [
    { name: 'clean', label: 'مواد تنظيف' }, { name: 'stat', label: 'قرطاسية' },
    { name: 'office', label: 'تجهيزات مكتبية' }, { name: 'asset', label: 'أصول' },
    { name: 'furn', label: 'أثاث' }, { name: 'wear', label: 'ألبسة ووقاية' },
    { name: 'food', label: 'ضيافة' }
  ],

  wh_item_list: [
    { name: 'clean_1', label: 'أكياس قمامة', cat: 'clean' }, { name: 'clean_2', label: 'سائل جلي', cat: 'clean' },
    { name: 'clean_3', label: 'سيف جلي', cat: 'clean' }, { name: 'clean_4', label: 'ليف جلي', cat: 'clean' },
    { name: 'clean_5', label: 'صابون', cat: 'clean' }, { name: 'clean_6', label: 'صابون سائل', cat: 'clean' },
    { name: 'clean_7', label: 'كلور', cat: 'clean' }, { name: 'clean_8', label: 'معطر', cat: 'clean' },
    { name: 'clean_9', label: 'ملمع زجاج', cat: 'clean' }, { name: 'clean_10', label: 'قماش أرضيات', cat: 'clean' },
    { name: 'clean_11', label: 'قماش طاولة', cat: 'clean' }, { name: 'clean_12', label: 'مكنسة', cat: 'clean' },
    { name: 'clean_13', label: 'مساحة', cat: 'clean' }, { name: 'clean_14', label: 'عصا', cat: 'clean' },
    { name: 'clean_15', label: 'سلة قمامة حديد', cat: 'clean' }, { name: 'clean_16', label: 'محارم', cat: 'clean' },
    { name: 'stat_1', label: 'قلم أزرق', cat: 'stat' }, { name: 'stat_2', label: 'قلم أسود', cat: 'stat' },
    { name: 'stat_3', label: 'قلم أحمر', cat: 'stat' }, { name: 'stat_4', label: 'قلم رصاص', cat: 'stat' },
    { name: 'stat_5', label: 'قلم تخطيط', cat: 'stat' }, { name: 'stat_6', label: 'قلم فسفور', cat: 'stat' },
    { name: 'stat_7', label: 'كوريكتور', cat: 'stat' }, { name: 'stat_8', label: 'لاصق أوهو', cat: 'stat' },
    { name: 'stat_9', label: 'لزيق صغير', cat: 'stat' }, { name: 'stat_10', label: 'لزيق عريض', cat: 'stat' },
    { name: 'stat_11', label: 'مبراية', cat: 'stat' }, { name: 'stat_12', label: 'محاية', cat: 'stat' },
    { name: 'stat_13', label: 'خرزات', cat: 'stat' }, { name: 'stat_14', label: 'نزاعة خرزات', cat: 'stat' },
    { name: 'stat_15', label: 'دفتر', cat: 'stat' }, { name: 'stat_16', label: 'دفتر إحالة للعاملين', cat: 'stat' },
    { name: 'stat_17', label: 'شكالات', cat: 'stat' }, { name: 'stat_18', label: 'ظرف ورق', cat: 'stat' },
    { name: 'stat_19', label: 'مسطرة', cat: 'stat' }, { name: 'stat_20', label: 'مشرط', cat: 'stat' },
    { name: 'stat_21', label: 'مصنف كبسة', cat: 'stat' }, { name: 'stat_22', label: 'مصنف شفاف', cat: 'stat' },
    { name: 'stat_23', label: 'مصنف فولدر كبير', cat: 'stat' }, { name: 'stat_24', label: 'ماعون ورق', cat: 'stat' },
    { name: 'stat_25', label: 'ورق مكعبات', cat: 'stat' }, { name: 'stat_26', label: 'لواصق ملاحظات', cat: 'stat' },
    { name: 'stat_27', label: 'بطاقة آلية', cat: 'stat' }, { name: 'stat_28', label: 'السجل الذاتي', cat: 'stat' },
    { name: 'stat_29', label: 'حبر اسطمبة', cat: 'stat' },
    { name: 'office_1', label: 'فلاش', cat: 'office' }, { name: 'office_2', label: 'محبرة طابعة HP', cat: 'office' },
    { name: 'office_3', label: 'محبرة طابعة سامسونغ', cat: 'office' },
    { name: 'asset_1', label: 'حاسوب', cat: 'asset' }, { name: 'asset_2', label: 'طابعة', cat: 'asset' },
    { name: 'asset_3', label: 'ماسح ضوئي', cat: 'asset' }, { name: 'asset_4', label: 'كاميرا', cat: 'asset' },
    { name: 'asset_5', label: 'مولدة', cat: 'asset' },
    { name: 'furn_1', label: 'مكتب', cat: 'furn' }, { name: 'furn_2', label: 'كرسي', cat: 'furn' },
    { name: 'furn_3', label: 'طاولة', cat: 'furn' }, { name: 'furn_4', label: 'خزانة', cat: 'furn' },
    { name: 'wear_1', label: 'جزمة بلاستيك رجالي', cat: 'wear' }, { name: 'wear_2', label: 'جزمة بلاستيك نسائي', cat: 'wear' },
    { name: 'wear_3', label: 'طاقية محافظة', cat: 'wear' }, { name: 'wear_4', label: 'فيستة صفراء', cat: 'wear' },
    { name: 'food_1', label: 'شاي صباح النور', cat: 'food' }, { name: 'food_2', label: 'سكر', cat: 'food' },
    { name: 'food_3', label: 'زهورات', cat: 'food' }, { name: 'food_4', label: 'كمون وليمون', cat: 'food' },
    { name: 'food_5', label: 'بابونج', cat: 'food' }, { name: 'food_6', label: 'بن ناعم', cat: 'food' },
    { name: 'food_7', label: 'تمر', cat: 'food' }, { name: 'other', label: 'أخرى', cat: '' }
  ],

  wh_unit_list: [
    { name: 'u1', label: 'قطعة' }, { name: 'u2', label: 'علبة' }, { name: 'u3', label: 'ربطة' },
    { name: 'u4', label: 'كيلو' }, { name: 'u5', label: 'ليتر' }, { name: 'u6', label: 'متر' }
  ],

  wh_state_list: [
    { name: 'st1', label: 'جيدة' }, { name: 'st2', label: 'وسط' }, { name: 'st3', label: 'سيئة' }
  ]
};

// ربط رقم المنطقة بقائمة الوحدات الإدارية التابعة لها
window.REGION_UNIT_LIST_MAP = {
  '1': 'qy4cj07',
  '2': 'ic6ep98',
  '3': 'uz0rb92',
  '4': 'ds4zp63',
  '5': 'xb0yh66',
  '6': 'hd1ct99',
  '7': 'ev7ym58',
  '8': 'xw32o64',
  '9': 'la84i09'
};

// أسماء حقول الوحدة الإدارية حسب الكوبو لكل نموذج فرعي
window.REGION_FIELD_SUFFIX_MAP = {
  out: {
    '1': 'select_one_ft9au88',
    '2': 'select_one_ak0th66',
    '3': 'select_one_od7ss56',
    '4': 'select_one_rm3jf12',
    '5': 'select_one_rf3ih65',
    '6': 'select_one_wd8is12',
    '7': 'select_one_cl3re47',
    '8': 'select_one_rx81z48',
    '9': 'select_one_op7fz07'
  },
  in: {
    '1': 'select_one_ft9au88_in',
    '2': 'select_one_ak0th66_in',
    '3': 'select_one_od7ss56_in',
    '4': 'select_one_rm3jf12_in',
    '5': 'select_one_rf3ih65_in',
    '6': 'select_one_wd8is12_in',
    '7': 'select_one_cl3re47_in',
    '8': 'select_one_rx81z48_in',
    '9': 'select_one_op7fz07_in'
  },
  worker: {
    '1': 'name_region_worker_134',
    '2': 'select_one_ak0th66_worker',
    '3': 'select_one_od7ss56_worker',
    '4': 'select_one_rm3jf12_worker',
    '5': 'select_one_rf3ih65_worker',
    '6': 'select_one_wd8is12_worker',
    '7': 'select_one_cl3re47_worker',
    '8': 'select_one_rx81z48_worker',
    '9': 'select_one_op7fz07_worker'
  },
  grant: {
    '1': 'name_region_grant_unit1',
    '2': 'select_one_ak0th66_grant',
    '3': 'select_one_od7ss56_grant',
    '4': 'select_one_rm3jf12_grant',
    '5': 'select_one_rf3ih65_grant',
    '6': 'select_one_wd8is12_grant',
    '7': 'select_one_cl3re47_grant',
    '8': 'select_one_rx81z48_grant',
    '9': 'select_one_op7fz07_grant'
  },
  gov_out: {
    '1': 'name_region_gov_out_unit1',
    '2': 'select_one_ak0th66_gov_out',
    '3': 'select_one_od7ss56_gov_out',
    '4': 'select_one_rm3jf12_gov_out',
    '5': 'select_one_rf3ih65_gov_out',
    '6': 'select_one_wd8is12_gov_out',
    '7': 'select_one_cl3re47_gov_out',
    '8': 'select_one_rx81z48_gov_out',
    '9': 'select_one_op7fz07_gov_out'
  },
  containers: {
    '1': 'name_region_containers_unit1',
    '2': 'select_one_ak0th66_containers',
    '3': 'select_one_od7ss56_containers',
    '4': 'select_one_rm3jf12_containers',
    '5': 'select_one_rf3ih65_containers',
    '6': 'select_one_wd8is12_containers',
    '7': 'select_one_cl3re47_containers',
    '8': 'select_one_rx81z48_containers',
    '9': 'select_one_op7fz07_containers'
  },
  boq: {
    '1': 'name_region_boq_unit1',
    '2': 'select_one_ak0th66_boq',
    '3': 'select_one_od7ss56_boq',
    '4': 'select_one_rm3jf12_boq',
    '5': 'select_one_rf3ih65_boq',
    '6': 'select_one_wd8is12_boq',
    '7': 'select_one_cl3re47_boq',
    '8': 'select_one_rx81z48_boq',
    '9': 'select_one_op7fz07_boq'
  }
};
