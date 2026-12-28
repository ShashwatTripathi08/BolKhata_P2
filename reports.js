/* BolKhata P2 — Offline QR Code Generator, UPI/WhatsApp Helpers, Period Analytics, CSV & Printable PDF Statements */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Reports = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  /* =========================================================================
   * 1. Pure Offline ISO/IEC 18004 QR Code Encoder (Byte mode, EC Level M, V1–V10)
   *    Zero dependencies. Produces scannable standards-compliant QR codes.
   * ========================================================================= */

  // GF(256) with primitive polynomial 0x11D (x^8 + x^4 + x^3 + x^2 + 1)
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGf() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  // ISO/IEC 18004 EC Level M specifications for Versions 1..10
  // Format: [maxBytes, totalDataBytes, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data, alignCenters]
  const QR_SPEC_M = [
    null,
    [14,  16,  10, 1, 16, 0, 0,  []],
    [26,  28,  16, 1, 28, 0, 0,  [6, 18]],
    [42,  44,  26, 1, 44, 0, 0,  [6, 22]],
    [62,  64,  18, 2, 32, 0, 0,  [6, 26]],
    [84,  86,  24, 2, 43, 0, 0,  [6, 30]],
    [106, 108, 16, 4, 27, 0, 0,  [6, 34]],
    [122, 124, 18, 4, 31, 0, 0,  [6, 22, 38]],
    [152, 154, 22, 2, 38, 2, 39, [6, 24, 42]],
    [180, 182, 22, 3, 36, 2, 37, [6, 26, 46]],
    [213, 216, 26, 4, 43, 1, 44, [6, 28, 50]]
  ];

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(String(str)));
    }
    const s = String(str);
    const out = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const c2 = s.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return out;
  }

  function pickVersion(byteLen) {
    for (let v = 1; v < QR_SPEC_M.length; v++) {
      if (byteLen <= QR_SPEC_M[v][0]) return v;
    }
    throw new Error('QR payload too large (' + byteLen + ' bytes; max 213 for V10-M)');
  }

  function buildCodewords(bytes, version) {
    const spec = QR_SPEC_M[version];
    const totalData = spec[1];
    const ecPerBlock = spec[2];
    const g1Blocks = spec[3];
    const g1Data = spec[4];
    const g2Blocks = spec[5];
    const g2Data = spec[6];

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    // Mode indicator: Byte = 0100
    pushBits(0b0100, 4);
    // Character count indicator: 8 bits for V1-V9, 16 bits for V10+
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    // Terminator (up to 4 zero bits)
    const maxDataBits = totalData * 8;
    const termLen = Math.min(4, maxDataBits - bits.length);
    pushBits(0, termLen);

    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    // Convert to data bytes
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }

    // Pad codewords alternating 0xEC, 0x11
    let padToggle = 0;
    while (data.length < totalData) {
      data.push(padToggle === 0 ? 0xec : 0x11);
      padToggle ^= 1;
    }

    // Split into blocks & compute Reed-Solomon EC codewords
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < g1Blocks; i++) {
      const blk = data.slice(offset, offset + g1Data);
      offset += g1Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsRemainder(blk, ecPerBlock));
    }
    for (let i = 0; i < g2Blocks; i++) {
      const blk = data.slice(offset, offset + g2Data);
      offset += g2Data;
      dataBlocks.push(blk);
      ecBlocks.push(rsRemainder(blk, ecPerBlock));
    }

    // Interleave data codewords, then EC codewords
    const out = [];
    const maxDataBlockLen = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxDataBlockLen; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) out.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        out.push(ecBlocks[b][i]);
      }
    }
    return out;
  }

  function bchFormatBits(maskPattern) {
    // EC Level M = 0b00
    const data = (0b00 << 3) | (maskPattern & 7);
    let rem = data << 10;
    const gen = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= gen << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function bchVersionBits(version) {
    let rem = version << 12;
    const gen = 0x1f25;
    for (let i = 17; i >= 12; i--) {
      if ((rem >>> i) & 1) rem ^= gen << (i - 12);
    }
    return (version << 12) | rem;
  }

  function makeMatrix(size) {
    const m = Array.from({ length: size }, () => new Uint8Array(size));
    const fn = Array.from({ length: size }, () => new Uint8Array(size));
    return { m, fn };
  }

  function placeFinder(m, fn, size, top, left) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r, cc = left + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const isDark = inOuter && (
          r === 0 || r === 6 || c === 0 || c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        );
        m[rr][cc] = isDark ? 1 : 0;
        fn[rr][cc] = 1;
      }
    }
  }

  function placeAlignment(m, fn, centers) {
    if (!centers.length) return;
    const last = centers.length - 1;
    for (let i = 0; i < centers.length; i++) {
      for (let j = 0; j < centers.length; j++) {
        // Skip overlaps with the 3 finder patterns
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
        const cr = centers[i], cc = centers[j];
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
            m[cr + r][cc + c] = dark ? 1 : 0;
            fn[cr + r][cc + c] = 1;
          }
        }
      }
    }
  }

  function reserveFormatAreas(fn, size) {
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        fn[8][i] = 1;
        fn[i][8] = 1;
      }
    }
    for (let i = size - 8; i < size; i++) {
      fn[8][i] = 1;
      fn[i][8] = 1;
    }
  }

  function placeVersionInfo(m, fn, size, version) {
    if (version < 7) return;
    const bits = bchVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = (bits >>> i) & 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      m[a][b] = bit;
      fn[a][b] = 1;
      m[b][a] = bit;
      fn[b][a] = 1;
    }
  }

  function placeFormatInfo(m, size, maskPattern) {
    const fmt = bchFormatBits(maskPattern);
    const coords1 = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >>> (14 - i)) & 1;
      m[coords1[i][0]][coords1[i][1]] = bit;
    }
    for (let i = 0; i < 7; i++) {
      m[size - 1 - i][8] = (fmt >>> (14 - i)) & 1;
    }
    for (let i = 0; i < 8; i++) {
      m[8][size - 8 + i] = (fmt >>> (7 - i)) & 1;
    }
    // Always-dark module per ISO/IEC 18004
    m[size - 8][8] = 1;
  }

  function maskFn(maskId, r, c) {
    switch (maskId) {
      case 0: return ((r + c) % 2) === 0;
      case 1: return (r % 2) === 0;
      case 2: return (c % 3) === 0;
      case 3: return ((r + c) % 3) === 0;
      case 4: return ((Math.floor(r / 2) + Math.floor(c / 3)) % 2) === 0;
      case 5: return (((r * c) % 2) + ((r * c) % 3)) === 0;
      case 6: return ((((r * c) % 2) + ((r * c) % 3)) % 2) === 0;
      case 7: return ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0;
      default: return false;
    }
  }

  function penaltyScore(m, size) {
    let score = 0;

    // Rule 1: 5+ consecutive same-color modules in row/col
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (m[r][c] === m[r][c - 1]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (m[r][c] === m[r - 1][c]) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }

    // Rule 2: 2x2 same-color blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
      }
    }

    // Rule 3: finder-like 1:1:3:1:1 patterns with 4 light modules on either side
    const isPattern = (arr) => {
      for (let i = 0; i <= arr.length - 11; i++) {
        const p1 = arr[i] === 1 && arr[i+1] === 0 && arr[i+2] === 1 && arr[i+3] === 1 && arr[i+4] === 1 &&
                   arr[i+5] === 0 && arr[i+6] === 1 && arr[i+7] === 0 && arr[i+8] === 0 && arr[i+9] === 0 && arr[i+10] === 0;
        const p2 = arr[i] === 0 && arr[i+1] === 0 && arr[i+2] === 0 && arr[i+3] === 0 && arr[i+4] === 1 &&
                   arr[i+5] === 0 && arr[i+6] === 1 && arr[i+7] === 1 && arr[i+8] === 1 && arr[i+9] === 0 && arr[i+10] === 1;
        if (p1 || p2) score += 40;
      }
    };
    const colBuf = new Uint8Array(size);
    for (let r = 0; r < size; r++) isPattern(m[r]);
    for (let c = 0; c < size; c++) {
      for (let r = 0; r < size; r++) colBuf[r] = m[r][c];
      isPattern(colBuf);
    }

    // Rule 4: dark module balance vs 50%
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) dark += m[r][c];
    }
    const pct = (dark * 100) / (size * size);
    const prev5 = Math.abs(Math.floor(pct / 5) * 5 - 50) / 5;
    const next5 = Math.abs(Math.ceil(pct / 5) * 5 - 50) / 5;
    score += Math.min(prev5, next5) * 10;

    return score;
  }

  function encodeQrMatrix(text) {
    const bytes = utf8Bytes(text);
    const version = pickVersion(bytes.length);
    const size = version * 4 + 17;
    const codewords = buildCodewords(bytes, version);
    const { m: base, fn } = makeMatrix(size);

    // Finder patterns + separators
    placeFinder(base, fn, size, 0, 0);
    placeFinder(base, fn, size, 0, size - 7);
    placeFinder(base, fn, size, size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const bit = i % 2 === 0 ? 1 : 0;
      base[6][i] = bit; fn[6][i] = 1;
      base[i][6] = bit; fn[i][6] = 1;
    }

    // Alignment patterns
    placeAlignment(base, fn, QR_SPEC_M[version][7]);

    // Reserve format areas + dark module + version info
    reserveFormatAreas(fn, size);
    base[size - 8][8] = 1;
    fn[size - 8][8] = 1;
    placeVersionInfo(base, fn, size, version);

    // Place data & EC bits in zigzag order
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--; // Skip vertical timing column
      for (let i = 0; i < size; i++) {
        const r = upward ? size - 1 - i : i;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!fn[r][c]) {
            const bit = bitIdx < totalBits
              ? (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1
              : 0;
            base[r][c] = bit;
            bitIdx++;
          }
        }
      }
      upward = !upward;
    }

    // Evaluate all 8 mask patterns & select lowest penalty
    let bestMask = 0;
    let bestScore = Infinity;
    let bestMatrix = null;

    for (let maskId = 0; maskId < 8; maskId++) {
      const cand = base.map((row) => new Uint8Array(row));
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!fn[r][c] && maskFn(maskId, r, c)) cand[r][c] ^= 1;
        }
      }
      placeFormatInfo(cand, size, maskId);
      const sc = penaltyScore(cand, size);
      if (sc < bestScore) {
        bestScore = sc;
        bestMask = maskId;
        bestMatrix = cand;
      }
    }

    return {
      version: version,
      ecLevel: 'M',
      mask: bestMask,
      size: size,
      modules: bestMatrix.map((row) => Array.from(row))
    };
  }

  function renderQrSvg(text, size, opts) {
    const o = opts || {};
    const px = Number(size) > 0 ? Number(size) : 200;
    const quiet = typeof o.quiet === 'number' ? Math.max(0, o.quiet) : 4;
    const fg = o.fg || '#000000';
    const bg = o.bg || '#FFFFFF';
    const label = escAttr(o.label || 'QR Code');

    const qr = encodeQrMatrix(text);
    const total = qr.size + quiet * 2;
    const paths = [];

    // Run-length encode horizontal dark segments into a single crisp SVG path
    for (let r = 0; r < qr.size; r++) {
      const row = qr.modules[r];
      let c = 0;
      while (c < qr.size) {
        if (row[c]) {
          const start = c;
          while (c < qr.size && row[c]) c++;
          paths.push('M' + (start + quiet) + ',' + (r + quiet) + 'h' + (c - start) + 'v1h-' + (c - start) + 'z');
        } else {
          c++;
        }
      }
    }

    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '"' +
      ' width="' + px + '" height="' + px + '" role="img" aria-label="' + label + '"' +
      ' shape-rendering="crispEdges" style="display:block;max-width:100%;height:auto">' +
      '<rect width="' + total + '" height="' + total + '" fill="' + escAttr(bg) + '"/>' +
      '<path d="' + paths.join('') + '" fill="' + escAttr(fg) + '"/>' +
      '</svg>'
    );
  }

  /* =========================================================================
   * 2. Formatting & Escaping Helpers
   * ========================================================================= */

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return ch === '&' ? '&amp;'
        : ch === '<' ? '&lt;'
        : ch === '>' ? '&gt;'
        : ch === '"' ? '&quot;'
        : '&#39;';
    });
  }

  function escAttr(s) {
    return escHtml(s);
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatInr(n) {
    const val = Number(n) || 0;
    const abs = Math.abs(val);
    const str = abs.toLocaleString('en-IN', {
      minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2
    });
    return (val < 0 ? '−₹' : '₹') + str;
  }

  function formatDate(ts) {
    const d = new Date(ts);
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function formatTime(ts) {
    const d = new Date(ts);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function formatShortDate(ts) {
    const d = new Date(ts);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function monthLabel(year, month) {
    return new Date(year, month, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
  }

  function isVoiceEntry(e) {
    return e && (e.src === 'voice' || e.v === true);
  }

  function cleanIndianPhone(phone) {
    const digits = String(phone || '').replace(/\D+/g, '');
    if (digits.length === 10) return digits;
    if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
    if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
    return digits.slice(-10);
  }

  /* =========================================================================
   * 3. UPI Deep-Link & QR Code Rendering
   * ========================================================================= */

  const QR_MAX_BYTES = 213; // ISO/IEC 18004 V10-M maximum byte payload

  function sliceCodePoints(str, maxCp) {
    return Array.from(String(str || '').trim()).slice(0, maxCp).join('');
  }

  function trimToEncodedBytes(str, maxBytes) {
    if (maxBytes <= 0) return '';
    const chars = Array.from(String(str || '').trim());
    let out = '';
    let used = 0;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const encLen = encodeURIComponent(ch).length;
      if (used + encLen > maxBytes) break;
      out += ch;
      used += encLen;
    }
    return out.trim();
  }

  function buildUpiUrl(params) {
    const p = params || {};
    const pa = String(p.pa || '').trim();
    if (!pa) return '';

    const parts = ['pa=' + encodeURIComponent(pa)];
    const pn = sliceCodePoints(p.pn, 60);
    if (pn) parts.push('pn=' + encodeURIComponent(pn));

    const amt = Number(p.am);
    if (isFinite(amt) && amt > 0) {
      parts.push('am=' + amt.toFixed(2));
    }

    parts.push('cu=INR');

    const tn = sliceCodePoints(p.tn, 80);
    if (tn) parts.push('tn=' + encodeURIComponent(tn));

    const tr = sliceCodePoints(p.tr, 35);
    if (tr) parts.push('tr=' + encodeURIComponent(tr));

    const full = 'upi://pay?' + parts.join('&');
    if (typeof p.maxBytes === 'number' && isFinite(p.maxBytes) && utf8Bytes(full).length > p.maxBytes) {
      return buildUpiUrlForQr(p, p.maxBytes);
    }
    return full;
  }

  function buildUpiUrlForQr(params, maxBytes) {
    const p = params || {};
    const limit = typeof maxBytes === 'number' && maxBytes > 0 ? maxBytes : QR_MAX_BYTES;
    const pa = String(p.pa || '').trim();
    if (!pa) return '';

    const amt = Number(p.am);
    const hasAmt = isFinite(amt) && amt > 0;
    const baseParts = ['pa=' + encodeURIComponent(pa)];
    if (hasAmt) baseParts.push('am=' + amt.toFixed(2));
    baseParts.push('cu=INR');

    const assemble = function (pnVal, tnVal, trVal) {
      const segs = ['pa=' + encodeURIComponent(pa)];
      if (pnVal) segs.push('pn=' + encodeURIComponent(pnVal));
      if (hasAmt) segs.push('am=' + amt.toFixed(2));
      segs.push('cu=INR');
      if (tnVal) segs.push('tn=' + encodeURIComponent(tnVal));
      if (trVal) segs.push('tr=' + encodeURIComponent(trVal));
      return 'upi://pay?' + segs.join('&');
    };

    const pnFull = sliceCodePoints(p.pn, 60);
    const tnFull = sliceCodePoints(p.tn, 80);
    const trFull = sliceCodePoints(p.tr, 35);

    // 1. Full URL if it fits
    let cand = assemble(pnFull, tnFull, trFull);
    if (utf8Bytes(cand).length <= limit) return cand;

    // 2. Drop tr
    cand = assemble(pnFull, tnFull, '');
    if (utf8Bytes(cand).length <= limit) return cand;

    // 3. Keep pn intact if possible, shrink/drop tn to fit remaining byte budget
    if (tnFull) {
      const withoutTn = assemble(pnFull, '', '');
      const remForTn = limit - utf8Bytes(withoutTn).length - 4; // '&tn='
      if (remForTn >= 6) {
        const tnTrim = trimToEncodedBytes(tnFull, remForTn);
        if (tnTrim) {
          cand = assemble(pnFull, tnTrim, '');
          if (utf8Bytes(cand).length <= limit) return cand;
        }
      }
    }

    // 4. Drop tn, shrink/drop pn to fit remaining byte budget
    const baseUrl = 'upi://pay?' + baseParts.join('&');
    if (pnFull) {
      const remForPn = limit - utf8Bytes(baseUrl).length - 4; // '&pn='
      if (remForPn >= 6) {
        const pnTrim = trimToEncodedBytes(pnFull, remForPn);
        if (pnTrim) {
          cand = assemble(pnTrim, '', '');
          if (utf8Bytes(cand).length <= limit) return cand;
        }
      }
    }

    // 5. Minimal guaranteed core: pa + am + cu=INR
    if (utf8Bytes(baseUrl).length <= limit) return baseUrl;

    // 6. Last resort: drop amount so pa + cu=INR fits
    return 'upi://pay?pa=' + encodeURIComponent(pa) + '&cu=INR';
  }

  function qrFallbackSvg(size, msg) {
    const px = Number(size) > 0 ? Number(size) : 200;
    const text = escHtml(msg || 'QR unavailable — pay via UPI ID');
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"' +
      ' width="' + px + '" height="' + px + '" role="img" aria-label="' + text + '">' +
      '<rect x="2" y="2" width="196" height="196" rx="12" fill="#FFFDF7" stroke="#1A1A1A" stroke-width="3"/>' +
      '<text x="100" y="96" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#034F46">UPI QR Unavailable</text>' +
      '<text x="100" y="116" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="#5C5C57">Pay directly via UPI ID</text>' +
      '</svg>'
    );
  }

  function renderUpiQrSvg(params, size) {
    const url = buildUpiUrlForQr(params, QR_MAX_BYTES);
    if (!url) return '';
    try {
      return renderQrSvg(url, size || 200, {
        quiet: 4,
        fg: '#000000',
        bg: '#FFFFFF',
        label: 'UPI Payment QR Code for ' + ((params && params.pn) || (params && params.pa) || 'merchant')
      });
    } catch (err) {
      return qrFallbackSvg(size, 'UPI ID too long for QR code');
    }
  }

  /* =========================================================================
   * 4. WhatsApp Payment Reminder Builder
   * ========================================================================= */

  function normalizeLang(lang) {
    const l = String(lang || 'en').toLowerCase().trim();
    if (l === 'hi' || l === 'hindi' || l.startsWith('hi-')) return 'hi';
    if (l === 'hinglish' || l === 'hi-en') return 'hinglish';
    return 'en';
  }

  function formatLinesText(entry, lang) {
    if (!entry || !Array.isArray(entry.lines) || !entry.lines.length) return '';
    const parts = entry.lines.map(function (ln) {
      const qty = Number(ln.qty) || 0;
      const unit = ln.unit ? (' ' + ln.unit) : '';
      const rate = Number(ln.rate) || 0;
      const tot = Number(ln.total) || +(qty * rate).toFixed(2);
      return ln.name + ' ' + qty + unit + ' × ' + formatInr(rate) + ' = ' + formatInr(tot);
    });
    const gstRate = Number(entry.gstRate) || 0;
    const gstAmt = Number(entry.gstAmt) || 0;
    if (gstRate > 0 || gstAmt > 0) {
      const gstLbl = lang === 'hi' ? 'GST' : 'GST';
      parts.push(gstLbl + (gstRate > 0 ? ' ' + gstRate + '%' : '') + ': ' + formatInr(gstAmt));
    }
    return parts.join(', ');
  }

  function buildWhatsAppReminder(opts) {
    const o = opts || {};
    const shop = typeof o.shop === 'string' ? o.shop : ((o.shop && o.shop.shop) || 'BolKhata Store');
    const shopGst = String(o.gst || (o.shop && o.shop.gst) || '').trim();
    const upi = String(o.upi || (o.shop && o.shop.upi) || '').trim();
    const cust = o.customer || {};
    const name = String(cust.name || 'Customer').trim();
    const bal = Number(cust.bal) || 0;
    const lang = normalizeLang(o.lang || 'en');
    const phone10 = cleanIndianPhone(cust.phone);

    const recent = (Array.isArray(o.entries) ? o.entries : [])
      .filter(function (e) {
        if (!e || e.type === 'stock' || e.partyType === 'supplier') return false;
        if (cust.id && e.cid) return e.cid === cust.id;
        return e.c === cust.name;
      })
      .sort(function (a, b) { return b.t - a.t; })
      .slice(0, 5);

    const noteLabel = lang === 'en' ? 'Payment - ' : (lang === 'hi' ? 'भुगतान - ' : 'Khata payment - ');
    const upiLink = upi ? buildUpiUrl({
      pa: upi,
      pn: shop,
      am: bal > 0 ? bal : 0,
      tn: noteLabel + name
    }) : '';

    const itemLines = recent.map(function (e) {
      const sign = e.type === 'jama' ? '−' : '+';
      const label = lang === 'en'
        ? (e.type === 'jama' ? 'Payment' : 'Credit')
        : (lang === 'hi'
            ? (e.type === 'jama' ? 'जमा' : 'उधार')
            : (e.type === 'jama' ? 'Jama' : 'Udhaar'));
      const breakdown = formatLinesText(e, lang);
      const detail = breakdown || e.note || '';
      return '• ' + formatShortDate(e.t) + ' | ' + label + ' ' + sign + formatInr(e.amt) + (detail ? ' (' + detail + ')' : '');
    });

    const shopHeader = shop + (shopGst ? ' (GSTIN: ' + shopGst + ')' : '');
    let msg = '';
    if (lang === 'hi') {
      msg += 'नमस्ते ' + name + ' जी,\n';
      msg += shopHeader + ' से आपका खाता अपडेट:\n';
      if (bal > 0) msg += '\nकुल बकाया राशि: ' + formatInr(bal) + '\n';
      else if (bal < 0) msg += '\nआपका एडवांस जमा: ' + formatInr(Math.abs(bal)) + '\n';
      else msg += '\nआपका खाता पूरी तरह चुकता है। धन्यवाद!\n';
      if (itemLines.length) msg += '\nहाल के लेन-देन:\n' + itemLines.join('\n') + '\n';
      if (bal > 0 && upi) {
        msg += '\nUPI से भुगतान करें: ' + upi;
        if (upiLink) msg += '\n' + upiLink;
      }
      msg += '\n\nधन्यवाद 🙏\n— ' + shop;
    } else if (lang === 'en') {
      msg += 'Hello ' + name + ',\n';
      msg += 'Friendly balance update from ' + shopHeader + ':\n';
      if (bal > 0) msg += '\nPending balance: ' + formatInr(bal) + '\n';
      else if (bal < 0) msg += '\nAdvance balance: ' + formatInr(Math.abs(bal)) + '\n';
      else msg += '\nYour balance is fully settled. Thank you!\n';
      if (itemLines.length) msg += '\nRecent entries:\n' + itemLines.join('\n') + '\n';
      if (bal > 0 && upi) {
        msg += '\nPay easily via UPI: ' + upi;
        if (upiLink) msg += '\n' + upiLink;
      }
      msg += '\n\nThank you!\n— ' + shop;
    } else {
      msg += 'Namaste ' + name + ' ji,\n';
      msg += shopHeader + ' se aapka friendly khata reminder:\n';
      if (bal > 0) msg += '\nTotal Baki: ' + formatInr(bal) + '\n';
      else if (bal < 0) msg += '\nAdvance Jama: ' + formatInr(Math.abs(bal)) + '\n';
      else msg += '\nAapka hisaab clear hai. Shukriya!\n';
      if (itemLines.length) msg += '\nHaal ki entries:\n' + itemLines.join('\n') + '\n';
      if (bal > 0 && upi) {
        msg += '\nUPI se pay karein: ' + upi;
        if (upiLink) msg += '\n' + upiLink;
      }
      msg += '\n\nDhanyawad 🙏\n— ' + shop;
    }

    const base = phone10.length === 10 ? ('https://wa.me/91' + phone10) : 'https://wa.me/';
    return {
      url: base + '?text=' + encodeURIComponent(msg),
      message: msg,
      phone: phone10.length === 10 ? ('+91' + phone10) : ''
    };
  }

  /* =========================================================================
   * 5. Period Filtering & Analytics (Zero Hardcoded Years!)
   * ========================================================================= */

  function startOfDay(ts) {
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function endOfDay(ts) {
    const d = new Date(ts);
    d.setHours(23, 59, 59, 999);
    return d.getTime();
  }

  function parseDateInput(v, endOfDayFlag) {
    if (typeof v === 'number' && isFinite(v)) return endOfDayFlag ? endOfDay(v) : startOfDay(v);
    if (v instanceof Date && !isNaN(v.getTime())) return endOfDayFlag ? endOfDay(v.getTime()) : startOfDay(v.getTime());
    if (typeof v === 'string' && v.trim()) {
      const s = v.trim();
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
      if (m) {
        const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]),
          endOfDayFlag ? 23 : 0, endOfDayFlag ? 59 : 0, endOfDayFlag ? 59 : 0, endOfDayFlag ? 999 : 0);
        return dt.getTime();
      }
      const parsed = Date.parse(s);
      if (!isNaN(parsed)) return endOfDayFlag ? endOfDay(parsed) : startOfDay(parsed);
    }
    return null;
  }

  function resolvePeriod(period, customRange, ledger) {
    const now = Date.now();
    const nowDate = new Date(now);
    const p = String(period || '1m').toLowerCase();
    let from = 0;
    let to = endOfDay(now);
    let label = 'Last 30 Days';

    if (p === 'this_month') {
      from = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1, 0, 0, 0, 0).getTime();
      to = endOfDay(now);
      label = nowDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    } else if (p === '1m') {
      const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - 1, nowDate.getDate(), 0, 0, 0, 0);
      from = d.getTime();
      label = 'Last 1 Month';
    } else if (p === '3m') {
      const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - 3, nowDate.getDate(), 0, 0, 0, 0);
      from = d.getTime();
      label = 'Last 3 Months';
    } else if (p === '6m') {
      const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - 6, nowDate.getDate(), 0, 0, 0, 0);
      from = d.getTime();
      label = 'Last 6 Months';
    } else if (p === '1y') {
      const d = new Date(nowDate.getFullYear() - 1, nowDate.getMonth(), nowDate.getDate(), 0, 0, 0, 0);
      from = d.getTime();
      label = 'Last 1 Year';
    } else if (p === 'all') {
      const arr = Array.isArray(ledger) ? ledger : [];
      from = arr.length ? startOfDay(Math.min.apply(null, arr.map(function (e) { return e.t; }))) : startOfDay(now);
      label = 'All Time';
    } else if (p === 'custom' && customRange) {
      const f = parseDateInput(customRange.from, false);
      const t = parseDateInput(customRange.to, true);
      from = f != null ? f : new Date(nowDate.getFullYear(), nowDate.getMonth() - 1, nowDate.getDate()).getTime();
      to = t != null ? t : endOfDay(now);
      if (from > to) { const tmp = from; from = startOfDay(to); to = endOfDay(tmp); }
      label = customRange.label || (formatShortDate(from) + ' – ' + formatShortDate(to));
    } else {
      const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - 1, nowDate.getDate(), 0, 0, 0, 0);
      from = d.getTime();
      label = 'Last 1 Month';
    }

    return { from: from, to: to, label: label };
  }

  function filterByPeriod(ledger, period, customRange) {
    const list = Array.isArray(ledger) ? ledger : [];
    const range = resolvePeriod(period, customRange, list);
    const entries = list.filter(function (e) {
      return e && e.t >= range.from && e.t <= range.to;
    });
    return {
      entries: entries,
      from: range.from,
      to: range.to,
      label: range.label
    };
  }

  function summarizePeriod(ledger, period, customRange) {
    const filtered = filterByPeriod(ledger, period, customRange);
    const entries = filtered.entries;

    let udhaar = 0;
    let jama = 0;
    let voiceCount = 0;
    let stockMoves = 0;
    const monthMap = Object.create(null);
    const custMap = Object.create(null);
    const invMap = Object.create(null);

    // Pre-seed month buckets so charts have continuous axes with no missing zero months
    if (entries.length > 0 || (filtered.to - filtered.from) < 400 * 86400000) {
      const startD = new Date(filtered.from);
      const endD = new Date(filtered.to);
      const cur = new Date(startD.getFullYear(), startD.getMonth(), 1);
      const endMonth = new Date(endD.getFullYear(), endD.getMonth(), 1);
      let guard = 0;
      while (cur <= endMonth && guard < 36) {
        const y = cur.getFullYear();
        const m = cur.getMonth();
        const key = y + '-' + pad2(m + 1);
        monthMap[key] = { key: key, label: monthLabel(y, m), year: y, month: m, udhaar: 0, jama: 0, count: 0 };
        cur.setMonth(cur.getMonth() + 1);
        guard++;
      }
    }

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const d = new Date(e.t);
      const mk = d.getFullYear() + '-' + pad2(d.getMonth() + 1);
      if (!monthMap[mk]) {
        monthMap[mk] = {
          key: mk,
          label: monthLabel(d.getFullYear(), d.getMonth()),
          year: d.getFullYear(),
          month: d.getMonth(),
          udhaar: 0,
          jama: 0,
          count: 0
        };
      }
      monthMap[mk].count++;

      if (isVoiceEntry(e)) voiceCount++;

      const amt = Number(e.amt) || 0;
      const isSupplier = e.partyType === 'supplier' || e.type === 'supplier_payment' || e.type === 'supplier_pay' || e.type === 'supplier_purchase';
      if (!isSupplier && e.type === 'udhaar') {
        udhaar += amt;
        monthMap[mk].udhaar += amt;
        const ck = e.cid || e.c || 'Unknown';
        if (!custMap[ck]) custMap[ck] = { cid: e.cid || null, name: e.c || 'Unknown', udhaar: 0, jama: 0, net: 0, count: 0 };
        custMap[ck].udhaar += amt;
        custMap[ck].net += amt;
        custMap[ck].count++;
      } else if (!isSupplier && e.type === 'jama') {
        jama += amt;
        monthMap[mk].jama += amt;
        const ck = e.cid || e.c || 'Unknown';
        if (!custMap[ck]) custMap[ck] = { cid: e.cid || null, name: e.c || 'Unknown', udhaar: 0, jama: 0, net: 0, count: 0 };
        custMap[ck].jama += amt;
        custMap[ck].net -= amt;
        custMap[ck].count++;
      } else if (e.type === 'stock') {
        stockMoves++;
        const ik = e.item || e.itemName || e.note || 'Item';
        if (!invMap[ik]) {
          invMap[ik] = {
            item: e.item || null,
            itemName: e.itemName || e.note || 'Item',
            unit: e.unit || '',
            outQty: 0,
            inQty: 0,
            moves: 0
          };
        }
        const q = Math.abs(Number(e.q) || 0);
        const dir = typeof e.dir === 'number' ? e.dir : (String(e.note || '').includes('+') ? 1 : -1);
        if (dir > 0) invMap[ik].inQty = +(invMap[ik].inQty + q).toFixed(3);
        else invMap[ik].outQty = +(invMap[ik].outQty + q).toFixed(3);
        invMap[ik].moves++;
      }
    }

    const byMonth = Object.values(monthMap).sort(function (a, b) {
      return a.key.localeCompare(b.key);
    });

    const topCustomers = Object.values(custMap).sort(function (a, b) {
      return (b.udhaar - a.udhaar) || (b.net - a.net);
    });

    const inventoryVelocity = Object.values(invMap).sort(function (a, b) {
      return (b.outQty - a.outQty) || (b.moves - a.moves);
    });

    const recoveryRate = udhaar > 0
      ? Math.round((jama / udhaar) * 1000) / 10
      : (jama > 0 ? 100 : 0);

    return {
      udhaar: Math.round(udhaar * 100) / 100,
      jama: Math.round(jama * 100) / 100,
      netPending: Math.round((udhaar - jama) * 100) / 100,
      recoveryRate: recoveryRate,
      txCount: entries.length,
      voiceCount: voiceCount,
      stockMoves: stockMoves,
      byMonth: byMonth,
      topCustomers: topCustomers,
      inventoryVelocity: inventoryVelocity,
      from: filtered.from,
      to: filtered.to,
      label: filtered.label
    };
  }

  /* =========================================================================
   * 6. Formula-Safe UTF-8 BOM CSV Exporter
   * ========================================================================= */

  function sanitizeCsvCell(value) {
    if (value == null) return '';
    if (typeof value === 'number') return isFinite(value) ? String(value) : '';
    let str = String(value);
    // Neutralize Excel/Sheets CSV formula injection (CWE-1236)
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    return str;
  }

  function csvQuote(value) {
    const safe = sanitizeCsvCell(value);
    return '"' + safe.replace(/"/g, '""') + '"';
  }

  function buildCsv(ledger, opts) {
    const o = opts || {};
    const filtered = o.period ? filterByPeriod(ledger, o.period, o.customRange) : { entries: Array.isArray(ledger) ? ledger.slice() : [] };
    let rows = filtered.entries.slice();

    if (o.customerId || o.customerName) {
      rows = rows.filter(function (e) {
        if (o.customerId && e.cid) return e.cid === o.customerId;
        if (o.customerName) return e.c === o.customerName;
        return true;
      });
    }
    if (o.type) {
      rows = rows.filter(function (e) { return e.type === o.type; });
    }

    rows.sort(function (a, b) { return a.t - b.t; });

    const phoneById = Object.create(null);
    const phoneByName = Object.create(null);
    if (Array.isArray(o.customers)) {
      o.customers.forEach(function (c) {
        if (c && c.phone) {
          if (c.id) phoneById[c.id] = c.phone;
          if (c.name) phoneByName[c.name] = c.phone;
        }
      });
    }

    const header = [
      'Date', 'Time', 'Party', 'Phone', 'Type', 'Item', 'Qty', 'Unit', 'Note', 'Amount (INR)', 'Entry Source',
      'Pay Method', 'GST', 'Staff', 'Items Breakdown'
    ];
    const lines = [header.map(csvQuote).join(',')];

    rows.forEach(function (e) {
      const phone = (e.cid && phoneById[e.cid]) || phoneByName[e.c] || '';
      const src = e.src || (e.v ? 'voice' : 'manual');
      const payMethod = e.payMethod || '';
      const gstAmt = Number(e.gstAmt) || 0;
      const gstRate = Number(e.gstRate) || 0;
      const gstCol = gstAmt > 0 ? (gstRate > 0 ? (gstRate + '% (' + gstAmt + ')') : String(gstAmt)) : (gstRate > 0 ? (gstRate + '%') : '');
      const actor = e.actorName || '';
      const itemsBreakdown = Array.isArray(e.lines) && e.lines.length
        ? e.lines.map(function (ln) {
            const q = Number(ln.qty) || 0;
            const u = ln.unit ? (' ' + ln.unit) : '';
            const r = Number(ln.rate) || 0;
            const t = Number(ln.total) || +(q * r).toFixed(2);
            return ln.name + ' ' + q + u + ' x ' + r + ' = ' + t;
          }).join('; ')
        : '';
      const cols = [
        formatDate(e.t),
        formatTime(e.t),
        e.c || '',
        phone,
        e.type || '',
        e.itemName || '',
        e.q != null ? e.q : '',
        e.unit || '',
        e.note || '',
        Number(e.amt) || 0,
        src,
        payMethod,
        gstCol,
        actor,
        itemsBreakdown
      ];
      lines.push(cols.map(csvQuote).join(','));
    });

    return {
      csv: '\uFEFF' + lines.join('\r\n'),
      rowCount: rows.length,
      label: filtered.label || 'All Time'
    };
  }

  const CSV_TEMPLATE_FALLBACKS = {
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

  function buildCsvTemplate(kind) {
    const k = String(kind || 'customers').toLowerCase();
    const g = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null);
    const demoTemplates = (g && g.BolKhataDemo && g.BolKhataDemo.CSV_TEMPLATES) || null;
    const raw = (demoTemplates && demoTemplates[k]) || CSV_TEMPLATE_FALLBACKS[k] || CSV_TEMPLATE_FALLBACKS.customers;
    return raw.charCodeAt(0) === 0xfeff ? raw : ('\uFEFF' + raw);
  }

  function exportCsv(ledger, opts) {
    const o = opts || {};
    const built = buildCsv(ledger, o);
    const slug = String(o.period || 'all').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'all';
    const filename = o.filename || ('bolkhata-statement-' + slug + '-' + formatDate(Date.now()).replace(/\//g, '-') + '.csv');

    if (typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
      const blob = new Blob([built.csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    }

    return {
      filename: filename,
      csv: built.csv,
      rowCount: built.rowCount
    };
  }

  /* =========================================================================
   * 7. Bank-Grade Printable PDF Statement Builder
   * ========================================================================= */

  const INLINE_LOGO_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="44" height="44" aria-label="BolKhata">' +
    '<rect width="120" height="120" rx="28" fill="#c4f041"/>' +
    '<rect x="26" y="43" width="16" height="34" rx="8" fill="#111111"/>' +
    '<rect x="52" y="28" width="16" height="64" rx="8" fill="#111111"/>' +
    '<rect x="78" y="37" width="16" height="46" rx="8" fill="#111111"/>' +
    '</svg>';

  const STATEMENT_LABELS = {
    en: {
      docTitle: 'Account Statement',
      shopTitle: 'Store Ledger Statement',
      custTitle: 'Customer Account Statement',
      statementFor: 'STATEMENT FOR',
      scope: 'STATEMENT SCOPE',
      fullLedger: 'Full Store Ledger',
      highlights: 'PERIOD HIGHLIGHTS',
      tx: 'Entries',
      voice: 'Voice Entries',
      netChange: 'Net Change',
      recovery: 'Recovery Rate',
      opening: 'Opening Balance',
      totalCredit: 'Total Credit',
      totalPayment: 'Total Payments',
      closing: 'Closing Balance',
      recoveryShort: 'Recovery',
      creditChip: 'Credit (+)',
      paymentChip: 'Payment (−)',
      stockChip: 'Stock',
      colDate: 'Date / Time',
      colParty: 'Party',
      colType: 'Type',
      colDetails: 'Details / Notes',
      colAmount: 'Amount',
      colBal: 'Running Balance',
      empty: 'No transactions recorded in this period.',
      balCurrent: 'Current Balance',
      advance: 'Advance',
      settled: 'Settled',
      due: 'Balance Due',
      source: 'Source',
      scanPay: 'Scan to Pay via UPI',
      openAmt: 'Open amount',
      previewTitle: 'BolKhata Statement Preview',
      printBtn: 'Print / Save as PDF',
      closeBtn: 'Close',
      footTitle: 'BolKhata Account Statement',
      footBody: 'Generated locally from your device ledger — private and ready for records. Please verify entries and contact',
      footBody2: 'within 7 days for any correction.',
      saveHint: 'To save as PDF: click Print → Destination: "Save as PDF" (A4).',
      owner: 'Owner',
      phone: 'Phone',
      period: 'Period',
      generated: 'Generated',
      accounts: 'active customer accounts',
      stockMoves: 'stock moves',
      qrNotePrefix: 'Balance '
    },
    hinglish: {
      docTitle: 'Khata Statement',
      shopTitle: 'Dukaan Khata Statement',
      custTitle: 'Customer Khata Statement',
      statementFor: 'STATEMENT FOR',
      scope: 'STATEMENT SCOPE',
      fullLedger: 'Poori Dukaan Ka Khata',
      highlights: 'PERIOD SUMMARY',
      tx: 'Entries',
      voice: 'Voice Entries',
      netChange: 'Net Baki Change',
      recovery: 'Recovery Rate',
      opening: 'Opening Balance',
      totalCredit: 'Total Udhaar',
      totalPayment: 'Total Jama',
      closing: 'Closing Balance',
      recoveryShort: 'Recovery',
      creditChip: 'Udhaar (+)',
      paymentChip: 'Jama (−)',
      stockChip: 'Stock',
      colDate: 'Date / Time',
      colParty: 'Customer',
      colType: 'Type',
      colDetails: 'Details / Notes',
      colAmount: 'Amount',
      colBal: 'Running Bal',
      empty: 'Is period mein koi entry nahi hai.',
      balCurrent: 'Current Balance',
      advance: 'Advance',
      settled: 'Clear',
      due: 'Baki',
      source: 'Source',
      scanPay: 'UPI se Scan karke Pay karein',
      openAmt: 'Open amount',
      previewTitle: 'BolKhata Statement Preview',
      printBtn: 'Print / Save as PDF',
      closeBtn: 'Band Karein',
      footTitle: 'BolKhata Digital Khata Statement',
      footBody: 'Aapke device se locally banaya gaya — poori privacy ke saath. Koi correction ho to 7 din ke andar sampark karein:',
      footBody2: '',
      saveHint: 'PDF save karne ke liye: Print → Destination: "Save as PDF" (A4).',
      owner: 'Owner',
      phone: 'Phone',
      period: 'Period',
      generated: 'Generated',
      accounts: 'active customers',
      stockMoves: 'stock moves',
      qrNotePrefix: 'Khata '
    },
    hi: {
      docTitle: 'खाता स्टेटमेंट',
      shopTitle: 'दुकान खाता स्टेटमेंट',
      custTitle: 'ग्राहक खाता स्टेटमेंट',
      statementFor: 'ग्राहक विवरण',
      scope: 'स्टेटमेंट दायरा',
      fullLedger: 'पूरी दुकान का खाता',
      highlights: 'अवधि सारांश',
      tx: 'कुल एंट्री',
      voice: 'वॉइस एंट्री',
      netChange: 'शुद्ध बदलाव',
      recovery: 'वसूली दर',
      opening: 'प्रारंभिक शेष',
      totalCredit: 'कुल उधार',
      totalPayment: 'कुल जमा',
      closing: 'अंतिम शेष',
      recoveryShort: 'वसूली',
      creditChip: 'उधार (+)',
      paymentChip: 'जमा (−)',
      stockChip: 'स्टॉक',
      colDate: 'तारीख / समय',
      colParty: 'ग्राहक',
      colType: 'प्रकार',
      colDetails: 'विवरण / नोट',
      colAmount: 'राशि',
      colBal: 'शेष राशि',
      empty: 'इस अवधि में कोई लेन-देन दर्ज नहीं है।',
      balCurrent: 'वर्तमान शेष',
      advance: 'एडवांस',
      settled: 'चुकता',
      due: 'बकाया',
      source: 'स्रोत',
      scanPay: 'UPI से स्कैन करके भुगतान करें',
      openAmt: 'कोई भी राशि',
      previewTitle: 'BolKhata स्टेटमेंट पूर्वावलोकन',
      printBtn: 'Print / Save as PDF',
      closeBtn: 'बंद करें',
      footTitle: 'BolKhata डिजिटल खाता स्टेटमेंट',
      footBody: 'यह स्टेटमेंट आपके डिवाइस से सुरक्षित रूप से बनाया गया है। किसी भी सुधार के लिए 7 दिनों में संपर्क करें:',
      footBody2: '',
      saveHint: 'PDF सेव करने के लिए: Print → Destination: "Save as PDF" (A4)।',
      owner: 'मालिक',
      phone: 'फोन',
      period: 'अवधि',
      generated: 'निर्मित',
      accounts: 'सक्रिय ग्राहक',
      stockMoves: 'स्टॉक मूवमेंट',
      qrNotePrefix: 'भुगतान '
    }
  };

  function buildStatementHtml(state, opts) {
    const st = state || { c: [], i: [], l: [], set: {} };
    const set = st.set || {};
    const o = opts || {};
    const lang = normalizeLang(o.lang || st.lang || 'en');
    const L = STATEMENT_LABELS[lang];
    const period = o.period || '3m';
    const allLedger = Array.isArray(st.l) ? st.l : [];
    const customers = Array.isArray(st.c) ? st.c : [];

    const customer = o.customerId
      ? customers.find(function (c) { return c.id === o.customerId; }) || null
      : (o.customer || null);

    const scopedLedger = customer
      ? allLedger.filter(function (e) {
          if (e.type === 'stock' || isSupplierEntry(e)) return false;
          return (e.cid && e.cid === customer.id) || e.c === customer.name;
        })
      : allLedger;

    const filtered = filterByPeriod(scopedLedger, period, o.customRange);
    const entries = filtered.entries.slice().sort(function (a, b) { return a.t - b.t; });
    const summary = summarizePeriod(scopedLedger, period, o.customRange);

    let openingBal = 0;
    for (let i = 0; i < scopedLedger.length; i++) {
      const e = scopedLedger[i];
      if (e.t < filtered.from && !isSupplierEntry(e)) {
        if (e.type === 'udhaar') openingBal += Number(e.amt) || 0;
        else if (e.type === 'jama') openingBal -= Number(e.amt) || 0;
      }
    }
    const closingBal = openingBal + summary.udhaar - summary.jama;

    const shopName = set.shop || 'BolKhata Store';
    const owner = set.owner || '';
    const shopPhone = set.phone || '';
    const address = set.address || set.loc || '';
    const gst = set.gst || '';
    const upi = String(set.upi || '').trim();
    const stmtDate = formatShortDate(Date.now()) + ' ' + formatTime(Date.now());
    const stmtId = 'BK-' + new Date().getFullYear() + pad2(new Date().getMonth() + 1) + '-' + String(Date.now()).slice(-5);

    const qrAmount = customer && Number(customer.bal) > 0
      ? Number(customer.bal)
      : (!customer && closingBal > 0 ? closingBal : 0);

    const qrNote = customer
      ? (L.qrNotePrefix + customer.name).slice(0, 40)
      : ('Stmt ' + stmtId);

    const qrSvg = upi ? renderUpiQrSvg({
      pa: upi,
      pn: shopName,
      am: qrAmount,
      tn: qrNote,
      tr: stmtId
    }, 136) : '';

    let running = openingBal;
    const rowsHtml = entries.length
      ? entries.map(function (e, idx) {
          const isSup = isSupplierEntry(e);
          const isSupPay = isSupplierPayment(e);
          const isCredit = !isSup && e.type === 'udhaar';
          const isPayment = !isSup && e.type === 'jama';
          const amt = Number(e.amt) || 0;
          if (isCredit) running += amt;
          else if (isPayment) running -= amt;

          const src = e.src || (e.v ? 'voice' : 'manual');
          const typeLabel = isSup
            ? (lang === 'hi' ? (isSupPay ? 'सप्लायर भुगतान' : 'सप्लायर खरीद')
              : (lang === 'hinglish' ? (isSupPay ? 'Supplier Pay' : 'Supplier Bill')
                : (isSupPay ? 'Supplier Pay' : 'Purchase')))
            : (isCredit ? L.creditChip : (isPayment ? L.paymentChip : L.stockChip));
          const typeCls = isSup ? (isSupPay ? 't-payment' : 't-stock') : (isCredit ? 't-credit' : (isPayment ? 't-payment' : 't-stock'));
          const desc = e.note || e.itemName || '—';
          const linesHtml = Array.isArray(e.lines) && e.lines.length
            ? '<div class="sub lines-sub">' + e.lines.map(function (ln) {
                const qty = Number(ln.qty) || 0;
                const unit = ln.unit ? (' ' + escHtml(ln.unit)) : '';
                const rate = Number(ln.rate) || 0;
                const tot = Number(ln.total) || +(qty * rate).toFixed(2);
                return escHtml(ln.name) + ' · ' + qty + unit + ' × ' + escHtml(formatInr(rate)) + ' = ' + escHtml(formatInr(tot));
              }).join('<br>') +
              ((Number(e.gstRate) > 0 || Number(e.gstAmt) > 0)
                ? '<br><strong>GST' + (Number(e.gstRate) > 0 ? ' ' + Number(e.gstRate) + '%' : '') + ': ' + escHtml(formatInr(Number(e.gstAmt) || 0)) + '</strong>' +
                  (Number(e.subtotal) > 0 ? ' (Subtotal: ' + escHtml(formatInr(Number(e.subtotal))) + ')' : '')
                : '') +
              '</div>'
            : ((Number(e.gstRate) > 0 || Number(e.gstAmt) > 0)
                ? '<div class="sub">GST' + (Number(e.gstRate) > 0 ? ' ' + Number(e.gstRate) + '%' : '') + ': ' + escHtml(formatInr(Number(e.gstAmt) || 0)) + '</div>'
                : '');
          const metaBits = [escHtml(L.source) + ': ' + escHtml(src)];
          if (e.payMethod) metaBits.push(escHtml(String(e.payMethod).toUpperCase()));
          if (e.actorName && e.actorName !== 'Owner') metaBits.push(escHtml(e.actorName));
          const balCell = customer
            ? '<td class="num mono">' + escHtml(formatInr(running)) + '</td>'
            : '';

          let amtCell = '';
          if (e.type === 'stock') {
            const dir = typeof e.dir === 'number' ? e.dir : (String(e.note || '').includes('+') ? 1 : -1);
            amtCell = e.q != null
              ? escHtml((dir > 0 ? '+' : '−') + Math.abs(Number(e.q) || 0) + ' ' + (e.unit || ''))
              : '—';
          } else {
            amtCell = escHtml(formatInr(amt));
          }

          return (
            '<tr class="' + (idx % 2 === 1 ? 'alt' : '') + '">' +
            '<td class="mono nowrap">' + escHtml(formatDate(e.t)) + '<div class="sub">' + escHtml(formatTime(e.t)) + '</div></td>' +
            (customer ? '' : '<td>' + escHtml(e.c || 'Store') + '</td>') +
            '<td><span class="chip ' + typeCls + '">' + typeLabel + '</span></td>' +
            '<td>' + escHtml(desc) + linesHtml + '<div class="sub">' + metaBits.join(' · ') + '</div></td>' +
            '<td class="num mono ' + (isCredit ? 'c-red' : isPayment ? 'c-green' : '') + '">' + amtCell + '</td>' +
            balCell +
            '</tr>'
          );
        }).join('')
      : '<tr><td colspan="5" class="empty">' + escHtml(L.empty) + '</td></tr>';

    const titleText = customer
      ? (L.custTitle + ' — ' + customer.name)
      : (L.shopTitle + ' — ' + shopName);

    const custBlock = customer
      ? (
        '<div class="party-box">' +
        '<div class="label">' + escHtml(L.statementFor) + '</div>' +
        '<div class="party-name">' + escHtml(customer.name) + '</div>' +
        (customer.tag ? '<div>' + escHtml(customer.tag) + '</div>' : '') +
        (customer.phone ? '<div class="mono">+91 ' + escHtml(cleanIndianPhone(customer.phone)) + '</div>' : '') +
        '<div class="bal-tag">' + escHtml(L.balCurrent) + ': <strong class="mono">' + escHtml(formatInr(customer.bal)) + '</strong>' +
        (customer.bal < 0 ? ' (' + escHtml(L.advance) + ')' : customer.bal === 0 ? ' (' + escHtml(L.settled) + ')' : ' (' + escHtml(L.due) + ')') + '</div>' +
        '</div>'
      )
      : (
        '<div class="party-box">' +
        '<div class="label">' + escHtml(L.scope) + '</div>' +
        '<div class="party-name">' + escHtml(L.fullLedger) + '</div>' +
        '<div>' + customers.length + ' ' + escHtml(L.accounts) + '</div>' +
        '<div>' + summary.txCount + ' ' + escHtml(L.tx).toLowerCase() + ' • ' + summary.stockMoves + ' ' + escHtml(L.stockMoves) + '</div>' +
        '</div>'
      );

    return (
      '<!DOCTYPE html>\n<html lang="' + (lang === 'hi' ? 'hi' : 'en') + '">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
      '<title>' + escHtml(titleText) + '</title>\n' +
      '<style>' +
      '@page{size:A4;margin:14mm}' +
      '*{box-sizing:border-box}' +
      'body{margin:0;padding:24px;font-family:"Figtree",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#1A1A1A;background:#FAF7F2;line-height:1.45;font-size:12px}' +
      '.page{max-width:210mm;margin:0 auto;background:#FFFFFF;border:1px solid rgba(26,26,26,0.09);border-radius:20px;padding:30px;box-shadow:0 16px 42px rgba(3,79,70,0.07)}' +
      '.toolbar{max-width:210mm;margin:0 auto 14px;display:flex;justify-content:space-between;align-items:center;gap:12px}' +
      '.btn{background:#034F46;color:#FFFFFF;border:0;border-radius:999px;padding:10px 20px;font-weight:600;font-size:13px;cursor:pointer;box-shadow:0 6px 18px rgba(3,79,70,0.18)}' +
      '.btn-sec{background:#EAD4FF;color:#1A1A1A;box-shadow:none}' +
      '.head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;border-bottom:1px solid rgba(26,26,26,0.10);padding-bottom:18px;margin-bottom:18px}' +
      '.brand{display:flex;gap:12px;align-items:flex-start}' +
      '.shop{font-size:20px;font-weight:700;color:#034F46;margin:0 0 2px}' +
      '.meta{font-size:11px;color:#5C5C57}' +
      '.stmt-meta{text-align:right;font-size:11px;color:#4B5563}' +
      '.stmt-meta h1{font-size:16px;margin:0 0 4px;color:#1A1A1A;letter-spacing:.01em}' +
      '.grid2{display:grid;grid-template-columns:1.2fr 1fr;gap:14px;margin-bottom:16px}' +
      '.party-box{background:#FAF7F2;border:1px solid rgba(26,26,26,0.08);border-radius:14px;padding:14px 16px}' +
      '.label{font-size:10px;font-weight:700;letter-spacing:.08em;color:#034F46;margin-bottom:5px}' +
      '.party-name{font-size:16px;font-weight:700;margin-bottom:2px}' +
      '.bal-tag{margin-top:8px;padding-top:8px;border-top:1px dashed rgba(26,26,26,0.18);font-size:12px}' +
      '.summary{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:20px}' +
      '.kpi{border:1px solid rgba(26,26,26,0.08);border-radius:14px;padding:11px 12px;background:#FAF7F2}' +
      '.kpi.hi{background:#034F46;color:#FFFFFF;border-color:#034F46}' +
      '.kpi.hi .kl{color:#D7F5E8}' +
      '.kl{font-size:9.5px;text-transform:uppercase;letter-spacing:.05em;color:#5C5C57;font-weight:600}' +
      '.kv{font-size:14px;font-weight:700;margin-top:4px;font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace}' +
      'table{width:100%;border-collapse:collapse;font-size:11px;margin-bottom:20px}' +
      'thead th{background:#F0ECE4;color:#034F46;text-align:left;padding:9px 8px;font-weight:700;border-bottom:1px solid rgba(26,26,26,0.12)}' +
      'thead th.num{text-align:right}' +
      'tbody td{padding:8px;border-bottom:1px solid rgba(26,26,26,0.07);vertical-align:top}' +
      'tbody tr.alt td{background:#FCFBF8}' +
      '.num{text-align:right}.mono{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace}.nowrap{white-space:nowrap}' +
      '.sub{font-size:9.5px;color:#6B7280;margin-top:1px}' +
      '.chip{display:inline-block;padding:2px 8px;border-radius:99px;font-size:9.5px;font-weight:600}' +
      '.t-credit{background:#FEE2E2;color:#991B1B}' +
      '.t-payment{background:#D7F5E8;color:#065F46}' +
      '.t-stock{background:#FEF3C7;color:#92400E}' +
      '.c-red{color:#991B1B;font-weight:600}.c-green{color:#065F46;font-weight:600}' +
      '.empty{text-align:center;color:#6B7280;padding:26px}' +
      '.foot{display:flex;justify-content:space-between;align-items:center;gap:16px;border-top:1px solid rgba(26,26,26,0.10);padding-top:16px;page-break-inside:avoid}' +
      '.qr-box{display:flex;align-items:center;gap:12px;border:1px solid rgba(26,26,26,0.10);border-radius:14px;padding:10px 14px;background:#FFFFFF}' +
      '.qr-txt{font-size:10.5px;line-height:1.45}' +
      '.note{font-size:10px;color:#6B7280;max-width:340px}' +
      '@media print{body{background:#FFFFFF;padding:0}.page{border:0;border-radius:0;box-shadow:none;padding:0;max-width:none}.toolbar{display:none!important}thead{display:table-header-group}tr{page-break-inside:avoid}}' +
      '</style>\n</head>\n<body>\n' +
      '<div class="toolbar">' +
        '<div><strong>' + escHtml(L.previewTitle) + '</strong> · ' + escHtml(filtered.label) + '</div>' +
        '<div style="display:flex;gap:8px">' +
          '<button class="btn" onclick="window.print()">' + escHtml(L.printBtn) + '</button>' +
          '<button class="btn btn-sec" onclick="window.close()">' + escHtml(L.closeBtn) + '</button>' +
        '</div>' +
      '</div>\n' +
      '<div class="page">' +
        '<div class="head">' +
          '<div class="brand">' + INLINE_LOGO_SVG +
            '<div>' +
              '<div class="shop">' + escHtml(shopName) + '</div>' +
              (owner ? '<div class="meta">' + escHtml(L.owner) + ': ' + escHtml(owner) + '</div>' : '') +
              (address ? '<div class="meta">' + escHtml(address) + '</div>' : '') +
              (shopPhone ? '<div class="meta">' + escHtml(L.phone) + ': +91 ' + escHtml(cleanIndianPhone(shopPhone)) + (gst ? ' · GSTIN: ' + escHtml(gst) : '') + '</div>' : (gst ? '<div class="meta">GSTIN: ' + escHtml(gst) + '</div>' : '')) +
              (upi ? '<div class="meta mono">UPI: ' + escHtml(upi) + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="stmt-meta">' +
            '<h1>' + escHtml(L.docTitle) + '</h1>' +
            '<div class="mono">ID: ' + escHtml(stmtId) + '</div>' +
            '<div>' + escHtml(L.period) + ': <strong>' + escHtml(filtered.label) + '</strong></div>' +
            '<div>' + escHtml(formatShortDate(filtered.from)) + ' – ' + escHtml(formatShortDate(filtered.to)) + '</div>' +
            '<div class="sub">' + escHtml(L.generated) + ': ' + escHtml(stmtDate) + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid2">' +
          custBlock +
          '<div class="party-box">' +
            '<div class="label">' + escHtml(L.highlights) + '</div>' +
            '<div>' + escHtml(L.tx) + ': <strong class="mono">' + summary.txCount + '</strong></div>' +
            '<div>' + escHtml(L.voice) + ': <strong class="mono">' + summary.voiceCount + '</strong></div>' +
            '<div>' + escHtml(L.netChange) + ': <strong class="mono">' + escHtml(formatInr(summary.netPending)) + '</strong></div>' +
            '<div class="bal-tag">' + escHtml(L.recovery) + ': <strong class="mono">' + summary.recoveryRate.toFixed(1) + '%</strong></div>' +
          '</div>' +
        '</div>' +

        '<div class="summary">' +
          '<div class="kpi"><div class="kl">' + escHtml(L.opening) + '</div><div class="kv">' + escHtml(formatInr(openingBal)) + '</div></div>' +
          '<div class="kpi"><div class="kl">' + escHtml(L.totalCredit) + '</div><div class="kv">' + escHtml(formatInr(summary.udhaar)) + '</div></div>' +
          '<div class="kpi"><div class="kl">' + escHtml(L.totalPayment) + '</div><div class="kv">' + escHtml(formatInr(summary.jama)) + '</div></div>' +
          '<div class="kpi hi"><div class="kl">' + escHtml(L.closing) + '</div><div class="kv">' + escHtml(formatInr(closingBal)) + '</div></div>' +
          '<div class="kpi"><div class="kl">' + escHtml(L.recoveryShort) + '</div><div class="kv">' + summary.recoveryRate.toFixed(1) + '%</div></div>' +
        '</div>' +

        '<table>' +
          '<thead><tr>' +
            '<th>' + escHtml(L.colDate) + '</th>' +
            (customer ? '' : '<th>' + escHtml(L.colParty) + '</th>') +
            '<th>' + escHtml(L.colType) + '</th>' +
            '<th>' + escHtml(L.colDetails) + '</th>' +
            '<th class="num">' + escHtml(L.colAmount) + '</th>' +
            (customer ? '<th class="num">' + escHtml(L.colBal) + '</th>' : '') +
          '</tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +

        '<div class="foot">' +
          '<div class="note">' +
            '<strong>' + escHtml(L.footTitle) + '</strong><br>' +
            escHtml(L.footBody) + ' ' + escHtml(shopName) + (L.footBody2 ? ' ' + escHtml(L.footBody2) : '') + '<br>' +
            '<span class="sub">' + escHtml(L.saveHint) + '</span>' +
          '</div>' +
          (qrSvg
            ? (
              '<div class="qr-box">' +
                qrSvg +
                '<div class="qr-txt">' +
                  '<strong style="color:#034F46">' + escHtml(L.scanPay) + '</strong><br>' +
                  '<span class="mono">' + escHtml(upi) + '</span><br>' +
                  (qrAmount > 0 ? escHtml(L.colAmount) + ': <strong class="mono">' + escHtml(formatInr(qrAmount)) + '</strong><br>' : escHtml(L.openAmt) + '<br>') +
                  '<span class="sub">GPay · PhonePe · Paytm · BHIM</span>' +
                '</div>' +
              '</div>'
            )
            : '') +
        '</div>' +
      '</div>\n</body>\n</html>'
    );
  }

  function openPrintableStatement(state, opts) {
    const o = opts || {};
    const html = buildStatementHtml(state, o);
    const slug = o.customerId ? ('customer-' + String(o.customerId).replace(/[^a-z0-9_-]/gi, '')) : 'shop';
    const filename = 'bolkhata-statement-' + slug + '-' + String(o.period || '3m') + '.html';

    if (typeof window === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      return { opened: false, fallback: 'none', filename: filename, html: html };
    }

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    let win = null;
    try {
      win = window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      win = null;
    }

    if (win) {
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      return { opened: true, fallback: null, filename: filename };
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    return { opened: false, fallback: 'download', filename: filename };
  }

  /* =========================================================================
   * 8. Dedicated 8-Page A4 Printable Owner Manual (7 Steps + Thank You Page)
   * ========================================================================= */

  const MANUAL_ICONS_SVG = {
    'quick-start': '<svg viewBox="0 0 120 120" width="96" height="96" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="52" fill="#D7F5E8" opacity="0.7"/><rect x="34" y="28" width="52" height="64" rx="12" fill="#FFFFFF" stroke="#034F46" stroke-width="2.5"/><path d="M46 48H74M46 60H68M46 72H60" stroke="#034F46" stroke-width="2.5" stroke-linecap="round"/><circle cx="80" cy="80" r="16" fill="#EAD4FF" stroke="#034F46" stroke-width="2.2"/><path d="M74 80L78 84L87 75" stroke="#034F46" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'voice-commands': '<svg viewBox="0 0 120 120" width="96" height="96" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="52" fill="#EAD4FF" opacity="0.55"/><rect x="48" y="26" width="24" height="44" rx="12" fill="#034F46"/><path d="M36 58C36 71.25 46.75 82 60 82C73.25 82 84 71.25 84 58" stroke="#034F46" stroke-width="3" stroke-linecap="round"/><path d="M60 82V94M48 94H72" stroke="#034F46" stroke-width="3" stroke-linecap="round"/><path d="M24 50V66M96 50V66M16 55V61M104 55V61" stroke="#034F46" stroke-width="2.5" stroke-linecap="round" opacity="0.55"/></svg>',
    'voice-lock': '<svg viewBox="0 0 120 120" width="96" height="96" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="52" fill="#D7F5E8" opacity="0.65"/><path d="M60 22L88 34V58C88 76 76 89 60 96C44 89 32 76 32 58V34L60 22Z" fill="#FFFFFF" stroke="#034F46" stroke-width="2.5" stroke-linejoin="round"/><rect x="48" y="56" width="24" height="18" rx="5" fill="#EAD4FF" stroke="#034F46" stroke-width="2.2"/><path d="M53 56V50C53 46.13 56.13 43 60 43C63.87 43 67 46.13 67 50V56" stroke="#034F46" stroke-width="2.5" stroke-linecap="round"/></svg>',
    'upi-whatsapp': '<svg viewBox="0 0 120 120" width="96" height="96" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="52" fill="#EAD4FF" opacity="0.5"/><rect x="30" y="30" width="60" height="60" rx="14" fill="#FFFFFF" stroke="#034F46" stroke-width="2.5"/><rect x="41" y="41" width="15" height="15" rx="3" fill="#034F46"/><rect x="64" y="41" width="15" height="15" rx="3" fill="#EAD4FF" stroke="#034F46" stroke-width="2"/><rect x="41" y="64" width="15" height="15" rx="3" fill="#EAD4FF" stroke="#034F46" stroke-width="2"/><path d="M64 64H70V70M74 64H79V79H64V74" stroke="#034F46" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'reports-export': '<svg viewBox="0 0 120 120" width="96" height="96" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="52" fill="#D7F5E8" opacity="0.68"/><rect x="26" y="28" width="68" height="64" rx="12" fill="#FFFFFF" stroke="#034F46" stroke-width="2.5"/><rect x="38" y="60" width="10" height="20" rx="4" fill="#EAD4FF"/><rect x="55" y="46" width="10" height="34" rx="4" fill="#034F46"/><rect x="72" y="53" width="10" height="27" rx="4" fill="#86EFAC"/><path d="M38 40L58 34L80 42" stroke="#034F46" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"/></svg>',
    'daily-closing': '<svg viewBox="0 0 120 120" width="96" height="96" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="52" fill="#EAD4FF" opacity="0.52"/><path d="M74 34C60.75 34 50 44.75 50 58C50 71.25 60.75 82 74 82C77.5 82 80.8 81.25 83.8 79.9C79.4 85.4 72.6 89 65 89C51.75 89 41 78.25 41 65C41 51.75 51.75 41 65 41C68.2 41 71.2 41.6 74 42.8V34Z" fill="#034F46"/><circle cx="78" cy="48" r="4" fill="#EAD4FF"/><circle cx="88" cy="62" r="3" fill="#034F46" opacity="0.6"/><path d="M32 42L35 45L41 39" stroke="#034F46" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'troubleshooting': '<svg viewBox="0 0 120 120" width="96" height="96" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="52" fill="#D7F5E8" opacity="0.65"/><circle cx="60" cy="60" r="30" fill="#FFFFFF" stroke="#034F46" stroke-width="2.5"/><path d="M52 51C52 46.5 55.6 43 60 43C64.4 43 68 46.5 68 51C68 55 64 57 61 59C60 59.7 60 61 60 63" stroke="#034F46" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="72" r="2.6" fill="#034F46"/></svg>'
  };

  const MANUAL_COPY = {
    en: {
      docTitle: 'BolKhata Owner Guide',
      guideTag: 'OWNER GUIDE',
      tipLabel: 'QUICK TIP',
      footerLeft: 'BolKhata · Owner Guide',
      pageOf: 'Page {p} of {t}',
      printBtn: 'Print / Save 8-Page PDF',
      closeBtn: 'Close',
      previewNote: '8-Page Print-Ready Owner Guide · A4',
      thankTitle: 'Thank you for using BolKhata.',
      thankSub: 'May your days run smoother, your records stay spotless, and your business keep growing.',
      thankChip: 'Simple Voice Ledger for Busy Shops',
      madeBy: 'Created by Shashwat Tripathi',
      credLine: 'B.Tech CSE (AI & ML), TCET Mumbai',
      ghLine: 'GitHub: github.com/ShashwatTripathi08',
      hackLine: 'Scaler × Wispr Flow Hackathon 2026'
    },
    hinglish: {
      docTitle: 'BolKhata Owner Guide',
      guideTag: 'OWNER GUIDE',
      tipLabel: 'CHHOTA TIP',
      footerLeft: 'BolKhata · Owner Guide',
      pageOf: 'Page {p} of {t}',
      printBtn: 'Print / Save 8-Page PDF',
      closeBtn: 'Band Karein',
      previewNote: '8-Page Print-Ready Owner Guide · A4',
      thankTitle: 'BolKhata use karne ke liye shukriya.',
      thankSub: 'Aapki dukaan ka kaam aasaan ho, har hisaab saaf rahe, aur vyapaar aage badhta rahe.',
      thankChip: 'Smart Voice Ledger for Busy Shops',
      madeBy: 'Created by Shashwat Tripathi',
      credLine: 'B.Tech CSE (AI & ML), TCET Mumbai',
      ghLine: 'GitHub: github.com/ShashwatTripathi08',
      hackLine: 'Scaler × Wispr Flow Hackathon 2026'
    },
    hi: {
      docTitle: 'BolKhata मालिक गाइड',
      guideTag: 'मालिक गाइड',
      tipLabel: 'छोटा सुझाव',
      footerLeft: 'BolKhata · मालिक गाइड',
      pageOf: 'पृष्ठ {p} / {t}',
      printBtn: 'Print / Save 8-Page PDF',
      closeBtn: 'बंद करें',
      previewNote: '8-पृष्ठ प्रिंट-तैयार मालिक गाइड · A4',
      thankTitle: 'BolKhata चुनने के लिए धन्यवाद।',
      thankSub: 'आपकी दुकान का काम सरल हो, हर हिसाब साफ़ रहे, और आपका व्यापार लगातार आगे बढ़े।',
      thankChip: 'दुकानदारों के लिए सरल वॉइस लेजर',
      madeBy: 'Created by Shashwat Tripathi',
      credLine: 'B.Tech CSE (AI & ML), TCET Mumbai',
      ghLine: 'GitHub: github.com/ShashwatTripathi08',
      hackLine: 'Scaler × Wispr Flow Hackathon 2026'
    }
  };

  function pickLocText(obj, lang) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.en || obj.hinglish || obj.hi || '';
  }

  function pickLocList(obj, lang) {
    if (!obj) return [];
    if (Array.isArray(obj)) return obj;
    return obj[lang] || obj.en || obj.hinglish || obj.hi || [];
  }

  function buildManualHtml(state, sopSections, lang) {
    const st = state || { set: {} };
    const set = st.set || {};
    const lng = normalizeLang(lang || st.lang || 'en');
    const C = MANUAL_COPY[lng];
    const sections = Array.isArray(sopSections) ? sopSections.slice(0, 7) : [];
    const totalPages = sections.length + 1; // 7 SOP pages + 1 Thank You page = 8 pages
    const shopName = String(set.shop || '').trim();

    const stepPagesHtml = sections.map(function (sec, idx) {
      const pageNum = idx + 1;
      const badge = pad2(pageNum) + ' / ' + pad2(sections.length);
      const title = pickLocText(sec.title, lng);
      const summary = pickLocText(sec.summary, lng);
      const steps = pickLocList(sec.steps, lng).slice(0, 4);
      const tip = pickLocList(sec.tips, lng)[0] || '';
      const iconSvg = MANUAL_ICONS_SVG[sec.id] || MANUAL_ICONS_SVG['quick-start'];
      const pageLabel = C.pageOf.replace('{p}', String(pageNum)).replace('{t}', String(totalPages));

      return (
        '<section class="sheet page-break">' +
          '<header class="top-row">' +
            '<div class="mini-brand">' + INLINE_LOGO_SVG.replace('width="44" height="44"', 'width="28" height="28"') + '<span>BolKhata</span></div>' +
            '<div class="step-pill">' + escHtml(C.guideTag) + ' · ' + escHtml(badge) + '</div>' +
          '</header>' +
          '<div class="body-stack">' +
            '<div class="hero-icon">' + iconSvg + '</div>' +
            '<h1 class="step-title">' + escHtml(title) + '</h1>' +
            '<p class="step-summary">' + escHtml(summary) + '</p>' +
            '<div class="steps-card">' +
              steps.map(function (s, sIdx) {
                return (
                  '<div class="step-row">' +
                    '<div class="num-dot">' + (sIdx + 1) + '</div>' +
                    '<div class="step-text">' + escHtml(s) + '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
            (tip
              ? '<div class="tip-box"><div class="tip-k">' + escHtml(C.tipLabel) + '</div><div class="tip-v">' + escHtml(tip) + '</div></div>'
              : '') +
          '</div>' +
          '<footer class="foot-row">' +
            '<span>' + escHtml(C.footerLeft) + (shopName ? ' · ' + escHtml(shopName) : '') + '</span>' +
            '<span>' + escHtml(pageLabel) + '</span>' +
          '</footer>' +
        '</section>'
      );
    }).join('\n');

    const lastPageLabel = C.pageOf.replace('{p}', String(totalPages)).replace('{t}', String(totalPages));
    const thankYouHtml = (
      '<section class="sheet thank-page">' +
        '<header class="top-row">' +
          '<div class="mini-brand">' + INLINE_LOGO_SVG.replace('width="44" height="44"', 'width="28" height="28"') + '<span>BolKhata</span></div>' +
          '<div class="step-pill">' + escHtml(C.guideTag) + ' · ' + pad2(totalPages) + ' / ' + pad2(totalPages) + '</div>' +
        '</header>' +
        '<div class="thank-center">' +
          '<div class="thank-logo">' + INLINE_LOGO_SVG.replace('width="44" height="44"', 'width="84" height="84"') + '</div>' +
          '<div class="thank-chip">' + escHtml(C.thankChip) + '</div>' +
          '<h1 class="thank-title">' + escHtml(C.thankTitle) + '</h1>' +
          '<p class="thank-sub">' + escHtml(C.thankSub) + '</p>' +
          '<div class="credit-card">' +
            '<div class="credit-main">' + escHtml(C.madeBy) + '</div>' +
            '<div class="credit-line">' + escHtml(C.credLine) + '</div>' +
            '<div class="credit-line">' + escHtml(C.ghLine) + '</div>' +
            '<div class="credit-hack">' + escHtml(C.hackLine) + '</div>' +
          '</div>' +
        '</div>' +
        '<footer class="foot-row">' +
          '<span>' + escHtml(C.footerLeft) + (shopName ? ' · ' + escHtml(shopName) : '') + '</span>' +
          '<span>' + escHtml(lastPageLabel) + '</span>' +
        '</footer>' +
      '</section>'
    );

    return (
      '<!DOCTYPE html>\n<html lang="' + (lng === 'hi' ? 'hi' : 'en') + '">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
      '<title>' + escHtml(C.docTitle) + (shopName ? ' — ' + escHtml(shopName) : '') + '</title>\n' +
      '<style>' +
      '@import url("https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@500;600&display=swap");' +
      '@page{size:A4;margin:18mm}' +
      '*{box-sizing:border-box}' +
      'body{margin:0;padding:24px;font-family:"Figtree",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#1A1A1A;background:#FAF7F2;line-height:1.5}' +
      '.toolbar{max-width:210mm;margin:0 auto 18px;display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:13px;color:#4B5563}' +
      '.btn{background:#034F46;color:#FFFFFF;border:0;border-radius:999px;padding:10px 22px;font-weight:600;font-size:13px;cursor:pointer;box-shadow:0 8px 20px rgba(3,79,70,0.18)}' +
      '.btn-sec{background:#EAD4FF;color:#1A1A1A;box-shadow:none}' +
      '.sheet{max-width:210mm;min-height:260mm;margin:0 auto 24px;background:#FFFFFF;border:1px solid rgba(26,26,26,0.08);border-radius:22px;padding:28px 34px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 16px 40px rgba(3,79,70,0.06)}' +
      '.top-row{display:flex;justify-content:space-between;align-items:center;padding-bottom:16px;border-bottom:1px solid rgba(26,26,26,0.08)}' +
      '.mini-brand{display:flex;align-items:center;gap:8px;font-family:"Instrument Serif",Georgia,serif;font-size:21px;color:#034F46}' +
      '.step-pill{background:#EAD4FF;color:#1A1A1A;padding:5px 13px;border-radius:999px;font-family:"JetBrains Mono",monospace;font-size:11px;font-weight:600;letter-spacing:.04em}' +
      '.body-stack{flex:1;display:flex;flex-direction:column;justify-content:center;padding:24px 0}' +
      '.hero-icon{margin-bottom:20px}' +
      '.step-title{font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:44px;line-height:1.08;margin:0 0 12px;color:#034F46}' +
      '.step-summary{font-size:17px;color:#5C5C57;margin:0 0 28px;max-width:520px}' +
      '.steps-card{background:#FAF7F2;border:1px solid rgba(26,26,26,0.08);border-radius:18px;padding:8px 24px;margin-bottom:22px}' +
      '.step-row{display:flex;gap:16px;align-items:flex-start;padding:18px 0;border-bottom:1px solid rgba(26,26,26,0.07)}' +
      '.step-row:last-child{border-bottom:0}' +
      '.num-dot{flex-shrink:0;width:34px;height:34px;border-radius:50%;background:#034F46;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-family:"JetBrains Mono",monospace;font-size:13px;font-weight:600}' +
      '.step-text{font-size:16px;line-height:1.5;color:#1A1A1A;padding-top:4px}' +
      '.tip-box{background:#F4ECFF;border:1px solid rgba(3,79,70,0.10);border-radius:14px;padding:16px 20px}' +
      '.tip-k{font-size:10px;font-weight:700;letter-spacing:.09em;color:#034F46;margin-bottom:4px}' +
      '.tip-v{font-size:14px;color:#2F3331}' +
      '.foot-row{display:flex;justify-content:space-between;align-items:center;padding-top:14px;border-top:1px solid rgba(26,26,26,0.08);font-size:11px;color:#6B7280}' +
      '.thank-page{background:linear-gradient(160deg,#FFFFFF 0%,#FAF7F2 60%,#F2FAF6 100%)}' +
      '.thank-center{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px 18px}' +
      '.thank-logo{margin-bottom:22px}' +
      '.thank-chip{background:#D7F5E8;color:#034F46;padding:6px 14px;border-radius:999px;font-size:11px;font-weight:600;letter-spacing:.05em;margin-bottom:16px}' +
      '.thank-title{font-family:"Instrument Serif",Georgia,serif;font-weight:400;font-size:48px;line-height:1.08;color:#034F46;margin:0 0 14px;max-width:480px}' +
      '.thank-sub{font-size:16.5px;color:#5C5C57;margin:0 0 36px;max-width:430px}' +
      '.credit-card{border:1px solid rgba(26,26,26,0.09);border-radius:18px;background:rgba(255,255,255,0.88);padding:20px 28px;max-width:460px;width:100%}' +
      '.credit-main{font-weight:700;font-size:14px;color:#1A1A1A;margin-bottom:4px}' +
      '.credit-line{font-size:12.5px;color:#5C5C57;margin-top:3px}' +
      '.credit-hack{margin-top:12px;padding-top:10px;border-top:1px solid rgba(26,26,26,0.07);font-size:11.5px;font-weight:600;color:#034F46}' +
      '.page-break{page-break-after:always;break-after:page}' +
      '@media print{' +
        'body{background:#FFFFFF;padding:0}' +
        '.toolbar{display:none!important}' +
        '.sheet{max-width:none;min-height:256mm;margin:0;border:0;border-radius:0;box-shadow:none;padding:0}' +
        '.thank-page{background:#FFFFFF}' +
      '}' +
      '</style>\n</head>\n<body>\n' +
      '<div class="toolbar">' +
        '<span><strong>' + escHtml(C.previewNote) + '</strong></span>' +
        '<div style="display:flex;gap:8px">' +
          '<button class="btn" onclick="window.print()">' + escHtml(C.printBtn) + '</button>' +
          '<button class="btn btn-sec" onclick="window.close()">' + escHtml(C.closeBtn) + '</button>' +
        '</div>' +
      '</div>\n' +
      stepPagesHtml + '\n' +
      thankYouHtml + '\n' +
      '</body>\n</html>'
    );
  }

  function openPrintableManual(state, sopSections, lang) {
    const lng = normalizeLang(lang || (state && state.lang) || 'en');
    const html = buildManualHtml(state, sopSections, lng);
    const filename = 'bolkhata-owner-guide-' + lng + '.html';

    if (typeof window === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      return { opened: false, fallback: 'none', filename: filename, html: html };
    }

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    let win = null;
    try {
      win = window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      win = null;
    }

    if (win) {
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      return { opened: true, fallback: null, filename: filename };
    }

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    return { opened: false, fallback: 'download', filename: filename };
  }

  /* =========================================================================
   * 9. V5 Overdue Aging & Daily Closing Summary Helpers
   * ========================================================================= */

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function isSupplierEntry(e) {
    return Boolean(
      e && (
        e.partyType === 'supplier' ||
        e.type === 'supplier_payment' ||
        e.type === 'supplier_pay' ||
        e.type === 'supplier_purchase'
      )
    );
  }

  function isSupplierPayment(e) {
    if (!e) return false;
    if (e.type === 'supplier_payment' || e.type === 'supplier_pay') return true;
    return e.partyType === 'supplier' && (e.type === 'jama' || e.type === 'payment' || e.dir === -1);
  }

  function getOverdueInfo(customer, ledger, now) {
    const bal = customer ? Number(customer.bal) || 0 : 0;
    if (!customer || bal <= 0) {
      return { days: 0, bucket: 'none', label: '' };
    }

    const refNow = typeof now === 'number' && isFinite(now) ? now : Date.now();
    const list = Array.isArray(ledger) ? ledger : [];

    // Gather customer's credit entries sorted newest -> oldest and peel off bal
    // so settled old credits (or manual balance reductions) never trigger false overdue flags.
    const credits = [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e || e.type !== 'udhaar' || isSupplierEntry(e)) continue;
      const matches = (customer.id && e.cid) ? (e.cid === customer.id) : (e.c === customer.name);
      if (matches && Number(e.amt) > 0 && isFinite(Number(e.t))) {
        credits.push(e);
      }
    }
    credits.sort(function (a, b) { return Number(b.t) - Number(a.t); });

    let oldestUnpaidTs = null;
    if (credits.length > 0) {
      let remaining = bal;
      for (let i = 0; i < credits.length; i++) {
        const c = credits[i];
        oldestUnpaidTs = Number(c.t);
        remaining -= Number(c.amt) || 0;
        if (remaining <= 0.01) break;
      }
      // If balance exceeds all recorded credits (e.g. imported opening balance), anchor to createdAt if older
      if (remaining > 0.01 && customer.createdAt && Number(customer.createdAt) < oldestUnpaidTs) {
        oldestUnpaidTs = Number(customer.createdAt);
      }
    } else {
      oldestUnpaidTs = Number(customer.lt) || Number(customer.createdAt) || refNow;
    }

    const days = Math.max(0, Math.floor((refNow - oldestUnpaidTs) / 86400000));
    let bucket = 'none';
    if (days >= 30) bucket = '30d';
    else if (days >= 15) bucket = '15d';
    else if (days >= 7) bucket = '7d';

    const label = bucket === 'none' ? '' : (days + 'd overdue');
    return { days: days, bucket: bucket, label: label };
  }

  function detectPayMethod(e) {
    const raw = String((e && e.payMethod) || '').toLowerCase().trim();
    if (raw === 'cash') return 'cash';
    if (raw === 'upi') return 'upi';
    const note = String((e && e.note) || '');
    if (/\b(upi|gpay|phonepe|paytm|bhim|qr)\b/i.test(note)) return 'upi';
    if (/\bcash\b/i.test(note)) return 'cash';
    return 'other';
  }

  function buildClosingSummary(state, referenceTime) {
    const st = state || {};
    const set = st.set || {};
    const lang = normalizeLang(st.lang || 'en');
    const refNow = typeof referenceTime === 'number' && isFinite(referenceTime) ? referenceTime : Date.now();
    const dayStart = startOfDay(refNow);
    const dayEnd = endOfDay(refNow);
    const dateLabel = formatShortDate(refNow);

    const ledger = Array.isArray(st.l) ? st.l : [];
    const customers = Array.isArray(st.c) ? st.c : [];
    const suppliers = Array.isArray(st.suppliers) ? st.suppliers : [];
    const items = Array.isArray(st.i) ? st.i : [];

    let todayCredit = 0;
    let todayCollectedCash = 0;
    let todayCollectedUpi = 0;
    let todayCollectedOther = 0;
    let supplierPaymentsToday = 0;

    for (let i = 0; i < ledger.length; i++) {
      const e = ledger[i];
      if (!e || e.t < dayStart || e.t > dayEnd) continue;
      const amt = Number(e.amt) || 0;
      if (isSupplierPayment(e)) {
        supplierPaymentsToday += amt;
      } else if (!isSupplierEntry(e) && e.type === 'udhaar') {
        todayCredit += amt;
      } else if (!isSupplierEntry(e) && e.type === 'jama') {
        const m = detectPayMethod(e);
        if (m === 'cash') todayCollectedCash += amt;
        else if (m === 'upi') todayCollectedUpi += amt;
        else todayCollectedOther += amt;
      }
    }

    const todayCollectedTotal = round2(todayCollectedCash + todayCollectedUpi + todayCollectedOther);
    const todayNet = round2(todayCollectedTotal - supplierPaymentsToday);

    let totalToCollect = 0;
    let dueRemindersCount = 0;
    for (let i = 0; i < customers.length; i++) {
      const c = customers[i];
      const bal = Number(c && c.bal) || 0;
      if (bal > 0) {
        totalToCollect += bal;
        if (c.reminderRule && c.reminderRule !== 'none' && c.nextReminderAt != null && Number(c.nextReminderAt) <= dayEnd) {
          dueRemindersCount++;
        }
      }
    }

    let totalToPay = 0;
    for (let i = 0; i < suppliers.length; i++) {
      const s = suppliers[i];
      const bal = Number(s && s.bal) || 0;
      if (bal > 0) totalToPay += bal;
    }

    const lowStockItems = items
      .filter(function (it) { return it && Number(it.stock) <= Number(it.low); })
      .map(function (it) {
        return { id: it.id, name: it.name, stock: it.stock, low: it.low, unit: it.unit || '' };
      });

    todayCredit = round2(todayCredit);
    todayCollectedCash = round2(todayCollectedCash);
    todayCollectedUpi = round2(todayCollectedUpi);
    todayCollectedOther = round2(todayCollectedOther);
    supplierPaymentsToday = round2(supplierPaymentsToday);
    totalToCollect = round2(totalToCollect);
    totalToPay = round2(totalToPay);
    const netPosition = round2(totalToCollect - totalToPay);

    const shopName = set.shop || 'My Store';
    const lowNames = lowStockItems.length
      ? lowStockItems.slice(0, 6).map(function (x) { return x.name + ' (' + x.stock + (x.unit ? ' ' + x.unit : '') + ')'; }).join(', ')
      : '';

    let whatsappText = '';
    if (lang === 'hi') {
      whatsappText =
        '📋 ' + shopName + ' — दैनिक क्लोज़िंग सारांश (' + dateLabel + ')\n' +
        '• आज का उधार: ' + formatInr(todayCredit) + '\n' +
        '• आज की जमा वसूली: ' + formatInr(todayCollectedTotal) +
          ' (नकद: ' + formatInr(todayCollectedCash) + ', UPI: ' + formatInr(todayCollectedUpi) +
          (todayCollectedOther > 0 ? ', अन्य: ' + formatInr(todayCollectedOther) : '') + ')\n' +
        '• सप्लायर भुगतान: ' + formatInr(supplierPaymentsToday) + '\n' +
        '• आज का शुद्ध नकद/UPI अंतर: ' + formatInr(todayNet) + '\n' +
        '\nकुल लेना है: ' + formatInr(totalToCollect) +
        '\nकुल देना है: ' + formatInr(totalToPay) +
        '\nशुद्ध स्थिति: ' + formatInr(netPosition) +
        '\nकम स्टॉक आइटम: ' + lowStockItems.length + (lowNames ? ' — ' + lowNames : '') +
        '\nबाकी रिमाइंडर: ' + dueRemindersCount +
        '\n\n— BolKhata';
    } else if (lang === 'hinglish') {
      whatsappText =
        '📋 ' + shopName + ' — Daily Closing Summary (' + dateLabel + ')\n' +
        '• Aaj ka udhaar: ' + formatInr(todayCredit) + '\n' +
        '• Aaj ki jama vasooli: ' + formatInr(todayCollectedTotal) +
          ' (Cash: ' + formatInr(todayCollectedCash) + ', UPI: ' + formatInr(todayCollectedUpi) +
          (todayCollectedOther > 0 ? ', Other: ' + formatInr(todayCollectedOther) : '') + ')\n' +
        '• Supplier payments: ' + formatInr(supplierPaymentsToday) + '\n' +
        '• Today net: ' + formatInr(todayNet) + '\n' +
        '\nTotal lena hai: ' + formatInr(totalToCollect) +
        '\nTotal dena hai: ' + formatInr(totalToPay) +
        '\nNet position: ' + formatInr(netPosition) +
        '\nLow stock items: ' + lowStockItems.length + (lowNames ? ' — ' + lowNames : '') +
        '\nReminders due: ' + dueRemindersCount +
        '\n\n— BolKhata';
    } else {
      whatsappText =
        '📋 ' + shopName + ' — Daily Closing Summary (' + dateLabel + ')\n' +
        '• Today credit issued: ' + formatInr(todayCredit) + '\n' +
        '• Today collected: ' + formatInr(todayCollectedTotal) +
          ' (Cash: ' + formatInr(todayCollectedCash) + ', UPI: ' + formatInr(todayCollectedUpi) +
          (todayCollectedOther > 0 ? ', Other: ' + formatInr(todayCollectedOther) : '') + ')\n' +
        '• Supplier payments: ' + formatInr(supplierPaymentsToday) + '\n' +
        '• Today net: ' + formatInr(todayNet) + '\n' +
        '\nTotal to collect: ' + formatInr(totalToCollect) +
        '\nTotal to pay: ' + formatInr(totalToPay) +
        '\nNet position: ' + formatInr(netPosition) +
        '\nLow stock items: ' + lowStockItems.length + (lowNames ? ' — ' + lowNames : '') +
        '\nReminders due: ' + dueRemindersCount +
        '\n\n— BolKhata';
    }

    return {
      dateLabel: dateLabel,
      todayCredit: todayCredit,
      todayCollectedCash: todayCollectedCash,
      todayCollectedUpi: todayCollectedUpi,
      todayCollectedOther: todayCollectedOther,
      todayCollectedTotal: todayCollectedTotal,
      todayNet: todayNet,
      supplierPaymentsToday: supplierPaymentsToday,
      totalToCollect: totalToCollect,
      totalToPay: totalToPay,
      netPosition: netPosition,
      lowStockItems: lowStockItems,
      dueRemindersCount: dueRemindersCount,
      whatsappText: whatsappText
    };
  }

  return {
    // QR Code Engine
    encodeQrMatrix: encodeQrMatrix,
    renderQrSvg: renderQrSvg,
    // UPI & WhatsApp
    buildUpiUrl: buildUpiUrl,
    renderUpiQrSvg: renderUpiQrSvg,
    buildWhatsAppReminder: buildWhatsAppReminder,
    // Period Analytics & V5 Operational Helpers
    filterByPeriod: filterByPeriod,
    summarizePeriod: summarizePeriod,
    getOverdueInfo: getOverdueInfo,
    buildClosingSummary: buildClosingSummary,
    // Exports, Templates, Statements & Owner Guide
    buildCsv: buildCsv,
    buildCsvTemplate: buildCsvTemplate,
    exportCsv: exportCsv,
    buildStatementHtml: buildStatementHtml,
    openPrintableStatement: openPrintableStatement,
    buildManualHtml: buildManualHtml,
    openPrintableManual: openPrintableManual,
    // Utility helpers
    formatInr: formatInr,
    cleanIndianPhone: cleanIndianPhone,
    sanitizeCsvCell: sanitizeCsvCell
  };
});
