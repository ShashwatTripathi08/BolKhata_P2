/* BolKhata P2 — Zero-dependency Node test suite for parser.js (and VoiceEngine smoke tests)
 * Run: node tests/parser.test.js
 */
'use strict';

const assert = require('assert');
const Parser = require('../parser.js');
const VoiceEngine = require('../voice.js');

/* Realistic demo customers & items matching BolKhata schema */
const CUSTOMERS = [
  { id: 'c0', name: 'Ramesh Sharma', tag: 'Near Sai Mandir', bal: 840 },
  { id: 'c1', name: 'Ramesh Yadav', tag: 'Auto Stand', bal: 320 },
  { id: 'c2', name: 'Sunita Devi', tag: 'B-Wing 302', bal: 1250 },
  { id: 'c3', name: 'Suresh Patil', tag: 'Chai Tapri', bal: 460 },
  { id: 'c4', name: 'Imran Shaikh', tag: 'Tailor Shop', bal: 190 },
  { id: 'c5', name: 'Priya Nair', tag: 'Green Park', bal: 0 }
];

const ITEMS = [
  { id: 'i0', name: 'Doodh (Milk)', unit: 'packet', stock: 24, low: 5, al: ['doodh', 'milk', 'dudh'] },
  { id: 'i1', name: 'Cheeni (Sugar)', unit: 'kg', stock: 18.5, low: 5, al: ['cheeni', 'chini', 'sugar'] },
  { id: 'i2', name: 'Basmati Chawal (Rice)', unit: 'kg', stock: 32, low: 8, al: ['chawal', 'rice', 'basmati'] },
  { id: 'i3', name: 'Chakki Atta (Flour)', unit: 'kg', stock: 25, low: 8, al: ['atta', 'aata', 'flour', 'chakki'] },
  { id: 'i4', name: 'Sunflower Tel (Oil)', unit: 'litre', stock: 14, low: 4, al: ['tel', 'oil', 'sunflower'] },
  { id: 'i5', name: 'Chai Patti (Tea)', unit: 'packet', stock: 12, low: 3, al: ['chai', 'tea', 'patti'] },
  { id: 'i6', name: 'Tata Salt (Namak)', unit: 'packet', stock: 20, low: 5, al: ['namak', 'salt'] },
  { id: 'i7', name: 'Parle-G Biscuit', unit: 'packet', stock: 35, low: 10, al: ['biscuit', 'parle-g', 'parleg', 'parle'] }
];

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
  }
}

const parse = text => Parser.parse(text, CUSTOMERS, ITEMS);

console.log('\nBolKhata P2 Parser & Voice Engine Tests\n' + '='.repeat(42));

/* ---- Bug 1: udhaar diya vs record_payment ---- */
test('Bug 1: "Ramesh ne 200 rupaye udhaar diya" -> add_udhaar (NOT record_payment)', () => {
  const res = parse('Ramesh ne 200 rupaye udhaar diya');
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 200);
  assert.strictEqual(res[0].customers.length, 2); // Ramesh Sharma & Ramesh Yadav
});

test('Bug 1: "Ramesh Sharma ne 200 rupaye udhaar liya" -> add_udhaar', () => {
  const res = parse('Ramesh Sharma ne 200 rupaye udhaar liya');
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 200);
  assert.strictEqual(res[0].customers[0].name, 'Ramesh Sharma');
});

test('Bug 1: "Priya Nair ne 300 rupaye jama kiye" -> record_payment', () => {
  const res = parse('Priya Nair ne 300 rupaye jama kiye');
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].intent, 'record_payment');
  assert.strictEqual(res[0].amount, 300);
  assert.strictEqual(res[0].customers[0].name, 'Priya Nair');
});

test('Bug 1: "Ramesh Sharma ne 200 rupaye wapas de diya" -> record_payment', () => {
  const res = parse('Ramesh Sharma ne 200 rupaye wapas de diya');
  assert.strictEqual(res[0].intent, 'record_payment');
  assert.strictEqual(res[0].amount, 200);
});

test('Bug 1: "Sunita se 500 rupaye vasool kiye" -> record_payment', () => {
  const res = parse('Sunita se 500 rupaye vasool kiye');
  assert.strictEqual(res[0].intent, 'record_payment');
  assert.strictEqual(res[0].amount, 500);
  assert.strictEqual(res[0].customers[0].name, 'Sunita Devi');
});

