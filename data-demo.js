/* BolKhata P2 — Realistic Demo Dataset & Bilingual Shop Owner SOP */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.BolKhataDemo = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const DAY = 86400000;

  // Deterministic PRNG (Park-Miller LCG) so demo data stays consistent across resets
  function makeRng(seed) {
    let s = seed >>> 0 || 1;
    return function next() {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function clampToNow(ts, now) {
    return ts > now ? now - 300000 : ts;
  }

  function seed(referenceTime) {
    const now = typeof referenceTime === 'number' && !isNaN(referenceTime) ? referenceTime : Date.now();
    const nowDate = new Date(now);
    const rng = makeRng(202607);

    const ago = (daysAgo, hour, minute) => {
      const d = new Date(now - daysAgo * DAY);
      d.setHours(hour != null ? hour : 11, minute != null ? minute : ((daysAgo * 13) % 58), 0, 0);
      return clampToNow(d.getTime(), now);
    };

    const customersRaw = [
      { id: 'c0', name: 'Ramesh Sharma',    phone: '9800001011', tag: 'Near Sai Mandir',   bal: 840,  ln: 'Atta 5kg',              dAgo: 2, createdAgo: 345 },
      { id: 'c1', name: 'Ramesh Yadav',     phone: '9800001022', tag: 'Auto Stand',        bal: 320,  ln: 'Chai Patti & Doodh',    dAgo: 1, createdAgo: 332 },
      { id: 'c2', name: 'Sunita Devi',      phone: '9800001033', tag: 'B-Wing 302',        bal: 1250, ln: 'Monthly Rashan',        dAgo: 3, createdAgo: 358 },
      { id: 'c3', name: 'Suresh Patil',     phone: '9800001044', tag: 'Chai Tapri',        bal: 460,  ln: 'Cheeni 3kg',            dAgo: 0, createdAgo: 350 },
      { id: 'c4', name: 'Imran Shaikh',     phone: '9800001055', tag: 'Tailor Shop',       bal: 190,  ln: 'Biscuit & Oil',         dAgo: 4, createdAgo: 298 },
      { id: 'c5', name: 'Priya Nair',       phone: '9800001066', tag: 'Green Park',        bal: -250, ln: 'Advance UPI Deposit',   dAgo: 1, createdAgo: 280 },
      { id: 'c6', name: 'Vikram Joshi',     phone: '9800001077', tag: 'Medical Lane',      bal: 680,  ln: 'Rice 10kg & Dal',       dAgo: 5, createdAgo: 315 },
      { id: 'c7', name: 'Kavita Deshmukh',  phone: '9800001088', tag: 'C-Wing 104',        bal: 0,    ln: 'Settled ₹540 via UPI',  dAgo: 6, createdAgo: 265 },
      { id: 'c8', name: 'Deepak Verma',     phone: '9800001099', tag: 'Station Road',      bal: 950,  ln: 'Tel 2L & Masala Pack',  dAgo: 2, createdAgo: 220 },
      { id: 'c9', name: 'Meenakshi Iyer',   phone: '9800001100', tag: 'Temple Cross',      bal: 150,  ln: 'Doodh & Bread',         dAgo: 0, createdAgo: 195 }
    ];

    const customers = customersRaw.map(function (row) {
      return {
        id: row.id,
        name: row.name,
        phone: row.phone,
        tag: row.tag,
        bal: row.bal,
        ln: row.ln,
        lt: ago(row.dAgo, 10 + (row.dAgo % 8), 15),
        createdAt: ago(row.createdAgo, 9, 30)
      };
    });

    const itemsRaw = [
      { id: 'i0', name: 'Doodh (Milk)',          unit: 'packet', stock: 24,   low: 8,  maxStock: 60,  price: 34,  al: ['doodh', 'milk', 'dudh', 'amul'] },
      { id: 'i1', name: 'Cheeni (Sugar)',        unit: 'kg',     stock: 18.5, low: 6,  maxStock: 50,  price: 46,  al: ['cheeni', 'chini', 'sugar', 'shakkar'] },
      { id: 'i2', name: 'Basmati Chawal (Rice)', unit: 'kg',     stock: 32,   low: 10, maxStock: 75,  price: 92,  al: ['chawal', 'rice', 'basmati'] },
      { id: 'i3', name: 'Chakki Atta (Flour)',   unit: 'kg',     stock: 25,   low: 10, maxStock: 80,  price: 42,  al: ['atta', 'aata', 'flour', 'chakki'] },
      { id: 'i4', name: 'Sunflower Tel (Oil)',   unit: 'litre',  stock: 3.5,  low: 5,  maxStock: 30,  price: 148, al: ['tel', 'oil', 'sunflower'] },
      { id: 'i5', name: 'Chai Patti (Tea)',      unit: 'packet', stock: 12,   low: 4,  maxStock: 36,  price: 125, al: ['chai', 'tea', 'patti'] },
      { id: 'i6', name: 'Tata Salt (Namak)',     unit: 'packet', stock: 20,   low: 6,  maxStock: 48,  price: 28,  al: ['namak', 'salt', 'tata namak'] },
      { id: 'i7', name: 'Parle-G Biscuit',       unit: 'packet', stock: 35,   low: 10, maxStock: 80,  price: 10,  al: ['biscuit', 'parle-g', 'parleg', 'parle'] },
      { id: 'i8', name: 'Toor Dal (Arhar)',      unit: 'kg',     stock: 4,    low: 6,  maxStock: 35,  price: 165, al: ['dal', 'toor', 'arhar'] },
      { id: 'i9', name: 'Maggi Noodles',         unit: 'packet', stock: 28,   low: 8,  maxStock: 60,  price: 14,  al: ['maggi', 'noodles', 'maggie'] }
    ];

    const items = itemsRaw.map(function (item) {
      return {
        id: item.id,
        name: item.name,
        unit: item.unit,
        stock: item.stock,
        low: item.low,
        maxStock: item.maxStock,
        price: item.price,
        al: item.al.slice()
      };
    });

    const notesByType = {
      udhaar: [
        'Atta 5kg & Dal 1kg',
        'Monthly Rashan',
        'Chai Patti & Doodh',
        'Cheeni 3kg',
        'Biscuit & Tel 1L',
        'Basmati Rice 2kg',
        'Namak, Masala & Oil',
        'Morning Kirana Order'
      ],
      jama: [
        'Cash received at counter',
        'UPI Payment (GPay)',
        'UPI Payment (PhonePe)',
        'Part payment cash',
        'Bill settlement (UPI)'
      ]
    };

    const ledger = [];
    let seq = 1;
    const nextId = () => 'l' + (seq++);

    // Recent anchored entries tied to each customer's latest activity
    customers.forEach(function (cust, idx) {
      const amtMap = [180, 120, 640, 150, 90, 250, 310, 540, 420, 150];
      const isJama = idx === 5 || idx === 7;
      ledger.push({
        id: nextId(),
        t: cust.lt,
        c: cust.name,
        cid: cust.id,
        type: isJama ? 'jama' : 'udhaar',
        item: null,
        itemName: null,
        q: null,
        unit: null,
        note: cust.ln,
        amt: amtMap[idx],
        src: idx % 3 === 2 ? 'manual' : 'voice',
        verified: true
      });
    });

    // Today's live counter collections & morning sales (guaranteed fresh today)
    ledger.push(
      {
        id: nextId(),
        t: ago(0, 8, 45),
        c: 'Suresh Patil',
        cid: 'c3',
        type: 'jama',
        item: null,
        itemName: null,
        q: null,
        unit: null,
        note: 'Morning UPI (PhonePe)',
        amt: 200,
        src: 'voice',
        verified: true
      },
      {
        id: nextId(),
        t: ago(0, 9, 20),
        c: 'Meenakshi Iyer',
        cid: 'c9',
        type: 'udhaar',
        item: 'i0',
        itemName: 'Doodh (Milk)',
        q: 2,
        unit: 'packet',
        note: 'Doodh 2 packet + Bread',
        amt: 150,
        src: 'voice',
        verified: true
      },
      {
        id: nextId(),
        t: ago(0, 10, 5),
        c: 'Store',
        cid: null,
        type: 'stock',
        item: 'i0',
        itemName: 'Doodh (Milk)',
        q: 20,
        dir: 1,
        unit: 'packet',
        note: 'Doodh (Milk) +20 packet (morning crate)',
        amt: 0,
        src: 'manual',
        verified: true
      }
    );

    // Full rolling 12 months (11 months ago through current month) — zero hardcoded years!
    for (let mOffset = 11; mOffset >= 0; mOffset--) {
      const ref = new Date(nowDate.getFullYear(), nowDate.getMonth() - mOffset, 1);
      const year = ref.getFullYear();
      const month = ref.getMonth();
      const maxDay = mOffset === 0
        ? Math.max(1, nowDate.getDate())
        : daysInMonth(year, month);

      // Gentle festive bump (Oct/Nov/Dec feel realistic for Indian kirana) + steady growth
      const seasonalCount = (month >= 9 && month <= 11) ? 16 : 12;
      const entriesThisMonth = mOffset === 0 ? Math.max(6, Math.min(seasonalCount, maxDay + 3)) : seasonalCount;

      for (let k = 0; k < entriesThisMonth; k++) {
        const day = 1 + Math.floor(rng() * maxDay);
        const hour = 8 + Math.floor(rng() * 12);
        const min = Math.floor(rng() * 60);
        const ts = clampToNow(new Date(year, month, day, hour, min, 0, 0).getTime(), now);
        const roll = rng();
        const cust = customers[Math.floor(rng() * customers.length)];
        const srcPick = rng() < 0.62 ? 'voice' : (rng() < 0.78 ? 'manual' : 'demo');

        if (roll < 0.48) {
          const baseAmt = 60 + rng() * 940;
          const amt = Math.max(20, Math.round(baseAmt / 10) * 10);
          const linkedItem = rng() < 0.35 ? items[Math.floor(rng() * items.length)] : null;
          ledger.push({
            id: nextId(),
            t: ts,
            c: cust.name,
            cid: cust.id,
            type: 'udhaar',
            item: linkedItem ? linkedItem.id : null,
            itemName: linkedItem ? linkedItem.name : null,
            q: linkedItem ? (1 + Math.floor(rng() * 3)) : null,
            unit: linkedItem ? linkedItem.unit : null,
            note: notesByType.udhaar[Math.floor(rng() * notesByType.udhaar.length)],
            amt: amt,
            src: srcPick,
            verified: srcPick !== 'demo'
          });
        } else if (roll < 0.80) {
          const baseAmt = 50 + rng() * 820;
          const amt = Math.max(20, Math.round(baseAmt / 10) * 10);
          ledger.push({
            id: nextId(),
            t: ts,
            c: cust.name,
            cid: cust.id,
            type: 'jama',
            item: null,
            itemName: null,
            q: null,
            unit: null,
            note: notesByType.jama[Math.floor(rng() * notesByType.jama.length)],
            amt: amt,
            src: srcPick,
            verified: true
          });
        } else {
          const it = items[Math.floor(rng() * items.length)];
          const isRestock = rng() < 0.28;
          const qty = isRestock
            ? 8 + Math.floor(rng() * 18)
            : (it.unit === 'kg' || it.unit === 'litre'
                ? Math.round((0.5 + rng() * 4.5) * 2) / 2
                : 1 + Math.floor(rng() * 6));
          const dir = isRestock ? 1 : -1;
          ledger.push({
            id: nextId(),
            t: ts,
            c: 'Store',
            cid: null,
            type: 'stock',
            item: it.id,
            itemName: it.name,
            q: qty,
            dir: dir,
            unit: it.unit,
            note: it.name + ' ' + (dir > 0 ? '+' : '−') + qty + ' ' + it.unit,
            amt: 0,
            src: srcPick,
            verified: true
          });
        }
      }
    }

    ledger.sort(function (a, b) { return b.t - a.t; });

    return {
      c: customers,
      i: items,
      l: ledger,
      lang: 'en',
      set: {
        shop: 'Shree Ganesh Kirana & General Store',
        owner: 'Rajeshwar Agrawal',
        phone: '9800001000',
        loc: 'Shop 4, Main Market, Sector 14, Navi Mumbai',
        address: 'Shop 4, Main Market, Sector 14, Navi Mumbai - 400709',
        gst: '',
        upi: 'shreeganeshtraders@upi',
        pin: '',
        voice: true,
        voiceLock: false,
        theme: 'light',
        sttMode: 'local',
        key: '',
        sarvamKey: '',
        businessType: 'Kirana & General Store',
        onboardingDone: false
      }
    };
  }

  const DEMO_CHIPS = [
    { label: 'Multi-intent',     cmd: 'Ramesh Sharma ke 140 rupaye udhaar likho aur 2 packet doodh kam karo' },
    { label: 'Duplicate picker', cmd: 'Ramesh ke 200 rupaye udhaar likho' },
    { label: 'Payment (Jama)',   cmd: 'Priya Nair ne 300 rupaye jama kiye' },
    { label: 'Fractional stock', cmd: 'Aadha kilo cheeni kam karo' },
    { label: 'Check balance',    cmd: 'Imran Shaikh ka hisaab dikhao' },
    { label: 'WhatsApp remind',  cmd: 'Sunita Devi ko reminder bhejo' }
  ];

  const SOP_SECTIONS = [
    {
      id: 'quick-start',
      icon: '🚀',
      title: {
        en: 'Quick Start (First 5 Minutes)',
        hi: 'त्वरित शुरुआत (पहले 5 मिनट)'
      },
      summary: {
        en: 'Set up your shop identity, add your UPI ID for instant QR codes, and log your first voice entry.',
        hi: 'अपनी दुकान की जानकारी भरें, तुरंत UPI QR कोड के लिए UPI ID जोड़ें, और अपनी पहली वॉइस एंट्री बोलें।'
      },
      steps: {
        en: [
          'Open Settings / Profile and enter your Shop Name, Owner Name, Mobile Number, and Address (optional GSTIN).',
          'Add your UPI ID (example: yourshop@okaxis or yourshop@upi). Every customer statement and receipt automatically gets a scannable payment QR.',
          'Import or add your regular credit customers with their 10-digit WhatsApp mobile numbers and a memorable landmark (e.g., "Near Sai Mandir", "B-Wing 302").',
          'Add your fast-moving stock items (Doodh, Cheeni, Atta, Dal, Tel) with low-stock alert thresholds.',
          'Switch to Counter Ledger, tap or hold the lavender Voice Pill (or press Spacebar), and record your first udhaar or jama entry!'
        ],
        hi: [
          'सेटिंग्स / प्रोफ़ाइल खोलें और दुकान का नाम, मालिक का नाम, मोबाइल नंबर और पता (वैकल्पिक GSTIN) भरें।',
          'अपनी UPI ID जोड़ें (जैसे yourshop@okaxis या yourshop@upi)। हर ग्राहक स्टेटमेंट और रसीद पर स्कैन करने लायक QR कोड अपने आप बनेगा।',
          'अपने नियमित उधार ग्राहकों को 10 अंकों के WhatsApp नंबर और पहचान (जैसे "साईं मंदिर के पास", "B-Wing 302") के साथ जोड़ें।',
          'तेज़ बिकने वाला सामान (दूध, चीनी, आटा, दाल, तेल) और कम-स्टॉक सीमा जोड़ें।',
          'काउंटर खाता खोलें, बैंगनी वॉइस बटन दबाएँ (या Spacebar) और अपनी पहली उधार या जमा एंट्री बोलकर दर्ज करें!'
        ]
      },
      tips: {
        en: ['Use landmarks when two customers share a first name like "Ramesh Sharma" and "Ramesh Yadav".'],
        hi: ['जब दो ग्राहकों का पहला नाम एक जैसा हो (जैसे रमेश शर्मा और रमेश यादव), तो पहचान ज़रूर लिखें।']
      }
    },
    {
      id: 'voice-commands',
      icon: '🎙️',
      title: {
        en: 'Speaking Commands in Hinglish & Hindi',
        hi: 'हिंग्लिश और हिंदी में वॉइस कमांड'
      },
      summary: {
        en: 'BolKhata understands everyday kirana phrasing, compound Hindi numbers, fractions, and multi-intent sentences.',
        hi: 'BolKhata रोज़ाना की किराना बोली, हिंदी संख्याएँ, आधा/पाव/सवा और एक साथ कई काम समझता है।'
      },
      steps: {
        en: [
          'Log Udhaar (Credit): "Ramesh Sharma ke 140 rupaye udhaar likho" or "रमेश को डेढ़ सौ उधार लिखो".',
          'Record Jama (Payment): "Priya Nair ne 300 rupaye jama kiye" or "Suresh se do sau vasool".',
          'Multi-Intent (Udhaar + Stock together): "Sunita Devi ke 250 udhaar likho aur 2 packet doodh kam karo".',
          'Stock Updates: "Aadha kilo cheeni kam karo" or "10 packet namak stock mein add karo".',
          'Check Balance & Remind: "Imran Shaikh ka hisaab dikhao" or "Sunita Devi ko reminder bhejo".',
          'Supported Numbers & Units: ek hazaar paanch sau (1500), dhai sau (250), dedh (1.5), sava do (2.25), paune do (1.75), sadhe teen (3.5), darjan (12 pcs).'
        ],
        hi: [
          'उधार लिखना: "रमेश शर्मा के 140 रुपये उधार लिखो" या "Ramesh ke dedh sau udhaar".',
          'जमा दर्ज करना: "प्रिया नायर ने 300 रुपये जमा किए" या "सुरेश से दो सौ वसूल".',
          'एक साथ दो काम: "सुनीता देवी के 250 उधार लिखो और 2 पैकेट दूध कम करो"।',
          'स्टॉक अपडेट: "आधा किलो चीनी कम करो" या "10 पैकेट नमक स्टॉक में डाल दो"।',
          'हिसाब और रिमाइंडर: "इमरान शेख का हिसाब दिखाओ" या "सुनीता देवी को रिमाइंडर भेजो"।',
          'समर्थित संख्याएँ: एक हज़ार पाँच सौ (1500), ढाई सौ (250), डेढ़ (1.5), सवा दो (2.25), पौने दो (1.75), साढ़े तीन (3.5), दर्जन (12)।'
        ]
      },
      tips: {
        en: [
          'Pause briefly for 0.3s before speaking and hold the phone 20–30 cm from your mouth during peak rush.',
          'You can always review the Confidence Meter and tap Fuse Undo / Edit Manually if anything sounds off.'
        ],
        hi: [
          'भीड़ के समय फोन मुँह से 20–30 सेमी दूर रखकर साफ़ आवाज़ में बोलें।',
          'कोई भी संख्या गलत लगे तो तुरंत Undo या हाथ से बदलें बटन दबाएँ।'
        ]
      }
    },
    {
      id: 'voice-lock',
      icon: '🔒',
      title: {
        en: 'Owner Voiceprint Lock & Counter Security',
        hi: 'मालिक की आवाज़ लॉक और काउंटर सुरक्षा'
      },
      summary: {
        en: 'Prevent prank entries or unauthorized changes when the counter phone is unattended.',
        hi: 'जब काउंटर पर फोन रखा हो तो शरारती या अनधिकृत एंट्री से बचाव करें।'
      },
      steps: {
        en: [
          'Push-to-Talk Safety: BolKhata never records silently in the background. Entries only happen when you intentionally hold/tap the mic.',
          'Enroll Your Voiceprint (Settings → Voice Lock): Record 3 short samples of your normal speaking voice in a quiet corner of your shop.',
          'Choose Sensitivity: Start with Medium (80%). If your shop is right beside heavy traffic, keep Push-to-Talk enabled and use Low (72%).',
          'Optional Counter PIN: Set a 4-digit PIN in Settings to lock destructive actions (resetting demo data, deleting ledger rows, clearing voiceprint).',
          'Duplicate Guard: If the exact same customer + type + amount is entered within seconds, BolKhata warns you before double-charging.'
        ],
        hi: [
          'पुश-टू-टॉक सुरक्षा: BolKhata बैकग्राउंड में चुपचाप नहीं सुनता। एंट्री सिर्फ़ तभी होती है जब आप खुद माइक दबाते हैं।',
          'आवाज़ दर्ज करें (सेटिंग्स → वॉइस लॉक): दुकान के शांत कोने में अपनी सामान्य आवाज़ के 3 छोटे सैंपल रिकॉर्ड करें।',
          'सेंसिविटी चुनें: सामान्य दुकान के लिए Medium (80%) ठीक है। ज़्यादा शोर वाली सड़क पर Low (72%) और पुश-टू-टॉक रखें।',
          'वैकल्पिक काउंटर PIN: डेटा रीसेट, एंट्री डिलीट या लॉक बदलने के लिए 4 अंकों का PIN सेट करें।',
          'डुप्लिकेट अलर्ट: कुछ ही सेकंड में वही ग्राहक और राशि दोबारा आए तो BolKhata पहले चेतावनी देता है।'
        ]
      },
      tips: {
        en: ['Browser spectral voiceprint is a practical deterrent against casual bystanders; pair it with Push-to-Talk + PIN for high-security counters.'],
        hi: ['ब्राउज़र वॉइसप्रिंट अनचाही एंट्री रोकने में मदद करता है; अतिरिक्त सुरक्षा के लिए पुश-टू-टॉक और PIN साथ रखें।']
      }
    },
    {
      id: 'upi-whatsapp',
      icon: '📲',
      title: {
        en: 'UPI QR Codes & WhatsApp Payment Reminders',
        hi: 'UPI QR कोड और WhatsApp रिमाइंडर'
      },
      summary: {
        en: 'Collect pending udhaar faster with polite itemized reminders and instant scannable UPI QR codes.',
        hi: 'विनम्र हिसाब संदेश और स्कैन करने लायक UPI QR कोड भेजकर बकाया तेज़ी से वसूलें।'
      },
      steps: {
        en: [
          'Ensure each customer has a valid 10-digit Indian mobile number saved on their card.',
          'Open any customer row or their Statement view and click "Show UPI QR" to let walk-in customers scan via GPay, PhonePe, Paytm, or BHIM.',
          'Click "Send WhatsApp Reminder" to open a pre-filled polite message in English, Hindi, or Hinglish with their exact balance, last few entries, and your UPI ID.',
          'When payment arrives, log it right away by saying "<Name> ne <amount> rupaye jama kiye" — negative balances are safely tracked as Advance Deposit!',
          'Share the printable receipt / tear-ticket after large settlements for dispute-free trust.'
        ],
        hi: [
          'सुनिश्चित करें कि हर ग्राहक के कार्ड पर 10 अंकों का सही मोबाइल नंबर सेव है।',
          'किसी ग्राहक का कार्ड या स्टेटमेंट खोलकर "Show UPI QR" दिखाएँ ताकि वे GPay, PhonePe, Paytm या BHIM से तुरंत पेमेंट करें।',
          '"WhatsApp रिमाइंडर भेजें" पर क्लिक करके अंग्रेजी, हिंदी या हिंग्लिश में तैयार हिसाब व UPI ID संदेश भेजें।',
          'पेमेंट आते ही बोलें "<नाम> ने <राशि> रुपये जमा किए" — ज़्यादा भुगतान होने पर राशि एडवांस जमा के रूप में सुरक्षित रहती है।',
          'बड़े हिसाब के बाद प्रिंटेबल रसीद साझा करें ताकि पूरा भरोसा बना रहे।'
        ]
      },
      tips: {
        en: ['Our offline QR generator works even when shop internet is slow or disconnected.'],
        hi: ['हमारा ऑफ़लाइन QR जनरेटर कमज़ोर या बंद इंटरनेट में भी काम करता है।']
      }
    },
    {
      id: 'reports-export',
      icon: '📊',
      title: {
        en: 'Exporting 3M / 6M / 1Y CSV & PDF Statements',
        hi: '3M / 6M / 1Y CSV और PDF स्टेटमेंट निर्यात'
      },
      summary: {
        en: 'Generate bank-grade A4 statements and Excel-ready UTF-8 spreadsheets for accounting, audits, or customer disputes.',
        hi: 'हिसाब-किताब, ऑडिट या ग्राहक पुष्टि के लिए बैंक-स्तर के A4 PDF स्टेटमेंट और Excel CSV निकालें।'
      },
      steps: {
        en: [
          'Go to the Reports & Statements tab from the sidebar.',
          'Pick a time range: This Month, 1M, 3M, 6M, 1Y, All Time, or Custom Start/End dates.',
          'Filter by Full Shop or choose a Single Customer to prepare an individualized account statement.',
          'Click "Export CSV" to download a formula-safe, UTF-8 BOM spreadsheet that opens cleanly in Microsoft Excel and Google Sheets (₹ and Hindi text preserved!).',
          'Click "Print / Save PDF" to open the formatted statement with Opening Balance, Udhaar, Jama, Closing Balance, Recovery Rate, itemized rows, and scannable UPI QR. In your print dialog, select "Save as PDF".'
        ],
        hi: [
          'साइडबार से रिपोर्ट और स्टेटमेंट टैब खोलें।',
          'अवधि चुनें: इस महीने, 1M, 3M, 6M, 1Y, पूरा समय, या कस्टम तारीखें।',
          'पूरी दुकान का या किसी एक ग्राहक का अलग स्टेटमेंट चुनें।',
          '"CSV निर्यात" दबाएँ — यह UTF-8 BOM और सुरक्षित फ़ॉर्मूला फ़ॉर्मेट में Excel और Google Sheets में हिंदी व ₹ सही दिखाता है।',
          '"Print / Save PDF" दबाएँ और प्रिंट विंडो में "Save as PDF" चुनकर साफ़ A4 PDF सेव करें।'
        ]
      },
      tips: {
        en: ['Take a full JSON backup once every Sunday from Settings so your ledger is safe even if you switch phones.'],
        hi: ['हर रविवार सेटिंग्स से पूरा JSON बैकअप ज़रूर सेव करें ताकि फोन बदलने पर भी डेटा सुरक्षित रहे।']
      }
    },
    {
      id: 'daily-closing',
      icon: '🌙',
      title: {
        en: '5-Minute Daily Closing Routine (Galla Milao)',
        hi: '5 मिनट का रोज़ाना गल्ला मिलान रूटीन'
      },
      summary: {
        en: 'A simple evening checklist to keep cash, udhaar, and shelf stock aligned every single day.',
        hi: 'रोज़ शाम नकद, उधार और स्टॉक को बिल्कुल सही रखने की आसान चेकलिस्ट।'
      },
      steps: {
        en: [
          'Check Today\'s Jama KPI card and match it against your physical cash drawer + UPI app settlement log.',
          'Review Low-Stock Alerts (amber rows) and note items to order from the morning wholesaler.',
          'Scan any unverified entries or quick manual edits made during rush hour.',
          'Send 2–3 polite WhatsApp reminders to customers with balances older than 14 days.',
          'At week-end (Sunday night), export a 1-click JSON backup from Settings.'
        ],
        hi: [
          'आज की जमा राशि KPI कार्ड को अपने गल्ले के नकद और UPI ऐप पेमेंट से मिलाएँ।',
          'कम-स्टॉक चेतावनी (पीली पंक्तियाँ) देखकर सुबह होलसेलर से मँगाने वाले सामान की सूची बनाएँ।',
          'भीड़ के समय दर्ज की गई मैन्युअल एंट्री की एक नज़र जाँच लें।',
          '14 दिन से पुराने बकाया ग्राहकों को 2–3 विनम्र WhatsApp रिमाइंडर भेजें।',
          'हर रविवार रात सेटिंग्स से JSON बैकअप डाउनलोड करें।'
        ]
      },
      tips: {
        en: ['Consistency beats perfection — a 2-minute closing review saves hours at month-end!'],
        hi: ['रोज़ के 2 मिनट महीने के अंत में कई घंटे बचाते हैं!']
      }
    },
    {
      id: 'troubleshooting',
      icon: '🛠️',
      title: {
        en: 'Troubleshooting & Privacy Promise',
        hi: 'समस्या समाधान और गोपनीयता वादा'
      },
      summary: {
        en: 'Quick fixes for mic permissions, browser support, cloud STT keys, and how your shop data is protected.',
        hi: 'माइक परमिशन, ब्राउज़र सपोर्ट, API की और आपके डेटा की सुरक्षा से जुड़ी ज़रूरी जानकारी।'
      },
      steps: {
        en: [
          'Mic not starting? Click the padlock icon in your browser address bar, allow Microphone permission, and reload the tab.',
          'Best Browsers: Chrome, Edge, or Android Chrome give the smoothest Hindi/Hinglish speech recognition. Safari/Firefox users can use Push-to-Talk or quick manual/chip entry.',
          'Optional Cloud STT (Sarvam / Gemini): If you add your own API key in Settings, requests go directly from your browser to the provider — BolKhata has no middleman server.',
          '100% Local-First Privacy: All customer names, phone numbers, balances, and voiceprints stay strictly inside your device\'s localStorage. Clearing browser site data deletes everything unless backed up.',
          'Popup blocked when opening PDF statement? BolKhata automatically falls back to downloading a ready-to-print HTML statement file.'
        ],
        hi: [
          'माइक चालू नहीं हो रहा? ब्राउज़र के एड्रेस बार में ताला आइकन दबाकर Microphone की अनुमति दें और पेज रिफ्रेश करें।',
          'बेहतर ब्राउज़र: हिंदी/हिंग्लिश वॉइस पहचान के लिए Chrome, Edge या Android Chrome सबसे अच्छे हैं।',
          'वैकल्पिक Cloud STT (Sarvam / Gemini): आपकी API की सीधे आपके ब्राउज़र से प्रोवाइडर को जाती है — बीच में कोई BolKhata सर्वर नहीं है।',
          '100% लोकल गोपनीयता: आपके ग्राहक, फोन नंबर, खाते और वॉइसप्रिंट केवल आपके डिवाइस में रहते हैं।',
          'PDF पॉपअप ब्लॉक हो गया? BolKhata अपने आप प्रिंट-तैयार HTML स्टेटमेंट डाउनलोड कर देता है।'
        ]
      },
      tips: {
        en: ['Never share your Sarvam/Gemini API keys publicly or commit them to screenshots.'],
        hi: ['अपनी Sarvam/Gemini API की किसी के साथ साझा न करें।']
      }
    }
  ];

  return {
    VERSION: '2.0.0',
    seed: seed,
    DEMO_CHIPS: DEMO_CHIPS,
    SOP_SECTIONS: SOP_SECTIONS
  };
});
