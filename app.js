(() => {
  'use strict';

  const STORAGE_KEY = 'bolkhata_v3';
  const SOP_KEY = 'bolkhata_sop_done_v3';
  const TOUR_SEEN_KEY = 'bolkhata_tour_seen_v3';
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
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function fmtBalance(bal) {
    const n = Number(bal) || 0;
    if (n < 0) return { text: `${t('advance')} ${fmtInr(Math.abs(n))}`, cls: 'bal-adv' };
    if (n === 0) return { text: t('settled'), cls: 'bal-zero' };
    return { text: fmtInr(n), cls: 'bal-due' };
  }

  function isStockIn(dir) {
    return dir === 1 || dir === 'in' || Number(dir) > 0;
  }

  /* ═══════════ STRICT 3-WAY DICTIONARY (en | hinglish | hi) ═══════════ */
  const I18N = {
    en: {
      nav_home: 'Home', nav_counter: 'Counter', nav_reports: 'Reports', nav_manual: 'Manual',
      nav_settings: 'Settings', nav_onboarding: 'Shop Setup', nav_cta: 'Open Counter', theme_label: 'Theme',
      hero_title_html: 'Just speak. Your ledger <em>writes itself.</em>',
      hero_sub: 'One sentence updates customer credit, payments, and stock — made for busy shops.',
      hero_cta_primary: 'Open Counter Ledger →', hero_cta_secondary: 'How it works',
      reel_s1: 'Speak naturally', reel_s2: 'Updates ledger & stock', reel_s3: 'Owner voice lock', reel_s4: 'Send polite reminders',
      wave_text: 'Voice Ledger  ✦  3-Step Easy Setup  ✦  Owner Voice Lock  ✦  WhatsApp Reminders  ✦  Instant Receipts  ✦  PDF & CSV Reports  ✦  Simple Stock Tracking  ✦  ',
      deck_kicker: 'BUILT FOR DAILY FLOW', deck_title: 'Everything a busy counter needs.',
      d1_title: 'Voice Ledger', d1_desc: 'Speak naturally to add credit, mark payments, or update stock.',
      d2_title: 'Owner Voice Lock', d2_desc: 'A security toggle so only your voice can add entries.',
      d3_title: 'WhatsApp Reminders', d3_desc: 'Send polite reminders and receipts straight to customers on WhatsApp.',
      how_kicker: 'SIMPLE 3-STEP FLOW', how_title: 'Ready in minutes, calm all day.',
      step1_title: 'Set up your shop', step1_desc: 'Add your store name and payment ID once. Start with a clean empty ledger.',
      step2_title: 'Speak at the counter', step2_desc: 'Tap the mic and say a sale. Customer credit and stock stay neatly updated.',
      step3_title: 'Share & collect', step3_desc: 'Send polite WhatsApp reminders, tear receipts paid, or export monthly reports.',
      faq_kicker: 'QUESTIONS', faq_title: 'Short, honest answers.',
      st1_label: 'Neighborhood shops across India',
      st2_val: '3 Steps', st2_label: 'Simple shop setup',
      st3_val: '3–12 mo', st3_label: 'Instant PDF & CSV statements',
      fcta_title: 'Now that you know how it works, let’s get started.',
      fcta_sub: 'Open a clean counter right away, or set up your shop details in under a minute.',
      fcta_setup: 'Set Up Shop',
      btn_tutorial: '? Tutorial',
      kpi_credit: 'Total Credit Due', kpi_collected: 'Collected Today', kpi_low: 'Low Stock Alerts',
      panel_customers: 'Customer Credit Ledger', panel_inventory: 'Store Inventory',
      btn_add_customer: '+ Add Customer', btn_add_item: '+ Add Item',
      btn_open_both: 'Open Both Side by Side', btn_collapse_both: 'Collapse Panels',
      search_cust: 'Search customer, address, phone…', search_ledger: 'Search entries…',
      typed_ph: 'Speak or type command…',
      mic_ready: 'Tap the mic and speak…', mic_listening: 'Listening… speak clearly', mic_processing: 'Processing…',
      cust_empty: 'No customers yet. Add your first customer to begin tracking credit.',
      stock_empty: 'No items yet. Add products to keep track of stock levels.',
      btn_load_sample: 'Load sample shop',
      btn_add_credit: '+ Add Credit', btn_pay_share: 'Payment & Share',
      rep_title: 'Reports & Statements',
      lbl_from: 'From', lbl_to: 'To', btn_apply: 'Apply',
      rk_credit: 'Total Credit Issued', rk_collected: 'Total Collected', rk_net: 'Net Pending',
      btn_export_csv: 'Export CSV', btn_export_pdf: 'Print / Save PDF', btn_preview_receipt: 'Preview Receipt',
      rep_empty: 'Your reports appear automatically after your first entry.',
      rtab_overview: 'Overview', rtab_receipt: 'Receipt Preview', rtab_table: 'Ledger Table',
      chart_title: 'Credit vs Collected Trend', lg_credit: 'Credit', lg_collected: 'Collected',
      top_cust_title: 'Top Credit Customers', top_item_title: 'Top Stock Movement',
      ticket_title: 'Interactive Receipt', ticket_sub: 'Drag the bottom stub downward or tap the button to mark a balance paid.',
      ledger_db_title: 'Ledger Entries',
      man_kicker: 'OWNER GUIDE', man_title: 'Simple 7-Step Shop Playbook',
      man_sub: 'Quick, friendly steps you can read in 2 minutes or print as an 8-page booklet.',
      man_print: 'Print / Save Manual PDF', man_try: 'Open Counter →',
      man_progress_lbl: 'Checklist Progress', tip_label: 'Tip',
      set_title: 'Settings', set_sub: 'Manage your shop details, language, theme, voice engine, and backups.',
      set_open_wiz: 'Open Setup Wizard',
      set_shop_h: 'Shop Profile',
      lbl_shop: 'Shop Name', lbl_owner: 'Owner Name', lbl_phone: 'Business Phone',
      lbl_biz_type: 'Business Type', lbl_address: 'Address / Location', lbl_upi: 'Merchant UPI ID',
      lbl_gst: 'GSTIN (optional)', lbl_pin_opt: 'Security PIN (optional, 4–6 digits for Voice Lock override)',
      set_app_h: 'Appearance & Language', lbl_dark: 'Dark Mode', lbl_lang: 'Interface Language',
      lbl_voice_fb: 'Voice Readback & Chime',
      set_voice_h: 'Voice Engine & Speech Providers',
      lbl_trigger: 'Mic Trigger Mode', trig_tap: 'Tap to toggle', trig_ptt: 'Hold PTT',
      lbl_stt_lang: 'Default Speech Language', lbl_stt_mode: 'Speech Engine Provider',
      mode_local: 'Local Web Speech', mode_sarvam: 'Sarvam Saaras v4', mode_gemini: 'Gemini AI',
      lbl_persist_keys: 'Remember keys in browser storage (unchecked = session only)',
      btn_save_provider: 'Save Provider Settings',
      set_lock_h: 'Owner Voiceprint Lock & Security PIN',
      set_lock_sub: 'Optional local voice check to help prevent accidental entries by others.',
      lbl_enable_lock: 'Enable Lock',
      enroll_h: '1. Enroll Owner Voice (3 short samples, ~2.6s each)',
      enroll_tip: 'Speak naturally in a normal tone: “Add two hundred rupees credit to my account and update stock.”',
      btn_record_sample: 'Record Sample', btn_test_verify: 'Live Test Verify',
      lbl_strictness: 'Verification Strictness', lbl_pin_setup: '2. Confirmation PIN Override (4–6 digits)',
      btn_save_pin: 'Save PIN', btn_clear_pin: 'Clear',
      set_data_h: 'Data Management & Backups',
      btn_export_json: 'Export JSON Backup', btn_import_json: 'Import JSON Backup', btn_export_all_csv: 'Export CSV (All Time)',
      ob_kicker: 'SHOP SETUP', ob_title: 'Configure Your Shop Account',
      ob_note: 'Add your store details so receipts, UPI QR codes, and PDF statements carry your branding. Everything stays privately on this device.',
      ob_save: 'Save Shop & Open Counter →', ob_skip: 'Back to Home',
      footer_tag: 'Voice-first ledger, receipts, and WhatsApp reminders for busy neighborhood shops.',
      advance: 'Advance', settled: 'Settled', due: 'Due',
      lock_on: 'Voice Lock: On', lock_off: 'Voice Lock: Off', lock_need_vp: 'Voice Lock: Enroll',
      recovery_rate: 'Credit Recovery Rate',
      no_data: 'No records in this range.', undo: 'Undo', edit: 'Edit', respeak: 'Speak again',
      clear_vp: 'Clear Voiceprint', reset_demo: 'Reset All Data',
      full_shop_stmt: 'Full Shop Statement', all_types: 'All Types', all_custs: 'All Customers',
      type_credit: 'Credit', type_payment: 'Payment', type_stock: 'Stock',
      tear_cta: 'Tear to mark paid →', tear_done: 'Marked Paid & Settled!',
      tour_skip: 'Skip', tour_back: 'Back', tour_next: 'Next →', tour_done: 'Done',
      customers_unit: 'customers', items_unit: 'items',
      not_understood: 'Could not understand that. Try “Add 200 rupees credit to Alex”.',
      which_prefix: 'Which',
      ps_record_pay: '1. Quick Record Payment',
      ps_qr_head: '2. Scan UPI QR to Pay',
      ps_receipt_head: '3. Interactive Receipt',
      ps_wa_head: '4. WhatsApp Reminder',
      ps_pdf_btn: 'Download Customer PDF Statement',
      ps_save_pay: 'Save Payment',
      ps_send_wa: 'Send on WhatsApp ↗',
      ps_copy_upi: 'Copy UPI ID',
      ps_copy_msg: 'Copy Text',
      ow_this_month: 'This Month', ow_1m: '1 Month', ow_3m: '3 Months', ow_6m: '6 Months', ow_1y: '1 Year', ow_all: 'All Time', ow_custom: 'Custom',
      lang_code: 'EN'
    },
    hinglish: {
      nav_home: 'Home', nav_counter: 'Counter', nav_reports: 'Reports', nav_manual: 'Manual',
      nav_settings: 'Settings', nav_onboarding: 'Dukaan Setup', nav_cta: 'Counter Kholein', theme_label: 'Theme',
      hero_title_html: 'Bas boliye. Aapka khata <em>khud likh jaayega.</em>',
      hero_sub: 'Ek line mein customer udhaar, payment aur stock update karein — busy dukaanon ke liye.',
      hero_cta_primary: 'Counter Kholein →', hero_cta_secondary: 'Kaise kaam karta hai',
      reel_s1: 'Aaram se boliye', reel_s2: 'Khata aur stock update', reel_s3: 'Owner voice lock', reel_s4: 'WhatsApp reminder bhejein',
      wave_text: 'Voice Ledger  ✦  3-Step Aasaan Setup  ✦  Owner Voice Lock  ✦  WhatsApp Reminders  ✦  Instant Parchi  ✦  PDF & CSV Reports  ✦  Simple Stock Tracking  ✦  ',
      deck_kicker: 'ROZ KE KAAM KE LIYE', deck_title: 'Har busy counter ke liye zaroori cheezein.',
      d1_title: 'Voice Ledger', d1_desc: 'Aaram se bolkar udhaar likhein, payment darj karein, ya stock update karein.',
      d2_title: 'Owner Voice Lock', d2_desc: 'Security toggle taaki sirf aapki awaaz se entries add hon.',
      d3_title: 'WhatsApp Reminders', d3_desc: 'Customers ko seedha WhatsApp par polite reminders aur parchi bhejein.',
      how_kicker: '3 AASAAN STEPS', how_title: 'Minute mein taiyaar, din bhar sukoon.',
      step1_title: 'Dukaan set karein', step1_desc: 'Ek baar dukaan ka naam aur UPI ID dalein. Saaf khali khate se shuru karein.',
      step2_title: 'Counter par boliye', step2_desc: 'Mic dabakar bikri boliye. Udhaar aur stock apne aap update rahenge.',
      step3_title: 'Share aur collect karein', step3_desc: 'WhatsApp reminder bhejein, parchi faad kar paid karein, ya report nikalein.',
      faq_kicker: 'SAWAAL-JAWAAB', faq_title: 'Seedhe, imaandaar jawaab.',
      st1_label: 'Bharat bhar mein pados ki dukaanen',
      st2_val: '3 Steps', st2_label: 'Aasaan dukaan setup',
      st3_val: '3–12 mo', st3_label: 'Instant PDF aur CSV statements',
      fcta_title: 'Ab jab samajh aa gaya, chaliye shuru karein.',
      fcta_sub: 'Abhi saaf counter kholein, ya ek minute mein apni dukaan set karein.',
      fcta_setup: 'Dukaan Setup Karein',
      btn_tutorial: '? Seekhein',
      kpi_credit: 'Kul Udhaar Baki', kpi_collected: 'Aaj ki Vasooli', kpi_low: 'Kam Stock Alert',
      panel_customers: 'Customer Udhaar Ledger', panel_inventory: 'Dukaan Stock',
      btn_add_customer: '+ Customer Jodein', btn_add_item: '+ Item Jodein',
      btn_open_both: 'Dono Saath Kholein', btn_collapse_both: 'Panels Band Karein',
      search_cust: 'Customer, pata ya phone khojein…', search_ledger: 'Entry khojein…',
      typed_ph: 'Bolein ya type karein…',
      mic_ready: 'Mic dabakar bolein…', mic_listening: 'Sun raha hoon… saaf bolein', mic_processing: 'Samajh raha hoon…',
      cust_empty: 'Abhi koi customer nahi hai. Pehla customer jodkar udhaar track karein.',
      stock_empty: 'Abhi koi item nahi hai. Stock track karne ke liye item jodein.',
      btn_load_sample: 'Sample dukaan load karein',
      btn_add_credit: '+ Udhaar Jodein', btn_pay_share: 'Payment aur Share',
      rep_title: 'Reports aur Statements',
      lbl_from: 'Se', lbl_to: 'Tak', btn_apply: 'Lagayein',
      rk_credit: 'Kul Udhaar Diya', rk_collected: 'Kul Jama Mila', rk_net: 'Net Baki',
      btn_export_csv: 'CSV Export', btn_export_pdf: 'Print / PDF Save', btn_preview_receipt: 'Parchi Dekhein',
      rep_empty: 'Pehli entry ke baad reports apne aap yahan dikhengi.',
      rtab_overview: 'Overview', rtab_receipt: 'Parchi Preview', rtab_table: 'Ledger Table',
      chart_title: 'Udhaar vs Jama Trend', lg_credit: 'Udhaar', lg_collected: 'Jama',
      top_cust_title: 'Top Udhaar Customers', top_item_title: 'Top Stock Movement',
      ticket_title: 'Interactive Parchi', ticket_sub: 'Neeche ka stub kheenchiye ya button dabakar paid mark karein.',
      ledger_db_title: 'Ledger Entries',
      man_kicker: 'OWNER GUIDE', man_title: 'Aasaan 7-Step Shop Playbook',
      man_sub: '2 minute mein padhein ya 8-page PDF booklet print kar lein.',
      man_print: 'Manual PDF Print / Save', man_try: 'Counter Kholein →',
      man_progress_lbl: 'Checklist Progress', tip_label: 'Tip',
      set_title: 'Settings', set_sub: 'Dukaan details, bhasha, theme, voice engine aur backups manage karein.',
      set_open_wiz: 'Setup Wizard Kholein',
      set_shop_h: 'Dukaan Profile',
      lbl_shop: 'Dukaan ka Naam', lbl_owner: 'Owner ka Naam', lbl_phone: 'Business Phone',
      lbl_biz_type: 'Dukaan ka Type', lbl_address: 'Address / Jagah', lbl_upi: 'Merchant UPI ID',
      lbl_gst: 'GSTIN (optional)', lbl_pin_opt: 'Security PIN (optional, 4–6 digits)',
      set_app_h: 'Theme aur Bhasha', lbl_dark: 'Dark Mode', lbl_lang: 'Interface Language',
      lbl_voice_fb: 'Voice Readback & Chime',
      set_voice_h: 'Voice Engine & Speech Providers',
      lbl_trigger: 'Mic Trigger Mode', trig_tap: 'Tap to toggle', trig_ptt: 'Hold PTT',
      lbl_stt_lang: 'Default Speech Language', lbl_stt_mode: 'Speech Engine Provider',
      mode_local: 'Local Web Speech', mode_sarvam: 'Sarvam Saaras v4', mode_gemini: 'Gemini AI',
      lbl_persist_keys: 'Keys browser storage mein save karein (unchecked = session only)',
      btn_save_provider: 'Provider Save Karein',
      set_lock_h: 'Owner Voiceprint Lock & PIN',
      set_lock_sub: 'Extra local awaaz check taaki koi aur galti se entry na kare.',
      lbl_enable_lock: 'Lock On Karein',
      enroll_h: '1. Apni Awaaz Register Karein (3 chhote sample, ~2.6s)',
      enroll_tip: 'Normal awaaz mein bolein: “Ramesh ke do sau rupaye udhaar likho aur stock update karo.”',
      btn_record_sample: 'Sample Record Karein', btn_test_verify: 'Live Test Verify',
      lbl_strictness: 'Check Strictness', lbl_pin_setup: '2. Confirmation PIN Override (4–6 digits)',
      btn_save_pin: 'PIN Save', btn_clear_pin: 'Hatayein',
      set_data_h: 'Data Management & Backups',
      btn_export_json: 'JSON Backup Lein', btn_import_json: 'JSON Import Karein', btn_export_all_csv: 'CSV (Poora History)',
      ob_kicker: 'DUKAAN SETUP', ob_title: 'Apni Dukaan Set Karein',
      ob_note: 'Apni dukaan details dalein taaki parchi, UPI QR aur PDF par aapka naam rahe. Data isi device par private rehta hai.',
      ob_save: 'Save Karein aur Counter Kholein →', ob_skip: 'Home par Wapas',
      footer_tag: 'Busy pados ki dukaanon ke liye voice ledger, parchi aur WhatsApp reminders.',
      advance: 'Advance', settled: 'Chukta', due: 'Baki',
      lock_on: 'Voice Lock: On', lock_off: 'Voice Lock: Off', lock_need_vp: 'Voice Lock: Enroll',
      recovery_rate: 'Recovery Rate',
      no_data: 'Is range mein koi record nahi hai.', undo: 'Undo', edit: 'Badlein', respeak: 'Phir bolein',
      clear_vp: 'Voiceprint Hatayein', reset_demo: 'Saara Data Reset',
      full_shop_stmt: 'Poori Dukaan ka Statement', all_types: 'Saare Types', all_custs: 'Saare Customers',
      type_credit: 'Udhaar', type_payment: 'Jama', type_stock: 'Stock',
      tear_cta: 'Paid karne ke liye faadein →', tear_done: 'Chukta mark ho gaya!',
      tour_skip: 'Skip', tour_back: 'Peeche', tour_next: 'Aage →', tour_done: 'Done',
      customers_unit: 'customers', items_unit: 'items',
      not_understood: 'Samajh nahi aaya. Try karein: “Ramesh ke 200 udhaar likho”.',
      which_prefix: 'Kaunse',
      ps_record_pay: '1. Jaldi Payment Darj Karein',
      ps_qr_head: '2. UPI QR Scan karke Pay Karein',
      ps_receipt_head: '3. Interactive Parchi',
      ps_wa_head: '4. WhatsApp Reminder',
      ps_pdf_btn: 'Customer PDF Statement Download',
      ps_save_pay: 'Payment Save',
      ps_send_wa: 'WhatsApp par Bhejein ↗',
      ps_copy_upi: 'UPI ID Copy',
      ps_copy_msg: 'Text Copy',
      ow_this_month: 'Is Mahine', ow_1m: '1 Month', ow_3m: '3 Months', ow_6m: '6 Months', ow_1y: '1 Year', ow_all: 'All Time', ow_custom: 'Custom',
      lang_code: 'HING'
    },
    hi: {
      nav_home: 'होम', nav_counter: 'काउंटर', nav_reports: 'रिपोर्ट्स', nav_manual: 'मैनुअल',
      nav_settings: 'सेटिंग्स', nav_onboarding: 'दुकान सेटअप', nav_cta: 'काउंटर खोलें', theme_label: 'थीम',
      hero_title_html: 'बस बोलिए। आपका खाता <em>खुद लिख जाएगा।</em>',
      hero_sub: 'एक वाक्य में ग्राहक उधार, भुगतान और स्टॉक अपडेट करें — व्यस्त दुकानों के लिए।',
      hero_cta_primary: 'काउंटर खाता खोलें →', hero_cta_secondary: 'कैसे काम करता है',
      reel_s1: 'आराम से बोलें', reel_s2: 'खाता और स्टॉक अपडेट', reel_s3: 'ओनर वॉइस लॉक', reel_s4: 'व्हाट्सऐप रिमाइंडर भेजें',
      wave_text: 'वॉइस लेज़र  ✦  3-स्टेप आसान सेटअप  ✦  ओनर वॉइस लॉक  ✦  व्हाट्सऐप रिमाइंडर  ✦  तुरंत पर्ची  ✦  PDF व CSV रिपोर्ट  ✦  सरल स्टॉक ट्रैकिंग  ✦  ',
      deck_kicker: 'रोज़ के काम के लिए', deck_title: 'हर व्यस्त काउंटर की ज़रूरी चीज़ें।',
      d1_title: 'वॉइस लेज़र', d1_desc: 'बोलकर उधार जोड़ें, भुगतान दर्ज करें, या स्टॉक अपडेट करें।',
      d2_title: 'ओनर वॉइस लॉक', d2_desc: 'सुरक्षा टॉगल ताकि सिर्फ़ आपकी आवाज़ से एंट्री जुड़े।',
      d3_title: 'व्हाट्सऐप रिमाइंडर', d3_desc: 'सीधा व्हाट्सऐप पर विनम्र रिमाइंडर और रसीद भेजें।',
      how_kicker: '3 आसान चरण', how_title: 'मिनटों में तैयार, दिन भर सुकून।',
      step1_title: 'अपनी दुकान सेट करें', step1_desc: 'दुकान का नाम और UPI ID एक बार जोड़ें। साफ़ खाली खाते से शुरू करें।',
      step2_title: 'काउंटर पर बोलें', step2_desc: 'माइक दबाकर बिक्री बोलें। उधार और स्टॉक अपने आप अपडेट रहेंगे।',
      step3_title: 'शेयर और वसूली करें', step3_desc: 'व्हाट्सऐप रिमाइंडर भेजें, पर्ची फाड़कर चुकता करें, या रिपोर्ट निकालें।',
      faq_kicker: 'सवाल-जवाब', faq_title: 'सीधे, साफ़ जवाब।',
      st1_label: 'भारत भर में पड़ोस की दुकानें',
      st2_val: '3 स्टेप्स', st2_label: 'आसान दुकान सेटअप',
      st3_val: '3–12 माह', st3_label: 'तुरंत PDF व CSV स्टेटमेंट',
      fcta_title: 'अब जब सब समझ आ गया, चलिए शुरू करें।',
      fcta_sub: 'अभी साफ़ काउंटर खोलें, या एक मिनट में अपनी दुकान की जानकारी जोड़ें।',
      fcta_setup: 'दुकान सेट करें',
      btn_tutorial: '? गाइड',
      kpi_credit: 'कुल बकाया उधार', kpi_collected: 'आज की वसूली', kpi_low: 'कम स्टॉक अलर्ट',
      panel_customers: 'ग्राहक उधार खाता', panel_inventory: 'दुकान स्टॉक',
      btn_add_customer: '+ ग्राहक जोड़ें', btn_add_item: '+ आइटम जोड़ें',
      btn_open_both: 'दोनों साथ खोलें', btn_collapse_both: 'पैनल बंद करें',
      search_cust: 'ग्राहक, पता या फ़ोन खोजें…', search_ledger: 'एंट्री खोजें…',
      typed_ph: 'बोलें या लिखें…',
      mic_ready: 'माइक दबाकर बोलें…', mic_listening: 'सुन रहा हूँ… साफ़ बोलें', mic_processing: 'प्रोसेस हो रहा है…',
      cust_empty: 'अभी कोई ग्राहक नहीं है। उधार ट्रैक करने के लिए पहला ग्राहक जोड़ें।',
      stock_empty: 'अभी कोई आइटम नहीं है। स्टॉक ट्रैक करने के लिए आइटम जोड़ें।',
      btn_load_sample: 'सैंपल दुकान लोड करें',
      btn_add_credit: '+ उधार जोड़ें', btn_pay_share: 'भुगतान व शेयर',
      rep_title: 'रिपोर्ट्स और स्टेटमेंट',
      lbl_from: 'से', lbl_to: 'तक', btn_apply: 'लागू करें',
      rk_credit: 'कुल उधार दिया', rk_collected: 'कुल वसूला', rk_net: 'नेट बकाया',
      btn_export_csv: 'CSV एक्सपोर्ट', btn_export_pdf: 'प्रिंट / PDF सेव', btn_preview_receipt: 'पर्ची देखें',
      rep_empty: 'पहली एंट्री के बाद आपकी रिपोर्ट्स अपने आप दिखेंगी।',
      rtab_overview: 'ओवरव्यू', rtab_receipt: 'पर्ची प्रीव्यू', rtab_table: 'लेज़र टेबल',
      chart_title: 'उधार बनाम वसूली ट्रेंड', lg_credit: 'उधार', lg_collected: 'वसूली',
      top_cust_title: 'टॉप उधार ग्राहक', top_item_title: 'टॉप स्टॉक मूवमेंट',
      ticket_title: 'इंटरैक्टिव पर्ची', ticket_sub: 'नीचे की पर्ची खींचें या बटन दबाकर चुकता दर्ज करें।',
      ledger_db_title: 'लेज़र एंट्रीज़',
      man_kicker: 'ओनर गाइड', man_title: 'सरल 7-स्टेप दुकान प्लेबुक',
      man_sub: '2 मिनट में पढ़ें या 8-पेज PDF बुकलेट प्रिंट करें।',
      man_print: 'मैनुअल PDF प्रिंट / सेव', man_try: 'काउंटर खोलें →',
      man_progress_lbl: 'चेकलिस्ट प्रोग्रेस', tip_label: 'सुझाव',
      set_title: 'सेटिंग्स', set_sub: 'दुकान जानकारी, भाषा, थीम, वॉइस इंजन और बैकअप मैनेज करें।',
      set_open_wiz: 'सेटअप विज़र्ड खोलें',
      set_shop_h: 'दुकान प्रोफ़ाइल',
      lbl_shop: 'दुकान का नाम', lbl_owner: 'मालिक का नाम', lbl_phone: 'व्यापार फ़ोन',
      lbl_biz_type: 'दुकान का प्रकार', lbl_address: 'पता / लोकेशन', lbl_upi: 'मर्चेंट UPI ID',
      lbl_gst: 'GSTIN (वैकल्पिक)', lbl_pin_opt: 'सिक्योरिटी PIN (वैकल्पिक, 4–6 अंक)',
      set_app_h: 'थीम और भाषा', lbl_dark: 'डार्क मोड', lbl_lang: 'इंटरफ़ेस भाषा',
      lbl_voice_fb: 'वॉइस रीडबैक और चाइम',
      set_voice_h: 'वॉइस इंजन और स्पीच प्रोवाइडर',
      lbl_trigger: 'माइक मोड', trig_tap: 'टैप करें', trig_ptt: 'दबाकर रखें (PTT)',
      lbl_stt_lang: 'डिफ़ॉल्ट बोली भाषा', lbl_stt_mode: 'स्पीच इंजन प्रोवाइडर',
      mode_local: 'लोकल वेब स्पीच', mode_sarvam: 'Sarvam Saaras v4', mode_gemini: 'Gemini AI',
      lbl_persist_keys: 'कुंजियाँ ब्राउज़र में सेव करें (अन्यथा सिर्फ़ सेशन)',
      btn_save_provider: 'प्रोवाइडर सेव करें',
      set_lock_h: 'ओनर वॉइसप्रिंट लॉक और PIN',
      set_lock_sub: 'दूसरों की ग़लती से होने वाली एंट्री रोकने के लिए वैकल्पिक आवाज़ जाँच।',
      lbl_enable_lock: 'लॉक चालू करें',
      enroll_h: '1. अपनी आवाज़ रजिस्टर करें (3 छोटे सैंपल, ~2.6s)',
      enroll_tip: 'सामान्य आवाज़ में बोलें: “रमेश के दो सौ रुपये उधार लिखो और स्टॉक अपडेट करो।”',
      btn_record_sample: 'सैंपल रिकॉर्ड करें', btn_test_verify: 'लाइव जाँच करें',
      lbl_strictness: 'जाँच सख़्ती', lbl_pin_setup: '2. कन्फ़र्मेशन PIN ओवरराइड (4–6 अंक)',
      btn_save_pin: 'PIN सेव', btn_clear_pin: 'हटाएँ',
      set_data_h: 'डेटा प्रबंधन और बैकअप',
      btn_export_json: 'JSON बैकअप लें', btn_import_json: 'JSON अपलोड करें', btn_export_all_csv: 'CSV (पूरा इतिहास)',
      ob_kicker: 'दुकान सेटअप', ob_title: 'अपनी दुकान सेट करें',
      ob_note: 'दुकान का विवरण जोड़ें ताकि पर्ची, QR और PDF पर आपका नाम रहे। डेटा इसी डिवाइस पर निजी रहता है।',
      ob_save: 'सेव करें और काउंटर खोलें →', ob_skip: 'होम पर वापस',
      footer_tag: 'पड़ोस की व्यस्त दुकानों के लिए वॉइस लेज़र, पर्ची और व्हाट्सऐप रिमाइंडर।',
      advance: 'एडवांस', settled: 'चुकता', due: 'बकाया',
      lock_on: 'वॉइस लॉक: चालू', lock_off: 'वॉइस लॉक: बंद', lock_need_vp: 'वॉइस लॉक: रजिस्टर',
      recovery_rate: 'वसूली दर',
      no_data: 'इस अवधि में कोई डेटा नहीं है।', undo: 'अंडू', edit: 'बदलें', respeak: 'फिर बोलें',
      clear_vp: 'वॉइसप्रिंट हटाएँ', reset_demo: 'सारा डेटा रीसेट',
      full_shop_stmt: 'पूरी दुकान का स्टेटमेंट', all_types: 'सभी प्रकार', all_custs: 'सभी ग्राहक',
      type_credit: 'उधार', type_payment: 'जमा', type_stock: 'स्टॉक',
      tear_cta: 'चुकता करने के लिए फाड़ें →', tear_done: 'चुकता दर्ज हो गया!',
      tour_skip: 'छोड़ें', tour_back: 'पीछे', tour_next: 'आगे →', tour_done: 'हो गया',
      customers_unit: 'ग्राहक', items_unit: 'आइटम',
      not_understood: 'यह समझ नहीं आया। बोलकर या लिखकर फिर कोशिश करें।',
      which_prefix: 'कौनसे',
      ps_record_pay: '1. तुरंत भुगतान दर्ज करें',
      ps_qr_head: '2. UPI QR स्कैन कर भुगतान करें',
      ps_receipt_head: '3. इंटरैक्टिव पर्ची',
      ps_wa_head: '4. व्हाट्सऐप रिमाइंडर',
      ps_pdf_btn: 'ग्राहक PDF स्टेटमेंट डाउनलोड',
      ps_save_pay: 'भुगतान सेव',
      ps_send_wa: 'व्हाट्सऐप पर भेजें ↗',
      ps_copy_upi: 'UPI ID कॉपी',
      ps_copy_msg: 'मैसेज कॉपी',
      ow_this_month: 'इस महीने', ow_1m: '1 माह', ow_3m: '3 माह', ow_6m: '6 माह', ow_1y: '1 वर्ष', ow_all: 'सभी समय', ow_custom: 'कस्टम',
      lang_code: 'हिं'
    }
  };

  const FAQ_ITEMS = [
    {
      q: {
        en: 'Do I need any technical setup or monthly server fees?',
        hinglish: 'Kya koi technical setup ya monthly server charge lagta hai?',
        hi: 'क्या इसके लिए कोई तकनीकी सेटअप या सर्वर फ़ीस लगती है?'
      },
      a: {
        en: 'No. BolKhata opens straight in your browser and stores your ledger on this device. No sign-up wall, no backend server needed.',
        hinglish: 'Nahi. BolKhata seedha browser mein chalta hai aur aapka data isi device par save hota hai. Koi server ya login jhanjhat nahi.',
        hi: 'नहीं। BolKhata सीधे आपके ब्राउज़र में खुलता है और सारा डेटा इसी डिवाइस पर सेव रहता है।'
      }
    },
    {
      q: {
        en: 'How does the Owner Voice Lock protect my counter?',
        hinglish: 'Owner Voice Lock mere counter ko kaise bachata hai?',
        hi: 'ओनर वॉइस लॉक मेरे काउंटर की सुरक्षा कैसे करता है?'
      },
      a: {
        en: 'When switched on, it checks the speaker’s voice against 3 short samples you recorded to discourage accidental taps by others. For noisy shops, pair it with a 4–6 digit PIN.',
        hinglish: 'On karne par yeh aapki 3 recorded samples se awaaz milata hai taaki koi aur galti se entry na kare. Shor wali dukaan mein PIN saath mein rakhein.',
        hi: 'चालू रहने पर यह आपके 3 सैंपल से आवाज़ मिलाता है। शोर वाली दुकान में साथ में 4–6 अंकों का PIN रखें।'
      }
    },
    {
      q: {
        en: 'Where is my store data stored?',
        hinglish: 'Meri dukaan ka data kahan store hota hai?',
        hi: 'मेरी दुकान का डेटा कहाँ सेव होता है?'
      },
      a: {
        en: 'Everything stays privately in this browser’s local storage. Download a quick JSON backup from Settings whenever you switch phones or clear browser data.',
        hinglish: 'Sab kuch isi browser mein private rehta hai. Phone badalne se pehle Settings se ek JSON backup zaroor download kar lein.',
        hi: 'सब कुछ इसी ब्राउज़र में निजी रहता है। फ़ोन बदलने से पहले सेटिंग्स से JSON बैकअप डाउनलोड कर लें।'
      }
    },
    {
      q: {
        en: 'Can I share payment reminders and printable statements?',
        hinglish: 'Kya main payment reminders aur print statements share kar sakta hoon?',
        hi: 'क्या मैं पेमेंट रिमाइंडर और प्रिंट स्टेटमेंट शेयर कर सकता हूँ?'
      },
      a: {
        en: 'Yes. Open any customer to record a payment, show a scannable UPI QR code, send a ready WhatsApp reminder, or download a clean PDF statement.',
        hinglish: 'Haan. Kisi bhi customer ko kholkar payment darj karein, UPI QR dikhayein, WhatsApp reminder bhejein, ya PDF statement download karein.',
        hi: 'हाँ। किसी भी ग्राहक को खोलकर भुगतान दर्ज करें, UPI QR दिखाएँ, व्हाट्सऐप रिमाइंडर भेजें, या PDF स्टेटमेंट निकालें।'
      }
    }
  ];

  const TOUR_STEPS = [
    {
      sel: '#tourStoreStrip',
      title: { en: 'Your Store Name', hinglish: 'Aapki Dukaan ka Naam', hi: 'आपकी दुकान का नाम' },
      desc: { en: 'Tap your store name right here anytime to edit it inline. No need to dig through menus.', hinglish: 'Apni dukaan ka naam yahin tap karke seedha badal sakte hain.', hi: 'अपनी दुकान का नाम यहीं टैप करके तुरंत बदल सकते हैं।' }
    },
    {
      sel: '#tourKpis',
      title: { en: '3 Live Summary Tiles', hinglish: '3 Live Summary Tiles', hi: '3 लाइव सारांश कार्ड' },
      desc: { en: 'Glance at Total Credit Due, Collected Today, and Low Stock Alerts the moment you open the counter.', hinglish: 'Total Credit Due, Aaj ki Vasooli aur Low Stock Alerts ek nazar mein dekhein.', hi: 'कुल बकाया, आज की वसूली और कम स्टॉक एक नज़र में देखें।' }
    },
    {
      sel: '#tourPanels',
      title: { en: 'Ledger & Inventory Bars', hinglish: 'Ledger aur Stock Bars', hi: 'खाता और स्टॉक पैनल' },
      desc: { en: 'Both start neatly folded. Tap one bar to open it while the other closes, or open both side by side.', hinglish: 'Dono band shuru hote hain. Ek kholein ya neeche button se dono saath dekhein.', hi: 'दोनों साफ़ बंद रहते हैं। एक बार खोलें या दोनों साथ देखने के लिए नीचे क्लिक करें।' }
    },
    {
      sel: '#creditPanel',
      title: { en: 'Swipe Left & Quick Share', hinglish: 'Baayein Swipe aur Share', hi: 'बाएँ स्वाइप और शेयर' },
      desc: { en: 'Swipe any customer row left for WhatsApp & Delete. Tap to add credit or open Payment, UPI QR & Receipt.', hinglish: 'Kisi bhi customer ko baayein swipe karke WhatsApp/Delete karein, ya tap karke Payment & Share kholein.', hi: 'किसी भी ग्राहक को बाएँ स्वाइप कर व्हाट्सऐप/डिलीट करें, या टैप करके भुगतान व शेयर खोलें।' }
    },
    {
      sel: '#voicePill',
      title: { en: 'Voice Mic Pill', hinglish: 'Voice Mic Pill', hi: 'वॉइस माइक बटन' },
      desc: { en: 'Tap the mic and speak naturally (or type next to it) to log sales, payments, and stock updates.', hinglish: 'Mic dabakar aaram se bolein (ya type karein) aur turant entry darj karein.', hi: 'माइक दबाकर स्वाभाविक रूप से बोलें (या बगल में लिखें) और तुरंत एंट्री दर्ज करें।' }
    }
  ];

  /* ═══════════ STATE STORE (EMPTY SLATE DEFAULT!) ═══════════ */
  function getEmptySeed() {
    if (window.BolKhataDemo && typeof BolKhataDemo.emptySeed === 'function') {
      return BolKhataDemo.emptySeed();
    }
    return {
      c: [], i: [], l: [], lang: 'en',
      set: {
        shop: 'My Store', owner: '', phone: '', loc: '', address: '', gst: '', upi: '', pin: '',
        voice: true, voiceLock: false, theme: 'light', sttMode: 'local',
        key: '', sarvamKey: '', businessType: 'General Store', onboardingDone: false
      }
    };
  }

  function loadState() {
    const empty = getEmptySeed();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.c) || !Array.isArray(parsed.i) || !Array.isArray(parsed.l)) {
        return empty;
      }
      const validLang = ['en', 'hinglish', 'hi'].includes(parsed.lang) ? parsed.lang : 'en';
      return {
        c: parsed.c,
        i: parsed.i,
        l: parsed.l,
        lang: validLang,
        set: Object.assign({}, empty.set, parsed.set || {})
      };
    } catch {
      return empty;
    }
  }

  let state = loadState();
  let sopDone = {};
  try { sopDone = JSON.parse(localStorage.getItem(SOP_KEY) || '{}') || {}; } catch { sopDone = {}; }

  const ui = {
    route: 'home',
    openPanel: null,        // null | 'credit' | 'stock' (both minimized by default!)
    sideBySide: false,
    reportPeriod: '3m',
    reportTab: 'overview',
    customRange: null,
    openCustId: null,
    flashIds: new Set(),
    ticketCustId: null,
    ticketTorn: false,
    enrollSamples: [],
    undoSnapshot: null,
    toastTimer: null,
    toastFuseAnim: null,
    toastRemainingMs: 0,
    toastStartTs: 0,
    toastPaused: false,
    chartPoints: [],
    reelScene: 0,
    reelPaused: false,
    reelTimer: null,
    waveRaf: 0,
    waveOffset: 0,
    wheelRaf: 0,
    wheelCur: 2,
    wheelTarget: 2,
    tourIdx: 0,
    tourActive: false
  };

  function t(key) {
    const dict = I18N[state.lang] || I18N.en;
    return dict[key] || I18N.en[key] || key;
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
    if (window.VoiceEngine) VoiceEngine.setContext({ customers: state.c, items: state.i, uiLang: state.lang });
  }

  function saveSop() {
    try { localStorage.setItem(SOP_KEY, JSON.stringify(sopDone)); } catch {}
  }

  function snapshot() {
    return JSON.stringify({
      c: state.c, i: state.i, l: state.l,
      recent: window.Parser ? Parser.recent.slice() : []
    });
  }

  function restoreSnapshot(snapStr) {
    if (!snapStr) return;
    try {
      const s = JSON.parse(snapStr);
      state.c = s.c; state.i = s.i; state.l = s.l;
      if (window.Parser && Array.isArray(s.recent)) {
        Parser.recent.length = 0;
        s.recent.forEach(x => Parser.recent.push(x));
      }
      saveState();
      renderCounter();
      if (ui.route === 'reports') renderReports();
    } catch {}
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
      osc.frequency.setValueAtTime(type === 'ok' ? 523.25 : 300, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'ok' ? 659.25 : 210, now + 0.11);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.21);
      setTimeout(() => ctx.close().catch(() => {}), 300);
    } catch {}
  }

  function speak(text) {
    if (!state.set.voice || !text || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = state.lang === 'hi' ? 'hi-IN' : 'en-IN';
      u.rate = 1.03;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  /* ═══════════ SHARED REACT BITS HELPERS ═══════════ */
  function syncRubberSegment(segEl, activeBtn) {
    if (!segEl) return;
    const thumb = segEl.querySelector('.rs__thumb');
    const btn = activeBtn || segEl.querySelector('[aria-selected="true"], [aria-pressed="true"]');
    if (!thumb || !btn) return;
    if (btn.offsetWidth > 0) {
      thumb.style.width = `${btn.offsetWidth}px`;
      thumb.style.transform = `translateX(${btn.offsetLeft}px)`;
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

  function renderContextMeter(container, { pct, title, subtitle, breakdown = [] }) {
    if (!container) return;
    const wasOpen = container.classList.contains('open');
    const clamped = Math.max(0, Math.min(100, Math.round(pct || 0)));
    const count = 32;
    const filled = Math.round((clamped / 100) * count);
    const colActive = document.documentElement.dataset.theme === 'dark' ? '#108A72' : '#034F46';
    const colTrack = document.documentElement.dataset.theme === 'dark' ? 'rgba(244,243,238,0.12)' : 'rgba(23,32,28,0.1)';
    let lines = '';
    for (let i = 0; i < count; i++) {
      const ang = (360 * i) / count;
      lines += `<line x1="40" y1="6" x2="40" y2="14" stroke="${i < filled ? colActive : colTrack}" stroke-width="3" stroke-linecap="round" transform="rotate(${ang} 40 40)"/>`;
    }
    const rowsHtml = breakdown.map(b => `
      <div class="cm__row">
        <span><i class="cm__swatch" style="background:${esc(b.color)}"></i>${esc(b.label)}</span>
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
        <div class="cm__clip"><div class="cm__list">${rowsHtml}</div></div>
      </div>
    `;
    const btn = $('.cm__toggle', container);
    if (btn) btn.addEventListener('click', () => {
      const next = !container.classList.contains('open');
      container.classList.toggle('open', next);
      btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    });
  }

  function createFuseButton({ label, armLabel, doneLabel, duration = 3800, onCommit }) {
    const wrap = document.createElement('span');
    wrap.className = 'fuse-btn';
    wrap.dataset.phase = 'idle';
    wrap.innerHTML = `
      <button type="button" class="fuse-btn__face fuse-btn__idle">${esc(label)}</button>
      <button type="button" class="fuse-btn__face fuse-btn__undo"><span>${esc(armLabel)}</span><span class="fuse-btn__bar"></span></button>
      <span class="fuse-btn__face fuse-btn__settled" aria-live="polite">${esc(doneLabel)}</span>
    `;
    const idleBtn = $('.fuse-btn__idle', wrap);
    const undoBtn = $('.fuse-btn__undo', wrap);
    const bar = $('.fuse-btn__bar', wrap);
    let anim = null;
    function cancelFuse() { if (anim) { anim.cancel(); anim = null; } wrap.dataset.phase = 'idle'; idleBtn.focus(); }
    idleBtn.addEventListener('click', () => {
      wrap.dataset.phase = 'armed';
      if (typeof bar.animate === 'function' && !REDUCED_MOTION) {
        anim = bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration, easing: 'linear', fill: 'forwards' });
        anim.onfinish = () => {
          if (wrap.dataset.phase !== 'armed') return;
          wrap.dataset.phase = 'settled'; anim = null;
          if (onCommit) onCommit();
          setTimeout(() => { wrap.dataset.phase = 'idle'; }, 1600);
        };
      } else {
        const tm = setTimeout(() => {
          if (wrap.dataset.phase !== 'armed') return;
          wrap.dataset.phase = 'settled';
          if (onCommit) onCommit();
          setTimeout(() => { wrap.dataset.phase = 'idle'; }, 1600);
        }, duration);
        anim = { cancel: () => clearTimeout(tm), pause: () => {}, play: () => {} };
      }
      undoBtn.focus();
    });
    undoBtn.addEventListener('click', cancelFuse);
    wrap.addEventListener('pointerenter', () => { if (anim && wrap.dataset.phase === 'armed') anim.pause?.(); });
    wrap.addEventListener('pointerleave', () => { if (anim && wrap.dataset.phase === 'armed') anim.play?.(); });
    return wrap;
  }

  function animateCount(el, target, { format = 'int' } = {}) {
    if (!el) return;
    if (REDUCED_MOTION) { el.textContent = format === 'inr' ? fmtInr(target) : String(Math.round(target)); return; }
    const prev = Number(el.dataset.curVal || 0);
    el.dataset.curVal = String(target);
    const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / 400);
      const v = prev + (target - prev) * (1 - Math.pow(1 - p, 3));
      el.textContent = format === 'inr' ? fmtInr(v) : String(Math.round(v));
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

  /* ═══════════ THEME & 3-WAY LANGUAGE ═══════════ */
  function applyTheme() {
    const dark = state.set.theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const icon = $('#themeIcon'); if (icon) icon.textContent = dark ? '☀️' : '🌙';
    const tg = $('#tgTheme'); if (tg) tg.checked = dark;
    const sb = $('#sideThemeBtn');
    if (sb) sb.innerHTML = `${dark ? '☀️' : '🌙'} <span>${esc(t('theme_label'))}</span>`;
    if (ui.route === 'reports') {
      drawReportsChart();
      renderReports();
    }
  }

  function toggleTheme() {
    state.set.theme = state.set.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyTheme();
  }

  function cycleLang() {
    const order = ['en', 'hinglish', 'hi'];
    const next = order[(order.indexOf(state.lang) + 1) % order.length];
    setLang(next);
  }

  function setLang(lang) {
    state.lang = ['en', 'hinglish', 'hi'].includes(lang) ? lang : 'en';
    saveState();
    applyLang();
  }

  function applyLang() {
    document.documentElement.lang = state.lang === 'hi' ? 'hi' : 'en';
    $$('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    const ht = $('#heroTitle'); if (ht) ht.innerHTML = t('hero_title_html');
    const cs = $('#custSearch'); if (cs) cs.placeholder = t('search_cust');
    const ls = $('#ledgerSearch'); if (ls) ls.placeholder = t('search_ledger');
    const ti = $('#typedInput'); if (ti) ti.placeholder = t('typed_ph');
    const lb = $('#langBtn'); if (lb) lb.textContent = t('lang_code');
    const slb = $('#sideLangBtn'); if (slb) slb.textContent = t('lang_code');
    const trLine = $('#transcriptLine');
    if (trLine && (!window.VoiceEngine || VoiceEngine.getState() === 'idle')) trLine.textContent = t('mic_ready');

    // Sync wave text loop
    const wtp = $('#waveTextPath');
    if (wtp) {
      const txt = t('wave_text');
      wtp.textContent = txt + txt + txt;
    }

    // Sync filter dropdown labels
    const lt = $('#ledgerTypeSel');
    if (lt) {
      const cur = lt.value;
      lt.innerHTML = `
        <option value="">${esc(t('all_types'))}</option>
        <option value="udhaar">${esc(t('type_credit'))}</option>
        <option value="jama">${esc(t('type_payment'))}</option>
        <option value="stock">${esc(t('type_stock'))}</option>
      `;
      lt.value = cur;
    }

    setSegmentActive('langSeg', 'data-lang', state.lang);
    renderFaq();
    updateLockPill();
    renderCounter();
    if (ui.route === 'reports') renderReports();
    if (ui.route === 'manual') renderManual();
    if (ui.route === 'settings') renderSettings();
    requestAnimationFrame(() => $$('.rs').forEach(seg => syncRubberSegment(seg)));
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
    if (push && location.hash !== `#${target}`) { location.hash = `#${target}`; return; }
    ui.route = target;
    closeDrawer();
    endTour(false);

    $$('.view').forEach(v => v.classList.toggle('active', v.id === `v-${target}`));
    $$('[data-route]').forEach(el => {
      if (el.classList.contains('nl') || el.classList.contains('si')) {
        el.classList.toggle('active', el.getAttribute('data-route') === target);
      }
    });

    const isCounter = target === 'counter';
    document.body.classList.toggle('has-dock', isCounter);
    const dock = $('#dock'); if (dock) dock.hidden = !isCounter;

    if (target === 'home') {
      startReel();
      startWaveLoop();
      updateScrollEffects();
    } else {
      stopReel();
      stopWaveLoop();
    }

    window.scrollTo({ top: 0, behavior: 'auto' });

    if (target === 'counter') {
      renderCounter();
      if (!localStorage.getItem(TOUR_SEEN_KEY)) {
        setTimeout(() => startTour(), 320);
      }
    }
    if (target === 'reports') renderReports();
    if (target === 'manual') renderManual();
    if (target === 'settings') renderSettings();
    if (target === 'onboarding') renderOnboarding();

    requestAnimationFrame(() => $$('.rs').forEach(seg => syncRubberSegment(seg)));
  }

  /* ═══════════ DRAWER & MODAL ═══════════ */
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

  function openModal(html, { drawer = false, onClose = null } = {}) {
    const modal = $('#modal');
    const sheet = $('#modalSheet');
    sheet.className = 'sheet' + (drawer ? ' drawer' : '');
    sheet.innerHTML = html;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modal._onClose = onClose;
    const focusEl = sheet.querySelector('input, button, select');
    if (focusEl) setTimeout(() => focusEl.focus(), 30);
    return sheet;
  }

  function closeModal() {
    const modal = $('#modal');
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (typeof modal._onClose === 'function') {
      const cb = modal._onClose; modal._onClose = null; cb();
    }
  }

  /* ═══════════ HOME: 4-SCENE REEL, WAVE LOOP, SCROLL REVEAL, FAQ ═══════════ */
  function setReelScene(idx) {
    ui.reelScene = (idx + 4) % 4;
    $$('.reel__scene').forEach((s, i) => s.classList.toggle('is-active', i === ui.reelScene));
    $$('.reel__pill').forEach((p, i) => {
      p.classList.remove('is-active', 'is-done');
      if (i < ui.reelScene) p.classList.add('is-done');
      else if (i === ui.reelScene) {
        // force animation restart
        void p.offsetWidth;
        p.classList.add('is-active');
      }
    });
  }

  function startReel() {
    stopReel();
    if (REDUCED_MOTION) { setReelScene(0); return; }
    if (ui.reelPaused) return;
    setReelScene(ui.reelScene);
    ui.reelTimer = setInterval(() => {
      if (!ui.reelPaused && ui.route === 'home') setReelScene(ui.reelScene + 1);
    }, 3600);
  }

  function stopReel() {
    if (ui.reelTimer) { clearInterval(ui.reelTimer); ui.reelTimer = null; }
  }

  function startWaveLoop() {
    if (ui.waveRaf || REDUCED_MOTION) return;
    const wtp = $('#waveTextPath');
    if (!wtp) return;
    const waveWrap = $('.wave-loop');
    let hovered = false;
    if (waveWrap && !waveWrap._bound) {
      waveWrap._bound = true;
      waveWrap.addEventListener('pointerenter', () => { hovered = true; });
      waveWrap.addEventListener('pointerleave', () => { hovered = false; });
    }
    let last = performance.now();
    function tick(now) {
      if (ui.route !== 'home') { ui.waveRaf = 0; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!hovered) {
        ui.waveOffset = (ui.waveOffset - dt * 2.2) % 33.33;
        wtp.setAttribute('startOffset', `${ui.waveOffset.toFixed(2)}%`);
      }
      ui.waveRaf = requestAnimationFrame(tick);
    }
    ui.waveRaf = requestAnimationFrame(tick);
  }

  function stopWaveLoop() {
    if (ui.waveRaf) { cancelAnimationFrame(ui.waveRaf); ui.waveRaf = 0; }
  }

  function initScrollReveal() {
    if (typeof IntersectionObserver !== 'function' || REDUCED_MOTION) {
      $$('.reveal').forEach(el => el.classList.add('in-view'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('in-view');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.14 });
    $$('.reveal').forEach(el => io.observe(el));
  }

  function updateScrollEffects() {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(100, (window.scrollY / max) * 100));
    const bar = $('#scrollProgress');
    if (bar) bar.style.width = `${pct.toFixed(1)}%`;

    const flow = $('#how-it-works');
    const fill = $('#flowFill');
    if (flow && fill && ui.route === 'home') {
      const r = flow.getBoundingClientRect();
      const prog = Math.max(0, Math.min(1, (window.innerHeight * 0.78 - r.top) / Math.max(180, r.height * 0.9)));
      fill.style.width = `${Math.round(prog * 100)}%`;
    }
  }

  function renderFaq() {
    const wrap = $('#faqList');
    if (!wrap) return;
    wrap.innerHTML = FAQ_ITEMS.map((item, idx) => `
      <div class="faq-item reveal-item${idx === 0 ? ' open' : ''}">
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

  /* ═══════════ COUNTER PAGE (COLLAPSIBLE, WATERMARKED, INLINE EDIT) ═══════════ */
  function updateLockPill() {
    const dot = $('#lockStatusDot');
    const txt = $('#lockStatusText');
    if (!dot || !txt || !window.VoiceEngine) return;
    const enabled = VoiceEngine.isLockEnabled();
    const hasVp = VoiceEngine.hasVoiceprint();
    dot.classList.toggle('on', enabled && hasVp);
    txt.textContent = enabled && hasVp ? t('lock_on') : (enabled && !hasVp ? t('lock_need_vp') : t('lock_off'));
  }

  function syncCounterPanelsLayout() {
    const grid = $('#tourPanels');
    const cpCred = $('#creditPanel');
    const cpStk = $('#stockPanel');
    const btn = $('#toggleBothPanelsBtn');
    if (!grid || !cpCred || !cpStk) return;

    if (ui.sideBySide) {
      grid.dataset.layout = 'side-by-side';
      cpCred.classList.add('is-open');
      cpStk.classList.add('is-open');
      if (btn) btn.textContent = t('btn_collapse_both');
    } else {
      grid.dataset.layout = 'accordion';
      cpCred.classList.toggle('is-open', ui.openPanel === 'credit');
      cpStk.classList.toggle('is-open', ui.openPanel === 'stock');
      if (btn) btn.textContent = t('btn_open_both');
    }
    $('[data-cp="credit"]', cpCred)?.setAttribute('aria-expanded', cpCred.classList.contains('is-open') ? 'true' : 'false');
    $('[data-cp="stock"]', cpStk)?.setAttribute('aria-expanded', cpStk.classList.contains('is-open') ? 'true' : 'false');
  }

  function renderCounter() {
    const nameEl = $('#counterShopName');
    if (nameEl) nameEl.textContent = state.set.shop || 'My Store';
    updateLockPill();

    const totalCredit = state.c.reduce((s, c) => s + Math.max(0, Number(c.bal) || 0), 0);
    const todayStr = new Date().toDateString();
    const todayCollected = state.l.reduce((s, e) => (e.type === 'jama' && new Date(e.t).toDateString() === todayStr) ? s + (Number(e.amt) || 0) : s, 0);
    const lowCount = state.i.filter(it => Number(it.stock) <= Number(it.low)).length;

    animateCount($('#kCredit'), totalCredit, { format: 'inr' });
    animateCount($('#kCollected'), todayCollected, { format: 'inr' });
    animateCount($('#kLow'), lowCount);

    const cb = $('#custCountBadge'); if (cb) cb.textContent = `${state.c.length} ${t('customers_unit')}`;
    const ib = $('#itemCountBadge'); if (ib) ib.textContent = `${state.i.length} ${t('items_unit')}`;

    syncCounterPanelsLayout();
    renderCustomerList();
    renderInventoryList();
    renderDemoChips();
  }

  function renderCustomerList() {
    const wrap = $('#custList');
    if (!wrap) return;
    if (!state.c.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <div class="empty-ico" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M16 11h6"/></svg>
          </div>
          <p>${esc(t('cust_empty'))}</p>
          <div class="empty-acts">
            <button type="button" class="pill pill-sm cta" id="emptyAddCustBtn">${esc(t('btn_add_customer'))}</button>
            <button type="button" class="quiet-link" data-load-sample>${esc(t('btn_load_sample'))}</button>
          </div>
        </div>
      `;
      $('#emptyAddCustBtn', wrap)?.addEventListener('click', () => openNewCustomerDrawer());
      return;
    }

    const q = ($('#custSearch')?.value || '').trim().toLowerCase();
    const list = state.c
      .filter(c => !q || `${c.name} ${c.tag || ''} ${c.phone || ''}`.toLowerCase().includes(q))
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
        .sort((a, b) => b.t - a.t).slice(0, 6);

      const histHtml = hist.length ? hist.map(e => `
        <div class="hist-row">
          <div>
            <strong>${e.type === 'udhaar' ? '+' : '−'}${esc(fmtInr(e.amt))}</strong>
            <span class="mut"> · ${esc(e.note || (e.type === 'udhaar' ? t('type_credit') : t('type_payment')))}</span>
            <small>${esc(fmtDate(e.t))} · ${esc(fmtTime(e.t))}</small>
          </div>
          <span class="src-pill src-${esc(e.src || 'demo')}">${esc(e.src || 'demo')}</span>
        </div>
      `).join('') : `<small>${esc(t('no_data'))}</small>`;

      return `
        <div class="sr${isOpen ? ' open' : ''}${isFlash ? ' flash' : ''}" data-cid="${esc(c.id)}">
          <div class="sr__clip">
            <div class="sr__rail" aria-label="Row actions">
              <button type="button" class="sr__act sr__act--wa" data-act="wa" data-cid="${esc(c.id)}">WhatsApp</button>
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
                  <button type="button" class="pill pill-sm pill-soft" data-act="credit" data-cid="${esc(c.id)}">${esc(t('btn_add_credit'))}</button>
                  <button type="button" class="pill pill-sm cta" data-act="payshare" data-cid="${esc(c.id)}">${esc(t('btn_pay_share'))}</button>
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
    const RAIL_W = 152; // 2 buttons × 76px (WhatsApp + Delete)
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
      function setX(x) { surface.style.transform = `translateX(${x}px)`; }
      function snapClose() { opened = false; row.classList.remove('swiped'); surface.style.transform = ''; }
      function snapOpen() { closeAllSwiped(row); opened = true; row.classList.add('swiped'); setX(-RAIL_W); }

      surface.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        startX = e.clientX; startY = e.clientY; curX = opened ? -RAIL_W : 0; dragging = true; decided = false;
      });
      surface.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = e.clientX - startX; const dy = e.clientY - startY;
        if (!decided) {
          if (Math.hypot(dx, dy) < 10) return;
          if (Math.abs(dy) > Math.abs(dx)) { dragging = false; row.classList.remove('dragging'); return; }
          decided = true; closeAllSwiped(row); row.classList.add('dragging');
          surface.setPointerCapture?.(e.pointerId);
        }
        let next = curX + dx;
        if (next > 0) next = (next * 22) / (22 + Math.abs(next));
        if (next < -RAIL_W) {
          const over = -next - RAIL_W;
          next = -RAIL_W - (over * 52 * 0.5) / (52 + 0.5 * over);
        }
        setX(next); row.dataset.moved = '1';
      });
      function endDrag(e) {
        if (!dragging) return;
        dragging = false; row.classList.remove('dragging');
        if (!decided) return;
        if (curX + (e.clientX - startX) < -RAIL_W * 0.42) snapOpen(); else snapClose();
        setTimeout(() => { delete row.dataset.moved; }, 80);
      }
      surface.addEventListener('pointerup', endDrag);
      surface.addEventListener('pointercancel', endDrag);
      surface.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); snapOpen(); }
        else if (e.key === 'ArrowRight' || e.key === 'Escape') snapClose();
        else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault(); closeAllSwiped();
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
      if (act === 'credit') openAmountModal({ customer: cust, intent: 'add_udhaar' });
      else if (act === 'payshare' || act === 'wa') openPaymentShareModal(cust);
      else if (act === 'del') deleteCustomerWithUndo(cust, row);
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
    if (!state.i.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <div class="empty-ico" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>
          </div>
          <p>${esc(t('stock_empty'))}</p>
          <div class="empty-acts">
            <button type="button" class="pill pill-sm cta" id="emptyAddItemBtn">${esc(t('btn_add_item'))}</button>
            <button type="button" class="quiet-link" data-load-sample>${esc(t('btn_load_sample'))}</button>
          </div>
        </div>
      `;
      $('#emptyAddItemBtn', wrap)?.addEventListener('click', () => openNewItemDrawer());
      return;
    }

    wrap.innerHTML = state.i.map(it => {
      const stock = Number(it.stock) || 0;
      const low = Number(it.low) || 5;
      const maxS = Math.max(Number(it.maxStock) || low * 4, stock, 1);
      const pct = Math.max(3, Math.min(100, Math.round((stock / maxS) * 100)));
      const isLow = stock <= low;
      return `
        <div class="item-row${isLow ? ' low' : ''}${ui.flashIds.has(it.id) ? ' flash' : ''}" data-iid="${esc(it.id)}">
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
          <div class="stock-bar"><i style="width:${pct}%"></i></div>
          <div class="item-foot">
            <small class="mono">${pct}% of ${maxS} ${esc(it.unit)}</small>
            <div class="qty-btns">
              <button type="button" class="qbtn" data-qact="-1" data-iid="${esc(it.id)}">−1</button>
              <button type="button" class="qbtn" data-qact="1" data-iid="${esc(it.id)}">+1</button>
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
        applyStockChange(it, delta, 1, 'manual', 'Quick restock');
        showToast(`Restocked +${delta} ${it.unit} ${it.name}`, { snap });
      } else {
        const d = Number(btn.dataset.qact);
        applyStockChange(it, Math.abs(d), d > 0 ? 1 : -1, 'manual', d > 0 ? 'Manual +1' : 'Manual −1');
        showToast(`${d > 0 ? '+' : '−'}1 ${it.unit} ${it.name}`, { snap });
      }
      saveState(); flashEntity(it.id); renderCounter();
    };
  }

  function renderDemoChips() {
    const wrap = $('#demoChips');
    if (!wrap || !window.BolKhataDemo) return;
    // Show sample command chips ONLY when sample/existing customers are present (keeps empty state pure!)
    if (!state.c.length && !state.i.length) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      return;
    }
    const chipsByLang = BolKhataDemo.DEMO_CHIPS_BY_LANG;
    const list = (chipsByLang && (chipsByLang[state.lang] || chipsByLang.en)) || BolKhataDemo.DEMO_CHIPS || [];
    wrap.hidden = !list.length;
    wrap.innerHTML = list.map(ch =>
      `<button type="button" class="pill pill-sm pill-soft" data-cmd="${esc(ch.cmd)}">${esc(ch.label)}</button>`
    ).join('');
    wrap.onclick = e => {
      const btn = e.target.closest('[data-cmd]');
      if (!btn) return;
      $('#transcriptLine').textContent = `“${btn.dataset.cmd}”`;
      runCommand(btn.dataset.cmd, { source: 'demo' });
    };
  }

  function flashEntity(id) {
    ui.flashIds.add(id);
    setTimeout(() => { ui.flashIds.delete(id); }, 1400);
  }

  /* ═══════════ SPOTLIGHT GUIDED TUTORIAL ═══════════ */
  function startTour() {
    if (ui.route !== 'counter') return;
    ui.tourIdx = 0;
    ui.tourActive = true;
    $('#spotlightTour').hidden = false;
    positionTourStep();
  }

  function endTour(markSeen = true) {
    ui.tourActive = false;
    const el = $('#spotlightTour');
    if (el) el.hidden = true;
    if (markSeen) {
      try { localStorage.setItem(TOUR_SEEN_KEY, '1'); } catch {}
    }
  }

  function positionTourStep() {
    if (!ui.tourActive) return;
    const step = TOUR_STEPS[ui.tourIdx];
    const target = $(step.sel);
    const ring = $('#tourRing');
    const card = $('#tourCard');
    if (!target || !ring || !card) return;

    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      if (!ui.tourActive) return;
      const r = target.getBoundingClientRect();
      const pad = 8;
      const top = Math.max(8, r.top - pad);
      const left = Math.max(8, r.left - pad);
      const width = Math.min(window.innerWidth - 16, r.width + pad * 2);
      const height = Math.min(window.innerHeight - 16, r.height + pad * 2);
      ring.style.top = `${top}px`;
      ring.style.left = `${left}px`;
      ring.style.width = `${width}px`;
      ring.style.height = `${height}px`;

      $('#tourStepBadge').textContent = `${ui.tourIdx + 1} / ${TOUR_STEPS.length}`;
      $('#tourTitle').textContent = step.title[state.lang] || step.title.en;
      $('#tourDesc').textContent = step.desc[state.lang] || step.desc.en;
      $('#tourPrevBtn').disabled = ui.tourIdx === 0;
      $('#tourNextBtn').textContent = ui.tourIdx === TOUR_STEPS.length - 1 ? t('tour_done') : t('tour_next');

      const cw = Math.min(330, window.innerWidth - 24);
      const ch = card.offsetHeight || 180;
      let cTop = top + height + 16;
      if (cTop + ch > window.innerHeight - 12) cTop = Math.max(12, top - ch - 16);
      let cLeft = Math.min(window.innerWidth - cw - 12, Math.max(12, left));
      card.style.top = `${cTop}px`;
      card.style.left = `${cLeft}px`;
    }, 180);
  }

  /* ═══════════ LEDGER MUTATIONS & SAFEGUARDS ═══════════ */
  function applyCustomerTx(cust, type, amount, note, src = 'voice') {
    const amt = Math.round(Number(amount) * 100) / 100;
    cust.bal = Math.round(((Number(cust.bal) || 0) + (type === 'udhaar' ? amt : -amt)) * 100) / 100;
    cust.ln = note || (type === 'udhaar' ? t('type_credit') : t('type_payment'));
    cust.lt = Date.now();
    state.l.unshift({
      id: uid('l'), t: Date.now(), c: cust.name, cid: cust.id, type,
      item: null, itemName: null, q: null, unit: null, note: cust.ln, amt, src, verified: true
    });
    flashEntity(cust.id);
  }

  function applyStockChange(item, qty, dir, src = 'voice', note = '') {
    const q = Math.round(Number(qty) * 100) / 100;
    const prev = Number(item.stock) || 0;
    const isIn = isStockIn(dir);
    item.stock = isIn ? Math.round((prev + q) * 100) / 100 : Math.max(0, Math.round((prev - q) * 100) / 100);
    state.l.unshift({
      id: uid('l'), t: Date.now(), c: '', cid: null, type: 'stock',
      item: item.id, itemName: item.name, q, dir: isIn ? 1 : -1, unit: item.unit,
      note: note || `${isIn ? 'Added' : 'Removed'} ${q} ${item.unit}`,
      amt: item.price ? Math.round(q * item.price) : 0, src, verified: true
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

    if (!parsed.length) {
      playChime('err');
      showToast(t('not_understood'), { allowEdit: false });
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
          const msg = summaries.join(' · ');
          playChime('ok');
          speak(msg);
          showToast(msg, { snap, allowEdit: true, onEdit: () => openEditLastModal(clean) });
        }
        return;
      }

      const act = queue.shift();

      if (act.intent === 'send_reminder') {
        resolveCustomer(act, cust => {
          openPaymentShareModal(cust);
          summaries.push(`Opened reminder for ${cust.name}`);
          processNext();
        }, processNext);
        return;
      }
      if (act.intent === 'check_history') {
        resolveCustomer(act, cust => {
          ui.openPanel = 'credit';
          ui.openCustId = cust.id;
          flashEntity(cust.id);
          summaries.push(`${cust.name}: ${fmtBalance(cust.bal).text}`);
          processNext();
        }, processNext);
        return;
      }
      if (act.intent === 'add_stock' || act.intent === 'deduct_stock') {
        const q = act.qty != null ? act.qty : 1;
        const dir = act.intent === 'add_stock' ? 1 : -1;
        if (act.item) {
          const key = `stk:${act.item.id}:${dir}:${q}`;
          if (Parser.dup(key)) {
            openDupGuardModal(`${dir > 0 ? '+' : '−'}${q} ${act.item.unit} ${act.item.name}`, () => {
              Parser.mark(key); applyStockChange(act.item, q, dir, source, act.rawClause);
              summaries.push(`${act.item.name} ${dir > 0 ? '+' : '−'}${q} ${act.item.unit}`);
              processNext();
            }, processNext);
            return;
          }
          Parser.mark(key); applyStockChange(act.item, q, dir, source, act.rawClause);
          summaries.push(`${act.item.name} ${dir > 0 ? '+' : '−'}${q} ${act.item.unit}`);
          processNext();
        } else {
          openNewItemDrawer(act.newItem || '', q, dir, created => {
            if (created) summaries.push(`Added ${created.name}`);
            processNext();
          });
        }
        return;
      }
      if (act.intent === 'add_udhaar' || act.intent === 'record_payment') {
        const type = act.intent === 'add_udhaar' ? 'udhaar' : 'jama';
        resolveCustomer(act, cust => {
          function commitAmt(amount) {
            const key = `${type}:${cust.id}:${amount}`;
            if (Parser.dup(key)) {
              openDupGuardModal(`${cust.name} ${type === 'udhaar' ? t('type_credit') : t('type_payment')} ${fmtInr(amount)}`, () => {
                Parser.mark(key); applyCustomerTx(cust, type, amount, act.rawClause, source);
                summaries.push(`${cust.name} ${type === 'udhaar' ? '+' : '−'}${fmtInr(amount)}`);
                processNext();
              }, processNext);
              return;
            }
            Parser.mark(key); applyCustomerTx(cust, type, amount, act.rawClause, source);
            summaries.push(`${cust.name} ${type === 'udhaar' ? '+' : '−'}${fmtInr(amount)}`);
            processNext();
          }
          if (!act.amount || act.amount <= 0) {
            openAmountModal({ customer: cust, intent: act.intent, onDone: commitAmt, onSkip: processNext });
          } else commitAmt(act.amount);
        }, processNext);
        return;
      }
      processNext();
    }
    processNext();
  }

  function resolveCustomer(act, onPick, onCancel) {
    if (act.customers && act.customers.length === 1) { onPick(act.customers[0]); return; }
    if (act.customers && act.customers.length > 1) {
      const first = act.customers[0].name.split(' ')[0];
      const sheet = openModal(`
        <div class="modal-head">
          <h3>${esc(t('which_prefix'))} ${esc(first)}?</h3>
          <button type="button" class="pill pill-sm pill-soft icon-btn" data-close>✕</button>
        </div>
        <p class="mut">Multiple customers match this name. Pick the right account:</p>
        <div class="picker-grid">
          ${act.customers.map(c => {
            const b = fmtBalance(c.bal);
            return `<button type="button" class="pk-card" data-pick="${esc(c.id)}"><strong>${esc(c.name)}</strong><small>${esc(c.tag || '—')}</small><small class="mono">${esc(c.phone || '')}</small><b class="mono ${b.cls}">${esc(b.text)}</b></button>`;
          }).join('')}
        </div>
      `, { onClose: onCancel });
      sheet.onclick = e => {
        if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onCancel) onCancel(); return; }
        const btn = e.target.closest('[data-pick]');
        if (!btn) return;
        const c = state.c.find(x => x.id === btn.dataset.pick);
        $('#modal')._onClose = null; closeModal(); if (c) onPick(c);
      };
      return;
    }
    openNewCustomerDrawer(act.newName || '', created => {
      if (created) onPick(created); else if (onCancel) onCancel();
    });
  }

  function openAmountModal({ customer, intent, onDone, onSkip }) {
    const isCredit = intent === 'add_udhaar';
    let val = '';
    const sheet = openModal(`
      <div class="modal-head">
        <h3>${esc(isCredit ? t('btn_add_credit') : t('type_payment'))} · ${esc(customer.name)}</h3>
        <button type="button" class="pill pill-sm pill-soft icon-btn" data-close>✕</button>
      </div>
      <div class="disp mono" id="kpDisp">₹0</div>
      <div class="keypad-grid">
        ${['1','2','3','4','5','6','7','8','9','00','0','⌫'].map(k => `<button type="button" class="pill" data-k="${k}">${k}</button>`).join('')}
      </div>
      <input class="in" id="kpNote" type="text" placeholder="Optional note (e.g. Groceries, UPI ref)">
      <div class="modal-actions">
        <button type="button" class="pill cta" id="kpSave">${isCredit ? 'Save Credit' : 'Save Payment'}</button>
        <button type="button" class="pill pill-soft" data-close>Cancel</button>
      </div>
    `, { onClose: onSkip });
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onSkip) onSkip(); return; }
      const kb = e.target.closest('[data-k]');
      if (kb) {
        const k = kb.dataset.k;
        if (k === '⌫') val = val.slice(0, -1); else if (val.length < 7) val += k;
        $('#kpDisp', sheet).textContent = `₹${val || '0'}`; return;
      }
      if (e.target.closest('#kpSave')) {
        const num = Number(val);
        if (!num || num <= 0) { $('#kpDisp', sheet).style.background = 'var(--accent-coral)'; return; }
        const note = $('#kpNote', sheet).value.trim();
        $('#modal')._onClose = null; closeModal();
        if (onDone) onDone(num);
        else {
          const snap = snapshot();
          applyCustomerTx(customer, isCredit ? 'udhaar' : 'jama', num, note || (isCredit ? 'Credit added' : 'Payment received'), 'manual');
          saveState(); ui.openPanel = 'credit'; ui.openCustId = customer.id; renderCounter();
          if (ui.route === 'reports') renderReports();
          showToast(`${customer.name} ${isCredit ? '+' : '−'}${fmtInr(num)}`, { snap });
        }
      }
    };
  }

  function openDupGuardModal(desc, onForce, onCancel) {
    const sheet = openModal(`
      <div class="modal-head"><h3>Duplicate Entry Check</h3><button type="button" class="pill pill-sm pill-soft icon-btn" data-close>✕</button></div>
      <p class="mut">A matching entry was just saved within 30 seconds:</p>
      <div class="note-box mono">${esc(desc)}</div>
      <div class="modal-actions">
        <button type="button" class="pill pill-soft" data-close>Skip</button>
        <button type="button" class="pill danger" id="dupForce">Save Anyway</button>
      </div>
    `, { onClose: onCancel });
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onCancel) onCancel(); }
      else if (e.target.closest('#dupForce')) { $('#modal')._onClose = null; closeModal(); onForce(); }
    };
  }

  function openNewCustomerDrawer(prefillName = '', onDone = null) {
    const sheet = openModal(`
      <div class="modal-head"><h3>New Customer</h3><button type="button" class="pill pill-sm pill-soft icon-btn" data-close>✕</button></div>
      <form id="newCustForm">
        <label>Customer Name *<input class="in" name="name" required value="${esc(prefillName)}" placeholder="Full name"></label>
        <label>Phone (10 digits, for WhatsApp)<input class="in" name="phone" type="tel" maxlength="14" placeholder="9876543210"></label>
        <label>Landmark / Address<input class="in" name="tag" placeholder="Optional note"></label>
        <label>Opening Balance (₹, negative = Advance)<input class="in" name="bal" type="number" step="1" value="0"></label>
        <div class="modal-actions">
          <button type="submit" class="pill cta">Create Customer</button>
          <button type="button" class="pill pill-soft" data-close>Cancel</button>
        </div>
      </form>
    `, { drawer: true, onClose: () => { if (onDone) onDone(null); } });
    sheet.onclick = e => { if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onDone) onDone(null); } };
    $('#newCustForm', sheet).onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      const phone = String(fd.get('phone') || '').replace(/\D/g, '').slice(-10);
      const bal = Number(fd.get('bal')) || 0;
      const cust = {
        id: uid('c'), name, phone,
        tag: String(fd.get('tag') || '').trim() || 'Regular',
        bal, ln: bal ? 'Opening balance' : 'New account', lt: Date.now(), createdAt: Date.now()
      };
      state.c.unshift(cust);
      ui.openPanel = 'credit'; ui.openCustId = cust.id;
      saveState(); flashEntity(cust.id); renderCounter();
      $('#modal')._onClose = null; closeModal();
      if (onDone) onDone(cust); else showToast(`Added ${cust.name}`, { allowEdit: false });
    };
  }

  function openNewItemDrawer(prefillName = '', initialQty = 10, dir = 1, onDone = null) {
    const sheet = openModal(`
      <div class="modal-head"><h3>Add Inventory Item</h3><button type="button" class="pill pill-sm pill-soft icon-btn" data-close>✕</button></div>
      <form id="newItemForm">
        <label>Item Name *<input class="in" name="name" required value="${esc(prefillName)}" placeholder="Product name"></label>
        <div class="form-grid2">
          <label>Unit<input class="in" name="unit" value="packet" placeholder="kg / litre / packet"></label>
          <label>Price (₹)<input class="in" name="price" type="number" min="0" value="0"></label>
          <label>Current Stock<input class="in" name="stock" type="number" min="0" step="0.5" value="${dir > 0 ? initialQty : 10}"></label>
          <label>Low-Stock Alert ≤<input class="in" name="low" type="number" min="1" value="5"></label>
          <label class="span-2">Max Shelf Capacity<input class="in" name="maxStock" type="number" min="1" value="40"></label>
        </div>
        <div class="modal-actions">
          <button type="submit" class="pill cta">Add Item</button>
          <button type="button" class="pill pill-soft" data-close>Cancel</button>
        </div>
      </form>
    `, { drawer: true, onClose: () => { if (onDone) onDone(null); } });
    sheet.onclick = e => { if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onDone) onDone(null); } };
    $('#newItemForm', sheet).onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get('name') || '').trim();
      if (!name) return;
      const item = {
        id: uid('i'), name,
        unit: String(fd.get('unit') || 'pcs').trim(),
        stock: Math.max(0, Number(fd.get('stock')) || 0),
        low: Math.max(1, Number(fd.get('low')) || 5),
        maxStock: Math.max(10, Number(fd.get('maxStock')) || 40),
        price: Math.max(0, Number(fd.get('price')) || 0),
        al: [name.toLowerCase()]
      };
      state.i.push(item);
      ui.openPanel = 'stock';
      saveState(); flashEntity(item.id); renderCounter();
      $('#modal')._onClose = null; closeModal();
      if (onDone) onDone(item); else showToast(`Added ${item.name}`, { allowEdit: false });
    };
  }

  function openEditLastModal(prevText) {
    const sheet = openModal(`
      <div class="modal-head"><h3>Edit Command</h3><button type="button" class="pill pill-sm pill-soft icon-btn" data-close>✕</button></div>
      <textarea class="in" id="editCmdArea" rows="3">${esc(prevText)}</textarea>
      <div class="modal-actions">
        <button type="button" class="pill cta" id="editCmdRun">Run Again</button>
        <button type="button" class="pill pill-soft" data-close>Cancel</button>
      </div>
    `);
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) closeModal();
      else if (e.target.closest('#editCmdRun')) {
        const val = $('#editCmdArea', sheet).value.trim(); closeModal();
        if (val) runCommand(val, { source: 'manual' });
      }
    };
  }

  /* ═══════════ UNIFIED PAYMENT & SHARE MODAL (EXACT ORDER!) ═══════════
     1. Quick Record Payment
     2. UPI QR Code (+ copy UPI ID)
     3. Interactive Receipt (TearTicket)
     4. WhatsApp Reminder preview + 1-tap Send
     5. Download Customer PDF Statement
  */
  function buildTearTicketMarkup(cust, idPrefix = 'tt') {
    const due = Math.max(0, Number(cust.bal) || 0);
    const bal = fmtBalance(cust.bal);
    const receiptNo = `BK-${String(cust.id).toUpperCase()}-${new Date().getDate()}${new Date().getMonth() + 1}`;
    const holes = new Array(13).fill('<span class="tt-hole"></span>').join('');
    let qrSvg = '';
    try {
      qrSvg = Reports.renderUpiQrSvg({
        pa: state.set.upi || 'shop@upi', pn: state.set.shop || 'My Store',
        am: due > 0 ? due : undefined, tn: `Receipt ${cust.name}`
      }, 126);
    } catch {
      qrSvg = `<div class="note-box mono" style="font-size:.72rem">QR unavailable</div>`;
    }
    return {
      due, receiptNo,
      html: `
        <div class="tt-wrap" id="${idPrefix}Wrap">
          <div class="tt-body">
            <div class="tt-head">
              <strong>${esc(state.set.shop || 'My Store')}</strong>
              <small>${esc(state.set.loc || '')}</small>
            </div>
            <div class="tt-kv"><span>Customer</span><strong>${esc(cust.name)}</strong></div>
            <div class="tt-kv"><span>Phone</span><span class="mono">${esc(cust.phone || '—')}</span></div>
            <div class="tt-kv"><span>Receipt</span><span class="mono">${esc(receiptNo)}</span></div>
            <div class="tt-bal"><span>${due > 0 ? t('due') : 'Status'}</span><span class="mono">${esc(bal.text)}</span></div>
            <div class="tt-qr">${qrSvg}</div>
            <small style="text-align:center;color:#5E6863" class="mono">${esc(state.set.upi || 'Set UPI ID in Settings')}</small>
            <div class="tt-settled-banner" id="${idPrefix}Settled" hidden>${statusMarkSvg('ok')}<span>${esc(t('tear_done'))}</span></div>
          </div>
          <div class="tt-perf" aria-hidden="true">${holes}</div>
          <div class="tt-stub" id="${idPrefix}Stub">
            <div class="tt-stub-row">
              <span class="mono">${esc(receiptNo)}</span>
              <span>${esc(due > 0 ? fmtInr(due) : t('settled'))}</span>
            </div>
            <button type="button" class="tt-stub-btn" id="${idPrefix}Btn" ${due <= 0 ? 'disabled' : ''}>
              ${due > 0 ? esc(t('tear_cta')) : esc(t('settled') + ' ✓')}
            </button>
          </div>
        </div>
      `
    };
  }

  function wireTearTicket(container, cust, idPrefix, due, receiptNo, onSettled) {
    const stub = $(`#${idPrefix}Stub`, container);
    const btn = $(`#${idPrefix}Btn`, container);
    const settledEl = $(`#${idPrefix}Settled`, container);
    let done = false;
    function trigger() {
      if (done || due <= 0) return;
      done = true;
      const snap = snapshot();
      stub?.classList.add('torn-drop');
      if (settledEl) settledEl.hidden = false;
      applyCustomerTx(cust, 'jama', due, `Receipt settled (${receiptNo})`, 'manual');
      saveState(); renderCounter();
      if (ui.route === 'reports') renderReports();
      showToast(`${cust.name} settled ${fmtInr(due)}`, { snap });
      if (onSettled) setTimeout(onSettled, 520);
    }
    btn?.addEventListener('click', trigger);
    if (stub && due > 0) {
      let sy = 0, drag = false;
      stub.addEventListener('pointerdown', e => {
        if (e.target.closest('button')) return;
        sy = e.clientY; drag = true; stub.setPointerCapture?.(e.pointerId);
      });
      stub.addEventListener('pointermove', e => {
        if (!drag) return;
        const dy = Math.max(0, e.clientY - sy);
        stub.style.transform = `translateY(${Math.min(50, dy)}px) rotate(${Math.min(18, dy * 0.2)}deg)`;
        if (dy > 48) { drag = false; trigger(); }
      });
      stub.addEventListener('pointerup', () => { if (drag) { drag = false; stub.style.transform = ''; } });
    }
  }

  function openPaymentShareModal(cust) {
    if (!window.Reports) return;
    const due = Math.max(0, Number(cust.bal) || 0);
    const bal = fmtBalance(cust.bal);
    const upiPa = state.set.upi || 'shop@upi';
    let qrSvg = '';
    try {
      qrSvg = Reports.renderUpiQrSvg({ pa: upiPa, pn: state.set.shop || 'My Store', am: due > 0 ? due : undefined, tn: `Payment ${cust.name}` }, 168);
    } catch {
      qrSvg = `<div class="note-box mono" style="text-align:center">QR unavailable</div>`;
    }
    const entries = state.l.filter(e => e.type !== 'stock' && ((e.cid && e.cid === cust.id) || e.c === cust.name)).slice(0, 5);
    const wa = Reports.buildWhatsAppReminder({ shop: state.set.shop || 'My Store', upi: state.set.upi, customer: cust, entries, lang: state.lang });
    const ticket = buildTearTicketMarkup(cust, 'psTT');

    const sheet = openModal(`
      <div class="modal-head">
        <div>
          <h3>${esc(cust.name)}</h3>
          <small class="mono ${bal.cls}">${esc(bal.text)}</small>
        </div>
        <button type="button" class="pill pill-sm pill-soft icon-btn" data-close>✕</button>
      </div>

      <!-- 1. Quick Record Payment -->
      <div class="ps-section">
        <span class="ps-label">${esc(t('ps_record_pay'))}</span>
        <form id="psPayForm" class="ps-pay-row">
          <input class="in mono" id="psPayAmt" type="number" min="1" step="0.5" placeholder="₹ Amount" value="${due > 0 ? due : ''}" required>
          <button type="submit" class="pill pill-sm cta">${esc(t('ps_save_pay'))}</button>
        </form>
      </div>

      <!-- 2. UPI QR Code -->
      <div class="ps-section">
        <span class="ps-label">${esc(t('ps_qr_head'))}</span>
        <div class="qr-modal-box">
          ${qrSvg}
          <div class="qr-upi-row">
            <span class="mono">${esc(state.set.upi || 'Set UPI ID in Settings')}</span>
            ${state.set.upi ? `<button type="button" class="qbtn" id="psCopyUpi">${esc(t('ps_copy_upi'))}</button>` : ''}
          </div>
        </div>
      </div>

      <!-- 3. Interactive Receipt (TearTicket) -->
      <div class="ps-section">
        <span class="ps-label">${esc(t('ps_receipt_head'))}</span>
        <div class="ticket-stage">${ticket.html}</div>
      </div>

      <!-- 4. WhatsApp Reminder -->
      <div class="ps-section">
        <span class="ps-label">${esc(t('ps_wa_head'))}</span>
        <div class="wa-preview mono">${esc(wa.message)}</div>
        <div class="modal-actions" style="margin-top:0">
          <a class="pill pill-sm cta" href="${esc(wa.url)}" target="_blank" rel="noopener">${esc(t('ps_send_wa'))}</a>
          <button type="button" class="pill pill-sm pill-soft" id="psCopyWa">${esc(t('ps_copy_msg'))}</button>
        </div>
      </div>

      <!-- 5. Download Customer PDF Statement -->
      <div class="ps-section">
        <button type="button" class="pill pill-soft" style="width:100%" id="psPdfBtn">${esc(t('ps_pdf_btn'))}</button>
      </div>
    `);

    wireTearTicket(sheet, cust, 'psTT', ticket.due, ticket.receiptNo, () => closeModal());

    $('#psPayForm', sheet).onsubmit = e => {
      e.preventDefault();
      const amt = Number($('#psPayAmt', sheet).value);
      if (!amt || amt <= 0) return;
      const snap = snapshot();
      applyCustomerTx(cust, 'jama', amt, 'Payment received', 'manual');
      saveState(); renderCounter();
      if (ui.route === 'reports') renderReports();
      closeModal();
      showToast(`${cust.name} paid ${fmtInr(amt)}`, { snap });
    };

    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) closeModal();
      else if (e.target.closest('#psCopyUpi')) {
        navigator.clipboard?.writeText(state.set.upi).catch(() => {});
        e.target.closest('#psCopyUpi').textContent = 'Copied ✓';
      } else if (e.target.closest('#psCopyWa')) {
        navigator.clipboard?.writeText(wa.message).catch(() => {});
        e.target.closest('#psCopyWa').textContent = 'Copied ✓';
      } else if (e.target.closest('#psPdfBtn')) {
        Reports.openPrintableStatement(state, { period: '3m', customerId: cust.id, lang: state.lang });
      }
    };
  }

  function openPinOverrideModal(check, onSuccess) {
    const sheet = openModal(`
      <div class="modal-head"><h3>Voice Verification Failed</h3><button type="button" class="pill pill-sm pill-soft icon-btn" data-close>✕</button></div>
      <div class="honest-alert">Similarity: <strong>${esc(check.pct)}%</strong> (needs ${esc(check.thresholdPct)}%). Enter your Confirmation PIN to continue.</div>
      <form id="pinOverrideForm" style="margin-top:.75rem">
        <input class="in mono" id="pinOvIn" type="password" inputmode="numeric" maxlength="6" placeholder="4–6 digit PIN" autocomplete="off">
        <small id="pinOvErr" style="color:#b91c1c;margin-top:.25rem"></small>
        <div class="modal-actions">
          <button type="submit" class="pill cta">Verify PIN &amp; Run</button>
          <button type="button" class="pill pill-soft" data-close>Cancel</button>
        </div>
      </form>
    `);
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); };
    $('#pinOverrideForm', sheet).onsubmit = e => {
      e.preventDefault();
      if (VoiceEngine.verifyPin($('#pinOvIn', sheet).value.trim())) { closeModal(); onSuccess(); }
      else $('#pinOvErr', sheet).textContent = 'Incorrect PIN. Please try again.';
    };
  }

  /* ═══════════ FLOATING TOAST WITH 8s FUSE ═══════════ */
  function showToast(msg, { snap = null, allowEdit = false, onEdit = null } = {}) {
    const toast = $('#toast'); if (!toast) return;
    if (ui.toastTimer) clearTimeout(ui.toastTimer);
    if (ui.toastFuseAnim) { ui.toastFuseAnim.cancel(); ui.toastFuseAnim = null; }
    ui.undoSnapshot = snap;
    toast.innerHTML = `
      <div class="toast-head">
        <span class="toast-msg">${esc(msg)}</span>
        <button type="button" class="pill pill-sm pill-soft icon-btn" data-tact="close" aria-label="Dismiss">✕</button>
      </div>
      <div class="toast-btns">
        ${snap ? `<button type="button" class="pill pill-sm danger" data-tact="undo">↶ ${esc(t('undo'))}</button>` : ''}
        ${allowEdit ? `<button type="button" class="pill pill-sm pill-soft" data-tact="edit">${esc(t('edit'))}</button>` : ''}
        <button type="button" class="pill pill-sm pill-soft" data-tact="respeak">${esc(t('respeak'))}</button>
      </div>
      <span class="toast-fuse" id="toastFuse"></span>
    `;
    toast.classList.add('show');
    const fuse = $('#toastFuse', toast);
    const DURATION = 8000;
    ui.toastRemainingMs = DURATION; ui.toastStartTs = performance.now(); ui.toastPaused = false;
    if (fuse && typeof fuse.animate === 'function' && !REDUCED_MOTION) {
      ui.toastFuseAnim = fuse.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: DURATION, easing: 'linear', fill: 'forwards' });
    }
    ui.toastTimer = setTimeout(hideToast, DURATION);
    toast.onpointerenter = () => {
      if (ui.toastPaused) return;
      ui.toastPaused = true; clearTimeout(ui.toastTimer);
      ui.toastRemainingMs = Math.max(800, ui.toastRemainingMs - (performance.now() - ui.toastStartTs));
      ui.toastFuseAnim?.pause?.();
    };
    toast.onpointerleave = () => {
      if (!ui.toastPaused) return;
      ui.toastPaused = false; ui.toastStartTs = performance.now();
      ui.toastFuseAnim?.play?.();
      ui.toastTimer = setTimeout(hideToast, ui.toastRemainingMs);
    };
    toast.onclick = e => {
      const btn = e.target.closest('[data-tact]'); if (!btn) return;
      const act = btn.dataset.tact;
      if (act === 'close') hideToast();
      else if (act === 'undo' && ui.undoSnapshot) { restoreSnapshot(ui.undoSnapshot); hideToast(); showToast('Undone!', { allowEdit: false }); }
      else if (act === 'edit') { hideToast(); if (onEdit) onEdit(); }
      else if (act === 'respeak') { hideToast(); triggerVoiceStart(); }
    };
  }

  function hideToast() {
    $('#toast')?.classList.remove('show');
    if (ui.toastTimer) { clearTimeout(ui.toastTimer); ui.toastTimer = null; }
    if (ui.toastFuseAnim) { ui.toastFuseAnim.cancel(); ui.toastFuseAnim = null; }
  }

  /* ═══════════ VOICE PILL + SYNCHRONOUS VOICE ENGINE ═══════════ */
  const vpState = { env: 0.08, hist: new Array(60).fill(0.08), lastSample: 0, lastFrame: 0, raf: 0, startedAt: 0, holding: false, startX: 0, canceling: false, active: false };

  function resolveVoiceLang() {
    const cfgLang = VoiceEngine.getConfig().lang || 'hi-IN';
    if (cfgLang !== 'auto') return cfgLang;
    return state.lang === 'en' ? 'en-IN' : 'hi-IN';
  }

  function triggerVoiceStart() {
    if (!window.VoiceEngine) return;
    // Call SYNCHRONOUSLY inside user gesture so SpeechRecognition is never blocked!
    VoiceEngine.start({ lang: resolveVoiceLang(), uiLang: state.lang });
  }

  function setupVoiceEngine() {
    if (!window.VoiceEngine) return;
    VoiceEngine.configure({
      customers: state.c,
      items: state.i,
      onState(next) {
        const pill = $('#voicePill');
        const tr = $('#transcriptLine');
        const listening = next === 'listening' || next === 'calibrating' || next === 'processing';
        if (pill) {
          pill.dataset.state = listening ? 'listening' : 'idle';
          pill.setAttribute('aria-pressed', listening ? 'true' : 'false');
        }
        if (tr) {
          if (next === 'listening' || next === 'calibrating') tr.textContent = t('mic_listening');
          else if (next === 'processing') tr.textContent = t('mic_processing');
          else if (next === 'idle' && !tr.dataset.hasResult) tr.textContent = t('mic_ready');
        }
        if (next === 'listening' || next === 'calibrating') startVoiceWaveLoop();
        else stopVoiceWaveLoop();
      },
      onLevel(level) {
        const target = Math.max(0.06, Math.min(1, Number(level) || 0));
        const tau = target > vpState.env ? 0.04 : 0.22;
        vpState.env += (target - vpState.env) * (1 - Math.exp(-0.04 / tau));
      },
      onTranscript(text) {
        const el = $('#transcriptLine');
        if (el && text) { el.dataset.hasResult = '1'; el.textContent = `“${text}”`; }
      },
      onResult(res) {
        if (!res) return;
        const txt = res.transcript || '';
        const el = $('#transcriptLine');
        if (el && txt) { el.dataset.hasResult = '1'; el.textContent = `“${txt}”`; }
        if (res.speakerCheck && !res.speakerCheck.verified) {
          if (VoiceEngine.hasPin()) {
            openPinOverrideModal(res.speakerCheck, () => runCommand(txt, { parsed: res.parsed, source: res.source || 'voice' }));
          } else {
            showToast(`Voice Lock blocked (${res.speakerCheck.pct}%). Set a PIN in Settings for noisy shops.`);
          }
          return;
        }
        if (txt || (res.parsed && res.parsed.length)) {
          runCommand(txt, { parsed: res.parsed, source: res.source || 'voice' });
        }
      },
      onError(err) {
        const msg = err?.message || 'Microphone error — type your command or check mic permission.';
        const el = $('#transcriptLine');
        if (el) { el.dataset.hasResult = '1'; el.textContent = msg; }
        showToast(msg);
      }
    });
    const cfg = VoiceEngine.getConfig();
    setSegmentActive('micLangSeg', 'data-mlang', cfg.lang || 'hi-IN');
    const tb = $('#triggerBadge'); if (tb) tb.textContent = cfg.triggerMode === 'ptt' ? 'Hold' : 'Tap';
  }

  function startVoiceWaveLoop() {
    if (vpState.active) return;
    vpState.active = true; vpState.startedAt = performance.now();
    vpState.lastFrame = vpState.startedAt; vpState.lastSample = vpState.startedAt;
    const canvas = $('#vpWave'); const timeEl = $('#vpTime');
    function frame(now) {
      if (!vpState.active) return;
      const dt = (now - vpState.lastFrame) / 1000; vpState.lastFrame = now;
      if (timeEl) timeEl.textContent = fmtTimer((now - vpState.startedAt) / 1000);
      if (now - vpState.lastSample >= 65) {
        vpState.lastSample = now;
        vpState.hist.push(vpState.env);
        if (vpState.hist.length > 60) vpState.hist.shift();
      }
      vpState.env = Math.max(0.08, vpState.env * Math.exp(-dt / 0.28));
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(60, Math.round(canvas.clientWidth || 120));
        const h = Math.max(24, Math.round(canvas.clientHeight || 28));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
        const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
        const step = 4 * dpr; const barW = 2.2 * dpr;
        const slice = vpState.hist.slice(-Math.floor(canvas.width / step));
        for (let i = 0; i < slice.length; i++) {
          const edge = Math.min(1, i / 10);
          const alpha = edge * edge * (3 - 2 * edge);
          const bh = Math.max(3 * dpr, slice[i] * canvas.height * 0.88);
          ctx.fillStyle = `rgba(234,212,255,${alpha.toFixed(2)})`;
          ctx.fillRect(i * step, (canvas.height - bh) / 2, barW, bh);
        }
      }
      vpState.raf = requestAnimationFrame(frame);
    }
    vpState.raf = requestAnimationFrame(frame);
  }
  function stopVoiceWaveLoop() { vpState.active = false; if (vpState.raf) { cancelAnimationFrame(vpState.raf); vpState.raf = 0; } }

  function bindVoicePill() {
    const pill = $('#voicePill');
    if (!pill || !window.VoiceEngine) return;

    pill.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      vpState.holding = true; vpState.startX = e.clientX; vpState.canceling = false;
      pill.style.setProperty('--vp-cancel', '0');
      pill.setPointerCapture?.(e.pointerId);
      const cfg = VoiceEngine.getConfig();
      if (cfg.triggerMode === 'ptt' && VoiceEngine.getState() === 'idle') {
        triggerVoiceStart();
      }
    });
    pill.addEventListener('pointermove', e => {
      if (!vpState.holding) return;
      const dx = vpState.startX - e.clientX;
      pill.style.setProperty('--vp-cancel', Math.max(0, Math.min(1, dx / 64)).toFixed(2));
      vpState.canceling = dx >= 64;
    });
    function release(e) {
      if (!vpState.holding) return;
      vpState.holding = false; pill.style.setProperty('--vp-cancel', '0');
      if (e?.pointerId != null) { try { pill.releasePointerCapture?.(e.pointerId); } catch {} }
      if (vpState.canceling) { VoiceEngine.cancel(); vpState.canceling = false; return; }
      const cfg = VoiceEngine.getConfig();
      if (cfg.triggerMode === 'ptt') {
        if (VoiceEngine.getState() !== 'idle') VoiceEngine.stop();
      } else {
        // Call SYNCHRONOUSLY inside gesture!
        if (VoiceEngine.getState() === 'idle' || VoiceEngine.getState() === 'error') {
          triggerVoiceStart();
        } else {
          VoiceEngine.stop();
        }
      }
    }
    pill.addEventListener('pointerup', release);
    pill.addEventListener('pointercancel', e => {
      vpState.holding = false; vpState.canceling = false; pill.style.setProperty('--vp-cancel', '0');
      if (e?.pointerId != null) { try { pill.releasePointerCapture?.(e.pointerId); } catch {} }
    });

    // Keyboard shortcuts respecting triggerMode
    document.addEventListener('keydown', e => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (e.key === 'Escape') {
        if (ui.tourActive) endTour(true);
        else if ($('#modal').classList.contains('open')) closeModal();
        else if ($('#side').classList.contains('open')) closeDrawer();
        else if (VoiceEngine.getState() !== 'idle') VoiceEngine.cancel();
        else hideToast();
        return;
      }
      if (ui.route === 'counter' && e.code === 'Space' && !['input', 'textarea', 'select', 'button', 'a'].includes(tag) && !e.repeat) {
        e.preventDefault();
        const cfg = VoiceEngine.getConfig();
        if (cfg.triggerMode === 'ptt') triggerVoiceStart();
        else {
          if (VoiceEngine.getState() === 'idle' || VoiceEngine.getState() === 'error') triggerVoiceStart();
          else VoiceEngine.stop();
        }
      }
    });
    document.addEventListener('keyup', e => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (ui.route === 'counter' && e.code === 'Space' && !['input', 'textarea', 'select', 'button', 'a'].includes(tag)) {
        if (VoiceEngine.getConfig().triggerMode === 'ptt' && VoiceEngine.getState() !== 'idle') VoiceEngine.stop();
      }
    });
  }

  /* ═══════════ REPORTS: RIGHT-SIDE ALWAYS-VISIBLE OPTION WHEEL + DUAL AREA CHART ═══════════ */
  function getWheelPeriods() {
    return [
      { id: 'this_month', label: t('ow_this_month') },
      { id: '1m', label: t('ow_1m') },
      { id: '3m', label: t('ow_3m') },
      { id: '6m', label: t('ow_6m') },
      { id: '1y', label: t('ow_1y') },
      { id: 'all', label: t('ow_all') },
      { id: 'custom', label: t('ow_custom') }
    ];
  }

  function initReportOptionWheel() {
    const wheel = $('#reportPeriodWheel');
    const listWrap = $('#reportWheelItems');
    if (!wheel || !listWrap) return;

    const periods = getWheelPeriods();
    listWrap.innerHTML = periods.map((p, i) => `<div class="ow__item" data-widx="${i}" data-pid="${esc(p.id)}" role="option">${esc(p.label)}</div>`).join('');
    const activeIdx = Math.max(0, periods.findIndex(p => p.id === ui.reportPeriod));
    ui.wheelCur = activeIdx; ui.wheelTarget = activeIdx;

    function layoutWheel() {
      const liveNodes = $$('.ow__item', listWrap);
      const rowH = 36;
      const tiltRad = (10 * Math.PI) / 180;
      const R = rowH / tiltRad;
      const selIdx = Math.round(ui.wheelTarget);
      liveNodes.forEach((n, i) => {
        const d = i - ui.wheelCur;
        const ang = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d * tiltRad));
        const y = R * Math.sin(ang);
        const x = -(R * (1 - Math.cos(ang))) * 0.65;
        const rot = ang * (180 / Math.PI);
        const isActive = selIdx === i;
        const p = isActive ? 1 : Math.max(0.18, 1 - Math.abs(d) * 0.36);
        const blur = isActive ? 0 : Math.min(3, Math.max(0, (Math.abs(d) - 0.35) * 1.1));
        n.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateX(${(-rot * 0.5).toFixed(1)}deg)`;
        n.style.setProperty('--ow-p', p.toFixed(2));
        n.style.setProperty('--ow-blur', `${blur.toFixed(2)}px`);
        n.setAttribute('aria-selected', isActive ? 'true' : 'false');
        n.classList.toggle('is-active', isActive);
      });
    }

    function spinWheelTo(targetIdx, apply = true) {
      const curPeriods = getWheelPeriods();
      const clamped = Math.max(0, Math.min(curPeriods.length - 1, targetIdx));
      ui.wheelTarget = clamped;
      layoutWheel();
      if (apply && curPeriods[clamped].id !== ui.reportPeriod) {
        ui.reportPeriod = curPeriods[clamped].id;
        renderReportsDataOnly();
      }
      if (!ui.wheelRaf) {
        let last = performance.now();
        function loop(now) {
          const dt = Math.min(0.05, (now - last) / 1000); last = now;
          ui.wheelCur += (ui.wheelTarget - ui.wheelCur) * (1 - Math.exp(-dt / 0.14));
          layoutWheel();
          if (Math.abs(ui.wheelTarget - ui.wheelCur) > 0.004) {
            ui.wheelRaf = requestAnimationFrame(loop);
          } else {
            ui.wheelCur = ui.wheelTarget; layoutWheel(); ui.wheelRaf = 0;
          }
        }
        ui.wheelRaf = requestAnimationFrame(loop);
      }
    }

    layoutWheel();
    wheel._spinWheelTo = spinWheelTo;
    if (wheel._bound) return;
    wheel._bound = true;

    wheel.addEventListener('wheel', e => {
      e.preventDefault();
      wheel._spinWheelTo(ui.wheelTarget + (e.deltaY > 0 ? 1 : -1));
    }, { passive: false });

    let sy = 0, drag = false, moved = false, captured = false;
    wheel.addEventListener('pointerdown', e => {
      sy = e.clientY; drag = true; moved = false; captured = false;
    });
    wheel.addEventListener('pointermove', e => {
      if (!drag) return;
      const dy = sy - e.clientY;
      if (Math.abs(dy) >= 24) {
        if (!captured) { captured = true; wheel.setPointerCapture?.(e.pointerId); }
        moved = true;
        wheel._spinWheelTo(ui.wheelTarget + (dy > 0 ? 1 : -1));
        sy = e.clientY;
      }
    });
    wheel.addEventListener('pointerup', e => {
      if (!drag) return;
      const wasMoved = moved;
      drag = false; moved = false;
      if (captured) { captured = false; try { wheel.releasePointerCapture?.(e.pointerId); } catch {} }
      if (!wasMoved) {
        const hitEl = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ow__item') || e.target.closest('.ow__item');
        if (hitEl && hitEl.dataset.widx != null) {
          wheel._spinWheelTo(Number(hitEl.dataset.widx));
        }
      }
    });
    wheel.addEventListener('pointercancel', () => { drag = false; moved = false; captured = false; });
    wheel.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); wheel._spinWheelTo(ui.wheelTarget + 1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); wheel._spinWheelTo(ui.wheelTarget - 1); }
    });
    listWrap.addEventListener('click', e => {
      const hit = e.target.closest('.ow__item');
      if (hit && hit.dataset.widx != null) wheel._spinWheelTo(Number(hit.dataset.widx));
    });
  }

  function renderReports() {
    initReportOptionWheel();
    renderReportsDataOnly();
  }

  function renderReportsDataOnly() {
    if (!window.Reports) return;
    $('#customDates').hidden = ui.reportPeriod !== 'custom';
    const hasEntries = state.l.length > 0;
    $('#reportsEmptyState').hidden = hasEntries;
    $('#reportsTabsShell').hidden = !hasEntries;

    const sum = Reports.summarizePeriod(state.l, ui.reportPeriod, ui.customRange);
    $('#repRangeLabel').textContent = `${sum.label} · ${sum.txCount} entries`;

    animateCount($('#rCredit'), sum.udhaar, { format: 'inr' });
    animateCount($('#rCollected'), sum.jama, { format: 'inr' });
    animateCount($('#rNet'), sum.netPending, { format: 'inr' });

    renderContextMeter($('#recoveryMeterWrap'), {
      pct: sum.recoveryRate || 0,
      title: t('recovery_rate'),
      subtitle: `${fmtInr(sum.jama)} / ${fmtInr(sum.udhaar)}`,
      breakdown: [
        { label: t('lg_collected'), value: fmtInr(sum.jama), color: '#108A72' },
        { label: t('rk_net'), value: fmtInr(Math.max(0, sum.udhaar - sum.jama)), color: '#C084FC' }
      ]
    });

    populateReportSelectors();
    if (!hasEntries) return;
    syncReportTabs();
    drawReportsChart(sum);
    renderReportBars(sum);
    renderTearTicket();
    renderLedgerTable();
  }

  function syncReportTabs() {
    setSegmentActive('repTabSeg', 'data-rtab', ui.reportTab);
    $$('.rtab-pane').forEach(p => p.classList.toggle('is-active', p.id === `rtab-${ui.reportTab}`));
    if (ui.reportTab === 'overview') requestAnimationFrame(() => drawReportsChart());
  }

  function populateReportSelectors() {
    const stmtSel = $('#stmtCustomerSel');
    const tickSel = $('#ticketCustSel');
    const legSel = $('#ledgerCustSel');
    const prevStmt = stmtSel?.value || '';
    const prevLeg = legSel?.value || '';
    const opts = state.c.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(fmtBalance(c.bal).text)})</option>`).join('');
    if (stmtSel) { stmtSel.innerHTML = `<option value="">${esc(t('full_shop_stmt'))}</option>${opts}`; stmtSel.value = prevStmt; }
    if (legSel) { legSel.innerHTML = `<option value="">${esc(t('all_custs'))}</option>${opts}`; legSel.value = prevLeg; }
    if (tickSel) {
      tickSel.innerHTML = state.c.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
      if (!ui.ticketCustId || !state.c.some(c => c.id === ui.ticketCustId)) {
        ui.ticketCustId = (state.c.find(c => c.bal > 0) || state.c[0])?.id || null;
      }
      if (ui.ticketCustId) tickSel.value = ui.ticketCustId;
    }
  }

  // Smooth Dual Area / Trend Chart (soft gradients + hover crosshair dot!)
  function drawReportsChart(sumArg) {
    const canvas = $('#repChart'); if (!canvas || !window.Reports) return;
    const sum = sumArg || Reports.summarizePeriod(state.l, ui.reportPeriod, ui.customRange);
    const months = sum.byMonth || [];
    const wrap = canvas.parentElement;
    const cssW = Math.max(260, Math.round(wrap.clientWidth || 620));
    const cssH = 228;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = cssW * dpr; canvas.height = cssH * dpr;
    canvas.style.width = `${cssW}px`; canvas.style.height = `${cssH}px`;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const cs = getComputedStyle(document.documentElement);
    const muted = cs.getPropertyValue('--ink-muted').trim() || '#5E6863';
    const colCredit = cs.getPropertyValue('--accent-forest').trim() || '#034F46';
    const colCol = '#C084FC';

    if (!months.length) {
      ctx.fillStyle = muted; ctx.font = '500 14px Figtree, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(t('no_data'), cssW / 2, cssH / 2);
      ui.chartPoints = []; return;
    }

    const padL = 52, padR = 32, padT = 16, padB = 34;
    const plotW = cssW - padL - padR; const plotH = cssH - padT - padB;
    const maxVal = Math.max(100, ...months.flatMap(m => [m.udhaar, m.jama])) * 1.18;

    // Subtle horizontal hairlines
    ctx.font = '500 10.5px JetBrains Mono, monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 3; i++) {
      const val = (maxVal * i) / 3;
      const y = padT + plotH - (plotH * i) / 3;
      ctx.strokeStyle = 'rgba(128,128,120,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(cssW - padR, y); ctx.stroke();
      ctx.fillStyle = muted;
      const lbl = val >= 1000 ? `₹${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : `₹${Math.round(val)}`;
      ctx.fillText(lbl, padL - 8, y);
    }

    const pts = months.map((m, i) => ({
      x: months.length === 1 ? padL + plotW / 2 : padL + (plotW * i) / (months.length - 1),
      yu: padT + plotH - (m.udhaar / maxVal) * plotH,
      yj: padT + plotH - (m.jama / maxVal) * plotH,
      label: m.label, udhaar: m.udhaar, jama: m.jama, count: m.count
    }));
    ui.chartPoints = pts;

    function drawSeries(key, color, fillAlpha) {
      if (!pts.length) return;
      ctx.beginPath();
      pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p[key]);
        else {
          const prev = pts[i - 1];
          const cx = (prev.x + p.x) / 2;
          ctx.bezierCurveTo(cx, prev[key], cx, p[key], p.x, p[key]);
        }
      });
      ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();

      // Soft translucent area fill
      ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
      ctx.lineTo(pts[0].x, padT + plotH);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
      grad.addColorStop(0, fillAlpha);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Gentle nodes
      pts.forEach(p => {
        ctx.beginPath(); ctx.arc(p.x, p[key], 3.5, 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill();
      });
    }

    drawSeries('yu', colCredit, document.documentElement.dataset.theme === 'dark' ? 'rgba(16,138,114,0.28)' : 'rgba(3,79,70,0.16)');
    drawSeries('yj', colCol, 'rgba(192,132,252,0.22)');

    // X axis labels
    ctx.textBaseline = 'top'; ctx.fillStyle = muted;
    pts.forEach((p, idx) => {
      if (pts.length <= 7 || idx % Math.ceil(pts.length / 6) === 0 || idx === pts.length - 1) {
        if (pts.length > 1 && idx === pts.length - 1) ctx.textAlign = 'right';
        else if (pts.length > 1 && idx === 0) ctx.textAlign = 'left';
        else ctx.textAlign = 'center';
        ctx.fillText(p.label, p.x, padT + plotH + 10);
      }
    });
  }

  function renderReportBars(sum) {
    const custWrap = $('#topCustBars'); const itemWrap = $('#topItemBars');
    if (custWrap) {
      const rows = (sum.topCustomers || []).slice().sort((a, b) => (b.udhaar || 0) - (a.udhaar || 0)).slice(0, 5);
      const maxU = Math.max(1, ...rows.map(r => r.udhaar));
      custWrap.innerHTML = rows.length ? rows.map(r => `
        <div class="hbar-row">
          <div class="hbar-top"><strong>${esc(r.name)}</strong><span class="mono">${esc(fmtInr(r.udhaar))}</span></div>
          <div class="hbar-track"><i class="hbar-fill hbar-fill--credit" style="width:${Math.max(4, Math.round((r.udhaar / maxU) * 100))}%"></i></div>
        </div>
      `).join('') : `<p class="mut">${esc(t('no_data'))}</p>`;
    }
    if (itemWrap) {
      const rows = (sum.inventoryVelocity || [])
        .slice()
        .sort((a, b) => ((b.outQty || 0) + (b.inQty || 0)) - ((a.outQty || 0) + (a.inQty || 0)))
        .slice(0, 5);
      const maxQ = Math.max(1, ...rows.map(r => (r.outQty || 0) + (r.inQty || 0)));
      itemWrap.innerHTML = rows.length ? rows.map(r => {
        const total = Math.round((r.outQty + r.inQty) * 100) / 100;
        return `
          <div class="hbar-row">
            <div class="hbar-top"><strong>${esc(r.itemName)}</strong><span class="mono">${total} ${esc(r.unit || '')}</span></div>
            <div class="hbar-track"><i class="hbar-fill hbar-fill--stock" style="width:${Math.max(4, Math.round((total / maxQ) * 100))}%"></i></div>
          </div>
        `;
      }).join('') : `<p class="mut">${esc(t('no_data'))}</p>`;
    }
  }

  function renderTearTicket() {
    const stage = $('#ticketStage'); if (!stage || !window.Reports) return;
    const cust = state.c.find(c => c.id === ui.ticketCustId) || state.c[0];
    if (!cust) { stage.innerHTML = `<p class="mut">${esc(t('no_data'))}</p>`; return; }
    const ticket = buildTearTicketMarkup(cust, 'repTT');
    stage.innerHTML = ticket.html;
    wireTearTicket(stage, cust, 'repTT', ticket.due, ticket.receiptNo);
  }

  function renderLedgerTable() {
    const tbl = $('#ledgerTable'); if (!tbl || !window.Reports) return;
    const filtered = Reports.filterByPeriod(state.l, ui.reportPeriod, ui.customRange).entries;
    const q = ($('#ledgerSearch')?.value || '').trim().toLowerCase();
    const typeF = $('#ledgerTypeSel')?.value || '';
    const custF = $('#ledgerCustSel')?.value || '';
    const rows = filtered.filter(e => {
      if (typeF && e.type !== typeF) return false;
      if (custF && e.cid !== custF) return false;
      if (q && !`${e.c || ''} ${e.itemName || ''} ${e.note || ''} ${e.type || ''}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.t - a.t).slice(0, 150);

    tbl.innerHTML = `
      <thead><tr><th>Date</th><th>Party / Item</th><th>Type</th><th>Note</th><th>Amount</th><th>Source</th></tr></thead>
      <tbody>
        ${rows.length ? rows.map(e => {
          const typeLabel = e.type === 'udhaar' ? t('type_credit') : (e.type === 'jama' ? t('type_payment') : t('type_stock'));
          const amtTxt = e.type === 'stock' ? `${isStockIn(e.dir) ? '+' : '−'}${esc(e.q)} ${esc(e.unit || '')}` : esc(fmtInr(e.amt));
          return `
            <tr>
              <td class="mono">${esc(fmtDate(e.t))}</td>
              <td><strong>${esc(e.c || e.itemName || '—')}</strong></td>
              <td class="mono">${esc(typeLabel)}</td>
              <td>${esc(e.note || '—')}</td>
              <td class="mono">${amtTxt}</td>
              <td><span class="src-pill src-${esc(e.src || 'demo')}">${esc(e.src || 'demo')}</span></td>
            </tr>
          `;
        }).join('') : `<tr><td colspan="6" style="text-align:center" class="mut">${esc(t('no_data'))}</td></tr>`}
      </tbody>
    `;
  }

  /* ═══════════ OWNER MANUAL (SHORT, AIRY, 8-PAGE PDF PRINT) ═══════════ */
  function renderManual() {
    const wrap = $('#manualSections'); if (!wrap || !window.BolKhataDemo) return;
    const lang = state.lang;
    let total = 0, checked = 0;

    wrap.innerHTML = BolKhataDemo.SOP_SECTIONS.map((sec, sIdx) => {
      const steps = (sec.steps[lang] || sec.steps.en).slice(0, 3);
      const tips = sec.tips[lang] || sec.tips.en || [];
      const tip = Array.isArray(tips) ? tips[0] : tips;
      const num = String(sIdx + 1).padStart(2, '0');
      const stepsHtml = steps.map((txt, stIdx) => {
        const key = `${sec.id}:${stIdx}`;
        const done = !!sopDone[key]; total++; if (done) checked++;
        return `<li class="sop-step${done ? ' done' : ''}" data-skey="${esc(key)}" role="checkbox" aria-checked="${done ? 'true' : 'false'}" tabindex="0">${statusMarkSvg(done ? 'ok' : 'idle')}<span class="sop-step-txt">${esc(txt)}</span></li>`;
      }).join('');
      return `
        <article class="card sop-card">
          <div class="sop-head">
            <span class="sop-num">${num}</span>
            <div>
              <h3>${esc(sec.icon || '')} ${esc(sec.title[lang] || sec.title.en)}</h3>
              <p class="mut" style="margin:0;font-size:.86rem">${esc(sec.summary[lang] || sec.summary.en)}</p>
            </div>
          </div>
          <ul class="sop-steps">${stepsHtml}</ul>
          ${tip ? `<div class="sop-tip"><strong>${esc(t('tip_label'))}:</strong> ${esc(tip)}</div>` : ''}
        </article>
      `;
    }).join('') + `
      <article class="card sop-card sop-card--pdf">
        <div class="sop-head">
          <span class="sop-num">08</span>
          <div>
            <h3>📄 ${esc(lang === 'hi' ? 'PDF गाइड' : (lang === 'hinglish' ? 'PDF Guide' : 'PDF Guide'))}</h3>
            <p class="mut" style="margin:0;font-size:.86rem">${esc(lang === 'hi'
              ? 'सभी 7 चरण और धन्यवाद पेज को एक साफ़ 8-पेज A4 मैनुअल के रूप में प्रिंट या सेव करें।'
              : (lang === 'hinglish'
                ? 'Saare 7 steps aur Thank You page ko ek saaf 8-page A4 manual ke roop mein print ya save karein.'
                : 'Print or save all 7 steps plus the Thank You page as a neat 8-page A4 manual.'))}</p>
          </div>
        </div>
        <div class="sop-pdf-cta">
          <button type="button" class="pill cta" id="manualCardPdfBtn">${esc(t('man_print'))}</button>
        </div>
      </article>
    `;

    const pct = total ? Math.round((checked / total) * 100) : 0;
    $('#manualProgressTxt').textContent = `${checked} / ${total} (${pct}%)`;
    $('#manualProgressBar').style.width = `${pct}%`;

    wrap.onclick = e => {
      if (e.target.closest('#manualCardPdfBtn')) {
        if (window.Reports && typeof Reports.openPrintableManual === 'function' && window.BolKhataDemo) {
          Reports.openPrintableManual(state, BolKhataDemo.SOP_SECTIONS, state.lang);
        } else {
          window.print();
        }
        return;
      }
      const li = e.target.closest('.sop-step'); if (!li) return;
      sopDone[li.dataset.skey] = !sopDone[li.dataset.skey]; saveSop(); renderManual();
    };
    wrap.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const li = e.target.closest('.sop-step'); if (!li) return;
        e.preventDefault(); sopDone[li.dataset.skey] = !sopDone[li.dataset.skey]; saveSop(); renderManual();
      }
    };
  }

  /* ═══════════ SETTINGS & ONBOARDING ═══════════ */
  function renderSettings() {
    $$('[data-set]').forEach(el => {
      const k = el.dataset.set;
      if (state.set[k] !== undefined) el.value = state.set[k];
    });
    $('#settingsSummary').textContent = `${state.c.length} ${t('customers_unit')} · ${state.i.length} ${t('items_unit')} · ${state.l.length} entries`;
    $('#tgVoiceFb').checked = !!state.set.voice;
    $('#tgTheme').checked = state.set.theme === 'dark';
    setSegmentActive('langSeg', 'data-lang', state.lang);

    if (window.VoiceEngine) {
      const cfg = VoiceEngine.getConfig();
      setSegmentActive('triggerSeg', 'data-trigger', cfg.triggerMode || 'tap');
      setSegmentActive('defaultLangSeg', 'data-slang', cfg.lang || 'hi-IN');
      setSegmentActive('sttModeSeg', 'data-mode', cfg.mode || 'local');
      updateProviderFields(cfg.mode || 'local', cfg);
      $('#cloudPrivacyNote').textContent = VoiceEngine.CLOUD_PRIVACY_NOTE;
      $('#securityNote').textContent = VoiceEngine.SECURITY_NOTE;
      $('#tgVoiceLock').checked = VoiceEngine.isLockEnabled();
      const preset = cfg.threshold <= 0.74 ? 'low' : (cfg.threshold >= 0.85 ? 'strict' : 'medium');
      setSegmentActive('strictSeg', 'data-strict', preset);
      renderVoiceprintUI();
      $('#pinStatusTxt').textContent = VoiceEngine.hasPin() ? 'Confirmation PIN is set ✓' : 'No PIN set';
    }

    const clearMount = $('#clearVpFuseMount');
    if (clearMount && !clearMount.hasChildNodes() && window.VoiceEngine) {
      clearMount.appendChild(createFuseButton({
        label: t('clear_vp'), armLabel: 'Cancel', doneLabel: 'Cleared', duration: 3200,
        onCommit: () => { VoiceEngine.clearVoiceprint(); ui.enrollSamples = []; updateLockPill(); renderVoiceprintUI(); }
      }));
    }
    const resetMount = $('#resetDemoFuseMount');
    if (resetMount && !resetMount.hasChildNodes()) {
      resetMount.appendChild(createFuseButton({
        label: t('reset_demo'), armLabel: 'Cancel', doneLabel: 'Cleared ✓', duration: 3500,
        onCommit: () => {
          state = getEmptySeed(); saveState(); applyTheme(); applyLang();
          $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Ledger reset to a clean empty store.`;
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
      status.textContent = 'Active: Local browser Web Speech API + deterministic parser (no keys needed).';
    } else if (mode === 'sarvam') {
      const ok = !!($('#sarvamKeyInput').value.trim() || cfg?.sarvamKey);
      status.style.background = ok ? 'var(--accent-mint)' : 'var(--accent-amber)';
      status.textContent = ok ? 'Sarvam Saaras v4 ready (falls back locally if unreachable).' : 'Enter your Sarvam API key above.';
    } else {
      const ok = !!($('#geminiKeyInput').value.trim() || cfg?.geminiKey);
      status.style.background = ok ? 'var(--accent-mint)' : 'var(--accent-amber)';
      status.textContent = ok ? 'Gemini AI ready (falls back locally if unreachable).' : 'Enter your Gemini API key above.';
    }
  }

  function renderVoiceprintUI() {
    const meta = window.VoiceEngine ? VoiceEngine.getVoiceprintMeta() : null;
    const count = meta ? meta.sampleCount : ui.enrollSamples.length;
    $('#vpMetaTxt').textContent = meta
      ? `Enrolled (${meta.sampleCount} samples · quality ${meta.quality || 0}%)`
      : (ui.enrollSamples.length ? `${ui.enrollSamples.length} / 3 samples recorded` : 'Not enrolled yet');
    $('#enrollSamples').innerHTML = [1, 2, 3].map(n =>
      `<span class="sample-badge${count >= n ? ' done' : ''}">${statusMarkSvg(count >= n ? 'ok' : 'idle')} Sample ${n}/3</span>`
    ).join('');
  }

  function renderOnboarding() {
    const form = $('#onboardForm'); if (!form) return;
    ['shop', 'owner', 'phone', 'businessType', 'loc', 'upi', 'gst'].forEach(k => {
      if (form.elements[k] && state.set[k] !== undefined) form.elements[k].value = state.set[k];
    });
  }

  function loadSampleShop() {
    if (!window.BolKhataDemo) return;
    const demo = BolKhataDemo.seed();
    state = Object.assign({}, demo, { lang: state.lang, set: Object.assign({}, demo.set, { theme: state.set.theme }) });
    ui.openPanel = 'credit';
    saveState();
    renderCounter();
    if (ui.route === 'reports') renderReports();
    if (ui.route === 'settings') renderSettings();
    const ds = $('#dataStatus'); if (ds) ds.innerHTML = `${statusMarkSvg('ok')} Sample shop loaded (${state.c.length} customers, ${state.i.length} items).`;
    showToast('Sample shop loaded — feel free to explore!', { allowEdit: false });
  }

  /* ═══════════ EVENT WIRING ═══════════ */
  function bindEvents() {
    document.addEventListener('click', e => {
      const sampleBtn = e.target.closest('[data-load-sample]');
      if (sampleBtn) { e.preventDefault(); loadSampleShop(); return; }
      const link = e.target.closest('[data-route]');
      if (link && VALID_ROUTES.includes(link.getAttribute('data-route'))) {
        e.preventDefault(); navigate(link.getAttribute('data-route'));
      }
    });
    window.addEventListener('hashchange', () => navigate(parseHashRoute(), false));
    window.addEventListener('scroll', updateScrollEffects, { passive: true });

    $('#burger').addEventListener('click', openDrawer);
    $('#sclose').addEventListener('click', closeDrawer);
    $('#scrim').addEventListener('click', closeDrawer);
    $('#langBtn').addEventListener('click', cycleLang);
    $('#sideLangBtn').addEventListener('click', cycleLang);
    $('#themeBtn').addEventListener('click', toggleTheme);
    $('#sideThemeBtn').addEventListener('click', toggleTheme);

    // Home smooth anchor + Reel controls + Deck tap toggle
    $('#howLink')?.addEventListener('click', e => {
      e.preventDefault();
      $('#how-it-works')?.scrollIntoView({ behavior: 'smooth' });
    });
    $('#reelPills')?.addEventListener('click', e => {
      const p = e.target.closest('[data-goto-scene]'); if (!p) return;
      setReelScene(Number(p.dataset.gotoScene));
      if (!ui.reelPaused) startReel();
    });
    $('#reelToggle')?.addEventListener('click', () => {
      ui.reelPaused = !ui.reelPaused;
      $('#productReel').classList.toggle('is-paused', ui.reelPaused);
      $('#reelPauseIcon').hidden = ui.reelPaused;
      $('#reelPlayIcon').hidden = !ui.reelPaused;
      if (ui.reelPaused) stopReel(); else startReel();
    });
    $('#featureDeck')?.addEventListener('click', () => {
      $('#featureDeck').classList.toggle('is-open');
    });

    // Inline Editable Store Name
    const nameBtn = $('#storeNameBtn'); const nameIn = $('#storeNameInput');
    function openInlineRename() {
      nameIn.value = state.set.shop || 'My Store';
      nameBtn.hidden = true; nameIn.hidden = false; nameIn.focus(); nameIn.select();
    }
    function commitInlineRename() {
      const v = nameIn.value.trim();
      if (v) { state.set.shop = v; saveState(); $('#counterShopName').textContent = v; }
      nameIn.hidden = true; nameBtn.hidden = false;
    }
    nameBtn.addEventListener('click', openInlineRename);
    nameIn.addEventListener('blur', commitInlineRename);
    nameIn.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); nameIn.blur(); }
      if (e.key === 'Escape') { nameIn.hidden = true; nameBtn.hidden = false; }
    });

    // Collapsible Counter Panels + Side-by-Side Toggle
    $('#tourPanels').addEventListener('click', e => {
      if (e.target.closest('#addCustBtn') || e.target.closest('#addItemBtn')) return;
      const head = e.target.closest('[data-cp]');
      if (!head || ui.sideBySide) return;
      const which = head.dataset.cp;
      ui.openPanel = ui.openPanel === which ? null : which;
      syncCounterPanelsLayout();
    });
    $('#tourPanels').addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const head = e.target.closest('[data-cp]');
        if (!head || e.target !== head || ui.sideBySide) return;
        e.preventDefault();
        ui.openPanel = ui.openPanel === head.dataset.cp ? null : head.dataset.cp;
        syncCounterPanelsLayout();
      }
    });
    $('#toggleBothPanelsBtn').addEventListener('click', () => {
      ui.sideBySide = !ui.sideBySide;
      syncCounterPanelsLayout();
    });

    $('#custSearch').addEventListener('input', renderCustomerList);
    $('#addCustBtn').addEventListener('click', e => { e.stopPropagation(); openNewCustomerDrawer(); });
    $('#addItemBtn').addEventListener('click', e => { e.stopPropagation(); openNewItemDrawer(); });

    // Spotlight Tour controls
    $('#startTourBtn').addEventListener('click', startTour);
    $('#tourCloseBtn').addEventListener('click', () => endTour(true));
    $('#tourSkipBtn').addEventListener('click', () => endTour(true));
    $('#tourPrevBtn').addEventListener('click', () => { if (ui.tourIdx > 0) { ui.tourIdx--; positionTourStep(); } });
    $('#tourNextBtn').addEventListener('click', () => {
      if (ui.tourIdx >= TOUR_STEPS.length - 1) endTour(true);
      else { ui.tourIdx++; positionTourStep(); }
    });

    // Dock typed form & mic lang
    $('#typedForm').addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('#typedInput'); const txt = inp.value.trim(); if (!txt) return;
      inp.value = '';
      const tr = $('#transcriptLine'); tr.dataset.hasResult = '1'; tr.textContent = `“${txt}”`;
      runCommand(txt, { source: 'manual' });
    });
    $('#micLangSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-mlang]'); if (!b || !window.VoiceEngine) return;
      VoiceEngine.setLang(b.dataset.mlang);
      setSegmentActive('micLangSeg', 'data-mlang', b.dataset.mlang);
      setSegmentActive('defaultLangSeg', 'data-slang', b.dataset.mlang);
    });

    // Reports controls
    $('#applyCustomDate').addEventListener('click', () => {
      const f = $('#dateFrom').value; const to = $('#dateTo').value;
      if (f && to) {
        ui.customRange = { from: new Date(`${f}T00:00:00`).getTime(), to: new Date(`${to}T23:59:59`).getTime() };
        renderReportsDataOnly();
      }
    });
    $('#repTabSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-rtab]'); if (!b) return;
      ui.reportTab = b.dataset.rtab; syncReportTabs();
    });
    $('#exportCsvBtn').addEventListener('click', () => {
      if (!window.Reports) return;
      const res = Reports.exportCsv(state.l, { period: ui.reportPeriod, customRange: ui.customRange, customerId: $('#stmtCustomerSel').value || undefined, customers: state.c });
      $('#exportStatus').innerHTML = `${statusMarkSvg('ok')} ${res.rowCount} rows exported`;
    });
    $('#exportPdfBtn').addEventListener('click', () => {
      if (!window.Reports) return;
      const res = Reports.openPrintableStatement(state, { period: ui.reportPeriod, customRange: ui.customRange, customerId: $('#stmtCustomerSel').value || undefined, lang: state.lang });
      $('#exportStatus').innerHTML = `${statusMarkSvg('ok')} ${res.opened ? 'Opened PDF print view' : `Saved ${esc(res.filename)}`}`;
    });
    $('#previewReceiptBtn').addEventListener('click', () => {
      if (!state.l.length) return;
      ui.reportTab = 'receipt'; syncReportTabs();
      $('#reportsTabsShell').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#ticketCustSel').addEventListener('change', e => { ui.ticketCustId = e.target.value; renderTearTicket(); });
    $('#ledgerSearch').addEventListener('input', renderLedgerTable);
    $('#ledgerTypeSel').addEventListener('change', renderLedgerTable);
    $('#ledgerCustSel').addEventListener('change', renderLedgerTable);

    // Trend chart hover tooltip
    const chartCanvas = $('#repChart'); const tip = $('#chartTip');
    chartCanvas.addEventListener('pointermove', e => {
      if (!ui.chartPoints.length) return;
      const r = chartCanvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      let hit = ui.chartPoints[0]; let best = Infinity;
      ui.chartPoints.forEach(p => { const d = Math.abs(p.x - mx); if (d < best) { best = d; hit = p; } });
      tip.innerHTML = `<strong>${esc(hit.label)}</strong><br>${esc(t('lg_credit'))}: ${esc(fmtInr(hit.udhaar))}<br>${esc(t('lg_collected'))}: ${esc(fmtInr(hit.jama))}`;
      tip.style.display = 'block';
      const tw = tip.offsetWidth || 140; const th = tip.offsetHeight || 64;
      tip.style.left = `${Math.min(window.innerWidth - tw - 12, Math.max(12, e.clientX + 14))}px`;
      tip.style.top = `${Math.min(window.innerHeight - th - 12, Math.max(12, e.clientY - th - 10))}px`;
    });
    chartCanvas.addEventListener('pointerleave', () => { tip.style.display = 'none'; });

    // Dedicated 8-page Printable Owner Manual PDF
    $('#printManualBtn').addEventListener('click', () => {
      if (window.Reports && typeof Reports.openPrintableManual === 'function' && window.BolKhataDemo) {
        Reports.openPrintableManual(state, BolKhataDemo.SOP_SECTIONS, state.lang);
      } else {
        window.print();
      }
    });

    // Settings inputs
    $$('[data-set]').forEach(el => {
      el.addEventListener('input', () => {
        state.set[el.dataset.set] = el.value; saveState();
        if (el.dataset.set === 'shop') { const cs = $('#counterShopName'); if (cs) cs.textContent = el.value; }
      });
    });
    $('#tgTheme').addEventListener('change', e => { state.set.theme = e.target.checked ? 'dark' : 'light'; saveState(); applyTheme(); });
    $('#tgVoiceFb').addEventListener('change', e => { state.set.voice = e.target.checked; saveState(); });
    $('#langSeg').addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
    $('#triggerSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-trigger]'); if (!b || !window.VoiceEngine) return;
      VoiceEngine.setTriggerMode(b.dataset.trigger);
      setSegmentActive('triggerSeg', 'data-trigger', b.dataset.trigger);
      const tb = $('#triggerBadge'); if (tb) tb.textContent = b.dataset.trigger === 'ptt' ? 'Hold' : 'Tap';
    });
    $('#defaultLangSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-slang]'); if (!b || !window.VoiceEngine) return;
      VoiceEngine.setLang(b.dataset.slang);
      setSegmentActive('defaultLangSeg', 'data-slang', b.dataset.slang);
      setSegmentActive('micLangSeg', 'data-mlang', b.dataset.slang);
    });
    $('#sttModeSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-mode]'); if (!b || !window.VoiceEngine) return;
      VoiceEngine.setMode(b.dataset.mode);
      setSegmentActive('sttModeSeg', 'data-mode', b.dataset.mode);
      updateProviderFields(b.dataset.mode, VoiceEngine.getConfig());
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
      state.set.voiceLock = e.target.checked; saveState(); updateLockPill();
    });
    $('#strictSeg').addEventListener('click', e => {
      const b = e.target.closest('[data-strict]'); if (!b || !window.VoiceEngine) return;
      VoiceEngine.setThreshold(b.dataset.strict); setSegmentActive('strictSeg', 'data-strict', b.dataset.strict);
    });
    $('#recordSampleBtn').addEventListener('click', async () => {
      if (!window.VoiceEngine) return;
      const btn = $('#recordSampleBtn'); const box = $('#verifyResult');
      btn.disabled = true; btn.textContent = 'Recording (~2.6s)…';
      try {
        const res = await VoiceEngine.recordEnrollmentSample(2600);
        if (res && res.ok) {
          ui.enrollSamples.push(res);
          if (ui.enrollSamples.length >= 3) {
            const enrollRes = await VoiceEngine.enroll(ui.enrollSamples.slice(0, 3), { label: state.set.owner || 'Shop Owner' });
            ui.enrollSamples = []; box.hidden = false;
            if (!enrollRes || !enrollRes.ok) {
              box.className = 'verify-result fail';
              box.textContent = `Enrollment failed (${enrollRes?.reason || 'unknown'}). Please record 3 clear samples again.`;
            } else {
              box.className = 'verify-result ok';
              box.textContent = 'Owner voiceprint enrolled with 3 samples ✓';
            }
          } else {
            box.hidden = false; box.className = 'verify-result ok';
            box.textContent = `Sample ${ui.enrollSamples.length}/3 saved. Record ${3 - ui.enrollSamples.length} more.`;
          }
          renderVoiceprintUI(); updateLockPill();
        } else {
          box.hidden = false; box.className = 'verify-result fail';
          box.textContent = `Could not capture clear speech (${res?.reason || 'quiet'}). Speak closer to the mic.`;
        }
      } catch (err) {
        box.hidden = false; box.className = 'verify-result fail';
        box.textContent = err?.message || 'Microphone permission denied.';
      } finally { btn.disabled = false; btn.textContent = t('btn_record_sample'); }
    });
    $('#testVerifyBtn').addEventListener('click', async () => {
      if (!window.VoiceEngine) return;
      const box = $('#verifyResult');
      if (!VoiceEngine.hasVoiceprint()) {
        box.hidden = false; box.className = 'verify-result fail'; box.textContent = 'Enroll 3 samples first.'; return;
      }
      const btn = $('#testVerifyBtn'); btn.disabled = true; btn.textContent = 'Listening (~2.2s)…';
      try {
        const sample = await VoiceEngine.recordEnrollmentSample(2200);
        if (!sample || !sample.ok) {
          box.hidden = false; box.className = 'verify-result fail'; box.textContent = 'Not enough speech detected.';
        } else {
          const check = await VoiceEngine.verifySpeaker(sample);
          box.hidden = false; box.className = `verify-result ${check.verified ? 'ok' : 'fail'}`;
          box.textContent = `${check.verified ? 'MATCHED ✓' : 'REJECTED ✕'} · Similarity ${check.pct}% (threshold ${check.thresholdPct}%)`;
        }
      } catch (err) {
        box.hidden = false; box.className = 'verify-result fail'; box.textContent = err?.message || 'Mic error.';
      } finally { btn.disabled = false; btn.textContent = t('btn_test_verify'); }
    });
    $('#savePinBtn').addEventListener('click', () => {
      if (!window.VoiceEngine) return;
      const res = VoiceEngine.setPin($('#pinInput').value.trim());
      if (res && res.ok) { $('#pinInput').value = ''; $('#pinStatusTxt').textContent = 'Confirmation PIN saved ✓'; }
      else $('#pinStatusTxt').textContent = res?.reason || 'Enter 4 to 6 digits';
    });
    $('#clearPinBtn').addEventListener('click', () => {
      if (window.VoiceEngine) { VoiceEngine.clearPin(); $('#pinStatusTxt').textContent = 'No PIN set'; }
    });

    // Data backups
    $('#exportJsonBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url;
      a.download = `bolkhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} JSON backup downloaded.`;
    });
    $('#importJsonInput').addEventListener('change', async e => {
      const file = e.target.files?.[0]; if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (!Array.isArray(data.c) || !Array.isArray(data.i) || !Array.isArray(data.l)) throw new Error('Invalid backup file');
        state = Object.assign({}, getEmptySeed(), data, { set: Object.assign({}, getEmptySeed().set, data.set || {}) });
        saveState(); applyTheme(); applyLang();
        $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Imported ${state.c.length} customers, ${state.l.length} entries.`;
      } catch (err) {
        $('#dataStatus').innerHTML = `${statusMarkSvg('err')} Import failed: ${esc(err.message)}`;
      } finally { e.target.value = ''; }
    });
    $('#exportAllCsvBtn').addEventListener('click', () => {
      if (!window.Reports) return;
      const res = Reports.exportCsv(state.l, { period: 'all', customers: state.c });
      $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Exported ${res.rowCount} rows`;
    });

    // Onboarding
    $('#onboardForm').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const shop = String(fd.get('shop') || '').trim();
      const owner = String(fd.get('owner') || '').trim();
      if (!shop || !owner) return;
      state.set.shop = shop; state.set.owner = owner;
      state.set.phone = String(fd.get('phone') || '').replace(/\D/g, '').slice(-10);
      state.set.businessType = String(fd.get('businessType') || 'General Store');
      state.set.loc = String(fd.get('loc') || '').trim();
      state.set.address = state.set.loc;
      state.set.upi = String(fd.get('upi') || '').trim();
      state.set.gst = String(fd.get('gst') || '').trim();
      state.set.onboardingDone = true;
      const pin = String(fd.get('pin') || '').trim();
      if (pin && /^\d{4,6}$/.test(pin) && window.VoiceEngine) VoiceEngine.setPin(pin);
      saveState(); navigate('counter');
      showToast(`Welcome, ${owner}! ${shop} is ready.`, { allowEdit: false });
    });

    $('#modal').addEventListener('click', e => { if (e.target === $('#modal')) closeModal(); });

    let rz = null;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        $$('.rs').forEach(seg => syncRubberSegment(seg));
        if (ui.route === 'reports' && ui.reportTab === 'overview') drawReportsChart();
        if (ui.tourActive) positionTourStep();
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
    initScrollReveal();
    navigate(parseHashRoute(), false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