test('Bug 1: "Suresh Patil ko 150 rupaye de diya" -> add_udhaar', () => {
  const res = parse('Suresh Patil ko 150 rupaye de diya');
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 150);
  assert.strictEqual(res[0].customers[0].name, 'Suresh Patil');
});

test('Natural Hindi: "Mere khata mein 500 rupaye likh do" -> add_udhaar', () => {
  const res = parse('Mere khata mein 500 rupaye likh do');
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 500);
  assert.strictEqual(res[0].newName, '');
});

test('Payment arrival: "Suresh ke 500 rupaye aa gaye" -> record_payment', () => {
  const res = parse('Suresh ke 500 rupaye aa gaye');
  assert.strictEqual(res[0].intent, 'record_payment');
  assert.strictEqual(res[0].amount, 500);
  assert.strictEqual(res[0].customers[0].name, 'Suresh Patil');
});

/* ---- Bug 2: stock mein add karo ---- */
test('Bug 2: "2 kilo cheeni stock mein add karo" -> add_stock (NOT add_udhaar)', () => {
  const res = parse('2 kilo cheeni stock mein add karo');
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].intent, 'add_stock');
  assert.strictEqual(res[0].qty, 2);
  assert.strictEqual(res[0].unit, 'kg');
  assert.strictEqual(res[0].item.name, 'Cheeni (Sugar)');
  assert.strictEqual(res[0].newName, '');
  assert.strictEqual(res[0].newItem, '');
});

test('Bug 2: "5 packet doodh stock mein dal do" -> add_stock', () => {
  const res = parse('5 packet doodh stock mein dal do');
  assert.strictEqual(res[0].intent, 'add_stock');
  assert.strictEqual(res[0].qty, 5);
  assert.strictEqual(res[0].unit, 'packet');
  assert.strictEqual(res[0].item.name, 'Doodh (Milk)');
});

test('Stock arrival: "10 packet biscuit aa gaya" -> add_stock', () => {
  const res = parse('10 packet biscuit aa gaya');
  assert.strictEqual(res[0].intent, 'add_stock');
  assert.strictEqual(res[0].qty, 10);
  assert.strictEqual(res[0].item.name, 'Parle-G Biscuit');
});

test('Stock out: "2 packet doodh bech diya" -> deduct_stock (NOT record_payment)', () => {
  const res = parse('2 packet doodh bech diya');
  assert.strictEqual(res[0].intent, 'deduct_stock');
  assert.strictEqual(res[0].qty, 2);
  assert.strictEqual(res[0].item.name, 'Doodh (Milk)');
});

/* ---- Bug 3: Multi-clause verb sharing ---- */
test('Bug 3: "2 पैकेट दूध और आधा किलो चीनी कम करो" keeps BOTH items', () => {
  const res = parse('2 पैकेट दूध और आधा किलो चीनी कम करो');
  assert.strictEqual(res.length, 2);
  assert.strictEqual(res[0].intent, 'deduct_stock');
  assert.strictEqual(res[0].qty, 2);
  assert.strictEqual(res[0].unit, 'packet');
  assert.strictEqual(res[0].item.name, 'Doodh (Milk)');
  assert.strictEqual(res[1].intent, 'deduct_stock');
  assert.strictEqual(res[1].qty, 0.5);
  assert.strictEqual(res[1].unit, 'kg');
  assert.strictEqual(res[1].item.name, 'Cheeni (Sugar)');
});

test('Bug 3: "Ramesh Sharma ke 200 rupaye aur Suresh Patil ke 300 rupaye udhaar likho"', () => {
  const res = parse('Ramesh Sharma ke 200 rupaye aur Suresh Patil ke 300 rupaye udhaar likho');
  assert.strictEqual(res.length, 2);
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 200);
  assert.strictEqual(res[0].customers[0].name, 'Ramesh Sharma');
  assert.strictEqual(res[1].intent, 'add_udhaar');
  assert.strictEqual(res[1].amount, 300);
  assert.strictEqual(res[1].customers[0].name, 'Suresh Patil');
});

