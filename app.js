(() => {
  'use strict';

  const STORAGE_KEY = 'bolkhata_p2_state';
  const SOP_KEY = 'bolkhata_sop_done_v1';
  const BANNER_DISMISS_KEY = 'bolkhata_banner_dismissed';
  const REDUCED_MOTION = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix = 'x') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function fmtInr(n) {
    const num = Number(n) || 0;
    if (window.Reports && typeof Reports.formatInr === 'function') {
      return Reports.formatInr(num);
    }
    const sign = num < 0 ? '-' : '';
    return `${sign}₹${Math.abs(Math.round(num * 100) / 100).toLocaleString('en-IN')}`;
  }

  function fmtDate(ts) {
    return new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });
  }

  function fmtTime(ts) {
    return new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function fmtTimer(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, '0')}`;
  }

  function fmtBalance(bal) {
    const n = Number(bal) || 0;
    if (n < 0) return { text: `${t('advance')} ${fmtInr(Math.abs(n))}`, cls: 'bal-adv' };
    if (n === 0) return { text: t('settled'), cls: 'bal-zero' };
    return { text: fmtInr(n), cls: 'bal-due' };
  }

  /* ═══════════ BILINGUAL DICTIONARY ═══════════ */
  const I18N = {
    en: {
      nav_home: 'Home', nav_counter: 'Counter', nav_reports: 'Reports', nav_manual: 'Manual',
      nav_settings: 'Settings', nav_onboarding: 'Shop Setup', nav_cta: 'Launch Counter', theme_label: 'Theme',
      banner_title: 'Set up your shop profile (Phase 1 B2B)',
      banner_sub: 'Add your real shop name, phone, and UPI ID so QR codes & PDF statements carry your branding.',
      banner_cta: 'Setup Shop →', banner_later: 'Later',
      hero_eyebrow: 'Built for Indian Kirana Stores',
      hero_title: 'Speak a sale. Keep the khata clean.',
      hero_sub: 'Hinglish and Hindi voice updates udhaar, jama, and stock together — with owner checks, 8-second undo, and offline UPI statements.',
      hero_cta_primary: 'Open Counter Ledger →',
      hero_cta_secondary: 'Read Owner Manual',
      trust_1: 'Local ledger in browser', trust_2: 'Zero backend required', trust_3: 'EN / हिंदी',
      hd_live: 'LIVE PARSER PREVIEW',
      pillars_kicker: 'CAPTURE · PROTECT · RECOVER',
      pillars_title: 'Three jobs a counter ledger must get right.',
      b1_chip: '01 · Capture', b1_title: 'Hinglish & Devanagari Voice',
      b1_desc: 'Parses multi-clause sales, Indian compound numbers, fractions (aadha, pav, dedh), and grocery aliases in one sentence.',
      b2_chip: '02 · Protect', b2_title: 'Owner Voice Lock & 8s Fuse Undo',
      b2_desc: 'Duplicate-name split picker, missing-amount keypad, 30s double-entry guard, optional spectral voice check + PIN override.',
      b3_chip: '03 · Recover', b3_title: 'UPI QR, WhatsApp & PDF Statements',
      b3_desc: 'Pure-JS offline ISO/IEC 18004 UPI QR codes, pre-filled WhatsApp reminders, formula-safe CSV, and printable A4 customer statements.',
      m1_label: 'Kirana stores across India', m1_note: 'Source: FICCI / Invest India estimates',
      m2_label: 'Banking-style CSV & PDF statements', m2_note: 'Rolling periods, shop or customer view',
      m3_val: 'Offline', m3_label: 'Local ledger + optional cloud STT', m3_note: 'BYOK Sarvam Saaras v4 / Gemini optional',
      how_kicker: 'WORKFLOW', how_title: 'How BolKhata works at the counter',
      step1_title: 'Tap & Speak', step1_desc: 'Use tap-to-toggle or hold Spacebar for push-to-talk. No always-on microphone listening in the background.',
      step2_title: 'Verify & Undo', step2_desc: 'Hear spoken Hinglish confirmation, see parse confidence, fix amounts on the keypad, or pull the 8-second fuse to undo.',
      step3_title: 'Collect via UPI / PDF', step3_desc: 'Send WhatsApp reminders with live UPI links, display a scannable QR, tear the receipt stub paid, or print A4 statements.',
      faq_kicker: 'FAQ', faq_title: 'Straight answers before you switch',
      fcta_title: 'Ready to try a Hinglish voice entry?',
      fcta_sub: 'Demo store is preloaded with 10 customers, 10 items, and 12 months of realistic history. Reset anytime.',
      fcta_setup: 'Set Up My Shop',
      kpi_udhaar: 'Total Udhaar Receivable', kpi_jama: 'Jama Collected Today', kpi_low: 'Low-Stock Alerts',
      tab_all: 'All', tab_udhaar: 'Udhaar', tab_stock: 'Inventory',
      swipe_hint: 'Swipe customer row left for WA · QR · Delete',
      panel_customers: 'Customer Udhaar Ledger', panel_inventory: 'Store Inventory',
      btn_add_customer: '+ Add Customer', btn_add_item: '+ Add Item',
      search_cust: 'Search customer, landmark, phone…',
      search_ledger: 'Search entries…',
      typed_ph: 'Type or speak Hinglish…',
      rep_title: 'Reports & Statements', rep_wheel_btn: 'Quick Wheel',
      p_this_month: 'This Month', p_1m: '1M', p_3m: '3M', p_6m: '6M', p_1y: '1Y', p_all: 'All', p_custom: 'Custom',
      lbl_from: 'From', lbl_to: 'To', btn_apply: 'Apply',
      rk_udhaar: 'Total Udhaar Issued', rk_jama: 'Total Jama Collected', rk_net: 'Net Pending', rk_voice: 'Voice Entries',
      btn_export_csv: 'Export CSV', btn_export_pdf: 'Print / Save PDF Statement', btn_preview_receipt: 'Preview Receipt',
      chart_title: 'Udhaar Issued vs Jama Collected', lg_udhaar: 'Udhaar', lg_jama: 'Jama',
      top_cust_title: 'Top Credit Customers', top_item_title: 'Inventory Velocity',
      ticket_title: 'Interactive Parchi Receipt (Tear to Settle)',
      ticket_sub: 'Drag the perforated bottom stub downward or press the button to mark a balance paid.',
      ledger_db_title: 'Ledger Database',
      man_kicker: 'STANDARD OPERATING PROCEDURE (SOP)',
      man_title: 'B2B Owner Manual & Counter Playbook',
      man_sub: 'Tick off each setup step as you roll out BolKhata at your counter. Progress saves locally on this device.',
      man_print: 'Print Manual', man_try: 'Try on Counter →',
      man_progress_lbl: 'Onboarding Checklist Progress',
      set_title: 'Settings', set_sub: 'Configure your B2B shop profile, speech engine, owner voice lock, and local backups.',
      set_open_wiz: 'Open Setup Wizard',
      set_shop_h: 'Shop Profile (Phase 1 B2B)',
      lbl_shop: 'Shop Name', lbl_owner: 'Owner Name', lbl_phone: 'Business Phone',
      lbl_biz_type: 'Business Type', lbl_address: 'Address / Location', lbl_upi: 'Merchant UPI ID',
      lbl_gst: 'GSTIN (optional)', lbl_pin_opt: 'Security PIN (optional, 4–6 digits for Voice Lock override)',
      set_app_h: 'Appearance & Language', lbl_dark: 'Dark Mode', lbl_lang: 'Interface Language',
      lbl_voice_fb: 'Voice Readback & Chime',
      set_voice_h: 'Voice Engine & Speech Providers',
      lbl_trigger: 'Mic Trigger Mode', trig_tap: 'Tap to toggle', trig_ptt: 'Hold PTT',
      lbl_stt_lang: 'Default Speech Language', lbl_stt_mode: 'Speech Engine Provider',
      mode_local: 'Local Web Speech', mode_sarvam: 'Sarvam Saaras v4', mode_gemini: 'Gemini AI',
      lbl_persist_keys: 'Remember keys in browser localStorage (unchecked = session only)',
      btn_save_provider: 'Save Provider Settings',
      set_lock_h: 'Owner Voiceprint Lock & Security PIN',
      set_lock_sub: 'Optional local spectral voice check to deter casual bystanders at the counter.',
      lbl_enable_lock: 'Enable Lock',
      enroll_h: '1. Enroll Owner Voice (3 short samples, ~2.6s each)',
      enroll_tip: 'Speak naturally in a normal tone: “Ramesh Sharma ke do sau rupaye udhaar likho aur do packet doodh kam karo.”',
      btn_record_sample: 'Record Sample', btn_test_verify: 'Live Test Verify',
      lbl_strictness: 'Verification Strictness',
      lbl_pin_setup: '2. Confirmation PIN Override (4–6 digits)',
      btn_save_pin: 'Save PIN', btn_clear_pin: 'Clear',
      set_data_h: 'Data Management & Backups',
      btn_export_json: 'Export JSON Backup', btn_import_json: 'Import JSON Backup', btn_export_all_csv: 'Export CSV (All Time)',
      ob_badge: 'Phase 1 · Merchant B2B Setup', ob_title: 'Configure Your Shop Account',
      ob_phase_note: 'Phase 1 supports merchant/shop-owner accounts stored privately on this device. Customer self-service login profiles are planned for Phase 2.',
      ob_save: 'Save Shop & Open Counter →', ob_skip: 'Back to Home',
      footer_tag: 'Voice-first counter ledger, UPI QR billing, and micro-inventory for Indian kirana stores.',
      advance: 'Advance', settled: 'Settled', due: 'Due',
      lock_on: 'Voice Lock: On', lock_off: 'Voice Lock: Off', lock_need_vp: 'Voice Lock: Enroll',
      last_parse: 'Last Parse Confidence', recovery_rate: 'Credit Recovery Rate',
      no_data: 'No records in this range.', undo: 'Undo', edit: 'Edit Manually', respeak: 'Re-speak',
      clear_vp: 'Clear Voiceprint', reset_demo: 'Reset Demo Data', hold_confirm: 'Tap to Cancel',
      full_shop_stmt: 'Full Shop Statement', all_types: 'All Types', all_custs: 'All Customers',
      tips_label: 'Tips',
      qr_btn: 'UPI QR', wa_btn: 'WhatsApp', pdf_btn: 'PDF Stmt', add_udhaar_btn: '+ Udhaar', add_jama_btn: 'Record Jama',
      tear_cta: 'TEAR TO MARK PAID →', tear_done: 'Marked Paid & Settled!'
    },
    hi: {
      nav_home: 'होम', nav_counter: 'काउंटर', nav_reports: 'रिपोर्ट्स', nav_manual: 'मैनुअल',
      nav_settings: 'सेटिंग्स', nav_onboarding: 'दुकान सेटअप', nav_cta: 'काउंटर खोलें', theme_label: 'थीम',
      banner_title: 'अपनी दुकान प्रोफ़ाइल सेट करें (फ़ेज़ 1 B2B)',
      banner_sub: 'अपना असली दुकान नाम, फ़ोन और UPI ID जोड़ें ताकि QR और PDF स्टेटमेंट पर आपकी ब्रांडिंग रहे।',
      banner_cta: 'सेटअप करें →', banner_later: 'बाद में',
      hero_eyebrow: 'भारतीय किराना दुकानों के लिए बनाया गया',
      hero_title: 'बिक्री बोलिए। खाता साफ़ रखिए।',
      hero_sub: 'हिंग्लिश और हिंदी आवाज़ से उधार, जमा और स्टॉक एक साथ अपडेट करें — 8 सेकंड अंडू और ऑफ़लाइन UPI स्टेटमेंट के साथ।',
      hero_cta_primary: 'काउंटर खाता खोलें →',
      hero_cta_secondary: 'ओनर मैनुअल पढ़ें',
      trust_1: 'ब्राउज़र में लोकल खाता', trust_2: 'कोई बैकएंड ज़रूरी नहीं', trust_3: 'EN / हिंदी',
      hd_live: 'लाइव पार्सर प्रीव्यू',
      pillars_kicker: 'कैप्चर · प्रोटेक्ट · रिकवर',
      pillars_title: 'काउंटर खाते के तीन सबसे ज़रूरी काम।',
      b1_chip: '01 · कैप्चर', b1_title: 'हिंग्लिश और देवनागरी वॉइस',
      b1_desc: 'एक ही वाक्य में कई आइटम, हिंदी गिनती, आधा-पाव-डेढ़ जैसे हिस्से और किराना नाम समझता है।',
      b2_chip: '02 · प्रोटेक्ट', b2_title: 'ओनर वॉइस लॉक और 8s अंडू',
      b2_desc: 'एक जैसे नाम का पिकर, कीपैड सुरक्षा, 30s डबल-एंट्री गार्ड, और वैकल्पिक वॉइस लॉक + PIN ओवरराइड।',
      b3_chip: '03 · रिकवर', b3_title: 'UPI QR, व्हाट्सऐप और PDF स्टेटमेंट',
      b3_desc: 'ऑफ़लाइन ISO UPI QR कोड, तैयार व्हाट्सऐप रिमाइंडर, सुरक्षित CSV और प्रिंट होने वाला A4 ग्राहक स्टेटमेंट।',
      m1_label: 'भारत में किराना दुकानें', m1_note: 'स्रोत: FICCI / Invest India अनुमान',
      m2_label: 'बैंक जैसा CSV और PDF स्टेटमेंट', m2_note: '3M, 6M, 1Y और ग्राहक-वार रिपोर्ट',
      m3_val: 'ऑफ़लाइन', m3_label: 'लोकल खाता + वैकल्पिक क्लाउड STT', m3_note: 'Sarvam Saaras v4 / Gemini वैकल्पिक',
      how_kicker: 'प्रक्रिया', how_title: 'काउंटर पर BolKhata कैसे काम करता है',
      step1_title: 'टैप करके बोलें', step1_desc: 'टैप-टू-टॉगल या Spacebar दबाकर बोलें। माइक कभी पीछे लगातार ऑन नहीं रहता।',
      step2_title: 'जाँचें और अंडू करें', step2_desc: 'हिंदी/हिंग्लिश में बोलकर पुष्टि सुनें, कॉन्फ़िडेंस देखें, कीपैड से सुधारें या 8 सेकंड में अंडू करें।',
      step3_title: 'UPI / PDF से वसूली', step3_desc: 'UPI लिंक वाला व्हाट्सऐप रिमाइंडर भेजें, QR दिखाएँ, पर्ची फाड़कर चुकता करें या A4 PDF निकालें।',
      faq_kicker: 'सवाल-जवाब', faq_title: 'शुरू करने से पहले सीधी जानकारी',
      fcta_title: 'पहली हिंग्लिश वॉइस एंट्री आज़माएँ?',
      fcta_sub: 'डेमो दुकान में 10 ग्राहक, 10 आइटम और 12 महीने का इतिहास पहले से है। कभी भी रीसेट करें।',
      fcta_setup: 'मेरी दुकान सेट करें',
      kpi_udhaar: 'कुल बकाया उधार', kpi_jama: 'आज की जमा वसूली', kpi_low: 'कम स्टॉक अलर्ट',
      tab_all: 'सभी', tab_udhaar: 'उधार', tab_stock: 'स्टॉक',
      swipe_hint: 'WA · QR · डिलीट के लिए ग्राहक को बाएँ स्वाइप करें',
      panel_customers: 'ग्राहक उधार खाता', panel_inventory: 'दुकान स्टॉक',
      btn_add_customer: '+ ग्राहक जोड़ें', btn_add_item: '+ आइटम जोड़ें',
      search_cust: 'ग्राहक, पता या फ़ोन खोजें…',
      search_ledger: 'एंट्री खोजें…',
      typed_ph: 'हिंदी / हिंग्लिश बोलें या लिखें…',
      rep_title: 'रिपोर्ट्स और स्टेटमेंट', rep_wheel_btn: 'क्विक व्हील',
      p_this_month: 'इस महीने', p_1m: '1M', p_3m: '3M', p_6m: '6M', p_1y: '1Y', p_all: 'सभी', p_custom: 'कस्टम',
      lbl_from: 'से', lbl_to: 'तक', btn_apply: 'लागू करें',
      rk_udhaar: 'कुल उधार दिया', rk_jama: 'कुल जमा वसूला', rk_net: 'नेट बकाया', rk_voice: 'वॉइस एंट्रीज़',
      btn_export_csv: 'CSV एक्सपोर्ट', btn_export_pdf: 'प्रिंट / PDF स्टेटमेंट', btn_preview_receipt: 'पर्ची देखें',
      chart_title: 'उधार बनाम जमा वसूली', lg_udhaar: 'उधार', lg_jama: 'जमा',
      top_cust_title: 'टॉप उधार ग्राहक', top_item_title: 'स्टॉक मूवमेंट',
      ticket_title: 'इंटरैक्टिव पर्ची रसीद (चुकता करने के लिए फाड़ें)',
      ticket_sub: 'नीचे की पर्ची को खींचें या बटन दबाकर बैलेंस चुकता दर्ज करें।',
      ledger_db_title: 'खाता डेटाबेस',
      man_kicker: 'स्टैंडर्ड ऑपरेटिंग प्रोसीजर (SOP)',
      man_title: 'B2B ओनर मैनुअल और काउंटर प्लेबुक',
      man_sub: 'हर सेटअप स्टेप पर टिक लगाते जाएँ। आपकी प्रोग्रेस इसी डिवाइस पर सेव होती है।',
      man_print: 'मैनुअल प्रिंट', man_try: 'काउंटर पर आज़माएँ →',
      man_progress_lbl: 'सेटअप चेकलिस्ट प्रोग्रेस',
      set_title: 'सेटिंग्स', set_sub: 'दुकान प्रोफ़ाइल, स्पीच इंजन, वॉइस लॉक और लोकल बैकअप सेट करें।',
      set_open_wiz: 'सेटअप विज़र्ड खोलें',
      set_shop_h: 'दुकान प्रोफ़ाइल (फ़ेज़ 1 B2B)',
      lbl_shop: 'दुकान का नाम', lbl_owner: 'मालिक का नाम', lbl_phone: 'व्यापार फ़ोन',
      lbl_biz_type: 'दुकान का प्रकार', lbl_address: 'पता / लोकेशन', lbl_upi: 'व्यापार UPI ID',
      lbl_gst: 'GSTIN (वैकल्पिक)', lbl_pin_opt: 'सिक्योरिटी PIN (वैकल्पिक, 4–6 अंक)',
      set_app_h: 'थीम और भाषा', lbl_dark: 'डार्क मोड', lbl_lang: 'इंटरफ़ेस भाषा',
      lbl_voice_fb: 'वॉइस रीडबैक और चाइम',
      set_voice_h: 'वॉइस इंजन और स्पीच प्रोवाइडर',
      lbl_trigger: 'माइक मोड', trig_tap: 'टैप करें', trig_ptt: 'दबाकर रखें (PTT)',
      lbl_stt_lang: 'डिफ़ॉल्ट बोली भाषा', lbl_stt_mode: 'स्पीच इंजन प्रोवाइडर',
      mode_local: 'लोकल वेब स्पीच', mode_sarvam: 'Sarvam Saaras v4', mode_gemini: 'Gemini AI',
      lbl_persist_keys: 'कुंजियाँ ब्राउज़र localStorage में सेव करें (बंद होने पर सिर्फ़ सेशन)',
      btn_save_provider: 'प्रोवाइडर सेव करें',
      set_lock_h: 'ओनर वॉइसप्रिंट लॉक और सिक्योरिटी PIN',
      set_lock_sub: 'काउंटर पर बाहरी लोगों को रोकने के लिए वैकल्पिक लोकल आवाज़ जाँच।',
      lbl_enable_lock: 'लॉक चालू करें',
      enroll_h: '1. मालिक की आवाज़ रजिस्टर करें (3 छोटे सैंपल, ~2.6s)',
      enroll_tip: 'सामान्य आवाज़ में बोलें: “रमेश शर्मा के दो सौ रुपये उधार लिखो और दो पैकेट दूध कम करो।”',
      btn_record_sample: 'सैंपल रिकॉर्ड करें', btn_test_verify: 'लाइव जाँच करें',
      lbl_strictness: 'जाँच सख़्ती',
      lbl_pin_setup: '2. कन्फ़र्मेशन PIN ओवरराइड (4–6 अंक)',
      btn_save_pin: 'PIN सेव', btn_clear_pin: 'हटाएँ',
      set_data_h: 'डेटा प्रबंधन और बैकअप',
      btn_export_json: 'JSON बैकअप लें', btn_import_json: 'JSON बैकअप अपलोड', btn_export_all_csv: 'CSV (पूरा इतिहास)',
      ob_badge: 'फ़ेज़ 1 · B2B मर्चेंट सेटअप', ob_title: 'अपनी दुकान का खाता बनाएँ',
      ob_phase_note: 'फ़ेज़ 1 में सिर्फ़ दुकानदार/मर्चेंट खाते इसी डिवाइस पर सेव होते हैं। ग्राहक लॉगिन प्रोफ़ाइल फ़ेज़ 2 में आएंगे।',
      ob_save: 'दुकान सेव करें और काउंटर खोलें →', ob_skip: 'होम पर वापस',
      footer_tag: 'भारतीय किराना दुकानों के लिए वॉइस-फ़र्स्ट खाता, UPI QR बिलिंग और स्टॉक।',
      advance: 'एडवांस', settled: 'चुकता', due: 'बकाया',
      lock_on: 'वॉइस लॉक: चालू', lock_off: 'वॉइस लॉक: बंद', lock_need_vp: 'वॉइस लॉक: रजिस्टर करें',
      last_parse: 'पिछली वॉइस कॉन्फ़िडेंस', recovery_rate: 'उधार वसूली दर',
      no_data: 'इस अवधि में कोई डेटा नहीं है।', undo: 'अंडू', edit: 'बदलें', respeak: 'फिर बोलें',
      clear_vp: 'वॉइसप्रिंट हटाएँ', reset_demo: 'डेमो डेटा रीसेट', hold_confirm: 'रद्द करने के लिए टैप करें',
      full_shop_stmt: 'पूरी दुकान का स्टेटमेंट', all_types: 'सभी प्रकार', all_custs: 'सभी ग्राहक',
      tips_label: 'सुझाव',
      qr_btn: 'UPI QR', wa_btn: 'व्हाट्सऐप', pdf_btn: 'PDF स्टेटमेंट', add_udhaar_btn: '+ उधार', add_jama_btn: 'जमा दर्ज करें',
      tear_cta: 'चुकता करने के लिए फाड़ें →', tear_done: 'चुकता दर्ज हो गया!'
    }
  };

  const FAQ_ITEMS = [
    {
      q: { en: 'Does BolKhata really work offline without API keys?', hi: 'क्या BolKhata सच में बिना API की के ऑफ़लाइन चलता है?' },
      a: {
        en: 'Yes for your ledger, customers, inventory, Hinglish/Devanagari parser, UPI QR generator, CSV export, and printable PDF statements — all run locally in your browser with zero backend. Speech-to-text uses the browser Web Speech API by default (Chrome/Edge may route audio via the browser’s speech service); Sarvam Saaras v4 and Gemini AI are strictly optional BYOK upgrades.',
        hi: 'हाँ — आपका खाता, ग्राहक, स्टॉक, पार्सर, UPI QR, CSV और प्रिंट PDF पूरी तरह लोकल चलते हैं। डिफ़ॉल्ट स्पीच-टू-टेक्स्ट ब्राउज़र के Web Speech API का उपयोग करता है (Chrome/Edge अपनी ब्राउज़र सेवा उपयोग कर सकते हैं)। Sarvam Saaras v4 और Gemini AI केवल वैकल्पिक हैं।'
      }
    },
    {
      q: { en: 'How secure is the Owner Voiceprint Lock?', hi: 'ओनर वॉइसप्रिंट लॉक कितना सुरक्षित है?' },
      a: {
        en: 'It computes a 32-dim spectral vector locally in JS to help deter bystanders or kids tapping the mic. It is NOT cryptographic biometric authentication. In loud shops (traffic, mixer, TV), pair it with Push-to-Talk and a 4–6 digit Confirmation PIN.',
        hi: 'यह ब्राउज़र में लोकल 32-डाइमेंशन आवाज़ जाँच करता है जो बाहरी लोगों या बच्चों को रोकने में मदद करती है। यह बैंक-ग्रेड बायोमेट्रिक सुरक्षा नहीं है। शोर वाली दुकान में इसे Push-to-Talk और PIN के साथ इस्तेमाल करें।'
      }
    },
    {
      q: { en: 'Where is my shop data stored?', hi: 'मेरी दुकान का डेटा कहाँ सेव होता है?' },
      a: {
        en: 'Everything stays in your browser’s localStorage on this device. There is no BolKhata cloud database. Use Settings → Export JSON Backup regularly before clearing browser history or switching phones.',
        hi: 'सारा डेटा सिर्फ़ आपके इस डिवाइस के ब्राउज़र localStorage में रहता है। कोई BolKhata क्लाउड सर्वर नहीं है। फ़ोन बदलने या हिस्ट्री साफ़ करने से पहले JSON बैकअप डाउनलोड करें।'
      }
    },
    {
      q: { en: 'Does it support customer logins or multi-branch sync?', hi: 'क्या ग्राहक लॉगिन या कई दुकानों का सिंक है?' },
      a: {
        en: 'Phase 1 is strictly B2B merchant-only for one counter per device. Customer-facing self-service profiles and optional encrypted cloud sync are planned for Phase 2.',
        hi: 'फ़ेज़ 1 अभी केवल दुकानदार (B2B) के एक काउंटर के लिए है। ग्राहक प्रोफ़ाइल और वैकल्पिक क्लाउड सिंक फ़ेज़ 2 के लिए योजना में हैं।'
      }
    },
    {
      q: { en: 'What if the voice parser misses a customer or amount?', hi: 'अगर वॉइस पार्सर नाम या रकम सही न पकड़े तो?' },
      a: {
        en: 'BolKhata never silently guesses risky entries: duplicate names trigger “Kaunse Ramesh?”, missing amounts open the keypad, unknown names open the New Entry drawer, and every saved entry shows an 8-second Undo fuse plus Edit Manually.',
        hi: 'BolKhata जोखिम भरी एंट्री चुपचाप सेव नहीं करता: एक जैसे नाम पर पिकर खुलता है, रकम न होने पर कीपैड, नए नाम पर नया खाता ड्रॉअर, और हर एंट्री के बाद 8-सेकंड अंडू मिलता है।'
      }
    }
  ];

  const HOME_SAMPLES = [
    { label: 'Udhaar + Stock', cmd: 'Ramesh Sharma ke 140 rupaye udhaar likho aur 2 packet doodh kam karo' },
    { label: 'Devanagari', cmd: '2 पैकेट दूध और आधा किलो चीनी कम करो' },
    { label: 'Duplicate Name', cmd: 'Ramesh ke 200 rupaye udhaar likho' },
    { label: 'UPI Reminder', cmd: 'Ramesh Sharma ko reminder bhejo' },
    { label: 'Jama + Fraction', cmd: 'Sunita ji ne 500 rupaye jama kiye aur aadha kilo cheeni kam karo' }
  ];

  /* ═══════════ STATE STORE ═══════════ */
  function loadState() {
    const seed = window.BolKhataDemo.seed();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return seed;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.c) || !Array.isArray(parsed.i) || !Array.isArray(parsed.l)) {
        return seed;
      }
      return {
        c: parsed.c,
        i: parsed.i,
        l: parsed.l,
        lang: parsed.lang === 'hi' ? 'hi' : 'en',
        set: Object.assign({}, seed.set, parsed.set || {})
      };
    } catch {
      return seed;
    }
  }

  let state = loadState();
  let sopDone = {};
  try { sopDone = JSON.parse(localStorage.getItem(SOP_KEY) || '{}') || {}; } catch { sopDone = {}; }

  const ui = {
    route: 'home',
    counterTab: 'all',
    reportPeriod: '3m',
    customRange: null,
    openCustId: null,
    flashIds: new Set(),
    lastParse: null, // { transcript, parsed, confidence, source, fallbackNote, speakerCheck }
    ticketCustId: null,
    ticketTorn: false,
    enrollSamples: [],
    undoSnapshot: null,
    toastTimer: null,
    toastFuseAnim: null,
    toastRemainingMs: 0,
    toastStartTs: 0,
    toastPaused: false,
    chartBars: [],
    heroTimer: null,
    activeOptionWheelRaf: 0
  };

  function t(key) {
    const dict = I18N[state.lang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('localStorage save failed:', err);
    }
    if (window.VoiceEngine) {
      VoiceEngine.setContext({ customers: state.c, items: state.i });
    }
  }

  function saveSop() {
    try { localStorage.setItem(SOP_KEY, JSON.stringify(sopDone)); } catch {}
  }

  function snapshot() {
    return JSON.stringify({
      c: state.c,
      i: state.i,
      l: state.l,
      recent: window.Parser ? Parser.recent.slice() : []
    });
  }

  function restoreSnapshot(snapStr) {
    if (!snapStr) return;
    try {
      const s = JSON.parse(snapStr);
      state.c = s.c;
      state.i = s.i;
      state.l = s.l;
      if (window.Parser && Array.isArray(s.recent)) {
        Parser.recent.length = 0;
        s.recent.forEach(x => Parser.recent.push(x));
      }
      saveState();
      renderCounter();
      if (ui.route === 'reports') renderReports();
    } catch (e) {
      console.error('Failed to restore snapshot', e);
    }
  }

  /* ═══════════ AUDIO CHIME & READBACK ═══════════ */
  function playChime(type = 'ok') {
    if (!state.set.voice) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const now = ctx.currentTime;
      if (type === 'ok') {
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.09);
      } else {
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
      }
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
      setTimeout(() => ctx.close().catch(() => {}), 300);
    } catch {}
  }

  function speak(text) {
    if (!state.set.voice || !text || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = state.lang === 'hi' ? 'hi-IN' : 'en-IN';
      u.rate = 1.04;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  /* ═══════════ REACT BITS VANILLA HELPERS ═══════════ */
  function syncRubberSegment(segEl, activeBtn) {
    if (!segEl) return;
    const thumb = segEl.querySelector('.rs__thumb');
    const btn = activeBtn || segEl.querySelector('[aria-selected="true"], [aria-pressed="true"]');
    if (!thumb || !btn) return;
    const padOffset = segEl.classList.contains('rs--sm') ? 3 : 4;
    const w = btn.offsetWidth;
    const x = btn.offsetLeft;
    if (w > 0) {
      thumb.style.width = `${w}px`;
      thumb.style.transform = `translateX(${x - (segEl.scrollLeft ? 0 : 0)}px)`;
    } else {
      thumb.style.transform = `translateX(${padOffset}px)`;
    }
  }

  function setSegmentActive(segId, attr, value) {
    const seg = document.getElementById(segId);
    if (!seg) return;
    let active = null;
    $$('.rs__btn', seg).forEach(b => {
      const match = b.getAttribute(attr) === value;
      if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', match ? 'true' : 'false');
      else b.setAttribute('aria-pressed', match ? 'true' : 'false');
      if (match) active = b;
    });
    requestAnimationFrame(() => syncRubberSegment(seg, active));
  }

  function statusMarkSvg(st = 'idle') {
    const cross = st === 'err'
      ? '<path d="M7 7l6 6M13 7l-6 6" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/>'
      : '<path class="sm__check" pathLength="1" d="M6 10.5l2.8 2.8L14.5 7.2"/>';
    return `<svg class="sm" data-state="${st}" viewBox="0 0 20 20" aria-hidden="true"><circle class="sm__ring" cx="10" cy="10" r="8"/>${cross}</svg>`;
  }

  function renderContextMeter(container, { pct, title, subtitle, breakdown = [], openDefault = false }) {
    if (!container) return;
    const wasOpen = container.classList.contains('open') || openDefault;
    const clamped = Math.max(0, Math.min(100, Math.round(pct || 0)));
    const count = 36;
    const filledTotal = Math.round((clamped / 100) * count);
    const colors = ['#034F46', '#10b981', '#C9A0FF', '#d97706'];
    const totalW = breakdown.reduce((s, b) => s + Math.max(0, b.weight || 0), 0) || 1;
    let cum = 0;
    const ends = breakdown.map((b, idx) => {
      cum += (Math.max(0, b.weight || 0) / totalW) * filledTotal;
      return { end: cum, color: b.color || colors[idx % colors.length] };
    });

    let lines = '';
    for (let i = 0; i < count; i++) {
      const ang = (360 * i) / count;
      let stroke = 'color-mix(in srgb, var(--ink-primary) 14%, transparent)';
      if (i < filledTotal) {
        const hit = ends.find(e => i < Math.ceil(e.end));
        stroke = hit ? hit.color : colors[0];
      }
      lines += `<line x1="40" y1="5" x2="40" y2="14" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" transform="rotate(${ang} 40 40)"/>`;
    }

    const rowsHtml = breakdown.map((b, idx) => `
      <div class="cm__row">
        <span><i class="cm__swatch" style="background:${esc(b.color || colors[idx % colors.length])}"></i>${esc(b.label)}</span>
        <strong class="mono">${esc(b.value)}</strong>
      </div>
    `).join('');

    container.classList.toggle('open', wasOpen);
    container.innerHTML = `
      <div class="cm__panel">
        <button class="cm__toggle" type="button" aria-expanded="${wasOpen ? 'true' : 'false'}">
          <svg class="cm__dial" viewBox="0 0 80 80" aria-hidden="true">${lines}</svg>
          <span class="cm__meta">
            <span class="cm__percent">${clamped}%</span>
            <span class="cm__reading">${esc(title)}</span>
            <small>${esc(subtitle)}</small>
          </span>
          <span class="cm__chev" aria-hidden="true">▾</span>
        </button>
        <div class="cm__clip">
          <div class="cm__list">${rowsHtml || `<div class="cm__row mut">${esc(t('no_data'))}</div>`}</div>
        </div>
      </div>
    `;
    const btn = $('.cm__toggle', container);
    if (btn) {
      btn.addEventListener('click', () => {
        const next = !container.classList.contains('open');
        container.classList.toggle('open', next);
        btn.setAttribute('aria-expanded', next ? 'true' : 'false');
      });
    }
  }

  function createFuseButton({ label, armLabel, doneLabel, duration = 4500, tone = 'danger', onCommit, onCancel }) {
    const wrap = document.createElement('span');
    wrap.className = 'fuse-btn';
    wrap.dataset.phase = 'idle';
    if (tone === 'forest') wrap.dataset.tone = 'forest';
    wrap.innerHTML = `
      <button type="button" class="fuse-btn__face fuse-btn__idle">${esc(label)}</button>
      <button type="button" class="fuse-btn__face fuse-btn__undo">
        <span>${esc(armLabel || t('hold_confirm'))}</span>
        <span class="fuse-btn__bar"></span>
      </button>
      <span class="fuse-btn__face fuse-btn__settled" aria-live="polite">${esc(doneLabel || 'Done ✓')}</span>
    `;
    const idleBtn = $('.fuse-btn__idle', wrap);
    const undoBtn = $('.fuse-btn__undo', wrap);
    const bar = $('.fuse-btn__bar', wrap);
    let anim = null;
    let paused = false;

    function cancelFuse() {
      if (anim) { anim.cancel(); anim = null; }
      wrap.dataset.phase = 'idle';
      if (onCancel) onCancel();
      idleBtn.focus();
    }

    function arm() {
      wrap.dataset.phase = 'armed';
      if (typeof bar.animate === 'function' && !REDUCED_MOTION) {
        anim = bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
          duration,
          easing: 'linear',
          fill: 'forwards'
        });
        anim.onfinish = () => {
          if (wrap.dataset.phase !== 'armed') return;
          wrap.dataset.phase = 'settled';
          anim = null;
          if (onCommit) onCommit();
          setTimeout(() => { wrap.dataset.phase = 'idle'; }, 1800);
        };
      } else {
        const tm = setTimeout(() => {
          if (wrap.dataset.phase !== 'armed') return;
          wrap.dataset.phase = 'settled';
          if (onCommit) onCommit();
          setTimeout(() => { wrap.dataset.phase = 'idle'; }, 1800);
        }, duration);
        anim = { cancel: () => clearTimeout(tm), pause: () => {}, play: () => {} };
      }
      undoBtn.focus();
    }

    idleBtn.addEventListener('click', arm);
    undoBtn.addEventListener('click', cancelFuse);
    wrap.addEventListener('pointerenter', () => {
      if (anim && wrap.dataset.phase === 'armed' && !paused) { paused = true; anim.pause?.(); }
    });
    wrap.addEventListener('pointerleave', () => {
      if (anim && wrap.dataset.phase === 'armed' && paused) { paused = false; anim.play?.(); }
    });
    wrap.addEventListener('keydown', e => {
      if (e.key === 'Escape' && wrap.dataset.phase === 'armed') {
        e.preventDefault();
        cancelFuse();
      }
    });
    return wrap;
  }

  function animateCount(el, target, { prefix = '', suffix = '', format = 'int' } = {}) {
    if (!el) return;
    if (REDUCED_MOTION) {
      el.textContent = format === 'inr' ? fmtInr(target) : `${prefix}${Math.round(target)}${suffix}`;
      return;
    }
    const prev = Number(el.dataset.curVal || 0);
    el.dataset.curVal = String(target);
    const start = performance.now();
    const dur = 420;
    function step(now) {
      const p = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const v = prev + (target - prev) * ease;
      el.textContent = format === 'inr' ? fmtInr(v) : `${prefix}${Math.round(v)}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function bindSpotlightAndSpecular() {
    document.addEventListener('pointermove', e => {
      const target = e.target.closest('.spotlight-card, .spec-btn');
      if (!target) return;
      const r = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${e.clientX - r.left}px`);
      target.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  /* ═══════════ THEME & LANGUAGE ═══════════ */
  function applyTheme() {
    const dark = state.set.theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const icon = $('#themeIcon');
    if (icon) icon.textContent = dark ? '☀️' : '🌙';
    const tg = $('#tgTheme');
    if (tg) tg.checked = dark;
    const sb = $('#sideThemeBtn');
    if (sb) sb.innerHTML = `${dark ? '☀️' : '🌙'} <span data-i18n="theme_label">${esc(t('theme_label'))}</span>`;
    if (ui.route === 'reports') drawReportsChart();
  }

  function toggleTheme() {
    state.set.theme = state.set.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyTheme();
  }

  function applyLang() {
    document.documentElement.lang = state.lang === 'hi' ? 'hi' : 'en';
    $$('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    const cs = $('#custSearch'); if (cs) cs.placeholder = t('search_cust');
    const ls = $('#ledgerSearch'); if (ls) ls.placeholder = t('search_ledger');
    const ti = $('#typedInput'); if (ti) ti.placeholder = t('typed_ph');
    const lb = $('#langBtn'); if (lb) lb.textContent = state.lang === 'hi' ? 'हिं / EN' : 'EN / हिं';
    const slb = $('#sideLangBtn'); if (slb) slb.textContent = state.lang === 'hi' ? 'हिंदी / EN' : 'EN / हिंदी';
    setSegmentActive('langSeg', 'data-lang', state.lang);

    renderFaq();
    renderHeroDemoSamples();
    renderMarquee();
    updateLockPill();
    renderCounter();
    if (ui.route === 'reports') renderReports();
    if (ui.route === 'manual') renderManual();
    if (ui.route === 'settings') renderSettings();
    requestAnimationFrame(() => $$('.rs').forEach(seg => syncRubberSegment(seg)));
  }

  function setLang(lang) {
    state.lang = lang === 'hi' ? 'hi' : 'en';
    saveState();
    applyLang();
  }

  /* ═══════════ ROUTER ═══════════ */
  const VALID_ROUTES = ['home', 'counter', 'reports', 'manual', 'settings', 'onboarding'];

  function parseHashRoute() {
    const raw = (location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    if (raw === 'stats') return 'reports';
    return VALID_ROUTES.includes(raw) ? raw : 'home';
  }

  function navigate(route, push = true) {
    const target = VALID_ROUTES.includes(route) ? route : 'home';
    if (push && location.hash !== `#${target}`) {
      location.hash = `#${target}`;
      return;
    }
    const prev = ui.route;
    ui.route = target;
    if (prev !== target) {
      stopHeroDemo();
      closeDrawer();
    }

    $$('.view').forEach(v => v.classList.toggle('active', v.id === `v-${target}`));
    $$('[data-route]').forEach(el => {
      if (el.classList.contains('nl') || el.classList.contains('si')) {
        el.classList.toggle('active', el.getAttribute('data-route') === target);
      }
    });

    const isCounter = target === 'counter';
    document.body.classList.toggle('has-dock', isCounter);
    const dock = $('#dock');
    if (dock) dock.hidden = !isCounter;

    // Show onboarding nudge gently on app pages (never blocks #home!)
    const banner = $('#setupBanner');
    const dismissed = sessionStorage.getItem(BANNER_DISMISS_KEY) === '1';
    if (banner) {
      banner.hidden = state.set.onboardingDone || dismissed || target === 'home' || target === 'onboarding';
    }

    window.scrollTo({ top: 0, behavior: 'auto' });

    if (target === 'counter') renderCounter();
    if (target === 'reports') renderReports();
    if (target === 'manual') renderManual();
    if (target === 'settings') renderSettings();
    if (target === 'onboarding') renderOnboarding();

    requestAnimationFrame(() => $$('.rs').forEach(seg => syncRubberSegment(seg)));
  }

  /* ═══════════ DRAWER ═══════════ */
  function openDrawer() {
    $('#side').classList.add('open');
    $('#scrim').classList.add('open');
    $('#side').setAttribute('aria-hidden', 'false');
    $('#burger').setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    $('#side').classList.remove('open');
    $('#scrim').classList.remove('open');
    $('#side').setAttribute('aria-hidden', 'true');
    $('#burger').setAttribute('aria-expanded', 'false');
  }

  /* ═══════════ MODAL / KEYPAD / PICKER ═══════════ */
  function openModal(html, { drawer = false, amber = false, onClose = null } = {}) {
    const modal = $('#modal');
    const sheet = $('#modalSheet');
    sheet.className = 'sheet' + (drawer ? ' drawer' : '') + (amber ? ' amber' : '');
    sheet.innerHTML = html;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modal._onClose = onClose;
    const focusEl = sheet.querySelector('button, input, select');
    if (focusEl) setTimeout(() => focusEl.focus(), 30);
    return sheet;
  }

  function closeModal() {
    if (ui.activeOptionWheelRaf) {
      cancelAnimationFrame(ui.activeOptionWheelRaf);
      ui.activeOptionWheelRaf = 0;
    }
    const modal = $('#modal');
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (typeof modal._onClose === 'function') {
      const cb = modal._onClose;
      modal._onClose = null;
      cb();
    }
  }

  /* ═══════════ HOME LANDING ═══════════ */
  function renderMarquee() {
    const track = $('#marqueeTrack');
    if (!track) return;
    const phrases = [
      'Ramesh Sharma ke 140 rupaye udhaar likho',
      '2 पैकेट दूध और आधा किलो चीनी कम करो',
      'Sunita ji ne 500 rupaye jama kiye',
      'Suresh ke 1 hazaar 5 sau udhaar',
      'Imran Shaikh ko reminder bhejo',
      '10 bag atta stock mein add karo'
    ];
    const items = phrases.map(p => `<span class="text-loop__item"><span>“${esc(p)}”</span><span aria-hidden="true">✦</span></span>`).join('');
    track.innerHTML = items + items;
  }

  function renderHeroDemoSamples() {
    const wrap = $('#hdSamples');
    if (!wrap) return;
    wrap.innerHTML = HOME_SAMPLES.map((s, idx) =>
      `<button type="button" class="sample-chip${idx === 0 ? ' on' : ''}" data-hidx="${idx}">${esc(s.label)}</button>`
    ).join('');
    $$('.sample-chip', wrap).forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.sample-chip', wrap).forEach(b => b.classList.remove('on'));
        btn.classList.add('on');
        runHeroSample(HOME_SAMPLES[Number(btn.dataset.hidx)].cmd);
      });
    });
    runHeroSample(HOME_SAMPLES[0].cmd, false);
  }

  function stopHeroDemo() {
    if (ui.heroTimer) { clearInterval(ui.heroTimer); ui.heroTimer = null; }
    const btn = $('#hdPlayBtn');
    if (btn) { btn.dataset.state = 'idle'; btn.setAttribute('aria-pressed', 'false'); }
  }

  function runHeroSample(cmd, animate = true) {
    const tr = $('#hdTranscript');
    const res = $('#hdResult');
    const confEl = $('#hdConf');
    const btn = $('#hdPlayBtn');
    if (!tr || !res || !window.Parser) return;

    stopHeroDemo();
    const parsed = Parser.parse(cmd, state.c, state.i);
    const conf = Parser.scoreConfidence(parsed);

    function showParsed() {
      tr.textContent = `“${cmd}”`;
      if (confEl) {
        confEl.textContent = `${conf}% match`;
        confEl.style.background = conf >= 80 ? 'var(--accent-mint)' : 'var(--accent-amber)';
      }
      res.innerHTML = parsed.map(act => {
        if (act.intent === 'add_udhaar') {
          const name = act.customers.length > 1 ? `Kaunse ${act.customers[0].name.split(' ')[0]}?` : (act.customers[0]?.name || act.newName || 'Customer');
          return `<span class="tag-amber mono">udhaar +${esc(fmtInr(act.amount || 0))} · ${esc(name)}</span>`;
        }
        if (act.intent === 'record_payment') {
          const name = act.customers[0]?.name || act.newName || 'Customer';
          return `<span class="tag-mint mono">jama ${esc(fmtInr(act.amount || 0))} · ${esc(name)}</span>`;
        }
        if (act.intent === 'deduct_stock') {
          return `<span class="tag-coral mono">stock −${esc(act.qty || 1)} ${esc(act.unit || '')} · ${esc(act.item?.name || act.newItem)}</span>`;
        }
        if (act.intent === 'add_stock') {
          return `<span class="tag-lav mono">stock +${esc(act.qty || 1)} ${esc(act.unit || '')} · ${esc(act.item?.name || act.newItem)}</span>`;
        }
        if (act.intent === 'send_reminder') {
          return `<span class="tag-forest mono">UPI QR + WA · ${esc(act.customers[0]?.name || 'Customer')}</span>`;
        }
        return `<span class="tag-lav mono">${esc(act.intent)}</span>`;
      }).join('');
    }

    if (!animate || REDUCED_MOTION) {
      showParsed();
      return;
    }
    btn.dataset.state = 'listening';
    btn.setAttribute('aria-pressed', 'true');
    const wave = $('.voice-pill__wave', btn);
    const timeEl = $('.voice-pill__time', btn);
    let ticks = 0;
    const ctx = wave ? wave.getContext('2d') : null;
    ui.heroTimer = setInterval(() => {
      ticks++;
      if (timeEl) timeEl.textContent = fmtTimer(ticks * 0.1);
      if (ctx && wave) {
        ctx.clearRect(0, 0, wave.width, wave.height);
        ctx.fillStyle = '#EAD4FF';
        for (let i = 0; i < 20; i++) {
          const h = 4 + Math.abs(Math.sin(ticks * 0.7 + i * 0.55)) * 20;
          ctx.fillRect(i * 6 + 2, (wave.height - h) / 2, 3, h);
        }
      }
      if (ticks >= 12) {
        stopHeroDemo();
        showParsed();
      }
    }, 85);
  }

  function renderFaq() {
    const wrap = $('#faqList');
    if (!wrap) return;
    wrap.innerHTML = FAQ_ITEMS.map((item, idx) => `
      <div class="faq-item${idx === 0 ? ' open' : ''}">
        <button class="faq-q" type="button" aria-expanded="${idx === 0 ? 'true' : 'false'}">
          <span>${esc(item.q[state.lang] || item.q.en)}</span>
          <span class="faq-chev" aria-hidden="true">▾</span>
        </button>
        <div class="faq-clip"><div class="faq-a"><p>${esc(item.a[state.lang] || item.a.en)}</p></div></div>
      </div>
    `).join('');
    $$('.faq-q', wrap).forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const open = !item.classList.contains('open');
        item.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* ═══════════ COUNTER LEDGER ═══════════ */
  function updateLockPill() {
    const dot = $('#lockStatusDot');
    const txt = $('#lockStatusText');
    if (!dot || !txt || !window.VoiceEngine) return;
    const enabled = VoiceEngine.isLockEnabled();
    const hasVp = VoiceEngine.hasVoiceprint();
    dot.classList.toggle('on', enabled && hasVp);
    if (enabled && hasVp) txt.textContent = t('lock_on');
    else if (enabled && !hasVp) txt.textContent = t('lock_need_vp');
    else txt.textContent = t('lock_off');
  }

  function renderParseMeter() {
    const wrap = $('#parseMeterWrap');
    if (!wrap) return;
    if (!ui.lastParse) {
      renderContextMeter(wrap, {
        pct: 100,
        title: t('last_parse'),
        subtitle: state.lang === 'hi' ? 'कमांड बोलें या टैप करें' : 'Speak or tap a chip to inspect',
        breakdown: [
          { label: 'Engine', value: window.VoiceEngine ? VoiceEngine.getConfig().mode : 'local', weight: 100, color: '#034F46' }
        ]
      });
      return;
    }
    const lp = ui.lastParse;
    const first = (lp.parsed && lp.parsed[0]) || {};
    const breakdown = [
      { label: 'Intent', value: first.intent || 'unknown', weight: 30, color: '#034F46' },
      { label: 'Party', value: first.customers?.length ? (first.customers.length > 1 ? `${first.customers.length} matches` : first.customers[0].name) : (first.newName || '—'), weight: 25, color: '#10b981' },
      { label: 'Amount / Qty', value: first.amount != null ? fmtInr(first.amount) : (first.qty != null ? `${first.qty} ${first.unit || ''}` : 'missing'), weight: 25, color: '#C9A0FF' },
      { label: 'Source', value: lp.source || 'local', weight: 20, color: '#d97706' }
    ];
    renderContextMeter(wrap, {
      pct: lp.confidence || 0,
      title: t('last_parse'),
      subtitle: lp.transcript ? `“${lp.transcript.slice(0, 32)}${lp.transcript.length > 32 ? '…' : ''}”` : 'Ready',
      breakdown
    });
  }

  function renderCounter() {
    const shopEl = $('#counterShopName');
    const bizEl = $('#counterBizBadge');
    if (shopEl) shopEl.textContent = state.set.shop;
    if (bizEl) bizEl.textContent = `Phase 1 · ${state.set.businessType || 'B2B'}`;
    updateLockPill();

    const totalUdhaar = state.c.reduce((s, c) => s + Math.max(0, Number(c.bal) || 0), 0);
    const todayStr = new Date().toDateString();
    const todayJama = state.l.reduce((s, e) => {
      if (e.type === 'jama' && new Date(e.t).toDateString() === todayStr) return s + (Number(e.amt) || 0);
      return s;
    }, 0);
    const lowCount = state.i.filter(it => Number(it.stock) <= Number(it.low)).length;

    animateCount($('#kUdhaar'), totalUdhaar, { format: 'inr' });
    animateCount($('#kJama'), todayJama, { format: 'inr' });
    animateCount($('#kLow'), lowCount);

    renderParseMeter();
    renderCustomerList();
    renderInventoryList();
    renderDemoChips();
    setSegmentActive('counterSeg', 'data-tab', ui.counterTab);
    const split = $('#counterSplit');
    if (split) split.dataset.viewTab = ui.counterTab;
  }

  function renderCustomerList() {
    const wrap = $('#custList');
    if (!wrap) return;
    const q = ($('#custSearch')?.value || '').trim().toLowerCase();
    const list = state.c
      .filter(c => {
        if (!q) return true;
        return `${c.name} ${c.tag || ''} ${c.phone || ''}`.toLowerCase().includes(q);
      })
      .sort((a, b) => (b.lt || 0) - (a.lt || 0));

    if (!list.length) {
      wrap.innerHTML = `<p class="mut" style="padding:1rem;text-align:center">${esc(t('no_data'))}</p>`;
      return;
    }

    wrap.innerHTML = list.map(c => {
      const bal = fmtBalance(c.bal);
      const isOpen = ui.openCustId === c.id;
      const isFlash = ui.flashIds.has(c.id);
      const hist = state.l
        .filter(e => e.type !== 'stock' && ((e.cid && e.cid === c.id) || e.c === c.name))
        .sort((a, b) => b.t - a.t)
        .slice(0, 8);

      const histHtml = hist.length ? hist.map(e => `
        <div class="hist-row">
          <div>
            <strong>${e.type === 'udhaar' ? '+' : '−'}${esc(fmtInr(e.amt))}</strong>
            <span class="mut"> · ${esc(e.note || e.type)}</span>
            <small>${esc(fmtDate(e.t))} · ${esc(fmtTime(e.t))}</small>
          </div>
          <span class="src-pill src-${esc(e.src || 'demo')}">${esc(e.src || 'demo')}</span>
        </div>
      `).join('') : `<small>${esc(t('no_data'))}</small>`;

      return `
        <div class="sr${isOpen ? ' open' : ''}${isFlash ? ' flash' : ''}" data-cid="${esc(c.id)}">
          <div class="sr__clip">
            <div class="sr__rail" aria-label="Row actions">
              <button type="button" class="sr__act sr__act--wa" data-act="wa" data-cid="${esc(c.id)}">WA</button>
              <button type="button" class="sr__act sr__act--qr" data-act="qr" data-cid="${esc(c.id)}">QR</button>
              <button type="button" class="sr__act sr__act--del" data-act="del" data-cid="${esc(c.id)}">Delete</button>
            </div>
            <div class="sr__surface" data-act="toggle" data-cid="${esc(c.id)}" tabindex="0" role="button" aria-expanded="${isOpen ? 'true' : 'false'}">
              <div class="cust-head">
                <div class="cust-info">
                  <div class="cust-name">${esc(c.name)}</div>
                  <div class="cust-sub">${esc(c.tag || '—')}${c.phone ? ` · ${esc(c.phone)}` : ''}</div>
                </div>
                <div class="cust-bal">
                  <b class="mono ${bal.cls}">${esc(bal.text)}</b>
                  <small>${esc(c.ln || '')}</small>
                </div>
              </div>
            </div>
          </div>
          <div class="cust-acc">
            <div class="cust-acc__inner">
              <div class="cust-acc__body">
                <div class="cust-btns">
                  <button type="button" class="pill pill-sm" data-act="udhaar" data-cid="${esc(c.id)}">${esc(t('add_udhaar_btn'))}</button>
                  <button type="button" class="pill pill-sm cta" data-act="jama" data-cid="${esc(c.id)}">${esc(t('add_jama_btn'))}</button>
                  <button type="button" class="pill pill-sm" data-act="qr" data-cid="${esc(c.id)}">${esc(t('qr_btn'))}</button>
                  <button type="button" class="pill pill-sm" data-act="wa" data-cid="${esc(c.id)}">${esc(t('wa_btn'))}</button>
                  <button type="button" class="pill pill-sm" data-act="pdf" data-cid="${esc(c.id)}">${esc(t('pdf_btn'))}</button>
                </div>
                <div class="hist-list">${histHtml}</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    bindSwipeRows(wrap);
  }

  function bindSwipeRows(root) {
    const RAIL_W = 204; // 3 buttons × 68px
    function closeAllSwiped(exceptRow) {
      $$('.sr.swiped', root).forEach(r => {
        if (r === exceptRow) return;
        r.classList.remove('swiped');
        const sf = $('.sr__surface', r);
        if (sf) sf.style.transform = '';
      });
    }
    $$('.sr', root).forEach(row => {
      const surface = $('.sr__surface', row);
      if (!surface) return;
      let startX = 0, startY = 0, curX = 0, dragging = false, decided = false, opened = false;

      function setX(x) {
        surface.style.transform = `translateX(${x}px)`;
      }
      function snapClose() {
        opened = false;
        row.classList.remove('swiped');
        surface.style.transform = '';
      }
      function snapOpen() {
        closeAllSwiped(row);
        opened = true;
        row.classList.add('swiped');
        setX(-RAIL_W);
      }

      surface.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        startX = e.clientX;
        startY = e.clientY;
        curX = opened ? -RAIL_W : 0;
        dragging = true;
        decided = false;
      });

      surface.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!decided) {
          if (Math.hypot(dx, dy) < 10) return;
          if (Math.abs(dy) > Math.abs(dx)) {
            dragging = false;
            row.classList.remove('dragging');
            return;
          }
          decided = true;
          closeAllSwiped(row);
          row.classList.add('dragging');
          surface.setPointerCapture?.(e.pointerId);
        }
        let next = curX + dx;
        if (next > 0) next = (next * 24) / (24 + Math.abs(next));
        if (next < -RAIL_W) {
          const over = -next - RAIL_W;
          next = -RAIL_W - (over * 60 * 0.55) / (60 + 0.55 * over);
        }
        setX(next);
        row.dataset.moved = '1';
      });

      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        row.classList.remove('dragging');
        if (!decided) return;
        const dx = e.clientX - startX;
        const finalX = curX + dx;
        if (finalX < -RAIL_W * 0.42) snapOpen();
        else snapClose();
        setTimeout(() => { delete row.dataset.moved; }, 80);
      }

      surface.addEventListener('pointerup', endDrag);
      surface.addEventListener('pointercancel', endDrag);

      surface.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); snapOpen(); }
        else if (e.key === 'ArrowRight' || e.key === 'Escape') { snapClose(); }
        else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          closeAllSwiped();
          ui.openCustId = ui.openCustId === row.dataset.cid ? null : row.dataset.cid;
          renderCustomerList();
        }
      });
    });

    root.onclick = e => {
      const actEl = e.target.closest('[data-act]');
      if (!actEl) return;
      const cid = actEl.dataset.cid;
      const act = actEl.dataset.act;
      const row = actEl.closest('.sr');
      if (act === 'toggle') {
        if (row && row.dataset.moved) return;
        closeAllSwiped();
        ui.openCustId = ui.openCustId === cid ? null : cid;
        renderCustomerList();
        return;
      }
      const cust = state.c.find(c => c.id === cid);
      if (!cust) return;
      if (act === 'wa' || act === 'qr') openUpiWhatsAppModal(cust, act === 'wa' ? 'wa' : 'qr');
      else if (act === 'udhaar') openAmountModal({ customer: cust, intent: 'add_udhaar' });
      else if (act === 'jama') openAmountModal({ customer: cust, intent: 'record_payment' });
      else if (act === 'pdf') {
        Reports.openPrintableStatement(state, { period: '3m', customerId: cust.id });
      } else if (act === 'del') {
        deleteCustomerWithUndo(cust, row);
      }
    };
  }

  function deleteCustomerWithUndo(cust, rowEl) {
    const snap = snapshot();
    if (rowEl) {
      rowEl.style.height = `${rowEl.offsetHeight}px`;
      requestAnimationFrame(() => { rowEl.dataset.phase = 'collapsing'; });
    }
    setTimeout(() => {
      state.c = state.c.filter(c => c.id !== cust.id);
      if (ui.openCustId === cust.id) ui.openCustId = null;
      saveState();
      renderCounter();
      showToast(`Deleted ${cust.name}`, { snap, allowEdit: false });
    }, 180);
  }

  function renderInventoryList() {
    const wrap = $('#itemList');
    if (!wrap) return;
    wrap.innerHTML = state.i.map(it => {
      const stock = Number(it.stock) || 0;
      const low = Number(it.low) || 5;
      const maxS = Math.max(Number(it.maxStock) || low * 4, stock, 1);
      const pct = Math.max(3, Math.min(100, Math.round((stock / maxS) * 100)));
      const isLow = stock <= low;
      const isFlash = ui.flashIds.has(it.id);
      return `
        <div class="item-row${isLow ? ' low' : ''}${isFlash ? ' flash' : ''}" data-iid="${esc(it.id)}">
          <div class="item-top">
            <div>
              <div class="item-name">${esc(it.name)}</div>
              <small>${it.price ? `${esc(fmtInr(it.price))} / ${esc(it.unit)}` : esc(it.unit)}</small>
            </div>
            <div class="item-badges">
              ${isLow ? `<span class="low-badge">Low ≤ ${low}</span>` : ''}
              <strong class="mono">${esc(Math.round(stock * 100) / 100)} ${esc(it.unit)}</strong>
            </div>
          </div>
          <div class="stock-bar" aria-label="Stock fill ${pct}%"><i style="width:${pct}%"></i></div>
          <div class="item-foot">
            <small class="mono">${pct}% of ${maxS} ${esc(it.unit)}</small>
            <div class="qty-btns">
              <button type="button" class="qbtn" data-qact="-1" data-iid="${esc(it.id)}" aria-label="Decrease stock">−1</button>
              <button type="button" class="qbtn" data-qact="1" data-iid="${esc(it.id)}" aria-label="Increase stock">+1</button>
              <button type="button" class="qbtn" data-qact="restock" data-iid="${esc(it.id)}">+ Restock</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    wrap.onclick = e => {
      const btn = e.target.closest('[data-qact]');
      if (!btn) return;
      const it = state.i.find(x => x.id === btn.dataset.iid);
      if (!it) return;
      const snap = snapshot();
      if (btn.dataset.qact === 'restock') {
        const delta = Math.max(5, Math.round((Number(it.maxStock) || 20) - Number(it.stock)));
        applyStockChange(it, delta, 'in', 'manual', 'Quick restock');
        showToast(`Restocked +${delta} ${it.unit} ${it.name}`, { snap });
      } else {
        const d = Number(btn.dataset.qact);
        applyStockChange(it, Math.abs(d), d > 0 ? 'in' : 'out', 'manual', d > 0 ? 'Manual +1' : 'Manual −1');
        showToast(`${d > 0 ? '+' : '−'}1 ${it.unit} ${it.name}`, { snap });
      }
      saveState();
      flashEntity(it.id);
      renderCounter();
    };
  }

  function renderDemoChips() {
    const wrap = $('#demoChips');
    if (!wrap || !window.BolKhataDemo) return;
    wrap.innerHTML = BolKhataDemo.DEMO_CHIPS.map(ch =>
      `<button type="button" class="pill pill-sm" data-cmd="${esc(ch.cmd)}">${esc(ch.label)}</button>`
    ).join('');
    wrap.onclick = e => {
      const btn = e.target.closest('[data-cmd]');
      if (!btn) return;
      const cmd = btn.dataset.cmd;
      $('#transcriptLine').textContent = `“${cmd}”`;
      runCommand(cmd, { source: 'demo' });
    };
  }

  function flashEntity(id) {
    ui.flashIds.add(id);
    setTimeout(() => { ui.flashIds.delete(id); }, 1400);
  }

  /* ═══════════ LEDGER MUTATIONS & SAFEGUARDS ═══════════ */
  function applyCustomerTx(cust, type, amount, note, src = 'voice') {
    const amt = Math.round(Number(amount) * 100) / 100;
    cust.bal = Math.round(((Number(cust.bal) || 0) + (type === 'udhaar' ? amt : -amt)) * 100) / 100;
    cust.ln = note || (type === 'udhaar' ? 'Udhaar' : 'Jama');
    cust.lt = Date.now();
    state.l.unshift({
      id: uid('l'),
      t: Date.now(),
      c: cust.name,
      cid: cust.id,
      type,
      item: null,
      itemName: null,
      q: null,
      unit: null,
      note: cust.ln,
      amt,
      src,
      verified: true
    });
    flashEntity(cust.id);
  }

  function applyStockChange(item, qty, dir, src = 'voice', note = '') {
    const q = Math.round(Number(qty) * 100) / 100;
    const prev = Number(item.stock) || 0;
    const isIn = dir === 'in' || dir === 1 || Number(dir) > 0;
    item.stock = isIn ? Math.round((prev + q) * 100) / 100 : Math.max(0, Math.round((prev - q) * 100) / 100);
    state.l.unshift({
      id: uid('l'),
      t: Date.now(),
      c: '',
      cid: null,
      type: 'stock',
      item: item.id,
      itemName: item.name,
      q,
      dir: isIn ? 1 : -1,
      unit: item.unit,
      note: note || `${isIn ? 'Stock in' : 'Sold'} ${q} ${item.unit}`,
      amt: item.price ? Math.round(q * item.price) : 0,
      src,
      verified: true
    });
    flashEntity(item.id);
  }

  function runCommand(text, meta = {}) {
    const clean = String(text || '').trim();
    if (!clean || !window.Parser) return;
    const source = meta.source || 'manual';
    const parsed = Array.isArray(meta.parsed) && meta.parsed.length
      ? meta.parsed
      : Parser.parse(clean, state.c, state.i);
    const confidence = typeof meta.confidence === 'number' ? meta.confidence : Parser.scoreConfidence(parsed);

    ui.lastParse = {
      transcript: clean,
      parsed,
      confidence,
      source,
      fallbackNote: meta.fallbackNote || '',
      speakerCheck: meta.speakerCheck || null
    };
    renderParseMeter();

    if (!parsed.length) {
      playChime('err');
      showToast('Could not understand that command. Try “Ramesh ke 200 udhaar likho”.', { allowEdit: false });
      return;
    }

    const snap = snapshot();
    const queue = parsed.slice();
    const summaries = [];

    function processNext() {
      if (!queue.length) {
        saveState();
        renderCounter();
        if (ui.route === 'reports') renderReports();
        if (summaries.length) {
          const msg = summaries.join(' • ');
          playChime('ok');
          speak(msg);
          showToast(msg, {
            snap,
            allowEdit: true,
            onEdit: () => openEditLastModal(clean, parsed)
          });
        }
        return;
      }

      const act = queue.shift();

      // 1. Send Reminder (UPI QR + WhatsApp)
      if (act.intent === 'send_reminder') {
        resolveCustomer(act, cust => {
          openUpiWhatsAppModal(cust, 'wa');
          summaries.push(`Opened reminder for ${cust.name}`);
          processNext();
        }, processNext);
        return;
      }

      // 2. Check History
      if (act.intent === 'check_history') {
        resolveCustomer(act, cust => {
          ui.openCustId = cust.id;
          flashEntity(cust.id);
          summaries.push(`Showing hisaab for ${cust.name} (${fmtBalance(cust.bal).text})`);
          processNext();
        }, processNext);
        return;
      }

      // 3. Stock add / deduct
      if (act.intent === 'add_stock' || act.intent === 'deduct_stock') {
        const q = act.qty != null ? act.qty : 1;
        const dir = act.intent === 'add_stock' ? 'in' : 'out';
        if (act.item) {
          const key = `stk:${act.item.id}:${dir}:${q}`;
          if (Parser.dup(key)) {
            openDupGuardModal(`${dir === 'in' ? '+' : '−'}${q} ${act.item.unit} ${act.item.name}`, () => {
              Parser.mark(key);
              applyStockChange(act.item, q, dir, source, act.rawClause);
              summaries.push(`${act.item.name} ${dir === 'in' ? '+' : '−'}${q} ${act.item.unit}`);
              processNext();
            }, processNext);
            return;
          }
          Parser.mark(key);
          applyStockChange(act.item, q, dir, source, act.rawClause);
          summaries.push(`${act.item.name} ${dir === 'in' ? '+' : '−'}${q} ${act.item.unit}`);
          processNext();
        } else {
          openNewItemDrawer(act.newItem || '', q, dir, created => {
            if (created) {
              summaries.push(`Added ${created.name} (${created.stock} ${created.unit})`);
            }
            processNext();
          });
        }
        return;
      }

      // 4. Udhaar / Payment
      if (act.intent === 'add_udhaar' || act.intent === 'record_payment') {
        const type = act.intent === 'add_udhaar' ? 'udhaar' : 'jama';
        resolveCustomer(act, cust => {
          function commitAmt(amount) {
            const key = `${type}:${cust.id}:${amount}`;
            if (Parser.dup(key)) {
              openDupGuardModal(`${cust.name} ${type} ${fmtInr(amount)}`, () => {
                Parser.mark(key);
                applyCustomerTx(cust, type, amount, act.rawClause, source);
                summaries.push(`${cust.name} ${type === 'udhaar' ? '+' : '−'}${fmtInr(amount)}`);
                processNext();
              }, processNext);
              return;
            }
            Parser.mark(key);
            applyCustomerTx(cust, type, amount, act.rawClause, source);
            summaries.push(`${cust.name} ${type === 'udhaar' ? '+' : '−'}${fmtInr(amount)}`);
            processNext();
          }

          if (!act.amount || act.amount <= 0) {
            openAmountModal({ customer: cust, intent: act.intent, onDone: amt => commitAmt(amt), onSkip: processNext });
          } else {
            commitAmt(act.amount);
          }
        }, processNext);
        return;
      }

      processNext();
    }

    processNext();
  }

  function resolveCustomer(act, onPick, onCancel) {
    if (act.customers && act.customers.length === 1) {
      onPick(act.customers[0]);
      return;
    }
    if (act.customers && act.customers.length > 1) {
      const first = act.customers[0].name.split(' ')[0];
      const sheet = openModal(`
        <div class="modal-head">
          <h3>Kaunse ${esc(first)}?</h3>
          <button type="button" class="pill pill-sm icon-btn" data-close>✕</button>
        </div>
        <p class="mut">Multiple customers match this name. Pick the right account:</p>
        <div class="picker-grid">
          ${act.customers.map(c => {
            const b = fmtBalance(c.bal);
            return `
              <button type="button" class="pk-card" data-pick="${esc(c.id)}">
                <strong>${esc(c.name)}</strong>
                <small>${esc(c.tag || 'No landmark')}</small>
                <small class="mono">${esc(c.phone || 'No phone')}</small>
                <b class="mono ${b.cls}">${esc(b.text)}</b>
              </button>
            `;
          }).join('')}
        </div>
      `, { onClose: onCancel });
      sheet.onclick = e => {
        if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onCancel) onCancel(); return; }
        const btn = e.target.closest('[data-pick]');
        if (!btn) return;
        const c = state.c.find(x => x.id === btn.dataset.pick);
        $('#modal')._onClose = null;
        closeModal();
        if (c) onPick(c);
      };
      return;
    }
    // New customer drawer
    openNewCustomerDrawer(act.newName || '', created => {
      if (created) onPick(created);
      else if (onCancel) onCancel();
    });
  }

  function openAmountModal({ customer, intent, onDone, onSkip }) {
    const isUdhaar = intent === 'add_udhaar';
    let val = '';
    const sheet = openModal(`
      <div class="modal-head">
        <h3>${esc(isUdhaar ? t('add_udhaar_btn') : t('add_jama_btn'))} · ${esc(customer.name)}</h3>
        <button type="button" class="pill pill-sm icon-btn" data-close>✕</button>
      </div>
      <div class="disp mono" id="kpDisp">₹0</div>
      <div class="keypad-grid">
        ${['1','2','3','4','5','6','7','8','9','00','0','⌫'].map(k => `<button type="button" class="pill" data-k="${k}">${k}</button>`).join('')}
      </div>
      <input class="in" id="kpNote" type="text" placeholder="Optional note (e.g. Atta 5kg, UPI ref)">
      <div class="modal-actions">
        <button type="button" class="pill cta" id="kpSave">${isUdhaar ? 'Save Udhaar' : 'Save Jama'}</button>
        <button type="button" class="pill" data-close>Cancel</button>
      </div>
    `, { onClose: onSkip });

    function upd() { $('#kpDisp', sheet).textContent = `₹${val || '0'}`; }
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onSkip) onSkip(); return; }
      const kb = e.target.closest('[data-k]');
      if (kb) {
        const k = kb.dataset.k;
        if (k === '⌫') val = val.slice(0, -1);
        else if (val.length < 7) val += k;
        upd();
        return;
      }
      if (e.target.closest('#kpSave')) {
        const num = Number(val);
        if (!num || num <= 0) {
          $('#kpDisp', sheet).style.background = 'var(--accent-coral)';
          return;
        }
        const note = $('#kpNote', sheet).value.trim();
        $('#modal')._onClose = null;
        closeModal();
        if (onDone) {
          onDone(num);
        } else {
          const snap = snapshot();
          applyCustomerTx(customer, isUdhaar ? 'udhaar' : 'jama', num, note || (isUdhaar ? 'Manual udhaar' : 'Manual jama'), 'manual');
          saveState();
          renderCounter();
          if (ui.route === 'reports') renderReports();
          showToast(`${customer.name} ${isUdhaar ? '+' : '−'}${fmtInr(num)}`, { snap });
        }
      }
    };
  }

  function openDupGuardModal(desc, onForce, onCancel) {
    const sheet = openModal(`
      <div class="modal-head">
        <h3>Possible Duplicate Entry</h3>
        <button type="button" class="pill pill-sm icon-btn" data-close>✕</button>
      </div>
      <p>A similar entry was logged within the last 30 seconds:</p>
      <div class="note-box mono">${esc(desc)}</div>
      <div class="modal-actions">
        <button type="button" class="pill" data-close>Skip Duplicate</button>
        <button type="button" class="pill danger" id="dupForce">Force Save Anyway</button>
      </div>
    `, { amber: true, onClose: onCancel });
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onCancel) onCancel(); }
      else if (e.target.closest('#dupForce')) { $('#modal')._onClose = null; closeModal(); onForce(); }
    };
  }

  function openNewCustomerDrawer(prefillName = '', onDone = null) {
    const sheet = openModal(`
      <div class="modal-head">
        <h3>New Customer</h3>
        <button type="button" class="pill pill-sm icon-btn" data-close>✕</button>
      </div>
      <form id="newCustForm">
        <label>Customer Name *<input class="in" name="name" required value="${esc(prefillName)}" placeholder="Anil Gupta"></label>
        <label>Phone (10 digits, for WhatsApp)<input class="in" name="phone" type="tel" maxlength="14" placeholder="9876543210"></label>
        <label>Landmark / Address<input class="in" name="tag" placeholder="Near Station Road"></label>
        <label>Opening Balance (₹, negative = Advance)<input class="in" name="bal" type="number" step="1" value="0"></label>
        <div class="modal-actions">
          <button type="submit" class="pill cta">Create Customer</button>
          <button type="button" class="pill" data-close>Cancel</button>
        </div>
      </form>
    `, { drawer: true, onClose: () => { if (onDone) onDone(null); } });
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onDone) onDone(null); }
    };
    $('#newCustForm', sheet).onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      const phone = String(fd.get('phone') || '').replace(/\D/g, '').slice(-10);
      const bal = Number(fd.get('bal')) || 0;
      const cust = {
        id: uid('c'),
        name,
        phone,
        tag: String(fd.get('tag') || '').trim() || 'Regular Customer',
        bal,
        ln: bal ? 'Opening balance' : 'New account',
        lt: Date.now(),
        createdAt: Date.now()
      };
      state.c.unshift(cust);
      saveState();
      flashEntity(cust.id);
      renderCounter();
      $('#modal')._onClose = null;
      closeModal();
      if (onDone) onDone(cust);
      else showToast(`Added ${cust.name}`, { allowEdit: false });
    };
  }

  function openNewItemDrawer(prefillName = '', initialQty = 10, dir = 'in', onDone = null) {
    const sheet = openModal(`
      <div class="modal-head">
        <h3>Add Inventory Item</h3>
        <button type="button" class="pill pill-sm icon-btn" data-close>✕</button>
      </div>
      <form id="newItemForm">
        <label>Item Name *<input class="in" name="name" required value="${esc(prefillName)}" placeholder="Tata Salt 1kg"></label>
        <div class="form-grid2">
          <label>Unit<input class="in" name="unit" value="packet" placeholder="kg / litre / packet"></label>
          <label>Price (₹)<input class="in" name="price" type="number" min="0" value="0"></label>
          <label>Current Stock<input class="in" name="stock" type="number" min="0" step="0.5" value="${dir === 'in' ? initialQty : 10}"></label>
          <label>Low-Stock Alert ≤<input class="in" name="low" type="number" min="1" value="5"></label>
          <label class="span-2">Max Shelf Capacity<input class="in" name="maxStock" type="number" min="1" value="40"></label>
        </div>
        <div class="modal-actions">
          <button type="submit" class="pill cta">Add Item</button>
          <button type="button" class="pill" data-close>Cancel</button>
        </div>
      </form>
    `, { drawer: true, onClose: () => { if (onDone) onDone(null); } });
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onDone) onDone(null); }
    };
    $('#newItemForm', sheet).onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      const item = {
        id: uid('i'),
        name,
        unit: String(fd.get('unit') || 'pcs').trim(),
        stock: Math.max(0, Number(fd.get('stock')) || 0),
        low: Math.max(1, Number(fd.get('low')) || 5),
        maxStock: Math.max(10, Number(fd.get('maxStock')) || 40),
        price: Math.max(0, Number(fd.get('price')) || 0),
        al: [name.toLowerCase()]
      };
      state.i.push(item);
      saveState();
      flashEntity(item.id);
      renderCounter();
      $('#modal')._onClose = null;
      closeModal();
      if (onDone) onDone(item);
      else showToast(`Added ${item.name}`, { allowEdit: false });
    };
  }

  function openEditLastModal(prevText) {
    const sheet = openModal(`
      <div class="modal-head">
        <h3>Edit Command Manually</h3>
        <button type="button" class="pill pill-sm icon-btn" data-close>✕</button>
      </div>
      <textarea class="in" id="editCmdArea" rows="3">${esc(prevText)}</textarea>
      <div class="modal-actions">
        <button type="button" class="pill cta" id="editCmdRun">Re-run Command</button>
        <button type="button" class="pill" data-close>Cancel</button>
      </div>
    `);
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) closeModal();
      else if (e.target.closest('#editCmdRun')) {
        const val = $('#editCmdArea', sheet).value.trim();
        closeModal();
        if (val) runCommand(val, { source: 'manual' });
      }
    };
  }

  function openUpiWhatsAppModal(cust, focus = 'qr') {
    if (!window.Reports) return;
    const due = Math.max(0, Number(cust.bal) || 0);
    const upiUrl = Reports.buildUpiUrl({
      pa: state.set.upi || 'shop@upi',
      pn: state.set.shop,
      am: due > 0 ? due : undefined,
      tn: `BolKhata ${cust.name}`
    });
    let qrSvg = '';
    try {
      qrSvg = Reports.renderUpiQrSvg({
        pa: state.set.upi || 'shop@upi',
        pn: state.set.shop,
        am: due > 0 ? due : undefined,
        tn: `BolKhata ${cust.name}`
      }, 188);
    } catch (err) {
      qrSvg = `<div class="note-box mono" style="text-align:center;max-width:220px">QR unavailable for this UPI payload.<br>Use “Open UPI App” below.</div>`;
    }
    const entries = state.l.filter(e => e.type !== 'stock' && ((e.cid && e.cid === cust.id) || e.c === cust.name)).slice(0, 5);
    const waLang = state.lang === 'hi' ? 'hi' : 'hinglish';
    const wa = Reports.buildWhatsAppReminder({ shop: state.set.shop, upi: state.set.upi, customer: cust, entries, lang: waLang });
    const bal = fmtBalance(cust.bal);

    const sheet = openModal(`
      <div class="modal-head">
        <h3>${esc(cust.name)} · ${esc(focus === 'wa' ? 'WhatsApp & UPI' : 'UPI QR Payment')}</h3>
        <button type="button" class="pill pill-sm icon-btn" data-close>✕</button>
      </div>
      <div class="qr-modal-box">
        ${qrSvg}
        <strong class="mono">${esc(bal.text)}</strong>
        <small class="mono">${esc(state.set.upi || 'Set UPI ID in Settings')}</small>
      </div>
      <div class="wa-preview mono">${esc(wa.message)}</div>
      <div class="modal-actions">
        <a class="pill cta" href="${esc(wa.url)}" target="_blank" rel="noopener">Open WhatsApp Reminder ↗</a>
        <a class="pill" href="${esc(upiUrl)}">Open UPI App</a>
        <button type="button" class="pill" id="copyWaBtn">Copy Text</button>
        <button type="button" class="pill" id="stmtPdfFromModal">PDF Statement</button>
      </div>
    `);
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) closeModal();
      else if (e.target.closest('#copyWaBtn')) {
        navigator.clipboard?.writeText(wa.message).catch(() => {});
        e.target.closest('#copyWaBtn').textContent = 'Copied ✓';
      } else if (e.target.closest('#stmtPdfFromModal')) {
        Reports.openPrintableStatement(state, { period: '3m', customerId: cust.id });
      }
    };
  }

  function openPinOverrideModal(check, onSuccess) {
    const sheet = openModal(`
      <div class="modal-head">
        <h3>Owner Voice Verification Failed</h3>
        <button type="button" class="pill pill-sm icon-btn" data-close>✕</button>
      </div>
      <div class="honest-alert">
        Similarity: <strong>${esc(check.pct)}%</strong> (needs ${esc(check.thresholdPct)}%).
        Noisy shop? Enter your Confirmation PIN to continue.
      </div>
      <form id="pinOverrideForm" style="margin-top:.75rem">
        <input class="in mono" id="pinOvIn" type="password" inputmode="numeric" maxlength="6" placeholder="Enter 4–6 digit PIN" autocomplete="off">
        <small id="pinOvErr" style="color:#b91c1c;margin-top:.25rem"></small>
        <div class="modal-actions">
          <button type="submit" class="pill cta">Verify PIN &amp; Run</button>
          <button type="button" class="pill" data-close>Cancel</button>
        </div>
      </form>
    `, { amber: true });
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); };
    $('#pinOverrideForm', sheet).onsubmit = e => {
      e.preventDefault();
      const pin = $('#pinOvIn', sheet).value.trim();
      if (VoiceEngine.verifyPin(pin)) {
        closeModal();
        onSuccess();
      } else {
        $('#pinOvErr', sheet).textContent = 'Incorrect PIN. Try again or cancel.';
      }
    };
  }

  /* ═══════════ FLOATING TOAST WITH 8s BURNING FUSE ═══════════ */
  function showToast(msg, { snap = null, allowEdit = false, onEdit = null } = {}) {
    const toast = $('#toast');
    if (!toast) return;
    if (ui.toastTimer) clearTimeout(ui.toastTimer);
    if (ui.toastFuseAnim) { ui.toastFuseAnim.cancel(); ui.toastFuseAnim = null; }

    ui.undoSnapshot = snap;
    toast.innerHTML = `
      <div class="toast-head">
        <span class="toast-msg">${esc(msg)}</span>
        <button type="button" class="pill pill-sm icon-btn" data-tact="close" aria-label="Dismiss">✕</button>
      </div>
      <div class="toast-btns">
        ${snap ? `<button type="button" class="pill pill-sm danger" data-tact="undo">↶ ${esc(t('undo'))}</button>` : ''}
        ${allowEdit ? `<button type="button" class="pill pill-sm" data-tact="edit">${esc(t('edit'))}</button>` : ''}
        <button type="button" class="pill pill-sm" data-tact="respeak">${esc(t('respeak'))}</button>
      </div>
      <span class="toast-fuse" id="toastFuse"></span>
    `;
    toast.classList.add('show');

    const fuse = $('#toastFuse', toast);
    const DURATION = 8000;
    ui.toastRemainingMs = DURATION;
    ui.toastStartTs = performance.now();
    ui.toastPaused = false;

    if (fuse && typeof fuse.animate === 'function' && !REDUCED_MOTION) {
      ui.toastFuseAnim = fuse.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
        duration: DURATION,
        easing: 'linear',
        fill: 'forwards'
      });
    }

    ui.toastTimer = setTimeout(hideToast, DURATION);

    toast.onpointerenter = () => {
      if (ui.toastPaused) return;
      ui.toastPaused = true;
      clearTimeout(ui.toastTimer);
      ui.toastRemainingMs = Math.max(800, ui.toastRemainingMs - (performance.now() - ui.toastStartTs));
      ui.toastFuseAnim?.pause?.();
    };
    toast.onpointerleave = () => {
      if (!ui.toastPaused) return;
      ui.toastPaused = false;
      ui.toastStartTs = performance.now();
      ui.toastFuseAnim?.play?.();
      ui.toastTimer = setTimeout(hideToast, ui.toastRemainingMs);
    };

    toast.onclick = e => {
      const btn = e.target.closest('[data-tact]');
      if (!btn) return;
      const act = btn.dataset.tact;
      if (act === 'close') hideToast();
      else if (act === 'undo' && ui.undoSnapshot) {
        restoreSnapshot(ui.undoSnapshot);
        hideToast();
        showToast('Undone! Previous ledger state restored.', { allowEdit: false });
      } else if (act === 'edit') {
        hideToast();
        if (onEdit) onEdit();
      } else if (act === 'respeak') {
        hideToast();
        if (window.VoiceEngine) VoiceEngine.start();
      }
    };
  }

  function hideToast() {
    const toast = $('#toast');
    if (toast) toast.classList.remove('show');
    if (ui.toastTimer) { clearTimeout(ui.toastTimer); ui.toastTimer = null; }
    if (ui.toastFuseAnim) { ui.toastFuseAnim.cancel(); ui.toastFuseAnim = null; }
  }

  /* ═══════════ VOICE PILL + VOICE ENGINE ═══════════ */
  const vpState = {
    env: 0,
    hist: new Array(60).fill(0.06),
    lastSample: 0,
    lastFrame: 0,
    raf: 0,
    startedAt: 0,
    holding: false,
    holdStart: 0,
    startX: 0,
    canceling: false,
    active: false
  };

  function setupVoiceEngine() {
    if (!window.VoiceEngine) return;
    VoiceEngine.configure({
      customers: state.c,
      items: state.i,
      onState(next) {
        const pill = $('#voicePill');
        const listening = next === 'listening' || next === 'calibrating' || next === 'processing';
        if (pill) {
          pill.dataset.state = listening ? 'listening' : 'idle';
          pill.setAttribute('aria-pressed', listening ? 'true' : 'false');
        }
        if (next === 'listening' || next === 'calibrating') {
          startVoiceWaveLoop();
        } else {
          stopVoiceWaveLoop();
        }
      },
      onLevel(level) {
        const target = Math.max(0.05, Math.min(1, Number(level) || 0));
        const tau = target > vpState.env ? 0.04 : 0.24;
        vpState.env += (target - vpState.env) * (1 - Math.exp(-0.04 / tau));
      },
      onTranscript(text) {
        const el = $('#transcriptLine');
        if (el) el.textContent = text ? `“${text}”` : '';
      },
      onResult(res) {
        if (!res) return;
        const txt = res.transcript || '';
        const el = $('#transcriptLine');
        if (el && txt) el.textContent = `“${txt}”`;
        if (res.speakerCheck && !res.speakerCheck.verified) {
          if (VoiceEngine.hasPin()) {
            openPinOverrideModal(res.speakerCheck, () => {
              runCommand(txt, { parsed: res.parsed, confidence: res.confidence, source: res.source || 'voice', fallbackNote: res.fallbackNote, speakerCheck: res.speakerCheck });
            });
          } else {
            showToast(`Voice Lock blocked (${res.speakerCheck.pct}% < ${res.speakerCheck.thresholdPct}%). Set a PIN in Settings for noisy shops.`);
          }
          return;
        }
        if (txt || (res.parsed && res.parsed.length)) {
          runCommand(txt, { parsed: res.parsed, confidence: res.confidence, source: res.source || 'voice', fallbackNote: res.fallbackNote, speakerCheck: res.speakerCheck });
        }
      },
      onError(err) {
        const el = $('#transcriptLine');
        const msg = err?.message || 'Mic error — use typed bar or demo chips.';
        if (el) el.textContent = msg;
        showToast(msg);
      }
    });

    const cfg = VoiceEngine.getConfig();
    setSegmentActive('micLangSeg', 'data-mlang', cfg.lang || 'hi-IN');
    const tb = $('#triggerBadge');
    if (tb) tb.textContent = cfg.triggerMode === 'ptt' ? 'Hold' : 'Tap';
  }

  function startVoiceWaveLoop() {
    if (vpState.active) return;
    vpState.active = true;
    vpState.startedAt = performance.now();
    vpState.lastFrame = vpState.startedAt;
    vpState.lastSample = vpState.startedAt;
    const canvas = $('#vpWave');
    const timeEl = $('#vpTime');

    function frame(now) {
      if (!vpState.active) return;
      const dt = (now - vpState.lastFrame) / 1000;
      vpState.lastFrame = now;
      if (timeEl) timeEl.textContent = fmtTimer((now - vpState.startedAt) / 1000);

      if (now - vpState.lastSample >= 66) {
        vpState.lastSample = now;
        vpState.hist.push(vpState.env);
        if (vpState.hist.length > 60) vpState.hist.shift();
      }
      vpState.env = Math.max(0.05, vpState.env * Math.exp(-dt / 0.3));

      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(60, Math.round(canvas.clientWidth || 120));
        const h = Math.max(24, Math.round(canvas.clientHeight || 28));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
        }
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const step = 4 * dpr;
        const barW = 2.2 * dpr;
        const maxBars = Math.floor(canvas.width / step);
        const slice = vpState.hist.slice(-maxBars);
        for (let i = 0; i < slice.length; i++) {
          const tEdge = Math.min(1, i / 10);
          const alpha = tEdge * tEdge * (3 - 2 * tEdge);
          const bh = Math.max(3 * dpr, slice[i] * canvas.height * 0.9);
          ctx.fillStyle = `rgba(234,212,255,${alpha.toFixed(2)})`;
          ctx.fillRect(i * step, (canvas.height - bh) / 2, barW, bh);
        }
      }
      vpState.raf = requestAnimationFrame(frame);
    }
    vpState.raf = requestAnimationFrame(frame);
  }

  function stopVoiceWaveLoop() {
    vpState.active = false;
    if (vpState.raf) { cancelAnimationFrame(vpState.raf); vpState.raf = 0; }
  }

  function bindVoicePill() {
    const pill = $('#voicePill');
    if (!pill || !window.VoiceEngine) return;

    pill.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      vpState.holding = true;
      vpState.holdStart = performance.now();
      vpState.startX = e.clientX;
      vpState.canceling = false;
      pill.style.setProperty('--vp-cancel', '0');
      pill.setPointerCapture?.(e.pointerId);
      const cfg = VoiceEngine.getConfig();
      if (cfg.triggerMode === 'ptt' && VoiceEngine.getState() === 'idle') {
        VoiceEngine.start();
      }
    });

    pill.addEventListener('pointermove', e => {
      if (!vpState.holding) return;
      const dx = vpState.startX - e.clientX;
      const ratio = Math.max(0, Math.min(1, dx / 64));
      pill.style.setProperty('--vp-cancel', ratio.toFixed(2));
      vpState.canceling = dx >= 64;
    });

    function release(e) {
      if (!vpState.holding) return;
      vpState.holding = false;
      pill.style.setProperty('--vp-cancel', '0');
      if (e && e.pointerId != null) {
        try { pill.releasePointerCapture?.(e.pointerId); } catch {}
      }
      const cfg = VoiceEngine.getConfig();
      if (vpState.canceling) {
        VoiceEngine.cancel();
        vpState.canceling = false;
        return;
      }
      if (cfg.triggerMode === 'ptt') {
        if (VoiceEngine.getState() !== 'idle') VoiceEngine.stop();
      } else {
        VoiceEngine.toggle();
      }
    }
    pill.addEventListener('pointerup', release);
    pill.addEventListener('pointercancel', e => {
      vpState.holding = false;
      vpState.canceling = false;
      pill.style.setProperty('--vp-cancel', '0');
      if (e && e.pointerId != null) {
        try { pill.releasePointerCapture?.(e.pointerId); } catch {}
      }
    });

    // Spacebar PTT on Counter & Escape cancel
    document.addEventListener('keydown', e => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (e.key === 'Escape') {
        if ($('#modal').classList.contains('open')) closeModal();
        else if ($('#side').classList.contains('open')) closeDrawer();
        else if (VoiceEngine.getState() !== 'idle') VoiceEngine.cancel();
        else hideToast();
        return;
      }
      if (ui.route === 'counter' && e.code === 'Space' && !['input', 'textarea', 'select', 'button', 'a'].includes(tag)) {
        e.preventDefault();
        if (!e.repeat) VoiceEngine.start();
      }
    });
    document.addEventListener('keyup', e => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (ui.route === 'counter' && e.code === 'Space' && !['input', 'textarea', 'select', 'button', 'a'].includes(tag)) {
        if (VoiceEngine.getState() === 'listening') VoiceEngine.stop();
      }
    });
  }

  /* ═══════════ REPORTS & STATEMENTS ═══════════ */
  function renderReports() {
    if (!window.Reports) return;
    setSegmentActive('periodSeg', 'data-period', ui.reportPeriod);
    $('#customDates').hidden = ui.reportPeriod !== 'custom';

    const sum = Reports.summarizePeriod(state.l, ui.reportPeriod, ui.customRange);
    $('#repRangeLabel').textContent = `${sum.label} · ${sum.txCount} transactions`;

    animateCount($('#rUdhaar'), sum.udhaar, { format: 'inr' });
    animateCount($('#rJama'), sum.jama, { format: 'inr' });
    animateCount($('#rNet'), sum.netPending, { format: 'inr' });
    animateCount($('#rVoice'), sum.voiceCount);

    renderContextMeter($('#recoveryMeterWrap'), {
      pct: sum.recoveryRate || 0,
      title: t('recovery_rate'),
      subtitle: `${fmtInr(sum.jama)} / ${fmtInr(sum.udhaar)}`,
      breakdown: [
        { label: 'Jama', value: fmtInr(sum.jama), weight: Math.max(1, sum.jama), color: '#10b981' },
        { label: 'Pending', value: fmtInr(Math.max(0, sum.udhaar - sum.jama)), weight: Math.max(0, sum.udhaar - sum.jama), color: '#d97706' }
      ]
    });

    populateReportSelectors();
    drawReportsChart(sum);
    renderReportBars(sum);
    renderTearTicket();
    renderLedgerTable();
  }

  function populateReportSelectors() {
    const stmtSel = $('#stmtCustomerSel');
    const tickSel = $('#ticketCustSel');
    const legSel = $('#ledgerCustSel');
    const prevStmt = stmtSel?.value || '';
    const prevLeg = legSel?.value || '';
    const custOpts = state.c.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(fmtBalance(c.bal).text)})</option>`).join('');

    if (stmtSel) {
      stmtSel.innerHTML = `<option value="">${esc(t('full_shop_stmt'))}</option>${custOpts}`;
      stmtSel.value = prevStmt;
    }
    if (legSel) {
      legSel.innerHTML = `<option value="">${esc(t('all_custs'))}</option>${custOpts}`;
      legSel.value = prevLeg;
    }
    if (tickSel) {
      tickSel.innerHTML = state.c.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
      if (!ui.ticketCustId || !state.c.some(c => c.id === ui.ticketCustId)) {
        const dueOne = state.c.find(c => c.bal > 0) || state.c[0];
        ui.ticketCustId = dueOne ? dueOne.id : null;
      }
      if (ui.ticketCustId) tickSel.value = ui.ticketCustId;
    }
  }

  function drawReportsChart(sumArg) {
    const canvas = $('#repChart');
    if (!canvas || !window.Reports) return;
    const sum = sumArg || Reports.summarizePeriod(state.l, ui.reportPeriod, ui.customRange);
    const months = sum.byMonth || [];
    const wrap = canvas.parentElement;
    const cssW = Math.max(280, Math.round(wrap.clientWidth || 640));
    const cssH = 280;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue('--ink-primary').trim() || '#1A1A1A';
    const muted = cs.getPropertyValue('--ink-muted').trim() || '#5C5C57';
    const colUdhaar = cs.getPropertyValue('--accent-forest').trim() || '#034F46';
    const colJama = cs.getPropertyValue('--accent-lavender').trim() || '#EAD4FF';

    if (!months.length) {
      ctx.fillStyle = muted;
      ctx.font = '600 14px Figtree, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t('no_data'), cssW / 2, cssH / 2);
      ui.chartBars = [];
      return;
    }

    const padL = 56, padR = 18, padT = 18, padB = 42;
    const plotW = cssW - padL - padR;
    const plotH = cssH - padT - padB;
    const maxVal = Math.max(100, ...months.flatMap(m => [m.udhaar, m.jama])) * 1.15;

    // Gridlines + Y ticks
    const ticks = 4;
    ctx.font = '500 11px JetBrains Mono, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= ticks; i++) {
      const val = (maxVal * i) / ticks;
      const y = padT + plotH - (plotH * i) / ticks;
      ctx.strokeStyle = i === 0 ? ink : 'rgba(128,128,120,0.28)';
      ctx.lineWidth = i === 0 ? 1.5 : 1;
      ctx.setLineDash(i === 0 ? [] : [4, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(cssW - padR, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = muted;
      const lbl = val >= 1000 ? `₹${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : `₹${Math.round(val)}`;
      ctx.fillText(lbl, padL - 8, y);
    }

    const groupW = plotW / months.length;
    const barW = Math.max(6, Math.min(26, groupW * 0.34));
    const gap = Math.max(2, Math.min(6, groupW * 0.06));
    ui.chartBars = [];

    months.forEach((m, idx) => {
      const cx = padL + groupW * idx + groupW / 2;
      const uh = (m.udhaar / maxVal) * plotH;
      const jh = (m.jama / maxVal) * plotH;
      const ux = cx - barW - gap / 2;
      const jx = cx + gap / 2;
      const uy = padT + plotH - uh;
      const jy = padT + plotH - jh;

      // Udhaar bar
      ctx.fillStyle = colUdhaar;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      ctx.fillRect(ux, uy, barW, Math.max(0, uh));
      if (uh > 1) ctx.strokeRect(ux, uy, barW, Math.max(0, uh));

      // Jama bar
      ctx.fillStyle = colJama;
      ctx.fillRect(jx, jy, barW, Math.max(0, jh));
      if (jh > 1) ctx.strokeRect(jx, jy, barW, Math.max(0, jh));

      ui.chartBars.push({
        x: padL + groupW * idx,
        w: groupW,
        label: m.label,
        udhaar: m.udhaar,
        jama: m.jama,
        count: m.count
      });

      // X axis label (skip crowded labels on narrow screens)
      if (months.length <= 7 || idx % Math.ceil(months.length / 7) === 0 || idx === months.length - 1) {
        ctx.fillStyle = muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(m.label, cx, padT + plotH + 10);
      }
    });
  }

  function renderReportBars(sum) {
    const custWrap = $('#topCustBars');
    const itemWrap = $('#topItemBars');
    if (custWrap) {
      const rows = (sum.topCustomers || []).slice().sort((a, b) => (b.udhaar || 0) - (a.udhaar || 0)).slice(0, 6);
      const maxU = Math.max(1, ...rows.map(r => r.udhaar));
      custWrap.innerHTML = rows.length ? rows.map(r => {
        const pct = Math.max(4, Math.round((r.udhaar / maxU) * 100));
        return `
          <div class="hbar-row">
            <div class="hbar-top">
              <strong>${esc(r.name)}</strong>
              <span class="mono">${esc(fmtInr(r.udhaar))} <small style="display:inline">(${r.count} tx)</small></span>
            </div>
            <div class="hbar-track"><i class="hbar-fill hbar-fill--udhaar" style="width:${pct}%"></i></div>
          </div>
        `;
      }).join('') : `<p class="mut">${esc(t('no_data'))}</p>`;
    }
    if (itemWrap) {
      const rows = (sum.inventoryVelocity || []).slice(0, 6);
      const maxQ = Math.max(1, ...rows.map(r => r.outQty + r.inQty));
      itemWrap.innerHTML = rows.length ? rows.map(r => {
        const total = Math.round((r.outQty + r.inQty) * 100) / 100;
        const pct = Math.max(4, Math.round((total / maxQ) * 100));
        const liveItem = state.i.find(x => x.id === r.item);
        const lowNote = liveItem && liveItem.stock <= liveItem.low ? ` · Low ≤ ${liveItem.low}` : '';
        return `
          <div class="hbar-row">
            <div class="hbar-top">
              <strong>${esc(r.itemName)}</strong>
              <span class="mono">${total} ${esc(r.unit || '')}<small style="display:inline">${esc(lowNote)}</small></span>
            </div>
            <div class="hbar-track"><i class="hbar-fill hbar-fill--stock" style="width:${pct}%"></i></div>
          </div>
        `;
      }).join('') : `<p class="mut">${esc(t('no_data'))}</p>`;
    }
  }

  function renderTearTicket() {
    const stage = $('#ticketStage');
    if (!stage || !window.Reports) return;
    const cust = state.c.find(c => c.id === ui.ticketCustId) || state.c[0];
    if (!cust) { stage.innerHTML = `<p class="mut">${esc(t('no_data'))}</p>`; return; }
    const due = Math.max(0, Number(cust.bal) || 0);
    let qrSvg = '';
    try {
      qrSvg = Reports.renderUpiQrSvg({
        pa: state.set.upi || 'shop@upi',
        pn: state.set.shop,
        am: due > 0 ? due : undefined,
        tn: `Parchi ${cust.name}`
      }, 136);
    } catch (err) {
      qrSvg = `<div class="note-box mono" style="text-align:center;font-size:.72rem;padding:.45rem">UPI QR unavailable<br>${esc(state.set.upi || '')}</div>`;
    }
    const bal = fmtBalance(cust.bal);
    const holes = new Array(13).fill('<span class="tt-hole"></span>').join('');
    const receiptNo = `BK-${String(cust.id).toUpperCase()}-${new Date().getDate()}${new Date().getMonth() + 1}`;

    stage.innerHTML = `
      <div class="tt-wrap${ui.ticketTorn ? ' torn' : ''}" id="tearTicket">
        <div class="tt-body">
          <div class="tt-head">
            <strong>${esc(state.set.shop)}</strong>
            <small>${esc(state.set.loc || '')}</small>
          </div>
          <div class="tt-kv"><span>Customer</span><strong>${esc(cust.name)}</strong></div>
          <div class="tt-kv"><span>Phone</span><span class="mono">${esc(cust.phone || '—')}</span></div>
          <div class="tt-kv"><span>Receipt</span><span class="mono">${esc(receiptNo)}</span></div>
          <div class="tt-bal"><span>${due > 0 ? 'Balance Due' : 'Status'}</span><span class="mono">${esc(bal.text)}</span></div>
          <div class="tt-qr">${qrSvg}</div>
          <small style="text-align:center;color:#5C5C57" class="mono">${esc(state.set.upi || 'Set UPI in Settings')}</small>
          ${ui.ticketTorn ? `<div class="tt-settled-banner">${statusMarkSvg('ok')}<span>${esc(t('tear_done'))}</span></div>` : ''}
        </div>
        <div class="tt-perf" aria-hidden="true">${holes}</div>
        <div class="tt-stub${ui.ticketTorn ? ' torn-drop' : ''}" id="ttStub">
          <div class="tt-stub-row">
            <span class="mono">${esc(receiptNo)}</span>
            <span>${esc(due > 0 ? fmtInr(due) : 'Paid')}</span>
          </div>
          <button type="button" class="tt-stub-btn" id="ttTearBtn" ${due <= 0 ? 'disabled' : ''}>
            ${due > 0 ? esc(t('tear_cta')) : 'Already Settled ✓'}
          </button>
        </div>
      </div>
    `;

    const stub = $('#ttStub', stage);
    const tearBtn = $('#ttTearBtn', stage);
    function triggerTear() {
      if (ui.ticketTorn || due <= 0) return;
      const snap = snapshot();
      ui.ticketTorn = true;
      stub.classList.add('torn-drop');
      $('#tearTicket', stage).classList.add('torn');
      applyCustomerTx(cust, 'jama', due, `Parchi settled (${receiptNo})`, 'manual');
      saveState();
      renderCounter();
      setTimeout(() => {
        renderReports();
        showToast(`${cust.name} settled ${fmtInr(due)}`, { snap });
      }, 280);
    }

    if (tearBtn) tearBtn.addEventListener('click', triggerTear);
    if (stub && due > 0) {
      let sy = 0, drag = false;
      stub.addEventListener('pointerdown', e => {
        if (e.target.closest('button')) return;
        sy = e.clientY;
        drag = true;
        stub.setPointerCapture?.(e.pointerId);
      });
      stub.addEventListener('pointermove', e => {
        if (!drag) return;
        const dy = Math.max(0, e.clientY - sy);
        const deg = Math.min(20, dy * 0.22);
        stub.style.transform = `translateY(${Math.min(54, dy)}px) rotate(${deg}deg)`;
        if (dy > 52) { drag = false; triggerTear(); }
      });
      stub.addEventListener('pointerup', () => {
        if (!drag) return;
        drag = false;
        stub.style.transform = '';
      });
    }
  }

  function renderLedgerTable() {
    const tbl = $('#ledgerTable');
    if (!tbl || !window.Reports) return;
    const filtered = Reports.filterByPeriod(state.l, ui.reportPeriod, ui.customRange).entries;
    const q = ($('#ledgerSearch')?.value || '').trim().toLowerCase();
    const typeF = $('#ledgerTypeSel')?.value || '';
    const custF = $('#ledgerCustSel')?.value || '';

    const rows = filtered.filter(e => {
      if (typeF && e.type !== typeF) return false;
      if (custF && e.cid !== custF) return false;
      if (q) {
        const hay = `${e.c || ''} ${e.itemName || ''} ${e.note || ''} ${e.type || ''} ${e.src || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => b.t - a.t).slice(0, 150);

    tbl.innerHTML = `
      <thead><tr><th>Date</th><th>Party / Item</th><th>Type</th><th>Note</th><th>Amount</th><th>Source</th></tr></thead>
      <tbody>
        ${rows.length ? rows.map(e => `
          <tr>
            <td class="mono">${esc(fmtDate(e.t))}</td>
            <td><strong>${esc(e.c || e.itemName || '—')}</strong></td>
            <td class="mono">${esc(e.type)}</td>
            <td>${esc(e.note || (e.q != null ? `${e.q} ${e.unit || ''}` : '—'))}</td>
            <td class="mono">${e.type === 'stock' ? `${(e.dir === 1 || e.dir === 'in' || Number(e.dir) > 0) ? '+' : '−'}${esc(e.q)} ${esc(e.unit || '')}` : esc(fmtInr(e.amt))}</td>
            <td><span class="src-pill src-${esc(e.src || 'demo')}">${esc(e.src || 'demo')}</span></td>
          </tr>
        `).join('') : `<tr><td colspan="6" style="text-align:center" class="mut">${esc(t('no_data'))}</td></tr>`}
      </tbody>
    `;
  }

  function openPeriodOptionWheel() {
    const items = [
      { id: 'this_month', label: t('p_this_month') },
      { id: '1m', label: 'Last 1 Month (1M)' },
      { id: '3m', label: 'Last 3 Months (3M)' },
      { id: '6m', label: 'Last 6 Months (6M)' },
      { id: '1y', label: 'Last 1 Year (1Y)' },
      { id: 'all', label: 'All Time' }
    ];
    let idx = Math.max(0, items.findIndex(x => x.id === ui.reportPeriod));
    const sheet = openModal(`
      <div class="modal-head">
        <h3>Select Statement Period</h3>
        <button type="button" class="pill pill-sm icon-btn" data-close>✕</button>
      </div>
      <div class="ow" id="periodWheel" tabindex="0">
        <div class="ow__band"></div>
        ${items.map(it => `<div class="ow__item">${esc(it.label)}</div>`).join('')}
      </div>
      <div class="modal-actions">
        <button type="button" class="pill cta" id="owApply">Apply Period</button>
      </div>
    `);
    const wheel = $('#periodWheel', sheet);
    const nodes = $$('.ow__item', wheel);
    let cur = idx, target = idx, lastT = performance.now();

    function loop(now) {
      if (!$('#modal').classList.contains('open')) { ui.activeOptionWheelRaf = 0; return; }
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      cur += (target - cur) * (1 - Math.exp(-dt / 0.14));
      const rowH = 40;
      const tiltRad = (7 * Math.PI) / 180;
      const R = rowH / tiltRad;
      nodes.forEach((n, i) => {
        const d = i - cur;
        const ang = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d * tiltRad));
        const y = R * Math.sin(ang);
        const rot = ang * (180 / Math.PI);
        const p = Math.max(0.18, 1 - Math.abs(d) * 0.34);
        n.style.transform = `translateY(${y}px) rotateX(${rot}deg)`;
        n.style.setProperty('--ow-p', p.toFixed(2));
      });
      ui.activeOptionWheelRaf = requestAnimationFrame(loop);
    }
    ui.activeOptionWheelRaf = requestAnimationFrame(loop);

    wheel.addEventListener('wheel', e => {
      e.preventDefault();
      target = Math.max(0, Math.min(items.length - 1, target + (e.deltaY > 0 ? 1 : -1)));
    }, { passive: false });
    let sy = 0, drag = false;
    wheel.addEventListener('pointerdown', e => { sy = e.clientY; drag = true; wheel.setPointerCapture?.(e.pointerId); });
    wheel.addEventListener('pointermove', e => {
      if (!drag) return;
      const step = Math.round((sy - e.clientY) / 36);
      if (step !== 0) {
        target = Math.max(0, Math.min(items.length - 1, target + step));
        sy = e.clientY;
      }
    });
    wheel.addEventListener('pointerup', () => { drag = false; });
    wheel.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') target = Math.min(items.length - 1, target + 1);
      if (e.key === 'ArrowUp') target = Math.max(0, target - 1);
    });

    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) closeModal();
      else if (e.target.closest('#owApply')) {
        ui.reportPeriod = items[target].id;
        closeModal();
        renderReports();
      }
    };
  }

  /* ═══════════ OWNER MANUAL / SOP ═══════════ */
  function renderManual() {
    const wrap = $('#manualSections');
    if (!wrap || !window.BolKhataDemo) return;
    const lang = state.lang === 'hi' ? 'hi' : 'en';
    let total = 0, checked = 0;

    wrap.innerHTML = BolKhataDemo.SOP_SECTIONS.map((sec, sIdx) => {
      const steps = sec.steps[lang] || sec.steps.en;
      const tips = sec.tips[lang] || sec.tips.en;
      const num = String(sIdx + 1).padStart(2, '0');
      const stepsHtml = steps.map((txt, stIdx) => {
        const key = `${sec.id}:${stIdx}`;
        const done = !!sopDone[key];
        total++;
        if (done) checked++;
        return `
          <li class="sop-step${done ? ' done' : ''}" data-skey="${esc(key)}" role="checkbox" aria-checked="${done ? 'true' : 'false'}" tabindex="0">
            ${statusMarkSvg(done ? 'ok' : 'idle')}
            <span class="sop-step-txt">${esc(txt)}</span>
          </li>
        `;
      }).join('');

      return `
        <article class="card sop-card">
          <div class="sop-head">
            <span class="sop-num">${num}</span>
            <div>
              <h3>${esc(sec.icon)} ${esc(sec.title[lang] || sec.title.en)}</h3>
              <p class="mut" style="margin:0">${esc(sec.summary[lang] || sec.summary.en)}</p>
            </div>
          </div>
          <ul class="sop-steps">${stepsHtml}</ul>
          ${tips.length ? `<div class="sop-tips"><strong>${esc(t('tips_label'))}:</strong><ul>${tips.map(tp => `<li>${esc(tp)}</li>`).join('')}</ul></div>` : ''}
        </article>
      `;
    }).join('');

    const pct = total ? Math.round((checked / total) * 100) : 0;
    $('#manualProgressTxt').textContent = `${checked} / ${total} (${pct}%)`;
    $('#manualProgressBar').style.width = `${pct}%`;

    wrap.onclick = e => {
      const li = e.target.closest('.sop-step');
      if (!li) return;
      const key = li.dataset.skey;
      sopDone[key] = !sopDone[key];
      saveSop();
      renderManual();
    };
    wrap.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const li = e.target.closest('.sop-step');
        if (!li) return;
        e.preventDefault();
        const key = li.dataset.skey;
        sopDone[key] = !sopDone[key];
        saveSop();
        renderManual();
      }
    };
  }

  /* ═══════════ SETTINGS ═══════════ */
  function renderSettings() {
    $$('[data-set]').forEach(el => {
      const k = el.dataset.set;
      if (state.set[k] !== undefined) el.value = state.set[k];
    });
    $('#settingsSummary').textContent = `${state.c.length} customers · ${state.i.length} items · ${state.l.length} ledger entries`;
    $('#tgVoiceFb').checked = !!state.set.voice;
    $('#tgTheme').checked = state.set.theme === 'dark';

    if (window.VoiceEngine) {
      const cfg = VoiceEngine.getConfig();
      setSegmentActive('triggerSeg', 'data-trigger', cfg.triggerMode || 'tap');
      setSegmentActive('defaultLangSeg', 'data-slang', cfg.lang || 'hi-IN');
      setSegmentActive('sttModeSeg', 'data-mode', cfg.mode || 'local');
      updateProviderFields(cfg.mode || 'local', cfg);
      $('#cloudPrivacyNote').textContent = VoiceEngine.CLOUD_PRIVACY_NOTE;
      $('#securityNote').textContent = VoiceEngine.SECURITY_NOTE;
      $('#tgVoiceLock').checked = VoiceEngine.isLockEnabled();

      // Strictness preset
      let preset = 'medium';
      if (cfg.threshold <= 0.74) preset = 'low';
      else if (cfg.threshold >= 0.85) preset = 'strict';
      setSegmentActive('strictSeg', 'data-strict', preset);

      renderVoiceprintUI();
      $('#pinStatusTxt').textContent = VoiceEngine.hasPin() ? 'Confirmation PIN is set ✓' : 'No PIN set';
    }

    // Mount FuseButtons once cleanly
    const clearMount = $('#clearVpFuseMount');
    if (clearMount && !clearMount.hasChildNodes() && window.VoiceEngine) {
      clearMount.appendChild(createFuseButton({
        label: t('clear_vp'),
        armLabel: 'Cancel Clear',
        doneLabel: 'Cleared',
        duration: 3500,
        onCommit: () => {
          VoiceEngine.clearVoiceprint();
          ui.enrollSamples = [];
          updateLockPill();
          renderVoiceprintUI();
        }
      }));
    }

    const resetMount = $('#resetDemoFuseMount');
    if (resetMount && !resetMount.hasChildNodes()) {
      resetMount.appendChild(createFuseButton({
        label: t('reset_demo'),
        armLabel: 'Cancel Reset',
        doneLabel: 'Demo Restored ✓',
        duration: 4000,
        onCommit: () => {
          state = window.BolKhataDemo.seed();
          saveState();
          applyTheme();
          applyLang();
          $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Demo data restored.`;
        }
      }));
    }
  }

  function updateProviderFields(mode, cfg) {
    $('#sarvamFields').hidden = mode !== 'sarvam';
    $('#geminiFields').hidden = mode !== 'gemini';
    $('#providerSaveRow').hidden = mode === 'local';
    if (cfg) {
      if (cfg.sarvamKey) $('#sarvamKeyInput').value = cfg.sarvamKey;
      if (cfg.sarvamModel) $('#sarvamModelInput').value = cfg.sarvamModel;
      if (cfg.geminiKey) $('#geminiKeyInput').value = cfg.geminiKey;
      if (cfg.geminiModel) $('#geminiModelInput').value = cfg.geminiModel;
      $('#persistKeysChk').checked = !!cfg.persistKeys;
    }
    const status = $('#providerStatus');
    if (mode === 'local') {
      status.style.background = 'var(--accent-mint)';
      status.textContent = 'Active: Local Web Speech API + Deterministic Hinglish Parser (zero API keys needed).';
    } else if (mode === 'sarvam') {
      const hasKey = !!($('#sarvamKeyInput').value.trim() || cfg?.sarvamKey);
      status.style.background = hasKey ? 'var(--accent-mint)' : 'var(--accent-amber)';
      status.textContent = hasKey
        ? 'Sarvam Saaras v4 configured (falls back to Local Web Speech automatically on network/CORS error).'
        : 'Enter your Sarvam API key above. Without a key, BolKhata falls back to Local Web Speech.';
    } else {
      const hasKey = !!($('#geminiKeyInput').value.trim() || cfg?.geminiKey);
      status.style.background = hasKey ? 'var(--accent-mint)' : 'var(--accent-amber)';
      status.textContent = hasKey
        ? 'Gemini AI configured (falls back to Local Hinglish Parser automatically on network/CORS error).'
        : 'Enter your Gemini API key above. Without a key, BolKhata falls back to Local Hinglish Parser.';
    }
  }

  function renderVoiceprintUI() {
    const meta = window.VoiceEngine ? VoiceEngine.getVoiceprintMeta() : null;
    const count = meta ? meta.sampleCount : ui.enrollSamples.length;
    $('#vpMetaTxt').textContent = meta
      ? `Enrolled (${meta.sampleCount} samples · quality ${meta.quality || 0}%)`
      : (ui.enrollSamples.length ? `${ui.enrollSamples.length} / 3 samples recorded` : 'Not enrolled yet');
    $('#enrollSamples').innerHTML = [1, 2, 3].map(n => {
      const done = count >= n;
      return `<span class="sample-badge${done ? ' done' : ''}">${statusMarkSvg(done ? 'ok' : 'idle')} Sample ${n}/3</span>`;
    }).join('');
  }

  /* ═══════════ ONBOARDING ═══════════ */
  function renderOnboarding() {
    const form = $('#onboardForm');
    if (!form) return;
    ['shop', 'owner', 'phone', 'businessType', 'loc', 'upi', 'gst'].forEach(k => {
      if (form.elements[k] && state.set[k] !== undefined) form.elements[k].value = state.set[k];
    });
  }

  /* ═══════════ EVENT WIRING ═══════════ */
  function bindEvents() {
    // Route links
    document.addEventListener('click', e => {
      const link = e.target.closest('[data-route]');
      if (!link) return;
      const r = link.getAttribute('data-route');
      if (VALID_ROUTES.includes(r)) {
        e.preventDefault();
        navigate(r);
      }
    });
    window.addEventListener('hashchange', () => navigate(parseHashRoute(), false));

    // Nav & Drawer
    $('#burger').addEventListener('click', openDrawer);
    $('#sclose').addEventListener('click', closeDrawer);
    $('#scrim').addEventListener('click', closeDrawer);
    $('#langBtn').addEventListener('click', () => setLang(state.lang === 'en' ? 'hi' : 'en'));
    $('#sideLangBtn').addEventListener('click', () => setLang(state.lang === 'en' ? 'hi' : 'en'));
    $('#themeBtn').addEventListener('click', toggleTheme);
    $('#sideThemeBtn').addEventListener('click', toggleTheme);
    $('#dismissBanner').addEventListener('click', () => {
      sessionStorage.setItem(BANNER_DISMISS_KEY, '1');
      $('#setupBanner').hidden = true;
    });

    // Hero demo play button
    $('#hdPlayBtn').addEventListener('click', () => {
      const active = $('#hdSamples .sample-chip.on');
      const idx = active ? Number(active.dataset.hidx) : 0;
      runHeroSample(HOME_SAMPLES[idx].cmd, true);
    });

    // Counter controls
    $('#counterSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      ui.counterTab = b.dataset.tab;
      setSegmentActive('counterSeg', 'data-tab', ui.counterTab);
      $('#counterSplit').dataset.viewTab = ui.counterTab;
    });
    $('#custSearch').addEventListener('input', renderCustomerList);
    $('#addCustBtn').addEventListener('click', () => openNewCustomerDrawer());
    $('#addItemBtn').addEventListener('click', () => openNewItemDrawer());

    // Dock typed form & mic lang
    $('#typedForm').addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('#typedInput');
      const txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      $('#transcriptLine').textContent = `“${txt}”`;
      runCommand(txt, { source: 'manual' });
    });
    $('#micLangSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-mlang]');
      if (!b || !window.VoiceEngine) return;
      VoiceEngine.setLang(b.dataset.mlang);
      setSegmentActive('micLangSeg', 'data-mlang', b.dataset.mlang);
      setSegmentActive('defaultLangSeg', 'data-slang', b.dataset.mlang);
    });

    // Reports controls
    $('#periodSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-period]');
      if (!b) return;
      ui.reportPeriod = b.dataset.period;
      renderReports();
    });
    $('#applyCustomDate').addEventListener('click', () => {
      const f = $('#dateFrom').value;
      const to = $('#dateTo').value;
      if (f && to) {
        ui.customRange = { from: new Date(`${f}T00:00:00`).getTime(), to: new Date(`${to}T23:59:59`).getTime() };
        renderReports();
      }
    });
    $('#openPeriodWheel').addEventListener('click', openPeriodOptionWheel);
    $('#exportCsvBtn').addEventListener('click', () => {
      if (!window.Reports) return;
      const cid = $('#stmtCustomerSel').value || undefined;
      const res = Reports.exportCsv(state.l, {
        period: ui.reportPeriod,
        customRange: ui.customRange,
        customerId: cid,
        customers: state.c
      });
      $('#exportStatus').innerHTML = `${statusMarkSvg('ok')} Exported ${res.rowCount} rows (${esc(res.filename)})`;
    });
    $('#exportPdfBtn').addEventListener('click', () => {
      if (!window.Reports) return;
      const cid = $('#stmtCustomerSel').value || undefined;
      const res = Reports.openPrintableStatement(state, {
        period: ui.reportPeriod,
        customRange: ui.customRange,
        customerId: cid
      });
      $('#exportStatus').innerHTML = `${statusMarkSvg('ok')} ${res.opened ? 'Opened A4 print view' : `Downloaded ${esc(res.filename)}`}`;
    });
    $('#previewReceiptBtn').addEventListener('click', () => {
      $('#receiptSection').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    $('#ticketCustSel').addEventListener('change', e => {
      ui.ticketCustId = e.target.value;
      ui.ticketTorn = false;
      renderTearTicket();
    });
    $('#ledgerSearch').addEventListener('input', renderLedgerTable);
    $('#ledgerTypeSel').addEventListener('change', renderLedgerTable);
    $('#ledgerCustSel').addEventListener('change', renderLedgerTable);

    // Chart hover tooltip clamped to viewport
    const chartCanvas = $('#repChart');
    const tip = $('#chartTip');
    chartCanvas.addEventListener('pointermove', e => {
      if (!ui.chartBars.length) return;
      const r = chartCanvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const hit = ui.chartBars.find(b => x >= b.x && x <= b.x + b.w);
      if (!hit) { tip.style.display = 'none'; return; }
      tip.innerHTML = `<strong>${esc(hit.label)}</strong><br>Udhaar: ${esc(fmtInr(hit.udhaar))}<br>Jama: ${esc(fmtInr(hit.jama))}<br>${hit.count} tx`;
      tip.style.display = 'block';
      const tw = tip.offsetWidth || 140;
      const th = tip.offsetHeight || 70;
      const left = Math.min(window.innerWidth - tw - 12, Math.max(12, e.clientX + 14));
      const top = Math.min(window.innerHeight - th - 12, Math.max(12, e.clientY - th - 10));
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    });
    chartCanvas.addEventListener('pointerleave', () => { tip.style.display = 'none'; });

    // Manual Print
    $('#printManualBtn').addEventListener('click', () => window.print());

    // Settings inputs
    $$('[data-set]').forEach(el => {
      el.addEventListener('input', () => {
        state.set[el.dataset.set] = el.value;
        saveState();
        if (el.dataset.set === 'shop') {
          const cs = $('#counterShopName');
          if (cs) cs.textContent = el.value;
        }
      });
    });
    $('#tgTheme').addEventListener('change', e => {
      state.set.theme = e.target.checked ? 'dark' : 'light';
      saveState();
      applyTheme();
    });
    $('#tgVoiceFb').addEventListener('change', e => {
      state.set.voice = e.target.checked;
      saveState();
    });
    $('#langSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-lang]');
      if (b) setLang(b.dataset.lang);
    });
    $('#triggerSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-trigger]');
      if (!b || !window.VoiceEngine) return;
      VoiceEngine.setTriggerMode(b.dataset.trigger);
      setSegmentActive('triggerSeg', 'data-trigger', b.dataset.trigger);
      const tb = $('#triggerBadge');
      if (tb) tb.textContent = b.dataset.trigger === 'ptt' ? 'Hold' : 'Tap';
    });
    $('#defaultLangSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-slang]');
      if (!b || !window.VoiceEngine) return;
      VoiceEngine.setLang(b.dataset.slang);
      setSegmentActive('defaultLangSeg', 'data-slang', b.dataset.slang);
      setSegmentActive('micLangSeg', 'data-mlang', b.dataset.slang);
    });
    $('#sttModeSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-mode]');
      if (!b || !window.VoiceEngine) return;
      VoiceEngine.setMode(b.dataset.mode);
      setSegmentActive('sttModeSeg', 'data-mode', b.dataset.mode);
      updateProviderFields(b.dataset.mode, VoiceEngine.getConfig());
      renderParseMeter();
    });
    $('#saveProviderBtn').addEventListener('click', () => {
      if (!window.VoiceEngine) return;
      VoiceEngine.setProviderConfig({
        sarvamKey: $('#sarvamKeyInput').value.trim(),
        sarvamModel: $('#sarvamModelInput').value.trim() || 'saaras:v4',
        geminiKey: $('#geminiKeyInput').value.trim(),
        geminiModel: $('#geminiModelInput').value.trim() || 'gemini-2.0-flash',
        persistKeys: $('#persistKeysChk').checked
      });
      updateProviderFields(VoiceEngine.getConfig().mode, VoiceEngine.getConfig());
      showToast('Speech provider settings saved.');
    });

    // Voiceprint Lock controls
    $('#tgVoiceLock').addEventListener('change', e => {
      if (!window.VoiceEngine) return;
      VoiceEngine.setLockEnabled(e.target.checked);
      state.set.voiceLock = e.target.checked;
      saveState();
      updateLockPill();
    });
    $('#strictSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-strict]');
      if (!b || !window.VoiceEngine) return;
      VoiceEngine.setThreshold(b.dataset.strict);
      setSegmentActive('strictSeg', 'data-strict', b.dataset.strict);
    });
    $('#recordSampleBtn').addEventListener('click', async () => {
      if (!window.VoiceEngine) return;
      const btn = $('#recordSampleBtn');
      const box = $('#verifyResult');
      btn.disabled = true;
      btn.textContent = 'Recording (~2.6s)…';
      try {
        const res = await VoiceEngine.recordEnrollmentSample(2600);
        if (res && res.ok) {
          ui.enrollSamples.push(res);
          if (ui.enrollSamples.length >= 3) {
            const enrollRes = await VoiceEngine.enroll(ui.enrollSamples.slice(0, 3), { label: state.set.owner || 'Shop Owner' });
            ui.enrollSamples = [];
            box.hidden = false;
            if (!enrollRes || !enrollRes.ok) {
              box.className = 'verify-result fail';
              box.textContent = `Enrollment failed (${enrollRes?.reason || 'unknown'}). Please record 3 clear samples again.`;
            } else {
              box.className = 'verify-result ok';
              box.textContent = 'Owner voiceprint enrolled with 3 samples ✓';
            }
          } else {
            box.hidden = false;
            box.className = 'verify-result ok';
            box.textContent = `Sample ${ui.enrollSamples.length}/3 captured (quality ${res.quality || 80}%). Record ${3 - ui.enrollSamples.length} more.`;
          }
          renderVoiceprintUI();
          updateLockPill();
        } else {
          box.hidden = false;
          box.className = 'verify-result fail';
          box.textContent = `Could not capture clear speech (${res?.reason || 'unknown'}). Speak closer to the mic.`;
        }
      } catch (err) {
        box.hidden = false;
        box.className = 'verify-result fail';
        box.textContent = err?.message || 'Microphone permission denied.';
      } finally {
        btn.disabled = false;
        btn.textContent = t('btn_record_sample');
      }
    });
    $('#testVerifyBtn').addEventListener('click', async () => {
      if (!window.VoiceEngine) return;
      const box = $('#verifyResult');
      if (!VoiceEngine.hasVoiceprint()) {
        box.hidden = false;
        box.className = 'verify-result fail';
        box.textContent = 'Enroll 3 samples first before testing verification.';
        return;
      }
      const btn = $('#testVerifyBtn');
      btn.disabled = true;
      btn.textContent = 'Listening (~2.2s)…';
      try {
        const sample = await VoiceEngine.recordEnrollmentSample(2200);
        if (!sample || !sample.ok) {
          box.hidden = false;
          box.className = 'verify-result fail';
          box.textContent = `Not enough speech detected (${sample?.reason || 'quiet'}).`;
        } else {
          const check = await VoiceEngine.verifySpeaker(sample);
          box.hidden = false;
          box.className = `verify-result ${check.verified ? 'ok' : 'fail'}`;
          box.textContent = `${check.verified ? 'MATCHED ✓' : 'REJECTED ✕'} · Similarity ${check.pct}% (threshold ${check.thresholdPct}%)`;
        }
      } catch (err) {
        box.hidden = false;
        box.className = 'verify-result fail';
        box.textContent = err?.message || 'Mic error during test.';
      } finally {
        btn.disabled = false;
        btn.textContent = t('btn_test_verify');
      }
    });
    $('#savePinBtn').addEventListener('click', () => {
      if (!window.VoiceEngine) return;
      const pin = $('#pinInput').value.trim();
      const res = VoiceEngine.setPin(pin);
      if (res && res.ok) {
        $('#pinInput').value = '';
        $('#pinStatusTxt').textContent = 'Confirmation PIN saved ✓';
      } else {
        $('#pinStatusTxt').textContent = res?.reason || 'Enter 4 to 6 digits';
      }
    });
    $('#clearPinBtn').addEventListener('click', () => {
      if (!window.VoiceEngine) return;
      VoiceEngine.clearPin();
      $('#pinStatusTxt').textContent = 'No PIN set';
    });

    // Data backup / import / export
    $('#exportJsonBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bolkhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} JSON backup downloaded.`;
    });
    $('#importJsonInput').addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const txt = await file.text();
        const data = JSON.parse(txt);
        if (!Array.isArray(data.c) || !Array.isArray(data.i) || !Array.isArray(data.l)) {
          throw new Error('Invalid backup structure');
        }
        state = Object.assign({}, window.BolKhataDemo.seed(), data, {
          set: Object.assign({}, window.BolKhataDemo.seed().set, data.set || {})
        });
        saveState();
        applyTheme();
        applyLang();
        $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Imported ${state.c.length} customers, ${state.l.length} entries.`;
      } catch (err) {
        $('#dataStatus').innerHTML = `${statusMarkSvg('err')} Import failed: ${esc(err.message)}`;
      } finally {
        e.target.value = '';
      }
    });
    $('#exportAllCsvBtn').addEventListener('click', () => {
      if (!window.Reports) return;
      const res = Reports.exportCsv(state.l, { period: 'all', customers: state.c });
      $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Exported ${res.rowCount} rows (${esc(res.filename)})`;
    });

    // Onboarding form
    $('#onboardForm').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const shop = String(fd.get('shop') || '').trim();
      const owner = String(fd.get('owner') || '').trim();
      if (!shop || !owner) {
        alert('Please enter both Shop Name and Owner Name.');
        return;
      }
      state.set.shop = shop;
      state.set.owner = owner;
      state.set.phone = String(fd.get('phone') || '').replace(/\D/g, '').slice(-10);
      state.set.businessType = String(fd.get('businessType') || 'Kirana & General Store');
      state.set.loc = String(fd.get('loc') || '').trim();
      state.set.address = state.set.loc;
      state.set.upi = String(fd.get('upi') || '').trim();
      state.set.gst = String(fd.get('gst') || '').trim();
      state.set.onboardingDone = true;
      const pin = String(fd.get('pin') || '').trim();
      if (pin && /^\d{4,6}$/.test(pin) && window.VoiceEngine) {
        VoiceEngine.setPin(pin);
      }
      saveState();
      navigate('counter');
      showToast(`Welcome, ${owner}! ${shop} is ready.`, { allowEdit: false });
    });

    // Modal backdrop click
    $('#modal').addEventListener('click', e => {
      if (e.target === $('#modal')) closeModal();
    });

    // Responsive segment thumb + chart redraw
    let rzTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(() => {
        $$('.rs').forEach(seg => syncRubberSegment(seg));
        if (ui.route === 'reports') drawReportsChart();
      }, 100);
    });
  }

  /* ═══════════ BOOT ═══════════ */
  function init() {
    applyTheme();
    setupVoiceEngine();
    bindVoicePill();
    bindSpotlightAndSpecular();
    bindEvents();
    applyLang();
    navigate(parseHashRoute(), false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
