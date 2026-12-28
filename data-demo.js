/* BolKhata P2 — V5 Empty Slate, Sample Dataset, Suppliers, CSV Import/Templates & Trilingual Owner Guide */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.BolKhataDemo = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const DAY = 86400000;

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

  function defaultStaff() {
    return [
      { id: 'owner', name: 'Owner', role: 'owner', pinHash: '', pinSalt: '', maxCreditLimit: 0 }
    ];
  }

  function defaultMeta() {
    return {
      focusGoals: [],
      dismissedTips: [],
      lastBackupAt: null,
      highContrast: false,
      biometricEnabled: false,
      biometricCredId: '',
      cookiePrefs: { necessary: true, fonts: true, voice: true }
    };
  }

  /**
   * Returns a completely clean, empty shop state for first-time users (V5 schema).
   */
  function emptySeed() {
    return {
      c: [],
      i: [],
      l: [],
      suppliers: [],
      trash: [],
      voiceLog: [],
      staff: defaultStaff(),
      activeStaffId: 'owner',
      meta: defaultMeta(),
      lang: 'en',
      set: {
        shop: 'My Store',
        owner: '',
        phone: '',
        loc: '',
        address: '',
        gst: '',
        upi: '',
        pin: '',
        voice: true,
        voiceLock: false,
        theme: 'light',
        sttMode: 'local',
        key: '',
        sarvamKey: '',
        businessType: 'General Store',
        onboardingDone: false
      }
    };
  }

  /**
   * Returns a realistic rolling 12-month sample shop dataset (opt-in demo, V5 schema).
   */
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
      { id: 'c0', name: 'Ramesh Sharma',    phone: '9800001011', tag: 'Near Sai Mandir',   bal: 840,  ln: 'Atta 5kg',              dAgo: 2, createdAgo: 345, rule: 'weekly',   nextAgo: 1 },
      { id: 'c1', name: 'Ramesh Yadav',     phone: '9800001022', tag: 'Auto Stand',        bal: 320,  ln: 'Chai Patti & Doodh',    dAgo: 1, createdAgo: 332, rule: 'none',     nextAgo: null },
      { id: 'c2', name: 'Sunita Devi',      phone: '9800001033', tag: 'B-Wing 302',        bal: 1250, ln: 'Monthly Rashan',        dAgo: 3, createdAgo: 358, rule: 'biweekly', nextAgo: 0 },
      { id: 'c3', name: 'Suresh Patil',     phone: '9800001044', tag: 'Chai Tapri',        bal: 460,  ln: 'Cheeni 3kg',            dAgo: 0, createdAgo: 350, rule: 'weekly',   nextAgo: -4 },
      { id: 'c4', name: 'Imran Shaikh',     phone: '9800001055', tag: 'Tailor Shop',       bal: 190,  ln: 'Biscuit & Oil',         dAgo: 4, createdAgo: 298, rule: 'none',     nextAgo: null },
      { id: 'c5', name: 'Priya Nair',       phone: '9800001066', tag: 'Green Park',        bal: -250, ln: 'Advance UPI Deposit',   dAgo: 1, createdAgo: 280, rule: 'none',     nextAgo: null },
      { id: 'c6', name: 'Vikram Joshi',     phone: '9800001077', tag: 'Medical Lane',      bal: 680,  ln: 'Rice 10kg & Dal',       dAgo: 5, createdAgo: 315, rule: 'monthly',  nextAgo: -12 },
      { id: 'c7', name: 'Kavita Deshmukh',  phone: '9800001088', tag: 'C-Wing 104',        bal: 0,    ln: 'Settled ₹540 via UPI',  dAgo: 6, createdAgo: 265, rule: 'none',     nextAgo: null },
      { id: 'c8', name: 'Deepak Verma',     phone: '9800001099', tag: 'Station Road',      bal: 950,  ln: 'Tel 2L & Masala Pack',  dAgo: 2, createdAgo: 220, rule: 'none',     nextAgo: null },
      { id: 'c9', name: 'Meenakshi Iyer',   phone: '9800001100', tag: 'Temple Cross',      bal: 150,  ln: 'Doodh & Bread',         dAgo: 0, createdAgo: 195, rule: 'none',     nextAgo: null }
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
        createdAt: ago(row.createdAgo, 9, 30),
        reminderRule: row.rule,
        nextReminderAt: row.nextAgo != null ? (now - row.nextAgo * DAY) : null,
        lastReminderAt: row.rule !== 'none' ? ago(row.dAgo + 7, 17, 0) : null
      };
    });

    const suppliers = [
      { id: 's0', name: 'Mahalaxmi Wholesale Traders', phone: '9800002011', tag: 'Grains & Pulses',    bal: 4800, ln: 'Rice & Dal crate',    lt: ago(2, 14, 20), createdAt: ago(320, 9, 0) },
      { id: 's1', name: 'Shree Dairy Distributors',    phone: '9800002022', tag: 'Morning Milk & Ghee', bal: 1650, ln: 'Daily milk crates',   lt: ago(0, 7, 45),  createdAt: ago(340, 8, 0) },
      { id: 's2', name: 'Apex FMCG Agency',            phone: '9800002033', tag: 'Tea, Oil & Biscuits', bal: 3200, ln: 'Oil tins & biscuits', lt: ago(4, 16, 10), createdAt: ago(290, 10, 0) }
    ];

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
    // Give Sunita Devi (idx === 2) a rich itemized GST bill!
    customers.forEach(function (cust, idx) {
      const amtMap = [180, 120, 672, 150, 90, 250, 310, 540, 420, 150];
      const isJama = idx === 5 || idx === 7;
      if (idx === 2) {
        const lines = [
          { itemId: 'i2', name: 'Basmati Chawal (Rice)', qty: 4, unit: 'kg',     rate: 92,  total: 368 },
          { itemId: 'i3', name: 'Chakki Atta (Flour)',   qty: 3, unit: 'kg',     rate: 42,  total: 126 },
          { itemId: 'i4', name: 'Sunflower Tel (Oil)',   qty: 1, unit: 'litre',  rate: 146, total: 146 }
        ];
        ledger.push({
          id: nextId(),
          t: cust.lt,
          c: cust.name,
          cid: cust.id,
          type: 'udhaar',
          item: null,
          itemName: null,
          q: null,
          unit: null,
          note: 'Monthly Rashan (Itemized Bill)',
          lines: lines,
          subtotal: 640,
          gstRate: 5,
          gstAmt: 32,
          amt: 672,
          payMethod: null,
          actorName: 'Owner',
          src: 'manual',
          verified: true
        });
      } else {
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
          lines: [],
          subtotal: 0,
          gstRate: 0,
          gstAmt: 0,
          amt: amtMap[idx],
          payMethod: isJama ? 'upi' : null,
          actorName: 'Owner',
          src: idx % 3 === 2 ? 'manual' : 'voice',
          verified: true
        });
      }
    });

    // Today's live counter collections split cleanly into UPI + Cash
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
        lines: [],
        subtotal: 0,
        gstRate: 0,
        gstAmt: 0,
        amt: 200,
        payMethod: 'upi',
        actorName: 'Owner',
        src: 'voice',
        verified: true
      },
      {
        id: nextId(),
        t: ago(0, 9, 10),
        c: 'Vikram Joshi',
        cid: 'c6',
        type: 'jama',
        item: null,
        itemName: null,
        q: null,
        unit: null,
        note: 'Cash received at counter',
        lines: [],
        subtotal: 0,
        gstRate: 0,
        gstAmt: 0,
        amt: 150,
        payMethod: 'cash',
        actorName: 'Owner',
        src: 'manual',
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
        lines: [],
        subtotal: 0,
        gstRate: 0,
        gstAmt: 0,
        amt: 150,
        payMethod: null,
        actorName: 'Owner',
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
        lines: [],
        subtotal: 0,
        gstRate: 0,
        gstAmt: 0,
        amt: 0,
        payMethod: null,
        actorName: 'Owner',
        src: 'manual',
        verified: true
      }
    );

    for (let mOffset = 11; mOffset >= 0; mOffset--) {
      const ref = new Date(nowDate.getFullYear(), nowDate.getMonth() - mOffset, 1);
      const year = ref.getFullYear();
      const month = ref.getMonth();
      const maxDay = mOffset === 0
        ? Math.max(1, nowDate.getDate())
        : daysInMonth(year, month);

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
            lines: [],
            subtotal: 0,
            gstRate: 0,
            gstAmt: 0,
            amt: amt,
            payMethod: null,
            actorName: 'Owner',
            src: srcPick,
            verified: srcPick !== 'demo'
          });
        } else if (roll < 0.80) {
          const baseAmt = 50 + rng() * 820;
          const amt = Math.max(20, Math.round(baseAmt / 10) * 10);
          const notePick = notesByType.jama[Math.floor(rng() * notesByType.jama.length)];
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
            note: notePick,
            lines: [],
            subtotal: 0,
            gstRate: 0,
            gstAmt: 0,
            amt: amt,
            payMethod: /upi|gpay|phonepe/i.test(notePick) ? 'upi' : 'cash',
            actorName: 'Owner',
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
            lines: [],
            subtotal: 0,
            gstRate: 0,
            gstAmt: 0,
            amt: 0,
            payMethod: null,
            actorName: 'Owner',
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
      suppliers: suppliers,
      trash: [],
      voiceLog: [],
      staff: defaultStaff(),
      activeStaffId: 'owner',
      meta: defaultMeta(),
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

  /* =========================================================================
   * CSV Templates & RFC-4180 Quote-Safe Import Parser
   * ========================================================================= */

  const CSV_TEMPLATES = {
    customers:
      'Name,Phone,Landmark,Opening Balance,Reminder Rule\r\n' +
      'Alex Morgan,9800001111,Main Market,250,weekly\r\n' +
      'Jordan Lee,9800002222,East Lane,0,none\r\n',
    suppliers:
      'Name,Phone,Category,Amount To Pay\r\n' +
      'City Grain Traders,9800003333,Grains & Pulses,4500\r\n' +
      'Fresh Dairy Co,9800004444,Milk & Dairy,1200\r\n',
    items:
      'Name,Unit,Stock,Low Alert,Max Stock,Unit Price,Aliases\r\n' +
      'Milk,packet,24,6,60,34,milk|dairy\r\n' +
      'Sugar,kg,18.5,5,50,46,sugar\r\n'
  };

  function parseCsvRows(rawText) {
    let text = String(rawText || '');
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // Strip UTF-8 BOM

    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            cell += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r') {
        if (text[i + 1] === '\n') i++;
        row.push(cell);
        if (row.some(function (v) { return v.trim() !== ''; })) rows.push(row);
        row = [];
        cell = '';
      } else if (ch === '\n') {
        row.push(cell);
        if (row.some(function (v) { return v.trim() !== ''; })) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
    row.push(cell);
    if (row.some(function (v) { return v.trim() !== ''; })) rows.push(row);
    return rows;
  }

  function normHeader(h) {
    return String(h || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  function cleanCsvText(v) {
    let s = String(v == null ? '' : v).trim();
    // Strip leading formula-neutralization apostrophe if re-importing our own export
    if (s.length > 1 && s[0] === "'" && /^[=+\-@\t\r]/.test(s[1])) s = s.slice(1);
    return s;
  }

  function parseCsvImport(csvText, kind) {
    const mode = String(kind || 'customers').toLowerCase();
    const rawRows = parseCsvRows(csvText);
    const errors = [];
    if (!rawRows.length) {
      return { headers: [], rows: [], errors: ['CSV file is empty.'] };
    }

    const headers = rawRows[0].map(function (h) { return cleanCsvText(h); });
    const hMap = Object.create(null);
    headers.forEach(function (h, idx) { hMap[normHeader(h)] = idx; });

    const getVal = function (cells, keys) {
      for (let i = 0; i < keys.length; i++) {
        const idx = hMap[normHeader(keys[i])];
        if (idx != null && cells[idx] != null) return cleanCsvText(cells[idx]);
      }
      return '';
    };

    const parseCsvNumber = function (raw, defaultVal) {
      const s = String(raw == null ? '' : raw).trim();
      if (s === '') return defaultVal;
      // Allow optional currency symbols (₹/Rs), spaces, and grouping commas, then enforce strict number syntax
      const cleaned = s.replace(/[₹,\s]/g, '').replace(/^rs\.?/i, '').replace(/−/g, '-');
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) return NaN;
      return Number(cleaned);
    };

    const parsed = [];
    const now = Date.now();
    const VALID_RULES = ['none', 'weekly', 'biweekly', 'monthly'];

    for (let r = 1; r < rawRows.length; r++) {
      const cells = rawRows[r];
      const lineNum = r + 1;
      const name = getVal(cells, ['name', 'party', 'customer', 'supplier', 'item', 'title']);
      if (!name) {
        errors.push('Row ' + lineNum + ': missing Name.');
        continue;
      }

      if (mode === 'customers') {
        const phoneRaw = getVal(cells, ['phone', 'mobile', 'whatsapp', 'tel']);
        const digits = phoneRaw.replace(/\D+/g, '');
        const phone = digits.length === 12 && digits.startsWith('91') ? digits.slice(2)
          : digits.length === 11 && digits.startsWith('0') ? digits.slice(1)
          : digits;
        const tag = getVal(cells, ['landmark', 'tag', 'note', 'address', 'area']) || '—';
        const balStr = getVal(cells, ['openingbalance', 'balance', 'bal', 'due', 'amount']);
        const bal = parseCsvNumber(balStr, 0);
        if (!isFinite(bal)) {
          errors.push('Row ' + lineNum + ': invalid balance "' + balStr + '".');
          continue;
        }
        const ruleRaw = getVal(cells, ['reminderrule', 'reminder', 'schedule']).toLowerCase();
        const reminderRule = VALID_RULES.indexOf(ruleRaw) !== -1 ? ruleRaw : 'none';
        parsed.push({
          id: 'imp_c_' + now + '_' + r,
          name: name,
          phone: phone,
          tag: tag,
          bal: Math.round(bal * 100) / 100,
          ln: bal !== 0 ? 'Imported balance' : 'Imported',
          lt: now,
          createdAt: now,
          reminderRule: reminderRule,
          nextReminderAt: null,
          lastReminderAt: null
        });
      } else if (mode === 'suppliers') {
        const phoneRaw = getVal(cells, ['phone', 'mobile', 'whatsapp', 'tel']);
        const digits = phoneRaw.replace(/\D+/g, '');
        const phone = digits.length === 12 && digits.startsWith('91') ? digits.slice(2)
          : digits.length === 11 && digits.startsWith('0') ? digits.slice(1)
          : digits;
        const tag = getVal(cells, ['category', 'tag', 'note', 'address', 'type']) || 'Wholesale';
        const balStr = getVal(cells, ['amounttopay', 'openingbalance', 'balance', 'bal', 'topay', 'owed']);
        const bal = parseCsvNumber(balStr, 0);
        if (!isFinite(bal)) {
          errors.push('Row ' + lineNum + ': invalid amount "' + balStr + '".');
          continue;
        }
        parsed.push({
          id: 'imp_s_' + now + '_' + r,
          name: name,
          phone: phone,
          tag: tag,
          bal: Math.round(bal * 100) / 100,
          ln: bal !== 0 ? 'Imported balance' : 'Imported',
          lt: now,
          createdAt: now
        });
      } else if (mode === 'items') {
        const unit = getVal(cells, ['unit', 'uom']) || 'pcs';
        const stock = parseCsvNumber(getVal(cells, ['stock', 'qty', 'quantity']), 0);
        const low = parseCsvNumber(getVal(cells, ['lowalert', 'low', 'minstock', 'threshold']), 5);
        const maxStockRaw = parseCsvNumber(getVal(cells, ['maxstock', 'max', 'capacity']), Math.max(20, (isFinite(stock) ? stock : 0) * 2, (isFinite(low) ? low : 5) * 6));
        const price = parseCsvNumber(getVal(cells, ['unitprice', 'price', 'rate']), 0);
        const aliasRaw = getVal(cells, ['aliases', 'alias', 'keywords']);
        const al = aliasRaw
          ? aliasRaw.split(/[|;]/).map(function (a) { return a.trim().toLowerCase(); }).filter(Boolean)
          : [name.toLowerCase()];
        if (!isFinite(stock) || !isFinite(low) || !isFinite(maxStockRaw) || !isFinite(price)) {
          errors.push('Row ' + lineNum + ': invalid number for stock/low/max/price.');
          continue;
        }
        parsed.push({
          id: 'imp_i_' + now + '_' + r,
          name: name,
          unit: unit,
          stock: Math.max(0, +stock.toFixed(3)),
          low: Math.max(0, +low.toFixed(3)),
          maxStock: Math.max(1, +maxStockRaw.toFixed(3)),
          price: Math.max(0, Math.round(price * 100) / 100),
          al: al
        });
      } else {
        errors.push('Unknown import kind: ' + mode);
        break;
      }
    }

    return { headers: headers, rows: parsed, errors: errors };
  }

  const DEMO_CHIPS_BY_LANG = {
    en: [
      { label: 'Credit + stock',   cmd: 'Add 140 rupees credit to Ramesh Sharma and remove 2 packets of milk' },
      { label: 'Record payment',   cmd: 'Priya Nair paid 300 rupees' },
      { label: 'Update stock',     cmd: 'Remove 0.5 kg sugar' },
      { label: 'Check balance',    cmd: 'Check balance for Imran Shaikh' },
      { label: 'Send reminder',    cmd: 'Send reminder to Sunita Devi' }
    ],
    hinglish: [
      { label: 'Udhaar + stock',   cmd: 'Ramesh Sharma ke 140 rupaye udhaar likho aur 2 packet doodh kam karo' },
      { label: 'Duplicate picker', cmd: 'Ramesh ke 200 rupaye udhaar likho' },
      { label: 'Jama payment',     cmd: 'Priya Nair ne 300 rupaye jama kiye' },
      { label: 'Stock kam karo',   cmd: 'Aadha kilo cheeni kam karo' },
      { label: 'Reminder bhejo',   cmd: 'Sunita Devi ko reminder bhejo' }
    ],
    hi: [
      { label: 'उधार + स्टॉक',     cmd: 'रमेश शर्मा के 140 रुपये उधार लिखो और 2 पैकेट दूध कम करो' },
      { label: 'जमा दर्ज करें',     cmd: 'प्रिया नायर ने 300 रुपये जमा किए' },
      { label: 'स्टॉक कम करें',     cmd: 'आधा किलो चीनी कम करो' },
      { label: 'हिसाब देखें',       cmd: 'इमरान शेख का हिसाब दिखाओ' },
      { label: 'रिमाइंडर भेजें',     cmd: 'सुनीता देवी को रिमाइंडर भेजो' }
    ]
  };

  const DEMO_CHIPS = DEMO_CHIPS_BY_LANG.en.slice();

  // Short, simple, trilingual SOP guide (7 pages + 1 Thank You page in printable PDF)
  const SOP_SECTIONS = [
    {
      id: 'quick-start',
      icon: '🚀',
      title: {
        en: 'Quick Start',
        hinglish: 'Quick Start (Shuruaat)',
        hi: 'त्वरित शुरुआत'
      },
      summary: {
        en: 'Set up your shop and save your first entry in 2 minutes.',
        hinglish: 'Apni dukaan set karein aur 2 minute mein pehli entry likhein.',
        hi: '2 मिनट में दुकान सेट करें और पहली एंट्री दर्ज करें।'
      },
      steps: {
        en: [
          'Open Settings and save your Shop Name, Phone, and UPI ID.',
          'Add your regular customers and key stock items.',
          'Tap the mic on the Counter page and speak your first entry.'
        ],
        hinglish: [
          'Settings kholein aur apna Shop Name, Phone aur UPI ID save karein.',
          'Apne regular customers aur main stock items add karein.',
          'Counter page par mic dabaiye aur apni pehli entry boliye.'
        ],
        hi: [
          'सेटिंग्स खोलें और दुकान का नाम, फोन व UPI ID सेव करें।',
          'अपने नियमित ग्राहक और ज़रूरी सामान जोड़ें।',
          'काउंटर पर माइक दबाएँ और अपनी पहली एंट्री बोलें।'
        ]
      },
      tips: {
        en: ['Add a short landmark when two customers share the same name.'],
        hinglish: ['Agar do customers ka naam same ho, to ek chhota landmark zaroor likhein.'],
        hi: ['एक जैसे नाम वाले ग्राहकों के लिए छोटी पहचान ज़रूर लिखें।']
      }
    },
    {
      id: 'voice-commands',
      icon: '🎙️',
      title: {
        en: 'Speaking Commands',
        hinglish: 'Bolkar Entry Kaise Karein',
        hi: 'बोलकर एंट्री कैसे करें'
      },
      summary: {
        en: 'Speak short, clear sentences to update credit, payments, and stock.',
        hinglish: 'Chhote aur saaf sentences bolkar udhaar, jama aur stock update karein.',
        hi: 'छोटे और साफ़ वाक्य बोलकर उधार, जमा और स्टॉक अपडेट करें।'
      },
      steps: {
        en: [
          'Say "Add 200 rupees credit to Alex" to record credit.',
          'Say "Alex paid 500 rupees" to record a payment.',
          'Say "Remove 2 packets of milk" to update shelf stock.'
        ],
        hinglish: [
          'Udhaar ke liye boliye: "Ramesh ke 200 rupaye udhaar likho".',
          'Jama ke liye boliye: "Priya ne 500 rupaye jama kiye".',
          'Stock ke liye boliye: "2 packet doodh kam karo".'
        ],
        hi: [
          'उधार के लिए बोलें: "रमेश के 200 रुपये उधार लिखो"।',
          'जमा के लिए बोलें: "प्रिया ने 500 रुपये जमा किए"।',
          'स्टॉक के लिए बोलें: "2 पैकेट दूध कम करो"।'
        ]
      },
      tips: {
        en: ['Tap Undo anytime if a number looks wrong.'],
        hinglish: ['Koi number galat lage to turant Undo dabaiye.'],
        hi: ['कोई संख्या गलत लगे तो तुरंत Undo दबाएँ।']
      }
    },
    {
      id: 'voice-lock',
      icon: '🔒',
      title: {
        en: 'Voice Lock & Safety',
        hinglish: 'Voice Lock aur Suraksha',
        hi: 'वॉइस लॉक और सुरक्षा'
      },
      summary: {
        en: 'Protect your counter ledger from accidental or prank entries.',
        hinglish: 'Counter phone par galat ya prank entries se apna khata bachayein.',
        hi: 'काउंटर पर गलत या अनधिकृत एंट्री से अपना खाता सुरक्षित रखें।'
      },
      steps: {
        en: [
          'Recording starts only when you tap or hold the mic button.',
          'Turn on Owner Voice Lock in Settings with 3 short voice samples.',
          'Set a 4-digit PIN to guard resets and deletions.'
        ],
        hinglish: [
          'Mic sirf tabhi sunta hai jab aap button dabate ya hold karte hain.',
          'Settings mein 3 chhote voice samples dekar Voice Lock on karein.',
          'Reset aur delete bachane ke liye 4-digit PIN set karein.'
        ],
        hi: [
          'माइक तभी रिकॉर्ड करता है जब आप खुद बटन दबाते हैं।',
          'सेटिंग्स में 3 छोटे सैंपल देकर वॉइस लॉक चालू करें।',
          'रीसेट और डिलीट रोकने के लिए 4 अंकों का PIN सेट करें।'
        ]
      },
      tips: {
        en: ['Use Hold-to-Talk mode inside noisy street-side shops.'],
        hinglish: ['Zyada shor wali dukaan mein Hold-to-Talk mode best hai.'],
        hi: ['ज़्यादा शोर वाली दुकान में Hold-to-Talk मोड बेहतर रहता है।']
      }
    },
    {
      id: 'upi-whatsapp',
      icon: '📲',
      title: {
        en: 'Payments & Reminders',
        hinglish: 'UPI QR aur WhatsApp Reminders',
        hi: 'UPI QR और WhatsApp रिमाइंडर'
      },
      summary: {
        en: 'Collect pending balances faster with QR codes and polite messages.',
        hinglish: 'UPI QR code aur polite WhatsApp message se baki jaldi vasool karein.',
        hi: 'UPI QR कोड और विनम्र संदेशों से बकाया जल्दी वसूलें।'
      },
      steps: {
        en: [
          'Open a customer and tap Payment & Share.',
          'Show the UPI QR code for instant phone scanning.',
          'Send a ready-made WhatsApp reminder with one tap.'
        ],
        hinglish: [
          'Customer row kholein aur Payment & Share par tap karein.',
          'Customer ko turant scan karne ke liye UPI QR dikhayein.',
          'Ek tap mein ready WhatsApp reminder bhej dein.'
        ],
        hi: [
          'ग्राहक खोलकर Payment & Share पर टैप करें।',
          'तुरंत स्कैन पेमेंट के लिए UPI QR कोड दिखाएँ।',
          'एक टैप में तैयार WhatsApp रिमाइंडर भेजें।'
        ]
      },
      tips: {
        en: ['Overpayments are saved safely as an advance balance.'],
        hinglish: ['Zyada payment hone par woh advance jama mein safe rehta hai.'],
        hi: ['ज़्यादा भुगतान होने पर राशि एडवांस बैलेंस में सुरक्षित रहती है।']
      }
    },
    {
      id: 'reports-export',
      icon: '📊',
      title: {
        en: 'Reports & Statements',
        hinglish: 'Reports, CSV aur PDF Statements',
        hi: 'रिपोर्ट और स्टेटमेंट'
      },
      summary: {
        en: 'Download clean PDF statements and Excel sheets for any date range.',
        hinglish: 'Kisi bhi date range ke liye saaf PDF aur Excel CSV nikalen.',
        hi: 'किसी भी अवधि के लिए साफ़ PDF और Excel CSV डाउनलोड करें।'
      },
      steps: {
        en: [
          'Open Reports and spin the period wheel (1M, 3M, 6M, 1Y, or Custom).',
          'Click Export CSV to open your records in Excel or Sheets.',
          'Click Print / Save PDF to save a crisp A4 account statement.'
        ],
        hinglish: [
          'Reports kholein aur wheel se period chunein (1M, 3M, 6M, 1Y ya Custom).',
          'Excel ya Sheets ke liye Export CSV par click karein.',
          'Saaf A4 PDF statement ke liye Print / Save PDF chunein.'
        ],
        hi: [
          'रिपोर्ट खोलें और व्हील से अवधि चुनें (1M, 3M, 6M, 1Y या Custom)।',
          'Excel के लिए Export CSV बटन दबाएँ।',
          'A4 PDF स्टेटमेंट के लिए Print / Save PDF चुनें।'
        ]
      },
      tips: {
        en: ['Save a JSON backup from Settings once a week for peace of mind.'],
        hinglish: ['Hafte mein ek baar Settings se JSON backup zaroor save karein.'],
        hi: ['हफ़्ते में एक बार सेटिंग्स से JSON बैकअप ज़रूर सेव करें।']
      }
    },
    {
      id: 'daily-closing',
      icon: '🌙',
      title: {
        en: 'Daily Closing Check',
        hinglish: 'Rozana Closing Routine',
        hi: 'रोज़ाना क्लोज़िंग चेक'
      },
      summary: {
        en: 'A quick 2-minute habit at closing keeps every total accurate.',
        hinglish: 'Dukaan band karte waqt 2 minute ki aadat se sab hisaab sahi rehta hai.',
        hi: 'दुकान बंद करते समय 2 मिनट की जाँच से पूरा हिसाब सही रहता है।'
      },
      steps: {
        en: [
          'Match Collected Today with your cash box and UPI app.',
          'Check Low Stock Alerts before tomorrow morning orders.',
          'Send 2 polite reminders for older pending balances.'
        ],
        hinglish: [
          'Collected Today ko cash box aur UPI app se match karein.',
          'Kal subah ke order se pehle Low Stock Alerts dekh lein.',
          'Purane baki ke liye 2 polite WhatsApp reminders bhej dein.'
        ],
        hi: [
          'आज की कुल वसूली को कैश बॉक्स और UPI ऐप से मिलाएँ।',
          'सुबह के ऑर्डर से पहले कम-स्टॉक अलर्ट देख लें।',
          'पुराने बकाया पर 2 विनम्र रिमाइंडर भेज दें।'
        ]
      },
      tips: {
        en: ['Two calm minutes every evening prevent month-end stress.'],
        hinglish: ['Roz ke 2 minute mahine ke end ki tension khatam karte hain.'],
        hi: ['रोज़ के 2 मिनट महीने के अंत की झंझट खत्म करते हैं।']
      }
    },
    {
      id: 'troubleshooting',
      icon: '🛠️',
      title: {
        en: 'Help & Privacy',
        hinglish: 'Madad aur Privacy',
        hi: 'मदद और गोपनीयता'
      },
      summary: {
        en: 'Fix common mic issues and understand how your shop data stays safe.',
        hinglish: 'Mic ki problem fix karein aur jaanein ki aapka data kaise safe hai.',
        hi: 'माइक की समस्या हल करें और जानें आपका डेटा कैसे सुरक्षित है।'
      },
      steps: {
        en: [
          'If the mic is blocked, tap the browser lock icon and allow Microphone.',
          'Chrome and Edge give the clearest voice recognition on desktop and phone.',
          'All shop data stays stored locally on your own device.'
        ],
        hinglish: [
          'Agar mic block ho, to browser ke lock icon se Microphone allow karein.',
          'Best voice result ke liye Chrome ya Edge browser use karein.',
          'Aapka saara shop data aapke apne device par local save rehta hai.'
        ],
        hi: [
          'माइक ब्लॉक हो तो ब्राउज़र के लॉक आइकन से अनुमति दें।',
          'बेहतर वॉइस पहचान के लिए Chrome या Edge का उपयोग करें।',
          'आपकी दुकान का सारा डेटा केवल आपके डिवाइस में रहता है।'
        ]
      },
      tips: {
        en: ['If a PDF popup is blocked, BolKhata downloads a print-ready file instead.'],
        hinglish: ['Popup block hone par BolKhata print-ready file download kar deta hai.'],
        hi: ['पॉपअप ब्लॉक होने पर BolKhata प्रिंट-तैयार फ़ाइल डाउनलोड कर देता है।']
      }
    }
  ];

  return {
    VERSION: '5.0.0',
    emptySeed: emptySeed,
    seed: seed,
    CSV_TEMPLATES: CSV_TEMPLATES,
    parseCsvImport: parseCsvImport,
    DEMO_CHIPS: DEMO_CHIPS,
    DEMO_CHIPS_BY_LANG: DEMO_CHIPS_BY_LANG,
    SOP_SECTIONS: SOP_SECTIONS
  };
});