test('Bug 3 (forward): "kam karo 2 packet doodh aur 1 kilo cheeni"', () => {
  const res = parse('kam karo 2 packet doodh aur 1 kilo cheeni');
  assert.strictEqual(res.length, 2);
  assert.strictEqual(res[0].intent, 'deduct_stock');
  assert.strictEqual(res[1].intent, 'deduct_stock');
  assert.strictEqual(res[0].item.name, 'Doodh (Milk)');
  assert.strictEqual(res[1].item.name, 'Cheeni (Sugar)');
});

test('Mixed multi-intent: "Ramesh Sharma ke 140 rupaye udhaar likho aur 2 packet doodh kam karo"', () => {
  const res = parse('Ramesh Sharma ke 140 rupaye udhaar likho aur 2 packet doodh kam karo');
  assert.strictEqual(res.length, 2);
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 140);
  assert.strictEqual(res[0].customers[0].name, 'Ramesh Sharma');
  assert.strictEqual(res[1].intent, 'deduct_stock');
  assert.strictEqual(res[1].qty, 2);
  assert.strictEqual(res[1].item.name, 'Doodh (Milk)');
  assert.strictEqual(res[1].customers.length, 0);
});

/* ---- Bug 4: Compound Indian numbers ---- */
test('Bug 4: "ek hazaar paanch sau rupaye Ramesh udhaar" -> amount 1500', () => {
  const res = parse('ek hazaar paanch sau rupaye Ramesh udhaar');
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 1500);
});

test('Compound: "do hazaar teen sau pachees rupaye Suresh jama" -> 2325', () => {
  const res = parse('do hazaar teen sau pachees rupaye Suresh jama');
  assert.strictEqual(res[0].amount, 2325);
  assert.strictEqual(res[0].intent, 'record_payment');
});

test('Compound: "das hazaar paanch sau chalis rupaye Sunita udhaar" -> 10540', () => {
  const res = parse('das hazaar paanch sau chalis rupaye Sunita udhaar');
  assert.strictEqual(res[0].amount, 10540);
});

test('Compound: "1,500 rupaye Sunita udhaar likho" -> 1500', () => {
  const res = parse('1,500 rupaye Sunita udhaar likho');
  assert.strictEqual(res[0].amount, 1500);
});

test('Compound: "₹2500 Priya jama kiya" -> 2500', () => {
  const res = parse('₹2500 Priya jama kiya');
  assert.strictEqual(res[0].amount, 2500);
  assert.strictEqual(res[0].intent, 'record_payment');
});

test('Compound: "2.5k Ramesh Sharma udhaar" -> 2500', () => {
  const res = parse('2.5k Ramesh Sharma udhaar');
  assert.strictEqual(res[0].amount, 2500);
});

/* ---- Bug 5: Missing Hindi numbers & fractional prefixes ---- */
test('Bug 5: paune do kilo cheeni kam karo -> 1.75 kg', () => {
  const res = parse('paune do kilo cheeni kam karo');
  assert.strictEqual(res[0].qty, 1.75);
  assert.strictEqual(res[0].unit, 'kg');
});

test('Bug 5: sadhe teen kilo chawal becha -> 3.5 kg', () => {
  const res = parse('sadhe teen kilo chawal becha');
  assert.strictEqual(res[0].qty, 3.5);
  assert.strictEqual(res[0].unit, 'kg');
});

test('Bug 5: sava do litre tel kam karo -> 2.25 litre', () => {
  const res = parse('sava do litre tel kam karo');
  assert.strictEqual(res[0].qty, 2.25);
  assert.strictEqual(res[0].unit, 'litre');
});

test('Bug 5: sava sau rupaye Imran udhaar -> 125', () => {
  const res = parse('sava sau rupaye Imran udhaar');
  assert.strictEqual(res[0].amount, 125);
});

test('Bug 5: dedh hazaar rupaye Sunita jama -> 1500', () => {
  const res = parse('dedh hazaar rupaye Sunita jama');
  assert.strictEqual(res[0].amount, 1500);
});

test('Bug 5: dhai sau rupaye Suresh udhaar -> 250', () => {
  const res = parse('dhai sau rupaye Suresh udhaar');
  assert.strictEqual(res[0].amount, 250);
});

