/* BolKhata P2 — Hinglish / Hindi / Devanagari Voice & Text Command Parser
 * Zero external dependencies. Attaches window.Parser and supports CommonJS require().
 */
(function (root) {
  'use strict';

  const O = o => Object.assign(Object.create(null), o);

  /* ---- Number dictionary (0..100 + Indian scales + fractions + English) ---- */
  const NUM = O({
    shunya: 0, zero: 0,
    ek: 1, ik: 1, one: 1,
    do: 2, two: 2,
    teen: 3, tin: 3, three: 3,
    chaar: 4, char: 4, four: 4,
    paanch: 5, panch: 5, five: 5,
    chhe: 6, chhah: 6, chha: 6, chheh: 6, che: 6, six: 6,
    saat: 7, sat: 7, seven: 7,
    aath: 8, ath: 8, eight: 8,
    nau: 9, nav: 9, nine: 9,
    das: 10, dus: 10, ten: 10,
    gyarah: 11, gyara: 11, gyaarah: 11, eleven: 11,
    barah: 12, bara: 12, baarah: 12, baara: 12, twelve: 12,
    terah: 13, tera: 13, thirteen: 13,
    chaudah: 14, chauda: 14, chodah: 14, choda: 14, fourteen: 14,
    pandrah: 15, pandra: 15, fifteen: 15,
    solah: 16, sola: 16, sixteen: 16,
    satrah: 17, satra: 17, sattara: 17, seventeen: 17,
    atharah: 18, athara: 18, attharah: 18, atthara: 18, eighteen: 18,
    unnis: 19, unnees: 19, unis: 19, nineteen: 19,
    bees: 20, bis: 20, twenty: 20,
    ikkis: 21, ikkees: 21, ekis: 21, ekkees: 21,
    bais: 22, baais: 22, bayees: 22,
    teis: 23, teyees: 23, teees: 23,
    chaubis: 24, chobis: 24, chaubees: 24, chobees: 24,
    pachis: 25, pachees: 25, pacchis: 25, pachchees: 25,
    chhabbis: 26, chhabis: 26, chabbis: 26, chabbees: 26,
    sattais: 27, satais: 27, sattaees: 27,
    atthais: 28, athais: 28, atthaees: 28,
    untis: 29, untees: 29, unatis: 29,
    tees: 30, tis: 30, thirty: 30,
    ikattis: 31, iktis: 31, iktees: 31, ekattis: 31,
    battis: 32, batis: 32, battees: 32,
    taintis: 33, tentis: 33, taintees: 33, tentees: 33,
    chauntis: 34, chontis: 34, chauntees: 34, chontees: 34,
    paintis: 35, pentis: 35, paintees: 35, pentees: 35,
    chhattis: 36, chhatis: 36, chhattees: 36,
    saintis: 37, sentis: 37, saintees: 37,
    adtis: 38, adatis: 38, adtees: 38, artis: 38, artees: 38,
    untalis: 39, untalees: 39, unatalis: 39,
    chalis: 40, chaalis: 40, chalees: 40, forty: 40,
    iktalis: 41, ikatalis: 41, iktalees: 41,
    bayalis: 42, byalis: 42, bayalees: 42,
    taintalis: 43, tentalis: 43, taintalees: 43,
    chawalis: 44, chavalis: 44, chauvalis: 44, chauwalis: 44,
    paintalis: 45, pentalis: 45, paintalees: 45,
    chhiyalis: 46, chiyalis: 46, chhiyalees: 46,
    saintalis: 47, sentalis: 47, saintalees: 47,
    adtalis: 48, adatalis: 48, artalis: 48, artalees: 48,
    unchas: 49, unchaas: 49,
    pachas: 50, pachaas: 50, fifty: 50,
    ikkyavan: 51, ikyavan: 51, ikavan: 51, ekyavan: 51,
    bavan: 52, baavan: 52, bawan: 52,
    tirpan: 53, trepan: 53,
    chauvan: 54, chauwan: 54, chavan: 54,
    pachpan: 55, pachpaan: 55,
    chhappan: 56, chappan: 56,
    sattavan: 57, satavan: 57,
    atthavan: 58, athavan: 58,
    unsath: 59, unsaath: 59,
    saath: 60, sath: 60, sixty: 60,
    iksath: 61, eksaath: 61,
    basath: 62, baasath: 62,
    tirsath: 63, tresath: 63,
    chausath: 64, chonsath: 64,
    painsath: 65, pensath: 65,
    chhiyasath: 66, chiyasath: 66,
    sarsath: 67, sadsath: 67, satsath: 67,
    arsath: 68, adsath: 68,
    unhattar: 69, unahattar: 69,
    sattar: 70, satar: 70, seventy: 70,
    ikhattar: 71, ekhattar: 71,
    bahattar: 72,
    tihattar: 73,
    chauhattar: 74,
    pachhattar: 75, pachattar: 75, pichhattar: 75,
    chhihattar: 76, chihattar: 76,
    sathattar: 77, satattar: 77, satthattar: 77,
    athattar: 78, atthattar: 78,
    unasi: 79, unaasi: 79, unnyasi: 79,
    assi: 80, assee: 80, eighty: 80,
    ikyasi: 81, ikyaasi: 81, ikasi: 81,
    bayasi: 82, bayaasi: 82, byasi: 82,
    tirasi: 83, tiraasi: 83,
    chaurasi: 84, chauraasi: 84, chorasi: 84,
    pachasi: 85, pachaasi: 85, pichasi: 85,
    chhiyasi: 86, chhiyaasi: 86, chiyasi: 86,
    satasi: 87, sataasi: 87, sattasi: 87,
    athasi: 88, athaasi: 88, atthasi: 88,
    navasi: 89, navaasi: 89,
    nabbe: 90, nabey: 90, ninety: 90,
    ikyanbe: 91, ikyanve: 91, ekanbe: 91, ekanve: 91, ikanbe: 91,
    banbe: 92, baanbe: 92, banve: 92, bayanbe: 92,
    tiranbe: 93, tiraanbe: 93, tiranve: 93,
    chauranbe: 94, chauranve: 94, choranbe: 94,
    pachanbe: 95, pachaanbe: 95, pachanve: 95, pichanbe: 95,
    chhiyanbe: 96, chhiyaanbe: 96, chhiyanve: 96, chiyanbe: 96,
    sattanbe: 97, satanbe: 97, sattanve: 97,
    atthanbe: 98, athanbe: 98, atthanve: 98,
    ninyanbe: 99, ninyanve: 99, ninnanbe: 99, nananbe: 99,
    sau: 100, so: 100, sao: 100, hundred: 100,
    hazaar: 1000, hajar: 1000, hajaar: 1000, thousand: 1000,
    lakh: 100000, lac: 100000, lakhs: 100000,
    karod: 10000000, crore: 10000000, karor: 10000000,
    /* Fractions (standalone defaults) */
    aadha: 0.5, adha: 0.5, aadhi: 0.5, aadhe: 0.5, aadh: 0.5, half: 0.5,
    pav: 0.25, paav: 0.25, pau: 0.25, quarter: 0.25,
    sawa: 1.25, sava: 1.25,
    dedh: 1.5, derh: 1.5, deedh: 1.5,
    dhai: 2.5, dhaai: 2.5, adhai: 2.5, adhaai: 2.5
  });

  const SCALES = O({
    sau: 100, so: 100, sao: 100, hundred: 100,
    hazaar: 1000, hajar: 1000, hajaar: 1000, thousand: 1000,
    lakh: 100000, lac: 100000, lakhs: 100000,
    karod: 10000000, crore: 10000000, karor: 10000000
  });

  const FRAC_PREFIX = O({
    paune: -0.25, pauna: -0.25, pone: -0.25, pona: -0.25,
    sadhe: 0.5, saadhe: 0.5, sade: 0.5, saade: 0.5, sadey: 0.5,
    sava: 0.25, sawa: 0.25
  });

  const isScale = w => w in SCALES;
  const scaleVal = w => SCALES[w] || 0;

  /* ---- Units (normalized to canonical storage unit + multiplier) ---- */
  const UNIT = O({
    kilo: ['kg', 1], kilos: ['kg', 1], kg: ['kg', 1], kgs: ['kg', 1],
    kilogram: ['kg', 1], kilograms: ['kg', 1],
    gram: ['kg', 0.001], grams: ['kg', 0.001], gm: ['kg', 0.001],
    gms: ['kg', 0.001], g: ['kg', 0.001], grm: ['kg', 0.001],
    quintal: ['kg', 100], kwintal: ['kg', 100],
    litre: ['litre', 1], litres: ['litre', 1], liter: ['litre', 1],
    liters: ['litre', 1], ltr: ['litre', 1], ltrs: ['litre', 1],
    lt: ['litre', 1], l: ['litre', 1],
    ml: ['litre', 0.001], millilitre: ['litre', 0.001],
    milliliter: ['litre', 0.001], millilitres: ['litre', 0.001],
    milliliters: ['litre', 0.001],
    packet: ['packet', 1], packets: ['packet', 1], pkt: ['packet', 1],
    pkts: ['packet', 1], paket: ['packet', 1], paiket: ['packet', 1],
    packit: ['packet', 1], pack: ['packet', 1], packs: ['packet', 1],
    pouch: ['packet', 1], pouches: ['packet', 1], thaili: ['packet', 1],
    peti: ['packet', 1], carton: ['packet', 1], box: ['packet', 1],
    boxes: ['packet', 1], dabba: ['packet', 1], dibba: ['packet', 1],
    darjan: ['pcs', 12], darzan: ['pcs', 12], dozen: ['pcs', 12],
    dozens: ['pcs', 12], dz: ['pcs', 12], dzn: ['pcs', 12],
    pc: ['pcs', 1], pcs: ['pcs', 1], piece: ['pcs', 1], pieces: ['pcs', 1],
    nag: ['pcs', 1], unit: ['pcs', 1], units: ['pcs', 1],
    bottle: ['bottle', 1], bottles: ['bottle', 1], btl: ['bottle', 1],
    bag: ['bag', 1], bags: ['bag', 1], bori: ['bag', 1], katta: ['bag', 1]
  });

  const CUR = new Set([
    'rupaye', 'rupees', 'rupee', 'rupay', 'rupaiye', 'rupye', 'rupe', 'rupey',
    'rupya', 'rupaya', 'rupaiyya', 'rs', 'inr', 'paisa', 'paise', 'bux', 'bucks'
  ]);

  /* Pronouns that explicitly allow carrying previous customer context */
  const PRONOUNS = new Set([
    'uska', 'uske', 'uski', 'usko', 'usne', 'usi',
    'unka', 'unke', 'unki', 'unko', 'unhone', 'unhi',
    'iska', 'iske', 'iski', 'isko', 'isne',
    'he', 'she', 'him', 'her', 'his', 'same'
  ]);

  /* Stopwords stripped when extracting customer/item names */
  const KW = new Set((
    'udhaar udhar udhari likho likh likhiye likhdo add baki baaki bakaya khata khate ' +
    'account acct de diya diye liya liye jama vasool wasool vasooli paid pay payment ' +
    'bhar bhara clear settle settled wapas vapas chuka chukaya chukta kam minus ' +
    'nikal nikalo nikaldo bech becha beche becho sold deduct subtract remove ghata ghatao hata hatao ' +
    'stock inventory godown maal se aaya aayi aaye restock inward outward hisaab hisab ' +
    'balance statement history ledger total kitna kitne kitni batao dikhao dikha ' +
    'reminder remind bhej bhejo bhejdo bhejna whatsapp msg message bill receipt notify send ' +
    'mark due record received receive collect collected show check view put move take out owe owes used ' +
    'mein me mai ke ka ki ko ne par pe ho hua hui hue hai hain tha the thi to into onto in from for ' +
    'of on at by with the a an my mera mere meri apna apne apni kar karo kiye kiya kare kardo karde ' +
    'kijiye kariye dijiye dal daal dalo daalo rakh rakho jod jodo mila mile mili mil ' +
    'gaya gayi gaye aa badha badhao increase plus naya nayi naye new customer grahak party ' +
    'saaman saman item items cheez rupaye rupees rupee rupay rupaiye rupya rupaya rupye rupe rupey ' +
    'rs inr paisa paise please pls plz zara jara bhaiya bhai ji sir madam wala wali wale ' +
    'ek abhi aaj kal parso cash upi gpay phonepe paytm online chahiye credit debit ' +
    'iska iske iski isko isne uska uske uski usko usne usi unka unke unki unko unhone unhi ' +
    'he she him her his same'
  ).split(' '));

  /* ---- Intent rules (immutable, carefully ordered for disambiguation) ---- */
  const INT = Object.freeze([
    /* 1. Reminders / WhatsApp bill requests */
    ['send_reminder', /\b(?:reminder|remind|whatsapp|notify)\b|\b(?:bill|message|msg|reminder)\s+(?:bhej|bhejo|bhejdo|bhejna|send|karo|kar|dalo|daalo)\b|\bsend\s+(?:a\s+)?(?:bill|reminder|message|msg|whatsapp)\b|\byaad\s+dila/],

    /* 2. Account history / balance lookup (NOT bare "200 rupaye baki hai") */
    ['check_history', /\b(?:hisaab|hisab|balance|statement|history|ledger|kitna|kitne|kitni|batao|dikhao|dikha|show|check|view)\b/],

    /* 3. Explicit stock IN (must run BEFORE generic /\badd\b/ and before payment!) */
    ['add_stock', /\bstock\s+(?:me|mein|m|mai)?\s*(?:add|dal|daal|dalo|daalo|rakh|rakho|jod|jodo|bhar|bhara|bhardo|chada|chadha|badha|badhao|plus|increase)\b|\b(?:add|put|move|dal|daal|dalo|daalo|rakh|rakho|jod|jodo|bhar|bhara)\b(?:\s+[\p{L}\p{N}.\-]+){0,6}\s+(?:to|in|into)\s+stock\b|\b(?:add|restock|inward)\s+stock\b|\bstock\s+add\b|\b(?:restock|inward|mangwaya|khareeda|kharida|bhara)\b|\bgodown\s+(?:me|mein)\b|\binventory\s+(?:me|mein)?\s*(?:add|dal|daal|update)\b/u],

    /* 4. Explicit stock OUT (must run BEFORE generic "diya" because of "bech diya"!) */
    ['deduct_stock', /\bstock\s+(?:me|mein)?\s*se\b|\bstock\s+(?:kam|minus|ghata|ghatao|hata|hatao|nikal|nikalo|deduct|remove|subtract)\b|\b(?:kam|minus|nikal|nikalo|nikaldo|bech|becha|beche|becho|sold|deduct|remove|subtract|take\s+out|ghata|ghatao|hata|hatao|use\s+hua)\b/],

    /* 5. Explicit payment reversal/settlement phrase ("wapas de diya") before generic "de diya" */
    ['record_payment', /\bwapas\s+(?:de\s+diya|de\s+diye|diya|diye|mila|mile|kiya|kiye|kar|karo|aaya|aaye)\b|\b(?:jama|vasool|wasool|vasooli|paid|pay|payment|record\s+payment|pay\s+kiya|chukta|chukaya|chuka\s+diya|settle|settled|clear|receipt|received|collected)\b|\b(?:cash|upi|gpay|phonepe|paytm|online)\s+(?:de\s+)?(?:diya|diye|kiya|kiye|mila|mile|paid|aaya|aaye)\b/],

    /* 6. Explicit UDHAAR / CREDIT / DUE BEFORE generic "diya" (fixes "udhaar diya" -> record_payment!) */
    ['add_udhaar', /\b(?:udhaar|udhar|udhari|credit|due|owes?)\b|\bde\s+diya\b|\b(?:mere\s+)?khat[ae]\s+(?:me|mein|m|mai)\b|\b(?:baki|baaki|bakaya)\b|\b(?:likho|likh|likhiye|likhdo|chada|chadha)\b|\b(?:add|jod|jodo)\b|\bdebit\b/],

    /* 7. Generic payment verbs (only reached if NOT udhaar / NOT stock / NOT reminder) */
    ['record_payment', /\b(?:diya|diye|bhar|bhardo|wapas|vapas|mil\s+gaya|mil\s+gaye|mila|mile)\b/],

    /* 8. Ambiguous arrival ("aa gaya" / "aaya" -> stock unless money context handled below) */
    ['add_stock', /\b(?:aaya|aayi|aaye|aa\s+gaya|aa\s+gayi|aa\s+gaye)\b/]
  ]);

  /* ---- Devanagari loanwords + accurate transliteration (incl. nukta, ऋ, ॅ, ळ) ---- */
  const DEV_WORDS = [
    ['मिलीलीटर', 'ml'], ['किलोग्राम', 'kilogram'], ['व्हाट्सऐप', 'whatsapp'],
    ['व्हाट्सएप', 'whatsapp'], ['वॉट्सऐप', 'whatsapp'], ['वाट्सएप', 'whatsapp'],
    ['रिमाइंडर', 'reminder'], ['स्टेटमेंट', 'statement'], ['इन्वेंटरी', 'inventory'],
    ['कस्टमर', 'customer'], ['अकाउंट', 'account'], ['बैलेंस', 'balance'],
    ['बेलेंस', 'balance'], ['रीस्टॉक', 'restock'], ['डिडक्ट', 'deduct'],
    ['माइनस', 'minus'], ['पेमेंट', 'payment'], ['ऑनलाइन', 'online'],
    ['यूपीआई', 'upi'], ['बिस्कुट', 'biscuit'], ['बिस्किट', 'biscuit'],
    ['पैकेट', 'packet'], ['पैकिट', 'packet'], ['पेकेट', 'packet'],
    ['स्टॉक', 'stock'], ['स्टोक', 'stock'], ['क्लियर', 'clear'],
    ['मैसेज', 'message'], ['संदेश', 'message'], ['दर्ज़न', 'darjan'],
    ['दर्जन', 'darjan'], ['रुपये', 'rupaye'], ['रुपए', 'rupaye'],
    ['रुपया', 'rupaya'], ['रुपै', 'rupaye'], ['उधारी', 'udhari'],
    ['उधार', 'udhaar'], ['वसूली', 'vasooli'], ['वसूल', 'vasool'],
    ['बक़ाया', 'baki'], ['बकाया', 'baki'], ['बाक़ी', 'baki'], ['बाकी', 'baki'],
    ['हिसाब', 'hisaab'], ['खाता', 'khata'], ['खाते', 'khata'],
    ['ग्राहक', 'grahak'], ['सामान', 'saman'], ['किलो', 'kilo'],
    ['ग्राम', 'gram'], ['लीटर', 'litre'], ['लिटर', 'litre'],
    ['मिली', 'ml'], ['बोतल', 'bottle'], ['पाउच', 'pouch'],
    ['थैली', 'packet'], ['पेटी', 'peti'], ['बोरी', 'bag'], ['कट्टा', 'bag'],
    ['डब्बा', 'box'], ['डिब्बा', 'box'], ['पीस', 'pcs'], ['नग', 'pcs'],
    ['पैसे', 'paise'], ['पैसा', 'paisa'], ['सेटल', 'settle'], ['कैश', 'cash'],
    ['पेड', 'paid'], ['बिल', 'bill'], ['ऐड', 'add'], ['एड', 'add'],
    ['जमा', 'jama'], ['आधा', 'aadha'], ['आधी', 'aadha'], ['आधे', 'aadha'],
    ['पौने', 'paune'], ['पौना', 'paune'], ['साढ़े', 'sadhe'], ['साढे', 'sadhe'],
    ['सवा', 'sava'], ['डेढ़', 'dedh'], ['डेढ', 'dedh'], ['ढाई', 'dhai'], ['पाव', 'pav'],
    ['दूध', 'doodh'], ['चीनी', 'cheeni'], ['शक्कर', 'cheeni'],
    ['चावल', 'chawal'], ['आटा', 'atta'], ['तेल', 'tel'],
    ['नमक', 'namak'], ['चाय', 'chai'], ['पत्ती', 'patti'], ['दाल', 'dal'],
    ['रमेश', 'ramesh'], ['सुरेश', 'suresh'], ['सुनीता', 'sunita'],
    ['प्रिया', 'priya'], ['इमरान', 'imran'], ['शर्मा', 'sharma'],
    ['यादव', 'yadav'], ['पाटिल', 'patil'], ['देवी', 'devi'],
    ['नायर', 'nair'], ['शेख', 'shaikh'], ['गुप्ता', 'gupta'],
    ['भेजो', 'bhejo'], ['भेज', 'bhej'], ['दिखाओ', 'dikhao'], ['बताओ', 'batao'],
    ['कितना', 'kitna'], ['कितने', 'kitne'], ['कितनी', 'kitni'],
    ['लिखो', 'likho'], ['लिखिए', 'likhiye'], ['लिख', 'likh'],
    ['दीजिए', 'dijiye'], ['कीजिए', 'kijiye'], ['करो', 'karo'],
    ['किया', 'kiya'], ['किये', 'kiye'], ['किए', 'kiye'],
    ['दिया', 'diya'], ['दिये', 'diye'], ['दिए', 'diye'],
    ['लिया', 'liya'], ['लिये', 'liye'], ['लिए', 'liye'],
    ['बेचा', 'becha'], ['निकालो', 'nikalo'], ['निकाल', 'nikal'],
    ['डालो', 'dalo'], ['डाल', 'dal'], ['कम', 'kam'],
    ['वापस', 'wapas'], ['भरा', 'bhara'], ['भर', 'bhar'],
    ['आया', 'aaya'], ['आयी', 'aayi'], ['आई', 'aayi'], ['आये', 'aaye'], ['आए', 'aaye'],
    ['गया', 'gaya'], ['गयी', 'gayi'], ['गई', 'gayi'], ['गये', 'gaye'], ['गए', 'gaye'],
    ['और', 'aur'], ['तथा', 'tatha'], ['एवं', 'evam'], ['फिर', 'phir'],
    ['नया', 'naya'], ['नयी', 'nayi'], ['नई', 'nayi'], ['नये', 'naye'], ['नए', 'naye'],
    ['मेरा', 'mera'], ['मेरे', 'mere'], ['मेरी', 'meri'],
    ['में', 'mein'], ['से', 'se'], ['को', 'ko'], ['का', 'ka'],
    ['की', 'ki'], ['के', 'ke'], ['ने', 'ne'], ['है', 'hai'], ['हैं', 'hain'],
    ['ज़्यादा', 'zyada'], ['ज्यादा', 'zyada'],
    ['हज़ार', 'hazaar'], ['हजार', 'hazaar'], ['लाख', 'lakh'], ['सौ', 'sau'],
    ['करोड़', 'karod'], ['करोड', 'karod'],
    ['पचहत्तर', 'pachhattar'], ['पच्चीस', 'pachis'], ['अट्ठाइस', 'atthais'],
    ['अठाईस', 'atthais'], ['सत्ताईस', 'sattais'], ['छब्बीस', 'chhabbis'],
    ['चौबीस', 'chaubis'], ['तेईस', 'teis'], ['बाईस', 'bais'], ['इक्कीस', 'ikkis'],
    ['उन्तीस', 'untis'], ['उनतीस', 'untis'], ['पैंतीस', 'paintis'], ['पैंतालीस', 'paintalis'],
    ['उन्नीस', 'unnis'], ['अठारह', 'atharah'], ['सत्रह', 'satrah'], ['सोलह', 'solah'],
    ['पंद्रह', 'pandrah'], ['चौदह', 'chaudah'], ['तेरह', 'terah'], ['बारह', 'barah'],
    ['ग्यारह', 'gyarah'], ['नब्बे', 'nabbe'], ['अस्सी', 'assi'], ['सत्तर', 'sattar'],
    ['साठ', 'saath'], ['पचास', 'pachas'], ['चालीस', 'chalis'], ['तीस', 'tees'],
    ['बीस', 'bees'], ['दस', 'das'], ['नौ', 'nau'], ['आठ', 'aath'], ['सात', 'saat'],
    ['छः', 'chhe'], ['छह', 'chhe'], ['छे', 'chhe'], ['पाँच', 'paanch'], ['पांच', 'paanch'],
    ['चार', 'chaar'], ['तीन', 'teen'], ['दो', 'do'], ['एक', 'ek'],
    ['शून्य', 'zero']
  ];

  /* Pre-compile exact Devanagari dictionary replacement (boundary-safe for Devanagari) */
  const DEV_DICT = new Map(DEV_WORDS.map(([k, v]) => [k.normalize('NFC'), v]));
  /* Also build canonical keys with nukta stripped ONLY when unambiguous? No, match exact + nukta-decomposed via NFC. */

  const DC = {
    'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
    'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
    'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
    'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
    'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm',
    'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'ळ': 'l',
    'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
    /* Precomposed nukta consonants */
    '\u0958': 'q',  /* क़ */
    '\u0959': 'kh', /* ख़ */
    '\u095A': 'g',  /* ग़ */
    '\u095B': 'z',  /* ज़ */
    '\u095C': 'r',  /* ड़ */
    '\u095D': 'rh', /* ढ़ */
    '\u095E': 'f',  /* फ़ */
    '\u095F': 'y',  /* य़ */
    '\u0929': 'n',  /* ऩ */
    '\u0931': 'r',  /* ऱ */
    '\u0934': 'l'   /* ऴ */
  };
  /* Nukta combining overrides when base + \u093C is not precomposed */
  const NUKTA = {
    'क': 'q', 'ख': 'kh', 'ग': 'g', 'ज': 'z',
    'ड': 'r', 'ढ': 'rh', 'फ': 'f', 'य': 'y',
    'न': 'n', 'र': 'r', 'ळ': 'l'
  };
  const DV = {
    'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u',
    'ऋ': 'ri', 'ॠ': 'ri', 'ऌ': 'lri',
    'ए': 'e', 'ऐ': 'ai', 'ऍ': 'e', 'ऑ': 'o', 'ओ': 'o', 'औ': 'au'
  };
  const DM = {
    'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u',
    'ृ': 'ri', 'ॄ': 'ri', 'े': 'e', 'ै': 'ai',
    'ॅ': 'e', 'ॉ': 'o', 'ो': 'o', 'ौ': 'au'
  };

  function translitWord(w) {
    const nfc = w.normalize('NFC');
    if (DEV_DICT.has(nfc)) return DEV_DICT.get(nfc);
    // Also check decomposed form with nukta map lookup just in case
    const chars = Array.from(w);
    let o = '', lc = false;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const next = chars[i + 1];
      if (next === '\u093C' && NUKTA[ch]) {
        o += NUKTA[ch] + 'a';
        lc = true;
        i++; // consume nukta
        continue;
      }
      if (ch === '\u093C') continue;
      if (ch === '\u093D') continue; // avagraha ऽ
      if (ch === '\u0903') { o += 'h'; lc = false; continue; } // visarga ः
      if (DC[ch]) { o += DC[ch] + 'a'; lc = true; }
      else if (DM[ch] !== undefined) {
        if (lc && o.endsWith('a')) o = o.slice(0, -1);
        o += DM[ch];
        lc = false;
      } else if (ch === '्') {
        if (o.endsWith('a')) o = o.slice(0, -1);
        lc = false;
      } else if (DV[ch]) {
        o += DV[ch];
        lc = false;
      } else if (ch === 'ं' || ch === 'ँ') {
        o += 'n';
        lc = false;
      }
    }
    return lc && o.endsWith('a') ? o.slice(0, -1) : o;
  }

  function dev(s) {
    return String(s || '')
      .normalize('NFC')
      .replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)))
      .replace(/रु\.?\s*(?=\d)/g, 'rupaye ')
      .replace(/[।॥]+/g, ', ')
      .replace(/[\u0900-\u097F]+/g, translitWord);
  }

  /* ---- Normalization & fuzzy similarity ---- */
  function norm(s) {
    return s.toLowerCase()
      .replace(/['’]s\b/g, '')
      .replace(/₹\s*(\d+(?:\.\d+)?)/g, '$1 rupaye ')
      .replace(/\b(\d+(?:\.\d+)?)\s*k\b/g, (_, n) => (parseFloat(n) * 1000) + ' ')
      .replace(/\brs\.?\s*(\d+(?:\.\d+)?)/g, '$1 rupaye ')
      .replace(/\binr\.?\s*(\d+(?:\.\d+)?)/g, '$1 rupaye ')
      .replace(/(\d+(?:\.\d+)?)\s*(kg|kgs|kilo|kilos|gm|gms|g|gram|grams|ml|ltr|ltrs|l|rs|packets?|pkts?|pkt|pcs?|pc|dozen|darjan|bottle|btl)\b/g, '$1 $2 ')
      .replace(/(\d),(?=\d{3}\b)/g, '$1') // 1,500 -> 1500
      .replace(/\.(?!\d)/g, ' ')
      .replace(/[^\p{L}\p{N}.\-\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const cap = s => s.replace(/\b\p{L}/gu, c => c.toUpperCase());

  function lev(a, b) {
    a = String(a || ''); b = String(b || '');
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(
          d[i - 1][j] + 1,
          d[i][j - 1] + 1,
          d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
    }
    return d[a.length][b.length];
  }

  function ph(s) {
    return String(s || '').toLowerCase()
      .replace(/ph/g, 'f')
      .replace(/sh/g, 's')
      .replace(/kh/g, 'k')
      .replace(/bh/g, 'b')
      .replace(/dh/g, 'd')
      .replace(/th/g, 't')
      .replace(/chh/g, 'ch')
      .replace(/z/g, 'j')
      .replace(/q/g, 'k')
      .replace(/w/g, 'v')
      .replace(/oo/g, 'u')
      .replace(/ee/g, 'i')
      .replace(/aa/g, 'a')
      .replace(/[ou]/g, 'u')
      .replace(/(.)\1+/g, '$1')
      .replace(/h$/, '');
  }

  function sim(a, b) {
    const rawA = String(a || '').toLowerCase().replace(/-/g, '');
    const rawB = String(b || '').toLowerCase().replace(/-/g, '');
    if (!rawA || !rawB) return 0;
    if (rawA === rawB) return 1;
    const pa = ph(rawA), pb = ph(rawB);
    if (pa === pb) return 0.96;
    const rawSim = 1 - lev(rawA, rawB) / Math.max(rawA.length, rawB.length, 1);
    const phSim = 1 - lev(pa, pb) / Math.max(pa.length, pb.length, 1);
    return Math.max(rawSim, phSim);
  }

  /* ---- Number parsing with full Indian compounding & fractional prefixes ---- */
  function atomVal(tk, i) {
    const w = tk[i];
    if (w == null) return null;
    // Contextual guard: "ke saath" means "with", not 60
    if (w === 'saath' && tk[i - 1] === 'ke') return null;
    // Contextual guard: "tera" means "your" and "bara" means "big" unless clearly numeric
    if (w === 'tera' || w === 'bara') {
      const nx = tk[i + 1], pv = tk[i - 1];
      const looksNum = (nx && (CUR.has(nx) || nx in UNIT || isScale(nx))) || (pv && isScale(pv));
      if (!looksNum) return null;
    }
    if (/^\d+(?:\.\d+)?$/.test(w)) return parseFloat(w);
    if (w in NUM) return NUM[w];
    return null;
  }

  /**
   * Parses a single atomic number (possibly fractional prefix + integer, e.g.
   * "paune do" = 1.75, "sadhe teen" = 3.5, "sava do" = 2.25, "teen pav" = 0.75)
   * starting at index `i`. Returns { v, j } or null.
   */
  function parseBase(tk, i) {
    const w = tk[i];
    if (w == null) return null;

    // Fractional prefix: paune / sadhe / sava / sawa
    if (w in FRAC_PREFIX) {
      const delta = FRAC_PREFIX[w];
      const nx = tk[i + 1];
      // e.g. "paune sau" = 75, "sava sau" = 125, "paune hazaar" = 750, "sadhe sau" = 150
      if (nx && isScale(nx)) {
        const base = 1 + delta;
        return { v: base * scaleVal(nx), j: i + 1, scaled: scaleVal(nx) };
      }
      const nv = atomVal(tk, i + 1);
      if (nv != null && !isScale(nx) && nv >= 1) {
        return { v: +(nv + delta).toFixed(4), j: i + 1, scaled: 0 };
      }
      // Standalone "sava" / "sawa" (e.g. "sava kilo" = 1.25 kg)
      if (w === 'sava' || w === 'sawa') return { v: 1.25, j: i, scaled: 0 };
      // Standalone "paune" / "pauna" (e.g. "pauna kilo" = 0.75 kg)
      if (w === 'pauna' || w === 'paune') return { v: 0.75, j: i, scaled: 0 };
      return null;
    }

    const v = atomVal(tk, i);
    if (v == null) return null;

    // Handle "teen pav" = 0.75, "do pav" = 0.5, "ek pav" = 0.25
    if (v >= 1 && v <= 4 && (tk[i + 1] === 'pav' || tk[i + 1] === 'paav')) {
      return { v: +(v * 0.25).toFixed(4), j: i + 1, scaled: 0 };
    }

    // Handle standalone "aadha darjan" / "dedh darjan" etc. in unit phase (just return v)
    if (isScale(w)) {
      return { v: scaleVal(w), j: i, scaled: scaleVal(w) };
    }

    return { v, j: i, scaled: 0 };
  }

  /**
   * Extracts compounded number groups from tokens.
   * Examples:
   *   "ek hazaar paanch sau" -> [{ v: 1500, i: 0, j: 3 }]
   *   "do hazaar teen sau pachees" -> [{ v: 2325, ... }]
   *   "paune do hazaar" -> [{ v: 1750, ... }]
   *   "dedh hazaar" -> [{ v: 1500, ... }]
   *   "dhai sau" -> [{ v: 250, ... }]
   *   "sava sau" -> [{ v: 125, ... }]
   *   "sadhe teen" -> [{ v: 3.5, ... }]
   *   "200 2 packet" -> [{ v: 200 }, { v: 2 }] (does NOT merge across unit)
   */
  function nums(tk) {
    const out = [];
    for (let i = 0; i < tk.length; i++) {
      const start = parseBase(tk, i);
      if (!start) continue;

      let total = 0;
      let chunk = start.v;
      let j = start.j;
      let lastScale = start.scaled || 0;

      // If start was already a bare scale word like "hazaar" or "sau"
      if (lastScale > 0) {
        total = chunk;
        chunk = 0;
      }

      while (j + 1 < tk.length) {
        const nw = tk[j + 1];

        // Case A: next token is a scale word (e.g. "ek" + "hazaar", "paanch" + "sau", "dedh" + "hazaar", "dhai" + "sau")
        if (isScale(nw)) {
          const sv = scaleVal(nw);
          if (chunk > 0 && (lastScale === 0 || sv < lastScale)) {
            total += chunk * sv;
            chunk = 0;
            lastScale = sv;
            j++;
            continue;
          }
          if (chunk === 0 && lastScale > 0 && sv < lastScale) {
            total += sv;
            lastScale = sv;
            j++;
            continue;
          }
          break;
        }

        // Case B: we already saw a scale word (e.g. 1000), check if a smaller trailing group follows
        // (e.g. "... paanch sau" or "... pachees" or "... 500")
        if (lastScale > 0) {
          const nxt = parseBase(tk, j + 1);
          if (!nxt) break;

          // Peek ahead: if next token after nxt is a scale smaller than lastScale (e.g. "ek hazaar [paanch sau]")
          const afterWord = tk[nxt.j + 1];
          if (afterWord && isScale(afterWord)) {
            const nextScale = scaleVal(afterWord);
            if (nextScale < lastScale && !nxt.scaled) {
              total += nxt.v * nextScale;
              lastScale = nextScale;
              j = nxt.j + 1;
              continue;
            }
            break;
          }

          // Do not merge if next number is bound directly to a UNIT word (e.g. "100 2 packet doodh")
          if (afterWord && afterWord in UNIT) break;

          // Merge if nxt is a pre-scaled fractional ("sava sau", "paune sau") smaller than lastScale
          if (nxt.scaled > 0 && nxt.scaled < lastScale) {
            total += nxt.v;
            lastScale = nxt.scaled;
            j = nxt.j;
            continue;
          }

          // Merge trailing smaller number (e.g. "ek hazaar [500]", "do sau [pachees]")
          if (!nxt.scaled && nxt.v > 0 && nxt.v < lastScale) {
            total += nxt.v;
            j = nxt.j;
            // After adding a sub-100 remainder, stop merging further numbers
            lastScale = nxt.v >= 100 ? 100 : 1;
            continue;
          }
          break;
        }

        break;
      }

      const finalVal = +(total + chunk).toFixed(4);
      out.push({ v: finalVal, i, j });
      i = j;
    }
    return out;
  }

  /* ---- Entity matchers ---- */
  function matchCust(free, C) {
    if (!C.length || !free.length) return { customers: [], tokens: [], score: 0 };
    let best = 0, res = [], bestToks = new Set();
    for (const c of C) {
      if (!c || !c.name) continue;
      const parts = c.name.toLowerCase().split(/\s+/).filter(Boolean);
      let sc = 0, matchedParts = 0;
      const cToks = [];
      for (const p of parts) {
        let pm = 0, pt = null;
        for (const w of free) {
          if (w.length < 3) continue;
          const s = sim(w, p);
          if (s > pm) { pm = s; pt = w; }
        }
        if (pm >= 0.78) {
          sc += pm;
          matchedParts++;
          if (pt) cToks.push(pt);
        }
      }
      if (!matchedParts) continue;
      // Tie-break gently toward full name matches (e.g. "Ramesh Sharma" beats "Ramesh Yadav" if both spoken)
      const totalScore = sc + (matchedParts === parts.length ? 0.15 : 0);
      if (totalScore > best + 0.005) {
        best = totalScore;
        res = [c];
        bestToks = new Set(cToks);
      } else if (Math.abs(totalScore - best) <= 0.005) {
        res.push(c);
        cToks.forEach(t => bestToks.add(t));
      }
    }
    return { customers: res, tokens: Array.from(bestToks), score: Math.min(1, best) };
  }

  function matchItem(free, I) {
    if (!I.length || !free.length) return null;
    let bestScore = 0, bestItem = null, bestTokens = [];

    for (const it of I) {
      if (!it || !it.name) continue;
      const aliases = Array.isArray(it.al) ? it.al.slice() : [];
      // Also include individual name tokens (stripped of parens) as weak fallback aliases
      const nameWords = it.name.toLowerCase().replace(/[()]/g, ' ').split(/\s+/).filter(w => w.length >= 3);
      const candidates = [...new Set([...aliases.map(a => String(a).toLowerCase()), ...nameWords])];

      let itemMatchedToks = new Set();
      let itemScore = 0;

      // Check multi-word aliases first (e.g. "tata namak", "parle g")
      for (const al of candidates) {
        const aParts = al.split(/[\s-]+/).filter(Boolean);
        if (aParts.length > 1) {
          let hits = 0, sum = 0;
          const toks = [];
          for (const ap of aParts) {
            if (ap.length < 2) continue;
            let pm = 0, pt = null;
            for (const w of free) {
              const s = sim(w, ap);
              if (s > pm) { pm = s; pt = w; }
            }
            if (pm >= 0.8) { hits++; sum += pm; if (pt) toks.push(pt); }
          }
          if (hits >= aParts.length) {
            const sc = (sum / hits) + 0.35 * hits;
            if (sc > itemScore) { itemScore = sc; itemMatchedToks = new Set(toks); }
          }
        }
      }

      // Single-word matches (accumulate all words belonging to this same item, e.g. "tata" + "namak")
      let singleSum = 0, singleHits = 0;
      const singleToks = new Set();
      for (const w of free) {
        if (w.length < 3) continue;
        let wm = 0;
        for (const al of candidates) {
          if (al.includes(' ')) continue;
          const s = sim(w, al);
          if (s > wm) wm = s;
        }
        if (wm >= 0.8) {
          singleSum += wm;
          singleHits++;
          singleToks.add(w);
        }
      }
      if (singleHits > 0) {
        const sc = (singleSum / singleHits) + (singleHits > 1 ? 0.3 * (singleHits - 1) : 0);
        if (sc > itemScore) { itemScore = sc; itemMatchedToks = singleToks; }
      }

      if (itemScore > bestScore) {
        bestScore = itemScore;
        bestItem = it;
        bestTokens = Array.from(itemMatchedToks);
      }
    }

    return bestItem ? { item: bestItem, tokens: bestTokens, score: Math.min(1, bestScore) } : null;
  }

  /* ---- Confidence scoring (0..100 integer for UI context-meter) ---- */
  function scoreConfidence(parsed) {
    if (Array.isArray(parsed)) {
      if (!parsed.length) return 0;
      const sum = parsed.reduce((acc, p) => {
        if (p && typeof p.confidence === 'number') return acc + p.confidence;
        return acc + scoreConfidence(p);
      }, 0);
      return Math.round(sum / parsed.length);
    }
    if (!parsed || typeof parsed !== 'object' || !parsed.intent) return 0;

    const intent = parsed.intent;
    const explicit = parsed._explicitIntent !== false;
    let score = explicit ? 35 : 22;

    if (intent === 'add_udhaar' || intent === 'record_payment') {
      const hasAmt = typeof parsed.amount === 'number' && parsed.amount > 0;
      const custCount = Array.isArray(parsed.customers) ? parsed.customers.length : 0;
      const hasNew = Boolean(parsed.newName);

      if (hasAmt) score += 25;
      if (custCount === 1) score += 30;
      else if (custCount > 1) score += 12;
      else if (hasNew) score += 14;

      if (custCount === 1) {
        const ms = typeof parsed._matchScore === 'number' ? parsed._matchScore : 0.9;
        score += Math.round(ms * 10);
      }
      // Cap when required pieces are missing or ambiguous so UI clearly signals review
      if (!hasAmt) score = Math.min(score, 52);
      else if (custCount > 1) score = Math.min(score, 72);
      else if (custCount === 0 && !hasNew) score = Math.min(score, 50);
    } else if (intent === 'add_stock' || intent === 'deduct_stock') {
      const hasQty = typeof parsed.qty === 'number' && parsed.qty > 0;
      const hasUnit = Boolean(parsed.unit);
      const hasItem = Boolean(parsed.item);
      const hasNew = Boolean(parsed.newItem);

      if (hasQty) score += 25;
      if (hasUnit) score += 5;
      if (hasItem) score += 30;
      else if (hasNew) score += 14;

      if (hasItem) {
        const ms = typeof parsed._matchScore === 'number' ? parsed._matchScore : 0.9;
        score += Math.round(ms * 5);
      }
      if (!hasQty) score = Math.min(score, 52);
      else if (!hasItem && !hasNew) score = Math.min(score, 50);
    } else if (intent === 'check_history' || intent === 'send_reminder') {
      const custCount = Array.isArray(parsed.customers) ? parsed.customers.length : 0;
      if (custCount === 1) score += 55;
      else if (custCount > 1) score += 28;
      else if (parsed.newName) score += 22;

      if (custCount === 1) {
        const ms = typeof parsed._matchScore === 'number' ? parsed._matchScore : 0.9;
        score += Math.round(ms * 10);
      }
      if (custCount > 1) score = Math.min(score, 72);
      else if (custCount === 0 && !parsed.newName) score = Math.min(score, 45);
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /* ---- Helper classification ---- */
  const isMoneyIntent = i => i === 'add_udhaar' || i === 'record_payment';
  const isStockIntent = i => i === 'add_stock' || i === 'deduct_stock';
  const isPersonIntent = i => i === 'check_history' || i === 'send_reminder';

  function detectIntent(s) {
    for (let k = 0; k < INT.length; k++) {
      if (INT[k][1].test(s)) return INT[k][0];
    }
    return null;
  }

  /* ---- Clause splitter (handles Hindi, Hinglish, Devanagari punctuation) ---- */
  function splitClauses(text) {
    return text
      .split(/\s+(?:aur|and|tatha|evam|phir|fir|uske\s+baad)\s+|\s*[,;&\n]+\s*/i)
      .map(c => c.trim())
      .filter(Boolean);
  }

  /* ---- Public Parser API ---- */
  const P = {
    recent: [],
    lev,
    sim,
    scoreConfidence
  };

  P.dup = (key, windowMs = 30000) => {
    const n = Date.now();
    return P.recent.some(r => r.k === key && n - r.t <= windowMs);
  };

  P.mark = key => {
    const n = Date.now();
    // Prune stale entries older than 5 minutes
    P.recent = P.recent.filter(r => n - r.t <= 300000);
    P.recent.push({ k: key, t: n });
  };

  P.clearRecent = () => {
    P.recent.length = 0;
  };

  P.parse = (text, C, I) => {
    const customers = Array.isArray(C) ? C : [];
    const items = Array.isArray(I) ? I : [];
    if (!text || !String(text).trim()) return [];

    const rawOriginal = String(text).trim();
    const transliterated = dev(rawOriginal).replace(/(\d),(?=\d{2,3}(?:\D|$))/g, '$1');
    const rawClauses = splitClauses(transliterated);

    /* ---- Pass 1: Extract raw features per clause ---- */
    const draft = rawClauses.map(raw => {
      const s = norm(raw);
      if (!s) return null;
      const tk = s.split(' ');
      const used = new Set();
      let intent = detectIntent(s);
      const explicitIntent = Boolean(intent);

      let amount = null, qty = null, unit = null, loose = null;
      const numGroups = nums(tk);
      for (const g of numGroups) {
        for (let k = g.i; k <= g.j; k++) used.add(k);
        const nx = tk[g.j + 1];
        if (nx && CUR.has(nx)) {
          amount = amount == null ? g.v : amount;
          used.add(g.j + 1);
        } else if (nx && nx in UNIT) {
          qty = +(g.v * UNIT[nx][1]).toFixed(3);
          unit = UNIT[nx][0];
          used.add(g.j + 1);
        } else if (tk[g.j] === 'pav' || tk[g.j] === 'paav') {
          qty = +(g.v).toFixed(3);
          unit = 'kg';
        } else if (loose == null) {
          loose = g.v;
        }
      }

      // Disambiguate "aa gaya / aaya" when currency is present (e.g. "Ramesh ke 500 rupaye aa gaye" -> payment!)
      if (intent === 'add_stock' && /\b(?:aaya|aayi|aaye|aa\s+gaya|aa\s+gayi|aa\s+gaye)\b/.test(s) && !/\b(?:stock|godown|restock|inventory|inward|bhara)\b/.test(s) && amount != null && qty == null) {
        intent = 'record_payment';
      }

      const hasPronoun = tk.some(w => PRONOUNS.has(w));
      const free = tk.filter((w, i) => !used.has(i) && !KW.has(w) && !(w in UNIT) && !CUR.has(w) && w.length > 1);

      // Probe both item & customer matches before deciding shared intent
      const itemProbe = matchItem(free, items);
      const custProbe = matchCust(free, customers);

      return {
        rawClause: raw,
        s, tk,
        intent,
        explicitIntent,
        amount, qty, unit, loose,
        hasPronoun,
        free,
        itemProbe,
        custProbe
      };
    }).filter(Boolean);

    if (!draft.length) return [];

    /* ---- Pass 2: Share intent across multi-item / multi-party clauses ---- */
    const compatibleWith = (d, targetIntent) => {
      if (!targetIntent) return false;
      if (isStockIntent(targetIntent)) {
        // Stock intent fits clauses with qty/unit or matched item, and NO explicit currency
        return d.amount == null && (d.qty != null || Boolean(d.itemProbe) || (d.loose != null && !d.custProbe.customers.length));
      }
      if (isMoneyIntent(targetIntent)) {
        // Money intent fits clauses with amount, customer, or bare number (not bound to unit/item)
        return d.qty == null && (!d.itemProbe || d.amount != null) && (d.amount != null || d.loose != null || d.custProbe.customers.length > 0 || d.free.length > 0);
      }
      if (isPersonIntent(targetIntent)) {
        return d.amount == null && d.qty == null && (d.custProbe.customers.length > 0 || d.free.length > 0);
      }
      return false;
    };

    // Backward propagation: "2 packet doodh aur aadha kilo cheeni kam karo"
    for (let i = draft.length - 2; i >= 0; i--) {
      if (!draft[i].intent) {
        const nextIntent = draft[i + 1].intent;
        if (nextIntent && compatibleWith(draft[i], nextIntent)) {
          draft[i].intent = nextIntent;
        }
      }
    }

    // Forward propagation: "Ramesh ne 500 rupaye jama kiye aur 200 rupaye" or "kam karo 2 packet doodh aur 1 kilo cheeni"
    for (let i = 1; i < draft.length; i++) {
      if (!draft[i].intent) {
        const prevIntent = draft[i - 1].intent;
        if (prevIntent && compatibleWith(draft[i], prevIntent)) {
          draft[i].intent = prevIntent;
        }
      }
    }

    // Fallback: clause with explicit currency and still no intent -> add_udhaar
    for (const d of draft) {
      if (!d.intent && d.amount != null) d.intent = 'add_udhaar';
    }

    /* ---- Pass 3: Resolve entities, safe customer carry, & build output ---- */
    const out = [];
    let carry = [];
    let carryScore = 0;

    for (const d of draft) {
      if (!d.intent) continue;

      const intent = d.intent;
      const money = isMoneyIntent(intent);
      const stock = isStockIntent(intent);
      const person = isPersonIntent(intent);

      let amount = d.amount;
      let qty = d.qty;
      const unit = d.unit;
      if (money && amount == null && d.loose != null) amount = d.loose;
      if (stock && qty == null && d.loose != null) qty = d.loose;

      let free = d.free.slice();
      let matchedItem = null;
      let matchScore = 0;

      if (stock) {
        matchedItem = d.itemProbe ? d.itemProbe.item : null;
        if (d.itemProbe) {
          const drop = new Set(d.itemProbe.tokens);
          free = free.filter(w => !drop.has(w));
          matchScore = d.itemProbe.score;
        }
      }

      let cust = [];
      let custFree = free.slice();
      if (money || person) {
        const mc = matchCust(custFree, customers);
        cust = mc.customers;
        if (cust.length) {
          const drop = new Set(mc.tokens);
          custFree = custFree.filter(w => !drop.has(w));
          matchScore = mc.score;
          carry = cust;
          carryScore = mc.score;
        } else if (custFree.length === 0 && carry.length > 0) {
          // Safe carry (fixes Bug 6):
          // Only carry previous customer when the clause has NO name of its own,
          // and either explicitly uses a pronoun ("uska hisaab", "usko reminder")
          // or is a bare amount/action continuation ("aur 200 rupaye jama", "aur reminder bhejo").
          if (d.hasPronoun || money || person) {
            cust = carry;
            matchScore = carryScore;
          }
        }
      }

      const newName = (money || person) && !cust.length && custFree.length ? cap(custFree.join(' ')) : '';
      const newItem = stock && !matchedItem && free.length ? cap(free.join(' ')) : '';

      const act = {
        intent,
        amount: money ? amount : null,
        qty: stock ? qty : null,
        unit: stock ? unit : null,
        customers: cust,
        item: matchedItem,
        newName,
        newItem,
        rawClause: d.rawClause,
        confidence: 0,
        _explicitIntent: d.explicitIntent,
        _matchScore: matchScore
      };
      act.confidence = scoreConfidence(act);
      delete act._explicitIntent;
      delete act._matchScore;

      out.push(act);
    }

    return out;
  };

  /* Export for both browser (window.Parser) and Node (module.exports) */
  if (typeof window !== 'undefined') window.Parser = P;
  if (root && root !== (typeof window !== 'undefined' ? window : null)) root.Parser = P;
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
})(typeof globalThis !== 'undefined' ? globalThis : this);
