(() => {
  'use strict';

  const STORAGE_KEY = 'bolkhata_v3';
  const SOP_KEY = 'bolkhata_sop_done_v3';
  const TOUR_SEEN_KEY = 'bolkhata_tour_seen_v3';
  const GOALS_SEEN_KEY = 'bolkhata_goals_seen_v5';
  const TRASH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const BACKUP_NUDGE_MS = 7 * 24 * 60 * 60 * 1000;
  const REDUCED_MOTION = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function uid(prefix = 'x') { return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`; }
  function fmtInr(n) {
    const num = Number(n) || 0;
    if (window.Reports && typeof Reports.formatInr === 'function') return Reports.formatInr(num);
    return `${num < 0 ? '-' : ''}₹${Math.abs(Math.round(num * 100) / 100).toLocaleString('en-IN')}`;
  }
  function fmtDate(ts) { return new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }); }
  function fmtTime(ts) { return new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }); }
  function fmtTimer(sec) { const s = Math.max(0, Math.floor(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function fmtBalance(bal) {
    const n = Number(bal) || 0;
    if (n < 0) return { text: `${t('advance')} ${fmtInr(Math.abs(n))}`, cls: 'bal-adv' };
    if (n === 0) return { text: t('settled'), cls: 'bal-zero' };
    return { text: fmtInr(n), cls: 'bal-due' };
  }
  function isStockIn(dir) { return dir === 1 || dir === 'in' || Number(dir) > 0; }

  const HERO_WORDS = {
    en: ['credit', 'payments', 'stock', 'receipts', 'reports'],
    hinglish: ['udhaar', 'payment', 'stock', 'parchi', 'reports'],
    hi: ['उधार', 'भुगतान', 'स्टॉक', 'पर्ची', 'रिपोर्ट']
  };

  /* ═══════════ STRICT 3-WAY DICTIONARY (en | hinglish | hi) ═══════════ */
  const I18N = {
    en: {
      nav_home: 'Home', nav_counter: 'Counter', nav_reports: 'Reports', nav_manual: 'Manual',
      nav_settings: 'Settings', nav_onboarding: 'Shop Setup', nav_cta: 'Open Counter', theme_label: 'Theme',
      hero_prefix: 'One app for your',
      hero_sub: 'The voice-first ledger for Indian shops. Speak once to keep customers, credit, payments, and stock connected.',
      hero_cta_primary: 'Open Counter Ledger',
      hc_1: 'VOICE', hc_2: 'LEDGER', hc_3: 'INVENTORY', hc_4: 'WHATSAPP',
      intro_tag: 'What is BolKhata',
      intro_copy: 'BolKhata replaces messy paper registers with effortless voice entries. Speak a sale at the counter, protect it with your own voice, and send clean payment reminders in seconds.',
      dist_left: 'Too many things pulling you away', dist_right: 'from serving your counter',
      pain_1: 'Lost paper page?', pain_2: 'Who owes what?', pain_3: 'Hands full at rush?', pain_4: 'Duplicate names?',
      pain_5: 'Missed stock count?', pain_6: 'Awkward reminders?', pain_7: 'Month-end math?', pain_8: 'Wrong amount typed?',
      demo_head: 'That’s why BolKhata exists',
      dt_overview: 'Overview', dt_ledger: 'Ledger', dt_stock: 'Stock', dt_share: 'Share',
      tax_kicker: 'the paper-book tax', tax_title: 'Your shop shouldn’t lose hours like this',
      tc_1: 'Paper Register', tc_1d: 'Smudged pages, torn corners, zero search.',
      tc_2: 'Calculator', tc_2d: 'Re-adding columns every closing night.',
      tc_3: 'Stock Notebook', tc_3d: 'Out of sync with what actually sold.',
      tc_4: 'Memory', tc_4d: 'Guessing totals when two names match.',
      tc_5: 'Manual SMS', tc_5d: 'Typing payment links one by one.',
      tc_6: 'Spreadsheets', tc_6d: 'Slow to tap during morning rush hour.',
      ts_1v: '6+ books', ts_1l: 'replaced in one place', ts_2v: '4+ hrs', ts_2l: 'lost weekly reconciling',
      orb_left: 'Your whole ledger, in one app', orb_right: 'Everything on it, connected.', orb_you: 'Your shop',
      oc_1: 'Voice', oc_2: 'Credit', oc_3: 'Payments', oc_4: 'Stock', oc_5: 'Receipts', oc_6: 'Reports',
      all_title: 'BolKhata', all_sub: 'All of the above', all_price: '₹0 / local',
      lb_kicker: 'Zero friction start', lb_title: 'Move in without losing control',
      hl_head: 'Everything around your shop, handled',
      hl1_t: 'Voice Capture', hl1_d: 'Speak naturally in English, Hinglish, or Hindi while serving the counter.',
      hl1_b1: 'Instant local recognition', hl1_b2: 'Tap or push-to-talk', hl1_b3: 'Multi-item sentences', hl1_b4: 'Optional cloud STT',
      hl2_t: 'Credit & Payments', hl2_d: 'Track every customer balance with timestamps and instant undo protection.',
      hl2_b1: 'Clear balance history', hl2_b2: 'Duplicate-name picker', hl2_b3: '8-second undo fuse', hl2_b4: 'Advance balance support',
      hl3_t: 'Stock Tracking', hl3_d: 'Keep shelf counts in sync with low-stock nudges and one-tap restocks.',
      hl3_b1: 'Unit & fraction math', hl3_b2: 'Low-stock alerts', hl3_b3: 'Quick +1 / −1 buttons', hl3_b4: 'Auto movement log',
      hl4_t: 'Owner Voice Lock', hl4_d: 'Enroll 3 quick samples so casual taps do not alter your ledger.',
      hl4_b1: '3-sample voice setup', hl4_b2: 'Adjustable strictness', hl4_b3: '4–6 digit PIN override', hl4_b4: 'Live similarity test',
      hl5_t: 'Receipts & WhatsApp', hl5_d: 'Record a payment, show a scannable UPI QR, tear the receipt paid, and remind politely.',
      hl5_b1: 'Offline UPI QR code', hl5_b2: 'Tear-to-settle receipt', hl5_b3: 'One-tap WhatsApp text', hl5_b4: 'Customer PDF link',
      hl6_t: 'Reports & Statements', hl6_d: 'Spin the period wheel for 1M–1Y totals, trend curves, CSV exports, and A4 PDFs.',
      hl6_b1: 'Curved period wheel', hl6_b2: 'Credit vs collected chart', hl6_b3: 'Formula-safe CSV', hl6_b4: 'Printable A4 statements',
      fold_kicker: 'Organized automatically', fold_title: 'Go back to serving customers',
      fold_sub: 'Every entry drops neatly into the right tab — ready whenever you need to check or share.',
      fd_1: 'Credit', fd_2: 'Payments', fd_3: 'Stock', fd_4: 'Receipts', fd_5: 'Reports', fd_6: 'Manual', fd_7: 'Backup',
      ph1_pill: 'CAPTURE', ph1_title: 'Fast enough for rush hour', ph1_sub: 'Log credit, payments, and stock without breaking eye contact.',
      fc1_tag: 'Voice', fc1_t: 'Natural speech entry', fc2_tag: 'Multi-item', fc2_t: 'One sentence, two updates', fc3_tag: 'Units', fc3_t: 'Fractions & conversions',
      ph2_pill: 'PROTECT', ph2_title: 'Built-in safety checks', ph2_sub: 'Prevent wrong names, double taps, and accidental edits.',
      fc4_tag: 'Voice Lock', fc4_t: 'Owner check + PIN', fc5_tag: 'Undo', fc5_t: '8-second safety timer', fc6_tag: 'Picker', fc6_t: 'Duplicate name guard',
      ph3_pill: 'RECOVER', ph3_title: 'Collect with clarity', ph3_sub: 'Make paying back effortless for every regular customer.',
      fc7_tag: 'UPI QR', fc7_t: 'Instant offline QR', fc8_tag: 'Reminders', fc8_t: 'One-tap WhatsApp text', fc9_tag: 'Statements', fc9_t: 'A4 PDF & CSV exports',
      wf_kicker: 'Built for real counters', wf_title: 'Workflows that fit your shop',
      wf1_t: 'General & Grocery Stores', wf1_d: 'Log daily household credit, track staples, and send monthly payment summaries without paper clutter.',
      wf2_t: 'Dairy & Sweets', wf2_d: 'Update morning crates and regular customer balances hands-free during peak rush hours.',
      wf3_t: 'Chemist & Pharmacy', wf3_d: 'Keep clean timestamped records for regular families with printable A4 account statements.',
      wf4_t: 'Hardware & Wholesale', wf4_d: 'Track bulk stock movements, larger balances, and share instant UPI QR payment receipts.',
      pl_std: 'Standard', pl_cloud: 'Cloud Voice', pl_byok: 'Optional BYOK', pl_free_tag: '100% Free Core', pl_inc_h: 'What’s included',
      rm_kicker: 'The roadmap', rm_title: 'No fake promises. Just the actual plan.',
      rm1_t: 'Voice Core & Ledger', rm2_t: 'Receipts & Statements', rm3_t: 'Owner Voice Lock', rm4_t: 'Multi-Counter Sync',
      rdy_kicker: 'Ready when you are', rdy_title: 'Ready for an easier way to run your shop?',
      rdy_sub: 'Start with a clean empty ledger in under a minute — or explore with a sample shop anytime.',
      clk_sub: 'Indian shops still rely on paper ledgers',
      faq_kicker: 'FAQ', faq_title: 'Good questions, straight answers.',
      ow_1: 'Speak', ow_2: 'once,', ow_3: 'track', ow_4: 'everything',
      out_title: 'Start your ledger here', out_sub: 'Clean, private, and ready for your counter.',
      btn_tutorial: '? Tutorial', btn_reminders: 'Reminders', btn_close_day: 'Close Day', btn_voice_log: 'Voice Log',
      goal_kicker: 'Quick start', goal_title: 'What do you want to start with?',
      goal_sub: 'Pick one or more — we’ll open the right panel first.',
      goal_credit: 'Track Customer Credit', goal_stock: 'Track Shop Stock',
      goal_suppliers: 'Track Suppliers (To Pay)', goal_reminders: 'Send Payment Reminders',
      goal_continue: 'Start Using Counter →',
      kpi_credit: 'Total Credit Due', kpi_collected: 'Collected Today', kpi_low: 'Low Stock Alerts',
      panel_customers: 'Customer Credit Ledger', panel_inventory: 'Store Inventory', panel_suppliers: 'Suppliers (To Pay)',
      btn_add_customer: '+ Add Customer', btn_add_item: '+ Add Item', btn_add_supplier: '+ Add Supplier',
      btn_open_both: 'Open All Panels', btn_collapse_both: 'Collapse Panels',
      cf_all: 'All', cf_overdue: 'Overdue', cf_advance: 'Advance', cf_settled: 'Settled',
      search_cust: 'Search customer, address, phone…', search_ledger: 'Search entries…',
      typed_ph: 'Speak or type command…',
      mic_ready: 'Tap the mic and speak…', mic_listening: 'Listening… speak clearly', mic_processing: 'Processing…',
      cust_empty: 'No customers yet. Add your first customer to begin tracking credit.',
      stock_empty: 'No items yet. Add products to keep track of stock levels.',
      sup_empty: 'No suppliers yet. Add wholesale suppliers to track amounts to pay.',
      btn_load_sample: 'Load sample shop',
      btn_add_credit: '+ Add Credit', btn_pay_share: 'Payment & Share',
      btn_sup_bill: '+ Purchase (To Pay)', btn_sup_pay: 'Record Payment Paid',
      rep_kicker: 'Analytics & statements', rep_title: 'Reports & Statements',
      lbl_from: 'From', lbl_to: 'To', btn_apply: 'Apply',
      rk_credit: 'Total Credit Issued', rk_collected: 'Total Collected', rk_net: 'Net Pending',
      btn_export_csv: 'Export CSV', btn_export_pdf: 'Print / Save PDF', btn_preview_receipt: 'Preview Receipt',
      rep_empty: 'Your reports appear automatically after your first entry.',
      rtab_overview: 'Overview', rtab_receipt: 'Receipt Preview', rtab_table: 'Ledger Table',
      chart_title: 'Credit vs Collected Trend', lg_credit: 'Credit', lg_collected: 'Collected',
      top_cust_title: 'Top Credit Customers', top_item_title: 'Top Stock Movement',
      ticket_title: 'Interactive Receipt', ticket_sub: 'Drag the bottom stub downward or tap the button to mark a balance paid.',
      ledger_db_title: 'Ledger Entries',
      man_kicker: 'Owner Guide', man_title: 'Simple 7-Step Shop Playbook',
      man_sub: 'Quick, friendly steps you can read in 2 minutes or print as an 8-page booklet.',
      man_print: 'Print / Save Manual PDF', man_try: 'Open Counter →',
      man_progress_lbl: 'Checklist Progress', tip_label: 'Tip',
      set_title: 'Settings', set_sub: 'Manage your shop details, language, theme, voice engine, and backups.',
      set_open_wiz: 'Open Setup Wizard', set_shop_h: 'Shop Profile',
      lbl_shop: 'Shop Name', lbl_owner: 'Owner Name', lbl_phone: 'Business Phone',
      lbl_biz_type: 'Business Type', lbl_address: 'Address / Location', lbl_upi: 'Merchant UPI ID',
      lbl_gst: 'GSTIN (optional)', lbl_pin_opt: 'Security PIN (optional, 4–6 digits for Voice Lock override)',
      set_app_h: 'Appearance & Language', lbl_dark: 'Dark Mode', lbl_high_contrast: 'High-Contrast Sunlight Mode',
      lbl_lang: 'Interface Language',
      lbl_voice_fb: 'Voice Readback & Chime', set_voice_h: 'Voice Engine & Speech Providers',
      lbl_trigger: 'Mic Trigger Mode', trig_tap: 'Tap to toggle', trig_ptt: 'Hold PTT',
      lbl_stt_lang: 'Default Speech Language', lbl_stt_mode: 'Speech Engine Provider',
      mode_local: 'Local Web Speech', mode_sarvam: 'Sarvam Saaras v4', mode_gemini: 'Gemini AI',
      lbl_persist_keys: 'Remember keys in browser storage (unchecked = session only)',
      btn_save_provider: 'Save Provider Settings',
      set_lock_h: 'Owner Voiceprint Lock & Security PIN',
      set_lock_sub: 'Optional local voice check to help prevent accidental entries by others.',
      lbl_enable_lock: 'Enable Lock', enroll_h: '1. Enroll Owner Voice (3 short samples, ~2.6s each)',
      enroll_tip: 'Speak naturally in a normal tone: “Add two hundred rupees credit to my account and update stock.”',
      btn_record_sample: 'Record Sample', btn_test_verify: 'Live Test Verify',
      lbl_strictness: 'Verification Strictness', lbl_pin_setup: '2. Confirmation PIN Override (4–6 digits)',
      btn_save_pin: 'Save PIN', btn_clear_pin: 'Clear',
      bio_h: '3. Device Fingerprint / Face Unlock (Optional WebAuthn)',
      bio_desc: 'Use your phone or laptop’s built-in lock to unlock Owner mode faster. Always falls back to your 4–6 digit Owner PIN if unavailable.',
      btn_bio_enable: 'Enable Fingerprint / Face Unlock', btn_bio_disable: 'Disable',
      set_staff_h: 'Staff & Roles',
      set_staff_sub: 'Add Cashier or Helper profiles with optional PIN and credit limit. Client-side counter deterrence on this device.',
      btn_add_staff: '+ Add Staff',
      set_data_h: 'Data Management & Backups',
      btn_export_json: 'Export JSON Backup', btn_import_json: 'Import JSON Backup', btn_export_all_csv: 'Export CSV (All Time)',
      btn_csv_import: 'Bulk CSV Import', btn_save_home: 'Save to Home Screen',
      ft_privacy: 'Privacy Policy', ft_terms: 'Terms & Conditions', ft_cookies: 'Cookie Settings',
      ob_kicker: 'Shop setup', ob_title: 'Configure Your Shop Account',
      ob_note: 'Add your store details so receipts, UPI QR codes, and PDF statements carry your branding. Everything stays privately on this device.',
      ob_save: 'Save Shop & Open Counter →', ob_skip: 'Back to Home',
      advance: 'Advance', settled: 'Settled', due: 'Due',
      lock_on: 'Voice Lock: On', lock_off: 'Voice Lock: Off', lock_need_vp: 'Voice Lock: Enroll',
      recovery_rate: 'Credit Recovery Rate', no_data: 'No records in this range.',
      undo: 'Undo', edit: 'Edit', respeak: 'Speak again', clear_vp: 'Clear Voiceprint', reset_demo: 'Reset All Data',
      full_shop_stmt: 'Full Shop Statement', all_types: 'All Types', all_custs: 'All Customers',
      type_credit: 'Credit', type_payment: 'Payment', type_stock: 'Stock',
      type_sup_purchase: 'Supplier Bill', type_sup_payment: 'Supplier Paid',
      tear_cta: 'Tear to mark paid →', tear_done: 'Marked Paid & Settled!',
      tour_skip: 'Skip', tour_back: 'Back', tour_next: 'Next →', tour_done: 'Done',
      customers_unit: 'customers', items_unit: 'items', suppliers_unit: 'suppliers',
      not_understood: 'Could not understand that. Try “Add 200 rupees credit to Alex”.',
      which_prefix: 'Which',
      ps_record_pay: '1. Quick Record Payment', ps_qr_head: '2. Scan UPI QR to Pay',
      ps_receipt_head: '3. Interactive Receipt', ps_wa_head: '4. WhatsApp Reminder',
      ps_sched_head: '5. Reminder Schedule',
      ps_pdf_btn: 'Download Customer PDF Statement', ps_save_pay: 'Save Payment',
      ps_send_wa: 'Send on WhatsApp ↗', ps_copy_upi: 'Copy UPI ID', ps_copy_msg: 'Copy Text',
      ow_this_month: 'This Month', ow_1m: '1 Month', ow_3m: '3 Months', ow_6m: '6 Months', ow_1y: '1 Year', ow_all: 'All Time', ow_custom: 'Custom',
      lang_code: 'EN'
    },
    hinglish: {
      nav_home: 'Home', nav_counter: 'Counter', nav_reports: 'Reports', nav_manual: 'Manual',
      nav_settings: 'Settings', nav_onboarding: 'Dukaan Setup', nav_cta: 'Counter Kholein', theme_label: 'Theme',
      hero_prefix: 'Ek app aapke',
      hero_sub: 'Bharat ki dukaanon ke liye voice-first ledger. Ek baar boliye — customers, udhaar, payment aur stock jude rahenge.',
      hero_cta_primary: 'Counter Kholein',
      hc_1: 'VOICE', hc_2: 'KHATA', hc_3: 'STOCK', hc_4: 'WHATSAPP',
      intro_tag: 'BolKhata kya hai',
      intro_copy: 'BolKhata purane kagaz ke register ki jagah aasaan voice entry laata hai. Counter par sale boliye, apni awaaz se lock karein aur seconds mein reminder bhejein.',
      dist_left: 'Bahut si cheezein dhyan todti hain', dist_right: 'counter sambhalne se',
      pain_1: 'Page kho gaya?', pain_2: 'Kis par kitna baki?', pain_3: 'Bheed mein haath busy?', pain_4: 'Ek jaise naam?',
      pain_5: 'Stock bhool gaye?', pain_6: 'Reminder kaise bhejein?', pain_7: 'Mahine ka hisaab?', pain_8: 'Galat amount type?',
      demo_head: 'Isliye bana hai BolKhata',
      dt_overview: 'Overview', dt_ledger: 'Ledger', dt_stock: 'Stock', dt_share: 'Share',
      tax_kicker: 'paper-book ka nuksaan', tax_title: 'Aapki dukaan ka waqt aise nahi jaana chahiye',
      orb_left: 'Poora khata, ek hi app mein', orb_right: 'Sab kuch aapas mein juda.', orb_you: 'Aapki dukaan',
      lb_kicker: 'Zero friction start', lb_title: 'Control khoye bina shift karein',
      hl_head: 'Dukaan ka har kaam, sambhla hua',
      fold_kicker: 'Apne aap organized', fold_title: 'Customers par dhyan dein',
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
      rep_kicker: 'Analytics & statements', rep_title: 'Reports aur Statements',
      lbl_from: 'Se', lbl_to: 'Tak', btn_apply: 'Lagayein',
      rk_credit: 'Kul Udhaar Diya', rk_collected: 'Kul Jama Mila', rk_net: 'Net Baki',
      btn_export_csv: 'CSV Export', btn_export_pdf: 'Print / PDF Save', btn_preview_receipt: 'Parchi Dekhein',
      rep_empty: 'Pehli entry ke baad reports apne aap yahan dikhengi.',
      rtab_overview: 'Overview', rtab_receipt: 'Parchi Preview', rtab_table: 'Ledger Table',
      chart_title: 'Udhaar vs Jama Trend', lg_credit: 'Udhaar', lg_collected: 'Jama',
      top_cust_title: 'Top Udhaar Customers', top_item_title: 'Top Stock Movement',
      ticket_title: 'Interactive Parchi', ticket_sub: 'Neeche ka stub kheenchiye ya button dabakar paid mark karein.',
      ledger_db_title: 'Ledger Entries',
      man_kicker: 'Owner Guide', man_title: 'Aasaan 7-Step Shop Playbook',
      man_sub: '2 minute mein padhein ya 8-page PDF booklet print kar lein.',
      man_print: 'Manual PDF Print / Save', man_try: 'Counter Kholein →',
      man_progress_lbl: 'Checklist Progress', tip_label: 'Tip',
      set_title: 'Settings', set_sub: 'Dukaan details, bhasha, theme, voice engine aur backups manage karein.',
      set_open_wiz: 'Setup Wizard Kholein', set_shop_h: 'Dukaan Profile',
      advance: 'Advance', settled: 'Chukta', due: 'Baki',
      lock_on: 'Voice Lock: On', lock_off: 'Voice Lock: Off', lock_need_vp: 'Voice Lock: Enroll',
      recovery_rate: 'Recovery Rate', no_data: 'Is range mein koi record nahi hai.',
      undo: 'Undo', edit: 'Badlein', respeak: 'Phir bolein', clear_vp: 'Voiceprint Hatayein', reset_demo: 'Saara Data Reset',
      full_shop_stmt: 'Poori Dukaan ka Statement', all_types: 'Saare Types', all_custs: 'Saare Customers',
      type_credit: 'Udhaar', type_payment: 'Jama', type_stock: 'Stock',
      tear_cta: 'Paid karne ke liye faadein →', tear_done: 'Chukta mark ho gaya!',
      tour_skip: 'Skip', tour_back: 'Peeche', tour_next: 'Aage →', tour_done: 'Done',
      customers_unit: 'customers', items_unit: 'items',
      not_understood: 'Samajh nahi aaya. Try karein: “Ramesh ke 200 udhaar likho”.',
      which_prefix: 'Kaunse',
      ps_record_pay: '1. Jaldi Payment Darj Karein', ps_qr_head: '2. UPI QR Scan karke Pay Karein',
      ps_receipt_head: '3. Interactive Parchi', ps_wa_head: '4. WhatsApp Reminder',
      ps_pdf_btn: 'Customer PDF Statement Download', ps_save_pay: 'Payment Save',
      ps_send_wa: 'WhatsApp par Bhejein ↗', ps_copy_upi: 'UPI ID Copy', ps_copy_msg: 'Text Copy',
      ow_this_month: 'Is Mahine', ow_1m: '1 Month', ow_3m: '3 Months', ow_6m: '6 Months', ow_1y: '1 Year', ow_all: 'All Time', ow_custom: 'Custom',
      lang_code: 'HING'
    },
    hi: {
      nav_home: 'होम', nav_counter: 'काउंटर', nav_reports: 'रिपोर्ट्स', nav_manual: 'मैनुअल',
      nav_settings: 'सेटिंग्स', nav_onboarding: 'दुकान सेटअप', nav_cta: 'काउंटर खोलें', theme_label: 'थीम',
      hero_prefix: 'एक ऐप आपके',
      hero_sub: 'भारतीय दुकानों के लिए वॉइस-फ़र्स्ट लेज़र। एक बार बोलें — ग्राहक, उधार, भुगतान और स्टॉक जुड़े रहेंगे।',
      hero_cta_primary: 'काउंटर खोलें',
      hc_1: 'वॉइस', hc_2: 'खाता', hc_3: 'स्टॉक', hc_4: 'व्हाट्सऐप',
      intro_tag: 'BolKhata क्या है',
      intro_copy: 'BolKhata पुराने कागज़ के रजिस्टर की जगह आसान वॉइस एंट्री लाता है। काउंटर पर बिक्री बोलें, अपनी आवाज़ से लॉक करें और सेकंडों में रिमाइंडर भेजें।',
      dist_left: 'बहुत सी चीज़ें ध्यान हटाती हैं', dist_right: 'आपके काउंटर से',
      demo_head: 'इसीलिए बना है BolKhata',
      tax_kicker: 'रजिस्टर का नुक़सान', tax_title: 'आपकी दुकान का समय ऐसे नहीं जाना चाहिए',
      orb_left: 'पूरा खाता, एक ही ऐप में', orb_right: 'सब कुछ आपस में जुड़ा।', orb_you: 'आपकी दुकान',
      lb_kicker: 'आसान शुरुआत', lb_title: 'कंट्रोल खोए बिना शिफ्ट करें',
      hl_head: 'दुकान का हर काम, सँभला हुआ',
      fold_kicker: 'अपने आप व्यवस्थित', fold_title: 'ग्राहकों पर ध्यान दें',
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
      rep_kicker: 'एनालिटिक्स व स्टेटमेंट', rep_title: 'रिपोर्ट्स और स्टेटमेंट',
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
      set_open_wiz: 'सेटअप विज़र्ड खोलें', set_shop_h: 'दुकान प्रोफ़ाइल',
      advance: 'एडवांस', settled: 'चुकता', due: 'बकाया',
      lock_on: 'वॉइस लॉक: चालू', lock_off: 'वॉइस लॉक: बंद', lock_need_vp: 'वॉइस लॉक: रजिस्टर',
      recovery_rate: 'वसूली दर', no_data: 'इस अवधि में कोई डेटा नहीं है।',
      undo: 'अंडू', edit: 'बदलें', respeak: 'फिर बोलें', clear_vp: 'वॉइसप्रिंट हटाएँ', reset_demo: 'सारा डेटा रीसेट',
      full_shop_stmt: 'पूरी दुकान का स्टेटमेंट', all_types: 'सभी प्रकार', all_custs: 'सभी ग्राहक',
      type_credit: 'उधार', type_payment: 'जमा', type_stock: 'स्टॉक',
      tear_cta: 'चुकता करने के लिए फाड़ें →', tear_done: 'चुकता दर्ज हो गया!',
      tour_skip: 'छोड़ें', tour_back: 'पीछे', tour_next: 'आगे →', tour_done: 'हो गया',
      customers_unit: 'ग्राहक', items_unit: 'आइटम',
      not_understood: 'यह समझ नहीं आया। बोलकर या लिखकर फिर कोशिश करें।',
      which_prefix: 'कौनसे',
      ps_record_pay: '1. तुरंत भुगतान दर्ज करें', ps_qr_head: '2. UPI QR स्कैन कर भुगतान करें',
      ps_receipt_head: '3. इंटरैक्टिव पर्ची', ps_wa_head: '4. व्हाट्सऐप रिमाइंडर',
      ps_pdf_btn: 'ग्राहक PDF स्टेटमेंट डाउनलोड', ps_save_pay: 'भुगतान सेव',
      ps_send_wa: 'व्हाट्सऐप पर भेजें ↗', ps_copy_upi: 'UPI ID कॉपी', ps_copy_msg: 'मैसेज कॉपी',
      btn_reminders: 'रिमाइंडर', btn_close_day: 'दिन बंद करें', btn_voice_log: 'वॉइस लॉग',
      panel_suppliers: 'सप्लायर (देना है)', btn_add_supplier: '+ सप्लायर जोड़ें',
      btn_sup_bill: '+ खरीद बिल', btn_sup_pay: 'भुगतान किया',
      sup_empty: 'अभी कोई सप्लायर नहीं है। थोक विक्रेता जोड़कर बकाया ट्रैक करें।',
      cf_all: 'सभी', cf_overdue: 'बकाया देर', cf_advance: 'एडवांस', cf_settled: 'चुकता',
      goal_kicker: 'तेज़ शुरुआत', goal_title: 'पहले क्या शुरू करना चाहते हैं?',
      goal_sub: 'एक या अधिक चुनें — वही पैनल पहले खुलेगा।',
      goal_credit: 'ग्राहक उधार ट्रैक', goal_stock: 'दुकान स्टॉक ट्रैक',
      goal_suppliers: 'सप्लायर (देना है)', goal_reminders: 'पेमेंट रिमाइंडर भेजें',
      goal_continue: 'काउंटर शुरू करें →',
      lbl_high_contrast: 'धूप हाई-कंट्रास्ट मोड', btn_csv_import: 'CSV इम्पोर्ट', btn_save_home: 'होम स्क्रीन पर सेव',
      type_sup_purchase: 'सप्लायर बिल', type_sup_payment: 'सप्लायर भुगतान', suppliers_unit: 'सप्लायर',
      ps_sched_head: '5. रिमाइंडर शेड्यूल',
      ft_privacy: 'प्राइवेसी पॉलिसी', ft_terms: 'नियम व शर्तें', ft_cookies: 'कुकी सेटिंग्स',
      ow_this_month: 'इस महीने', ow_1m: '1 माह', ow_3m: '3 माह', ow_6m: '6 माह', ow_1y: '1 वर्ष', ow_all: 'सभी समय', ow_custom: 'कस्टम',
      lang_code: 'हिं'
    }
  };

  const FAQ_ITEMS = [
    {
      q: { en: 'Do I need any technical setup or monthly server fees?', hinglish: 'Kya koi technical setup ya server fee lagti hai?', hi: 'क्या कोई तकनीकी सेटअप या सर्वर फ़ीस लगती है?' },
      a: { en: 'No. BolKhata runs right in your browser and stores your ledger on this device. No sign-up wall and no backend server required.', hinglish: 'Nahi. BolKhata seedha browser mein chalta hai aur data isi device par rehta hai.', hi: 'नहीं। BolKhata सीधे ब्राउज़र में चलता है और सारा डेटा इसी डिवाइस पर रहता है।' }
    },
    {
      q: { en: 'How does Owner Voice Lock protect my counter?', hinglish: 'Owner Voice Lock counter kaise bachata hai?', hi: 'ओनर वॉइस लॉक काउंटर की सुरक्षा कैसे करता है?' },
      a: { en: 'When switched on, it compares the speaker against 3 short samples you recorded to discourage accidental entries. Pair it with a 4–6 digit PIN in noisy shops.', hinglish: 'On karne par yeh aapki 3 samples se awaaz milata hai. Shor wali dukaan mein PIN saath rakhein.', hi: 'चालू रहने पर यह आपके 3 सैंपल से आवाज़ मिलाता है। शोर वाली दुकान में साथ में PIN रखें।' }
    },
    {
      q: { en: 'Can I use BolKhata completely free without API keys?', hinglish: 'Kya bina API key ke free chalega?', hi: 'क्या बिना API की के पूरी तरह फ़्री चलेगा?' },
      a: { en: 'Yes. Standard mode uses your browser’s speech engine and our local parser with zero API keys. Cloud Voice (Sarvam Saaras v4 / Gemini AI) is strictly optional BYOK.', hinglish: 'Haan. Standard mode bina API key ke chalta hai. Cloud Voice optional BYOK hai.', hi: 'हाँ। स्टैंडर्ड मोड बिना किसी API की के चलता है। क्लाउड वॉइस केवल वैकल्पिक है।' }
    },
    {
      q: { en: 'Which languages does the voice ledger understand?', hinglish: 'Voice ledger kaunsi bhashayein samajhta hai?', hi: 'वॉइस लेज़र कौन सी भाषाएँ समझता है?' },
      a: { en: 'Speak naturally in English, Hinglish, or Hindi (including Devanagari speech and numbers). Switch your interface language anytime between English, Hinglish, and Hindi.', hinglish: 'English, Hinglish aur Hindi (Devanagari sahit) aaram se samajhta hai. Kabhi bhi language badlein.', hi: 'इंग्लिश, हिंग्लिश और हिंदी (देवनागरी सहित) आसानी से समझता है। कभी भी भाषा बदलें।' }
    },
    {
      q: { en: 'What if I say the wrong amount or there are duplicate names?', hinglish: 'Galat amount ya ek jaise naam ho to kya hoga?', hi: 'ग़लत रकम या एक जैसे नाम हों तो क्या होगा?' },
      a: { en: 'Every entry triggers an 8-second Undo fuse plus Edit button. When two customers share a name, a clean picker pops up so you always update the right account.', hinglish: 'Har entry par 8-second Undo aur Edit button milta hai. Same naam par picker khulta hai.', hi: 'हर एंट्री पर 8-सेकंड अंडू और एडिट बटन मिलता है। एक जैसे नाम पर पिकर खुलता है।' }
    },
    {
      q: { en: 'Where is my shop data saved?', hinglish: 'Meri dukaan ka data kahan save hota hai?', hi: 'मेरी दुकान का डेटा कहाँ सेव होता है?' },
      a: { en: 'Everything stays privately in local browser storage. Download a JSON backup from Settings before switching devices or clearing browser history.', hinglish: 'Sab kuch isi browser mein private rehta hai. Phone badalne se pehle JSON backup download kar lein.', hi: 'सब कुछ इसी ब्राउज़र में निजी रहता है। फ़ोन बदलने से पहले JSON बैकअप डाउनलोड करें।' }
    },
    {
      q: { en: 'Can I share payment reminders and printable statements?', hinglish: 'Kya payment reminders aur PDF statements share kar sakte hain?', hi: 'क्या पेमेंट रिमाइंडर और PDF स्टेटमेंट शेयर कर सकते हैं?' },
      a: { en: 'Yes. Open any customer to record a payment, display an offline UPI QR code, send a polite WhatsApp reminder, or download an A4 PDF statement.', hinglish: 'Haan. Customer kholkar payment darj karein, UPI QR dikhayein, WhatsApp reminder aur A4 PDF bhejein.', hi: 'हाँ। ग्राहक खोलकर भुगतान दर्ज करें, UPI QR दिखाएँ, व्हाट्सऐप रिमाइंडर और A4 PDF भेजें।' }
    }
  ];

  const TOUR_STEPS = [
    { sel: '#tourStoreStrip', title: { en: 'Your Store Name', hinglish: 'Aapki Dukaan ka Naam', hi: 'आपकी दुकान का नाम' }, desc: { en: 'Tap your store name anytime to rename it inline.', hinglish: 'Dukaan ka naam yahin tap karke seedha badlein.', hi: 'दुकान का नाम यहीं टैप करके तुरंत बदलें।' } },
    { sel: '#tourKpis', title: { en: '3 Live Summary Tiles', hinglish: '3 Live Summary Tiles', hi: '3 लाइव सारांश कार्ड' }, desc: { en: 'Track Total Credit Due, Collected Today, and Low Stock Alerts at a glance.', hinglish: 'Baki udhaar, aaj ki vasooli aur low stock ek nazar mein dekhein.', hi: 'कुल बकाया, आज की वसूली और कम स्टॉक एक नज़र में देखें।' } },
    { sel: '#tourPanels', title: { en: 'Ledger & Inventory Bars', hinglish: 'Ledger aur Stock Bars', hi: 'खाता और स्टॉक पैनल' }, desc: { en: 'Both start neatly folded. Tap one to expand, or open both side by side.', hinglish: 'Dono band shuru hote hain. Ek kholein ya neeche button se dono saath dekhein.', hi: 'दोनों साफ़ बंद रहते हैं। एक खोलें या दोनों साथ देखें।' } },
    { sel: '#creditPanel', title: { en: 'Swipe Left & Share', hinglish: 'Baayein Swipe aur Share', hi: 'बाएँ स्वाइप और शेयर' }, desc: { en: 'Swipe any customer left for WhatsApp & Delete. Tap to open Payment, UPI QR & Receipt.', hinglish: 'Customer ko baayein swipe karke WhatsApp/Delete karein ya tap karke Payment & Share kholein.', hi: 'ग्राहक को बाएँ स्वाइप कर व्हाट्सऐप/डिलीट करें या टैप करके भुगतान व शेयर खोलें।' } },
    { sel: '#voicePill', title: { en: 'Voice Mic Pill', hinglish: 'Voice Mic Pill', hi: 'वॉइस माइक बटन' }, desc: { en: 'Tap the mic and speak naturally, or type right next to it.', hinglish: 'Mic dabakar aaram se bolein ya bagal mein type karein.', hi: 'माइक दबाकर बोलें या बगल में टाइप करें।' } }
  ];

  const PLAN_DATA = {
    standard: {
      eyebrow: 'Local Browser Edition',
      price: '₹0',
      unit: '/ forever',
      tag: '100% Free Core',
      desc: 'Your full ledger, parser, UPI QR codes, CSV exports, and printable PDFs run right in your browser.',
      items: ['Unlimited local customers & items', 'English, Hinglish & Hindi speech parser', 'Offline ISO UPI QR & tear receipts', 'Formula-safe CSV & A4 PDF statements', '3-sample local Owner Voice Lock']
    },
    cloud: {
      eyebrow: 'Bring Your Own Key (BYOK)',
      price: 'BYOK',
      unit: '/ own key',
      tag: 'Optional BYOK',
      desc: 'Optionally connect Sarvam Saaras v4 or Gemini AI directly from your browser with automatic local fallback.',
      items: ['Everything inside Standard edition', 'Sarvam Saaras v4 Indic transcription', 'Gemini AI structured parsing fallback', 'Session-only or local key storage', 'Zero server fees from BolKhata']
    }
  };

  /* ═══════════ STATE STORE & V5 MIGRATION ═══════════ */
  const DISCOVERY_TIPS = [
    { id: 'itemized', title: 'Itemized Bills + GST', desc: 'Switch + Add Credit to Itemized Bill to pick stock items and auto-calculate GST.', action: 'Try Itemized Bill', run: () => { ui.openPanel = 'credit'; syncCounterPanelsLayout(); if (state.c[0]) openAmountModal({ customer: state.c[0], intent: 'add_udhaar', initialTab: 'itemized' }); else openNewCustomerDrawer(); } },
    { id: 'closing', title: 'Daily Closing Summary', desc: 'Tap Close Day anytime for today’s Cash vs UPI split, net position, and WhatsApp report.', action: 'Open Close Day', run: () => openCloseDayModal() },
    { id: 'reminders', title: 'Scheduled Reminders', desc: 'Set Weekly, 15-day, or Monthly reminders inside any customer’s Payment & Share sheet.', action: 'View Queue', run: () => openRemindersQueueModal() },
    { id: 'csv', title: 'Bulk CSV Import', desc: 'Import customers, suppliers, or stock items in bulk from a spreadsheet.', action: 'Import CSV', run: () => openCsvImportModal() },
    { id: 'voicelock', title: 'Owner Voice Lock', desc: 'Enroll 3 short voice samples and a 4–6 digit PIN to deter accidental entries.', action: 'Open Settings', run: () => navigate('settings') },
    { id: 'staff', title: 'Staff & Roles', desc: 'Create Cashier or Helper profiles with credit limits and optional PINs.', action: 'Manage Staff', run: () => { navigate('settings'); setTimeout(() => $('#staffCard')?.scrollIntoView({ behavior: 'smooth' }), 80); } },
    { id: 'install', title: 'Save to Home Screen', desc: 'Pin BolKhata like a handy app icon on Android Chrome or iPhone Safari.', action: 'See Guide', run: () => openSaveHomeModal() }
  ];

  // Compact pure-JS SHA-256 (FIPS 180-4) so salted staff PIN hashing works offline & on HTTP too
  function sha256Hex(ascii) {
    const str = unescape(encodeURIComponent(String(ascii)));
    const rightRotate = (v, a) => (v >>> a) | (v << (32 - a));
    const maxWord = Math.pow(2, 32);
    let result = '';
    const words = [];
    const bitLen = str.length * 8;
    const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const k = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    let padded = str + '\x80';
    while (padded.length % 64 - 56) padded += '\x00';
    for (let i = 0; i < padded.length; i++) {
      const j = padded.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = (bitLen / maxWord) | 0;
    words[words.length] = bitLen;
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, j += 16);
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        if (i >= 16) {
          const w15 = w[i - 15], w2 = w[i - 2];
          w[i] = (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0;
        }
        const a = hash[0], e = hash[4];
        const temp1 = (hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i] + w[i]) | 0;
        const temp2 = ((rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]))) | 0;
        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function makeSalt() {
    try {
      const a = new Uint8Array(8);
      crypto.getRandomValues(a);
      return Array.from(a).map(x => x.toString(16).padStart(2, '0')).join('');
    } catch { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
  }
  function hashStaffPin(pin, salt) { return sha256Hex(`${salt}:${pin}:bolkhata_staff_v5`); }

  function getEmptySeed() {
    if (window.BolKhataDemo && typeof BolKhataDemo.emptySeed === 'function') return BolKhataDemo.emptySeed();
    return {
      c: [], i: [], l: [], suppliers: [], trash: [], voiceLog: [],
      staff: [{ id: 'owner', name: 'Owner', role: 'owner', pinHash: '', pinSalt: '', maxCreditLimit: 0 }],
      activeStaffId: 'owner',
      meta: { focusGoals: [], dismissedTips: [], lastBackupAt: null, highContrast: false, biometricEnabled: false, biometricCredId: '', cookiePrefs: { necessary: true, fonts: true, voice: true } },
      lang: 'en',
      set: { shop: 'My Store', owner: '', phone: '', loc: '', address: '', gst: '', upi: '', pin: '', voice: true, voiceLock: false, theme: 'light', sttMode: 'local', key: '', sarvamKey: '', businessType: 'General Store', onboardingDone: false }
    };
  }

  function purgeOldTrash(trashArr) {
    const cutoff = Date.now() - TRASH_TTL_MS;
    return (Array.isArray(trashArr) ? trashArr : []).filter(t => t && t.deletedAt && Number(t.deletedAt) >= cutoff);
  }

  function migrateState(raw) {
    const empty = getEmptySeed();
    if (!raw || !Array.isArray(raw.c) || !Array.isArray(raw.i) || !Array.isArray(raw.l)) return empty;
    const customers = raw.c.map(c => Object.assign({
      reminderRule: 'none', nextReminderAt: null, lastReminderAt: null
    }, c));
    const ledger = raw.l.map(e => Object.assign({
      lines: [], subtotal: 0, gstRate: 0, gstAmt: 0, payMethod: null, actorName: 'Owner'
    }, e));
    const staff = Array.isArray(raw.staff) && raw.staff.length
      ? raw.staff.map(s => Object.assign({ id: 'owner', name: 'Owner', role: 'owner', pinHash: '', pinSalt: '', maxCreditLimit: 0 }, s))
      : empty.staff.slice();
    if (!staff.some(s => s.role === 'owner')) staff.unshift(empty.staff[0]);
    const activeStaffId = staff.some(s => s.id === raw.activeStaffId) ? raw.activeStaffId : staff[0].id;
    const meta = Object.assign({}, empty.meta, raw.meta || {}, {
      focusGoals: Array.isArray(raw.meta?.focusGoals) ? raw.meta.focusGoals : [],
      dismissedTips: Array.isArray(raw.meta?.dismissedTips) ? raw.meta.dismissedTips : [],
      cookiePrefs: Object.assign({ necessary: true, fonts: true, voice: true }, raw.meta?.cookiePrefs || {})
    });
    return {
      c: customers,
      i: raw.i,
      l: ledger,
      suppliers: Array.isArray(raw.suppliers) ? raw.suppliers : [],
      trash: purgeOldTrash(raw.trash),
      voiceLog: Array.isArray(raw.voiceLog) ? raw.voiceLog.slice(0, 200) : [],
      staff,
      activeStaffId,
      meta,
      lang: ['en', 'hinglish', 'hi'].includes(raw.lang) ? raw.lang : 'en',
      set: Object.assign({}, empty.set, raw.set || {})
    };
  }

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return migrateState(parsed);
    } catch { return getEmptySeed(); }
  }

  let state = loadState();
  let sopDone = {};
  try { sopDone = JSON.parse(localStorage.getItem(SOP_KEY) || '{}') || {}; } catch { sopDone = {}; }

  const ui = {
    route: 'home', openPanel: null, sideBySide: false, reportPeriod: '3m', reportTab: 'overview',
    customRange: null, openCustId: null, openSupId: null, custFilter: 'all',
    flashIds: new Set(), ticketCustId: null, enrollSamples: [],
    undoSnapshot: null, undoVoiceLogId: null,
    toastTimer: null, toastFuseAnim: null, toastRemainingMs: 0, toastStartTs: 0, toastPaused: false,
    chartPoints: [], wheelRaf: 0, wheelCur: 2, wheelTarget: 2, tourIdx: 0, tourActive: false,
    wfIdx: 0, demoTab: 'overview', cloudPlan: false, motionMounted: null,
    navWeightHandle: null, navDualHandle: null,
    tipIdx: 0, backupNudgeDismissed: false, payMethod: 'cash', selectedGoals: new Set()
  };

  function getActiveStaff() { return state.staff.find(s => s.id === state.activeStaffId) || state.staff[0] || { id: 'owner', name: 'Owner', role: 'owner', maxCreditLimit: 0 }; }
  function isOwnerRole() { return getActiveStaff().role === 'owner'; }
  function canPermanentDelete() { return isOwnerRole(); }
  function canEditSettings() { return isOwnerRole(); }
  function getOwnerStaff() { return state.staff.find(s => s.role === 'owner') || state.staff[0]; }
  function hasAnyOwnerAuth() {
    const owner = getOwnerStaff();
    return Boolean((window.VoiceEngine && VoiceEngine.hasPin()) || (owner && owner.pinHash) || (state.meta.biometricEnabled && state.meta.biometricCredId));
  }
  function verifyOwnerPinValue(pin) {
    const clean = String(pin || '').trim();
    if (!clean) return false;
    if (window.VoiceEngine && VoiceEngine.hasPin() && VoiceEngine.verifyPin(clean)) return true;
    const owner = getOwnerStaff();
    if (owner && owner.pinHash && owner.pinSalt && hashStaffPin(clean, owner.pinSalt) === owner.pinHash) return true;
    return false;
  }
  function verifyStaffPin(staff, pin) {
    if (!staff) return false;
    if (staff.role === 'owner') return verifyOwnerPinValue(pin);
    if (!staff.pinHash) return true;
    return hashStaffPin(String(pin || '').trim(), staff.pinSalt) === staff.pinHash;
  }
  function moveToTrash(kind, data) {
    if (!data) return;
    state.trash.unshift({ id: uid('tr'), kind, data: JSON.parse(JSON.stringify(data)), deletedAt: Date.now() });
    state.trash = purgeOldTrash(state.trash).slice(0, 300);
  }
  function logVoiceEvent({ transcript = '', source = 'voice', parsedSummary = '', confidence = null, status = 'Saved' }) {
    const entry = {
      id: uid('vl'), t: Date.now(),
      transcript: String(transcript || '').slice(0, 240),
      source, parsedSummary: String(parsedSummary || '').slice(0, 220),
      confidence: confidence != null && isFinite(confidence) ? Math.round(Number(confidence) * (Number(confidence) <= 1 ? 100 : 1)) : null,
      status
    };
    state.voiceLog.unshift(entry);
    if (state.voiceLog.length > 200) state.voiceLog.length = 200;
    return entry.id;
  }

  function nextReminderTimestamp(rule, fromTs = Date.now()) {
    const base = new Date(fromTs);
    if (rule === 'weekly') return base.getTime() + 7 * 86400000;
    if (rule === 'biweekly') return base.getTime() + 15 * 86400000;
    if (rule === 'monthly') { base.setMonth(base.getMonth() + 1); return base.getTime(); }
    return null;
  }
  function getDueReminderCustomers() {
    const endOfToday = new Date(); endOfToday.setHours(23, 59, 59, 999);
    return state.c.filter(c => (Number(c.bal) || 0) > 0 && c.reminderRule && c.reminderRule !== 'none' && c.nextReminderAt != null && Number(c.nextReminderAt) <= endOfToday.getTime());
  }

  function t(key) { return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key; }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
    if (window.VoiceEngine) VoiceEngine.setContext({ customers: state.c, items: state.i, uiLang: state.lang });
  }
  function saveSop() { try { localStorage.setItem(SOP_KEY, JSON.stringify(sopDone)); } catch {} }
  function snapshot() {
    return JSON.stringify({
      c: state.c, i: state.i, l: state.l, suppliers: state.suppliers, trash: state.trash,
      recent: window.Parser ? Parser.recent.slice() : []
    });
  }
  function restoreSnapshot(snapStr) {
    if (!snapStr) return;
    try {
      const s = JSON.parse(snapStr);
      state.c = s.c; state.i = s.i; state.l = s.l;
      if (Array.isArray(s.suppliers)) state.suppliers = s.suppliers;
      if (Array.isArray(s.trash)) state.trash = s.trash;
      if (window.Parser && Array.isArray(s.recent)) { Parser.recent.length = 0; s.recent.forEach(x => Parser.recent.push(x)); }
      saveState(); renderCounter(); if (ui.route === 'reports') renderReports();
    } catch {}
  }

  /* ═══════════ HOME RICH DEMO WORKSPACE (ZERO FAKE NAMES!) ═══════════ */
  function buildHeatCells() {
    const levels = ['l0','l1','l2','l0','l3','l2','l1','l2','l3','l1','l0','l2','l3','l2','l1','l0','l2','l3','l3','l2','l1','l0','l1','l2','l3','l1','l2','l0','l2','l3','l2','l1','l3','l2','l1'];
    return levels.map(l => `<i class="${l}"></i>`).join('');
  }

  function renderDemoAppTab(tab) {
    ui.demoTab = tab || 'overview';
    $$('#demoAppTabs .lp-app-tab').forEach(b => {
      const on = b.dataset.dtab === ui.demoTab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const body = $('#demoAppBody');
    if (!body) return;
    if (ui.demoTab === 'overview') {
      body.innerHTML = `
        <div class="dm-card dm-card--lime">
          <span class="mono" style="font-size:.66rem;font-weight:700">VOICE QUICK</span>
          <span class="dm-title">Speak a counter entry in 3 seconds</span>
          <span class="dm-speak-pill">▶ Speak</span>
        </div>
        <div class="dm-card">
          <div style="display:flex;justify-content:space-between;align-items:center"><span class="dm-title">Today’s Reminders</span><span class="mono" style="font-size:.62rem;background:#efefec;padding:2px 6px;border-radius:99px">2 due</span></div>
          <div class="dm-rem-row"><span class="dm-rem-dot"></span><span>Evening follow-up</span></div>
          <div class="dm-rem-row"><span class="dm-rem-dot" style="background:#aac2aa"></span><span>Restock staples list</span></div>
        </div>
        <div class="dm-card">
          <div class="dm-heat-head"><span class="dm-heat-num">97</span><span class="dm-sub mono">entries</span></div>
          <div class="dm-heat-grid" aria-hidden="true">${buildHeatCells()}</div>
        </div>
        <div class="dm-note-strip">
          <div class="dm-note-tile is-dark">
            <div class="dm-mini-wave" aria-hidden="true"><i style="height:8px"></i><i style="height:16px"></i><i style="height:10px"></i><i style="height:18px"></i><i style="height:7px"></i><i style="height:14px"></i></div>
            <span class="dm-title">Morning Sales Note</span>
            <span class="dm-sub mono">09:15 AM</span>
          </div>
          <div class="dm-note-tile">
            <span class="mono" style="font-size:.6rem;background:#f3bd77;width:fit-content;padding:2px 6px;border-radius:99px">STOCK</span>
            <span class="dm-title">Restock Checklist</span>
            <span class="dm-sub">3 low alerts</span>
          </div>
          <div class="dm-note-tile is-dark">
            <div class="dm-mini-wave" aria-hidden="true"><i style="height:12px"></i><i style="height:6px"></i><i style="height:17px"></i><i style="height:11px"></i><i style="height:15px"></i><i style="height:8px"></i></div>
            <span class="dm-title">Payment Summary</span>
            <span class="dm-sub mono">Verified</span>
          </div>
          <div class="dm-note-tile" style="background:#bce6fa">
            <span class="mono" style="font-size:.6rem;background:#000;color:#fff;width:fit-content;padding:2px 6px;border-radius:99px">PDF</span>
            <span class="dm-title">Monthly Statement</span>
            <span class="dm-sub">Ready to export</span>
          </div>
        </div>
      `;
    } else if (ui.demoTab === 'ledger') {
      body.innerHTML = `
        <div class="dm-card dm-card--wide">
          <div class="dm-title">Recent Credit &amp; Payment Flow</div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding:.35rem 0;border-top:1px solid rgba(0,0,0,.07)"><span class="mskel w40"></span><span class="mpill">Credit</span></div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding:.35rem 0;border-top:1px solid rgba(0,0,0,.07)"><span class="mskel w60"></span><span class="mpill mpill--coral">Payment</span></div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding:.35rem 0;border-top:1px solid rgba(0,0,0,.07)"><span class="mskel w50"></span><span class="mpill mpill--dark"></span></div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding:.35rem 0;border-top:1px solid rgba(0,0,0,.07)"><span class="mskel w70"></span><span class="mpill mpill--soft"></span></div>
        </div>
      `;
    } else if (ui.demoTab === 'stock') {
      body.innerHTML = `
        <div class="dm-card dm-card--span2">
          <div class="dm-title">Shelf Capacity Overview</div>
          <div style="display:flex;align-items:center;gap:.8rem"><span class="mskel w40"></span><div class="mbar"><i style="width:82%"></i></div></div>
          <div style="display:flex;align-items:center;gap:.8rem"><span class="mskel w50"></span><div class="mbar"><i style="width:24%;background:#fa8e66"></i></div></div>
          <div style="display:flex;align-items:center;gap:.8rem"><span class="mskel w60"></span><div class="mbar"><i style="width:62%"></i></div></div>
        </div>
        <div class="dm-card" style="background:#fa8e66;color:#000"><span class="dm-title">Low Stock Alert</span><div class="mpill mpill--dark" style="width:58px;height:26px;margin-top:auto"></div></div>
      `;
    } else {
      body.innerHTML = `
        <div class="dm-card" style="align-items:center"><div class="lp-mock-qr" aria-hidden="true"><i></i><i></i><i></i><i></i></div><span class="dm-sub mono">UPI QR READY</span></div>
        <div class="dm-card dm-card--span2 dm-card--sky"><span class="dm-title">Polite WhatsApp Reminder</span><span class="mskel w70"></span><span class="mskel w50"></span><span class="dm-speak-pill" style="margin-top:auto;background:#059669;color:#fff">Send ↗</span></div>
      `;
    }
  }

  function renderPlanCard() {
    const data = ui.cloudPlan ? PLAN_DATA.cloud : PLAN_DATA.standard;
    $('#planHeroCard')?.classList.toggle('is-cloud', ui.cloudPlan);
    $('#planSwitch')?.setAttribute('aria-checked', ui.cloudPlan ? 'true' : 'false');
    if ($('#planEyebrow')) $('#planEyebrow').textContent = data.eyebrow;
    if ($('#planPrice')) $('#planPrice').textContent = data.price;
    if ($('#planPriceUnit')) $('#planPriceUnit').textContent = data.unit;
    if ($('#planTag')) $('#planTag').textContent = data.tag;
    if ($('#planDesc')) $('#planDesc').textContent = data.desc;
    const ul = $('#planIncList');
    if (ul) ul.innerHTML = data.items.map(it => `<li>${esc(it)}</li>`).join('');
  }

  function renderWorkflowCarousel() {
    const track = $('#wfTrack');
    const count = $('#wfCount');
    if (!track || !count) return;
    const maxIdx = 3;
    ui.wfIdx = Math.max(0, Math.min(maxIdx, ui.wfIdx));
    count.textContent = `0${ui.wfIdx + 1} / 04`;
    const first = $('.lp-wf-card', track);
    const step = first ? first.offsetWidth + 16 : 320;
    track.style.transform = `translateX(${-ui.wfIdx * step}px)`;
  }

  /* ═══════════ LOOPSII MOTION INTEGRATION ═══════════ */
  function syncNavInverse() {
    const isDarkTheme = document.documentElement.dataset.theme === 'dark';
    if (isDarkTheme) { document.body.classList.add('is-inverse-nav'); return; }
    if (ui.route !== 'home') { document.body.classList.remove('is-inverse-nav'); return; }
    const navRect = $('#lpNavBody')?.getBoundingClientRect();
    const darkBand = $('#lpDistraction')?.getBoundingClientRect();
    if (!navRect || !darkBand) { document.body.classList.remove('is-inverse-nav'); return; }
    const overlaps = navRect.bottom > darkBand.top && navRect.top < darkBand.bottom;
    document.body.classList.toggle('is-inverse-nav', overlaps);
  }

  function mountLoopsiiHome() {
    if (!window.LoopsiiMotion) return;
    destroyNavHandles();
    document.body.classList.remove('is-compact');
    ui.motionMounted = LoopsiiMotion.mountHome({
      homeEl: '#v-home',
      navEl: '#lpNav',
      bodyEl: document.body,
      mosaicContainer: '#heroMosaic',
      phraseEl: '#heroRotateWord',
      words: HERO_WORDS[state.lang] || HERO_WORDS.en,
      clockCanvas: '#confettiClock',
      dissolveCanvas: '#pixelDissolve',
      forceCompact: false,
      preloaderOpts: { el: '#lpPreloader', navEl: '#lpNav', durationMs: 520 }
    });
    syncNavInverse();
  }

  function destroyNavHandles() {
    try { ui.navWeightHandle?.destroy?.(); } catch {}
    try { ui.navDualHandle?.destroy?.(); } catch {}
    ui.navWeightHandle = null;
    ui.navDualHandle = null;
  }

  function unmountLoopsiiHome() {
    destroyNavHandles();
    if (window.LoopsiiMotion && typeof LoopsiiMotion.unmountHome === 'function') {
      LoopsiiMotion.unmountHome();
    }
    ui.motionMounted = null;
    document.body.classList.add('is-compact');
    syncNavInverse();
    if (window.LoopsiiMotion) {
      ui.navWeightHandle = LoopsiiMotion.initWeightHover('#lpNav');
      ui.navDualHandle = LoopsiiMotion.initDualButtons('#lpNav');
    }
  }

  /* ═══════════ AUDIO CHIME & READBACK ═══════════ */
  function playChime(type = 'ok') {
    if (!state.set.voice) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ctx = new AC(); const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'sine'; const now = ctx.currentTime;
      osc.frequency.setValueAtTime(type === 'ok' ? 523.25 : 300, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'ok' ? 659.25 : 210, now + 0.11);
      gain.gain.setValueAtTime(0.05, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(now); osc.stop(now + 0.21);
      setTimeout(() => ctx.close().catch(() => {}), 300);
    } catch {}
  }
  function speak(text) {
    if (!state.set.voice || !text || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = state.lang === 'hi' ? 'hi-IN' : 'en-IN'; u.rate = 1.03;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  /* ═══════════ SHARED WIDGETS ═══════════ */
  function syncRubberSegment(segEl, activeBtn) {
    if (!segEl) return;
    const thumb = segEl.querySelector('.rs__thumb');
    const btn = activeBtn || segEl.querySelector('[aria-selected="true"], [aria-pressed="true"]');
    if (!thumb || !btn) return;
    if (btn.offsetWidth > 0) { thumb.style.width = `${btn.offsetWidth}px`; thumb.style.transform = `translateX(${btn.offsetLeft}px)`; }
  }
  function setSegmentActive(segId, attr, value) {
    const seg = document.getElementById(segId); if (!seg) return;
    let active = null;
    $$('.rs__btn', seg).forEach(b => {
      const m = b.getAttribute(attr) === value;
      if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', m ? 'true' : 'false');
      else b.setAttribute('aria-pressed', m ? 'true' : 'false');
      if (m) active = b;
    });
    requestAnimationFrame(() => syncRubberSegment(seg, active));
  }
  function statusMarkSvg(st = 'idle') {
    const cross = st === 'err' ? '<path d="M7 7l6 6M13 7l-6 6" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/>' : '<path class="sm__check" pathLength="1" d="M6 10.5l2.8 2.8L14.5 7.2"/>';
    return `<svg class="sm" data-state="${st}" viewBox="0 0 20 20" aria-hidden="true"><circle class="sm__ring" cx="10" cy="10" r="8"/>${cross}</svg>`;
  }
  function renderContextMeter(container, { pct, title, subtitle, breakdown = [] }) {
    if (!container) return;
    const wasOpen = container.classList.contains('open');
    const clamped = Math.max(0, Math.min(100, Math.round(pct || 0)));
    const count = 32; const filled = Math.round((clamped / 100) * count);
    const colActive = document.documentElement.dataset.theme === 'dark' ? '#c4f041' : '#000000';
    const colTrack = document.documentElement.dataset.theme === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
    let lines = '';
    for (let i = 0; i < count; i++) lines += `<line x1="40" y1="6" x2="40" y2="14" stroke="${i < filled ? colActive : colTrack}" stroke-width="3" stroke-linecap="round" transform="rotate(${(360 * i) / count} 40 40)"/>`;
    const rowsHtml = breakdown.map(b => `<div class="cm__row"><span><i class="cm__swatch" style="background:${esc(b.color)}"></i>${esc(b.label)}</span><strong class="mono">${esc(b.value)}</strong></div>`).join('');
    container.classList.toggle('open', wasOpen);
    container.innerHTML = `<div class="cm__panel"><button class="cm__toggle" type="button" aria-expanded="${wasOpen ? 'true' : 'false'}"><svg class="cm__dial" viewBox="0 0 80 80">${lines}</svg><span class="cm__meta"><span class="cm__percent">${clamped}%</span><span class="cm__reading">${esc(title)}</span><small>${esc(subtitle)}</small></span><span class="cm__chev">▾</span></button><div class="cm__clip"><div class="cm__list">${rowsHtml}</div></div></div>`;
    $('.cm__toggle', container)?.addEventListener('click', () => {
      const next = !container.classList.contains('open');
      container.classList.toggle('open', next);
      $('.cm__toggle', container).setAttribute('aria-expanded', next ? 'true' : 'false');
    });
  }
  function createFuseButton({ label, armLabel, doneLabel, duration = 3800, onCommit }) {
    const wrap = document.createElement('span'); wrap.className = 'fuse-btn'; wrap.dataset.phase = 'idle';
    wrap.innerHTML = `<button type="button" class="fuse-btn__face fuse-btn__idle">${esc(label)}</button><button type="button" class="fuse-btn__face fuse-btn__undo"><span>${esc(armLabel)}</span><span class="fuse-btn__bar"></span></button><span class="fuse-btn__face fuse-btn__settled" aria-live="polite">${esc(doneLabel)}</span>`;
    const idleBtn = $('.fuse-btn__idle', wrap); const undoBtn = $('.fuse-btn__undo', wrap); const bar = $('.fuse-btn__bar', wrap);
    let anim = null;
    idleBtn.addEventListener('click', () => {
      wrap.dataset.phase = 'armed';
      if (typeof bar.animate === 'function' && !REDUCED_MOTION) {
        anim = bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration, easing: 'linear', fill: 'forwards' });
        anim.onfinish = () => { if (wrap.dataset.phase !== 'armed') return; wrap.dataset.phase = 'settled'; anim = null; if (onCommit) onCommit(); setTimeout(() => { wrap.dataset.phase = 'idle'; }, 1600); };
      } else {
        const tm = setTimeout(() => { if (wrap.dataset.phase !== 'armed') return; wrap.dataset.phase = 'settled'; if (onCommit) onCommit(); setTimeout(() => { wrap.dataset.phase = 'idle'; }, 1600); }, duration);
        anim = { cancel: () => clearTimeout(tm), pause: () => {}, play: () => {} };
      }
      undoBtn.focus();
    });
    undoBtn.addEventListener('click', () => { if (anim) { anim.cancel(); anim = null; } wrap.dataset.phase = 'idle'; idleBtn.focus(); });
    wrap.addEventListener('pointerenter', () => { if (anim && wrap.dataset.phase === 'armed') anim.pause?.(); });
    wrap.addEventListener('pointerleave', () => { if (anim && wrap.dataset.phase === 'armed') anim.play?.(); });
    return wrap;
  }
  function animateCount(el, target, { format = 'int' } = {}) {
    if (!el) return;
    if (REDUCED_MOTION) { el.textContent = format === 'inr' ? fmtInr(target) : String(Math.round(target)); return; }
    const prev = Number(el.dataset.curVal || 0); el.dataset.curVal = String(target); const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / 400); const v = prev + (target - prev) * (1 - Math.pow(1 - p, 3));
      el.textContent = format === 'inr' ? fmtInr(v) : String(Math.round(v));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ═══════════ THEME & 3-WAY LANGUAGE ═══════════ */
  function applyTheme() {
    const dark = state.set.theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    if (state.meta && state.meta.highContrast) document.documentElement.dataset.contrast = 'high';
    else delete document.documentElement.dataset.contrast;
    if ($('#themeIcon')) $('#themeIcon').textContent = dark ? '☀' : '☾';
    if ($('#tgTheme')) $('#tgTheme').checked = dark;
    if ($('#tgHighContrast')) $('#tgHighContrast').checked = Boolean(state.meta && state.meta.highContrast);
    if ($('#sideThemeBtn')) $('#sideThemeBtn').innerHTML = `${dark ? '☀' : '☾'} <span>${esc(t('theme_label'))}</span>`;
    syncNavInverse();
    if (ui.route === 'reports') { drawReportsChart(); renderReports(); }
  }
  function toggleTheme() { state.set.theme = state.set.theme === 'dark' ? 'light' : 'dark'; saveState(); applyTheme(); }
  function cycleLang() { const order = ['en', 'hinglish', 'hi']; setLang(order[(order.indexOf(state.lang) + 1) % order.length]); }
  function setLang(lang) { state.lang = ['en', 'hinglish', 'hi'].includes(lang) ? lang : 'en'; saveState(); applyLang(); }

  function applyLang() {
    document.documentElement.lang = state.lang === 'hi' ? 'hi' : 'en';
    $$('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key && (I18N[state.lang]?.[key] || I18N.en[key])) el.textContent = t(key);
    });
    if ($('#custSearch')) $('#custSearch').placeholder = t('search_cust');
    if ($('#ledgerSearch')) $('#ledgerSearch').placeholder = t('search_ledger');
    if ($('#typedInput')) $('#typedInput').placeholder = t('typed_ph');
    if ($('#langBtn')) $('#langBtn').textContent = t('lang_code');
    if ($('#sideLangBtn')) $('#sideLangBtn').textContent = t('lang_code');
    const trLine = $('#transcriptLine');
    if (trLine && (!window.VoiceEngine || VoiceEngine.getState() === 'idle')) trLine.textContent = t('mic_ready');

    const lt = $('#ledgerTypeSel');
    if (lt) {
      const cur = lt.value;
      lt.innerHTML = `<option value="">${esc(t('all_types'))}</option><option value="udhaar">${esc(t('type_credit'))}</option><option value="jama">${esc(t('type_payment'))}</option><option value="stock">${esc(t('type_stock'))}</option><option value="supplier_purchase">${esc(t('type_sup_purchase'))}</option><option value="supplier_payment">${esc(t('type_sup_payment'))}</option>`;
      lt.value = cur;
    }

    setSegmentActive('langSeg', 'data-lang', state.lang);
    renderFaq();
    updateLockPill();
    renderCounter();
    if (ui.route === 'reports') renderReports();
    if (ui.route === 'manual') renderManual();
    if (ui.route === 'settings') renderSettings();

    if (ui.motionMounted && ui.motionMounted.heroMosaic && typeof ui.motionMounted.heroMosaic.setWords === 'function') {
      ui.motionMounted.heroMosaic.setWords(HERO_WORDS[state.lang] || HERO_WORDS.en);
    }
    if (window.LoopsiiMotion && typeof LoopsiiMotion.reinitText === 'function') {
      LoopsiiMotion.reinitText(document);
    }
    requestAnimationFrame(() => $$('.rs').forEach(seg => syncRubberSegment(seg)));
  }

  /* ═══════════ ROUTER ═══════════ */
  const VALID_ROUTES = ['home', 'counter', 'reports', 'manual', 'settings', 'onboarding'];
  function parseHashRoute() {
    const raw = (location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    return raw === 'stats' ? 'reports' : (VALID_ROUTES.includes(raw) ? raw : 'home');
  }
  function navigate(route, push = true) {
    const target = VALID_ROUTES.includes(route) ? route : 'home';
    if (push && location.hash !== `#${target}`) { location.hash = `#${target}`; return; }
    ui.route = target;
    document.body.classList.toggle('route-home', target === 'home');
    closeDrawer(); endTour(false);

    $$('.view').forEach(v => v.classList.toggle('active', v.id === `v-${target}`));
    $$('[data-route]').forEach(el => {
      if (el.classList.contains('nl') || el.classList.contains('si')) el.classList.toggle('active', el.getAttribute('data-route') === target);
    });

    const isCounter = target === 'counter';
    document.body.classList.toggle('has-dock', isCounter);
    if ($('#dock')) $('#dock').hidden = !isCounter;

    window.scrollTo({ top: 0, behavior: 'auto' });

    if (target === 'home') {
      renderDemoAppTab(ui.demoTab);
      renderPlanCard();
      renderWorkflowCarousel();
      mountLoopsiiHome();
    } else {
      unmountLoopsiiHome();
    }

    if (target === 'counter') {
      renderCounter();
      const showGoals = shouldShowGoalWelcome();
      if (!showGoals && !localStorage.getItem(TOUR_SEEN_KEY)) setTimeout(() => startTour(), 320);
    }
    if (target === 'reports') renderReports();
    if (target === 'manual') renderManual();
    if (target === 'settings') renderSettings();
    if (target === 'onboarding') renderOnboarding();

    requestAnimationFrame(() => $$('.rs').forEach(seg => syncRubberSegment(seg)));
  }

  /* ═══════════ DRAWER & MODAL ═══════════ */
  function openDrawer() { $('#side').classList.add('open'); $('#scrim').classList.add('open'); $('#side').setAttribute('aria-hidden', 'false'); $('#burger').setAttribute('aria-expanded', 'true'); }
  function closeDrawer() { $('#side').classList.remove('open'); $('#scrim').classList.remove('open'); $('#side').setAttribute('aria-hidden', 'true'); $('#burger').setAttribute('aria-expanded', 'false'); }
  function openModal(html, { drawer = false, onClose = null } = {}) {
    const modal = $('#modal'); const sheet = $('#modalSheet');
    sheet.className = 'sheet' + (drawer ? ' drawer' : '');
    sheet.innerHTML = html; modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); modal._onClose = onClose;
    const focusEl = sheet.querySelector('input, button, select'); if (focusEl) setTimeout(() => focusEl.focus(), 30);
    return sheet;
  }
  function closeModal() {
    const modal = $('#modal'); if (!modal.classList.contains('open')) return;
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
    if (typeof modal._onClose === 'function') { const cb = modal._onClose; modal._onClose = null; cb(); }
  }

  function renderFaq() {
    const wrap = $('#faqList'); if (!wrap) return;
    wrap.innerHTML = FAQ_ITEMS.map((item, idx) => `
      <div class="faq-item${idx === 0 ? ' open' : ''}">
        <button class="faq-q" type="button" aria-expanded="${idx === 0 ? 'true' : 'false'}">
          <span>${esc(item.q[state.lang] || item.q.en)}</span>
          <span class="faq-plus" aria-hidden="true">+</span>
        </button>
        <div class="faq-clip"><div class="faq-a"><p>${esc(item.a[state.lang] || item.a.en)}</p></div></div>
      </div>
    `).join('');
    $$('.faq-q', wrap).forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item'); const open = !item.classList.contains('open');
        item.classList.toggle('open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* ═══════════ COUNTER CONSOLE (100% PRESERVED!) ═══════════ */
  function updateLockPill() {
    const dot = $('#lockStatusDot'); const txt = $('#lockStatusText');
    if (!dot || !txt || !window.VoiceEngine) return;
    const enabled = VoiceEngine.isLockEnabled(); const hasVp = VoiceEngine.hasVoiceprint();
    dot.classList.toggle('on', enabled && hasVp);
    txt.textContent = enabled && hasVp ? t('lock_on') : (enabled && !hasVp ? t('lock_need_vp') : t('lock_off'));
  }
  function shouldShowGoalWelcome() {
    return ui.route === 'counter' &&
      !(state.meta?.focusGoals?.length) &&
      !localStorage.getItem(GOALS_SEEN_KEY) &&
      !state.c.length && !state.i.length && !(state.suppliers?.length);
  }
  function syncGoalWelcomeCard() {
    const card = $('#goalWelcomeCard'); if (!card) return;
    const show = shouldShowGoalWelcome();
    card.hidden = !show;
    if (show) {
      $$('.goal-opt', card).forEach(btn => {
        btn.setAttribute('aria-pressed', ui.selectedGoals.has(btn.dataset.goal) ? 'true' : 'false');
      });
    }
  }
  function syncBackupNudge() {
    const bar = $('#backupNudgeBar'); if (!bar) return;
    const last = state.meta?.lastBackupAt ? Number(state.meta.lastBackupAt) : null;
    const overdue = last == null ? (state.l.length > 0) : (Date.now() - last > BACKUP_NUDGE_MS);
    const show = ui.route === 'counter' && !ui.backupNudgeDismissed && state.l.length > 0 && overdue;
    bar.hidden = !show;
    if (show && $('#backupNudgeText')) {
      $('#backupNudgeText').textContent = last == null
        ? 'Save your first JSON backup so your shop data stays safe on this device.'
        : `Last backup was ${Math.floor((Date.now() - last) / 86400000)} days ago. Save a fresh JSON copy.`;
    }
  }
  function getAvailableTips() {
    const dismissed = new Set(state.meta?.dismissedTips || []);
    return DISCOVERY_TIPS.filter(tip => !dismissed.has(tip.id));
  }
  function syncTipStrip() {
    const strip = $('#nextTipStrip'); if (!strip) return;
    const avail = getAvailableTips();
    const show = ui.route === 'counter' && avail.length > 0 && !shouldShowGoalWelcome();
    strip.hidden = !show;
    if (!show) return;
    const tip = avail[ui.tipIdx % avail.length];
    if ($('#tipStripTitle')) $('#tipStripTitle').textContent = tip.title;
    if ($('#tipStripDesc')) $('#tipStripDesc').textContent = tip.desc;
    if ($('#tipTryBtn')) $('#tipTryBtn').textContent = tip.action;
    strip.dataset.tipId = tip.id;
  }
  function syncStaffUI() {
    const staff = getActiveStaff();
    if ($('#staffRoleLabel')) $('#staffRoleLabel').textContent = staff.name;
    if ($('#staffRoleDot')) $('#staffRoleDot').dataset.role = staff.role;
    const owner = staff.role === 'owner';
    const resetMount = $('#resetDemoFuseMount');
    if (resetMount) resetMount.style.opacity = owner ? '1' : '0.45';
  }
  function syncCounterPanelsLayout() {
    const grid = $('#tourPanels'), cpCred = $('#creditPanel'), cpStk = $('#stockPanel'), cpSup = $('#suppliersPanel'), btn = $('#toggleBothPanelsBtn');
    if (!grid || !cpCred || !cpStk) return;
    if (ui.sideBySide) {
      grid.dataset.layout = 'side-by-side';
      cpCred.classList.add('is-open'); cpStk.classList.add('is-open'); cpSup?.classList.add('is-open');
      if (btn) btn.textContent = t('btn_collapse_both');
    } else {
      grid.dataset.layout = 'accordion';
      cpCred.classList.toggle('is-open', ui.openPanel === 'credit');
      cpStk.classList.toggle('is-open', ui.openPanel === 'stock');
      cpSup?.classList.toggle('is-open', ui.openPanel === 'suppliers');
      if (btn) btn.textContent = t('btn_open_both');
    }
    $('[data-cp="credit"]', cpCred)?.setAttribute('aria-expanded', cpCred.classList.contains('is-open') ? 'true' : 'false');
    $('[data-cp="stock"]', cpStk)?.setAttribute('aria-expanded', cpStk.classList.contains('is-open') ? 'true' : 'false');
    $('[data-cp="suppliers"]', cpSup)?.setAttribute('aria-expanded', cpSup?.classList.contains('is-open') ? 'true' : 'false');
  }
  function renderCounter() {
    if ($('#counterShopName')) $('#counterShopName').textContent = state.set.shop || 'My Store';
    updateLockPill();
    syncStaffUI();
    syncGoalWelcomeCard();
    syncBackupNudge();
    syncTipStrip();

    const totalCredit = state.c.reduce((s, c) => s + Math.max(0, Number(c.bal) || 0), 0);
    const totalToPay = (state.suppliers || []).reduce((s, sp) => s + Math.max(0, Number(sp.bal) || 0), 0);
    const todayStr = new Date().toDateString();
    let todayCash = 0, todayUpi = 0, todayOther = 0;
    state.l.forEach(e => {
      if (e.partyType === 'supplier' || e.type !== 'jama') return;
      if (new Date(e.t).toDateString() !== todayStr) return;
      const amt = Number(e.amt) || 0;
      const pm = String(e.payMethod || '').toLowerCase();
      if (pm === 'cash' || (!pm && /\bcash\b/i.test(e.note || ''))) todayCash += amt;
      else if (pm === 'upi' || (!pm && /\b(upi|gpay|phonepe|paytm|qr)\b/i.test(e.note || ''))) todayUpi += amt;
      else todayOther += amt;
    });
    const todayCollected = todayCash + todayUpi + todayOther;
    const lowCount = state.i.filter(it => Number(it.stock) <= Number(it.low)).length;

    animateCount($('#kCredit'), totalCredit, { format: 'inr' });
    animateCount($('#kCollected'), todayCollected, { format: 'inr' });
    animateCount($('#kLow'), lowCount);

    const np = $('#netPositionNote');
    if (np) {
      if (totalToPay > 0) {
        np.hidden = false;
        np.textContent = `To Pay ${fmtInr(totalToPay)} · Net ${fmtInr(totalCredit - totalToPay)}`;
      } else np.hidden = true;
    }
    const cs = $('#kCollectedSplit');
    if (cs) {
      if (todayCash > 0 || todayUpi > 0) {
        cs.hidden = false;
        cs.textContent = `Cash ${fmtInr(todayCash)} · UPI ${fmtInr(todayUpi)}`;
      } else cs.hidden = true;
    }
    const dueCount = getDueReminderCustomers().length;
    const rbc = $('#remDueCount');
    if (rbc) { rbc.hidden = dueCount === 0; rbc.textContent = String(dueCount); }

    if ($('#custCountBadge')) $('#custCountBadge').textContent = `${state.c.length} ${t('customers_unit')}`;
    if ($('#itemCountBadge')) $('#itemCountBadge').textContent = `${state.i.length} ${t('items_unit')}`;
    if ($('#supCountBadge')) $('#supCountBadge').textContent = `${(state.suppliers || []).length} ${t('suppliers_unit')}`;
    syncCounterPanelsLayout(); renderCustomerList(); renderInventoryList(); renderSupplierList(); renderDemoChips();
  }
  function formatEntryLinesSub(e) {
    if (!Array.isArray(e.lines) || !e.lines.length) return '';
    const parts = e.lines.slice(0, 3).map(ln => `${ln.name} (${ln.qty}${ln.unit ? ' ' + ln.unit : ''} × ${fmtInr(ln.rate)})`);
    const more = e.lines.length > 3 ? ` +${e.lines.length - 3}` : '';
    const gst = Number(e.gstRate) > 0 ? ` · GST ${e.gstRate}%` : '';
    return `<span class="hist-items-sub">${esc(parts.join(', ') + more + gst)}</span>`;
  }
  function renderCustomerList() {
    const wrap = $('#custList'); if (!wrap) return;
    $$('#custFilterChips .fchip').forEach(b => b.classList.toggle('is-active', b.dataset.cfilter === ui.custFilter));
    if (!state.c.length) {
      wrap.innerHTML = `<div class="empty-state"><div class="empty-ico"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M16 11h6"/></svg></div><p>${esc(t('cust_empty'))}</p><div class="empty-acts"><button type="button" class="pill pill-sm cta" id="emptyAddCustBtn">${esc(t('btn_add_customer'))}</button><button type="button" class="quiet-link" id="emptyCsvCustBtn">${esc(t('btn_csv_import'))}</button><button type="button" class="quiet-link" data-load-sample>${esc(t('btn_load_sample'))}</button></div></div>`;
      $('#emptyAddCustBtn', wrap)?.addEventListener('click', () => openNewCustomerDrawer());
      $('#emptyCsvCustBtn', wrap)?.addEventListener('click', () => openCsvImportModal('customers'));
      return;
    }
    const q = ($('#custSearch')?.value || '').trim().toLowerCase();
    const list = state.c.filter(c => {
      if (q && !`${c.name} ${c.tag || ''} ${c.phone || ''}`.toLowerCase().includes(q)) return false;
      const b = Number(c.bal) || 0;
      if (ui.custFilter === 'advance') return b < 0;
      if (ui.custFilter === 'settled') return b === 0;
      if (ui.custFilter === 'overdue') {
        if (b <= 0) return false;
        const info = window.Reports?.getOverdueInfo ? Reports.getOverdueInfo(c, state.l) : { bucket: 'none' };
        return info.bucket !== 'none';
      }
      return true;
    }).sort((a, b) => (b.lt || 0) - (a.lt || 0));
    if (!list.length) { wrap.innerHTML = `<p class="mut" style="padding:1rem;text-align:center">${esc(t('no_data'))}</p>`; return; }
    wrap.innerHTML = list.map(c => {
      const bal = fmtBalance(c.bal); const isOpen = ui.openCustId === c.id;
      const overdue = (Number(c.bal) || 0) > 0 && window.Reports?.getOverdueInfo ? Reports.getOverdueInfo(c, state.l) : { bucket: 'none', label: '' };
      const agePill = overdue.bucket !== 'none' ? `<span class="age-pill age-${esc(overdue.bucket)}">${esc(overdue.label)}</span>` : '';
      const remTag = c.reminderRule && c.reminderRule !== 'none' ? `<span class="rem-tag">${esc(c.reminderRule)}</span>` : '';
      const hist = state.l.filter(e => e.type !== 'stock' && e.partyType !== 'supplier' && ((e.cid && e.cid === c.id) || e.c === c.name)).sort((a, b) => b.t - a.t).slice(0, 6);
      const histHtml = hist.length ? hist.map(e => {
        const pmTag = e.payMethod ? ` · ${String(e.payMethod).toUpperCase()}` : '';
        const byTag = e.actorName && e.actorName !== 'Owner' ? ` · ${esc(e.actorName)}` : '';
        return `<div class="hist-row"><div><strong>${e.type === 'udhaar' ? '+' : '−'}${esc(fmtInr(e.amt))}</strong><span class="mut"> · ${esc(e.note || (e.type === 'udhaar' ? t('type_credit') : t('type_payment')))}${esc(pmTag)}${byTag}</span>${formatEntryLinesSub(e)}<small>${esc(fmtDate(e.t))} · ${esc(fmtTime(e.t))}</small></div><span class="src-pill src-${esc(e.src || 'demo')}">${esc(e.src || 'demo')}</span></div>`;
      }).join('') : `<small>${esc(t('no_data'))}</small>`;
      return `<div class="sr${isOpen ? ' open' : ''}" data-cid="${esc(c.id)}"><div class="sr__clip"><div class="sr__rail"><button type="button" class="sr__act sr__act--wa" data-act="wa" data-cid="${esc(c.id)}">WhatsApp</button><button type="button" class="sr__act sr__act--del" data-act="del" data-cid="${esc(c.id)}">Delete</button></div><div class="sr__surface" data-act="toggle" data-cid="${esc(c.id)}" tabindex="0" role="button" aria-expanded="${isOpen ? 'true' : 'false'}"><div class="cust-head"><div><div class="cust-name-row"><span class="cust-name">${esc(c.name)}</span>${agePill}${remTag}</div><div class="cust-sub">${esc(c.tag || '—')}${c.phone ? ` · ${esc(c.phone)}` : ''}</div></div><div class="cust-bal"><b class="mono ${bal.cls}">${esc(bal.text)}</b><small>${esc(c.ln || '')}</small></div></div></div></div><div class="cust-acc"><div class="cust-acc__inner"><div class="cust-acc__body"><div class="cust-btns"><button type="button" class="pill pill-sm pill-soft" data-act="credit" data-cid="${esc(c.id)}">${esc(t('btn_add_credit'))}</button><button type="button" class="pill pill-sm cta" data-act="payshare" data-cid="${esc(c.id)}">${esc(t('btn_pay_share'))}</button></div><div class="hist-list">${histHtml}</div></div></div></div></div>`;
    }).join('');
    bindSwipeRows(wrap);
  }
  function bindSwipeRows(root) {
    const RAIL_W = 152;
    const closeAll = except => $$('.sr.swiped', root).forEach(r => { if (r !== except) { r.classList.remove('swiped'); const sf = $('.sr__surface', r); if (sf) sf.style.transform = ''; } });
    $$('.sr', root).forEach(row => {
      const sf = $('.sr__surface', row); if (!sf) return;
      let sx = 0, sy = 0, cx = 0, drag = false, dec = false, open = false;
      sf.addEventListener('pointerdown', e => { if (e.button !== 0) return; sx = e.clientX; sy = e.clientY; cx = open ? -RAIL_W : 0; drag = true; dec = false; });
      sf.addEventListener('pointermove', e => {
        if (!drag) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!dec) { if (Math.hypot(dx, dy) < 10) return; if (Math.abs(dy) > Math.abs(dx)) { drag = false; return; } dec = true; closeAll(row); row.classList.add('dragging'); sf.setPointerCapture?.(e.pointerId); }
        let nx = cx + dx; if (nx > 0) nx = (nx * 20) / (20 + nx); if (nx < -RAIL_W) nx = -RAIL_W - ((-nx - RAIL_W) * 26) / (60 + (-nx - RAIL_W) * 0.5);
        sf.style.transform = `translateX(${nx}px)`; row.dataset.moved = '1';
      });
      const end = e => {
        if (!drag) return; drag = false; row.classList.remove('dragging'); if (!dec) return;
        if (cx + (e.clientX - sx) < -RAIL_W * 0.42) { closeAll(row); open = true; row.classList.add('swiped'); sf.style.transform = `translateX(${-RAIL_W}px)`; }
        else { open = false; row.classList.remove('swiped'); sf.style.transform = ''; }
        setTimeout(() => { delete row.dataset.moved; }, 80);
      };
      sf.addEventListener('pointerup', end); sf.addEventListener('pointercancel', end);
      sf.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); closeAll(row); open = true; row.classList.add('swiped'); sf.style.transform = `translateX(${-RAIL_W}px)`; }
        else if (e.key === 'ArrowRight' || e.key === 'Escape') { open = false; row.classList.remove('swiped'); sf.style.transform = ''; }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeAll(); ui.openCustId = ui.openCustId === row.dataset.cid ? null : row.dataset.cid; renderCustomerList(); }
      });
    });
    root.onclick = e => {
      const el = e.target.closest('[data-act]'); if (!el) return;
      const cid = el.dataset.cid, act = el.dataset.act, row = el.closest('.sr');
      if (act === 'toggle') { if (row?.dataset.moved) return; closeAll(); ui.openCustId = ui.openCustId === cid ? null : cid; renderCustomerList(); return; }
      const cust = state.c.find(c => c.id === cid); if (!cust) return;
      if (act === 'credit') openAmountModal({ customer: cust, intent: 'add_udhaar' });
      else if (act === 'payshare' || act === 'wa') openPaymentShareModal(cust);
      else if (act === 'del') {
        const snap = snapshot();
        if (row) { row.style.height = `${row.offsetHeight}px`; requestAnimationFrame(() => { row.dataset.phase = 'collapsing'; }); }
        setTimeout(() => {
          moveToTrash('customer', cust);
          state.c = state.c.filter(c => c.id !== cust.id);
          if (ui.openCustId === cust.id) ui.openCustId = null;
          saveState(); renderCounter();
          showToast(`Moved ${cust.name} to Trash (30 days)`, { snap, showTrash: true });
        }, 180);
      }
    };
  }
  function renderInventoryList() {
    const wrap = $('#itemList'); if (!wrap) return;
    if (!state.i.length) {
      wrap.innerHTML = `<div class="empty-state"><div class="empty-ico"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg></div><p>${esc(t('stock_empty'))}</p><div class="empty-acts"><button type="button" class="pill pill-sm cta" id="emptyAddItemBtn">${esc(t('btn_add_item'))}</button><button type="button" class="quiet-link" id="emptyCsvItemBtn">${esc(t('btn_csv_import'))}</button><button type="button" class="quiet-link" data-load-sample>${esc(t('btn_load_sample'))}</button></div></div>`;
      $('#emptyAddItemBtn', wrap)?.addEventListener('click', () => openNewItemDrawer());
      $('#emptyCsvItemBtn', wrap)?.addEventListener('click', () => openCsvImportModal('items'));
      return;
    }
    wrap.innerHTML = state.i.map(it => {
      const s = Number(it.stock) || 0, l = Number(it.low) || 5, m = Math.max(Number(it.maxStock) || l * 4, s, 1), pct = Math.max(3, Math.min(100, Math.round((s / m) * 100)));
      return `<div class="item-row${s <= l ? ' low' : ''}" data-iid="${esc(it.id)}"><div class="item-top"><div><div class="item-name">${esc(it.name)}</div><small>${it.price ? `${esc(fmtInr(it.price))} / ${esc(it.unit)}` : esc(it.unit)}</small></div><div class="item-badges">${s <= l ? `<span class="low-badge">Low ≤ ${l}</span>` : ''}<strong class="mono">${esc(Math.round(s * 100) / 100)} ${esc(it.unit)}</strong></div></div><div class="stock-bar"><i style="width:${pct}%"></i></div><div class="item-foot"><small class="mono">${pct}% of ${m} ${esc(it.unit)}</small><div class="qty-btns"><button type="button" class="qbtn" data-qact="-1" data-iid="${esc(it.id)}">−1</button><button type="button" class="qbtn" data-qact="1" data-iid="${esc(it.id)}">+1</button><button type="button" class="qbtn" data-qact="restock" data-iid="${esc(it.id)}">+ Restock</button><button type="button" class="qbtn" data-qact="del" data-iid="${esc(it.id)}" title="Move to Trash">✕</button></div></div></div>`;
    }).join('');
    wrap.onclick = e => {
      const btn = e.target.closest('[data-qact]'); if (!btn) return;
      const it = state.i.find(x => x.id === btn.dataset.iid); if (!it) return;
      const snap = snapshot();
      if (btn.dataset.qact === 'del') {
        moveToTrash('item', it);
        state.i = state.i.filter(x => x.id !== it.id);
        saveState(); renderCounter();
        showToast(`Moved ${it.name} to Trash`, { snap, showTrash: true });
        return;
      }
      if (btn.dataset.qact === 'restock') { const d = Math.max(5, Math.round((Number(it.maxStock) || 20) - Number(it.stock))); applyStockChange(it, d, 1, 'manual', 'Quick restock'); showToast(`Restocked +${d} ${it.unit} ${it.name}`, { snap }); }
      else { const d = Number(btn.dataset.qact); applyStockChange(it, Math.abs(d), d > 0 ? 1 : -1, 'manual', d > 0 ? 'Manual +1' : 'Manual −1'); showToast(`${d > 0 ? '+' : '−'}1 ${it.unit} ${it.name}`, { snap }); }
      saveState(); renderCounter();
    };
  }
  function renderSupplierList() {
    const wrap = $('#supList'), sumEl = $('#supNetSummary'); if (!wrap) return;
    const sups = state.suppliers || [];
    const totalToCollect = state.c.reduce((s, c) => s + Math.max(0, Number(c.bal) || 0), 0);
    const totalToPay = sups.reduce((s, sp) => s + Math.max(0, Number(sp.bal) || 0), 0);
    if (sumEl) {
      sumEl.innerHTML = `<span>To Collect: <strong>${esc(fmtInr(totalToCollect))}</strong></span><span>To Pay: <strong>${esc(fmtInr(totalToPay))}</strong></span><span>Net: <strong class="${totalToCollect - totalToPay >= 0 ? 'bal-adv' : 'bal-due'}">${esc(fmtInr(totalToCollect - totalToPay))}</strong></span>`;
    }
    if (!sups.length) {
      wrap.innerHTML = `<div class="empty-state"><div class="empty-ico" style="background:#f3bd77"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 3h15v13H1z"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg></div><p>${esc(t('sup_empty'))}</p><div class="empty-acts"><button type="button" class="pill pill-sm cta" id="emptyAddSupBtn">${esc(t('btn_add_supplier'))}</button><button type="button" class="quiet-link" id="emptyCsvSupBtn">${esc(t('btn_csv_import'))}</button><button type="button" class="quiet-link" data-load-sample>${esc(t('btn_load_sample'))}</button></div></div>`;
      $('#emptyAddSupBtn', wrap)?.addEventListener('click', () => openNewSupplierDrawer());
      $('#emptyCsvSupBtn', wrap)?.addEventListener('click', () => openCsvImportModal('suppliers'));
      return;
    }
    wrap.innerHTML = sups.map(sp => {
      const bal = Number(sp.bal) || 0;
      const isOpen = ui.openSupId === sp.id;
      const balTxt = bal > 0 ? `To Pay ${fmtInr(bal)}` : (bal < 0 ? `Advance ${fmtInr(Math.abs(bal))}` : t('settled'));
      const balCls = bal > 0 ? 'bal-due' : (bal < 0 ? 'bal-adv' : 'bal-zero');
      const hist = state.l.filter(e => e.partyType === 'supplier' && ((e.cid && e.cid === sp.id) || e.c === sp.name)).sort((a, b) => b.t - a.t).slice(0, 5);
      const histHtml = hist.length ? hist.map(e => `<div class="hist-row"><div><strong>${e.type === 'supplier_purchase' ? '+' : '−'}${esc(fmtInr(e.amt))}</strong><span class="mut"> · ${esc(e.note || (e.type === 'supplier_purchase' ? t('type_sup_purchase') : t('type_sup_payment')))}</span><small>${esc(fmtDate(e.t))}</small></div><span class="src-pill">${esc(e.payMethod ? e.payMethod.toUpperCase() : 'bill')}</span></div>`).join('') : `<small>${esc(t('no_data'))}</small>`;
      return `<div class="sr${isOpen ? ' open' : ''}" data-sid="${esc(sp.id)}"><div class="sr__surface" data-sact="toggle" data-sid="${esc(sp.id)}" tabindex="0" role="button" aria-expanded="${isOpen ? 'true' : 'false'}"><div class="cust-head"><div><div class="cust-name">${esc(sp.name)}</div><div class="cust-sub">${esc(sp.tag || 'Wholesale')}${sp.phone ? ` · ${esc(sp.phone)}` : ''}</div></div><div class="cust-bal"><b class="mono ${balCls}">${esc(balTxt)}</b><small>${esc(sp.ln || '')}</small></div></div></div><div class="cust-acc"><div class="cust-acc__inner"><div class="cust-acc__body"><div class="cust-btns"><button type="button" class="pill pill-sm pill-soft" data-sact="bill" data-sid="${esc(sp.id)}">${esc(t('btn_sup_bill'))}</button><button type="button" class="pill pill-sm cta" data-sact="pay" data-sid="${esc(sp.id)}">${esc(t('btn_sup_pay'))}</button><button type="button" class="pill pill-sm danger" data-sact="del" data-sid="${esc(sp.id)}">Delete</button></div><div class="hist-list">${histHtml}</div></div></div></div></div>`;
    }).join('');
    wrap.onclick = e => {
      const btn = e.target.closest('[data-sact]'); if (!btn) return;
      const sid = btn.dataset.sid, act = btn.dataset.sact;
      if (act === 'toggle') { ui.openSupId = ui.openSupId === sid ? null : sid; renderSupplierList(); return; }
      const sup = (state.suppliers || []).find(s => s.id === sid); if (!sup) return;
      if (act === 'bill') openSupplierTxModal(sup, 'supplier_purchase');
      else if (act === 'pay') openSupplierTxModal(sup, 'supplier_payment');
      else if (act === 'del') {
        const snap = snapshot();
        moveToTrash('supplier', sup);
        state.suppliers = state.suppliers.filter(s => s.id !== sid);
        if (ui.openSupId === sid) ui.openSupId = null;
        saveState(); renderCounter();
        showToast(`Moved ${sup.name} to Trash`, { snap, showTrash: true });
      }
    };
  }
  function renderDemoChips() {
    const wrap = $('#demoChips'); if (!wrap || !window.BolKhataDemo) return;
    if (!state.c.length && !state.i.length) { wrap.hidden = true; wrap.innerHTML = ''; return; }
    const list = (BolKhataDemo.DEMO_CHIPS_BY_LANG && (BolKhataDemo.DEMO_CHIPS_BY_LANG[state.lang] || BolKhataDemo.DEMO_CHIPS_BY_LANG.en)) || BolKhataDemo.DEMO_CHIPS || [];
    wrap.hidden = !list.length;
    wrap.innerHTML = list.map(ch => `<button type="button" class="lp-pill-lite" data-cmd="${esc(ch.cmd)}">${esc(ch.label)}</button>`).join('');
    wrap.onclick = e => { const b = e.target.closest('[data-cmd]'); if (!b) return; $('#transcriptLine').textContent = `“${b.dataset.cmd}”`; runCommand(b.dataset.cmd, { source: 'demo' }); };
  }

  /* ═══════════ SPOTLIGHT TOUR ═══════════ */
  function startTour() { if (ui.route !== 'counter') return; ui.tourIdx = 0; ui.tourActive = true; $('#spotlightTour').hidden = false; positionTourStep(); }
  function endTour(markSeen = true) { ui.tourActive = false; if ($('#spotlightTour')) $('#spotlightTour').hidden = true; if (markSeen) try { localStorage.setItem(TOUR_SEEN_KEY, '1'); } catch {} }
  function positionTourStep() {
    if (!ui.tourActive) return;
    const step = TOUR_STEPS[ui.tourIdx], target = $(step.sel), ring = $('#tourRing'), card = $('#tourCard');
    if (!target || !ring || !card) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      if (!ui.tourActive) return;
      const r = target.getBoundingClientRect(), pad = 8;
      const top = Math.max(8, r.top - pad), left = Math.max(8, r.left - pad);
      const width = Math.min(window.innerWidth - 16, r.width + pad * 2), height = Math.min(window.innerHeight - 16, r.height + pad * 2);
      ring.style.cssText = `top:${top}px;left:${left}px;width:${width}px;height:${height}px`;
      $('#tourStepBadge').textContent = `${ui.tourIdx + 1} / ${TOUR_STEPS.length}`;
      $('#tourTitle').textContent = step.title[state.lang] || step.title.en;
      $('#tourDesc').textContent = step.desc[state.lang] || step.desc.en;
      $('#tourPrevBtn').disabled = ui.tourIdx === 0;
      $('#tourNextBtn').textContent = ui.tourIdx === TOUR_STEPS.length - 1 ? t('tour_done') : t('tour_next');
      const cw = Math.min(330, window.innerWidth - 24), ch = card.offsetHeight || 170;
      let ct = top + height + 16; if (ct + ch > window.innerHeight - 12) ct = Math.max(12, top - ch - 16);
      card.style.top = `${ct}px`; card.style.left = `${Math.min(window.innerWidth - cw - 12, Math.max(12, left))}px`;
    }, 180);
  }

  /* ═══════════ LEDGER MUTATIONS & SAFEGUARDS ═══════════ */
  function detectPayMethodFromText(txt) {
    const s = String(txt || '').toLowerCase();
    if (/\b(upi|gpay|phonepe|paytm|bhim|online|qr)\b/.test(s)) return 'upi';
    if (/\bcash\b/.test(s)) return 'cash';
    return null;
  }
  function applyCustomerTx(cust, type, amount, note, src = 'voice', opts = {}) {
    const amt = Math.round(Number(amount) * 100) / 100;
    const actor = getActiveStaff().name || 'Owner';
    cust.bal = Math.round(((Number(cust.bal) || 0) + (type === 'udhaar' ? amt : -amt)) * 100) / 100;
    cust.ln = note || (type === 'udhaar' ? t('type_credit') : t('type_payment')); cust.lt = Date.now();
    state.l.unshift({
      id: uid('l'), t: Date.now(), c: cust.name, cid: cust.id, type,
      item: null, itemName: null, q: null, unit: null, note: cust.ln,
      lines: Array.isArray(opts.lines) ? opts.lines : [],
      subtotal: Number(opts.subtotal) || 0,
      gstRate: Number(opts.gstRate) || 0,
      gstAmt: Number(opts.gstAmt) || 0,
      amt,
      payMethod: type === 'jama' ? (opts.payMethod || detectPayMethodFromText(note) || null) : null,
      actorName: actor,
      src, verified: true
    });
  }
  function applySupplierTx(sup, type, amount, note, payMethod = null) {
    const amt = Math.round(Number(amount) * 100) / 100;
    const actor = getActiveStaff().name || 'Owner';
    sup.bal = Math.round(((Number(sup.bal) || 0) + (type === 'supplier_purchase' ? amt : -amt)) * 100) / 100;
    sup.ln = note || (type === 'supplier_purchase' ? 'Purchase bill' : 'Payment paid');
    sup.lt = Date.now();
    state.l.unshift({
      id: uid('l'), t: Date.now(), c: sup.name, cid: sup.id, type, partyType: 'supplier',
      item: null, itemName: null, q: null, unit: null, note: sup.ln,
      lines: [], subtotal: 0, gstRate: 0, gstAmt: 0, amt,
      payMethod: type === 'supplier_payment' ? (payMethod || 'cash') : null,
      actorName: actor, src: 'manual', verified: true
    });
  }
  function applyStockChange(item, qty, dir, src = 'voice', note = '') {
    const q = Math.round(Number(qty) * 100) / 100, prev = Number(item.stock) || 0, inn = isStockIn(dir);
    item.stock = inn ? Math.round((prev + q) * 100) / 100 : Math.max(0, Math.round((prev - q) * 100) / 100);
    state.l.unshift({
      id: uid('l'), t: Date.now(), c: '', cid: null, type: 'stock',
      item: item.id, itemName: item.name, q, dir: inn ? 1 : -1, unit: item.unit,
      note: note || `${inn ? 'Added' : 'Removed'} ${q} ${item.unit}`,
      lines: [], subtotal: 0, gstRate: 0, gstAmt: 0,
      amt: item.price ? Math.round(q * item.price) : 0,
      payMethod: null, actorName: getActiveStaff().name || 'Owner', src, verified: true
    });
  }
  function enforceHelperCreditLimit(amount, onApproved) {
    const staff = getActiveStaff();
    if (staff.role === 'helper' && Number(staff.maxCreditLimit) > 0 && Number(amount) > Number(staff.maxCreditLimit)) {
      openOwnerAuthModal(`Helper limit is ${fmtInr(staff.maxCreditLimit)}. Unlock with Owner PIN/biometric to save ${fmtInr(amount)}.`, onApproved);
      return;
    }
    onApproved();
  }
  function runCommand(text, meta = {}) {
    const clean = String(text || '').trim(); if (!clean || !window.Parser) return;
    const source = meta.source || 'manual';
    const parsed = Array.isArray(meta.parsed) && meta.parsed.length ? meta.parsed : Parser.parse(clean, state.c, state.i);
    if (!parsed.length) {
      logVoiceEvent({ transcript: clean, source, parsedSummary: 'No match', confidence: 0, status: 'Rejected' });
      saveState();
      playChime('err'); showToast(t('not_understood')); return;
    }
    const avgConf = parsed.reduce((s, a) => s + (Number(a.confidence) || 0.8), 0) / parsed.length;
    const snap = snapshot(), queue = parsed.slice(), summaries = [];
    function next() {
      if (!queue.length) {
        let logId = null;
        if (summaries.length) {
          logId = logVoiceEvent({ transcript: clean, source, parsedSummary: summaries.join(' · '), confidence: avgConf, status: 'Saved' });
        }
        saveState(); renderCounter(); if (ui.route === 'reports') renderReports();
        if (summaries.length) {
          const msg = summaries.join(' · '); playChime('ok'); speak(msg);
          showToast(msg, { snap, voiceLogId: logId, allowEdit: true, onEdit: () => openEditLastModal(clean) });
        }
        return;
      }
      const act = queue.shift();
      if (act.intent === 'send_reminder') { resolveCustomer(act, c => { openPaymentShareModal(c); summaries.push(`Reminder for ${c.name}`); next(); }, next); return; }
      if (act.intent === 'check_history') { resolveCustomer(act, c => { ui.openPanel = 'credit'; ui.openCustId = c.id; summaries.push(`${c.name}: ${fmtBalance(c.bal).text}`); next(); }, next); return; }
      if (act.intent === 'add_stock' || act.intent === 'deduct_stock') {
        const q = act.qty != null ? act.qty : 1, d = act.intent === 'add_stock' ? 1 : -1;
        if (act.item) {
          const k = `stk:${act.item.id}:${d}:${q}`;
          if (Parser.dup(k)) { openDupGuardModal(`${d > 0 ? '+' : '−'}${q} ${act.item.unit} ${act.item.name}`, () => { Parser.mark(k); applyStockChange(act.item, q, d, source, act.rawClause); summaries.push(`${act.item.name} ${d > 0 ? '+' : '−'}${q} ${act.item.unit}`); next(); }, next); return; }
          Parser.mark(k); applyStockChange(act.item, q, d, source, act.rawClause); summaries.push(`${act.item.name} ${d > 0 ? '+' : '−'}${q} ${act.item.unit}`); next();
        } else openNewItemDrawer(act.newItem || '', q, d, cr => { if (cr) summaries.push(`Added ${cr.name}`); next(); });
        return;
      }
      if (act.intent === 'add_udhaar' || act.intent === 'record_payment') {
        const type = act.intent === 'add_udhaar' ? 'udhaar' : 'jama';
        resolveCustomer(act, c => {
          const commit = (amt, opts = {}) => {
            const doSave = () => {
              const k = `${type}:${c.id}:${amt}`;
              const applyWithLines = () => {
                Parser.mark(k);
                if (type === 'udhaar' && Array.isArray(opts.lines) && opts.lines.length) {
                  opts.lines.forEach(ln => {
                    if (ln.itemId) {
                      const it = state.i.find(x => x.id === ln.itemId);
                      if (it) applyStockChange(it, ln.qty, -1, source, `Sold in bill to ${c.name}`);
                    }
                  });
                }
                applyCustomerTx(c, type, amt, opts.note || act.rawClause, source, opts);
                summaries.push(`${c.name} ${type === 'udhaar' ? '+' : '−'}${fmtInr(amt)}`);
                next();
              };
              if (Parser.dup(k)) { openDupGuardModal(`${c.name} ${fmtInr(amt)}`, applyWithLines, next); return; }
              applyWithLines();
            };
            if (type === 'udhaar') enforceHelperCreditLimit(amt, doSave);
            else doSave();
          };
          if (!act.amount || act.amount <= 0) openAmountModal({ customer: c, intent: act.intent, onDone: commit, onSkip: next });
          else commit(act.amount, { payMethod: detectPayMethodFromText(act.rawClause || clean) });
        }, next);
        return;
      }
      next();
    }
    next();
  }
  function resolveCustomer(act, onPick, onCancel) {
    if (act.customers?.length === 1) { onPick(act.customers[0]); return; }
    if (act.customers?.length > 1) {
      const sheet = openModal(`<div class="modal-head"><h3>${esc(t('which_prefix'))} ${esc(act.customers[0].name.split(' ')[0])}?</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div><div class="picker-grid">${act.customers.map(c => { const b = fmtBalance(c.bal); return `<button type="button" class="pk-card" data-pick="${esc(c.id)}"><strong>${esc(c.name)}</strong><small>${esc(c.tag || '—')}</small><b class="mono ${b.cls}">${esc(b.text)}</b></button>`; }).join('')}</div>`, { onClose: onCancel });
      sheet.onclick = e => {
        if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onCancel) onCancel(); return; }
        const btn = e.target.closest('[data-pick]'); if (!btn) return;
        const c = state.c.find(x => x.id === btn.dataset.pick); $('#modal')._onClose = null; closeModal(); if (c) onPick(c);
      };
      return;
    }
    openNewCustomerDrawer(act.newName || '', cr => { if (cr) onPick(cr); else if (onCancel) onCancel(); });
  }
  function openAmountModal({ customer, intent, onDone, onSkip, initialTab = 'quick' }) {
    const isCr = intent === 'add_udhaar';
    let val = '', mode = isCr ? initialTab : 'quick', billGst = 0;
    const lines = [{ itemId: '', name: '', qty: 1, unit: 'pcs', rate: 0 }];
    const itemOpts = () => `<option value="">Custom item…</option>` + state.i.map(it => `<option value="${esc(it.id)}">${esc(it.name)} (${esc(fmtInr(it.price || 0))}/${esc(it.unit)})</option>`).join('');
    const calcTotals = () => {
      const sub = Math.round(lines.reduce((s, l) => s + (Math.max(0, Number(l.qty) || 0) * Math.max(0, Number(l.rate) || 0)), 0) * 100) / 100;
      const gstAmt = Math.round(sub * (Number(billGst) || 0)) / 100;
      return { sub, gstAmt, grand: Math.round((sub + gstAmt) * 100) / 100 };
    };
    const renderLines = sheet => {
      const box = $('#billLinesBox', sheet); if (!box) return;
      box.innerHTML = lines.map((ln, idx) => `
        <div class="bill-line" data-lidx="${idx}">
          <select class="in bl-sel" aria-label="Select item">${itemOpts()}</select>
          <input class="in mono bl-qty" type="number" min="0.1" step="0.5" value="${esc(ln.qty)}" placeholder="Qty" aria-label="Quantity">
          <input class="in mono bl-rate" type="number" min="0" step="0.5" value="${esc(ln.rate)}" placeholder="Rate ₹" aria-label="Rate">
          <button type="button" class="qbtn bl-del" aria-label="Remove line">✕</button>
          <input class="in bill-line__custom bl-name" type="text" value="${esc(ln.name)}" placeholder="Item name (if custom)" ${ln.itemId ? 'hidden' : ''}>
        </div>
      `).join('');
      $$('.bill-line', box).forEach((row, idx) => {
        const sel = $('.bl-sel', row); sel.value = lines[idx].itemId || '';
        sel.onchange = () => {
          const id = sel.value; lines[idx].itemId = id;
          const found = state.i.find(x => x.id === id);
          if (found) { lines[idx].name = found.name; lines[idx].unit = found.unit; lines[idx].rate = Number(found.price) || 0; }
          else { lines[idx].name = ''; lines[idx].unit = 'pcs'; }
          renderLines(sheet);
        };
        $('.bl-qty', row).oninput = e => { lines[idx].qty = Number(e.target.value) || 0; updateSum(sheet); };
        $('.bl-rate', row).oninput = e => { lines[idx].rate = Number(e.target.value) || 0; updateSum(sheet); };
        $('.bl-name', row).oninput = e => { lines[idx].name = e.target.value; };
        $('.bl-del', row).onclick = () => { if (lines.length > 1) { lines.splice(idx, 1); renderLines(sheet); } };
      });
      updateSum(sheet);
    };
    const updateSum = sheet => {
      const { sub, gstAmt, grand } = calcTotals();
      if ($('#blSub', sheet)) $('#blSub', sheet).textContent = fmtInr(sub);
      if ($('#blGstAmt', sheet)) $('#blGstAmt', sheet).textContent = fmtInr(gstAmt);
      if ($('#blGrand', sheet)) $('#blGrand', sheet).textContent = fmtInr(grand);
    };
    const syncTabs = sheet => {
      setSegmentActive('amtModeSeg', 'data-amode', mode);
      if ($('#quickAmtPane', sheet)) $('#quickAmtPane', sheet).hidden = mode !== 'quick';
      if ($('#itemizedPane', sheet)) $('#itemizedPane', sheet).hidden = mode !== 'itemized';
      if (mode === 'itemized') renderLines(sheet);
    };
    const sheet = openModal(`
      <div class="modal-head"><h3>${esc(isCr ? t('btn_add_credit') : t('type_payment'))} · ${esc(customer.name)}</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      ${isCr ? `<div class="rs rs--sm" id="amtModeSeg" role="tablist" style="margin-bottom:.65rem"><span class="rs__thumb"></span><button class="rs__btn" type="button" data-amode="quick" aria-selected="${mode === 'quick'}">Quick Amount</button><button class="rs__btn" type="button" data-amode="itemized" aria-selected="${mode === 'itemized'}">Itemized Bill</button></div>` : ''}
      <div id="quickAmtPane">
        <div class="disp mono" id="kpDisp">₹0</div>
        <div class="keypad-grid">${['1','2','3','4','5','6','7','8','9','00','0','⌫'].map(k => `<button type="button" class="pill" data-k="${k}">${k}</button>`).join('')}</div>
        <input class="in" id="kpNote" placeholder="Optional note">
      </div>
      <div id="itemizedPane" hidden>
        <div class="bill-lines" id="billLinesBox"></div>
        <div style="display:flex;gap:.5rem;align-items:center;justify-content:space-between;flex-wrap:wrap">
          <button type="button" class="lp-pill-lite" id="addBillLineBtn">+ Add Line</button>
          <label class="inline-lbl">GST <select class="in in-compact" id="billGstSel" style="min-width:82px"><option value="0">0%</option><option value="5">5%</option><option value="12">12%</option><option value="18">18%</option></select></label>
        </div>
        <div class="bill-summary mono">
          <div class="bill-sum-row"><span>Subtotal</span><span id="blSub">₹0</span></div>
          <div class="bill-sum-row"><span>GST</span><span id="blGstAmt">₹0</span></div>
          <div class="bill-sum-row total"><span>Grand Total</span><span id="blGrand">₹0</span></div>
        </div>
        <input class="in" id="blNote" placeholder="Optional bill note" style="margin-top:.55rem">
      </div>
      <div class="modal-actions"><button type="button" class="pill cta" id="kpSave">${isCr ? 'Save Credit' : 'Save Payment'}</button><button type="button" class="pill pill-soft" data-close>Cancel</button></div>
    `, { onClose: onSkip });
    requestAnimationFrame(() => syncTabs(sheet));
    $('#billGstSel', sheet)?.addEventListener('change', e => { billGst = Number(e.target.value) || 0; updateSum(sheet); });
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onSkip) onSkip(); return; }
      const tabBtn = e.target.closest('[data-amode]');
      if (tabBtn) { mode = tabBtn.dataset.amode; syncTabs(sheet); return; }
      if (e.target.closest('#addBillLineBtn')) { lines.push({ itemId: '', name: '', qty: 1, unit: 'pcs', rate: 0 }); renderLines(sheet); return; }
      const kb = e.target.closest('[data-k]');
      if (kb) { const k = kb.dataset.k; val = k === '⌫' ? val.slice(0, -1) : (val.length < 7 ? val + k : val); $('#kpDisp', sheet).textContent = `₹${val || '0'}`; return; }
      if (e.target.closest('#kpSave')) {
        if (mode === 'itemized') {
          const cleanLines = lines
            .map(l => ({ itemId: l.itemId || null, name: (l.name || '').trim() || 'Item', qty: Math.max(0, Number(l.qty) || 0), unit: l.unit || 'pcs', rate: Math.max(0, Number(l.rate) || 0) }))
            .filter(l => l.qty > 0 && l.rate > 0)
            .map(l => Object.assign(l, { total: Math.round(l.qty * l.rate * 100) / 100 }));
          if (!cleanLines.length) { showToast('Add at least one item line with qty and rate.'); return; }
          const sub = Math.round(cleanLines.reduce((s, l) => s + l.total, 0) * 100) / 100;
          const gstAmt = Math.round(sub * (Number(billGst) || 0)) / 100;
          const grand = Math.round((sub + gstAmt) * 100) / 100;
          const note = ($('#blNote', sheet)?.value || '').trim() || `Itemized bill (${cleanLines.length} item${cleanLines.length > 1 ? 's' : ''})`;
          const finish = () => {
            const snap = snapshot();
            cleanLines.forEach(ln => {
              if (ln.itemId) {
                const it = state.i.find(x => x.id === ln.itemId);
                if (it) applyStockChange(it, ln.qty, -1, 'manual', `Sold in bill to ${customer.name}`);
              }
            });
            applyCustomerTx(customer, 'udhaar', grand, note, 'manual', { lines: cleanLines, subtotal: sub, gstRate: billGst, gstAmt });
            saveState(); ui.openPanel = 'credit'; ui.openCustId = customer.id; renderCounter(); if (ui.route === 'reports') renderReports();
            showToast(`${customer.name} +${fmtInr(grand)} (${cleanLines.length} items)`, { snap });
          };
          $('#modal')._onClose = null; closeModal();
          if (onDone) onDone(grand, { lines: cleanLines, subtotal: sub, gstRate: billGst, gstAmt, note });
          else enforceHelperCreditLimit(grand, finish);
          return;
        }
        const n = Number(val); if (!n || n <= 0) return;
        const note = $('#kpNote', sheet).value.trim(); $('#modal')._onClose = null; closeModal();
        if (onDone) { onDone(n, { note }); return; }
        const saveQuick = () => {
          const snap = snapshot(); applyCustomerTx(customer, isCr ? 'udhaar' : 'jama', n, note || (isCr ? 'Credit added' : 'Payment received'), 'manual'); saveState(); ui.openPanel = 'credit'; ui.openCustId = customer.id; renderCounter(); if (ui.route === 'reports') renderReports(); showToast(`${customer.name} ${isCr ? '+' : '−'}${fmtInr(n)}`, { snap });
        };
        if (isCr) enforceHelperCreditLimit(n, saveQuick); else saveQuick();
      }
    };
  }
  function openDupGuardModal(desc, onForce, onCancel) {
    const sheet = openModal(`<div class="modal-head"><h3>Duplicate Entry Check</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div><p class="mut">A matching entry was just saved within 30 seconds:</p><div class="note-box mono">${esc(desc)}</div><div class="modal-actions"><button type="button" class="pill pill-soft" data-close>Skip</button><button type="button" class="pill danger" id="dupForce">Save Anyway</button></div>`, { onClose: onCancel });
    sheet.onclick = e => { if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onCancel) onCancel(); } else if (e.target.closest('#dupForce')) { $('#modal')._onClose = null; closeModal(); onForce(); } };
  }
  function openNewCustomerDrawer(prefillName = '', onDone = null) {
    const contactsSupported = Boolean(navigator.contacts && typeof navigator.contacts.select === 'function');
    const sheet = openModal(`
      <div class="modal-head"><h3>New Customer</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <div class="contact-row">
        <button type="button" class="lp-pill-lite" id="pickContactBtn" ${contactsSupported ? '' : 'disabled'}>Pick from Contacts</button>
        <small class="mut" id="contactHint">${contactsSupported ? 'Tap to import name & phone' : 'Available on Android Chrome'}</small>
      </div>
      <form id="newCustForm">
        <label>Customer Name *<input class="in" name="name" required value="${esc(prefillName)}"></label>
        <label>Phone (10 digits)<input class="in" name="phone" type="tel" maxlength="14"></label>
        <label>Landmark / Address<input class="in" name="tag"></label>
        <label>Opening Balance (₹)<input class="in" name="bal" type="number" value="0"></label>
        <label>Reminder Schedule
          <select class="in" name="reminderRule">
            <option value="none">Off</option>
            <option value="weekly">Weekly</option>
            <option value="biweekly">Every 15 days</option>
            <option value="monthly">Monthly</option>
          </select>
        </label>
        <div class="modal-actions"><button type="submit" class="pill cta">Create Customer</button><button type="button" class="pill pill-soft" data-close>Cancel</button></div>
      </form>
    `, { drawer: true, onClose: () => { if (onDone) onDone(null); } });
    $('#pickContactBtn', sheet)?.addEventListener('click', async () => {
      try {
        const res = await navigator.contacts.select(['name', 'tel'], { multiple: false });
        if (res && res[0]) {
          const f = $('#newCustForm', sheet);
          if (res[0].name?.[0]) f.elements.name.value = res[0].name[0];
          if (res[0].tel?.[0]) f.elements.phone.value = String(res[0].tel[0]).replace(/\D/g, '').slice(-10);
          $('#contactHint', sheet).textContent = 'Contact filled ✓';
        }
      } catch { $('#contactHint', sheet).textContent = 'Contact selection canceled.'; }
    });
    sheet.onclick = e => { if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onDone) onDone(null); } };
    $('#newCustForm', sheet).onsubmit = e => {
      e.preventDefault(); const fd = new FormData(e.target); const name = String(fd.get('name') || '').trim(); if (!name) return;
      const rule = String(fd.get('reminderRule') || 'none');
      const bal = Number(fd.get('bal')) || 0;
      const cust = {
        id: uid('c'), name,
        phone: String(fd.get('phone') || '').replace(/\D/g, '').slice(-10),
        tag: String(fd.get('tag') || '').trim() || 'Regular',
        bal, ln: bal ? 'Opening balance' : 'New account', lt: Date.now(), createdAt: Date.now(),
        reminderRule: rule, nextReminderAt: rule !== 'none' ? nextReminderTimestamp(rule) : null, lastReminderAt: null
      };
      state.c.unshift(cust); ui.openPanel = 'credit'; ui.openCustId = cust.id; saveState(); renderCounter();
      $('#modal')._onClose = null; closeModal(); if (onDone) onDone(cust); else showToast(`Added ${cust.name}`);
    };
  }
  function openNewItemDrawer(prefillName = '', initialQty = 10, dir = 1, onDone = null) {
    const sheet = openModal(`<div class="modal-head"><h3>Add Inventory Item</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div><form id="newItemForm"><label>Item Name *<input class="in" name="name" required value="${esc(prefillName)}"></label><div class="form-grid2"><label>Unit<input class="in" name="unit" value="packet"></label><label>Price (₹)<input class="in" name="price" type="number" min="0" value="0"></label><label>Stock<input class="in" name="stock" type="number" min="0" step="0.5" value="${dir > 0 ? initialQty : 10}"></label><label>Low Alert ≤<input class="in" name="low" type="number" min="1" value="5"></label><label class="span-2">Max Capacity<input class="in" name="maxStock" type="number" min="1" value="40"></label></div><div class="modal-actions"><button type="submit" class="pill cta">Add Item</button><button type="button" class="pill pill-soft" data-close>Cancel</button></div></form>`, { drawer: true, onClose: () => { if (onDone) onDone(null); } });
    sheet.onclick = e => { if (e.target.closest('[data-close]')) { $('#modal')._onClose = null; closeModal(); if (onDone) onDone(null); } };
    $('#newItemForm', sheet).onsubmit = e => {
      e.preventDefault(); const fd = new FormData(e.target); const name = String(fd.get('name') || '').trim(); if (!name) return;
      const item = { id: uid('i'), name, unit: String(fd.get('unit') || 'pcs').trim(), stock: Math.max(0, Number(fd.get('stock')) || 0), low: Math.max(1, Number(fd.get('low')) || 5), maxStock: Math.max(10, Number(fd.get('maxStock')) || 40), price: Math.max(0, Number(fd.get('price')) || 0), al: [name.toLowerCase()] };
      state.i.push(item); ui.openPanel = 'stock'; saveState(); renderCounter();
      $('#modal')._onClose = null; closeModal(); if (onDone) onDone(item); else showToast(`Added ${item.name}`);
    };
  }
  function openEditLastModal(prev) {
    const sheet = openModal(`<div class="modal-head"><h3>Edit Command</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div><textarea class="in" id="editCmdArea" rows="3">${esc(prev)}</textarea><div class="modal-actions"><button type="button" class="pill cta" id="editCmdRun">Run Again</button></div>`);
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); else if (e.target.closest('#editCmdRun')) { const v = $('#editCmdArea', sheet).value.trim(); closeModal(); if (v) runCommand(v, { source: 'manual' }); } };
  }

  /* ═══════════ UNIFIED PAYMENT & SHARE MODAL (WITH CASH/UPI & REMINDER SCHEDULE) ═══════════ */
  function buildTearTicketMarkup(cust, idPrefix = 'tt') {
    const due = Math.max(0, Number(cust.bal) || 0), bal = fmtBalance(cust.bal);
    const receiptNo = `BK-${String(cust.id).toUpperCase()}-${new Date().getDate()}${new Date().getMonth() + 1}`;
    const holes = new Array(13).fill('<span class="tt-hole"></span>').join('');
    let qrSvg = '';
    try { qrSvg = Reports.renderUpiQrSvg({ pa: state.set.upi || 'shop@upi', pn: state.set.shop || 'My Store', am: due > 0 ? due : undefined, tn: `Receipt ${cust.name}` }, 126); }
    catch { qrSvg = `<div class="note-box mono" style="font-size:.72rem">QR unavailable</div>`; }
    return { due, receiptNo, html: `<div class="tt-wrap" id="${idPrefix}Wrap"><div class="tt-body"><div class="tt-head"><strong>${esc(state.set.shop || 'My Store')}</strong><small>${esc(state.set.loc || '')}</small></div><div class="tt-kv"><span>Customer</span><strong>${esc(cust.name)}</strong></div><div class="tt-kv"><span>Phone</span><span class="mono">${esc(cust.phone || '—')}</span></div><div class="tt-kv"><span>Receipt</span><span class="mono">${esc(receiptNo)}</span></div><div class="tt-bal"><span>${due > 0 ? t('due') : 'Status'}</span><span class="mono">${esc(bal.text)}</span></div><div class="tt-qr">${qrSvg}</div><small style="text-align:center" class="mono">${esc(state.set.upi || 'Set UPI ID in Settings')}</small><div class="tt-settled-banner" id="${idPrefix}Settled" hidden>${statusMarkSvg('ok')}<span>${esc(t('tear_done'))}</span></div></div><div class="tt-perf">${holes}</div><div class="tt-stub" id="${idPrefix}Stub"><div class="tt-stub-row"><span class="mono">${esc(receiptNo)}</span><span>${esc(due > 0 ? fmtInr(due) : t('settled'))}</span></div><button type="button" class="tt-stub-btn" id="${idPrefix}Btn" ${due <= 0 ? 'disabled' : ''}>${due > 0 ? esc(t('tear_cta')) : esc(t('settled') + ' ✓')}</button></div></div>` };
  }
  function wireTearTicket(container, cust, idPrefix, due, receiptNo, onSettled) {
    const stub = $(`#${idPrefix}Stub`, container), btn = $(`#${idPrefix}Btn`, container), settledEl = $(`#${idPrefix}Settled`, container);
    let done = false;
    const trigger = () => {
      if (done || due <= 0) return; done = true;
      const snap = snapshot(); stub?.classList.add('torn-drop'); if (settledEl) settledEl.hidden = false;
      applyCustomerTx(cust, 'jama', due, `Receipt settled (${receiptNo})`, 'manual', { payMethod: 'upi' }); saveState(); renderCounter();
      if (ui.route === 'reports') renderReports(); showToast(`${cust.name} settled ${fmtInr(due)}`, { snap });
      if (onSettled) setTimeout(onSettled, 520);
    };
    btn?.addEventListener('click', trigger);
    if (stub && due > 0) {
      let sy = 0, drag = false;
      stub.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; sy = e.clientY; drag = true; stub.setPointerCapture?.(e.pointerId); });
      stub.addEventListener('pointermove', e => { if (!drag) return; const dy = Math.max(0, e.clientY - sy); stub.style.transform = `translateY(${Math.min(50, dy)}px) rotate(${Math.min(18, dy * 0.2)}deg)`; if (dy > 48) { drag = false; trigger(); } });
      stub.addEventListener('pointerup', () => { if (drag) { drag = false; stub.style.transform = ''; } });
    }
  }
  function openPaymentShareModal(cust) {
    if (!window.Reports) return;
    const due = Math.max(0, Number(cust.bal) || 0), bal = fmtBalance(cust.bal);
    let qrSvg = '';
    try { qrSvg = Reports.renderUpiQrSvg({ pa: state.set.upi || 'shop@upi', pn: state.set.shop || 'My Store', am: due > 0 ? due : undefined, tn: `Payment ${cust.name}` }, 168); }
    catch { qrSvg = `<div class="note-box mono">QR unavailable</div>`; }
    const entries = state.l.filter(e => e.type !== 'stock' && e.partyType !== 'supplier' && ((e.cid && e.cid === cust.id) || e.c === cust.name)).slice(0, 5);
    const wa = Reports.buildWhatsAppReminder({ shop: state.set.shop || 'My Store', upi: state.set.upi, customer: cust, entries, lang: state.lang });
    const ticket = buildTearTicketMarkup(cust, 'psTT');
    const rule = cust.reminderRule || 'none';
    const nextStr = cust.nextReminderAt ? fmtDate(cust.nextReminderAt) : 'Not scheduled';
    const customDateVal = cust.nextReminderAt ? new Date(cust.nextReminderAt).toISOString().slice(0, 10) : '';
    let chosenMethod = ui.payMethod || 'cash';
    const sheet = openModal(`
      <div class="modal-head"><div><h3>${esc(cust.name)}</h3><small class="mono ${bal.cls}">${esc(bal.text)}</small></div><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <div class="ps-section">
        <span class="ps-label">${esc(t('ps_record_pay'))}</span>
        <div class="pay-method-row">
          <button type="button" class="pm-btn${chosenMethod === 'cash' ? ' is-active' : ''}" data-pm="cash">Cash</button>
          <button type="button" class="pm-btn${chosenMethod === 'upi' ? ' is-active' : ''}" data-pm="upi">UPI</button>
        </div>
        <form id="psPayForm" class="ps-pay-row"><input class="in mono" id="psPayAmt" type="number" min="1" step="0.5" placeholder="₹ Amount" value="${due > 0 ? due : ''}" required><button type="submit" class="pill pill-sm cta">${esc(t('ps_save_pay'))}</button></form>
      </div>
      <div class="ps-section"><span class="ps-label">${esc(t('ps_qr_head'))}</span><div class="qr-modal-box">${qrSvg}<div class="qr-upi-row"><span class="mono">${esc(state.set.upi || 'Set UPI ID in Settings')}</span>${state.set.upi ? `<button type="button" class="qbtn" id="psCopyUpi">${esc(t('ps_copy_upi'))}</button>` : ''}</div></div></div>
      <div class="ps-section"><span class="ps-label">${esc(t('ps_receipt_head'))}</span><div class="ticket-stage">${ticket.html}</div></div>
      <div class="ps-section"><span class="ps-label">${esc(t('ps_wa_head'))}</span><div class="wa-preview mono">${esc(wa.message)}</div><div class="modal-actions" style="margin-top:0"><a class="pill pill-sm cta" id="psSendWaLink" href="${esc(wa.url)}" target="_blank" rel="noopener">${esc(t('ps_send_wa'))}</a><button type="button" class="pill pill-sm pill-soft" id="psCopyWa">${esc(t('ps_copy_msg'))}</button></div><small class="mut" style="margin-top:.35rem">Browser prepares the message — tap Send inside WhatsApp.</small></div>
      <div class="ps-section">
        <span class="ps-label">${esc(t('ps_sched_head'))}</span>
        <div class="rem-sched-row">
          <select class="in" id="psRemRule" aria-label="Reminder frequency">
            <option value="none"${rule === 'none' ? ' selected' : ''}>Off</option>
            <option value="weekly"${rule === 'weekly' ? ' selected' : ''}>Weekly</option>
            <option value="biweekly"${rule === 'biweekly' ? ' selected' : ''}>Every 15 days</option>
            <option value="monthly"${rule === 'monthly' ? ' selected' : ''}>Monthly</option>
            <option value="custom">Pick date</option>
          </select>
          <input class="in in-compact" id="psRemDate" type="date" value="${esc(customDateVal)}" aria-label="Next reminder date">
        </div>
        <small class="mono mut" id="psRemNextTxt" style="margin-top:.35rem">Next reminder: ${esc(nextStr)}</small>
      </div>
      <div class="ps-section"><button type="button" class="pill pill-soft" style="width:100%" id="psPdfBtn">${esc(t('ps_pdf_btn'))}</button></div>
    `);
    wireTearTicket(sheet, cust, 'psTT', ticket.due, ticket.receiptNo, () => closeModal());
    $('#psRemRule', sheet).onchange = e => {
      const val = e.target.value;
      if (val === 'custom') { $('#psRemDate', sheet).focus(); return; }
      cust.reminderRule = val;
      cust.nextReminderAt = val === 'none' ? null : nextReminderTimestamp(val);
      $('#psRemNextTxt', sheet).textContent = `Next reminder: ${cust.nextReminderAt ? fmtDate(cust.nextReminderAt) : 'Not scheduled'}`;
      if (cust.nextReminderAt) $('#psRemDate', sheet).value = new Date(cust.nextReminderAt).toISOString().slice(0, 10);
      saveState(); renderCounter();
    };
    $('#psRemDate', sheet).onchange = e => {
      const v = e.target.value; if (!v) return;
      if (cust.reminderRule === 'none' || !cust.reminderRule) cust.reminderRule = 'weekly';
      cust.nextReminderAt = new Date(`${v}T10:00:00`).getTime();
      $('#psRemNextTxt', sheet).textContent = `Next reminder: ${fmtDate(cust.nextReminderAt)}`;
      saveState(); renderCounter();
    };
    $('#psPayForm', sheet).onsubmit = e => {
      e.preventDefault(); const amt = Number($('#psPayAmt', sheet).value); if (!amt || amt <= 0) return;
      ui.payMethod = chosenMethod;
      const snap = snapshot();
      applyCustomerTx(cust, 'jama', amt, `Payment received (${chosenMethod.toUpperCase()})`, 'manual', { payMethod: chosenMethod });
      saveState(); renderCounter(); if (ui.route === 'reports') renderReports(); closeModal();
      showToast(`${cust.name} paid ${fmtInr(amt)} (${chosenMethod.toUpperCase()})`, { snap });
    };
    $('#psSendWaLink', sheet)?.addEventListener('click', () => {
      cust.lastReminderAt = Date.now();
      if (cust.reminderRule && cust.reminderRule !== 'none') cust.nextReminderAt = nextReminderTimestamp(cust.reminderRule);
      saveState(); renderCounter();
    });
    sheet.onclick = e => {
      const pm = e.target.closest('[data-pm]');
      if (pm) {
        chosenMethod = pm.dataset.pm; ui.payMethod = chosenMethod;
        $$('[data-pm]', sheet).forEach(b => b.classList.toggle('is-active', b.dataset.pm === chosenMethod));
        return;
      }
      if (e.target.closest('[data-close]')) closeModal();
      else if (e.target.closest('#psCopyUpi')) { navigator.clipboard?.writeText(state.set.upi).catch(() => {}); e.target.closest('#psCopyUpi').textContent = 'Copied ✓'; }
      else if (e.target.closest('#psCopyWa')) { navigator.clipboard?.writeText(wa.message).catch(() => {}); e.target.closest('#psCopyWa').textContent = 'Copied ✓'; }
      else if (e.target.closest('#psPdfBtn')) Reports.openPrintableStatement(state, { period: '3m', customerId: cust.id, lang: state.lang });
    };
  }
  function openPinOverrideModal(check, onSuccess) {
    const sheet = openModal(`<div class="modal-head"><h3>Voice Verification Failed</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div><div class="honest-alert">Similarity: <strong>${esc(check.pct)}%</strong> (needs ${esc(check.thresholdPct)}%). Enter PIN to continue.</div><form id="pinOverrideForm" style="margin-top:.7rem"><input class="in mono" id="pinOvIn" type="password" inputmode="numeric" maxlength="6" placeholder="4–6 digit PIN"><small id="pinOvErr" style="color:#b91c1c"></small><div class="modal-actions"><button type="submit" class="pill cta">Verify PIN &amp; Run</button></div></form>`);
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); };
    $('#pinOverrideForm', sheet).onsubmit = e => { e.preventDefault(); if (verifyOwnerPinValue($('#pinOvIn', sheet).value.trim())) { closeModal(); onSuccess(); } else $('#pinOvErr', sheet).textContent = 'Incorrect PIN.'; };
  }

  /* ═══════════ TOAST ═══════════ */
  function showToast(msg, { snap = null, allowEdit = false, onEdit = null, showTrash = false, voiceLogId = null } = {}) {
    const toast = $('#toast'); if (!toast) return;
    clearTimeout(ui.toastTimer); ui.toastFuseAnim?.cancel();
    ui.undoSnapshot = snap;
    ui.undoVoiceLogId = voiceLogId;
    toast.innerHTML = `<div class="toast-head"><span class="toast-msg">${esc(msg)}</span><button type="button" class="lp-icon-btn" data-tact="close">✕</button></div><div class="toast-btns">${snap ? `<button type="button" class="pill pill-sm danger" data-tact="undo">↶ ${esc(t('undo'))}</button>` : ''}${showTrash ? `<button type="button" class="pill pill-sm pill-soft" data-tact="trash">Trash Bin</button>` : ''}${allowEdit ? `<button type="button" class="pill pill-sm pill-soft" data-tact="edit">${esc(t('edit'))}</button>` : ''}<button type="button" class="pill pill-sm pill-soft" data-tact="respeak">${esc(t('respeak'))}</button></div><span class="toast-fuse" id="toastFuse"></span>`;
    toast.classList.add('show');
    const fuse = $('#toastFuse', toast), DUR = 8000;
    ui.toastRemainingMs = DUR; ui.toastStartTs = performance.now(); ui.toastPaused = false;
    if (fuse?.animate && !REDUCED_MOTION) ui.toastFuseAnim = fuse.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: DUR, easing: 'linear', fill: 'forwards' });
    ui.toastTimer = setTimeout(hideToast, DUR);
    toast.onpointerenter = () => { if (ui.toastPaused) return; ui.toastPaused = true; clearTimeout(ui.toastTimer); ui.toastRemainingMs = Math.max(800, ui.toastRemainingMs - (performance.now() - ui.toastStartTs)); ui.toastFuseAnim?.pause?.(); };
    toast.onpointerleave = () => { if (!ui.toastPaused) return; ui.toastPaused = false; ui.toastStartTs = performance.now(); ui.toastFuseAnim?.play?.(); ui.toastTimer = setTimeout(hideToast, ui.toastRemainingMs); };
    toast.onclick = e => {
      const b = e.target.closest('[data-tact]'); if (!b) return;
      if (b.dataset.tact === 'close') hideToast();
      else if (b.dataset.tact === 'trash') { hideToast(); openTrashBinModal(); }
      else if (b.dataset.tact === 'undo' && ui.undoSnapshot) {
        restoreSnapshot(ui.undoSnapshot);
        if (ui.undoVoiceLogId) {
          const vl = state.voiceLog.find(x => x.id === ui.undoVoiceLogId);
          if (vl) vl.status = 'Undone';
          saveState();
        }
        hideToast(); showToast('Undone!');
      }
      else if (b.dataset.tact === 'edit') { hideToast(); if (onEdit) onEdit(); }
      else if (b.dataset.tact === 'respeak') { hideToast(); triggerVoiceStart(); }
    };
  }
  function hideToast() { $('#toast')?.classList.remove('show'); clearTimeout(ui.toastTimer); ui.toastFuseAnim?.cancel(); }

  /* ═══════════ SYNCHRONOUS VOICE ENGINE + VOICE PILL ═══════════ */
  const vpState = { env: 0.08, hist: new Array(60).fill(0.08), lastSample: 0, lastFrame: 0, raf: 0, startedAt: 0, holding: false, startX: 0, canceling: false, active: false };
  function resolveVoiceLang() { const cl = VoiceEngine.getConfig().lang || 'hi-IN'; return cl === 'auto' ? (state.lang === 'en' ? 'en-IN' : 'hi-IN') : cl; }
  function triggerVoiceStart() { if (window.VoiceEngine) VoiceEngine.start({ lang: resolveVoiceLang(), uiLang: state.lang }); }
  function setupVoiceEngine() {
    if (!window.VoiceEngine) return;
    VoiceEngine.configure({
      customers: state.c, items: state.i, uiLang: state.lang,
      onState(next) {
        const pill = $('#voicePill'), tr = $('#transcriptLine'), on = next === 'listening' || next === 'calibrating' || next === 'processing';
        if (pill) { pill.dataset.state = on ? 'listening' : 'idle'; pill.setAttribute('aria-pressed', on ? 'true' : 'false'); }
        if (tr) { if (next === 'listening' || next === 'calibrating') tr.textContent = t('mic_listening'); else if (next === 'processing') tr.textContent = t('mic_processing'); else if (next === 'idle' && !tr.dataset.hasResult) tr.textContent = t('mic_ready'); }
        if (next === 'listening' || next === 'calibrating') startVoiceWave(); else stopVoiceWave();
      },
      onLevel(lvl) { const tg = Math.max(0.06, Math.min(1, Number(lvl) || 0)); vpState.env += (tg - vpState.env) * (1 - Math.exp(-0.04 / (tg > vpState.env ? 0.04 : 0.22))); },
      onTranscript(txt) { const el = $('#transcriptLine'); if (el && txt) { el.dataset.hasResult = '1'; el.textContent = `“${txt}”`; } },
      onResult(res) {
        if (!res) return; const txt = res.transcript || '', el = $('#transcriptLine');
        if (el && txt) { el.dataset.hasResult = '1'; el.textContent = `“${txt}”`; }
        if (res.speakerCheck && !res.speakerCheck.verified) {
          logVoiceEvent({ transcript: txt, source: res.source || 'voice', parsedSummary: `Voice Lock blocked (${res.speakerCheck.pct}%)`, confidence: res.speakerCheck.pct, status: 'Blocked' });
          saveState();
          if (VoiceEngine.hasPin() || hasAnyOwnerAuth()) openPinOverrideModal(res.speakerCheck, () => runCommand(txt, { parsed: res.parsed, source: res.source || 'voice' }));
          else showToast(`Voice Lock blocked (${res.speakerCheck.pct}%). Set a PIN in Settings.`);
          return;
        }
        if (txt || res.parsed?.length) runCommand(txt, { parsed: res.parsed, source: res.source || 'voice' });
      },
      onError(err) { const msg = err?.message || 'Microphone error.'; const el = $('#transcriptLine'); if (el) { el.dataset.hasResult = '1'; el.textContent = msg; } showToast(msg); }
    });
    const cfg = VoiceEngine.getConfig();
    setSegmentActive('micLangSeg', 'data-mlang', cfg.lang || 'hi-IN');
    if ($('#triggerBadge')) $('#triggerBadge').textContent = cfg.triggerMode === 'ptt' ? 'Hold' : 'Tap';
  }
  function startVoiceWave() {
    if (vpState.active) return; vpState.active = true; vpState.startedAt = vpState.lastFrame = vpState.lastSample = performance.now();
    const cv = $('#vpWave'), tm = $('#vpTime');
    const frame = now => {
      if (!vpState.active) return;
      const dt = (now - vpState.lastFrame) / 1000; vpState.lastFrame = now;
      if (tm) tm.textContent = fmtTimer((now - vpState.startedAt) / 1000);
      if (now - vpState.lastSample >= 65) { vpState.lastSample = now; vpState.hist.push(vpState.env); if (vpState.hist.length > 60) vpState.hist.shift(); }
      vpState.env = Math.max(0.08, vpState.env * Math.exp(-dt / 0.28));
      if (cv) {
        const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(60, Math.round(cv.clientWidth || 120)), h = Math.max(24, Math.round(cv.clientHeight || 28));
        if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
        const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
        const step = 4 * dpr, bw = 2.2 * dpr, sl = vpState.hist.slice(-Math.floor(cv.width / step));
        sl.forEach((v, i) => { const bh = Math.max(3 * dpr, v * cv.height * 0.88); ctx.fillStyle = '#c4f041'; ctx.fillRect(i * step, (cv.height - bh) / 2, bw, bh); });
      }
      vpState.raf = requestAnimationFrame(frame);
    };
    vpState.raf = requestAnimationFrame(frame);
  }
  function stopVoiceWave() { vpState.active = false; cancelAnimationFrame(vpState.raf); vpState.raf = 0; }
  function bindVoicePill() {
    const pill = $('#voicePill'); if (!pill || !window.VoiceEngine) return;
    pill.addEventListener('pointerdown', e => { if (e.button !== 0) return; vpState.holding = true; vpState.startX = e.clientX; vpState.canceling = false; pill.style.setProperty('--vp-cancel', '0'); pill.setPointerCapture?.(e.pointerId); if (VoiceEngine.getConfig().triggerMode === 'ptt' && VoiceEngine.getState() === 'idle') triggerVoiceStart(); });
    pill.addEventListener('pointermove', e => { if (!vpState.holding) return; const dx = vpState.startX - e.clientX; pill.style.setProperty('--vp-cancel', Math.max(0, Math.min(1, dx / 64)).toFixed(2)); vpState.canceling = dx >= 64; });
    const release = e => {
      if (!vpState.holding) return; vpState.holding = false; pill.style.setProperty('--vp-cancel', '0');
      if (e?.pointerId != null) try { pill.releasePointerCapture?.(e.pointerId); } catch {}
      if (vpState.canceling) { VoiceEngine.cancel(); vpState.canceling = false; return; }
      if (VoiceEngine.getConfig().triggerMode === 'ptt') { if (VoiceEngine.getState() !== 'idle') VoiceEngine.stop(); }
      else { if (VoiceEngine.getState() === 'idle' || VoiceEngine.getState() === 'error') triggerVoiceStart(); else VoiceEngine.stop(); }
    };
    pill.addEventListener('pointerup', release);
    pill.addEventListener('pointercancel', e => { vpState.holding = false; vpState.canceling = false; pill.style.setProperty('--vp-cancel', '0'); if (e?.pointerId != null) try { pill.releasePointerCapture?.(e.pointerId); } catch {} });
    document.addEventListener('keydown', e => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (e.key === 'Escape') { if (ui.tourActive) endTour(true); else if ($('#modal').classList.contains('open')) closeModal(); else if ($('#side').classList.contains('open')) closeDrawer(); else if (VoiceEngine.getState() !== 'idle') VoiceEngine.cancel(); else hideToast(); return; }
      if (ui.route === 'counter' && e.code === 'Space' && !['input', 'textarea', 'select', 'button', 'a'].includes(tag) && !e.repeat) {
        e.preventDefault();
        if (VoiceEngine.getConfig().triggerMode === 'ptt') triggerVoiceStart();
        else { if (VoiceEngine.getState() === 'idle' || VoiceEngine.getState() === 'error') triggerVoiceStart(); else VoiceEngine.stop(); }
      }
    });
    document.addEventListener('keyup', e => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (ui.route === 'counter' && e.code === 'Space' && !['input', 'textarea', 'select', 'button', 'a'].includes(tag) && VoiceEngine.getConfig().triggerMode === 'ptt' && VoiceEngine.getState() !== 'idle') VoiceEngine.stop();
    });
  }

  /* ═══════════ REPORTS (WITH FIXED OPTION WHEEL + UNCLIPPED DUAL AREA CHART) ═══════════ */
  function getWheelPeriods() {
    return [
      { id: 'this_month', label: t('ow_this_month') }, { id: '1m', label: t('ow_1m') },
      { id: '3m', label: t('ow_3m') }, { id: '6m', label: t('ow_6m') },
      { id: '1y', label: t('ow_1y') }, { id: 'all', label: t('ow_all') }, { id: 'custom', label: t('ow_custom') }
    ];
  }
  function initReportOptionWheel() {
    const wheel = $('#reportPeriodWheel'), listWrap = $('#reportWheelItems');
    if (!wheel || !listWrap) return;
    const periods = getWheelPeriods();
    listWrap.innerHTML = periods.map((p, i) => `<div class="ow__item" data-widx="${i}" role="option">${esc(p.label)}</div>`).join('');
    const idx = Math.max(0, periods.findIndex(p => p.id === ui.reportPeriod));
    ui.wheelCur = idx; ui.wheelTarget = idx;
    function layout() {
      const liveNodes = $$('.ow__item', listWrap), sel = Math.round(ui.wheelTarget), tilt = (10 * Math.PI) / 180, R = 36 / tilt;
      liveNodes.forEach((n, i) => {
        const d = i - ui.wheelCur, ang = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d * tilt)), on = sel === i;
        n.style.transform = `translate3d(${(-(R * (1 - Math.cos(ang))) * 0.65).toFixed(1)}px, ${(R * Math.sin(ang)).toFixed(1)}px, 0)`;
        n.style.setProperty('--ow-p', (on ? 1 : Math.max(0.18, 1 - Math.abs(d) * 0.36)).toFixed(2));
        n.style.setProperty('--ow-blur', `${on ? 0 : Math.min(3, Math.max(0, (Math.abs(d) - 0.35) * 1.1)).toFixed(2)}px`);
        n.setAttribute('aria-selected', on ? 'true' : 'false');
        n.classList.toggle('is-active', on);
      });
    }
    function spinTo(targetIdx, apply = true) {
      const curP = getWheelPeriods(), clamped = Math.max(0, Math.min(curP.length - 1, targetIdx));
      ui.wheelTarget = clamped; layout();
      if (apply && curP[clamped].id !== ui.reportPeriod) { ui.reportPeriod = curP[clamped].id; renderReportsDataOnly(); }
      if (!ui.wheelRaf) {
        let last = performance.now();
        const loop = now => {
          const dt = Math.min(0.05, (now - last) / 1000); last = now;
          ui.wheelCur += (ui.wheelTarget - ui.wheelCur) * (1 - Math.exp(-dt / 0.14)); layout();
          if (Math.abs(ui.wheelTarget - ui.wheelCur) > 0.004) ui.wheelRaf = requestAnimationFrame(loop);
          else { ui.wheelCur = ui.wheelTarget; layout(); ui.wheelRaf = 0; }
        };
        ui.wheelRaf = requestAnimationFrame(loop);
      }
    }
    layout(); wheel._spinTo = spinTo;
    if (wheel._bound) return; wheel._bound = true;
    wheel.addEventListener('wheel', e => { e.preventDefault(); wheel._spinTo(ui.wheelTarget + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
    let sy = 0, drag = false, moved = false, cap = false;
    wheel.addEventListener('pointerdown', e => { sy = e.clientY; drag = true; moved = false; cap = false; });
    wheel.addEventListener('pointermove', e => { if (!drag) return; const dy = sy - e.clientY; if (Math.abs(dy) >= 24) { if (!cap) { cap = true; wheel.setPointerCapture?.(e.pointerId); } moved = true; wheel._spinTo(ui.wheelTarget + (dy > 0 ? 1 : -1)); sy = e.clientY; } });
    wheel.addEventListener('pointerup', e => {
      if (!drag) return; const wasMoved = moved; drag = false; moved = false;
      if (cap) { cap = false; try { wheel.releasePointerCapture?.(e.pointerId); } catch {} }
      if (!wasMoved) { const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ow__item') || e.target.closest('.ow__item'); if (hit?.dataset.widx != null) wheel._spinTo(Number(hit.dataset.widx)); }
    });
    wheel.addEventListener('pointercancel', () => { drag = false; moved = false; cap = false; });
    wheel.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); wheel._spinTo(ui.wheelTarget + 1); } if (e.key === 'ArrowUp') { e.preventDefault(); wheel._spinTo(ui.wheelTarget - 1); } });
    listWrap.addEventListener('click', e => { const hit = e.target.closest('.ow__item'); if (hit?.dataset.widx != null) wheel._spinTo(Number(hit.dataset.widx)); });
  }
  function renderReports() { initReportOptionWheel(); renderReportsDataOnly(); }
  function renderReportsDataOnly() {
    if (!window.Reports) return;
    $('#customDates').hidden = ui.reportPeriod !== 'custom';
    const has = state.l.length > 0;
    $('#reportsEmptyState').hidden = has; $('#reportsTabsShell').hidden = !has;
    const sum = Reports.summarizePeriod(state.l, ui.reportPeriod, ui.customRange);
    $('#repRangeLabel').textContent = `${sum.label} · ${sum.txCount} entries`;
    animateCount($('#rCredit'), sum.udhaar, { format: 'inr' });
    animateCount($('#rCollected'), sum.jama, { format: 'inr' });
    animateCount($('#rNet'), sum.netPending, { format: 'inr' });
    renderContextMeter($('#recoveryMeterWrap'), { pct: sum.recoveryRate || 0, title: t('recovery_rate'), subtitle: `${fmtInr(sum.jama)} / ${fmtInr(sum.udhaar)}`, breakdown: [{ label: t('lg_collected'), value: fmtInr(sum.jama), color: '#c4f041' }, { label: t('rk_net'), value: fmtInr(Math.max(0, sum.udhaar - sum.jama)), color: '#fa8e66' }] });
    populateReportSelectors();
    if (!has) return;
    syncReportTabs(); drawReportsChart(sum); renderReportBars(sum); renderTearTicket(); renderLedgerTable();
  }
  function syncReportTabs() {
    setSegmentActive('repTabSeg', 'data-rtab', ui.reportTab);
    $$('.rtab-pane').forEach(p => p.classList.toggle('is-active', p.id === `rtab-${ui.reportTab}`));
    if (ui.reportTab === 'overview') requestAnimationFrame(() => drawReportsChart());
  }
  function populateReportSelectors() {
    const sSel = $('#stmtCustomerSel'), tSel = $('#ticketCustSel'), lSel = $('#ledgerCustSel');
    const ps = sSel?.value || '', pl = lSel?.value || '';
    const opts = state.c.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(fmtBalance(c.bal).text)})</option>`).join('');
    if (sSel) { sSel.innerHTML = `<option value="">${esc(t('full_shop_stmt'))}</option>${opts}`; sSel.value = ps; }
    if (lSel) { lSel.innerHTML = `<option value="">${esc(t('all_custs'))}</option>${opts}`; lSel.value = pl; }
    if (tSel) {
      tSel.innerHTML = state.c.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
      if (!ui.ticketCustId || !state.c.some(c => c.id === ui.ticketCustId)) ui.ticketCustId = (state.c.find(c => c.bal > 0) || state.c[0])?.id || null;
      if (ui.ticketCustId) tSel.value = ui.ticketCustId;
    }
  }
  function drawReportsChart(sumArg) {
    const cv = $('#repChart'); if (!cv || !window.Reports) return;
    const months = (sumArg || Reports.summarizePeriod(state.l, ui.reportPeriod, ui.customRange)).byMonth || [];
    const cssW = Math.max(260, Math.round(cv.parentElement.clientWidth || 620)), cssH = 228, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cssW * dpr; cv.height = cssH * dpr; cv.style.width = `${cssW}px`; cv.style.height = `${cssH}px`;
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cssW, cssH);
    const cs = getComputedStyle(document.documentElement), ink = cs.getPropertyValue('--lp-black').trim() || '#000', muted = cs.getPropertyValue('--lp-muted').trim() || '#5a5a55';
    if (!months.length) { ui.chartPoints = []; ctx.fillStyle = muted; ctx.textAlign = 'center'; ctx.fillText(t('no_data'), cssW / 2, cssH / 2); return; }
    const padL = 52, padR = 32, padT = 16, padB = 34, plotW = cssW - padL - padR, plotH = cssH - padT - padB;
    const maxV = Math.max(100, ...months.flatMap(m => [m.udhaar, m.jama])) * 1.18;
    ctx.font = '500 10.5px Geist Mono, monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 3; i++) {
      const v = (maxV * i) / 3, y = padT + plotH - (plotH * i) / 3;
      ctx.strokeStyle = 'rgba(128,128,120,0.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(cssW - padR, y); ctx.stroke();
      ctx.fillStyle = muted; ctx.fillText(v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `₹${Math.round(v)}`, padL - 8, y);
    }
    const pts = months.map((m, i) => ({ x: months.length === 1 ? padL + plotW / 2 : padL + (plotW * i) / (months.length - 1), yu: padT + plotH - (m.udhaar / maxV) * plotH, yj: padT + plotH - (m.jama / maxV) * plotH, label: m.label, udhaar: m.udhaar, jama: m.jama }));
    ui.chartPoints = pts;
    const draw = (k, col, fill) => {
      ctx.beginPath();
      pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p[k]); else { const pv = pts[i - 1], cx = (pv.x + p.x) / 2; ctx.bezierCurveTo(cx, pv[k], cx, p[k], p.x, p[k]); } });
      ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.lineTo(pts[pts.length - 1].x, padT + plotH); ctx.lineTo(pts[0].x, padT + plotH); ctx.closePath();
      const g = ctx.createLinearGradient(0, padT, 0, padT + plotH); g.addColorStop(0, fill); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fill();
      pts.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p[k], 3.5, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); });
    };
    draw('yu', ink, document.documentElement.dataset.theme === 'dark' ? 'rgba(196,240,65,0.22)' : 'rgba(0,0,0,0.12)');
    draw('yj', '#c084fc', 'rgba(192,132,252,0.22)');
    ctx.textBaseline = 'top'; ctx.fillStyle = muted;
    pts.forEach((p, i) => {
      if (pts.length <= 7 || i % Math.ceil(pts.length / 6) === 0 || i === pts.length - 1) {
        ctx.textAlign = (pts.length > 1 && i === pts.length - 1) ? 'right' : ((pts.length > 1 && i === 0) ? 'left' : 'center');
        ctx.fillText(p.label, p.x, padT + plotH + 10);
      }
    });
  }
  function renderReportBars(sum) {
    const cw = $('#topCustBars'), iw = $('#topItemBars');
    if (cw) {
      const rows = (sum.topCustomers || []).slice().sort((a, b) => (b.udhaar || 0) - (a.udhaar || 0)).slice(0, 5), maxU = Math.max(1, ...rows.map(r => r.udhaar));
      cw.innerHTML = rows.length ? rows.map(r => `<div class="hbar-row"><div class="hbar-top"><strong>${esc(r.name)}</strong><span class="mono">${esc(fmtInr(r.udhaar))}</span></div><div class="hbar-track"><i class="hbar-fill hbar-fill--credit" style="width:${Math.max(4, Math.round((r.udhaar / maxU) * 100))}%"></i></div></div>`).join('') : `<p class="mut">${esc(t('no_data'))}</p>`;
    }
    if (iw) {
      const rows = (sum.inventoryVelocity || []).slice().sort((a, b) => ((b.outQty || 0) + (b.inQty || 0)) - ((a.outQty || 0) + (a.inQty || 0))).slice(0, 5), maxQ = Math.max(1, ...rows.map(r => (r.outQty || 0) + (r.inQty || 0)));
      iw.innerHTML = rows.length ? rows.map(r => { const tot = Math.round(((r.outQty || 0) + (r.inQty || 0)) * 100) / 100; return `<div class="hbar-row"><div class="hbar-top"><strong>${esc(r.itemName)}</strong><span class="mono">${tot} ${esc(r.unit || '')}</span></div><div class="hbar-track"><i class="hbar-fill hbar-fill--stock" style="width:${Math.max(4, Math.round((tot / maxQ) * 100))}%"></i></div></div>`; }).join('') : `<p class="mut">${esc(t('no_data'))}</p>`;
    }
  }
  function renderTearTicket() {
    const st = $('#ticketStage'); if (!st || !window.Reports) return;
    const cust = state.c.find(c => c.id === ui.ticketCustId) || state.c[0];
    if (!cust) { st.innerHTML = `<p class="mut">${esc(t('no_data'))}</p>`; return; }
    const tk = buildTearTicketMarkup(cust, 'repTT'); st.innerHTML = tk.html; wireTearTicket(st, cust, 'repTT', tk.due, tk.receiptNo);
  }
  function renderLedgerTable() {
    const tbl = $('#ledgerTable'); if (!tbl || !window.Reports) return;
    const rows = Reports.filterByPeriod(state.l, ui.reportPeriod, ui.customRange).entries.filter(e => {
      const tf = $('#ledgerTypeSel')?.value || '', cf = $('#ledgerCustSel')?.value || '', q = ($('#ledgerSearch')?.value || '').trim().toLowerCase();
      if (tf && e.type !== tf) return false; if (cf && e.cid !== cf) return false;
      return !q || `${e.c || ''} ${e.itemName || ''} ${e.note || ''} ${e.type || ''} ${e.actorName || ''}`.toLowerCase().includes(q);
    }).sort((a, b) => b.t - a.t).slice(0, 150);
    const typeText = e => {
      if (e.type === 'udhaar') return t('type_credit');
      if (e.type === 'jama') return t('type_payment');
      if (e.type === 'supplier_purchase') return t('type_sup_purchase');
      if (e.type === 'supplier_payment') return t('type_sup_payment');
      return t('type_stock');
    };
    tbl.innerHTML = `<thead><tr><th>Date</th><th>Party / Item</th><th>Type</th><th>Note / Items</th><th>Amount</th><th>Staff</th><th>Source</th><th></th></tr></thead><tbody>${rows.length ? rows.map(e => {
      const pm = e.payMethod ? ` · ${String(e.payMethod).toUpperCase()}` : '';
      const amt = e.type === 'stock' ? `${isStockIn(e.dir) ? '+' : '−'}${esc(e.q)} ${esc(e.unit || '')}` : esc(fmtInr(e.amt));
      return `<tr><td class="mono">${esc(fmtDate(e.t))}</td><td><strong>${esc(e.c || e.itemName || '—')}</strong></td><td class="mono">${esc(typeText(e))}</td><td>${esc((e.note || '—') + pm)}${formatEntryLinesSub(e)}</td><td class="mono">${amt}</td><td>${esc(e.actorName || 'Owner')}</td><td><span class="src-pill src-${esc(e.src || 'demo')}">${esc(e.src || 'demo')}</span></td><td><button type="button" class="qbtn" data-ldel="${esc(e.id)}" title="Move entry to Trash">✕</button></td></tr>`;
    }).join('') : `<tr><td colspan="8" style="text-align:center" class="mut">${esc(t('no_data'))}</td></tr>`}</tbody>`;
    tbl.onclick = e => {
      const b = e.target.closest('[data-ldel]'); if (!b) return;
      const entry = state.l.find(x => x.id === b.dataset.ldel); if (!entry) return;
      const snap = snapshot();
      moveToTrash('entry', entry);
      state.l = state.l.filter(x => x.id !== entry.id);
      saveState(); renderLedgerTable(); renderCounter();
      showToast('Moved entry to Trash (30 days)', { snap, showTrash: true });
    };
  }

  /* ═══════════ V5 MODALS (SUPPLIERS, REMINDERS, CLOSE DAY, HOME GUIDE, CSV, LOG, TRASH, STAFF, BIO, LEGAL) ═══════════ */
  function openNewSupplierDrawer() {
    const sheet = openModal(`
      <div class="modal-head"><h3>Add Supplier (To Pay)</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <form id="newSupForm">
        <label>Supplier Name *<input class="in" name="name" required placeholder="Wholesale Traders"></label>
        <label>Phone (10 digits)<input class="in" name="phone" type="tel" maxlength="14"></label>
        <label>Category / Note<input class="in" name="tag" placeholder="Grains, Dairy, Oil…"></label>
        <label>Opening Balance To Pay (₹)<input class="in" name="bal" type="number" min="0" value="0"></label>
        <div class="modal-actions"><button type="submit" class="pill cta">Add Supplier</button><button type="button" class="pill pill-soft" data-close>Cancel</button></div>
      </form>
    `, { drawer: true });
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); };
    $('#newSupForm', sheet).onsubmit = e => {
      e.preventDefault(); const fd = new FormData(e.target); const name = String(fd.get('name') || '').trim(); if (!name) return;
      const bal = Math.max(0, Number(fd.get('bal')) || 0);
      const sup = { id: uid('s'), name, phone: String(fd.get('phone') || '').replace(/\D/g, '').slice(-10), tag: String(fd.get('tag') || '').trim() || 'Wholesale', bal, ln: bal ? 'Opening bill' : 'New supplier', lt: Date.now(), createdAt: Date.now() };
      state.suppliers.unshift(sup); ui.openPanel = 'suppliers'; ui.openSupId = sup.id; saveState(); renderCounter();
      closeModal(); showToast(`Added supplier ${sup.name}`);
    };
  }
  function openSupplierTxModal(sup, type) {
    const isBill = type === 'supplier_purchase';
    let method = 'cash';
    const sheet = openModal(`
      <div class="modal-head"><h3>${esc(isBill ? t('btn_sup_bill') : t('btn_sup_pay'))} · ${esc(sup.name)}</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      ${!isBill ? `<div class="pay-method-row"><button type="button" class="pm-btn is-active" data-spm="cash">Cash</button><button type="button" class="pm-btn" data-spm="upi">UPI</button></div>` : ''}
      <form id="supTxForm">
        <label>Amount (₹) *<input class="in mono" name="amt" type="number" min="1" step="0.5" required value="${!isBill && sup.bal > 0 ? esc(sup.bal) : ''}"></label>
        <label>Note<input class="in" name="note" placeholder="${isBill ? 'Invoice / crate details' : 'Payment reference'}"></label>
        <div class="modal-actions"><button type="submit" class="pill cta">${isBill ? 'Save Purchase Bill' : 'Record Payment Paid'}</button><button type="button" class="pill pill-soft" data-close>Cancel</button></div>
      </form>
    `);
    sheet.onclick = e => {
      const pm = e.target.closest('[data-spm]');
      if (pm) { method = pm.dataset.spm; $$('[data-spm]', sheet).forEach(b => b.classList.toggle('is-active', b.dataset.spm === method)); return; }
      if (e.target.closest('[data-close]')) closeModal();
    };
    $('#supTxForm', sheet).onsubmit = e => {
      e.preventDefault(); const fd = new FormData(e.target); const amt = Number(fd.get('amt')); if (!amt || amt <= 0) return;
      const snap = snapshot();
      applySupplierTx(sup, type, amt, String(fd.get('note') || '').trim(), isBill ? null : method);
      saveState(); renderCounter(); if (ui.route === 'reports') renderReports(); closeModal();
      showToast(`${sup.name} ${isBill ? '+' : '−'}${fmtInr(amt)}`, { snap });
    };
  }
  function openRemindersQueueModal() {
    const due = getDueReminderCustomers();
    const rowsHtml = due.length ? due.map(c => {
      const entries = state.l.filter(e => e.type !== 'stock' && e.partyType !== 'supplier' && ((e.cid && e.cid === c.id) || e.c === c.name)).slice(0, 5);
      const wa = window.Reports ? Reports.buildWhatsAppReminder({ shop: state.set.shop || 'My Store', upi: state.set.upi, customer: c, entries, lang: state.lang }) : { url: '#', message: '' };
      return `<div class="queue-row" data-qcid="${esc(c.id)}"><div><strong>${esc(c.name)}</strong><div class="cust-sub mono">${esc(fmtInr(c.bal))} · ${esc(c.reminderRule)} · due ${esc(fmtDate(c.nextReminderAt))}</div></div><div class="qty-btns"><a class="pill pill-sm cta" data-qwa="${esc(c.id)}" href="${esc(wa.url)}" target="_blank" rel="noopener">Send on WhatsApp ↗</a><button type="button" class="lp-pill-lite" data-qsnooze="${esc(c.id)}">Snooze +3d</button></div></div>`;
    }).join('') : `<p class="mut" style="padding:1rem;text-align:center">No reminders due today. Set a schedule inside any customer’s Payment &amp; Share sheet.</p>`;
    const sheet = openModal(`
      <div class="modal-head"><h3>Reminders Due (${due.length})</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <div class="note-box" style="margin-bottom:.65rem">Browser prepares each message — tap Send inside WhatsApp.</div>
      <div class="queue-list">${rowsHtml}</div>
    `);
    sheet.classList.add('sheet-wide');
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { closeModal(); return; }
      const waBtn = e.target.closest('[data-qwa]');
      if (waBtn) {
        const c = state.c.find(x => x.id === waBtn.dataset.qwa);
        if (c) { c.lastReminderAt = Date.now(); c.nextReminderAt = nextReminderTimestamp(c.reminderRule); saveState(); renderCounter(); setTimeout(() => openRemindersQueueModal(), 150); }
        return;
      }
      const snz = e.target.closest('[data-qsnooze]');
      if (snz) {
        const c = state.c.find(x => x.id === snz.dataset.qsnooze);
        if (c) { c.nextReminderAt = Date.now() + 3 * 86400000; saveState(); renderCounter(); openRemindersQueueModal(); }
      }
    };
  }
  function exportJsonBackup() {
    state.meta.lastBackupAt = Date.now();
    saveState();
    const b = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = `bolkhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
    if ($('#dataStatus')) $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} JSON backup saved.`;
    if ($('#lastBackupTxt')) $('#lastBackupTxt').textContent = `Last backup: ${fmtDate(state.meta.lastBackupAt)} · ${fmtTime(state.meta.lastBackupAt)}`;
    syncBackupNudge();
    showToast('JSON backup saved!');
  }
  function openCloseDayModal() {
    if (!window.Reports || typeof Reports.buildClosingSummary !== 'function') { showToast('Reports helper unavailable.'); return; }
    const sum = Reports.buildClosingSummary(state);
    const lowHtml = sum.lowStockItems.length
      ? `<ul class="close-list">${sum.lowStockItems.slice(0, 8).map(it => `<li>${esc(it.name)} — ${esc(it.stock)} ${esc(it.unit)} left (alert ≤ ${esc(it.low)})</li>`).join('')}</ul>`
      : `<p class="mut" style="font-size:.82rem">All stock items look healthy.</p>`;
    const sheet = openModal(`
      <div class="modal-head"><div><h3>Daily Closing Summary</h3><small class="mono">${esc(sum.dateLabel)} · ${esc(state.set.shop || 'My Store')}</small></div><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <div class="close-grid">
        <div class="close-stat close-stat--lime"><small>Today Collected</small><b class="mono">${esc(fmtInr(sum.todayCollectedTotal))}</b><small class="mono">Cash ${esc(fmtInr(sum.todayCollectedCash))} · UPI ${esc(fmtInr(sum.todayCollectedUpi))}</small></div>
        <div class="close-stat"><small>Today Credit Given</small><b class="mono">${esc(fmtInr(sum.todayCredit))}</b><small class="mono">Supplier Paid: ${esc(fmtInr(sum.supplierPaymentsToday))}</small></div>
        <div class="close-stat close-stat--sky"><small>Shop Net Position</small><b class="mono">${esc(fmtInr(sum.netPosition))}</b><small class="mono">Collect ${esc(fmtInr(sum.totalToCollect))} − Pay ${esc(fmtInr(sum.totalToPay))}</small></div>
        <div class="close-stat"><small>Pending Actions</small><b class="mono">${esc(sum.lowStockItems.length)} low · ${esc(sum.dueRemindersCount)} due</b><small>Stock alerts · Reminders</small></div>
      </div>
      <span class="ps-label" style="margin-top:.6rem">Low Stock to Reorder</span>
      ${lowHtml}
      <span class="ps-label" style="margin-top:.6rem">WhatsApp Summary Text</span>
      <div class="wa-preview mono">${esc(sum.whatsappText)}</div>
      <div class="modal-actions">
        <button type="button" class="pill pill-sm cta" id="cdCopyWa">Copy WhatsApp Summary</button>
        <button type="button" class="pill pill-sm pill-soft" id="cdBackupBtn">Quick Backup (JSON)</button>
      </div>
    `);
    sheet.classList.add('sheet-wide');
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) closeModal();
      else if (e.target.closest('#cdCopyWa')) { navigator.clipboard?.writeText(sum.whatsappText).catch(() => {}); e.target.closest('#cdCopyWa').textContent = 'Copied ✓'; }
      else if (e.target.closest('#cdBackupBtn')) exportJsonBackup();
    };
  }
  function openSaveHomeModal() {
    const url = window.location.href.split('#')[0];
    const sheet = openModal(`
      <div class="modal-head"><h3>Save to Home Screen</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <p class="mut" style="font-size:.86rem">Keep BolKhata one tap away on your phone — no app store download needed.</p>
      <div class="install-grid">
        <div class="install-card">
          <h4>Android (Chrome)</h4>
          <ol>
            <li>Open this link in Chrome.</li>
            <li>Tap the <strong>⋮</strong> menu in the top-right corner.</li>
            <li>Tap <strong>Add to Home screen</strong>, then <strong>Add</strong>.</li>
          </ol>
        </div>
        <div class="install-card">
          <h4>iPhone (Safari)</h4>
          <ol>
            <li>Open this link in Safari.</li>
            <li>Tap the <strong>Share</strong> icon at the bottom.</li>
            <li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
          </ol>
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="pill pill-sm cta" id="copySiteLinkBtn">Copy Website Link</button>
        <span class="mono mut" style="font-size:.72rem;overflow-wrap:anywhere">${esc(url)}</span>
      </div>
    `);
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) closeModal();
      else if (e.target.closest('#copySiteLinkBtn')) { navigator.clipboard?.writeText(url).catch(() => {}); e.target.closest('#copySiteLinkBtn').textContent = 'Link Copied ✓'; }
    };
  }
  function openCsvImportModal(defaultKind = 'customers') {
    let kind = defaultKind, parsed = null;
    const sheet = openModal(`
      <div class="modal-head"><h3>Bulk CSV Import</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <div class="form-grid2" style="margin-bottom:.65rem">
        <label>Data Type
          <select class="in" id="csvKindSel">
            <option value="customers"${kind === 'customers' ? ' selected' : ''}>Customers</option>
            <option value="suppliers"${kind === 'suppliers' ? ' selected' : ''}>Suppliers</option>
            <option value="items"${kind === 'items' ? ' selected' : ''}>Inventory Items</option>
          </select>
        </label>
        <div style="display:flex;align-items:flex-end;gap:.45rem;flex-wrap:wrap">
          <button type="button" class="lp-pill-lite" id="csvTplBtn">Download Template</button>
          <label class="pill pill-sm cta file-pill"><span>Upload .csv</span><input type="file" id="csvFileInput" accept=".csv,text/csv" hidden></label>
        </div>
      </div>
      <label class="check-inline" style="margin-bottom:.5rem"><input type="checkbox" id="csvSkipDup" checked><span>Skip duplicate names</span></label>
      <div id="csvPreviewBox" class="mut" style="font-size:.82rem">Upload a CSV file or download a sample template first.</div>
      <div class="modal-actions">
        <button type="button" class="pill pill-sm cta" id="csvCommitBtn" disabled>Import Rows</button>
        <button type="button" class="pill pill-sm pill-soft" data-close>Close</button>
      </div>
    `);
    sheet.classList.add('sheet-wide');
    const previewBox = $('#csvPreviewBox', sheet), commitBtn = $('#csvCommitBtn', sheet);
    $('#csvKindSel', sheet).onchange = e => { kind = e.target.value; parsed = null; commitBtn.disabled = true; previewBox.textContent = 'Ready — upload a matching .csv file.'; };
    $('#csvTplBtn', sheet).onclick = () => {
      const tpl = (window.Reports?.buildCsvTemplate && Reports.buildCsvTemplate(kind)) || (window.BolKhataDemo?.CSV_TEMPLATES?.[kind]) || '';
      if (!tpl) return;
      const b = new Blob([tpl], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = `bolkhata-template-${kind}.csv`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    };
    $('#csvFileInput', sheet).onchange = async e => {
      const f = e.target.files?.[0]; if (!f || !window.BolKhataDemo?.parseCsvImport) return;
      parsed = BolKhataDemo.parseCsvImport(await f.text(), kind);
      const errHtml = parsed.errors?.length ? `<div class="honest-alert" style="margin-bottom:.5rem">${esc(parsed.errors.slice(0, 3).join(' · '))}</div>` : '';
      const tblRows = (parsed.rows || []).slice(0, 8).map(r => `<tr><td><strong>${esc(r.name || '')}</strong></td><td class="mono">${esc(r.phone || r.unit || '')}</td><td class="mono">${esc(kind === 'items' ? (r.stock ?? 0) : fmtInr(r.bal || 0))}</td></tr>`).join('');
      previewBox.innerHTML = `${errHtml}<p class="mono" style="margin:0 0 .35rem">${parsed.rows.length} valid row(s) ready${parsed.rows.length > 8 ? ' (showing first 8)' : ''}.</p>${tblRows ? `<div class="log-scroll"><table class="log-table"><thead><tr><th>Name</th><th>${kind === 'items' ? 'Unit' : 'Phone'}</th><th>${kind === 'items' ? 'Stock' : 'Balance'}</th></tr></thead><tbody>${tblRows}</tbody></table></div>` : ''}`;
      commitBtn.disabled = !parsed.rows.length;
      e.target.value = '';
    };
    commitBtn.onclick = () => {
      if (!parsed?.rows?.length) return;
      const skipDup = $('#csvSkipDup', sheet).checked;
      let added = 0;
      const target = kind === 'customers' ? state.c : (kind === 'suppliers' ? state.suppliers : state.i);
      const existing = new Set(target.map(x => String(x.name || '').trim().toLowerCase()));
      parsed.rows.forEach(r => {
        const key = String(r.name || '').trim().toLowerCase();
        if (!key || (skipDup && existing.has(key))) return;
        existing.add(key); target.push(r); added++;
      });
      saveState(); renderCounter(); if (ui.route === 'reports') renderReports();
      closeModal(); showToast(`Imported ${added} ${kind}.`);
    };
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); };
  }
  function openVoiceLogModal() {
    const draw = (sheet, q = '') => {
      const ql = q.trim().toLowerCase();
      const rows = (state.voiceLog || []).filter(v => !ql || `${v.transcript} ${v.parsedSummary} ${v.status} ${v.source}`.toLowerCase().includes(ql));
      const body = $('#vLogBody', sheet); if (!body) return;
      body.innerHTML = rows.length ? rows.map(v => `<tr><td class="mono">${esc(fmtTime(v.t))}</td><td>${esc(v.transcript || '—')}</td><td>${esc(v.parsedSummary || '—')}</td><td class="mono">${v.confidence != null ? `${esc(v.confidence)}%` : '—'}</td><td><span class="st-pill st-${esc(String(v.status || 'saved').toLowerCase())}">${esc(v.status)}</span></td></tr>`).join('') : `<tr><td colspan="5" style="text-align:center" class="mut">No voice events logged yet.</td></tr>`;
    };
    const sheet = openModal(`
      <div class="modal-head"><h3>Voice Audit Log (${state.voiceLog.length})</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap">
        <input class="in in-compact" id="vLogSearch" type="search" placeholder="Search log…" style="flex:1">
        <button type="button" class="pill pill-sm danger" id="vLogClearBtn">Clear Log</button>
      </div>
      <div class="log-scroll"><table class="log-table"><thead><tr><th>Time</th><th>Heard</th><th>Action</th><th>Conf.</th><th>Status</th></tr></thead><tbody id="vLogBody"></tbody></table></div>
    `);
    sheet.classList.add('sheet-wide');
    draw(sheet);
    $('#vLogSearch', sheet).oninput = e => draw(sheet, e.target.value);
    $('#vLogClearBtn', sheet).onclick = () => {
      const doClear = () => { state.voiceLog = []; saveState(); draw(sheet); showToast('Voice log cleared.'); };
      if (!isOwnerRole()) openOwnerAuthModal('Owner role required to clear the voice log.', doClear);
      else doClear();
    };
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); };
  }
  function openTrashBinModal() {
    state.trash = purgeOldTrash(state.trash); saveState();
    const renderList = sheet => {
      const box = $('#trashListBox', sheet); if (!box) return;
      const items = state.trash || [];
      if ($('#trashTitle', sheet)) $('#trashTitle', sheet).textContent = `Trash Bin (${items.length})`;
      if (!items.length) { box.innerHTML = `<p class="mut" style="text-align:center;padding:1rem">Trash is empty. Deleted items stay here for 30 days.</p>`; return; }
      box.innerHTML = items.map(tr => {
        const label = tr.data?.name || tr.data?.note || tr.data?.itemName || tr.kind;
        const daysLeft = Math.max(0, 30 - Math.floor((Date.now() - tr.deletedAt) / 86400000));
        return `<div class="trash-row"><div><span class="src-pill">${esc(tr.kind)}</span> <strong>${esc(label)}</strong><small class="mono"> · ${daysLeft}d left</small></div><div class="qty-btns"><button type="button" class="pill pill-sm cta" data-trestore="${esc(tr.id)}">Restore</button><button type="button" class="pill pill-sm danger" data-tpurge="${esc(tr.id)}">Delete Forever</button></div></div>`;
      }).join('');
    };
    const sheet = openModal(`
      <div class="modal-head"><h3 id="trashTitle">Trash Bin (${state.trash.length})</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <div class="trash-list" id="trashListBox"></div>
      <div class="modal-actions"><button type="button" class="pill pill-sm danger" id="emptyTrashBtn">Empty Trash</button><button type="button" class="pill pill-sm pill-soft" data-close>Close</button></div>
    `);
    sheet.classList.add('sheet-wide');
    renderList(sheet);
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { closeModal(); return; }
      const rs = e.target.closest('[data-trestore]');
      if (rs) {
        const tr = state.trash.find(x => x.id === rs.dataset.trestore); if (!tr) return;
        if (tr.kind === 'customer') state.c.unshift(tr.data);
        else if (tr.kind === 'supplier') state.suppliers.unshift(tr.data);
        else if (tr.kind === 'item') state.i.push(tr.data);
        else if (tr.kind === 'entry') state.l.unshift(tr.data);
        state.trash = state.trash.filter(x => x.id !== tr.id);
        saveState(); renderCounter(); if (ui.route === 'reports') renderReports(); if (ui.route === 'settings') renderSettings();
        renderList(sheet); showToast(`Restored ${tr.kind}.`);
        return;
      }
      const pg = e.target.closest('[data-tpurge]');
      if (pg) {
        const doPurge = () => {
          state.trash = state.trash.filter(x => x.id !== pg.dataset.tpurge);
          saveState(); renderList(sheet); if (ui.route === 'settings') renderSettings();
        };
        if (!canPermanentDelete()) openOwnerAuthModal('Owner unlock required to permanently delete.', doPurge);
        else doPurge();
        return;
      }
      if (e.target.closest('#emptyTrashBtn') && state.trash.length) {
        const doEmpty = () => { state.trash = []; saveState(); renderList(sheet); if (ui.route === 'settings') renderSettings(); showToast('Trash emptied.'); };
        if (!canPermanentDelete()) openOwnerAuthModal('Owner unlock required to empty Trash.', doEmpty);
        else doEmpty();
      }
    };
  }
  async function tryBiometricUnlock() {
    if (!state.meta.biometricEnabled || !state.meta.biometricCredId || !window.PublicKeyCredential || !navigator.credentials?.get) return false;
    try {
      const challenge = new Uint8Array(32); crypto.getRandomValues(challenge);
      const rawId = Uint8Array.from(atob(state.meta.biometricCredId), c => c.charCodeAt(0));
      const cred = await navigator.credentials.get({ publicKey: { challenge, allowCredentials: [{ type: 'public-key', id: rawId }], userVerification: 'preferred', timeout: 30000 } });
      return Boolean(cred);
    } catch { return false; }
  }
  function openOwnerAuthModal(reason, onSuccess) {
    if (!hasAnyOwnerAuth()) { onSuccess(); return; }
    const hasBio = Boolean(state.meta.biometricEnabled && state.meta.biometricCredId && window.PublicKeyCredential);
    const sheet = openModal(`
      <div class="modal-head"><h3>Owner Unlock Required</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <p class="mut" style="font-size:.86rem">${esc(reason)}</p>
      ${hasBio ? `<button type="button" class="pill cta" style="width:100%;margin-bottom:.65rem" id="oaBioBtn">Unlock with Fingerprint / Face</button>` : ''}
      <form id="oaPinForm">
        <input class="in mono" id="oaPinIn" type="password" inputmode="numeric" maxlength="6" placeholder="Owner 4–6 digit PIN">
        <small id="oaErr" style="color:#b91c1c"></small>
        <div class="modal-actions"><button type="submit" class="pill cta">Unlock with PIN</button><button type="button" class="pill pill-soft" data-close>Cancel</button></div>
      </form>
    `);
    $('#oaBioBtn', sheet)?.addEventListener('click', async () => {
      const ok = await tryBiometricUnlock();
      if (ok) { closeModal(); onSuccess(); }
      else $('#oaErr', sheet).textContent = 'Biometric unlock canceled or unavailable — enter PIN instead.';
    });
    $('#oaPinForm', sheet).onsubmit = e => {
      e.preventDefault();
      if (verifyOwnerPinValue($('#oaPinIn', sheet).value)) { closeModal(); onSuccess(); }
      else $('#oaErr', sheet).textContent = 'Incorrect Owner PIN.';
    };
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); };
  }
  function openStaffSwitchModal() {
    const cur = getActiveStaff();
    const sheet = openModal(`
      <div class="modal-head"><h3>Switch Active Staff</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <div class="staff-list">${state.staff.map(s => `<button type="button" class="staff-row" data-pick-staff="${esc(s.id)}" style="cursor:pointer;width:100%;text-align:left"><div><strong>${esc(s.name)}</strong> ${s.id === cur.id ? '<span class="mono mut">(active)</span>' : ''}<div class="cust-sub">${s.role === 'helper' && s.maxCreditLimit ? `Credit limit ${esc(fmtInr(s.maxCreditLimit))}` : (s.role === 'owner' ? 'Full access' : 'Bills, payments & stock')}</div></div><span class="role-badge role-${esc(s.role)}">${esc(s.role)}</span></button>`).join('')}</div>
      <div class="modal-actions"><a class="pill pill-sm pill-soft" href="#settings" data-route="settings" data-close>Manage Staff in Settings</a></div>
    `);
    sheet.onclick = e => {
      if (e.target.closest('[data-close]')) { closeModal(); return; }
      const b = e.target.closest('[data-pick-staff]'); if (!b) return;
      const target = state.staff.find(s => s.id === b.dataset.pickStaff); if (!target) return;
      closeModal();
      const apply = () => { state.activeStaffId = target.id; saveState(); renderCounter(); if (ui.route === 'settings') renderSettings(); showToast(`Switched to ${target.name} (${target.role})`); };
      if (target.id === cur.id) return;
      if (target.role === 'owner' && hasAnyOwnerAuth()) openOwnerAuthModal('Confirm Owner identity to switch to Owner mode.', apply);
      else if (target.pinHash) {
        const ps = openModal(`<div class="modal-head"><h3>Enter PIN for ${esc(target.name)}</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div><form id="stPinForm"><input class="in mono" id="stPinIn" type="password" inputmode="numeric" maxlength="6" placeholder="4–6 digit PIN"><small id="stPinErr" style="color:#b91c1c"></small><div class="modal-actions"><button type="submit" class="pill cta">Switch</button></div></form>`);
        ps.onclick = ev => { if (ev.target.closest('[data-close]')) closeModal(); };
        $('#stPinForm', ps).onsubmit = ev => { ev.preventDefault(); if (verifyStaffPin(target, $('#stPinIn', ps).value)) { closeModal(); apply(); } else $('#stPinErr', ps).textContent = 'Incorrect PIN.'; };
      } else apply();
    };
  }
  function openAddStaffModal() {
    const sheet = openModal(`
      <div class="modal-head"><h3>Add Staff Member</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <form id="addStaffForm">
        <label>Name *<input class="in" name="name" required placeholder="Counter Helper"></label>
        <label>Role
          <select class="in" name="role" id="newStaffRole">
            <option value="cashier">Cashier (bills, payments &amp; stock)</option>
            <option value="helper">Helper (credit limit enforced)</option>
          </select>
        </label>
        <label id="helperLimWrap" hidden>Helper Credit Limit (₹)<input class="in mono" name="limit" type="number" min="0" value="1000"></label>
        <label>Optional 4–6 Digit PIN (stored salted SHA-256)<input class="in mono" name="pin" type="password" inputmode="numeric" maxlength="6" placeholder="Leave blank for no PIN"></label>
        <div class="modal-actions"><button type="submit" class="pill cta">Add Staff</button><button type="button" class="pill pill-soft" data-close>Cancel</button></div>
      </form>
    `);
    $('#newStaffRole', sheet).onchange = e => { $('#helperLimWrap', sheet).hidden = e.target.value !== 'helper'; };
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); };
    $('#addStaffForm', sheet).onsubmit = e => {
      e.preventDefault(); const fd = new FormData(e.target); const name = String(fd.get('name') || '').trim(); if (!name) return;
      const role = fd.get('role') === 'helper' ? 'helper' : 'cashier';
      const pin = String(fd.get('pin') || '').trim();
      let pinSalt = '', pinHash = '';
      if (pin) {
        if (!/^\d{4,6}$/.test(pin)) { showToast('PIN must be 4–6 digits.'); return; }
        pinSalt = makeSalt(); pinHash = hashStaffPin(pin, pinSalt);
      }
      state.staff.push({ id: uid('st'), name, role, pinSalt, pinHash, maxCreditLimit: role === 'helper' ? Math.max(0, Number(fd.get('limit')) || 1000) : 0 });
      saveState(); renderStaffList(); closeModal(); showToast(`Added ${name} (${role})`);
    };
  }
  function renderStaffList() {
    const box = $('#staffList'); if (!box) return;
    box.innerHTML = state.staff.map(s => `
      <div class="staff-row">
        <div>
          <strong>${esc(s.name)}</strong> ${s.id === state.activeStaffId ? '<span class="mono mut">(active)</span>' : ''}
          <div class="cust-sub">${s.role === 'owner' ? 'Full access' : (s.role === 'helper' ? `Credit limit ${esc(fmtInr(s.maxCreditLimit || 0))}` : 'Bills, payments & stock')}${s.pinHash ? ' · PIN set' : ''}</div>
        </div>
        <div class="qty-btns">
          <span class="role-badge role-${esc(s.role)}">${esc(s.role)}</span>
          ${s.role !== 'owner' ? `<button type="button" class="qbtn" data-rmstaff="${esc(s.id)}">Remove</button>` : ''}
        </div>
      </div>
    `).join('');
    box.onclick = e => {
      const b = e.target.closest('[data-rmstaff]'); if (!b) return;
      const doRm = () => {
        state.staff = state.staff.filter(s => s.id !== b.dataset.rmstaff);
        if (state.activeStaffId === b.dataset.rmstaff) state.activeStaffId = state.staff[0].id;
        saveState(); renderStaffList(); syncStaffUI();
      };
      if (!isOwnerRole()) openOwnerAuthModal('Owner role required to remove staff.', doRm);
      else doRm();
    };
  }
  function openLegalModal(kind) {
    if (kind === 'cookies') {
      const prefs = state.meta.cookiePrefs || { necessary: true, fonts: true, voice: true };
      const sheet = openModal(`
        <div class="modal-head"><h3>Cookie &amp; Browser Storage Settings</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
        <p class="mut" style="font-size:.84rem">BolKhata stores your ledger privately in browser <code>localStorage</code> with no tracking cookies.</p>
        <label class="sw" style="margin:.6rem 0"><span><strong>Essential Storage</strong><br><small>Ledger, inventory, suppliers &amp; settings on this device</small></span><input type="checkbox" checked disabled><i aria-hidden="true"></i></label>
        <label class="sw" style="margin:.6rem 0"><span><strong>Google Fonts Preference</strong><br><small>Display fonts (Plus Jakarta Sans, Caveat, Geist Mono)</small></span><input type="checkbox" id="ckFonts" ${prefs.fonts ? 'checked' : ''}><i aria-hidden="true"></i></label>
        <label class="sw" style="margin:.6rem 0"><span><strong>Voice Features Preference</strong><br><small>Web Speech API &amp; optional BYOK cloud speech</small></span><input type="checkbox" id="ckVoice" ${prefs.voice ? 'checked' : ''}><i aria-hidden="true"></i></label>
        <div class="modal-actions"><button type="button" class="pill pill-sm cta" id="ckSaveBtn">Save Preferences</button><button type="button" class="pill pill-sm pill-soft" data-close>Close</button></div>
      `);
      sheet.onclick = e => {
        if (e.target.closest('[data-close]')) closeModal();
        else if (e.target.closest('#ckSaveBtn')) {
          state.meta.cookiePrefs = { necessary: true, fonts: $('#ckFonts', sheet).checked, voice: $('#ckVoice', sheet).checked };
          saveState(); closeModal(); showToast('Storage preferences saved.');
        }
      };
      return;
    }
    const isPrivacy = kind === 'privacy';
    const sheet = openModal(`
      <div class="modal-head"><h3>${isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}</h3><button type="button" class="lp-icon-btn" data-close>✕</button></div>
      <div class="legal-slot">
        <strong>Draft slot — paste your final policy here.</strong><br>
        ${isPrivacy
          ? 'BolKhata currently runs 100% locally in your browser. Customer credit, suppliers, inventory, receipts, voice logs, and backups stay on this device inside <code>localStorage</code> unless you export a backup or opt into BYOK cloud speech (Sarvam / Gemini).'
          : 'This software runs client-side with zero backend server. Shopkeepers are responsible for exporting regular JSON backups, reviewing voice-captured amounts, and complying with applicable local tax/GST and billing rules.'}
      </div>
      <div class="modal-actions"><button type="button" class="pill pill-sm cta" data-close>Close</button></div>
    `);
    sheet.onclick = e => { if (e.target.closest('[data-close]')) closeModal(); };
  }

  /* ═══════════ MANUAL (BALANCED 4×2) ═══════════ */
  function renderManual() {
    const wrap = $('#manualSections'); if (!wrap || !window.BolKhataDemo) return;
    const lang = state.lang; let total = 0, checked = 0;
    wrap.innerHTML = BolKhataDemo.SOP_SECTIONS.map((sec, idx) => {
      const steps = (sec.steps[lang] || sec.steps.en).slice(0, 3);
      const tips = sec.tips[lang] || sec.tips.en || [], tip = Array.isArray(tips) ? tips[0] : tips;
      const stepsHtml = steps.map((txt, stIdx) => { const k = `${sec.id}:${stIdx}`, done = !!sopDone[k]; total++; if (done) checked++; return `<li class="sop-step${done ? ' done' : ''}" data-skey="${esc(k)}" role="checkbox" aria-checked="${done ? 'true' : 'false'}" tabindex="0">${statusMarkSvg(done ? 'ok' : 'idle')}<span class="sop-step-txt">${esc(txt)}</span></li>`; }).join('');
      return `<article class="card sop-card"><div class="sop-head"><span class="sop-num">${String(idx + 1).padStart(2, '0')}</span><div><h3>${esc(sec.icon || '')} ${esc(sec.title[lang] || sec.title.en)}</h3><p class="mut" style="margin:0;font-size:.84rem">${esc(sec.summary[lang] || sec.summary.en)}</p></div></div><ul class="sop-steps">${stepsHtml}</ul>${tip ? `<div class="sop-tip"><strong>${esc(t('tip_label'))}:</strong> ${esc(tip)}</div>` : ''}</article>`;
    }).join('') + `<article class="card sop-card sop-card--pdf"><div class="sop-head"><span class="sop-num">08</span><div><h3>📄 PDF Guide</h3><p class="mut" style="margin:0;font-size:.84rem">${esc(lang === 'hi' ? 'सभी 7 चरण और धन्यवाद पेज को 8-पेज A4 मैनुअल के रूप में प्रिंट या सेव करें।' : (lang === 'hinglish' ? 'Saare 7 steps aur Thank You page ko 8-page A4 manual mein print/save karein.' : 'Print or save all 7 steps plus the Thank You page as a neat 8-page A4 manual.'))}</p></div></div><div class="sop-pdf-cta"><button type="button" class="pill cta" id="manualCardPdfBtn">${esc(t('man_print'))}</button></div></article>`;
    const pct = total ? Math.round((checked / total) * 100) : 0;
    $('#manualProgressTxt').textContent = `${checked} / ${total} (${pct}%)`; $('#manualProgressBar').style.width = `${pct}%`;
    wrap.onclick = e => {
      if (e.target.closest('#manualCardPdfBtn')) { if (window.Reports?.openPrintableManual) Reports.openPrintableManual(state, BolKhataDemo.SOP_SECTIONS, state.lang); else window.print(); return; }
      const li = e.target.closest('.sop-step'); if (!li) return; sopDone[li.dataset.skey] = !sopDone[li.dataset.skey]; saveSop(); renderManual();
    };
  }

  /* ═══════════ SETTINGS & ONBOARDING ═══════════ */
  function setFieldValueSafe(el, val) {
    if (!el || val === undefined) return;
    el.value = val;
    if (el.tagName === 'SELECT' && !Array.from(el.options).some(o => o.value === val)) {
      el.selectedIndex = 0;
    }
  }
  function renderSettings() {
    $$('[data-set]').forEach(el => setFieldValueSafe(el, state.set[el.dataset.set]));
    $('#settingsSummary').textContent = `${state.c.length} ${t('customers_unit')} · ${state.i.length} ${t('items_unit')} · ${(state.suppliers || []).length} ${t('suppliers_unit')} · ${state.l.length} entries`;
    $('#tgVoiceFb').checked = !!state.set.voice; $('#tgTheme').checked = state.set.theme === 'dark';
    if ($('#tgHighContrast')) $('#tgHighContrast').checked = Boolean(state.meta?.highContrast);
    if ($('#trashBinBtn')) $('#trashBinBtn').textContent = `Trash Bin (${(state.trash || []).length})`;
    if ($('#lastBackupTxt')) $('#lastBackupTxt').textContent = state.meta?.lastBackupAt ? `Last backup: ${fmtDate(state.meta.lastBackupAt)} · ${fmtTime(state.meta.lastBackupAt)}` : 'No JSON backup saved yet.';
    const bioOn = Boolean(state.meta?.biometricEnabled && state.meta?.biometricCredId);
    if ($('#bioStatusTxt')) $('#bioStatusTxt').textContent = bioOn ? 'Enabled on this device ✓' : (window.PublicKeyCredential ? 'Available on this device' : 'Not supported here (PIN fallback ready)');
    if ($('#bioDisableBtn')) $('#bioDisableBtn').hidden = !bioOn;
    renderStaffList();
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
      setSegmentActive('strictSeg', 'data-strict', cfg.threshold <= 0.74 ? 'low' : (cfg.threshold >= 0.85 ? 'strict' : 'medium'));
      renderVoiceprintUI();
      $('#pinStatusTxt').textContent = VoiceEngine.hasPin() ? 'Confirmation PIN is set ✓' : 'No PIN set';
    }
    const cm = $('#clearVpFuseMount');
    if (cm && !cm.hasChildNodes() && window.VoiceEngine) cm.appendChild(createFuseButton({ label: t('clear_vp'), armLabel: 'Cancel', doneLabel: 'Cleared', duration: 3200, onCommit: () => { VoiceEngine.clearVoiceprint(); ui.enrollSamples = []; updateLockPill(); renderVoiceprintUI(); } }));
    const rm = $('#resetDemoFuseMount');
    if (rm && !rm.hasChildNodes()) rm.appendChild(createFuseButton({ label: t('reset_demo'), armLabel: 'Cancel', doneLabel: 'Cleared ✓', duration: 3500, onCommit: () => { if (!isOwnerRole()) { openOwnerAuthModal('Owner role required to reset all data.', () => { state = getEmptySeed(); saveState(); applyTheme(); applyLang(); }); return; } state = getEmptySeed(); saveState(); applyTheme(); applyLang(); $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Ledger reset.`; } }));
  }
  function updateProviderFields(mode, cfg) {
    $('#sarvamFields').hidden = mode !== 'sarvam'; $('#geminiFields').hidden = mode !== 'gemini'; $('#providerSaveRow').hidden = mode === 'local';
    if (cfg) { if (cfg.sarvamKey) $('#sarvamKeyInput').value = cfg.sarvamKey; if (cfg.sarvamModel) $('#sarvamModelInput').value = cfg.sarvamModel; if (cfg.geminiKey) $('#geminiKeyInput').value = cfg.geminiKey; if (cfg.geminiModel) $('#geminiModelInput').value = cfg.geminiModel; $('#persistKeysChk').checked = !!cfg.persistKeys; }
    const st = $('#providerStatus');
    st.textContent = mode === 'local' ? 'Active: Local browser Web Speech API + deterministic parser (no keys needed).' : (mode === 'sarvam' ? 'Sarvam Saaras v4 configured (falls back locally if unreachable).' : 'Gemini AI configured (falls back locally if unreachable).');
  }
  function renderVoiceprintUI() {
    const meta = window.VoiceEngine ? VoiceEngine.getVoiceprintMeta() : null, count = meta ? meta.sampleCount : ui.enrollSamples.length;
    $('#vpMetaTxt').textContent = meta ? `Enrolled (${meta.sampleCount} samples · quality ${meta.quality || 0}%)` : (ui.enrollSamples.length ? `${ui.enrollSamples.length} / 3 samples recorded` : 'Not enrolled yet');
    $('#enrollSamples').innerHTML = [1, 2, 3].map(n => `<span class="sample-badge${count >= n ? ' done' : ''}">${statusMarkSvg(count >= n ? 'ok' : 'idle')} Sample ${n}/3</span>`).join('');
  }
  function renderOnboarding() {
    const f = $('#onboardForm'); if (!f) return;
    ['shop', 'owner', 'phone', 'businessType', 'loc', 'upi', 'gst'].forEach(k => setFieldValueSafe(f.elements[k], state.set[k]));
  }
  function loadSampleShop() {
    if (!window.BolKhataDemo) return;
    const demo = migrateState(BolKhataDemo.seed());
    state = Object.assign({}, demo, {
      lang: state.lang,
      meta: Object.assign({}, demo.meta, { highContrast: state.meta.highContrast, cookiePrefs: state.meta.cookiePrefs }),
      set: Object.assign({}, demo.set, { theme: state.set.theme })
    });
    ui.openPanel = 'credit'; saveState(); renderCounter();
    if (ui.route === 'reports') renderReports(); if (ui.route === 'settings') renderSettings();
    if ($('#dataStatus')) $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Sample shop loaded.`;
    showToast('Sample shop loaded!');
  }

  /* ═══════════ EVENTS ═══════════ */
  function bindEvents() {
    document.addEventListener('click', e => {
      const s = e.target.closest('[data-load-sample]'); if (s) { e.preventDefault(); loadSampleShop(); return; }
      const l = e.target.closest('[data-route]'); if (l && VALID_ROUTES.includes(l.getAttribute('data-route'))) { e.preventDefault(); navigate(l.getAttribute('data-route')); }
    });
    window.addEventListener('hashchange', () => navigate(parseHashRoute(), false));
    window.addEventListener('scroll', syncNavInverse, { passive: true });
    $('#burger').addEventListener('click', openDrawer); $('#sclose').addEventListener('click', closeDrawer); $('#scrim').addEventListener('click', closeDrawer);
    $('#langBtn').addEventListener('click', cycleLang); $('#sideLangBtn').addEventListener('click', cycleLang);
    $('#themeBtn').addEventListener('click', toggleTheme); $('#sideThemeBtn').addEventListener('click', toggleTheme);

    // Home interactive widgets
    $('#demoAppTabs')?.addEventListener('click', e => { const b = e.target.closest('[data-dtab]'); if (b) renderDemoAppTab(b.dataset.dtab); });
    $('#wfPrev')?.addEventListener('click', () => { ui.wfIdx--; renderWorkflowCarousel(); });
    $('#wfNext')?.addEventListener('click', () => { ui.wfIdx++; renderWorkflowCarousel(); });
    $('#planSwitch')?.addEventListener('click', () => { ui.cloudPlan = !ui.cloudPlan; renderPlanCard(); });
    $('#rmPills')?.addEventListener('click', e => {
      const b = e.target.closest('[data-rm]'); if (!b) return;
      const idx = Number(b.dataset.rm), tr = $('#lpRoadmapTrack');
      if (tr) { const top = tr.offsetTop + (tr.offsetHeight - window.innerHeight) * (idx / 3); window.scrollTo({ top, behavior: 'smooth' }); }
    });

    // Inline store rename
    const nb = $('#storeNameBtn'), ni = $('#storeNameInput');
    nb.addEventListener('click', () => { ni.value = state.set.shop || 'My Store'; nb.hidden = true; ni.hidden = false; ni.focus(); ni.select(); });
    ni.addEventListener('blur', () => { const v = ni.value.trim(); if (v) { state.set.shop = v; saveState(); $('#counterShopName').textContent = v; } ni.hidden = true; nb.hidden = false; });
    ni.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ni.blur(); } if (e.key === 'Escape') { ni.hidden = true; nb.hidden = false; } });

    // Counter V5 top strip, goal welcome, backup nudge, tip strip
    $('#staffSwitchBtn')?.addEventListener('click', openStaffSwitchModal);
    $('#remindersDueBtn')?.addEventListener('click', openRemindersQueueModal);
    $('#closeDayBtn')?.addEventListener('click', openCloseDayModal);
    $('#nudgeExportBtn')?.addEventListener('click', exportJsonBackup);
    $('#nudgeDismissBtn')?.addEventListener('click', () => { ui.backupNudgeDismissed = true; syncBackupNudge(); });
    $('#tipTryBtn')?.addEventListener('click', () => {
      const avail = getAvailableTips();
      if (!avail.length) return;
      const tip = avail[ui.tipIdx % avail.length];
      if (tip?.run) tip.run();
    });
    $('#tipNextBtn')?.addEventListener('click', () => { ui.tipIdx++; syncTipStrip(); });
    $('#tipDismissBtn')?.addEventListener('click', () => {
      const id = $('#nextTipStrip')?.dataset.tipId;
      if (id && !state.meta.dismissedTips.includes(id)) {
        state.meta.dismissedTips.push(id);
        saveState();
      }
      syncTipStrip();
    });
    $('#goalGrid')?.addEventListener('click', e => {
      const b = e.target.closest('.goal-opt'); if (!b) return;
      const g = b.dataset.goal;
      if (ui.selectedGoals.has(g)) ui.selectedGoals.delete(g); else ui.selectedGoals.add(g);
      b.setAttribute('aria-pressed', ui.selectedGoals.has(g) ? 'true' : 'false');
    });
    const finishGoals = () => {
      state.meta.focusGoals = Array.from(ui.selectedGoals);
      if (!state.meta.focusGoals.length) state.meta.focusGoals = ['credit'];
      try { localStorage.setItem(GOALS_SEEN_KEY, '1'); } catch {}
      const first = state.meta.focusGoals[0];
      ui.openPanel = (first === 'stock' || first === 'suppliers') ? first : 'credit';
      saveState(); renderCounter();
      if (!localStorage.getItem(TOUR_SEEN_KEY)) setTimeout(() => startTour(), 240);
    };
    $('#goalContinueBtn')?.addEventListener('click', finishGoals);
    $('#goalSkipBtn')?.addEventListener('click', () => {
      try { localStorage.setItem(GOALS_SEEN_KEY, '1'); } catch {}
      syncGoalWelcomeCard(); syncTipStrip();
    });

    // Counter collapsible panels (Credit, Stock, Suppliers) + filter chips
    $('#tourPanels').addEventListener('click', e => {
      if (e.target.closest('#addCustBtn') || e.target.closest('#addItemBtn') || e.target.closest('#addSupBtn')) return;
      const h = e.target.closest('[data-cp]'); if (!h || ui.sideBySide) return;
      ui.openPanel = ui.openPanel === h.dataset.cp ? null : h.dataset.cp;
      syncCounterPanelsLayout();
    });
    $('#toggleBothPanelsBtn').addEventListener('click', () => { ui.sideBySide = !ui.sideBySide; syncCounterPanelsLayout(); });
    $('#custSearch').addEventListener('input', renderCustomerList);
    $('#custFilterChips')?.addEventListener('click', e => {
      const b = e.target.closest('[data-cfilter]'); if (!b) return;
      ui.custFilter = b.dataset.cfilter; renderCustomerList();
    });
    $('#addCustBtn').addEventListener('click', e => { e.stopPropagation(); openNewCustomerDrawer(); });
    $('#addItemBtn').addEventListener('click', e => { e.stopPropagation(); openNewItemDrawer(); });
    $('#addSupBtn')?.addEventListener('click', e => { e.stopPropagation(); openNewSupplierDrawer(); });

    // Spotlight tour
    $('#startTourBtn').addEventListener('click', startTour);
    $('#tourCloseBtn').addEventListener('click', () => endTour(true));
    $('#tourSkipBtn').addEventListener('click', () => endTour(true));
    $('#tourPrevBtn').addEventListener('click', () => { if (ui.tourIdx > 0) { ui.tourIdx--; positionTourStep(); } });
    $('#tourNextBtn').addEventListener('click', () => { if (ui.tourIdx >= TOUR_STEPS.length - 1) endTour(true); else { ui.tourIdx++; positionTourStep(); } });

    // Dock
    $('#typedForm').addEventListener('submit', e => { e.preventDefault(); const inp = $('#typedInput'), txt = inp.value.trim(); if (!txt) return; inp.value = ''; $('#transcriptLine').dataset.hasResult = '1'; $('#transcriptLine').textContent = `“${txt}”`; runCommand(txt, { source: 'manual' }); });
    $('#micLangSeg').addEventListener('click', e => { const b = e.target.closest('[data-mlang]'); if (!b || !window.VoiceEngine) return; VoiceEngine.setLang(b.dataset.mlang); setSegmentActive('micLangSeg', 'data-mlang', b.dataset.mlang); setSegmentActive('defaultLangSeg', 'data-slang', b.dataset.mlang); });
    $('#voiceLogDockBtn')?.addEventListener('click', openVoiceLogModal);

    // Reports
    $('#applyCustomDate').addEventListener('click', () => { const f = $('#dateFrom').value, to = $('#dateTo').value; if (f && to) { ui.customRange = { from: new Date(`${f}T00:00:00`).getTime(), to: new Date(`${to}T23:59:59`).getTime() }; renderReportsDataOnly(); } });
    $('#repTabSeg').addEventListener('click', e => { const b = e.target.closest('[data-rtab]'); if (b) { ui.reportTab = b.dataset.rtab; syncReportTabs(); } });
    $('#exportCsvBtn').addEventListener('click', () => { if (window.Reports) { const r = Reports.exportCsv(state.l, { period: ui.reportPeriod, customRange: ui.customRange, customerId: $('#stmtCustomerSel').value || undefined, customers: state.c }); $('#exportStatus').innerHTML = `${statusMarkSvg('ok')} ${r.rowCount} rows`; } });
    $('#exportPdfBtn').addEventListener('click', () => { if (window.Reports) { const r = Reports.openPrintableStatement(state, { period: ui.reportPeriod, customRange: ui.customRange, customerId: $('#stmtCustomerSel').value || undefined, lang: state.lang }); $('#exportStatus').innerHTML = `${statusMarkSvg('ok')} ${r.opened ? 'PDF ready' : esc(r.filename)}`; } });
    $('#previewReceiptBtn').addEventListener('click', () => { if (state.l.length) { ui.reportTab = 'receipt'; syncReportTabs(); $('#reportsTabsShell').scrollIntoView({ behavior: 'smooth' }); } });
    $('#voiceLogRepBtn')?.addEventListener('click', openVoiceLogModal);
    $('#closeDayRepBtn')?.addEventListener('click', openCloseDayModal);
    $('#ticketCustSel').addEventListener('change', e => { ui.ticketCustId = e.target.value; renderTearTicket(); });
    $('#ledgerSearch').addEventListener('input', renderLedgerTable); $('#ledgerTypeSel').addEventListener('change', renderLedgerTable); $('#ledgerCustSel').addEventListener('change', renderLedgerTable);

    // Chart tooltip
    const cc = $('#repChart'), tip = $('#chartTip');
    cc.addEventListener('pointermove', e => {
      if (!ui.chartPoints.length) return;
      const mx = e.clientX - cc.getBoundingClientRect().left; let hit = ui.chartPoints[0], best = Infinity;
      ui.chartPoints.forEach(p => { const d = Math.abs(p.x - mx); if (d < best) { best = d; hit = p; } });
      tip.innerHTML = `<strong>${esc(hit.label)}</strong><br>${esc(t('lg_credit'))}: ${esc(fmtInr(hit.udhaar))}<br>${esc(t('lg_collected'))}: ${esc(fmtInr(hit.jama))}`;
      tip.style.display = 'block'; tip.style.left = `${Math.min(window.innerWidth - 160, Math.max(12, e.clientX + 12))}px`; tip.style.top = `${Math.min(window.innerHeight - 80, Math.max(12, e.clientY - 72))}px`;
    });
    cc.addEventListener('pointerleave', () => { tip.style.display = 'none'; });

    // Manual 8-page PDF
    $('#printManualBtn').addEventListener('click', () => { if (window.Reports?.openPrintableManual && window.BolKhataDemo) Reports.openPrintableManual(state, BolKhataDemo.SOP_SECTIONS, state.lang); else window.print(); });

    // Settings
    $$('[data-set]').forEach(el => el.addEventListener('input', () => {
      if (!canEditSettings()) {
        setFieldValueSafe(el, state.set[el.dataset.set] ?? '');
        openOwnerAuthModal('Owner role required to edit shop profile settings.', () => {
          state.activeStaffId = getOwnerStaff().id; saveState(); renderCounter(); renderSettings();
        });
        return;
      }
      state.set[el.dataset.set] = el.value; saveState();
      if (el.dataset.set === 'shop' && $('#counterShopName')) $('#counterShopName').textContent = el.value;
    }));
    $('#tgTheme').addEventListener('change', e => { state.set.theme = e.target.checked ? 'dark' : 'light'; saveState(); applyTheme(); });
    $('#tgHighContrast')?.addEventListener('change', e => { state.meta.highContrast = e.target.checked; saveState(); applyTheme(); });
    $('#tgVoiceFb').addEventListener('change', e => { state.set.voice = e.target.checked; saveState(); });
    $('#langSeg').addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
    $('#triggerSeg').addEventListener('click', e => { const b = e.target.closest('[data-trigger]'); if (!b || !window.VoiceEngine) return; VoiceEngine.setTriggerMode(b.dataset.trigger); setSegmentActive('triggerSeg', 'data-trigger', b.dataset.trigger); if ($('#triggerBadge')) $('#triggerBadge').textContent = b.dataset.trigger === 'ptt' ? 'Hold' : 'Tap'; });
    $('#defaultLangSeg').addEventListener('click', e => { const b = e.target.closest('[data-slang]'); if (!b || !window.VoiceEngine) return; VoiceEngine.setLang(b.dataset.slang); setSegmentActive('defaultLangSeg', 'data-slang', b.dataset.slang); setSegmentActive('micLangSeg', 'data-mlang', b.dataset.slang); });
    $('#sttModeSeg').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (!b || !window.VoiceEngine) return; VoiceEngine.setMode(b.dataset.mode); setSegmentActive('sttModeSeg', 'data-mode', b.dataset.mode); updateProviderFields(b.dataset.mode, VoiceEngine.getConfig()); });
    $('#saveProviderBtn').addEventListener('click', () => {
      if (!window.VoiceEngine) return;
      const doSave = () => {
        VoiceEngine.setProviderConfig({ sarvamKey: $('#sarvamKeyInput').value.trim(), sarvamModel: $('#sarvamModelInput').value.trim() || 'saaras:v4', geminiKey: $('#geminiKeyInput').value.trim(), geminiModel: $('#geminiModelInput').value.trim() || 'gemini-2.0-flash', persistKeys: $('#persistKeysChk').checked });
        updateProviderFields(VoiceEngine.getConfig().mode, VoiceEngine.getConfig());
        showToast('Provider settings saved.');
      };
      if (!canEditSettings()) openOwnerAuthModal('Owner role required to update speech provider keys.', doSave);
      else doSave();
    });
    $('#tgVoiceLock').addEventListener('change', e => { if (!window.VoiceEngine) return; VoiceEngine.setLockEnabled(e.target.checked); state.set.voiceLock = e.target.checked; saveState(); updateLockPill(); });
    $('#strictSeg').addEventListener('click', e => { const b = e.target.closest('[data-strict]'); if (b && window.VoiceEngine) { VoiceEngine.setThreshold(b.dataset.strict); setSegmentActive('strictSeg', 'data-strict', b.dataset.strict); } });
    $('#recordSampleBtn').addEventListener('click', async () => {
      if (!window.VoiceEngine) return; const btn = $('#recordSampleBtn'), box = $('#verifyResult'); btn.disabled = true; btn.textContent = 'Recording (~2.6s)…';
      try {
        const res = await VoiceEngine.recordEnrollmentSample(2600);
        if (res?.ok) {
          ui.enrollSamples.push(res);
          if (ui.enrollSamples.length >= 3) {
            const enrollRes = await VoiceEngine.enroll(ui.enrollSamples.slice(0, 3), { label: state.set.owner || 'Shop Owner' });
            ui.enrollSamples = []; box.hidden = false;
            if (!enrollRes?.ok) { box.className = 'verify-result fail'; box.textContent = `Enrollment failed (${enrollRes?.reason || 'unknown'}).`; }
            else { box.className = 'verify-result ok'; box.textContent = 'Owner voiceprint enrolled with 3 samples ✓'; }
          } else { box.hidden = false; box.className = 'verify-result ok'; box.textContent = `Sample ${ui.enrollSamples.length}/3 saved.`; }
          renderVoiceprintUI(); updateLockPill();
        } else { box.hidden = false; box.className = 'verify-result fail'; box.textContent = `Could not capture clear speech (${res?.reason || 'quiet'}).`; }
      } catch (err) { box.hidden = false; box.className = 'verify-result fail'; box.textContent = err?.message || 'Mic denied.'; }
      finally { btn.disabled = false; btn.textContent = t('btn_record_sample'); }
    });
    $('#testVerifyBtn').addEventListener('click', async () => {
      if (!window.VoiceEngine) return; const box = $('#verifyResult');
      if (!VoiceEngine.hasVoiceprint()) { box.hidden = false; box.className = 'verify-result fail'; box.textContent = 'Enroll 3 samples first.'; return; }
      const btn = $('#testVerifyBtn'); btn.disabled = true; btn.textContent = 'Listening…';
      try {
        const sp = await VoiceEngine.recordEnrollmentSample(2200);
        if (!sp?.ok) { box.hidden = false; box.className = 'verify-result fail'; box.textContent = 'Not enough speech.'; }
        else { const ck = await VoiceEngine.verifySpeaker(sp); box.hidden = false; box.className = `verify-result ${ck.verified ? 'ok' : 'fail'}`; box.textContent = `${ck.verified ? 'MATCHED ✓' : 'REJECTED ✕'} · ${ck.pct}% (threshold ${ck.thresholdPct}%)`; }
      } catch (err) { box.hidden = false; box.className = 'verify-result fail'; box.textContent = err?.message || 'Mic error.'; }
      finally { btn.disabled = false; btn.textContent = t('btn_test_verify'); }
    });
    $('#savePinBtn').addEventListener('click', () => {
      if (!window.VoiceEngine) return;
      const pinVal = $('#pinInput').value.trim();
      const r = VoiceEngine.setPin(pinVal);
      if (r?.ok) {
        const owner = getOwnerStaff();
        if (owner) { owner.pinSalt = makeSalt(); owner.pinHash = hashStaffPin(pinVal, owner.pinSalt); saveState(); }
        $('#pinInput').value = '';
      }
      $('#pinStatusTxt').textContent = r?.ok ? 'Confirmation PIN saved ✓' : (r?.reason || 'Enter 4–6 digits');
    });
    $('#clearPinBtn').addEventListener('click', () => {
      if (window.VoiceEngine) VoiceEngine.clearPin();
      const owner = getOwnerStaff(); if (owner) { owner.pinSalt = ''; owner.pinHash = ''; saveState(); }
      $('#pinStatusTxt').textContent = 'No PIN set';
    });
    $('#bioUnlockBtn')?.addEventListener('click', () => {
      const doEnable = async () => {
        const st = $('#bioStatusTxt');
        if (!window.PublicKeyCredential || !navigator.credentials?.create) {
          if (st) st.textContent = 'Not supported on this browser — use your Owner PIN.';
          return;
        }
        try {
          const challenge = new Uint8Array(32), userId = new Uint8Array(16);
          crypto.getRandomValues(challenge); crypto.getRandomValues(userId);
          const cred = await navigator.credentials.create({
            publicKey: {
              challenge,
              rp: { name: state.set.shop || 'BolKhata' },
              user: { id: userId, name: state.set.owner || 'Owner', displayName: state.set.owner || 'Shop Owner' },
              pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
              authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'preferred' },
              timeout: 30000
            }
          });
          if (cred?.rawId) {
            const b64 = btoa(String.fromCharCode(...new Uint8Array(cred.rawId)));
            state.meta.biometricEnabled = true; state.meta.biometricCredId = b64;
            saveState(); renderSettings(); showToast('Biometric unlock enabled locally ✓');
          }
        } catch {
          if (st) st.textContent = 'Setup canceled or unavailable — Owner PIN remains active.';
        }
      };
      if (!canEditSettings()) openOwnerAuthModal('Owner role required to enable device biometric unlock.', doEnable);
      else doEnable();
    });
    $('#bioDisableBtn')?.addEventListener('click', () => {
      const doDisable = () => {
        state.meta.biometricEnabled = false; state.meta.biometricCredId = '';
        saveState(); renderSettings(); showToast('Biometric unlock disabled.');
      };
      if (!canEditSettings()) openOwnerAuthModal('Owner role required to disable device biometric unlock.', doDisable);
      else doDisable();
    });
    $('#addStaffBtn')?.addEventListener('click', () => {
      if (!isOwnerRole()) openOwnerAuthModal('Owner role required to add staff members.', openAddStaffModal);
      else openAddStaffModal();
    });
    $('#exportJsonBtn').addEventListener('click', exportJsonBackup);
    $('#importJsonInput').addEventListener('change', async e => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (!Array.isArray(d.c) || !Array.isArray(d.i) || !Array.isArray(d.l)) throw new Error('Invalid backup');
        state = migrateState(d); saveState(); applyTheme(); applyLang();
        $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Imported &amp; migrated.`;
      } catch (err) { $('#dataStatus').innerHTML = `${statusMarkSvg('err')} ${esc(err.message)}`; }
      finally { e.target.value = ''; }
    });
    $('#exportAllCsvBtn').addEventListener('click', () => { if (window.Reports) { const r = Reports.exportCsv(state.l, { period: 'all', customers: state.c }); $('#dataStatus').innerHTML = `${statusMarkSvg('ok')} Exported ${r.rowCount} rows`; } });
    $('#csvImportBtn')?.addEventListener('click', () => openCsvImportModal('customers'));
    $('#trashBinBtn')?.addEventListener('click', openTrashBinModal);
    $('#voiceLogSetBtn')?.addEventListener('click', openVoiceLogModal);
    $('#saveHomeBtn')?.addEventListener('click', openSaveHomeModal);

    // Footer links (Bookmark + Legal + Cookie Settings)
    $('#ftSaveHomeBtn')?.addEventListener('click', openSaveHomeModal);
    $('#ftPrivacyBtn')?.addEventListener('click', () => openLegalModal('privacy'));
    $('#ftTermsBtn')?.addEventListener('click', () => openLegalModal('terms'));
    $('#ftCookieBtn')?.addEventListener('click', () => openLegalModal('cookies'));

    $('#onboardForm').addEventListener('submit', e => {
      e.preventDefault(); const fd = new FormData(e.target), shop = String(fd.get('shop') || '').trim(), owner = String(fd.get('owner') || '').trim(); if (!shop || !owner) return;
      state.set.shop = shop; state.set.owner = owner; state.set.phone = String(fd.get('phone') || '').replace(/\D/g, '').slice(-10);
      state.set.businessType = String(fd.get('businessType') || 'General Store'); state.set.loc = state.set.address = String(fd.get('loc') || '').trim();
      state.set.upi = String(fd.get('upi') || '').trim(); state.set.gst = String(fd.get('gst') || '').trim(); state.set.onboardingDone = true;
      const pin = String(fd.get('pin') || '').trim();
      if (pin && /^\d{4,6}$/.test(pin)) {
        if (window.VoiceEngine) VoiceEngine.setPin(pin);
        const ownerRec = getOwnerStaff(); if (ownerRec) { ownerRec.pinSalt = makeSalt(); ownerRec.pinHash = hashStaffPin(pin, ownerRec.pinSalt); }
      }
      saveState(); navigate('counter'); showToast(`Welcome, ${owner}!`);
    });

    $('#modal').addEventListener('click', e => { if (e.target === $('#modal')) closeModal(); });
    let rz = null;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { $$('.rs').forEach(seg => syncRubberSegment(seg)); if (ui.route === 'home') renderWorkflowCarousel(); if (ui.route === 'reports' && ui.reportTab === 'overview') drawReportsChart(); if (ui.tourActive) positionTourStep(); }, 100); });
  }

  function init() {
    state.trash = purgeOldTrash(state.trash);
    saveState();
    applyTheme();
    setupVoiceEngine();
    bindVoicePill();
    bindEvents();
    renderDemoAppTab('overview');
    renderPlanCard();
    applyLang();
    navigate(parseHashRoute(), false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