test('Bug 5: paune do hazaar rupaye Priya udhaar -> 1750', () => {
  const res = parse('paune do hazaar rupaye Priya udhaar');
  assert.strictEqual(res[0].amount, 1750);
});

test('Bug 5: teen pav cheeni kam karo -> 0.75 kg', () => {
  const res = parse('teen pav cheeni kam karo');
  assert.strictEqual(res[0].qty, 0.75);
  assert.strictEqual(res[0].unit, 'kg');
});

test('Bug 5: Hindi 13, 14, 16, 17, 18, 21-24, 26-28, 31-39, 99', () => {
  const cases = [
    ['terah', 13], ['chaudah', 14], ['solah', 16], ['satrah', 17], ['atharah', 18],
    ['ikkis', 21], ['bais', 22], ['teis', 23], ['chaubis', 24],
    ['chhabbis', 26], ['sattais', 27], ['atthais', 28],
    ['ikattis', 31], ['battis', 32], ['taintis', 33], ['chauntis', 34], ['paintis', 35],
    ['chhattis', 36], ['saintis', 37], ['adtis', 38], ['untalis', 39],
    ['chappan', 56], ['pachhattar', 75], ['ninyanbe', 99]
  ];
  for (const [word, expected] of cases) {
    const res = parse(`Sunita ${word} rupaye udhaar`);
    assert.strictEqual(res[0].amount, expected, `Expected ${word} = ${expected}, got ${res[0].amount}`);
  }
});

/* ---- Bug 6: Safe customer carry ---- */
test('Bug 6: carry MUST NOT overwrite new customer "Anil Gupta" with previous "Ramesh Sharma"', () => {
  const res = parse('Ramesh Sharma ke 200 rupaye udhaar likho aur Anil Gupta ke 300 rupaye udhaar likho');
  assert.strictEqual(res.length, 2);
  assert.strictEqual(res[0].customers[0].name, 'Ramesh Sharma');
  assert.strictEqual(res[1].customers.length, 0);
  assert.strictEqual(res[1].newName, 'Anil Gupta');
  assert.strictEqual(res[1].amount, 300);
});

test('Bug 6: carry DOES work with pronoun "uska hisaab dikhao"', () => {
  const res = parse('Sunita Devi ke 200 rupaye udhaar likho aur uska hisaab dikhao');
  assert.strictEqual(res.length, 2);
  assert.strictEqual(res[1].intent, 'check_history');
  assert.strictEqual(res[1].customers[0].name, 'Sunita Devi');
});

test('Bug 6: carry DOES work for bare continuation "aur 100 rupaye jama"', () => {
  const res = parse('Imran Shaikh ke 300 rupaye udhaar likho aur 100 rupaye jama');
  assert.strictEqual(res.length, 2);
  assert.strictEqual(res[0].customers[0].name, 'Imran Shaikh');
  assert.strictEqual(res[1].intent, 'record_payment');
  assert.strictEqual(res[1].amount, 100);
  assert.strictEqual(res[1].customers[0].name, 'Imran Shaikh');
});

/* ---- Bug 7: Devanagari nukta, digits, loanwords ---- */
test('Bug 7: Devanagari digits + उधार दिया -> add_udhaar', () => {
  const res = parse('रमेश शर्मा ने २०० रुपये उधार दिया');
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 200);
  assert.strictEqual(res[0].customers[0].name, 'Ramesh Sharma');
});

test('Bug 7: Devanagari stock loanword "५ पैकेट दूध स्टॉक में ऐड करो"', () => {
  const res = parse('५ पैकेट दूध स्टॉक में ऐड करो');
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].intent, 'add_stock');
  assert.strictEqual(res[0].qty, 5);
  assert.strictEqual(res[0].unit, 'packet');
  assert.strictEqual(res[0].item.name, 'Doodh (Milk)');
});

test('Bug 7: Devanagari balance loanword "प्रिया का बैलेंस बताओ"', () => {
  const res = parse('प्रिया का बैलेंस बताओ');
  assert.strictEqual(res[0].intent, 'check_history');
  assert.strictEqual(res[0].customers[0].name, 'Priya Nair');
});

