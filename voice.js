/* BolKhata P2 — Offline-first Voice Capture, Cloud STT/LLM Hooks & Owner Voiceprint Lock
 * Zero external dependencies. Attaches window.VoiceEngine and supports CommonJS require().
 */
(function (root) {
  'use strict';

  const LS_VOICEPRINT = 'bolkhata_voiceprint_v1';
  const LS_CFG = 'bolkhata_voice_cfg_v1';
  const LS_PIN = 'bolkhata_pin_v1';

  const THRESHOLD_PRESETS = Object.freeze({
    low: 0.72,
    medium: 0.80,
    strict: 0.87
  });

  const SECURITY_NOTE =
    'Browser spectral voiceprint matching helps deter casual bystanders and playful kids at the counter, ' +
    'but it is NOT cryptographic biometric authentication. In loud kirana shops (traffic, mixer, TV), ' +
    'pair Voice Lock with Push-to-Talk and a Confirmation PIN for high-value entries.';

  const CLOUD_PRIVACY_NOTE =
    'Cloud STT/LLM modes (Sarvam AI / Gemini) call provider APIs directly from your browser using your own API key (BYOK). ' +
    'Keys stay in local browser storage only — never commit them to code, and use a server proxy for multi-staff production setups. ' +
    'If offline or a CORS/network error occurs, BolKhata gracefully falls back to local Web Speech / Parser.';

  const DEFAULT_SARVAM_ENDPOINT = 'https://api.sarvam.ai/speech-to-text';
  const DEFAULT_SARVAM_MODEL = 'saaras:v4';
  const DEFAULT_GEMINI_MODEL = 'gemini-2.0-flash';
  const DEFAULT_GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

  const STATES = Object.freeze(['idle', 'calibrating', 'listening', 'processing', 'error', 'locked']);

  /* ---- Safe storage helpers ---- */
  function lsGet(key) {
    try {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }
  function lsSet(key, val) {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }
  function lsDel(key) {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.removeItem(key);
      return true;
    } catch (_) {
      return false;
    }
  }

  /* ---- Small pure-JS SHA-256 hash (for salted Confirmation PIN storage) ---- */
  function sha256Hex(str) {
    const utf8 = unescape(encodeURIComponent(String(str)));
    const words = [];
    for (let i = 0; i < utf8.length; i++) {
      words[i >> 2] |= (utf8.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
    }
    const bitLen = utf8.length * 8;
    words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
    words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;

    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let H0 = 0x6a09e667, H1 = 0xbb67ae85, H2 = 0x3c6ef372, H3 = 0xa54ff53a;
    let H4 = 0x510e527f, H5 = 0x9b05688c, H6 = 0x1f83d9ab, H7 = 0x5be0cd19;
    const rotr = (n, x) => (x >>> n) | (x << (32 - n));
    const W = new Int32Array(64);

    for (let i = 0; i < words.length; i += 16) {
      let a = H0, b = H1, c = H2, d = H3, e = H4, f = H5, g = H6, h = H7;
      for (let t = 0; t < 64; t++) {
        if (t < 16) W[t] = words[i + t] | 0;
        else {
          const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
          const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
          W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
        }
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K[t] + W[t]) | 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H0 = (H0 + a) | 0; H1 = (H1 + b) | 0; H2 = (H2 + c) | 0; H3 = (H3 + d) | 0;
      H4 = (H4 + e) | 0; H5 = (H5 + f) | 0; H6 = (H6 + g) | 0; H7 = (H7 + h) | 0;
    }
    return [H0, H1, H2, H3, H4, H5, H6, H7]
      .map(v => (v >>> 0).toString(16).padStart(8, '0'))
      .join('');
  }

  /* ---- Pure-JS Radix-2 Cooley-Tukey FFT (works in browser & Node!) ---- */
  function fftMagnitude(frame) {
    const N = frame.length;
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = frame[i];

    // Bit-reversal permutation
    let j = 0;
    for (let i = 0; i < N; i++) {
      if (i < j) {
        const tr = re[i]; re[i] = re[j]; re[j] = tr;
      }
      let m = N >> 1;
      while (m >= 1 && j >= m) { j -= m; m >>= 1; }
      j += m;
    }

    // Butterfly stages
    for (let size = 2; size <= N; size <<= 1) {
      const half = size >> 1;
      const step = -2 * Math.PI / size;
      for (let i = 0; i < N; i += size) {
        for (let k = 0; k < half; k++) {
          const ang = step * k;
          const wr = Math.cos(ang), wi = Math.sin(ang);
          const idx1 = i + k, idx2 = idx1 + half;
          const tr = wr * re[idx2] - wi * im[idx2];
          const ti = wr * im[idx2] + wi * re[idx2];
          re[idx2] = re[idx1] - tr;
          im[idx2] = im[idx1] - ti;
          re[idx1] += tr;
          im[idx1] += ti;
        }
      }
    }

    const halfN = (N >> 1) + 1;
    const mag = new Float64Array(halfN);
    for (let i = 0; i < halfN; i++) {
      mag[i] = Math.hypot(re[i], im[i]);
    }
    return mag;
  }

  /* ---- Acoustic Voiceprint Extraction (32-dim normalized spectral vector) ---- */
  const hzToMel = hz => 2595 * Math.log10(1 + hz / 700);
  const melToHz = mel => 700 * (Math.pow(10, mel / 2595) - 1);

  function buildMelFilterbank(numFilters, fftSize, sampleRate, fMin, fMax) {
    const melMin = hzToMel(fMin);
    const melMax = hzToMel(Math.min(fMax, sampleRate / 2));
    const bins = [];
    for (let i = 0; i < numFilters + 2; i++) {
      const mel = melMin + (melMax - melMin) * (i / (numFilters + 1));
      bins.push(Math.floor(((fftSize + 1) * melToHz(mel)) / sampleRate));
    }
    const filters = [];
    const halfN = (fftSize >> 1) + 1;
    for (let m = 1; m <= numFilters; m++) {
      const f = new Float32Array(halfN);
      const start = Math.max(0, bins[m - 1]);
      const peak = Math.max(start + 1, bins[m]);
      const end = Math.min(halfN - 1, Math.max(peak + 1, bins[m + 1]));
      for (let k = start; k < peak; k++) f[k] = (k - start) / (peak - start);
      for (let k = peak; k <= end; k++) f[k] = (end - k) / Math.max(1, end - peak);
      filters.push(f);
    }
    return filters;
  }

  function normalizeVector(vec) {
    let sumSq = 0;
    for (let i = 0; i < vec.length; i++) sumSq += vec[i] * vec[i];
    const norm = Math.sqrt(sumSq) || 1;
    return vec.map(v => +(v / norm).toFixed(6));
  }

  function cosineSimilarity(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || !a.length || a.length !== b.length) return 0;
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    if (!na || !nb) return 0;
    return Math.max(0, Math.min(1, dot / (Math.sqrt(na) * Math.sqrt(nb))));
  }

  function extractFeaturesFromSamples(samples, sampleRate) {
    if (!samples || !samples.length) return null;
    const sr = sampleRate || 16000;
    const fftSize = 512;
    const hopSize = 160;
    const numMel = 20;
    const dim = 32;

    // Pre-emphasis to boost vocal formants & flatten lip radiation tilt
    const pre = new Float32Array(samples.length);
    pre[0] = samples[0];
    for (let i = 1; i < samples.length; i++) pre[i] = samples[i] - 0.97 * samples[i - 1];

    // Hamming window
    const win = new Float32Array(fftSize);
    for (let i = 0; i < fftSize; i++) win[i] = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (fftSize - 1));

    const filterbank = buildMelFilterbank(numMel, fftSize, sr, 80, 4000);
    const hzPerBin = sr / fftSize;

    // Pass 1: compute frame RMS to pick an adaptive voiced-frame energy gate
    const frameRms = [];
    for (let start = 0; start + fftSize <= pre.length; start += hopSize) {
      let sq = 0;
      for (let i = 0; i < fftSize; i++) {
        const v = samples[start + i];
        sq += v * v;
      }
      frameRms.push(Math.sqrt(sq / fftSize));
    }
    if (!frameRms.length) return null;
    const sorted = frameRms.slice().sort((a, b) => a - b);
    const floor = sorted[Math.floor(sorted.length * 0.2)] || 0;
    const peak = sorted[Math.floor(sorted.length * 0.95)] || 0;
    const floorGate = peak > floor * 1.8 ? floor * 1.6 : floor * 0.5;
    const gate = Math.max(0.012, Math.min(Math.max(0.012, peak * 0.55), Math.max(floorGate, peak * 0.15)));

    // Pass 2: accumulate 32-dim features over voiced frames
    const accum = new Float64Array(dim);
    let activeFrames = 0;
    const windowed = new Float32Array(fftSize);

    for (let fIdx = 0, start = 0; start + fftSize <= pre.length; start += hopSize, fIdx++) {
      if (frameRms[fIdx] < gate) continue;

      let zc = 0;
      for (let i = 0; i < fftSize; i++) {
        windowed[i] = pre[start + i] * win[i];
        if (i > 0 && ((samples[start + i] >= 0) !== (samples[start + i - 1] >= 0))) zc++;
      }

      const mag = fftMagnitude(windowed);
      const halfN = mag.length;

      // 20 log-mel filterbank energies (mean-centered per frame to reduce volume sensitivity)
      const melVals = new Float64Array(numMel);
      let melMean = 0;
      for (let m = 0; m < numMel; m++) {
        const fb = filterbank[m];
        let e = 1e-8;
        for (let k = 0; k < halfN; k++) e += fb[k] * mag[k] * mag[k];
        const lv = Math.log(e);
        melVals[m] = lv;
        melMean += lv;
      }
      melMean /= numMel;
      for (let m = 0; m < numMel; m++) accum[m] += (melVals[m] - melMean);

      // Spectral stats
      let magSum = 1e-8, logSum = 0, weightedHz = 0, totalPow = 1e-8;
      for (let k = 1; k < halfN; k++) {
        const v = mag[k];
        const p = v * v;
        magSum += v;
        logSum += Math.log(v + 1e-8);
        weightedHz += k * hzPerBin * p;
        totalPow += p;
      }
      const centroid = weightedHz / totalPow;
      let spreadSum = 0;
      let cumPow = 0, rolloff = sr / 2;
      const rollTarget = totalPow * 0.85;
      let lowE = 0, midE = 0, highE = 0;
      let p1 = 0, p2 = 0, p3 = 0, p4 = 0;

      for (let k = 1; k < halfN; k++) {
        const hz = k * hzPerBin;
        const p = mag[k] * mag[k];
        spreadSum += Math.pow(hz - centroid, 2) * p;
        cumPow += p;
        if (cumPow >= rollTarget && rolloff === sr / 2) rolloff = hz;

        if (hz >= 80 && hz < 130) p1 += p;
        else if (hz >= 130 && hz < 200) p2 += p;
        else if (hz >= 200 && hz < 300) p3 += p;
        else if (hz >= 300 && hz < 450) p4 += p;

        if (hz < 500) lowE += p;
        else if (hz < 2000) midE += p;
        else highE += p;
      }

      const bandwidth = Math.sqrt(spreadSum / totalPow);
      const flatness = Math.exp(logSum / Math.max(1, halfN - 1)) / (magSum / Math.max(1, halfN - 1));
      const pitchSum = p1 + p2 + p3 + p4 + 1e-8;

      accum[20] += (centroid / 2500) - 0.5;
      accum[21] += (bandwidth / 1500) - 0.5;
      accum[22] += (rolloff / 4000) - 0.5;
      accum[23] += flatness * 2 - 0.3;
      accum[24] += (zc / fftSize) * 4 - 0.3;
      accum[25] += (p1 / pitchSum) * 2;
      accum[26] += (p2 / pitchSum) * 2;
      accum[27] += (p3 / pitchSum) * 2;
      accum[28] += (p4 / pitchSum) * 2;
      accum[29] += Math.log((lowE + 1e-8) / (midE + 1e-8)) * 0.4;
      accum[30] += Math.log((midE + 1e-8) / (highE + 1e-8)) * 0.4;
      accum[31] += Math.log((lowE + 1e-8) / (highE + 1e-8)) * 0.3;

      activeFrames++;
    }

    if (activeFrames < 6) {
      return { ok: false, reason: 'not_enough_speech', activeFrames, durationSec: +(samples.length / sr).toFixed(2) };
    }

    const avg = new Array(dim);
    for (let i = 0; i < dim; i++) avg[i] = accum[i] / activeFrames;
    const vector = normalizeVector(avg);
    const quality = Math.min(100, Math.round(Math.min(1, activeFrames / 40) * 70 + Math.min(1, (peak - floor) / 0.12) * 30));

    return {
      ok: true,
      vector,
      frameCount: activeFrames,
      durationSec: +(samples.length / sr).toFixed(2),
      quality
    };
  }

  /* ---- Helper: detect browser capabilities ---- */
  function detectCapabilities() {
    const win = typeof window !== 'undefined' ? window : null;
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    const ua = nav ? (nav.userAgent || '') : '';
    const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/i.test(ua);
    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    const SR = win ? (win.SpeechRecognition || win.webkitSpeechRecognition) : null;
    const AC = win ? (win.AudioContext || win.webkitAudioContext) : null;
    const OAC = win ? (win.OfflineAudioContext || win.webkitOfflineAudioContext) : null;
    const hasMD = Boolean(nav && nav.mediaDevices && typeof nav.mediaDevices.getUserMedia === 'function');
    const hasMR = typeof MediaRecorder !== 'undefined';

    let preferredMimeType = '';
    if (hasMR && typeof MediaRecorder.isTypeSupported === 'function') {
      const candidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus'
      ];
      for (const c of candidates) {
        if (MediaRecorder.isTypeSupported(c)) { preferredMimeType = c; break; }
      }
    }

    let storageOk = false;
    try {
      if (typeof localStorage !== 'undefined') {
        const k = '__bk_probe__';
        localStorage.setItem(k, '1');
        localStorage.removeItem(k);
        storageOk = true;
      }
    } catch (_) { storageOk = false; }

    return {
      speechRecognition: Boolean(SR),
      mediaDevices: Boolean(nav && nav.mediaDevices),
      getUserMedia: hasMD,
      mediaRecorder: hasMR,
      audioContext: Boolean(AC),
      webAudio: Boolean(AC),
      offlineAudio: Boolean(OAC),
      localStorage: storageOk,
      isMobile,
      isSafari,
      preferredMimeType,
      modes: {
        local: Boolean(SR),
        sarvam: Boolean(hasMD && hasMR),
        gemini: Boolean(hasMD && hasMR)
      },
      voiceprint: Boolean(AC || OAC)
    };
  }

  /* ---- Helper: choose best transcript among SpeechRecognition alternatives ---- */
  function pickBestTranscript(alternatives, customers, items) {
    const uniq = Array.from(new Set((alternatives || []).map(x => String(x || '').trim()).filter(Boolean)));
    if (!uniq.length) return { transcript: '', parsed: [], confidence: 0 };

    const P = (typeof window !== 'undefined' && window.Parser) ||
      (root && root.Parser) ||
      (typeof require === 'function' ? (() => { try { return require('./parser.js'); } catch (_) { return null; } })() : null);

    if (!P || typeof P.parse !== 'function') {
      return { transcript: uniq[0], parsed: [], confidence: 0 };
    }

    let best = { transcript: uniq[0], parsed: [], confidence: -1, rankScore: -1 };
    for (const candidate of uniq) {
      const parsed = P.parse(candidate, customers || [], items || []);
      const conf = typeof P.scoreConfidence === 'function' ? P.scoreConfidence(parsed) : 0;
      const rankScore =
        parsed.length * 25 +
        conf +
        parsed.filter(q => (q.amount > 0) || (q.qty > 0)).length * 18 +
        parsed.filter(q => (q.customers && q.customers.length === 1) || q.item).length * 20 -
        parsed.filter(q => q.newName || q.newItem).length * 8;
      if (rankScore > best.rankScore) {
        best = { transcript: candidate, parsed, confidence: conf, rankScore };
      }
    }
    return {
      transcript: best.transcript,
      parsed: best.parsed,
      confidence: Math.max(0, best.confidence)
    };
  }

  /* ---- Helper: Blob -> base64 (for Gemini inlineData) ---- */
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      if (typeof FileReader !== 'undefined') {
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = String(reader.result || '');
          const idx = res.indexOf(',');
          resolve(idx >= 0 ? res.slice(idx + 1) : res);
        };
        reader.onerror = () => reject(reader.error || new Error('FileReader error'));
        reader.readAsDataURL(blob);
      } else {
        blob.arrayBuffer().then(buf => {
          const bytes = new Uint8Array(buf);
          let bin = '';
          for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
          resolve(btoa(bin));
        }).catch(reject);
      }
    });
  }

  /* ---- Helper: convert AudioBuffer / Blob / ArrayBuffer / Float32Array -> { samples, sampleRate } ---- */
  async function decodeToPcm(input, explicitSampleRate) {
    if (!input) throw new Error('Empty audio input');

    // Float32Array direct path (works in Node & browser!)
    if (input instanceof Float32Array) {
      return { samples: input, sampleRate: explicitSampleRate || 16000 };
    }
    // Plain AudioBuffer-like object
    if (typeof input.getChannelData === 'function' && typeof input.sampleRate === 'number') {
      return { samples: input.getChannelData(0), sampleRate: input.sampleRate };
    }

    const win = typeof window !== 'undefined' ? window : null;
    const AC = win ? (win.AudioContext || win.webkitAudioContext) : null;
    if (!AC) throw new Error('Web Audio API not available');

    let arrayBuf;
    if (typeof Blob !== 'undefined' && input instanceof Blob) {
      arrayBuf = await input.arrayBuffer();
    } else if (input instanceof ArrayBuffer) {
      arrayBuf = input.slice(0);
    } else if (ArrayBuffer.isView(input)) {
      arrayBuf = input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength);
    } else {
      throw new Error('Unsupported audio input type');
    }

    const ctx = new AC();
    try {
      const audioBuf = await ctx.decodeAudioData(arrayBuf);
      // Downmix to mono
      const len = audioBuf.length;
      const mono = new Float32Array(len);
      const chCount = audioBuf.numberOfChannels || 1;
      for (let c = 0; c < chCount; c++) {
        const ch = audioBuf.getChannelData(c);
        for (let i = 0; i < len; i++) mono[i] += ch[i] / chCount;
      }
      return { samples: mono, sampleRate: audioBuf.sampleRate };
    } finally {
      try { await ctx.close(); } catch (_) {}
    }
  }

  /* ---- Load persisted config safely ---- */
  function loadPersistedCfg() {
    const raw = lsGet(LS_CFG);
    if (!raw) return {};
    try { return JSON.parse(raw) || {}; } catch (_) { return {}; }
  }

  /* ---- VoiceEngine Singleton ---- */
  const saved = loadPersistedCfg();

  const cfg = {
    mode: saved.mode || 'local',                    // 'local' | 'sarvam' | 'gemini'
    lang: saved.lang || 'hi-IN',                    // 'hi-IN' | 'en-IN' | 'auto'
    triggerMode: saved.triggerMode || 'tap',        // 'tap' | 'ptt'
    autoCalibrate: saved.autoCalibrate !== false,   // ambient noise-floor calibration
    calibrationMs: saved.calibrationMs || 380,
    lockEnabled: Boolean(saved.lockEnabled),
    threshold: typeof saved.threshold === 'number' ? saved.threshold : THRESHOLD_PRESETS.medium,
    thresholdPreset: saved.thresholdPreset || 'medium',
    sarvamKey: saved.sarvamKey || '',
    sarvamEndpoint: saved.sarvamEndpoint || DEFAULT_SARVAM_ENDPOINT,
    sarvamModel: saved.sarvamModel || DEFAULT_SARVAM_MODEL,
    geminiKey: saved.geminiKey || '',
    geminiEndpoint: saved.geminiEndpoint || DEFAULT_GEMINI_ENDPOINT,
    geminiModel: saved.geminiModel || DEFAULT_GEMINI_MODEL,
    persistKeys: saved.persistKeys !== false,
    maxListenMs: saved.maxListenMs || 20000
  };

  function saveCfg() {
    const toStore = {
      mode: cfg.mode,
      lang: cfg.lang,
      triggerMode: cfg.triggerMode,
      autoCalibrate: cfg.autoCalibrate,
      lockEnabled: cfg.lockEnabled,
      threshold: cfg.threshold,
      thresholdPreset: cfg.thresholdPreset,
      sarvamEndpoint: cfg.sarvamEndpoint,
      sarvamModel: cfg.sarvamModel,
      geminiEndpoint: cfg.geminiEndpoint,
      geminiModel: cfg.geminiModel,
      persistKeys: cfg.persistKeys,
      sarvamKey: cfg.persistKeys ? cfg.sarvamKey : '',
      geminiKey: cfg.persistKeys ? cfg.geminiKey : ''
    };
    lsSet(LS_CFG, JSON.stringify(toStore));
  }

  /* Callbacks */
  const listeners = {
    onState: new Set(),
    onLevel: new Set(),
    onTranscript: new Set(),
    onResult: new Set(),
    onError: new Set(),
    onSpeakerCheck: new Set()
  };

  function emit(event, ...args) {
    const set = listeners[event];
    if (!set) return;
    for (const fn of set) {
      try { fn(...args); } catch (_) {}
    }
  }

  /* Runtime state */
  let state = 'idle';
  let stream = null;
  let audioCtx = null;
  let analyser = null;
  let sourceNode = null;
  let mediaRecorder = null;
  let recChunks = [];
  let speechRec = null;
  let rafId = null;
  let maxTimer = null;
  let stopFlushTimer = null;
  let sessionId = 0;
  let startedAt = 0;
  let cancelRequested = false;
  let stopRequested = false;
  let lastTranscript = '';
  let lastAlts = [];
  let noiseFloor = 0.014;
  let lastRms = 0;
  let localSpeechActive = false;
  let localSpeechPulseAt = 0;
  let errorHandled = false;
  let hangoverUntil = 0;
  let contextData = { customers: [], items: [], uiLang: 'en' };

  function setState(next, meta) {
    if (!STATES.includes(next)) return;
    if (state === next && !meta) return;
    const prev = state;
    state = next;
    emit('onState', next, prev, meta || {});
  }

  function releaseHardware() {
    localSpeechActive = false;
    lastRms = 0;
    if (rafId != null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (maxTimer != null) { clearTimeout(maxTimer); maxTimer = null; }
    if (stopFlushTimer != null) { clearTimeout(stopFlushTimer); stopFlushTimer = null; }

    if (mediaRecorder) {
      try {
        if (mediaRecorder.state !== 'inactive') mediaRecorder.stop();
      } catch (_) {}
      mediaRecorder = null;
    }
    if (sourceNode) {
      try { sourceNode.disconnect(); } catch (_) {}
      sourceNode = null;
    }
    analyser = null;
    if (audioCtx) {
      try { audioCtx.close().catch(() => {}); } catch (_) {}
      audioCtx = null;
    }
    if (stream) {
      try { stream.getTracks().forEach(t => t.stop()); } catch (_) {}
      stream = null;
    }
    if (speechRec) {
      const r = speechRec;
      speechRec = null;
      try {
        r.onresult = null;
        r.onerror = null;
        r.onend = null;
        r.onaudiostart = null;
        r.onsoundstart = null;
        r.onspeechstart = null;
        r.onspeechend = null;
        r.onsoundend = null;
        r.abort();
      } catch (_) {}
    }
  }

  async function acquireMicStream() {
    if (stream && stream.active) return stream;
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || !nav.mediaDevices || typeof nav.mediaDevices.getUserMedia !== 'function') {
      throw Object.assign(new Error('Microphone API unavailable'), { code: 'no_mic_api' });
    }
    const constraints = {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1
      }
    };
    const s = await nav.mediaDevices.getUserMedia(constraints);
    stream = s;
    return s;
  }

  function ensureAnalyser(micStream) {
    const win = typeof window !== 'undefined' ? window : null;
    const AC = win ? (win.AudioContext || win.webkitAudioContext) : null;
    if (!AC || !micStream) return null;
    if (!audioCtx || audioCtx.state === 'closed') {
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.65;
    sourceNode = audioCtx.createMediaStreamSource(micStream);
    sourceNode.connect(analyser);
    return analyser;
  }

  function computeAudioMetrics() {
    if (!analyser || !audioCtx) {
      return { rms: 0, speechBand: 0, level: 0, bands: [] };
    }
    const td = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(td);
    let sq = 0;
    for (let i = 0; i < td.length; i++) {
      const n = (td[i] - 128) / 128;
      sq += n * n;
    }
    const rms = Math.sqrt(sq / td.length);

    const fd = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(fd);
    const hzPerBin = (audioCtx.sampleRate || 48000) / analyser.fftSize;
    let bandSum = 0, bandCount = 0;
    for (let i = 0; i < fd.length; i++) {
      const hz = i * hzPerBin;
      if (hz >= 250 && hz <= 3600) {
        bandSum += fd[i] / 255;
        bandCount++;
      }
    }
    const speechBand = bandCount ? bandSum / bandCount : 0;

    // 16 compact bands for waveform visualizers
    const bands = [];
    const stride = Math.max(1, Math.floor((fd.length * 0.6) / 16));
    for (let b = 0; b < 16; b++) {
      let s = 0;
      for (let k = 0; k < stride; k++) s += fd[b * stride + k] || 0;
      bands.push(+(s / (stride * 255)).toFixed(3));
    }

    const level = Math.min(1, Math.max(rms * 5.2, speechBand * 1.15));
    return { rms, speechBand, level, bands };
  }

  function startLevelLoop(mySession) {
    if (typeof requestAnimationFrame !== 'function') return;
    const tick = () => {
      if (mySession !== sessionId) return;
      if (state !== 'listening' && state !== 'calibrating') return;

      const m = computeAudioMetrics();
      lastRms = Math.max(lastRms * 0.85, m.rms);
      const vadThreshold = Math.max(0.018, noiseFloor * 2.4);
      const rawSpeaking = m.rms > vadThreshold && m.speechBand > 0.08;
      const now = Date.now();
      if (rawSpeaking) hangoverUntil = now + 480;
      const speaking = rawSpeaking || now < hangoverUntil;
      const snr = +(m.rms / Math.max(0.004, noiseFloor)).toFixed(2);

      emit('onLevel', m.level, {
        rms: +m.rms.toFixed(4),
        noiseFloor: +noiseFloor.toFixed(4),
        snr,
        speaking,
        bands: m.bands
      });

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function startLocalLevelLoop(mySession) {
    if (typeof requestAnimationFrame !== 'function') return;
    const tick = ts => {
      if (mySession !== sessionId || state !== 'listening') return;
      const now = Date.now();
      const pulse = Math.max(0, 1 - (now - localSpeechPulseAt) / 650);
      const active = localSpeechActive || pulse > 0.05;
      const baseWave = 0.14 + 0.05 * Math.sin(ts / 320);
      const speechWave = 0.44 + 0.24 * Math.abs(Math.sin(ts / 110)) + 0.16 * Math.abs(Math.sin(ts / 67));
      const level = Math.min(0.95, active ? Math.max(speechWave * (localSpeechActive ? 1 : pulse), baseWave) : baseWave);

      const bands = [];
      for (let b = 0; b < 16; b++) {
        const w = active
          ? Math.max(0.12, Math.min(0.95, level * (0.62 + 0.38 * Math.abs(Math.sin(ts / 140 + b * 0.55)))))
          : Math.max(0.06, Math.min(0.28, baseWave * (0.7 + 0.3 * Math.sin(ts / 420 + b * 0.45))));
        bands.push(+w.toFixed(3));
      }

      emit('onLevel', +level.toFixed(3), {
        rms: +(level * 0.15).toFixed(4),
        noiseFloor: +noiseFloor.toFixed(4),
        snr: active ? 4.5 : 1.1,
        speaking: active,
        simulated: true,
        bands
      });

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  async function runNoiseCalibration(durationMs, mySession) {
    if (!analyser) return noiseFloor;
    const samples = [];
    const endAt = Date.now() + durationMs;
    await new Promise(resolve => {
      const sample = () => {
        if (mySession !== sessionId || cancelRequested || Date.now() >= endAt) {
          resolve();
          return;
        }
        const m = computeAudioMetrics();
        samples.push(m.rms);
        emit('onLevel', Math.min(0.35, m.rms * 4), {
          rms: +m.rms.toFixed(4),
          noiseFloor: +noiseFloor.toFixed(4),
          snr: 1,
          speaking: false,
          calibrating: true,
          bands: m.bands
        });
        setTimeout(sample, 45);
      };
      sample();
    });
    if (samples.length) {
      samples.sort((a, b) => a - b);
      // Use 65th percentile so a sudden brief bump doesn't skew ambient noise floor
      const idx = Math.floor(samples.length * 0.65);
      noiseFloor = Math.max(0.008, Math.min(0.14, samples[idx] || 0.014));
    }
    return noiseFloor;
  }

  function startMediaRecorderOnStream(micStream) {
    if (typeof MediaRecorder === 'undefined' || !micStream) return null;
    recChunks = [];
    const caps = detectCapabilities();
    const opts = caps.preferredMimeType ? { mimeType: caps.preferredMimeType } : undefined;
    try {
      const mr = opts ? new MediaRecorder(micStream, opts) : new MediaRecorder(micStream);
      mr.ondataavailable = e => {
        if (e.data && e.data.size > 0) recChunks.push(e.data);
      };
      mr.start(100);
      mediaRecorder = mr;
      return mr;
    } catch (_) {
      return null;
    }
  }

  function stopRecorderAndGetBlob() {
    return new Promise(resolve => {
      const mr = mediaRecorder;
      mediaRecorder = null;
      if (!mr || mr.state === 'inactive') {
        const mime = (recChunks[0] && recChunks[0].type) || 'audio/webm';
        resolve(recChunks.length ? new Blob(recChunks, { type: mime }) : null);
        return;
      }
      const finalize = () => {
        const mime = mr.mimeType || (recChunks[0] && recChunks[0].type) || 'audio/webm';
        const blob = recChunks.length ? new Blob(recChunks, { type: mime }) : null;
        resolve(blob);
      };
      mr.addEventListener('stop', finalize, { once: true });
      try { mr.stop(); } catch (_) { finalize(); }
    });
  }

  /* ---- Cloud STT & LLM Adapters ---- */
  async function transcribeWithSarvam(audioBlob, opts = {}) {
    const apiKey = opts.apiKey || cfg.sarvamKey;
    const endpoint = opts.endpoint || cfg.sarvamEndpoint || DEFAULT_SARVAM_ENDPOINT;
    const model = opts.model || cfg.sarvamModel || DEFAULT_SARVAM_MODEL;
    const lang = opts.lang || cfg.lang || 'hi-IN';

    if (!apiKey) {
      throw Object.assign(new Error('Sarvam API key not configured'), { code: 'missing_key' });
    }
    if (!audioBlob || !audioBlob.size) {
      throw Object.assign(new Error('No audio recorded for Sarvam STT'), { code: 'empty_audio' });
    }

    const fd = new FormData();
    const ext = (audioBlob.type || '').includes('mp4') ? 'mp4' : 'webm';
    fd.append('file', audioBlob, `bolkhata.${ext}`);
    fd.append('model', model);
    fd.append('language_code', lang === 'auto' ? 'unknown' : lang);

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), opts.timeoutMs || 14000) : null;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'api-subscription-key': apiKey },
        body: fd,
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw Object.assign(new Error(`Sarvam HTTP ${res.status}: ${body.slice(0, 140)}`), { code: 'http_error', status: res.status });
      }
      const data = await res.json();
      const transcript = String(data.transcript || data.text || '').trim();
      return {
        transcript,
        languageCode: data.language_code || lang,
        raw: data
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function mapGeminiActions(rawActions, customers, items) {
    if (!Array.isArray(rawActions)) return [];
    const P = (typeof window !== 'undefined' && window.Parser) || (root && root.Parser) || null;
    const sim = P && typeof P.sim === 'function' ? P.sim : (a, b) => (a.toLowerCase() === b.toLowerCase() ? 1 : 0);

    return rawActions.map(a => {
      const intent = String(a.intent || '').trim();
      if (!intent) return null;
      const money = intent === 'add_udhaar' || intent === 'record_payment';
      const stock = intent === 'add_stock' || intent === 'deduct_stock';
      let matchedCust = [];
      let newName = '';
      if (a.customerName) {
        const target = String(a.customerName).toLowerCase();
        matchedCust = (customers || []).filter(c => {
          const nm = String(c.name || '').toLowerCase();
          return nm === target || nm.includes(target) || sim(nm.split(' ')[0], target.split(' ')[0]) >= 0.82;
        });
        if (!matchedCust.length) newName = String(a.customerName);
      }
      let matchedItem = null;
      let newItem = '';
      if (stock && a.itemName) {
        const target = String(a.itemName).toLowerCase();
        matchedItem = (items || []).find(it => {
          const nm = String(it.name || '').toLowerCase();
          return nm.includes(target) || (Array.isArray(it.al) && it.al.some(al => sim(al, target) >= 0.8));
        }) || null;
        if (!matchedItem) newItem = String(a.itemName);
      }
      const act = {
        intent,
        amount: money && Number(a.amount) > 0 ? Number(a.amount) : null,
        qty: stock && Number(a.qty) > 0 ? Number(a.qty) : null,
        unit: stock && a.unit ? String(a.unit) : null,
        customers: matchedCust,
        item: matchedItem,
        newName,
        newItem,
        rawClause: String(a.rawClause || ''),
        confidence: typeof a.confidence === 'number' ? Math.round(Math.max(0, Math.min(100, a.confidence))) : 85
      };
      if (P && typeof P.scoreConfidence === 'function' && typeof a.confidence !== 'number') {
        act.confidence = P.scoreConfidence(act);
      }
      return act;
    }).filter(Boolean);
  }

  async function parseWithGemini(input, opts = {}) {
    const apiKey = opts.apiKey || cfg.geminiKey;
    const model = opts.model || cfg.geminiModel || DEFAULT_GEMINI_MODEL;
    const baseEndpoint = (opts.endpoint || cfg.geminiEndpoint || DEFAULT_GEMINI_ENDPOINT).replace(/\/+$/, '');
    const customers = opts.customers || contextData.customers || [];
    const items = opts.items || contextData.items || [];

    if (!apiKey) {
      throw Object.assign(new Error('Gemini API key not configured'), { code: 'missing_key' });
    }

    const custNames = customers.slice(0, 40).map(c => c.name).join(', ');
    const itemNames = items.slice(0, 40).map(it => `${it.name} (${it.unit})`).join(', ');

    const prompt = [
      'You are BolKhata, a Hinglish/Hindi kirana store voice ledger parser.',
      'Convert the user speech/text into strict JSON ONLY (no markdown fences):',
      '{"transcript":"...","actions":[{"intent":"add_udhaar|record_payment|add_stock|deduct_stock|check_history|send_reminder","amount":number|null,"qty":number|null,"unit":"kg|litre|packet|pcs|bag|bottle"|null,"customerName":string|null,"itemName":string|null,"rawClause":"...","confidence":0-100}]}',
      'Rules:',
      '- "udhaar diya" / "udhaar liya" / "likho" => add_udhaar.',
      '- "jama" / "vasool" / "paid" / "wapas diya" => record_payment.',
      '- "stock mein add" / "aa gaya" / "restock" => add_stock.',
      '- "kam karo" / "becha" / "nikal" => deduct_stock.',
      '- "hisaab" / "kitna baki" / "balance" => check_history.',
      '- "reminder bhejo" / "bill whatsapp karo" => send_reminder.',
      '- Convert gram->kg (/1000), ml->litre (/1000), darjan->12 pcs.',
      custNames ? `Known customers: ${custNames}` : '',
      itemNames ? `Known items: ${itemNames}` : ''
    ].filter(Boolean).join('\n');

    const parts = [{ text: prompt }];
    if (typeof input === 'string') {
      parts.push({ text: `Utterance: ${input}` });
    } else if (typeof Blob !== 'undefined' && input instanceof Blob) {
      const b64 = await blobToBase64(input);
      parts.push({
        inlineData: {
          mimeType: (input.type || 'audio/webm').split(';')[0],
          data: b64
        }
      });
    } else {
      throw Object.assign(new Error('Unsupported input for Gemini parser'), { code: 'bad_input' });
    }

    const url = `${baseEndpoint}/${encodeURIComponent(model)}:generateContent`;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), opts.timeoutMs || 16000) : null;

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json'
          }
        }),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw Object.assign(new Error(`Gemini HTTP ${res.status}: ${body.slice(0, 140)}`), { code: 'http_error', status: res.status });
      }
      const data = await res.json();
      const text = (((data.candidates || [])[0] || {}).content || {}).parts?.[0]?.text || '';
      const cleaned = text.replace(/```json\s*|\s*```/gi, '').trim();
      const parsedJson = JSON.parse(cleaned);
      const transcript = String(parsedJson.transcript || (typeof input === 'string' ? input : '')).trim();
      const actions = mapGeminiActions(parsedJson.actions || [], customers, items);
      return { transcript, parsed: actions, raw: parsedJson };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /* ---- Voiceprint API ---- */
  function readVoiceprint() {
    const raw = lsGet(LS_VOICEPRINT);
    if (!raw) return null;
    try {
      const obj = JSON.parse(raw);
      if (obj && Array.isArray(obj.vector) && obj.vector.length === 32) return obj;
      return null;
    } catch (_) {
      return null;
    }
  }

  async function enrollSample(blobOrAudioBuffer, sampleRate) {
    const { samples, sampleRate: sr } = await decodeToPcm(blobOrAudioBuffer, sampleRate);
    return extractFeaturesFromSamples(samples, sr);
  }

  async function enroll(samplesList, opts = {}) {
    if (!Array.isArray(samplesList) || !samplesList.length) {
      return { ok: false, reason: 'no_samples' };
    }
    const vectors = [];
    let totalQuality = 0;
    for (const sample of samplesList) {
      // Allow pre-extracted result objects or raw audio blobs/buffers
      const feat = (sample && Array.isArray(sample.vector))
        ? { ok: true, vector: sample.vector, quality: sample.quality || 80 }
        : await enrollSample(sample, opts.sampleRate);
      if (!feat || !feat.ok) continue;
      vectors.push(feat.vector);
      totalQuality += feat.quality || 70;
    }
    if (!vectors.length) {
      return { ok: false, reason: 'not_enough_speech' };
    }
    const dim = vectors[0].length;
    const avg = new Array(dim).fill(0);
    for (const v of vectors) {
      for (let i = 0; i < dim; i++) avg[i] += v[i];
    }
    const meanVec = normalizeVector(avg.map(x => x / vectors.length));
    const record = {
      version: 1,
      vector: meanVec,
      sampleCount: vectors.length,
      quality: Math.round(totalQuality / vectors.length),
      enrolledAt: Date.now(),
      label: opts.label || 'Shop Owner'
    };
    lsSet(LS_VOICEPRINT, JSON.stringify(record));
    return {
      ok: true,
      sampleCount: record.sampleCount,
      quality: record.quality,
      enrolledAt: record.enrolledAt
    };
  }

  async function recordEnrollmentSample(durationMs = 2600) {
    if (state !== 'idle' && state !== 'error') {
      throw new Error('VoiceEngine is busy');
    }
    const micStream = await acquireMicStream();
    ensureAnalyser(micStream);
    setState('listening', { enrollment: true });
    startMediaRecorderOnStream(micStream);
    const mySession = ++sessionId;
    startLevelLoop(mySession);

    await new Promise(resolve => setTimeout(resolve, durationMs));
    const blob = await stopRecorderAndGetBlob();
    releaseHardware();
    setState('idle');

    if (!blob) return { ok: false, reason: 'empty_audio' };
    return enrollSample(blob);
  }

  async function verifySpeaker(audioInput, opts = {}) {
    const vp = readVoiceprint();
    const threshold = typeof opts.threshold === 'number' ? opts.threshold : cfg.threshold;
    const thresholdPct = Math.round(threshold * 100);
    if (!vp) {
      const check = {
        verified: true,
        score: 1,
        pct: 100,
        threshold,
        thresholdPct,
        reason: 'no_voiceprint_enrolled'
      };
      emit('onSpeakerCheck', check);
      return check;
    }
    if (!audioInput) {
      const check = {
        verified: false,
        score: 0,
        pct: 0,
        threshold,
        thresholdPct,
        reason: 'no_audio_captured'
      };
      emit('onSpeakerCheck', check);
      return check;
    }

    try {
      const feat = (audioInput && Array.isArray(audioInput.vector))
        ? { ok: true, vector: audioInput.vector }
        : await enrollSample(audioInput, opts.sampleRate);
      if (!feat || !feat.ok) {
        const check = {
          verified: false,
          score: 0,
          pct: 0,
          threshold,
          thresholdPct,
          reason: (feat && feat.reason) || 'not_enough_speech'
        };
        emit('onSpeakerCheck', check);
        return check;
      }
      const score = cosineSimilarity(feat.vector, vp.vector);
      const pct = Math.round(score * 100);
      const verified = score >= threshold;
      const check = {
        verified,
        score: +score.toFixed(4),
        pct,
        threshold,
        thresholdPct,
        reason: verified ? 'match' : 'mismatch'
      };
      emit('onSpeakerCheck', check);
      return check;
    } catch (err) {
      const check = {
        verified: false,
        score: 0,
        pct: 0,
        threshold,
        thresholdPct,
        reason: err.message || 'decode_error'
      };
      emit('onSpeakerCheck', check);
      return check;
    }
  }

  /* ---- Confirmation PIN helper (salted SHA-256 hash) ---- */
  function readPinRecord() {
    const raw = lsGet(LS_PIN);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (_) { return null; }
  }

  function hasPin() {
    const r = readPinRecord();
    return Boolean(r && r.hash && r.salt);
  }

  function setPin(pin) {
    const clean = String(pin || '').trim();
    if (!clean) {
      lsDel(LS_PIN);
      return { ok: true, cleared: true };
    }
    if (!/^\d{4,6}$/.test(clean)) {
      return { ok: false, reason: 'PIN must be 4 to 6 digits' };
    }
    const salt = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    const hash = sha256Hex(`${salt}:${clean}`);
    lsSet(LS_PIN, JSON.stringify({ v: 1, salt, hash, updatedAt: Date.now() }));
    return { ok: true };
  }

  function clearPin() {
    lsDel(LS_PIN);
  }

  function verifyPin(pin) {
    const r = readPinRecord();
    if (!r || !r.hash || !r.salt) return true; // PIN disabled
    const clean = String(pin || '').trim();
    return sha256Hex(`${r.salt}:${clean}`) === r.hash;
  }

  /* ---- Finalize captured utterance (shared across local / sarvam / gemini) ---- */
  async function finalizeCapture(mySession, audioBlob, alternatives, rawTranscript) {
    if (mySession !== sessionId || cancelRequested) {
      releaseHardware();
      if (state !== 'idle') setState('idle');
      return;
    }

    const durationMs = Math.max(0, Date.now() - startedAt);
    releaseHardware();
    setState('processing');

    // 1. Optional Owner Voiceprint verification
    let speakerCheck = null;
    if (cfg.lockEnabled && readVoiceprint()) {
      speakerCheck = await verifySpeaker(audioBlob);
      if (!speakerCheck.verified) {
        setState('locked', { speakerCheck });
        emit('onError', {
          code: 'speaker_mismatch',
          message: `Voice lock rejected (${speakerCheck.pct}% < ${speakerCheck.thresholdPct}%)`,
          recoverable: true,
          speakerCheck
        });
        return;
      }
    }

    const P = (typeof window !== 'undefined' && window.Parser) || (root && root.Parser) || null;
    const customers = contextData.customers || [];
    const items = contextData.items || [];

    // 2. Dispatch to active provider mode
    let transcript = '';
    let parsed = [];
    let confidence = 0;
    let source = cfg.mode;
    let fallbackNote = '';

    try {
      if (cfg.mode === 'sarvam' && cfg.sarvamKey && audioBlob) {
        const res = await transcribeWithSarvam(audioBlob, { lang: cfg.lang });
        transcript = res.transcript;
        if (P && transcript) {
          parsed = P.parse(transcript, customers, items);
          confidence = P.scoreConfidence(parsed);
        }
      } else if (cfg.mode === 'gemini' && cfg.geminiKey && (audioBlob || rawTranscript)) {
        const res = await parseWithGemini(audioBlob || rawTranscript, { customers, items });
        transcript = res.transcript;
        parsed = res.parsed || [];
        confidence = parsed.length
          ? Math.round(parsed.reduce((a, p) => a + (p.confidence || 0), 0) / parsed.length)
          : 0;
      } else {
        source = 'local';
        if (cfg.mode !== 'local' && !((cfg.mode === 'sarvam' && cfg.sarvamKey) || (cfg.mode === 'gemini' && cfg.geminiKey))) {
          fallbackNote = `${cfg.mode} key not set — fell back to local SpeechRecognition`;
        }
        const alts = alternatives && alternatives.length ? alternatives : (rawTranscript ? [rawTranscript] : []);
        const best = pickBestTranscript(alts, customers, items);
        transcript = best.transcript;
        parsed = best.parsed;
        confidence = best.confidence;
      }
    } catch (err) {
      // Graceful fallback to local Web Speech transcript + Parser on cloud failure/offline
      fallbackNote = `${cfg.mode} unavailable (${err.message || err.code}) — used local fallback`;
      emit('onError', { code: err.code || 'provider_fallback', message: fallbackNote, recoverable: true });
      source = 'local_fallback';
      const alts = alternatives && alternatives.length ? alternatives : (rawTranscript ? [rawTranscript] : []);
      const best = pickBestTranscript(alts, customers, items);
      transcript = best.transcript;
      parsed = best.parsed;
      confidence = best.confidence;
    }

    setState('idle');

    if (transcript) {
      emit('onTranscript', transcript, {
        isFinal: true,
        alternatives: alternatives || [transcript],
        lang: cfg.lang,
        source
      });
    }

    emit('onResult', {
      transcript,
      alternatives: alternatives || (transcript ? [transcript] : []),
      parsed,
      confidence,
      source,
      fallbackNote,
      speakerCheck,
      lang: cfg.lang,
      durationMs
    });
  }

  /* ---- Helper: resolve BCP-47 speech language ---- */
  function resolveSpeechLang(opts) {
    if (opts && (opts.lang === 'en-IN' || opts.lang === 'hi-IN')) return opts.lang;
    if (cfg.lang === 'auto') {
      const hint = (opts && opts.uiLang) || contextData.uiLang || 'en';
      return hint === 'en' ? 'en-IN' : 'hi-IN';
    }
    return cfg.lang || 'hi-IN';
  }

  /* ---- Helper: attach SpeechRecognition with clear error & level hooks ---- */
  function attachSpeechRecognition(mySession, caps, opts, dualCapture) {
    const SR = (typeof window !== 'undefined') && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) return null;

    const rec = new SR();
    rec.lang = resolveSpeechLang(opts);
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    // Avoid hung onend & duplicate utterances on Android/iOS Chrome
    rec.continuous = !caps.isMobile;

    rec.onaudiostart = () => {
      if (mySession !== sessionId) return;
      localSpeechPulseAt = Date.now();
    };
    rec.onsoundstart = () => {
      if (mySession !== sessionId) return;
      localSpeechActive = true;
      localSpeechPulseAt = Date.now();
    };
    rec.onspeechstart = () => {
      if (mySession !== sessionId) return;
      localSpeechActive = true;
      localSpeechPulseAt = Date.now();
    };
    rec.onspeechend = () => {
      if (mySession !== sessionId) return;
      localSpeechActive = false;
    };
    rec.onsoundend = () => {
      if (mySession !== sessionId) return;
      localSpeechActive = false;
    };

    rec.onresult = ev => {
      if (mySession !== sessionId || cancelRequested) return;
      localSpeechActive = true;
      localSpeechPulseAt = Date.now();
      const alts = [];
      for (let k = 0; k < 5; k++) {
        const parts = [];
        for (let i = 0; i < ev.results.length; i++) {
          const r = ev.results[i];
          parts.push(((r[k] || r[0]) && (r[k] || r[0]).transcript) || '');
        }
        const joined = parts.join(' ').trim();
        if (joined) alts.push(joined);
      }
      if (alts.length) {
        lastAlts = alts;
        lastTranscript = alts[0];
        const lastRes = ev.results[ev.results.length - 1];
        emit('onTranscript', lastTranscript, {
          isFinal: Boolean(lastRes && lastRes.isFinal),
          alternatives: alts,
          lang: rec.lang,
          source: 'local'
        });
      }
    };

    rec.onerror = ev => {
      if (mySession !== sessionId) return;
      const code = ev.error || 'speech_error';
      if (code === 'no-speech') {
        if (dualCapture && lastRms > 0.02) {
          emit('onError', {
            code: 'no_speech',
            message: 'Mic hears audio, but browser speech could not catch words — speak clearly or switch to Cloud STT.',
            recoverable: true
          });
        } else {
          emit('onError', {
            code: 'no_speech',
            message: "Didn't hear anything — tap the mic and speak clearly.",
            recoverable: true
          });
        }
        errorHandled = true;
        releaseHardware();
        setState('idle');
        return;
      }
      if (code === 'aborted') {
        if (!cancelRequested && !stopRequested && !errorHandled) {
          errorHandled = true;
          emit('onError', {
            code: 'aborted',
            message: 'Voice capture was interrupted — tap the mic to try again.',
            recoverable: true
          });
          releaseHardware();
          setState('idle');
        }
        return;
      }
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        errorHandled = true;
        cancelRequested = true;
        releaseHardware();
        setState('error', { code });
        emit('onError', {
          code,
          message: 'Microphone permission blocked. Click the lock icon in your browser address bar to allow Microphone access.',
          recoverable: false
        });
        return;
      }
      if (code === 'audio-capture') {
        errorHandled = true;
        releaseHardware();
        setState('error', { code });
        emit('onError', {
          code,
          message: 'No microphone found or another app is using it.',
          recoverable: true
        });
        return;
      }
      if (code === 'network') {
        errorHandled = true;
        releaseHardware();
        setState('error', { code });
        emit('onError', {
          code,
          message: 'Speech service needs an internet connection — check your network or type the command.',
          recoverable: true
        });
        return;
      }
      emit('onError', {
        code,
        message: `Microphone error: ${code}`,
        recoverable: true
      });
    };

    rec.onend = () => {
      if (mySession !== sessionId) return;
      if (errorHandled || cancelRequested) {
        releaseHardware();
        if (state !== 'error' && state !== 'idle') setState('idle');
        return;
      }
      if (stopRequested || state === 'listening') {
        if (stopFlushTimer) { clearTimeout(stopFlushTimer); stopFlushTimer = null; }
        if (mediaRecorder) {
          stopRecorderAndGetBlob().then(blob => {
            finalizeCapture(mySession, blob, lastAlts, lastTranscript);
          });
        } else {
          // Pure local mode: finalize immediately with the last captured transcript/alts
          finalizeCapture(mySession, null, lastAlts, lastTranscript);
        }
      }
    };

    return rec;
  }

  /* ---- Async Capture Path (Cloud STT/LLM or active Owner Voiceprint Lock) ---- */
  async function startAsyncCapture(opts, mySession, caps, useCloudAudio, needRecorder) {
    try {
      let micStream = null;
      if (caps.getUserMedia) {
        try {
          micStream = await acquireMicStream();
          ensureAnalyser(micStream);
        } catch (micErr) {
          if (needRecorder || useCloudAudio) throw micErr;
          micStream = null;
        }
      }

      if (mySession !== sessionId || cancelRequested) {
        releaseHardware();
        setState('idle');
        return;
      }

      if (cfg.autoCalibrate && analyser) {
        setState('calibrating');
        await runNoiseCalibration(cfg.calibrationMs, mySession);
        if (mySession !== sessionId || cancelRequested) {
          releaseHardware();
          setState('idle');
          return;
        }
      }

      setState('listening', { lang: resolveSpeechLang(opts), mode: cfg.mode });
      startLevelLoop(mySession);

      if (needRecorder && micStream) {
        startMediaRecorderOnStream(micStream);
      }

      maxTimer = setTimeout(() => {
        if (mySession === sessionId && state === 'listening') {
          stop({ cancel: false });
        }
      }, cfg.maxListenMs);

      // Start SpeechRecognition as preview/fallback when not conflicting on mobile/Safari
      const shouldStartSR = caps.speechRecognition && (!useCloudAudio || (!caps.isMobile && !caps.isSafari && !micStream));
      if (shouldStartSR) {
        const rec = attachSpeechRecognition(mySession, caps, opts, Boolean(micStream));
        if (rec) {
          speechRec = rec;
          try {
            rec.start();
          } catch (startErr) {
            if (!needRecorder) throw startErr;
          }
        }
      }
    } catch (err) {
      releaseHardware();
      const code = err.name === 'NotAllowedError' ? 'permission_denied' : (err.code || err.name || 'mic_error');
      setState('error', { code });
      emit('onError', {
        code,
        message: code === 'permission_denied'
          ? 'Microphone permission blocked. Click the lock icon in your browser address bar to allow Microphone access.'
          : (err.message || 'Could not start microphone'),
        recoverable: code !== 'permission_denied'
      });
    }
  }

  /* ---- Core Start (SYNCHRONOUS in local mode to preserve user gesture & avoid mic lock!) ---- */
  function start(opts = {}) {
    if (opts.customers || opts.items || opts.uiLang) {
      contextData = {
        customers: opts.customers || contextData.customers,
        items: opts.items || contextData.items,
        uiLang: opts.uiLang || contextData.uiLang
      };
    }

    if (state === 'calibrating' || state === 'listening' || state === 'processing') return;

    try {
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    } catch (_) {}

    const mySession = ++sessionId;
    cancelRequested = false;
    stopRequested = false;
    errorHandled = false;
    lastTranscript = '';
    lastAlts = [];
    localSpeechActive = false;
    localSpeechPulseAt = 0;
    startedAt = Date.now();

    const caps = detectCapabilities();
    const useCloudAudio = (cfg.mode === 'sarvam' && cfg.sarvamKey) || (cfg.mode === 'gemini' && cfg.geminiKey);
    const needRecorder = useCloudAudio || (cfg.lockEnabled && Boolean(readVoiceprint()));

    if (!useCloudAudio && !caps.speechRecognition && !needRecorder) {
      setState('error', { code: 'unsupported' });
      emit('onError', {
        code: 'unsupported',
        message: 'Speech recognition is not supported in this browser. Try Chrome/Edge or type your command.',
        recoverable: true
      });
      return;
    }

    // Pure local mode: call SpeechRecognition.start() SYNCHRONOUSLY inside the user gesture!
    // ZERO preceding await getUserMedia(), ZERO calibration delay, ZERO dual-stream mic lock!
    if (!useCloudAudio && !needRecorder && caps.speechRecognition) {
      const rec = attachSpeechRecognition(mySession, caps, opts, false);
      if (!rec) return;
      speechRec = rec;
      try {
        rec.start();
      } catch (startErr) {
        releaseHardware();
        const code = startErr.name || 'mic_error';
        setState('error', { code });
        emit('onError', {
          code,
          message: startErr.message || 'Could not start microphone — tap again.',
          recoverable: true
        });
        return;
      }

      setState('listening', { lang: rec.lang, mode: 'local' });
      startLocalLevelLoop(mySession);
      maxTimer = setTimeout(() => {
        if (mySession === sessionId && state === 'listening') {
          stop({ cancel: false });
        }
      }, cfg.maxListenMs);
      return;
    }

    // Cloud STT/LLM or active Voiceprint Lock: single getUserMedia + MediaRecorder path
    startAsyncCapture(opts, mySession, caps, useCloudAudio, needRecorder);
  }

  function stop(opts = {}) {
    const cancel = Boolean(opts.cancel);
    if (state === 'idle' || state === 'locked' || state === 'error') {
      if (cancel) setState('idle');
      return;
    }

    const mySession = sessionId;
    if (maxTimer != null) { clearTimeout(maxTimer); maxTimer = null; }

    if (cancel) {
      cancelRequested = true;
      releaseHardware();
      setState('idle');
      return;
    }

    stopRequested = true;

    // Wait for SpeechRecognition's real onend (NO arbitrary 600ms hack!)
    // with a generous safety fallback only if browser fails to fire onend.
    if (speechRec) {
      const r = speechRec;
      try { r.stop(); } catch (_) {}
      stopFlushTimer = setTimeout(() => {
        if (mySession !== sessionId) return;
        stopFlushTimer = null;
        stopRecorderAndGetBlob().then(blob => {
          finalizeCapture(mySession, blob, lastAlts, lastTranscript);
        });
      }, 1800);
    } else {
      stopRecorderAndGetBlob().then(blob => {
        finalizeCapture(mySession, blob, lastAlts, lastTranscript);
      });
    }
  }

  function toggle(opts) {
    if (state === 'listening' || state === 'calibrating') stop({ cancel: false });
    else start(opts);
  }

  function cancel() {
    stop({ cancel: true });
  }

  /* ---- Push-to-Talk & Keyboard Bindings ---- */
  function bindPushToTalk(el, opts = {}) {
    if (!el || typeof el.addEventListener !== 'function') return () => {};
    let activePointerId = null;
    let downAt = 0;

    const onDown = e => {
      if (e.button != null && e.button !== 0) return;
      if (cfg.triggerMode !== 'ptt') return;
      e.preventDefault();
      activePointerId = e.pointerId != null ? e.pointerId : 'mouse';
      downAt = Date.now();
      try { el.setPointerCapture && e.pointerId != null && el.setPointerCapture(e.pointerId); } catch (_) {}
      start(opts);
    };

    const onUp = e => {
      if (cfg.triggerMode !== 'ptt') return;
      if (activePointerId == null) return;
      if (e.pointerId != null && activePointerId !== 'mouse' && e.pointerId !== activePointerId) return;
      activePointerId = null;
      const heldMs = Date.now() - downAt;
      stop({ cancel: heldMs < 140 }); // ignore accidental micro-tap in PTT mode
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);

    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }

  function bindKeyboard(opts = {}) {
    if (typeof window === 'undefined') return () => {};
    let spaceHeld = false;

    const isEditable = target => {
      if (!target) return false;
      const tag = (target.tagName || '').toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(target.isContentEditable);
    };

    const onKeyDown = e => {
      if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditable(e.target)) return;
      if (typeof opts.canTrigger === 'function' && !opts.canTrigger()) return;
      e.preventDefault();
      if (cfg.triggerMode === 'ptt') {
        if (!spaceHeld) {
          spaceHeld = true;
          start(opts);
        }
      } else {
        toggle(opts);
      }
    };

    const onKeyUp = e => {
      if (e.code !== 'Space') return;
      if (cfg.triggerMode === 'ptt' && spaceHeld) {
        spaceHeld = false;
        stop({ cancel: false });
      }
    };

    const onEscape = e => {
      if (e.key === 'Escape' && (state === 'listening' || state === 'calibrating')) {
        cancel();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('keydown', onEscape);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('keydown', onEscape);
    };
  }

  /* ---- Ensure mic turns off on tab close / hide ---- */
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', () => {
      cancelRequested = true;
      releaseHardware();
    });
  }

  /* ---- Public Engine API ---- */
  const VoiceEngine = {
    SECURITY_NOTE,
    CLOUD_PRIVACY_NOTE,
    THRESHOLD_PRESETS,

    /* Lifecycle & callbacks */
    configure(opts = {}) {
      ['onState', 'onLevel', 'onTranscript', 'onResult', 'onError', 'onSpeakerCheck'].forEach(k => {
        if (typeof opts[k] === 'function') {
          listeners[k].clear();
          listeners[k].add(opts[k]);
        }
      });
      if (opts.customers || opts.items) {
        contextData = {
          customers: opts.customers || contextData.customers,
          items: opts.items || contextData.items
        };
      }
      if (opts.mode) VoiceEngine.setMode(opts.mode);
      if (opts.lang) VoiceEngine.setLang(opts.lang);
      if (opts.triggerMode) VoiceEngine.setTriggerMode(opts.triggerMode);
      if (typeof opts.autoCalibrate === 'boolean') { cfg.autoCalibrate = opts.autoCalibrate; saveCfg(); }
      if (typeof opts.lockEnabled === 'boolean') VoiceEngine.setLockEnabled(opts.lockEnabled);
      if (opts.threshold != null) VoiceEngine.setThreshold(opts.threshold);
      if (opts.providerConfig) VoiceEngine.setProviderConfig(opts.providerConfig);
      return VoiceEngine;
    },

    on(event, fn) {
      if (listeners[event] && typeof fn === 'function') {
        listeners[event].add(fn);
        return () => listeners[event].delete(fn);
      }
      return () => {};
    },

    off(event, fn) {
      if (listeners[event]) listeners[event].delete(fn);
    },

    setContext({ customers, items, uiLang } = {}) {
      if (Array.isArray(customers)) contextData.customers = customers;
      if (Array.isArray(items)) contextData.items = items;
      if (typeof uiLang === 'string') contextData.uiLang = uiLang;
    },

    /* Capture controls */
    start,
    stop,
    toggle,
    cancel,
    bindPushToTalk,
    bindKeyboard,

    async calibrate(durationMs = 450) {
      if (state !== 'idle' && state !== 'error') return noiseFloor;
      const mySession = ++sessionId;
      try {
        const micStream = await acquireMicStream();
        ensureAnalyser(micStream);
        setState('calibrating');
        const floor = await runNoiseCalibration(durationMs, mySession);
        releaseHardware();
        setState('idle');
        return floor;
      } catch (err) {
        releaseHardware();
        setState('idle');
        emit('onError', { code: err.name || 'calibration_error', message: err.message, recoverable: true });
        return noiseFloor;
      }
    },

    reset() {
      cancelRequested = true;
      releaseHardware();
      setState('idle');
    },

    destroy() {
      cancelRequested = true;
      releaseHardware();
      Object.values(listeners).forEach(s => s.clear());
      state = 'idle';
    },

    /* Settings & providers */
    setMode(mode) {
      if (mode === 'local' || mode === 'sarvam' || mode === 'gemini') {
        cfg.mode = mode;
        saveCfg();
      }
      return cfg.mode;
    },

    setLang(lang) {
      if (lang === 'hi-IN' || lang === 'en-IN' || lang === 'auto') {
        cfg.lang = lang;
        saveCfg();
      }
      return cfg.lang;
    },

    setTriggerMode(mode) {
      if (mode === 'tap' || mode === 'ptt') {
        cfg.triggerMode = mode;
        saveCfg();
      }
      return cfg.triggerMode;
    },

    setProviderConfig(opts = {}) {
      if (typeof opts.sarvamKey === 'string') cfg.sarvamKey = opts.sarvamKey.trim();
      if (typeof opts.sarvamEndpoint === 'string' && opts.sarvamEndpoint.trim()) cfg.sarvamEndpoint = opts.sarvamEndpoint.trim();
      if (typeof opts.sarvamModel === 'string' && opts.sarvamModel.trim()) cfg.sarvamModel = opts.sarvamModel.trim();
      if (typeof opts.geminiKey === 'string') cfg.geminiKey = opts.geminiKey.trim();
      if (typeof opts.geminiEndpoint === 'string' && opts.geminiEndpoint.trim()) cfg.geminiEndpoint = opts.geminiEndpoint.trim();
      if (typeof opts.geminiModel === 'string' && opts.geminiModel.trim()) cfg.geminiModel = opts.geminiModel.trim();
      if (typeof opts.persistKeys === 'boolean') cfg.persistKeys = opts.persistKeys;
      saveCfg();
      return VoiceEngine.getConfig();
    },

    setLockEnabled(enabled) {
      cfg.lockEnabled = Boolean(enabled);
      saveCfg();
      return cfg.lockEnabled;
    },

    isLockEnabled() {
      return Boolean(cfg.lockEnabled);
    },

    setThreshold(val) {
      if (typeof val === 'string' && val in THRESHOLD_PRESETS) {
        cfg.thresholdPreset = val;
        cfg.threshold = THRESHOLD_PRESETS[val];
      } else if (typeof val === 'number' && !Number.isNaN(val)) {
        cfg.threshold = Math.max(0.5, Math.min(0.98, val));
        cfg.thresholdPreset =
          val <= 0.75 ? 'low' : val >= 0.84 ? 'strict' : 'medium';
      }
      saveCfg();
      return cfg.threshold;
    },

    /* Direct adapter hooks */
    transcribeWithSarvam,
    parseWithGemini,
    pickBestTranscript,

    /* Voiceprint security layer */
    hasVoiceprint() {
      return Boolean(readVoiceprint());
    },

    getVoiceprintMeta() {
      const vp = readVoiceprint();
      if (!vp) return null;
      return {
        sampleCount: vp.sampleCount,
        quality: vp.quality,
        enrolledAt: vp.enrolledAt,
        label: vp.label || 'Shop Owner',
        dimensions: vp.vector.length
      };
    },

    clearVoiceprint() {
      lsDel(LS_VOICEPRINT);
      if (state === 'locked') setState('idle');
    },

    enrollSample,
    enroll,
    recordEnrollmentSample,
    verifySpeaker,
    verify: verifySpeaker,
    _extractFeaturesFromSamples: extractFeaturesFromSamples,
    _cosineSimilarity: cosineSimilarity,

    /* Confirmation PIN helper */
    hasPin,
    setPin,
    clearPin,
    verifyPin,

    /* State & capabilities */
    isSupported() {
      const c = detectCapabilities();
      return Boolean(c.speechRecognition || (c.getUserMedia && c.mediaRecorder));
    },

    getCapabilities: detectCapabilities,

    getState() {
      return state;
    },

    getConfig() {
      return {
        mode: cfg.mode,
        lang: cfg.lang,
        triggerMode: cfg.triggerMode,
        autoCalibrate: cfg.autoCalibrate,
        lockEnabled: cfg.lockEnabled,
        threshold: cfg.threshold,
        thresholdPreset: cfg.thresholdPreset,
        noiseFloor: +noiseFloor.toFixed(4),
        hasVoiceprint: Boolean(readVoiceprint()),
        hasPin: hasPin(),
        hasSarvamKey: Boolean(cfg.sarvamKey),
        hasGeminiKey: Boolean(cfg.geminiKey),
        sarvamEndpoint: cfg.sarvamEndpoint,
        sarvamModel: cfg.sarvamModel,
        geminiEndpoint: cfg.geminiEndpoint,
        geminiModel: cfg.geminiModel,
        persistKeys: cfg.persistKeys
      };
    }
  };

  if (typeof window !== 'undefined') window.VoiceEngine = VoiceEngine;
  if (root && root !== (typeof window !== 'undefined' ? window : null)) root.VoiceEngine = VoiceEngine;
  if (typeof module !== 'undefined' && module.exports) module.exports = VoiceEngine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