test('Bug 7: Devanagari nukta, ऋ, ॅ, ळ do not drop chars or crash', () => {
  // Verify parsing nukta words produces clean capitalized newName / newItem without stripping
  const res1 = parse('ज़फ़र का 500 रुपये उधार लिखो');
  assert.strictEqual(res1[0].intent, 'add_udhaar');
  assert.strictEqual(res1[0].amount, 500);
  assert.ok(res1[0].newName.toLowerCase().includes('zafar') || res1[0].newName.length >= 4, `Unexpected newName: ${res1[0].newName}`);

  const res2 = parse('ऋषि के अकाउंट में 300 रुपए जमा करो');
  assert.strictEqual(res2[0].intent, 'record_payment');
  assert.strictEqual(res2[0].amount, 300);
  assert.ok(res2[0].newName.toLowerCase().includes('rishi'), `Expected Rishi, got: ${res2[0].newName}`);

  const res3 = parse('कस्टमर बड़ा बाळ का 100 रुपये उधार');
  assert.strictEqual(res3[0].intent, 'add_udhaar');
  assert.ok(res3[0].newName.toLowerCase().includes('bara'), `Expected nukta ड़ -> r in: ${res3[0].newName}`);
  assert.ok(res3[0].newName.toLowerCase().includes('bal'), `Expected ळ -> l in: ${res3[0].newName}`);

  const res4 = parse('2 पैकेट बैंक चाय स्टॉक में ऐड करो');
  assert.strictEqual(res4[0].intent, 'add_stock');
  assert.strictEqual(res4[0].qty, 2);
});

/* ---- send_reminder & check_history ---- */
test('send_reminder: "Ramesh Sharma ko reminder bhejo"', () => {
  const res = parse('Ramesh Sharma ko reminder bhejo');
  assert.strictEqual(res[0].intent, 'send_reminder');
  assert.strictEqual(res[0].customers[0].name, 'Ramesh Sharma');
});

test('send_reminder: "Sunita ka bill WhatsApp karo"', () => {
  const res = parse('Sunita ka bill WhatsApp karo');
  assert.strictEqual(res[0].intent, 'send_reminder');
  assert.strictEqual(res[0].customers[0].name, 'Sunita Devi');
});

test('send_reminder (Devanagari): "इमरान को रिमाइंडर भेजो"', () => {
  const res = parse('इमरान को रिमाइंडर भेजो');
  assert.strictEqual(res[0].intent, 'send_reminder');
  assert.strictEqual(res[0].customers[0].name, 'Imran Shaikh');
});

test('check_history: "Imran Shaikh kitna baki hai"', () => {
  const res = parse('Imran Shaikh kitna baki hai');
  assert.strictEqual(res[0].intent, 'check_history');
  assert.strictEqual(res[0].customers[0].name, 'Imran Shaikh');
});

/* ---- Units conversion ---- */
test('Units: "500 ml tel kam karo" -> 0.5 litre', () => {
  const res = parse('500 ml tel kam karo');
  assert.strictEqual(res[0].qty, 0.5);
  assert.strictEqual(res[0].unit, 'litre');
  assert.strictEqual(res[0].item.name, 'Sunflower Tel (Oil)');
});

test('Units: "250 gram cheeni becha" -> 0.25 kg', () => {
  const res = parse('250 gram cheeni becha');
  assert.strictEqual(res[0].qty, 0.25);
  assert.strictEqual(res[0].unit, 'kg');
  assert.strictEqual(res[0].item.name, 'Cheeni (Sugar)');
});

test('Units: "1 darjan ande stock mein add karo" -> 12 pcs', () => {
  const res = parse('1 darjan ande stock mein add karo');
  assert.strictEqual(res[0].intent, 'add_stock');
  assert.strictEqual(res[0].qty, 12);
  assert.strictEqual(res[0].unit, 'pcs');
  assert.strictEqual(res[0].newItem, 'Ande');
});

/* ---- Fuzzy typos ---- */
test('Fuzzy customer: "Sures ke 200 rupaye udhaar likho" -> Suresh Patil', () => {
  const res = parse('Sures ke 200 rupaye udhaar likho');
  assert.strictEqual(res[0].customers[0].name, 'Suresh Patil');
});

test('Fuzzy multi-word item: "2 packet Tata Namak kam karo" -> Tata Salt (Namak)', () => {
  const res = parse('2 packet Tata Namak kam karo');
  assert.strictEqual(res[0].item.name, 'Tata Salt (Namak)');
  assert.strictEqual(res[0].newItem, '');
});

test('Fuzzy item: "3 packet dudh kam karo" -> Doodh (Milk)', () => {
  const res = parse('3 packet dudh kam karo');
  assert.strictEqual(res[0].item.name, 'Doodh (Milk)');
});

/* ---- Confidence scoring & rawClause ---- */
test('Confidence scoring: full command high, missing amount low/capped, gibberish 0', () => {
  const good = parse('Ramesh Sharma ke 140 rupaye udhaar likho');
  assert.ok(good[0].confidence >= 85 && good[0].confidence <= 100, `Expected high confidence, got ${good[0].confidence}`);
  assert.strictEqual(Parser.scoreConfidence(good), good[0].confidence);
  assert.ok(good[0].rawClause.length > 0);

  const missingAmt = parse('Sunita Devi ke udhaar likho');
  assert.ok(missingAmt[0].confidence <= 55, `Expected capped confidence <= 55, got ${missingAmt[0].confidence}`);

  const ambig = parse('Ramesh ke 200 rupaye udhaar likho');
  assert.ok(ambig[0].confidence <= 75, `Expected ambiguous confidence <= 75, got ${ambig[0].confidence}`);

  const empty = parse('hello namaste good morning');
  assert.strictEqual(Parser.scoreConfidence(empty), 0);
});

/* ---- Duplicate guard ---- */
test('dup / mark / clearRecent work as expected', () => {
  Parser.clearRecent();
  assert.strictEqual(Parser.dup('c0|200|udhaar'), false);
  Parser.mark('c0|200|udhaar');
  assert.strictEqual(Parser.dup('c0|200|udhaar'), true);
  Parser.clearRecent();
  assert.strictEqual(Parser.dup('c0|200|udhaar'), false);
});

/* ---- VoiceEngine smoke tests (Node-safe) ---- */
test('VoiceEngine exports clean API, SECURITY_NOTE & capabilities in Node', () => {
  assert.strictEqual(typeof VoiceEngine.isSupported, 'function');
  assert.strictEqual(typeof VoiceEngine.getCapabilities, 'function');
  assert.strictEqual(typeof VoiceEngine.enrollSample, 'function');
  assert.strictEqual(typeof VoiceEngine.verifySpeaker, 'function');
  assert.strictEqual(typeof VoiceEngine.transcribeWithSarvam, 'function');
  assert.strictEqual(typeof VoiceEngine.parseWithGemini, 'function');
  assert.ok(VoiceEngine.SECURITY_NOTE.includes('Push-to-Talk'));
  assert.strictEqual(VoiceEngine.getState(), 'idle');
  const caps = VoiceEngine.getCapabilities();
  assert.strictEqual(typeof caps.speechRecognition, 'boolean');
});

test('VoiceEngine FFT voiceprint separates distinct synthetic speaker spectra', () => {
  const sr = 16000;
  const makeTone = (f0, tilt) => {
    const out = new Float32Array(sr * 0.8);
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      out[i] = 0.25 * (
        Math.sin(2 * Math.PI * f0 * t) +
        tilt * Math.sin(2 * Math.PI * f0 * 2.5 * t) +
        0.2 * tilt * Math.sin(2 * Math.PI * f0 * 5.2 * t)
      );
    }
    return out;
  };
  const ownerA1 = VoiceEngine._extractFeaturesFromSamples(makeTone(135, 0.35), sr);
  const ownerA2 = VoiceEngine._extractFeaturesFromSamples(makeTone(138, 0.36), sr);
  const otherB = VoiceEngine._extractFeaturesFromSamples(makeTone(290, 0.9), sr);
  assert.ok(ownerA1.ok && ownerA2.ok && otherB.ok);
  const sameSim = VoiceEngine._cosineSimilarity(ownerA1.vector, ownerA2.vector);
  const diffSim = VoiceEngine._cosineSimilarity(ownerA1.vector, otherB.vector);
  assert.ok(sameSim > 0.9, `Expected high same-speaker similarity, got ${sameSim}`);
  assert.ok(sameSim > diffSim + 0.15, `Expected same (${sameSim}) >> diff (${diffSim})`);
});

/* ---- V3: 100% Pure English commands ---- */
test('EN credit: "Add 200 rupees credit to Alex" -> add_udhaar, 200, Alex', () => {
  const res = parse('Add 200 rupees credit to Alex');
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 200);
  assert.strictEqual(res[0].newName, 'Alex');
});

test('EN credit: "Alex credit 200" -> add_udhaar, 200, Alex', () => {
  const res = parse('Alex credit 200');
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 200);
  assert.strictEqual(res[0].newName, 'Alex');
});

test('EN due: "Mark 150 due for Priya" -> add_udhaar, 150, Priya Nair', () => {
  const res = parse('Mark 150 due for Priya');
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 150);
  assert.strictEqual(res[0].customers[0].name, 'Priya Nair');
});

test('EN due: "200 due from Ramesh" -> add_udhaar, 200, Ramesh (ambiguous)', () => {
  const res = parse('200 due from Ramesh');
  assert.strictEqual(res[0].intent, 'add_udhaar');
  assert.strictEqual(res[0].amount, 200);
  assert.strictEqual(res[0].customers.length, 2);
});

test('EN payment: "Alex paid 500" -> record_payment, 500, Alex', () => {
  const res = parse('Alex paid 500');
  assert.strictEqual(res[0].intent, 'record_payment');
  assert.strictEqual(res[0].amount, 500);
  assert.strictEqual(res[0].newName, 'Alex');
});

test('EN payment: "Received 300 from Priya" -> record_payment, 300, Priya Nair', () => {
  const res = parse('Received 300 from Priya');
  assert.strictEqual(res[0].intent, 'record_payment');
  assert.strictEqual(res[0].amount, 300);
  assert.strictEqual(res[0].customers[0].name, 'Priya Nair');
});

test('EN payment: "Priya payment 300" & "Record payment 250 for Suresh"', () => {
  const r1 = parse('Priya payment 300');
  assert.strictEqual(r1[0].intent, 'record_payment');
  assert.strictEqual(r1[0].amount, 300);
  assert.strictEqual(r1[0].customers[0].name, 'Priya Nair');

  const r2 = parse('Record payment 250 for Suresh');
  assert.strictEqual(r2[0].intent, 'record_payment');
  assert.strictEqual(r2[0].amount, 250);
  assert.strictEqual(r2[0].customers[0].name, 'Suresh Patil');
});

test('EN stock in: "Add 10 packets of milk to stock" & "Restock 5 kg sugar"', () => {
  const r1 = parse('Add 10 packets of milk to stock');
  assert.strictEqual(r1[0].intent, 'add_stock');
  assert.strictEqual(r1[0].qty, 10);
  assert.strictEqual(r1[0].unit, 'packet');
  assert.strictEqual(r1[0].item.name, 'Doodh (Milk)');
  assert.strictEqual(r1[0].newItem, '');

  const r2 = parse('Restock 5 kg sugar');
  assert.strictEqual(r2[0].intent, 'add_stock');
  assert.strictEqual(r2[0].qty, 5);
  assert.strictEqual(r2[0].unit, 'kg');
  assert.strictEqual(r2[0].item.name, 'Cheeni (Sugar)');
});

test('EN stock out: "Remove 2 packets of milk", "Sold 1 kg rice", "Deduct 3 bottles of oil"', () => {
  const r1 = parse('Remove 2 packets of milk');
  assert.strictEqual(r1[0].intent, 'deduct_stock');
  assert.strictEqual(r1[0].qty, 2);
  assert.strictEqual(r1[0].unit, 'packet');
  assert.strictEqual(r1[0].item.name, 'Doodh (Milk)');

  const r2 = parse('Sold 1 kg rice');
  assert.strictEqual(r2[0].intent, 'deduct_stock');
  assert.strictEqual(r2[0].qty, 1);
  assert.strictEqual(r2[0].unit, 'kg');
  assert.strictEqual(r2[0].item.name, 'Basmati Chawal (Rice)');

  const r3 = parse('Deduct 3 bottles of oil');
  assert.strictEqual(r3[0].intent, 'deduct_stock');
  assert.strictEqual(r3[0].qty, 3);
  assert.strictEqual(r3[0].unit, 'bottle');
  assert.strictEqual(r3[0].item.name, 'Sunflower Tel (Oil)');
});

test('EN history: "Show Alex\'s balance", "Check balance for Priya", "Alex history"', () => {
  const r1 = parse("Show Alex's balance");
  assert.strictEqual(r1[0].intent, 'check_history');
  assert.strictEqual(r1[0].newName, 'Alex');

  const r2 = parse('Check balance for Priya');
  assert.strictEqual(r2[0].intent, 'check_history');
  assert.strictEqual(r2[0].customers[0].name, 'Priya Nair');

  const r3 = parse('Alex history');
  assert.strictEqual(r3[0].intent, 'check_history');
  assert.strictEqual(r3[0].newName, 'Alex');
});

test('EN reminder: "Send reminder to Sunita" & "Remind Priya on WhatsApp"', () => {
  const r1 = parse('Send reminder to Sunita');
  assert.strictEqual(r1[0].intent, 'send_reminder');
  assert.strictEqual(r1[0].customers[0].name, 'Sunita Devi');

  const r2 = parse('Remind Priya on WhatsApp');
  assert.strictEqual(r2[0].intent, 'send_reminder');
  assert.strictEqual(r2[0].customers[0].name, 'Priya Nair');
});

/* ---- V3: VoiceEngine synchronous local SpeechRecognition verification ---- */
test('VoiceEngine local start() calls rec.start() synchronously with zero getUserMedia conflict', () => {
  let recStartedSync = false;
  let gumCalled = false;
  let lastRec = null;
  let errors = [];

  class MockSR {
    constructor() {
      this.lang = '';
      this.interimResults = false;
      this.maxAlternatives = 1;
      this.continuous = false;
      lastRec = this;
    }
    start() { recStartedSync = true; }
    stop() { this.onend && this.onend(); }
    abort() {}
  }

  const prevWindow = global.window;
  const prevNavDesc = Object.getOwnPropertyDescriptor(global, 'navigator');
  global.window = { SpeechRecognition: MockSR, addEventListener: () => {} };
  Object.defineProperty(global, 'navigator', {
    configurable: true,
    value: {
      userAgent: 'Mozilla/5.0 Chrome/130.0',
      mediaDevices: { getUserMedia: () => { gumCalled = true; return Promise.reject(new Error('should not call')); } }
    }
  });

  try {
    VoiceEngine.setMode('local');
    VoiceEngine.setLockEnabled(false);
    VoiceEngine.setLang('auto');
    VoiceEngine.configure({ onError: err => errors.push(err) });

    // Start synchronously with uiLang: 'en'
    VoiceEngine.start({ uiLang: 'en' });
    assert.strictEqual(recStartedSync, true, 'rec.start() must be called synchronously inside start()');
    assert.strictEqual(gumCalled, false, 'getUserMedia must NOT be called in pure local mode');
    assert.strictEqual(lastRec.lang, 'en-IN', 'auto lang should pick en-IN when uiLang is en');
    assert.strictEqual(VoiceEngine.getState(), 'listening');

    // no-speech must emit friendly recoverable error and return to idle
    lastRec.onerror({ error: 'no-speech' });
    assert.strictEqual(VoiceEngine.getState(), 'idle');
    assert.strictEqual(errors.length, 1);
    assert.strictEqual(errors[0].code, 'no_speech');
    assert.strictEqual(errors[0].recoverable, true);

    // not-allowed must emit lock-icon guidance
    errors = [];
    VoiceEngine.start({ uiLang: 'hi' });
    assert.strictEqual(lastRec.lang, 'hi-IN', 'auto lang should pick hi-IN when uiLang is hi');
    lastRec.onerror({ error: 'not-allowed' });
    assert.strictEqual(VoiceEngine.getState(), 'error');
    assert.ok(errors[0].message.includes('lock icon'), `Expected lock icon guidance, got: ${errors[0].message}`);

    VoiceEngine.reset();
  } finally {
    if (prevWindow === undefined) delete global.window;
    else global.window = prevWindow;
    if (prevNavDesc) Object.defineProperty(global, 'navigator', prevNavDesc);
    else delete global.navigator;
  }
});

console.log('\n' + '='.repeat(42));
console.log(`Results: ${passed} passed, ${failed} failed (total ${passed + failed})`);
if (failed > 0) process.exit(1);
