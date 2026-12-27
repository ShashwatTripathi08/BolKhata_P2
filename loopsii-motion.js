/*!
 * loopsii-motion.js — Zero-dependency motion & generative canvas engine for BolKhata.
 * Recreates Loopsii's kinetic typography, morphing glass nav, 11x3 geometric hero mosaic,
 * scroll-scrubbed chapters, physical folder tabs, confetti clock, and pixel-dissolve canvas.
 *
 * Public API attached to window.LoopsiiMotion (and CommonJS exports in Node tests).
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.LoopsiiMotion = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  /* -------------------------------------------------------------------------
   * Constants — Exact Loopsii Easing Curves & Palette
   * ---------------------------------------------------------------------- */
  var EASING = Object.freeze({
    snap: 'cubic-bezier(.84,0,.16,1)',
    morph: 'cubic-bezier(.76,0,.24,1)',
    spring: 'cubic-bezier(.3,1.3,.4,1)'
  });

  var COLORS = Object.freeze([
    '#c4f041', // acid lime
    '#e0f661', // lemon spark
    '#fa8e66', // coral
    '#f3bd77', // apricot
    '#bce6fa', // sky blue
    '#9ec3d5', // steel mist
    '#aac2aa'  // sage
  ]);

  var CLOCK_CONFETTI_COLORS = Object.freeze([
    '#c4f041',
    '#e0f661',
    '#fa8e66',
    '#f3bd77',
    '#bce6fa',
    '#aac2aa'
  ]);

  var DEFAULT_PHRASES = Object.freeze([
    'credit',
    'payments',
    'stock',
    'receipts',
    'reports'
  ]);

  var MOSAIC_SHAPES = Object.freeze([
    'quarter-circle',
    'circle',
    'half-arch',
    'leaf',
    'parallelogram',
    'triangle',
    'rounded-notch'
  ]);

  var PRELOADER_STORAGE_KEY = 'bk_lp_intro';
  var SVG_NS = 'http://www.w3.org/2000/svg';

  /* -------------------------------------------------------------------------
   * Environment & Pure Math Helpers
   * ---------------------------------------------------------------------- */
  function hasDOM() {
    return (
      typeof window !== 'undefined' &&
      typeof document !== 'undefined' &&
      typeof document.querySelector === 'function'
    );
  }

  function isReducedMotion() {
    if (!hasDOM() || typeof window.matchMedia !== 'function') return false;
    try {
      return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function clamp(value, min, max) {
    var n = Number(value);
    if (!Number.isFinite(n)) return min;
    return n < min ? min : n > max ? max : n;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    if (edge1 === edge0) return x < edge0 ? 0 : 1;
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function gaussian(distance, sigma) {
    var s = sigma > 0 ? sigma : 1;
    return Math.exp(-(distance * distance) / (2 * s * s));
  }

  /**
   * 4x4 ordered Bayer dithering matrix normalized to [0, 1).
   */
  var BAYER_4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  function bayer4x4(x, y) {
    var ix = ((x | 0) % 4 + 4) % 4;
    var iy = ((y | 0) % 4 + 4) % 4;
    return BAYER_4[iy][ix] / 16;
  }

  /**
   * Deterministic 2D hash in [0, 1) for blue-noise style modulation.
   */
  function hash2D(x, y) {
    var n = Math.sin((x | 0) * 127.1 + (y | 0) * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  /**
   * Seeded PRNG (Mulberry32) for deterministic, balanced layouts.
   */
  function createRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Exact CSS cubic-bezier evaluator for JS-driven progress curves.
   */
  function cubicBezier(x1, y1, x2, y2) {
    var cx = 3 * x1;
    var bx = 3 * (x2 - x1) - cx;
    var ax = 1 - cx - bx;
    var cy = 3 * y1;
    var by = 3 * (y2 - y1) - cy;
    var ay = 1 - cy - by;

    function sampleX(t) {
      return ((ax * t + bx) * t + cx) * t;
    }
    function sampleY(t) {
      return ((ay * t + by) * t + cy) * t;
    }
    function sampleDerivX(t) {
      return (3 * ax * t + 2 * bx) * t + cx;
    }

    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 6; i++) {
        var err = sampleX(t) - x;
        var dx = sampleDerivX(t);
        if (Math.abs(err) < 1e-5 || Math.abs(dx) < 1e-6) break;
        t -= err / dx;
      }
      t = clamp(t, 0, 1);
      var lo = 0;
      var hi = 1;
      for (var j = 0; j < 10; j++) {
        var cur = sampleX(t);
        if (Math.abs(cur - x) < 1e-5) break;
        if (cur < x) lo = t;
        else hi = t;
        t = (lo + hi) * 0.5;
      }
      return sampleY(t);
    };
  }

  /**
   * Grapheme-safe string segmentation so Devanagari conjuncts/matras stay intact.
   */
  var _segmenter = null;
  function segmentGraphemes(str) {
    var s = String(str == null ? '' : str);
    if (!s) return [];
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      try {
        if (!_segmenter) {
          _segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
        }
        var out = [];
        var iter = _segmenter.segment(s);
        for (var item of iter) {
          out.push(item.segment);
        }
        return out;
      } catch (_) {
        // Fallback below
      }
    }
    return Array.from(s);
  }

  function normalizeText(raw) {
    return String(raw == null ? '' : raw).replace(/\r?\n\s*/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function parseColorToRGB(str, fallback) {
    if (!str) return fallback;
    var s = String(str).trim();
    var hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      var h = hex[1];
      if (h.length === 3) {
        return [
          parseInt(h[0] + h[0], 16),
          parseInt(h[1] + h[1], 16),
          parseInt(h[2] + h[2], 16)
        ];
      }
      return [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16)
      ];
    }
    var rgb = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (rgb) {
      return [
        clamp(Math.round(parseFloat(rgb[1])), 0, 255),
        clamp(Math.round(parseFloat(rgb[2])), 0, 255),
        clamp(Math.round(parseFloat(rgb[3])), 0, 255)
      ];
    }
    return fallback;
  }

  function lerpRGB(c0, c1, t) {
    var k = clamp(t, 0, 1);
    return (
      'rgb(' +
      Math.round(lerp(c0[0], c1[0], k)) +
      ',' +
      Math.round(lerp(c0[1], c1[1], k)) +
      ',' +
      Math.round(lerp(c0[2], c1[2], k)) +
      ')'
    );
  }

  /**
   * Pure geometry helpers for scroll-scrub math (directly unit-testable in Node).
   */
  function computeOverlapRatio(navRect, bandRect) {
    if (!navRect || !bandRect) return 0;
    var nh = navRect.bottom - navRect.top;
    var bh = bandRect.bottom - bandRect.top;
    if (nh <= 0 || bh <= 0) return 0;
    var overlap = Math.max(
      0,
      Math.min(navRect.bottom, bandRect.bottom) - Math.max(navRect.top, bandRect.top)
    );
    return clamp(overlap / nh, 0, 1);
  }

  function computeSectionProgress(rect, vh, startFrac, endFrac) {
    if (!rect) return 0;
    var viewH = vh > 0 ? vh : 800;
    var start = viewH * (startFrac == null ? 0.85 : startFrac);
    var end = viewH * (endFrac == null ? 0.25 : endFrac);
    var total = start + Math.max(0, rect.height) - end;
    return clamp((start - rect.top) / Math.max(1, total), 0, 1);
  }

  function computeDistractionMetrics(p) {
    var t = clamp(p, 0, 1);
    var k;
    if (t < 0.3) {
      k = smoothstep(0, 0.3, t);
    } else if (t <= 0.7) {
      k = 1;
    } else {
      k = 1 - smoothstep(0.7, 1, t);
    }
    return {
      progress: t,
      intensity: k,
      scale: lerp(0.9, 1.0, k),
      radius: lerp(24, 0, k)
    };
  }

  function computeIntroWordState(progress, index, total) {
    var n = Math.max(1, total | 0);
    var i = clamp(index | 0, 0, n - 1);
    var start = (i / n) * 0.82;
    var end = Math.min(1.06, start + 0.24);
    var wp = clamp((progress - start) / Math.max(0.0001, end - start), 0, 1);
    return {
      t: wp,
      opacity: lerp(0.22, 1, wp)
    };
  }

  function computeWheelState(progress, cardCount, stepDeg) {
    var count = Math.max(1, cardCount | 0);
    var maxIdx = Math.max(0, count - 1);
    var deg = stepDeg > 0 ? stepDeg : 24;
    var p = clamp(progress, 0, 1);
    var idxFloat = p * maxIdx;
    var activeIndex = clamp(Math.round(idxFloat), 0, maxIdx);
    var rot = -idxFloat * deg;
    var off = -idxFloat;
    return {
      progress: p,
      rotationDeg: rot === 0 ? 0 : rot,
      activeIndex: activeIndex,
      step: activeIndex + 1,
      odometerOffset: off === 0 ? 0 : off
    };
  }

  function computeRoadmapCardLayout(cardIndex, activeFloat, stepDeg, isMobile) {
    var deg = stepDeg > 0 ? stepDeg : (isMobile ? 32 : 24);
    var dist = cardIndex - activeFloat;
    var absDist = Math.abs(dist);
    var rawAngle = dist * deg;
    var angleDeg = Math.abs(rawAngle) < 0.0005 ? 0 : rawAngle;
    var zIndex = Math.max(1, 20 - Math.round(absDist * 4));
    var opacity = absDist < 0.05 ? 1 : clamp(1 - absDist * (isMobile ? 0.55 : 0.24), 0.18, 1);
    return {
      dist: dist === 0 ? 0 : dist,
      angleDeg: angleDeg,
      zIndex: zIndex,
      opacity: opacity
    };
  }

  function computeIntroClusterMetrics(progress) {
    var p = clamp(progress, 0, 1);
    var y = lerp(40, -30, p);
    var blur = p <= 0.5
      ? lerp(18, 0, smoothstep(0, 0.5, p))
      : lerp(0, 14, smoothstep(0.5, 1, p));
    return {
      progress: p,
      y: Math.abs(y) < 0.0005 ? 0 : y,
      blur: Math.abs(blur) < 0.0005 ? 0 : blur
    };
  }

  var OUTRO_OFFSETS_Y = [22, -6, -28, 12];

  function computeOutroWordState(pOutro, index, isMobile) {
    var j = Math.max(0, index | 0);
    var wp = clamp((clamp(pOutro, 0, 1) - j * 0.08) / 0.72, 0, 1);
    var dir = j % 2 === 0 ? -1 : 1;
    var scale = isMobile ? 0.45 : 1;
    var baseY = OUTRO_OFFSETS_Y[j % OUTRO_OFFSETS_Y.length] * scale;
    var offsetY = lerp(baseY * 1.9, baseY, smoothstep(0, 1, wp));
    var offsetX = dir * (1 - smoothstep(0, 1, wp)) * (isMobile ? 8 : 18);
    return {
      p: wp,
      dir: dir,
      baseY: baseY === 0 ? 0 : baseY,
      offsetY: Math.abs(offsetY) < 0.0005 ? 0 : offsetY,
      offsetX: Math.abs(offsetX) < 0.0005 ? 0 : offsetX
    };
  }

  function getDualBtnAngle(index) {
    var sign = index % 2 === 0 ? -1 : 1;
    var mag = 4 + ((index * 3) % 3); // 4, 5, or 6 deg alternating
    return sign * mag;
  }

  function getFolderOffset(index, hoveredIndex) {
    if (hoveredIndex == null || hoveredIndex < 0) return 0;
    if (index === hoveredIndex) return -26;
    if (index === hoveredIndex - 1) return -10;
    if (index > hoveredIndex) return 12;
    return 0;
  }

  /* -------------------------------------------------------------------------
   * DOM & Storage Safe Helpers
   * ---------------------------------------------------------------------- */
  function safeSessionGet(key) {
    try {
      if (typeof sessionStorage !== 'undefined') return sessionStorage.getItem(key);
    } catch (_) {
      return null;
    }
    return null;
  }

  function safeSessionSet(key, val) {
    try {
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, val);
    } catch (_) {
      // Ignore storage restrictions
    }
  }

  function safeGetEl(target, root) {
    if (!target) return null;
    if (typeof target === 'string') {
      if (!hasDOM()) return null;
      try {
        return (root && root.querySelector ? root : document).querySelector(target);
      } catch (_) {
        return null;
      }
    }
    return typeof target === 'object' && target.nodeType === 1 ? target : null;
  }

  function safeQueryAll(selector, root) {
    if (!hasDOM()) return [];
    var scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    try {
      return Array.prototype.slice.call(scope.querySelectorAll(selector));
    } catch (_) {
      return [];
    }
  }

  function isHiddenInDOM(el) {
    if (!el || !hasDOM()) return true;
    var node = el;
    while (node && node.nodeType === 1) {
      if (node.hidden) return true;
      node = node.parentElement;
    }
    return false;
  }

  function safeRAF(cb) {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      return window.requestAnimationFrame(cb);
    }
    return setTimeout(function () {
      cb(Date.now());
    }, 16);
  }

  function safeCancelRAF(id) {
    if (id == null) return;
    if (typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(id);
    } else {
      clearTimeout(id);
    }
  }

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return el;
  }

  /**
   * Inline BolKhata ledger + soundwave SVG mark matching assets/logo.svg.
   */
  function buildBolKhataMarkSvg(opts) {
    var o = opts || {};
    var stroke = o.stroke || '#141414';
    var pageFill = o.pageFill || '#FFFDF7';
    var accent = o.accent || '#c4f041';
    var barMain = o.barMain || '#141414';
    var barSide = o.barSide || '#034F46';
    var size = o.size || 58;

    var svg = createSvgEl('svg', {
      viewBox: '0 0 100 100',
      width: size,
      height: size,
      'aria-hidden': 'true',
      focusable: 'false'
    });
    svg.style.display = 'block';
    svg.style.width = '100%';
    svg.style.height = '100%';

    // Folded khata ledger page
    svg.appendChild(
      createSvgEl('path', {
        d: 'M24 14 H62 L80 32 V80 A7 7 0 0 1 73 87 H24 A7 7 0 0 1 17 80 V21 A7 7 0 0 1 24 14 Z',
        fill: pageFill,
        stroke: stroke,
        'stroke-width': '5',
        'stroke-linejoin': 'round'
      })
    );
    // Left binding edge
    svg.appendChild(
      createSvgEl('line', {
        x1: '29',
        y1: '15.5',
        x2: '29',
        y2: '85.5',
        stroke: stroke,
        'stroke-width': '3.5'
      })
    );
    // Dog-ear corner fold
    svg.appendChild(
      createSvgEl('path', {
        d: 'M62 14 V27 A5 5 0 0 0 67 32 H80 Z',
        fill: accent,
        stroke: stroke,
        'stroke-width': '4.5',
        'stroke-linejoin': 'round'
      })
    );
    // Voice soundwave bars (living khata rows)
    svg.appendChild(
      createSvgEl('rect', { x: '37', y: '50', width: '6.5', height: '16', rx: '3.25', fill: barSide })
    );
    svg.appendChild(
      createSvgEl('rect', { x: '47.5', y: '38', width: '6.5', height: '35', rx: '3.25', fill: barMain })
    );
    svg.appendChild(
      createSvgEl('rect', { x: '58', y: '45', width: '6.5', height: '24', rx: '3.25', fill: barSide })
    );
    svg.appendChild(
      createSvgEl('rect', { x: '68.5', y: '52', width: '5.5', height: '12', rx: '2.75', fill: barSide })
    );
    // Footer ledger rule
    svg.appendChild(
      createSvgEl('line', {
        x1: '37',
        y1: '78',
        x2: '72',
        y2: '78',
        stroke: stroke,
        'stroke-width': '3.5',
        'stroke-linecap': 'round',
        opacity: '0.24'
      })
    );
    return svg;
  }

  /**
   * Builds one crisp Loopsii geometric SVG shape in a 100x100 viewBox.
   */
  function buildMosaicShapeSvg(shape, color) {
    var svg = createSvgEl('svg', {
      viewBox: '0 0 100 100',
      preserveAspectRatio: 'none',
      'shape-rendering': 'geometricPrecision',
      'aria-hidden': 'true',
      focusable: 'false'
    });
    svg.style.display = 'block';
    svg.style.width = '100%';
    svg.style.height = '100%';

    var node;
    switch (shape) {
      case 'quarter-circle':
        node = createSvgEl('path', { d: 'M0 0 H100 A100 100 0 0 1 0 100 Z', fill: color });
        break;
      case 'circle':
        node = createSvgEl('circle', { cx: '50', cy: '50', r: '50', fill: color });
        break;
      case 'half-arch':
        node = createSvgEl('path', { d: 'M0 100 V50 A50 50 0 0 1 100 50 V100 Z', fill: color });
        break;
      case 'leaf':
        node = createSvgEl('path', { d: 'M0 100 C0 42 42 0 100 0 C100 58 58 100 0 100 Z', fill: color });
        break;
      case 'parallelogram':
        node = createSvgEl('polygon', { points: '20,0 100,0 80,100 0,100', fill: color });
        break;
      case 'triangle':
        node = createSvgEl('polygon', { points: '0,0 100,0 0,100', fill: color });
        break;
      case 'rounded-notch':
      default:
        node = createSvgEl('path', { d: 'M0 0 H100 V50 A50 50 0 0 0 50 100 H0 Z', fill: color });
        break;
    }
    node.setAttribute('class', 'lp-mosaic-shape');
    node.style.transition = 'fill 720ms ' + EASING.snap;
    svg.appendChild(node);
    return svg;
  }

  /* -------------------------------------------------------------------------
   * 1. initPreloader(opts?)
   * ---------------------------------------------------------------------- */
  function initPreloader(opts) {
    var o = opts || {};
    var noop = { played: false, skip: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var key = o.storageKey || PRELOADER_STORAGE_KEY;
    var durationMs = Math.max(120, Math.min(o.forceDuration ? 5000 : 620, o.durationMs || 520));
    var preloaderEl = safeGetEl(o.el || '.lp-preloader');
    var navEl = safeGetEl(o.navEl || '.lp-nav');
    var timers = [];
    var finished = false;
    var createdByUs = false;

    function clearTimers() {
      for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
      timers.length = 0;
    }

    function finishImmediately() {
      if (finished) return;
      finished = true;
      clearTimers();
      if (preloaderEl) {
        preloaderEl.style.pointerEvents = 'none';
        preloaderEl.style.opacity = '0';
        preloaderEl.hidden = true;
        preloaderEl.setAttribute('aria-hidden', 'true');
        preloaderEl.classList.add('is-done');
        preloaderEl.classList.remove('is-leaving');
        if (createdByUs && preloaderEl.parentNode) {
          preloaderEl.parentNode.removeChild(preloaderEl);
        }
      }
      if (navEl) {
        navEl.style.transform = '';
        navEl.style.transition = '';
      }
    }

    var alreadySeen = !o.force && safeSessionGet(key) === '1';
    if (alreadySeen || isReducedMotion()) {
      finishImmediately();
      return noop;
    }

    if (!preloaderEl && o.autoCreate && document.body) {
      preloaderEl = document.createElement('div');
      preloaderEl.className = 'lp-preloader';
      preloaderEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(preloaderEl);
      createdByUs = true;
    }

    safeSessionSet(key, '1');

    var markEl = null;
    if (preloaderEl) {
      preloaderEl.hidden = false;
      preloaderEl.removeAttribute('hidden');
      preloaderEl.setAttribute('aria-hidden', 'true');
      preloaderEl.classList.remove('is-done', 'is-leaving');
      preloaderEl.style.position = preloaderEl.style.position || 'fixed';
      preloaderEl.style.inset = preloaderEl.style.inset || '0';
      preloaderEl.style.zIndex = preloaderEl.style.zIndex || '9999';
      preloaderEl.style.display = 'grid';
      preloaderEl.style.placeItems = 'center';
      preloaderEl.style.backgroundColor = '#c4f041';
      preloaderEl.style.backgroundImage =
        'linear-gradient(to right, rgba(20,20,20,0.08) 1px, transparent 1px),' +
        'linear-gradient(to bottom, rgba(20,20,20,0.08) 1px, transparent 1px)';
      preloaderEl.style.backgroundSize = '48px 48px';
      preloaderEl.style.opacity = '1';
      preloaderEl.style.transform = 'translate3d(0,0,0)';
      preloaderEl.style.pointerEvents = 'auto';
      preloaderEl.style.transition =
        'transform 420ms ' + EASING.snap + ', opacity 340ms ' + EASING.morph;

      markEl = preloaderEl.querySelector('.lp-preloader-mark');
      if (!markEl && preloaderEl.children.length === 0) {
        markEl = document.createElement('div');
        markEl.className = 'lp-preloader-mark';
        markEl.style.width = '78px';
        markEl.style.height = '78px';
        markEl.appendChild(
          buildBolKhataMarkSvg({
            size: 78,
            stroke: '#141414',
            pageFill: '#FFFDF7',
            accent: '#fa8e66',
            barMain: '#141414',
            barSide: '#034F46'
          })
        );
        preloaderEl.appendChild(markEl);
      } else if (!markEl) {
        markEl = preloaderEl.firstElementChild;
      }

      if (markEl) {
        markEl.style.transform = 'scale(0.86) rotate(0deg)';
        markEl.style.transition = 'transform ' + durationMs + 'ms ' + EASING.snap;
        void markEl.offsetWidth;
        safeRAF(function () {
          if (!finished && markEl) {
            markEl.style.transform = 'scale(1.04) rotate(360deg)';
          }
        });
      }
    }

    if (navEl) {
      navEl.style.transition = 'none';
      navEl.style.transform = 'translate3d(0,-160%,0)';
      void navEl.offsetWidth;
    }

    // Lift & fade preloader at ~durationMs, release pointer events immediately.
    timers.push(
      setTimeout(function () {
        if (finished) return;
        if (preloaderEl) {
          preloaderEl.style.pointerEvents = 'none';
          preloaderEl.classList.add('is-leaving');
          preloaderEl.style.transform = 'translate3d(0,-100%,0)';
          preloaderEl.style.opacity = '0';
        }
        if (navEl) {
          navEl.style.transition = 'transform 620ms ' + EASING.snap;
          navEl.style.transform = 'translate3d(0,0,0)';
        }
      }, durationMs)
    );

    // Safety-clean preloader & inline nav transform after exit finishes.
    timers.push(setTimeout(finishImmediately, durationMs + 680));

    return {
      played: true,
      skip: finishImmediately,
      destroy: finishImmediately
    };
  }

  /* -------------------------------------------------------------------------
   * 2. initNavMorph({ navEl, bodyEl, darkBands })
   * ---------------------------------------------------------------------- */
  function initNavMorph(opts) {
    var o = opts || {};
    var noop = { update: function () {}, setForceCompact: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var navEl = safeGetEl(o.navEl) || safeGetEl('.lp-nav') || safeGetEl('#nav');
    var bodyEl = safeGetEl(o.bodyEl) || document.body;
    if (!bodyEl) return noop;

    var threshold = o.threshold != null ? Number(o.threshold) : 36;
    var forceCompact = Boolean(o.forceCompact);
    var rafId = null;
    var destroyed = false;
    var themeObs = null;

    function resolveDarkBands() {
      if (typeof o.darkBands === 'string') return safeQueryAll(o.darkBands);
      if (o.darkBands && typeof o.darkBands.length === 'number') {
        return Array.prototype.slice.call(o.darkBands);
      }
      return safeQueryAll('.lp-dark-band');
    }

    function isDarkRootTheme() {
      var docEl = document.documentElement;
      if (docEl && docEl.getAttribute('data-theme') === 'dark') return true;
      if (bodyEl.getAttribute('data-theme') === 'dark') return true;
      if (bodyEl.classList.contains('dark') || bodyEl.classList.contains('theme-dark')) return true;
      return false;
    }

    function update() {
      if (destroyed) return;
      rafId = null;
      var scrollY = window.scrollY || window.pageYOffset || 0;
      var compact = forceCompact || scrollY > threshold;
      bodyEl.classList.toggle('is-compact', compact);

      var inverse = 0;
      if (isDarkRootTheme()) {
        inverse = 1;
      } else if (navEl) {
        var navRect = navEl.getBoundingClientRect();
        if (navRect.height > 0) {
          var bands = resolveDarkBands();
          var maxRatio = 0;
          for (var i = 0; i < bands.length; i++) {
            var band = bands[i];
            if (!band || isHiddenInDOM(band)) continue;
            var ratio = computeOverlapRatio(navRect, band.getBoundingClientRect());
            if (ratio > maxRatio) maxRatio = ratio;
          }
          inverse = smoothstep(0.05, 0.95, maxRatio);
        }
      }

      bodyEl.style.setProperty('--nav-inverse', inverse.toFixed(3));
      if (navEl) {
        navEl.classList.toggle('is-inverse', inverse >= 0.5);
      }
    }

    function schedule() {
      if (destroyed || rafId != null) return;
      rafId = safeRAF(update);
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    if (typeof MutationObserver === 'function') {
      try {
        themeObs = new MutationObserver(schedule);
        if (document.documentElement) {
          themeObs.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme', 'class']
          });
        }
        themeObs.observe(bodyEl, {
          attributes: true,
          attributeFilter: ['data-theme', 'class']
        });
      } catch (_) {
        themeObs = null;
      }
    }

    update();

    return {
      update: update,
      setForceCompact: function (flag) {
        forceCompact = Boolean(flag);
        update();
      },
      destroy: function () {
        destroyed = true;
        if (rafId != null) safeCancelRAF(rafId);
        rafId = null;
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
        if (themeObs) {
          themeObs.disconnect();
          themeObs = null;
        }
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 3. initWeightHover(root?)
   * ---------------------------------------------------------------------- */
  var _weightCleanups = new WeakMap();

  function splitWeightLink(el) {
    if (!el) return [];
    var existingSpans = el.querySelectorAll('.lp-wchar');
    var raw;
    if (existingSpans.length > 0 && el.dataset.raw != null) {
      raw = el.dataset.raw;
      if (el.dataset.lpWeightSplit === raw) {
        return Array.prototype.slice.call(existingSpans);
      }
    } else {
      raw = normalizeText(el.textContent);
      el.dataset.raw = raw;
    }

    el.setAttribute('aria-label', raw);
    el.dataset.lpWeightSplit = raw;
    el.textContent = '';

    var chars = segmentGraphemes(raw);
    var spans = [];
    for (var i = 0; i < chars.length; i++) {
      var span = document.createElement('span');
      span.className = 'lp-wchar';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = chars[i] === ' ' ? '\u00A0' : chars[i];
      span.style.display = 'inline-block';
      span.style.fontWeight = '500';
      span.style.fontVariationSettings = '"wght" 500';
      span.style.transition =
        'font-weight 260ms ' + EASING.morph + ', font-variation-settings 260ms ' + EASING.morph;
      el.appendChild(span);
      spans.push(span);
    }
    return spans;
  }

  function initWeightHover(root) {
    var noop = { refresh: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var cleanups = [];
    var scope = safeGetEl(root) || document;

    function bindEl(el) {
      var spans = splitWeightLink(el);
      if (!spans.length) return;
      if (_weightCleanups.has(el)) return;

      var centers = [];
      var rafId = null;
      var lastClientX = 0;
      var active = false;

      function measureCenters() {
        centers = [];
        for (var i = 0; i < spans.length; i++) {
          var r = spans[i].getBoundingClientRect();
          centers.push(r.left + r.width * 0.5);
        }
      }

      function applyWave() {
        rafId = null;
        if (!active || !spans.length) return;
        var rect = el.getBoundingClientRect();
        var sigmaPx = Math.max(24, rect.width * 0.19);
        for (var i = 0; i < spans.length; i++) {
          var c = centers[i];
          var d = c != null ? (lastClientX - c) / sigmaPx : 1;
          var k = gaussian(d, 1.0);
          var w = Math.round(lerp(450, 820, k));
          spans[i].style.fontWeight = String(w);
          spans[i].style.fontVariationSettings = '"wght" ' + w;
        }
      }

      function onEnter() {
        if (isReducedMotion()) return;
        active = true;
        // Re-fetch in case language changed spans
        spans = Array.prototype.slice.call(el.querySelectorAll('.lp-wchar'));
        for (var i = 0; i < spans.length; i++) {
          spans[i].style.transition =
            'font-weight 90ms linear, font-variation-settings 90ms linear';
        }
        measureCenters();
      }

      function onMove(ev) {
        if (isReducedMotion()) return;
        if (!active) onEnter();
        lastClientX = ev.clientX;
        if (rafId == null) rafId = safeRAF(applyWave);
      }

      function onLeave() {
        active = false;
        if (rafId != null) {
          safeCancelRAF(rafId);
          rafId = null;
        }
        spans = Array.prototype.slice.call(el.querySelectorAll('.lp-wchar'));
        for (var i = 0; i < spans.length; i++) {
          spans[i].style.transition =
            'font-weight 320ms ' + EASING.morph + ', font-variation-settings 320ms ' + EASING.morph;
          spans[i].style.fontWeight = '500';
          spans[i].style.fontVariationSettings = '"wght" 500';
        }
      }

      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
      el.addEventListener('pointercancel', onLeave);

      var cleanup = function () {
        active = false;
        if (rafId != null) safeCancelRAF(rafId);
        el.removeEventListener('pointerenter', onEnter);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        el.removeEventListener('pointercancel', onLeave);
        _weightCleanups.delete(el);
      };
      _weightCleanups.set(el, cleanup);
      cleanups.push(cleanup);
    }

    function refresh() {
      var links = safeQueryAll('.lp-weight-link', scope);
      for (var i = 0; i < links.length; i++) {
        bindEl(links[i]);
      }
    }

    refresh();

    return {
      refresh: refresh,
      destroy: function () {
        for (var i = 0; i < cleanups.length; i++) cleanups[i]();
        cleanups.length = 0;
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 4. initDualButtons(root?)
   * ---------------------------------------------------------------------- */
  var _dualBtnCleanups = new WeakMap();

  function splitDualBtnText(btnEl) {
    var textEl = btnEl ? btnEl.querySelector('.lp-btn-text') : null;
    if (!textEl) return [];

    var existingSpans = textEl.querySelectorAll('.lp-btn-char');
    var raw;
    if (existingSpans.length > 0 && textEl.dataset.raw != null) {
      raw = textEl.dataset.raw;
      if (textEl.dataset.lpBtnSplit === raw) {
        return Array.prototype.slice.call(existingSpans);
      }
    } else {
      raw = normalizeText(textEl.textContent);
      textEl.dataset.raw = raw;
    }

    textEl.dataset.lpBtnSplit = raw;
    if (!btnEl.getAttribute('aria-label') || btnEl.dataset.lpAutoAria === '1') {
      btnEl.setAttribute('aria-label', raw);
      btnEl.dataset.lpAutoAria = '1';
    }
    textEl.textContent = '';

    var chars = segmentGraphemes(raw);
    var spans = [];
    for (var i = 0; i < chars.length; i++) {
      var span = document.createElement('span');
      span.className = 'lp-btn-char';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = chars[i] === ' ' ? '\u00A0' : chars[i];
      span.style.display = 'inline-block';
      span.style.setProperty('--deg', getDualBtnAngle(i) + 'deg');
      span.style.setProperty('--i', String(i));
      span.style.fontWeight = '540';
      span.style.fontVariationSettings = '"wght" 540';
      span.style.transform = 'translate3d(0,0,0) rotate(0deg) scale(1)';
      textEl.appendChild(span);
      spans.push(span);
    }
    return spans;
  }

  function initDualButtons(root) {
    var noop = { refresh: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var cleanups = [];
    var scope = safeGetEl(root) || document;

    function bindBtn(btn) {
      var spans = splitDualBtnText(btn);
      if (!spans.length) return;
      if (_dualBtnCleanups.has(btn)) return;

      function applyActiveWave(pivotRatio) {
        if (isReducedMotion()) return;
        spans = Array.prototype.slice.call(btn.querySelectorAll('.lp-btn-char'));
        btn.classList.add('is-kinetic');
        var pivotIdx = pivotRatio == null ? -1 : pivotRatio * (spans.length - 1);
        for (var i = 0; i < spans.length; i++) {
          var delay = i * 18;
          var extraScale = 1.18;
          if (pivotIdx >= 0) {
            var prox = gaussian((i - pivotIdx) / 2.2, 1.0);
            extraScale = lerp(1.1, 1.22, prox);
          }
          var s = spans[i];
          s.style.transition =
            'transform 420ms ' + EASING.spring + ' ' + delay + 'ms,' +
            'font-weight 260ms ' + EASING.morph + ' ' + delay + 'ms,' +
            'font-variation-settings 260ms ' + EASING.morph + ' ' + delay + 'ms';
          s.style.transform =
            'translate3d(0,-1.5px,0) rotate(var(--deg)) scale(' + extraScale.toFixed(3) + ')';
          s.style.fontWeight = '800';
          s.style.fontVariationSettings = '"wght" 800';
        }
      }

      function onEnter() {
        applyActiveWave(null);
      }

      function onMove(ev) {
        if (isReducedMotion()) return;
        var rect = btn.getBoundingClientRect();
        if (rect.width <= 0) return;
        var ratio = clamp((ev.clientX - rect.left) / rect.width, 0, 1);
        applyActiveWave(ratio);
      }

      function onLeave() {
        btn.classList.remove('is-kinetic');
        spans = Array.prototype.slice.call(btn.querySelectorAll('.lp-btn-char'));
        for (var i = 0; i < spans.length; i++) {
          var delay = i * 10;
          var s = spans[i];
          s.style.transition =
            'transform 340ms ' + EASING.morph + ' ' + delay + 'ms,' +
            'font-weight 240ms ' + EASING.morph + ' ' + delay + 'ms,' +
            'font-variation-settings 240ms ' + EASING.morph + ' ' + delay + 'ms';
          s.style.transform = 'translate3d(0,0,0) rotate(0deg) scale(1)';
          s.style.fontWeight = '540';
          s.style.fontVariationSettings = '"wght" 540';
        }
      }

      btn.addEventListener('pointerenter', onEnter);
      btn.addEventListener('pointermove', onMove);
      btn.addEventListener('pointerleave', onLeave);
      btn.addEventListener('pointercancel', onLeave);
      btn.addEventListener('focus', onEnter);
      btn.addEventListener('blur', onLeave);

      var cleanup = function () {
        btn.removeEventListener('pointerenter', onEnter);
        btn.removeEventListener('pointermove', onMove);
        btn.removeEventListener('pointerleave', onLeave);
        btn.removeEventListener('pointercancel', onLeave);
        btn.removeEventListener('focus', onEnter);
        btn.removeEventListener('blur', onLeave);
        _dualBtnCleanups.delete(btn);
      };
      _dualBtnCleanups.set(btn, cleanup);
      cleanups.push(cleanup);
    }

    function refresh() {
      var btns = safeQueryAll('.lp-btn', scope);
      for (var i = 0; i < btns.length; i++) bindBtn(btns[i]);
    }

    refresh();

    return {
      refresh: refresh,
      destroy: function () {
        for (var i = 0; i < cleanups.length; i++) cleanups[i]();
        cleanups.length = 0;
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 5. initHeroMosaic({ container, phraseEl, words, intervalMs = 2600 })
   * ---------------------------------------------------------------------- */
  function initHeroMosaic(opts) {
    var o = opts || {};
    var noop = {
      setWords: function () {},
      pause: function () {},
      resume: function () {},
      step: function () {},
      destroy: function () {}
    };
    if (!hasDOM()) return noop;

    var container = safeGetEl(o.container) || safeGetEl('.lp-mosaic');
    var phraseEl = safeGetEl(o.phraseEl) || safeGetEl('.lp-phrase');
    if (!container && !phraseEl) return noop;

    var intervalMs = Math.max(900, Number(o.intervalMs) || 2600);
    var words = Array.isArray(o.words) && o.words.length
      ? o.words.slice()
      : DEFAULT_PHRASES.slice();
    var wordIndex = 0;
    var timerId = null;
    var swapTimerId = null;
    var pulseTimerId = null;
    var paused = false;
    var visible = true;
    var destroyed = false;
    var cols = 11;
    var rows = 3;
    var cells = [];
    var centerCell = null;
    var rng = createRng(42071);
    var io = null;
    var mq = null;

    function pickGridDims() {
      var vw = window.innerWidth || 1280;
      return vw <= 640 ? { cols: 7, rows: 3 } : { cols: 11, rows: 3 };
    }

    function pickNonMatchingColor(prevColor, leftColor, topColor) {
      for (var tries = 0; tries < 14; tries++) {
        var c = COLORS[Math.floor(rng() * COLORS.length)];
        if (c !== prevColor && c !== leftColor && c !== topColor) return c;
      }
      return COLORS[Math.floor(rng() * COLORS.length)];
    }

    function buildGrid() {
      if (!container) return;
      var dims = pickGridDims();
      cols = dims.cols;
      rows = dims.rows;
      var centerCol = Math.floor(cols / 2);
      var centerRow = 1;

      container.innerHTML = '';
      container.style.display = 'grid';
      container.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(0, 1fr))';
      container.style.gap = '0px';
      container.style.padding = '0px';
      container.style.setProperty('--mosaic-cols', String(cols));
      container.style.setProperty('--mosaic-rows', String(rows));

      cells = [];
      centerCell = null;

      var colorGrid = [];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var isCenter = r === centerRow && c === centerCol;
          var cell = document.createElement('div');
          cell.className = isCenter ? 'lp-mosaic-cell lp-mosaic-cell--center' : 'lp-mosaic-cell';
          cell.setAttribute('aria-hidden', 'true');
          cell.style.position = 'relative';
          cell.style.aspectRatio = '1 / 1';
          cell.style.margin = '0px';
          cell.style.overflow = 'hidden';
          cell.style.transformOrigin = '50% 50%';
          cell.style.transition = 'transform 720ms ' + EASING.snap;

          if (isCenter) {
            cell.style.borderRadius = '9999px';
            cell.style.backgroundColor = '#fa8e66';
            cell.style.display = 'grid';
            cell.style.placeItems = 'center';
            cell.style.padding = '18%';
            cell.style.boxSizing = 'border-box';
            cell.appendChild(
              buildBolKhataMarkSvg({
                size: 64,
                stroke: '#141414',
                pageFill: '#FFFDF7',
                accent: '#c4f041',
                barMain: '#141414',
                barSide: '#034F46'
              })
            );
            colorGrid.push('#fa8e66');
            centerCell = cell;
            container.appendChild(cell);
            continue;
          }

          cell.style.padding = '0px';
          cell.style.borderRadius = '0px';

          var leftColor = c > 0 ? colorGrid[r * cols + (c - 1)] : '';
          var topColor = r > 0 ? colorGrid[(r - 1) * cols + c] : '';
          var color = pickNonMatchingColor('', leftColor, topColor);
          colorGrid.push(color);

          var shape = MOSAIC_SHAPES[(r * 3 + c + Math.floor(rng() * 3)) % MOSAIC_SHAPES.length];
          var deg = Math.floor(rng() * 4) * 90;
          cell.style.transform = 'rotate(' + deg + 'deg)';
          var svg = buildMosaicShapeSvg(shape, color);
          cell.appendChild(svg);

          var shapeNode = svg.querySelector('.lp-mosaic-shape');
          var dist = Math.hypot(c - centerCol, r - centerRow);
          cells.push({
            el: cell,
            shapeNode: shapeNode,
            color: color,
            deg: deg,
            col: c,
            row: r,
            dist: dist
          });
          container.appendChild(cell);
        }
      }
    }

    function morphMosaic() {
      if (!container || isReducedMotion()) return;
      for (var i = 0; i < cells.length; i++) {
        var item = cells[i];
        var stepRot = (rng() < 0.5 ? 1 : -1) * (rng() < 0.65 ? 90 : 180);
        item.deg += stepRot;
        var delay = Math.round(item.dist * 18);
        item.el.style.transitionDelay = delay + 'ms';
        item.el.style.transform = 'rotate(' + item.deg + 'deg)';

        var nextColor = pickNonMatchingColor(item.color, '', '');
        item.color = nextColor;
        if (item.shapeNode) {
          item.shapeNode.style.transitionDelay = delay + 'ms';
          item.shapeNode.setAttribute('fill', nextColor);
        }
      }
      if (centerCell) {
        var tilt = (rng() < 0.5 ? -1 : 1) * 5;
        centerCell.style.transition = 'transform 360ms ' + EASING.spring;
        centerCell.style.transform = 'scale(1.06) rotate(' + tilt + 'deg)';
        clearTimeout(pulseTimerId);
        pulseTimerId = setTimeout(function () {
          if (centerCell && !destroyed) {
            centerCell.style.transition = 'transform 460ms ' + EASING.morph;
            centerCell.style.transform = 'scale(1) rotate(0deg)';
          }
        }, 320);
      }
    }

    function renderWordImmediate(word) {
      if (!phraseEl) return;
      phraseEl.setAttribute('aria-label', word);
      phraseEl.textContent = '';
      var chars = segmentGraphemes(word);
      for (var i = 0; i < chars.length; i++) {
        var span = document.createElement('span');
        span.className = 'lp-phrase-char';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = chars[i] === ' ' ? '\u00A0' : chars[i];
        span.style.display = 'inline-block';
        span.style.fontWeight = '600';
        span.style.fontVariationSettings = '"wght" 600';
        span.style.opacity = '1';
        span.style.transform = 'translate3d(0,0,0) scale(1) rotate(0deg)';
        phraseEl.appendChild(span);
      }
    }

    function animatePhraseTo(nextWord) {
      if (!phraseEl) return;
      if (isReducedMotion()) {
        renderWordImmediate(nextWord);
        return;
      }

      clearTimeout(swapTimerId);
      var outSpans = phraseEl.querySelectorAll('.lp-phrase-char');
      var outCount = outSpans.length;
      for (var i = 0; i < outCount; i++) {
        var outDeg = (i % 2 === 0 ? -1 : 1) * 6;
        var s = outSpans[i];
        s.style.transition =
          'transform 260ms ' + EASING.snap + ' ' + i * 16 + 'ms,' +
          'opacity 210ms ease ' + i * 16 + 'ms';
        s.style.transform = 'translate3d(0,-6px,0) scale(0.65) rotate(' + outDeg + 'deg)';
        s.style.opacity = '0';
      }

      var waitMs = outCount > 0 ? Math.min(340, 170 + outCount * 16) : 0;
      swapTimerId = setTimeout(function () {
        if (destroyed || !phraseEl) return;
        phraseEl.setAttribute('aria-label', nextWord);
        phraseEl.textContent = '';
        var chars = segmentGraphemes(nextWord);
        var inSpans = [];
        for (var j = 0; j < chars.length; j++) {
          var inDeg = (j % 2 === 0 ? -1 : 1) * 8;
          var span = document.createElement('span');
          span.className = 'lp-phrase-char';
          span.setAttribute('aria-hidden', 'true');
          span.textContent = chars[j] === ' ' ? '\u00A0' : chars[j];
          span.style.display = 'inline-block';
          span.style.opacity = '0';
          span.style.fontWeight = '800';
          span.style.fontVariationSettings = '"wght" 800';
          span.style.transform = 'translate3d(0,18px,0) scale(0.7) rotate(' + inDeg + 'deg)';
          phraseEl.appendChild(span);
          inSpans.push(span);
        }

        void phraseEl.offsetWidth;
        safeRAF(function () {
          if (destroyed) return;
          for (var k = 0; k < inSpans.length; k++) {
            var delay = k * 20;
            var sp = inSpans[k];
            sp.style.transition =
              'transform 520ms ' + EASING.spring + ' ' + delay + 'ms,' +
              'opacity 280ms ease ' + delay + 'ms,' +
              'font-weight 460ms ' + EASING.morph + ' ' + delay + 'ms,' +
              'font-variation-settings 460ms ' + EASING.morph + ' ' + delay + 'ms';
            sp.style.transform = 'translate3d(0,0,0) scale(1) rotate(0deg)';
            sp.style.opacity = '1';
            sp.style.fontWeight = '600';
            sp.style.fontVariationSettings = '"wght" 600';
          }
        });
      }, waitMs);
    }

    function step() {
      if (destroyed || !words.length) return;
      wordIndex = (wordIndex + 1) % words.length;
      animatePhraseTo(words[wordIndex]);
      morphMosaic();
    }

    function stopTimer() {
      if (timerId != null) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function startTimer() {
      stopTimer();
      if (destroyed || paused || !visible || isReducedMotion() || words.length < 2) return;
      timerId = setInterval(step, intervalMs);
    }

    function onVisibility() {
      visible = document.visibilityState !== 'hidden';
      if (visible) startTimer();
      else stopTimer();
    }

    function onBreakpointChange() {
      if (destroyed) return;
      var dims = pickGridDims();
      if (dims.cols !== cols || dims.rows !== rows) {
        buildGrid();
      }
    }

    buildGrid();
    renderWordImmediate(words[0] || '');

    if (typeof window.matchMedia === 'function') {
      try {
        mq = window.matchMedia('(max-width: 640px)');
        if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onBreakpointChange);
        else if (typeof mq.addListener === 'function') mq.addListener(onBreakpointChange);
      } catch (_) {
        mq = null;
      }
    }

    document.addEventListener('visibilitychange', onVisibility);

    var watchTarget = container || phraseEl;
    if (watchTarget && typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        function (entries) {
          var isVis = entries.some(function (en) {
            return en.isIntersecting;
          });
          visible = isVis && document.visibilityState !== 'hidden';
          if (visible) startTimer();
          else stopTimer();
        },
        { threshold: 0.05 }
      );
      io.observe(watchTarget);
    }

    startTimer();

    return {
      setWords: function (nextWords) {
        if (!Array.isArray(nextWords) || nextWords.length === 0) return;
        words = nextWords.slice();
        wordIndex = 0;
        animatePhraseTo(words[0]);
        morphMosaic();
        startTimer();
      },
      pause: function () {
        paused = true;
        stopTimer();
      },
      resume: function () {
        paused = false;
        startTimer();
      },
      step: step,
      destroy: function () {
        destroyed = true;
        stopTimer();
        clearTimeout(swapTimerId);
        clearTimeout(pulseTimerId);
        document.removeEventListener('visibilitychange', onVisibility);
        if (io) {
          io.disconnect();
          io = null;
        }
        if (mq) {
          if (typeof mq.removeEventListener === 'function') {
            mq.removeEventListener('change', onBreakpointChange);
          } else if (typeof mq.removeListener === 'function') {
            mq.removeListener(onBreakpointChange);
          }
          mq = null;
        }
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 6. initScrollScrub(opts?)
   * ---------------------------------------------------------------------- */
  function splitScrubWords(el) {
    if (!el) return [];
    var existing = el.querySelectorAll('.lp-scrub-word');
    var raw;
    if (existing.length > 0 && el.dataset.raw != null) {
      raw = el.dataset.raw;
      if (el.dataset.lpScrubSplit === raw) {
        return Array.prototype.slice.call(existing);
      }
    } else {
      raw = normalizeText(el.textContent);
      el.dataset.raw = raw;
    }

    el.dataset.lpScrubSplit = raw;
    el.textContent = '';
    var parts = raw.split(' ').filter(Boolean);
    var spans = [];
    for (var i = 0; i < parts.length; i++) {
      var span = document.createElement('span');
      span.className = 'lp-scrub-word';
      span.textContent = parts[i];
      span.style.opacity = '0.22';
      span.style.color = '#8a8a85';
      el.appendChild(span);
      if (i < parts.length - 1) el.appendChild(document.createTextNode(' '));
      spans.push(span);
    }
    return spans;
  }

  function initScrollScrub(opts) {
    var o = opts || {};
    var noop = { refresh: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var scope = safeGetEl(o.root) || document;
    var rafId = null;
    var destroyed = false;
    var introItems = [];
    var introClusterEl = null;
    var distractionEl = null;
    var demoHeadEl = null;
    var roadmapEl = null;
    var roadmapTrackEl = null;
    var roadmapWheelEl = null;
    var roadmapCards = [];
    var roadmapPills = [];
    var roadmapOdoEl = null;
    var outroEl = null;
    var outroWords = [];
    var pillCleanups = [];
    var inkRGB = [20, 20, 20];
    var mutedRGB = [138, 138, 133];
    var themeObs = null;

    function refreshInkColor() {
      try {
        var docStyle = window.getComputedStyle(document.documentElement);
        var raw = docStyle.getPropertyValue('--lp-ink') || docStyle.color;
        inkRGB = parseColorToRGB(raw, [20, 20, 20]);
      } catch (_) {
        inkRGB = [20, 20, 20];
      }
    }

    function clearPillCleanups() {
      for (var i = 0; i < pillCleanups.length; i++) pillCleanups[i]();
      pillCleanups.length = 0;
    }

    function collect() {
      clearPillCleanups();
      refreshInkColor();

      introItems = safeQueryAll('.lp-intro', scope).map(function (sec) {
        var textEls = safeQueryAll('.lp-scrub-text', sec);
        var words = [];
        for (var i = 0; i < textEls.length; i++) {
          words = words.concat(splitScrubWords(textEls[i]));
        }
        return {
          section: sec,
          overlay: sec.querySelector('.lp-intro-overlay') || document.querySelector('.lp-intro-overlay'),
          words: words
        };
      });

      introClusterEl = safeGetEl('.lp-intro-cluster', scope);
      distractionEl = safeGetEl('.lp-distraction', scope);
      demoHeadEl = safeGetEl('.lp-demo-head', scope);
      roadmapEl = safeGetEl('.lp-roadmap', scope);
      roadmapTrackEl =
        (roadmapEl && (roadmapEl.closest('.lp-roadmap-track') || roadmapEl.querySelector('.lp-roadmap-track'))) ||
        safeGetEl('.lp-roadmap-track', scope) ||
        roadmapEl;
      roadmapWheelEl = roadmapEl ? roadmapEl.querySelector('.lp-roadmap-wheel') : null;
      roadmapCards = roadmapEl ? safeQueryAll('.lp-roadmap-card', roadmapEl) : [];
      roadmapOdoEl = roadmapEl
        ? roadmapEl.querySelector('.lp-roadmap-odometer, .lp-odometer')
        : null;
      roadmapPills = roadmapEl
        ? safeQueryAll('.lp-roadmap-pill, .lp-step-pill, [data-roadmap-step]', roadmapEl)
        : [];

      // Wire clickable step pills 01-04 to smoothly jump directly to each card.
      if (roadmapPills.length && roadmapTrackEl) {
        var cardTotal = Math.max(1, roadmapCards.length || 4);
        roadmapPills.forEach(function (pill, domIdx) {
          var onClick = function (ev) {
            ev.preventDefault();
            var rmAttr = pill.getAttribute('data-rm');
            var stepAttr = pill.getAttribute('data-roadmap-step') || pill.getAttribute('data-step');
            var targetIdx;
            if (rmAttr != null && rmAttr !== '' && Number.isFinite(parseInt(rmAttr, 10))) {
              targetIdx = clamp(parseInt(rmAttr, 10), 0, cardTotal - 1);
            } else if (stepAttr != null && stepAttr !== '' && Number.isFinite(parseInt(stepAttr, 10))) {
              var parsed = parseInt(stepAttr, 10);
              targetIdx = clamp(parsed >= 1 ? parsed - 1 : parsed, 0, cardTotal - 1);
            } else {
              targetIdx = clamp(domIdx, 0, cardTotal - 1);
            }
            var tr = roadmapTrackEl.getBoundingClientRect();
            var vh = window.innerHeight || 800;
            var scrollRange = Math.max(0, tr.height - vh);
            var targetY = (window.scrollY || window.pageYOffset || 0) + tr.top +
              (targetIdx / Math.max(1, cardTotal - 1)) * scrollRange;
            window.scrollTo({
              top: Math.max(0, targetY),
              behavior: isReducedMotion() ? 'auto' : 'smooth'
            });
          };
          pill.addEventListener('click', onClick);
          pillCleanups.push(function () {
            pill.removeEventListener('click', onClick);
          });
        });
      }

      outroEl = safeGetEl('.lp-outro', scope);
      outroWords = outroEl ? safeQueryAll('.lp-outro-word', outroEl) : [];
    }

    function update() {
      if (destroyed) return;
      rafId = null;
      var vh = window.innerHeight || 800;
      var vw = window.innerWidth || 1280;
      var reduced = isReducedMotion();

      // 1. .lp-intro word-by-word scroll-scrub
      for (var s = 0; s < introItems.length; s++) {
        var item = introItems[s];
        if (!item.section || isHiddenInDOM(item.section)) continue;
        var pIntro = reduced
          ? 1
          : computeSectionProgress(item.section.getBoundingClientRect(), vh, 0.84, 0.42);
        if (item.overlay) {
          item.overlay.style.setProperty('--scrub', pIntro.toFixed(4));
        }
        item.section.style.setProperty('--scrub', pIntro.toFixed(4));
        var nWords = item.words.length;
        for (var w = 0; w < nWords; w++) {
          var wordEl = item.words[w];
          if (reduced) {
            wordEl.style.opacity = '1';
            wordEl.style.color = 'var(--lp-ink)';
            continue;
          }
          var st = computeIntroWordState(pIntro, w, nWords);
          wordEl.style.opacity = st.opacity.toFixed(3);
          if (st.t >= 0.99) {
            wordEl.style.color = 'var(--lp-ink)';
          } else if (st.t <= 0.01) {
            wordEl.style.color = '#8a8a85';
          } else {
            wordEl.style.color = lerpRGB(mutedRGB, inkRGB, st.t);
          }
        }
      }

      // 1b. .lp-intro-cluster rising blurred pastel cluster into .lp-distraction
      if (introClusterEl && !isHiddenInDOM(introClusterEl)) {
        if (reduced) {
          introClusterEl.style.setProperty('--intro-cluster-y', '0px');
          introClusterEl.style.setProperty('--intro-cluster-blur', '0px');
        } else {
          var pCluster;
          if (introItems.length && introItems[0].section && distractionEl && !isHiddenInDOM(distractionEl)) {
            var ir = introItems[0].section.getBoundingClientRect();
            var dtr = distractionEl.getBoundingClientRect();
            var startTop = ir.top - vh * 0.78;
            var endTop = dtr.top - vh * 0.14;
            pCluster = clamp(-startTop / Math.max(1, endTop - startTop), 0, 1);
          } else {
            pCluster = computeSectionProgress(introClusterEl.getBoundingClientRect(), vh, 0.96, 0.08);
          }
          var cm = computeIntroClusterMetrics(pCluster);
          introClusterEl.style.setProperty('--intro-cluster-y', cm.y.toFixed(2) + 'px');
          introClusterEl.style.setProperty('--intro-cluster-blur', cm.blur.toFixed(2) + 'px');
        }
      }

      // 2. .lp-distraction enter/hold/exit scale + radius
      if (distractionEl && !isHiddenInDOM(distractionEl)) {
        var pDist = computeSectionProgress(distractionEl.getBoundingClientRect(), vh, 0.96, 0.04);
        var dm = reduced
          ? { progress: 1, scale: 1, radius: 0 }
          : computeDistractionMetrics(pDist);
        distractionEl.style.setProperty('--dist-scale', dm.scale.toFixed(4));
        distractionEl.style.setProperty('--dist-radius', dm.radius.toFixed(2) + 'px');
        distractionEl.style.setProperty('--dist-p', dm.progress.toFixed(4));
      }

      // 3. .lp-demo-head sticky display heading shrink
      if (demoHeadEl && !isHiddenInDOM(demoHeadEl)) {
        var dr = demoHeadEl.getBoundingClientRect();
        var endEdge = vh * 0.12;
        try {
          var ds = window.getComputedStyle(demoHeadEl);
          if (ds.position === 'sticky') {
            var stTop = parseFloat(ds.top);
            if (Number.isFinite(stTop)) endEdge = Math.max(endEdge, stTop + 12);
          }
        } catch (_) {
          // Keep default edge
        }
        var headP = reduced ? 1 : smoothstep(vh * 0.72, endEdge, dr.top);
        demoHeadEl.style.setProperty('--head-progress', headP.toFixed(4));
      }

      // 4. .lp-roadmap pinned 4-card rotating wheel + dynamic active stacking
      if (roadmapEl && roadmapTrackEl && !isHiddenInDOM(roadmapTrackEl)) {
        var tr = roadmapTrackEl.getBoundingClientRect();
        var range = tr.height - vh;
        var pRoad;
        if (range > 8) {
          pRoad = clamp(-tr.top / range, 0, 1);
        } else {
          pRoad = computeSectionProgress(tr, vh, 0.85, 0.15);
        }
        var cardCount = Math.max(1, roadmapCards.length || 4);
        var isMob = vw <= 640;
        var stepDeg = parseFloat(roadmapEl.getAttribute('data-step-deg') || '') || (isMob ? 32 : 24);
        var ws = computeWheelState(pRoad, cardCount, stepDeg);
        var activeFloat = ws.progress * Math.max(0, cardCount - 1);
        var rotStr = ws.rotationDeg.toFixed(3) + 'deg';

        // Keep wheel wrapper locked at 0deg to avoid double-rotating against per-card --rm-ang.
        roadmapEl.style.setProperty('--wheel-rot', rotStr);
        roadmapEl.style.setProperty('--wheel-p', ws.progress.toFixed(4));
        roadmapEl.style.setProperty('--wheel-index', activeFloat.toFixed(4));
        roadmapEl.setAttribute('data-step', String(ws.step));

        if (roadmapWheelEl) {
          roadmapWheelEl.style.setProperty('--wheel-rot', '0deg');
          roadmapWheelEl.style.transition = 'none';
          roadmapWheelEl.style.transform = 'rotate(0deg)';
        }
        if (roadmapOdoEl) {
          roadmapOdoEl.setAttribute('data-step', String(ws.step));
          roadmapOdoEl.style.setProperty('--step-offset', ws.odometerOffset.toFixed(4));
        }

        for (var c = 0; c < roadmapCards.length; c++) {
          var card = roadmapCards[c];
          var isAct = c === ws.activeIndex;
          var layout = computeRoadmapCardLayout(c, activeFloat, stepDeg, isMob);
          var angStr = layout.angleDeg.toFixed(3) + 'deg';
          card.style.setProperty('--rm-ang', angStr);
          card.style.transform = 'rotate(' + angStr + ')';
          card.style.zIndex = String(layout.zIndex);
          card.style.opacity = layout.opacity.toFixed(3);
          card.classList.toggle('is-active', isAct);
          card.setAttribute('data-active', isAct ? '1' : '0');
        }
        for (var p = 0; p < roadmapPills.length; p++) {
          var pill = roadmapPills[p];
          var pRm = pill.getAttribute('data-rm');
          var pRaw = pill.getAttribute('data-roadmap-step') || pill.getAttribute('data-step');
          var pIdx;
          if (pRm != null && pRm !== '' && Number.isFinite(parseInt(pRm, 10))) {
            pIdx = parseInt(pRm, 10);
          } else if (pRaw != null && pRaw !== '' && Number.isFinite(parseInt(pRaw, 10))) {
            var pNum = parseInt(pRaw, 10);
            pIdx = pNum >= 1 ? pNum - 1 : pNum;
          } else {
            pIdx = p;
          }
          var pillActive = pIdx === ws.activeIndex;
          pill.classList.toggle('is-active', pillActive);
          if (pillActive) pill.setAttribute('aria-current', 'step');
          else pill.removeAttribute('aria-current');
        }
      }

      // 5. .lp-outro kinetic staggered diagonal word wave
      if (outroEl && !isHiddenInDOM(outroEl)) {
        var isOutroMob = vw <= 640;
        var pOutro = reduced
          ? 1
          : computeSectionProgress(outroEl.getBoundingClientRect(), vh, 0.92, 0.25);
        outroEl.style.setProperty('--outro-p', pOutro.toFixed(4));
        for (var j = 0; j < outroWords.length; j++) {
          var ow = outroWords[j];
          var owState = reduced
            ? { p: 1, dir: j % 2 === 0 ? -1 : 1, baseY: 0, offsetY: 0, offsetX: 0 }
            : computeOutroWordState(pOutro, j, isOutroMob);
          ow.style.setProperty('--outro-p', owState.p.toFixed(4));
          ow.style.setProperty('--outro-dir', String(owState.dir));
          ow.style.setProperty('--word-i', String(j));
          ow.style.setProperty('--outro-y', owState.offsetY.toFixed(2) + 'px');
          ow.style.setProperty('--outro-x', owState.offsetX.toFixed(2) + 'px');
          ow.style.transform =
            'translate3d(' + owState.offsetX.toFixed(2) + 'px,' + owState.offsetY.toFixed(2) + 'px,0)';
        }
      }
    }

    function schedule() {
      if (destroyed || rafId != null) return;
      rafId = safeRAF(update);
    }

    function refresh() {
      if (destroyed) return;
      collect();
      update();
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    if (typeof MutationObserver === 'function') {
      try {
        themeObs = new MutationObserver(function () {
          refreshInkColor();
          schedule();
        });
        if (document.documentElement) {
          themeObs.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme', 'class']
          });
        }
      } catch (_) {
        themeObs = null;
      }
    }

    refresh();

    return {
      refresh: refresh,
      destroy: function () {
        destroyed = true;
        if (rafId != null) safeCancelRAF(rafId);
        rafId = null;
        clearPillCleanups();
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
        if (themeObs) {
          themeObs.disconnect();
          themeObs = null;
        }
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 7. initFoldersHover(container)
   * ---------------------------------------------------------------------- */
  function initFoldersHover(container) {
    var noop = { refresh: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var host = safeGetEl(container) || safeGetEl('.lp-folders');
    if (!host) return noop;

    var items = [];
    var cleanups = [];

    function applyHover(hoveredIdx) {
      var reduced = isReducedMotion();
      for (var i = 0; i < items.length; i++) {
        var el = items[i];
        var off = reduced ? 0 : getFolderOffset(i, hoveredIdx);
        el.style.setProperty('--hover', off + 'px');
        el.classList.toggle('is-hovered', hoveredIdx === i);
        el.setAttribute(
          'data-folder-state',
          hoveredIdx < 0
            ? 'idle'
            : i === hoveredIdx
            ? 'active'
            : i === hoveredIdx - 1
            ? 'prev'
            : i > hoveredIdx
            ? 'below'
            : 'idle'
        );
      }
    }

    function clearListeners() {
      for (var i = 0; i < cleanups.length; i++) cleanups[i]();
      cleanups.length = 0;
    }

    function refresh() {
      clearListeners();
      items = safeQueryAll('.lp-folder-item', host);
      for (var i = 0; i < items.length; i++) {
        (function (idx, el) {
          var onEnter = function () {
            applyHover(idx);
          };
          el.style.setProperty('--hover', '0px');
          el.addEventListener('pointerenter', onEnter);
          el.addEventListener('focusin', onEnter);
          cleanups.push(function () {
            el.removeEventListener('pointerenter', onEnter);
            el.removeEventListener('focusin', onEnter);
          });
        })(i, items[i]);
      }

      var onLeave = function () {
        applyHover(-1);
      };
      var onFocusOut = function (ev) {
        if (!host.contains(ev.relatedTarget)) applyHover(-1);
      };
      host.addEventListener('pointerleave', onLeave);
      host.addEventListener('focusout', onFocusOut);
      cleanups.push(function () {
        host.removeEventListener('pointerleave', onLeave);
        host.removeEventListener('focusout', onFocusOut);
      });
    }

    refresh();

    return {
      refresh: refresh,
      destroy: function () {
        applyHover(-1);
        clearListeners();
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 8. initFeatureTilt(root?)
   * ---------------------------------------------------------------------- */
  var _tiltCleanups = new WeakMap();

  function initFeatureTilt(root) {
    var noop = { refresh: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var scope = safeGetEl(root) || document;
    var cleanups = [];

    function bindCard(card) {
      if (_tiltCleanups.has(card)) return;
      var rafId = null;
      var pending = null;

      function apply() {
        rafId = null;
        if (!pending) return;
        var rx = pending.rx;
        var ry = pending.ry;
        card.style.setProperty('--tilt-x', rx.toFixed(2) + 'deg');
        card.style.setProperty('--tilt-y', ry.toFixed(2) + 'deg');
        card.style.setProperty('--mx', pending.mx.toFixed(1) + '%');
        card.style.setProperty('--my', pending.my.toFixed(1) + '%');
        card.style.transform =
          'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      }

      function onEnter() {
        if (isReducedMotion()) return;
        card.style.transition = 'transform 110ms linear';
      }

      function onMove(ev) {
        if (isReducedMotion() || ev.pointerType === 'touch') return;
        var rect = card.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        var nx = clamp(((ev.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        var ny = clamp(((ev.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
        pending = {
          rx: -ny * 5,
          ry: nx * 5,
          mx: (nx + 1) * 50,
          my: (ny + 1) * 50
        };
        if (rafId == null) rafId = safeRAF(apply);
      }

      function onLeave() {
        pending = null;
        if (rafId != null) {
          safeCancelRAF(rafId);
          rafId = null;
        }
        card.style.transition = 'transform 520ms ' + EASING.spring;
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
        card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      }

      card.addEventListener('pointerenter', onEnter);
      card.addEventListener('pointermove', onMove);
      card.addEventListener('pointerleave', onLeave);
      card.addEventListener('pointercancel', onLeave);

      var cleanup = function () {
        if (rafId != null) safeCancelRAF(rafId);
        card.removeEventListener('pointerenter', onEnter);
        card.removeEventListener('pointermove', onMove);
        card.removeEventListener('pointerleave', onLeave);
        card.removeEventListener('pointercancel', onLeave);
        card.style.transform = '';
        _tiltCleanups.delete(card);
      };
      _tiltCleanups.set(card, cleanup);
      cleanups.push(cleanup);
    }

    function refresh() {
      var cards = safeQueryAll('.lp-feature-card', scope);
      for (var i = 0; i < cards.length; i++) bindCard(cards[i]);
    }

    refresh();

    return {
      refresh: refresh,
      destroy: function () {
        for (var i = 0; i < cleanups.length; i++) cleanups[i]();
        cleanups.length = 0;
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 9. initConfettiClock(canvas)
   * ---------------------------------------------------------------------- */
  function initConfettiClock(canvasInput) {
    var noop = { pause: function () {}, resume: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var canvas = safeGetEl(canvasInput) || safeGetEl('canvas.lp-confetti-clock');
    if (!canvas || typeof canvas.getContext !== 'function') return noop;
    var ctx = canvas.getContext('2d');
    if (!ctx) return noop;

    var rng = createRng(99173);
    var width = 320;
    var height = 320;
    var dpr = 1;
    var cx = 160;
    var cy = 160;
    var radius = 140;
    var particles = [];
    var pointer = { active: false, x: 0, y: 0, vx: 0, vy: 0, lastX: 0, lastY: 0 };
    var rafId = null;
    var reducedTimerId = null;
    var paused = false;
    var visible = true;
    var destroyed = false;
    var lastTime = 0;
    var ro = null;
    var io = null;

    var CONFETTI_SHAPES = ['circle', 'square', 'half-arc', 'quarter', 'triangle', 'leaf'];

    function initParticles() {
      particles = [];
      var count = 56;
      var baseSize = clamp(radius * 0.14, 10, 22);
      for (var i = 0; i < count; i++) {
        // Fill bottom 58% of circular clock face (y >= cy - 0.16 * radius).
        var size = baseSize * lerp(0.72, 1.24, rng());
        var rowFrac = Math.pow(rng(), 0.72); // denser toward bottom
        var py = cy + lerp(-radius * 0.16, radius - size * 0.9, rowFrac);
        var dy = py - cy;
        var maxChord = Math.sqrt(Math.max(0, (radius - size * 0.9) * (radius - size * 0.9) - dy * dy));
        var px = cx + (rng() * 2 - 1) * maxChord;
        particles.push({
          x: px,
          y: py,
          homeX: px,
          homeY: py,
          vx: (rng() - 0.5) * 8,
          vy: (rng() - 0.5) * 6,
          size: size,
          angle: rng() * Math.PI * 2,
          vAngle: (rng() - 0.5) * 0.6,
          shape: CONFETTI_SHAPES[i % CONFETTI_SHAPES.length],
          color: CLOCK_CONFETTI_COLORS[Math.floor(rng() * CLOCK_CONFETTI_COLORS.length)],
          phase: rng() * Math.PI * 2
        });
      }
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var w = rect.width > 8 ? rect.width : canvas.width || 320;
      var h = rect.height > 8 ? rect.height : canvas.height || 320;
      var nextDpr = Math.min(2.5, window.devicePixelRatio || 1);
      if (Math.abs(w - width) < 0.5 && Math.abs(h - height) < 0.5 && nextDpr === dpr && particles.length) {
        return;
      }
      var prevR = radius || 140;
      var prevCx = cx;
      var prevCy = cy;

      width = w;
      height = h;
      dpr = nextDpr;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cx = width * 0.5;
      cy = height * 0.5;
      radius = Math.min(width, height) * 0.44;

      if (!particles.length) {
        initParticles();
      } else {
        var scale = radius / prevR;
        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          p.x = cx + (p.x - prevCx) * scale;
          p.y = cy + (p.y - prevCy) * scale;
          p.homeX = cx + (p.homeX - prevCx) * scale;
          p.homeY = cy + (p.homeY - prevCy) * scale;
          p.size *= scale;
        }
      }
    }

    function drawRoundedRectPath(x, y, w, h, r) {
      var rad = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }

    function drawParticle(p) {
      var s = p.size;
      var h = s * 0.5;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;

      switch (p.shape) {
        case 'circle':
          ctx.beginPath();
          ctx.arc(0, 0, h * 0.92, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'square':
          drawRoundedRectPath(-h * 0.85, -h * 0.85, s * 0.85, s * 0.85, s * 0.24);
          ctx.fill();
          break;
        case 'half-arc':
          ctx.beginPath();
          ctx.arc(0, h * 0.2, h * 0.95, Math.PI, 0, false);
          ctx.closePath();
          ctx.fill();
          break;
        case 'quarter':
          ctx.beginPath();
          ctx.moveTo(-h * 0.7, h * 0.7);
          ctx.arc(-h * 0.7, h * 0.7, s * 0.88, -Math.PI * 0.5, 0, false);
          ctx.closePath();
          ctx.fill();
          break;
        case 'triangle':
          ctx.beginPath();
          ctx.moveTo(0, -h * 0.95);
          ctx.lineTo(h * 0.92, h * 0.78);
          ctx.lineTo(-h * 0.92, h * 0.78);
          ctx.closePath();
          ctx.fill();
          break;
        case 'leaf':
        default:
          ctx.beginPath();
          ctx.moveTo(-h, h);
          ctx.quadraticCurveTo(-h, -h, h, -h);
          ctx.quadraticCurveTo(h, h, -h, h);
          ctx.closePath();
          ctx.fill();
          break;
      }
      ctx.restore();
    }

    function stepPhysics(dt, timeSec) {
      var n = particles.length;
      var gravityBiasX = pointer.active ? clamp((pointer.x - cx) / radius, -1, 1) * 58 : 0;
      var gravityBiasY = pointer.active ? clamp((pointer.y - cy) / radius, -1, 1) * 32 : 0;
      var maxDistBase = radius - 3;

      for (var i = 0; i < n; i++) {
        var p = particles[i];
        var bobX = Math.sin(timeSec * 0.9 + p.phase) * 4.5;
        var bobY = Math.cos(timeSec * 1.15 + p.phase * 1.3) * 5.2;

        // Gentle spring back toward home bed + subtle gravity swirl from pointer
        var ax = (p.homeX + bobX - p.x) * 2.1 + gravityBiasX * 0.35;
        var ay = (p.homeY + bobY - p.y) * 2.4 + gravityBiasY * 0.25 + 14;

        if (pointer.active) {
          var pdx = p.x - pointer.x;
          var pdy = p.y - pointer.y;
          var pdist = Math.hypot(pdx, pdy);
          var influence = radius * 0.42;
          if (pdist > 0.1 && pdist < influence) {
            var push = (1 - pdist / influence) * 280;
            ax += (pdx / pdist) * push + pointer.vx * 0.85;
            ay += (pdy / pdist) * push + pointer.vy * 0.85;
            p.vAngle += (pointer.vx * 0.015 - pointer.vy * 0.008) * (1 - pdist / influence);
          }
        }

        p.vx = (p.vx + ax * dt) * Math.pow(0.22, dt);
        p.vy = (p.vy + ay * dt) * Math.pow(0.22, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vAngle = clamp(p.vAngle * Math.pow(0.45, dt) + Math.sin(timeSec + p.phase) * 0.04 * dt, -2.5, 2.5);
        p.angle += p.vAngle * dt;
      }

      // Soft pairwise collision pass so shapes jostle physically without collapsing
      for (var a = 0; a < n; a++) {
        var pa = particles[a];
        for (var b = a + 1; b < n; b++) {
          var pb = particles[b];
          var dx = pb.x - pa.x;
          var dy = pb.y - pa.y;
          var minDist = (pa.size + pb.size) * 0.43;
          var dSq = dx * dx + dy * dy;
          if (dSq > 0.01 && dSq < minDist * minDist) {
            var d = Math.sqrt(dSq);
            var nx = dx / d;
            var ny = dy / d;
            var overlap = (minDist - d) * 0.34;
            pa.x -= nx * overlap;
            pa.y -= ny * overlap;
            pb.x += nx * overlap;
            pb.y += ny * overlap;
          }
        }
      }

      // Circular bezel containment & soft floor clamp
      for (var k = 0; k < n; k++) {
        var pk = particles[k];
        var rx = pk.x - cx;
        var ry = pk.y - cy;
        var rDist = Math.hypot(rx, ry);
        var limit = Math.max(4, maxDistBase - pk.size * 0.46);
        if (rDist > limit) {
          var unx = rx / rDist;
          var uny = ry / rDist;
          pk.x = cx + unx * limit;
          pk.y = cy + uny * limit;
          var dot = pk.vx * unx + pk.vy * uny;
          if (dot > 0) {
            pk.vx -= 1.42 * dot * unx;
            pk.vy -= 1.42 * dot * uny;
          }
        }
      }

      pointer.vx *= 0.8;
      pointer.vy *= 0.8;
    }

    function drawFrame(nowMs, animatePhysics) {
      var dt = lastTime ? clamp((nowMs - lastTime) / 1000, 0.004, 0.04) : 0.016;
      lastTime = nowMs;
      if (animatePhysics) stepPhysics(dt, nowMs / 1000);

      ctx.clearRect(0, 0, width, height);

      // Subtle translucent face tint + clipped confetti shapes inside bezel
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();
      ctx.clip();

      for (var i = 0; i < particles.length; i++) {
        drawParticle(particles[i]);
      }
      ctx.restore();

      // 60 radial minute/hour ticks
      for (var t = 0; t < 60; t++) {
        var ang = (t / 60) * Math.PI * 2 - Math.PI * 0.5;
        var isHour = t % 5 === 0;
        var inner = radius * (isHour ? 0.86 : 0.925);
        var outer = radius * 0.985;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
        ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
        ctx.strokeStyle = isHour ? '#141414' : 'rgba(20,20,20,0.58)';
        ctx.lineWidth = isHour ? 1.5 : 0.85;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Crisp 1px black clock bezel
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Live real-time hands
      var now = new Date();
      var sec = now.getSeconds() + now.getMilliseconds() / 1000;
      var min = now.getMinutes() + sec / 60;
      var hr = (now.getHours() % 12) + min / 60;

      var hrAng = (hr / 12) * Math.PI * 2 - Math.PI * 0.5;
      var minAng = (min / 60) * Math.PI * 2 - Math.PI * 0.5;
      var secAng = (sec / 60) * Math.PI * 2 - Math.PI * 0.5;

      // Hour hand
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(hrAng) * radius * 0.48, cy + Math.sin(hrAng) * radius * 0.48);
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = Math.max(3, radius * 0.036);
      ctx.lineCap = 'round';
      ctx.stroke();

      // Minute hand
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(minAng) * radius * 0.72, cy + Math.sin(minAng) * radius * 0.72);
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = Math.max(2.1, radius * 0.024);
      ctx.lineCap = 'round';
      ctx.stroke();

      // Coral-orange (#fa8e66) second hand + rounded dot tip
      var tipX = cx + Math.cos(secAng) * radius * 0.78;
      var tipY = cy + Math.sin(secAng) * radius * 0.78;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(secAng) * radius * 0.16, cy - Math.sin(secAng) * radius * 0.16);
      ctx.lineTo(tipX, tipY);
      ctx.strokeStyle = '#fa8e66';
      ctx.lineWidth = Math.max(1.5, radius * 0.014);
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(tipX, tipY, Math.max(3.2, radius * 0.034), 0, Math.PI * 2);
      ctx.fillStyle = '#fa8e66';
      ctx.fill();

      // Center cap
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(4, radius * 0.042), 0, Math.PI * 2);
      ctx.fillStyle = '#141414';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2, radius * 0.02), 0, Math.PI * 2);
      ctx.fillStyle = '#fa8e66';
      ctx.fill();
    }

    function stopLoop() {
      if (rafId != null) {
        safeCancelRAF(rafId);
        rafId = null;
      }
      if (reducedTimerId != null) {
        clearInterval(reducedTimerId);
        reducedTimerId = null;
      }
    }

    function tick(nowMs) {
      if (destroyed || paused || !visible) {
        rafId = null;
        return;
      }
      drawFrame(nowMs, true);
      rafId = safeRAF(tick);
    }

    function startLoop() {
      stopLoop();
      if (destroyed || paused || !visible) return;
      if (isReducedMotion()) {
        drawFrame(Date.now(), false);
        reducedTimerId = setInterval(function () {
          if (!destroyed && !paused && visible) drawFrame(Date.now(), false);
        }, 1000);
        return;
      }
      lastTime = 0;
      rafId = safeRAF(tick);
    }

    var trackEl = canvas.parentElement || canvas;
    function onPointerMove(ev) {
      var rect = canvas.getBoundingClientRect();
      var nx = ev.clientX - rect.left;
      var ny = ev.clientY - rect.top;
      if (pointer.active) {
        pointer.vx = clamp((nx - pointer.lastX) * 14, -260, 260);
        pointer.vy = clamp((ny - pointer.lastY) * 14, -260, 260);
      }
      pointer.active = true;
      pointer.x = nx;
      pointer.y = ny;
      pointer.lastX = nx;
      pointer.lastY = ny;
    }

    function onPointerLeave() {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    }

    function onVisibility() {
      visible = document.visibilityState !== 'hidden';
      if (visible) startLoop();
      else stopLoop();
    }

    function onResize() {
      resize();
      if (isReducedMotion()) drawFrame(Date.now(), false);
    }

    trackEl.addEventListener('pointermove', onPointerMove);
    trackEl.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize, { passive: true });

    if (typeof ResizeObserver === 'function') {
      try {
        ro = new ResizeObserver(onResize);
        ro.observe(canvas);
      } catch (_) {
        ro = null;
      }
    }

    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        function (entries) {
          var isVis = entries.some(function (en) {
            return en.isIntersecting;
          });
          visible = isVis && document.visibilityState !== 'hidden';
          if (visible) startLoop();
          else stopLoop();
        },
        { threshold: 0.02 }
      );
      io.observe(canvas);
    }

    resize();
    drawFrame(Date.now(), false);
    startLoop();

    return {
      pause: function () {
        paused = true;
        stopLoop();
      },
      resume: function () {
        paused = false;
        startLoop();
      },
      destroy: function () {
        destroyed = true;
        stopLoop();
        trackEl.removeEventListener('pointermove', onPointerMove);
        trackEl.removeEventListener('pointerleave', onPointerLeave);
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('resize', onResize);
        if (ro) {
          ro.disconnect();
          ro = null;
        }
        if (io) {
          io.disconnect();
          io = null;
        }
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 10. initPixelDissolve(canvas)
   * ---------------------------------------------------------------------- */
  // Crisp minimalist seated/standing cross-stitch pixel silhouettes (10 x 14)
  // 0 = empty, 1 = sage stitch (+), 2 = coral accent stitch (+)
  var FIGURE_LEFT = [
    '0000110000',
    '0001111000',
    '0001111000',
    '0000110000',
    '0011221100',
    '0111111100',
    '0111111110',
    '0011111000',
    '0011111000',
    '0011111100',
    '0011111110',
    '0011000110',
    '0011000110',
    '0111000111'
  ];

  var FIGURE_RIGHT = [
    '0000110000',
    '0001111000',
    '0001111000',
    '0000110000',
    '0011111100',
    '0111221110',
    '0111111110',
    '0011111100',
    '0011111000',
    '0011111000',
    '0111111000',
    '0110001100',
    '0110001100',
    '1110001110'
  ];

  function initPixelDissolve(canvasInput) {
    var noop = { pause: function () {}, resume: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var canvas = safeGetEl(canvasInput) || safeGetEl('canvas.lp-pixel-dissolve');
    if (!canvas || typeof canvas.getContext !== 'function') return noop;
    var ctx = canvas.getContext('2d');
    if (!ctx) return noop;

    var width = 1200;
    var height = 420;
    var dpr = 1;
    var rafId = null;
    var paused = false;
    var visible = true;
    var destroyed = false;
    var lastDraw = 0;
    var ro = null;
    var io = null;
    var FRAME_MS = 1000 / 12; // gentle ~12fps twinkle

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var w = rect.width > 8 ? rect.width : canvas.width || 1200;
      var h = rect.height > 8 ? rect.height : canvas.height || 420;
      var nextDpr = Math.min(2.5, window.devicePixelRatio || 1);
      width = w;
      height = h;
      dpr = nextDpr;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawCrossStitch(x, y, size, color) {
      var arm = Math.max(2, Math.round(size * 0.34));
      var pad = Math.floor((size - arm) * 0.5);
      ctx.fillStyle = color;
      // Vertical + horizontal stroke forming a crisp '+' cross-stitch pixel
      ctx.fillRect(x + pad, y, arm, size);
      ctx.fillRect(x, y + pad, size, arm);
    }

    function drawFigure(matrix, startCol, startRow, cell, tick) {
      for (var r = 0; r < matrix.length; r++) {
        var row = matrix[r];
        for (var c = 0; c < row.length; c++) {
          var ch = row[c];
          if (ch === '0') continue;
          var x = (startCol + c) * cell;
          var y = (startRow + r) * cell;
          var subtle = hash2D(startCol + c, startRow + r);
          if (ch === '2') {
            var pulse = ((tick + Math.floor(subtle * 10)) % 14) === 0;
            drawCrossStitch(x, y, Math.max(3, cell - 1), pulse ? '#ffb08e' : '#fa8e66');
          } else {
            drawCrossStitch(x, y, Math.max(3, cell - 1), subtle > 0.55 ? '#6d8f6d' : '#7e9e7e');
          }
        }
      }
    }

    function drawFrame(nowMs) {
      ctx.clearRect(0, 0, width, height);

      var cell = clamp(Math.round(width / 108), 7, 13);
      var cols = Math.ceil(width / cell);
      var rows = Math.ceil(height / cell);
      var tick = Math.floor(nowMs / 420);

      for (var r = 0; r < rows; r++) {
        var yNorm = rows > 1 ? r / (rows - 1) : 1;
        // Solid sky-blue floor across the bottom ~22%
        if (yNorm >= 0.78) {
          ctx.fillStyle = '#bce6fa';
          ctx.fillRect(0, r * cell, width, cell + 0.5);
          // Subtle texture pixel flecks inside solid band
          for (var sc = 0; sc < cols; sc++) {
            var sh = hash2D(sc + 3, r + 11);
            if (sh > 0.96) {
              ctx.fillStyle = '#a8dbf5';
              ctx.fillRect(sc * cell, r * cell, cell, cell);
            }
          }
          continue;
        }

        // Smooth probability curve rising from sparse top to dense lower band
        var density = Math.pow(smoothstep(0.02, 0.78, yNorm), 1.32);

        for (var c = 0; c < cols; c++) {
          var threshold = bayer4x4(c, r) * 0.62 + hash2D(c, r) * 0.38;
          // Gentle ~12% twinkle strictly in transition band
          var twNoise = hash2D(c * 2 + 17, r * 3 + 5);
          var twinkleBias = 0;
          if (yNorm > 0.08 && yNorm < 0.72 && twNoise > 0.88) {
            twinkleBias = Math.sin(tick * 0.9 + twNoise * 40) * 0.14;
          }
          if (density + twinkleBias > threshold) {
            ctx.fillStyle = hash2D(c + 41, r + 19) > 0.82 ? '#9ec3d5' : '#bce6fa';
            ctx.fillRect(c * cell, r * cell, cell, cell);
          }
        }
      }

      // Flanking left & right cross-stitch pixel-art silhouettes framing centered white card
      var figW = FIGURE_LEFT[0].length;
      var figH = FIGURE_LEFT.length;
      var baseRow = Math.max(1, Math.floor(rows * 0.76) - figH);
      if (cols >= 32) {
        var leftCol = clamp(Math.floor(cols * 0.13) - Math.floor(figW / 2), 1, Math.floor(cols * 0.28));
        var rightCol = clamp(Math.floor(cols * 0.87) - Math.floor(figW / 2), Math.floor(cols * 0.72), cols - figW - 1);
        drawFigure(FIGURE_LEFT, leftCol, baseRow, cell, tick);
        drawFigure(FIGURE_RIGHT, rightCol, baseRow, cell, tick + 5);
      } else if (cols >= 22) {
        drawFigure(FIGURE_LEFT, 1, baseRow, cell, tick);
        drawFigure(FIGURE_RIGHT, cols - figW - 1, baseRow, cell, tick + 5);
      }
    }

    function stopLoop() {
      if (rafId != null) {
        safeCancelRAF(rafId);
        rafId = null;
      }
    }

    function tickLoop(nowMs) {
      if (destroyed || paused || !visible) {
        rafId = null;
        return;
      }
      if (nowMs - lastDraw >= FRAME_MS) {
        lastDraw = nowMs;
        drawFrame(nowMs);
      }
      rafId = safeRAF(tickLoop);
    }

    function startLoop() {
      stopLoop();
      if (destroyed || paused || !visible) return;
      drawFrame(Date.now());
      if (isReducedMotion()) return;
      lastDraw = 0;
      rafId = safeRAF(tickLoop);
    }

    function onVisibility() {
      visible = document.visibilityState !== 'hidden';
      if (visible) startLoop();
      else stopLoop();
    }

    function onResize() {
      resize();
      drawFrame(Date.now());
    }

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize, { passive: true });

    if (typeof ResizeObserver === 'function') {
      try {
        ro = new ResizeObserver(onResize);
        ro.observe(canvas);
      } catch (_) {
        ro = null;
      }
    }

    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        function (entries) {
          var isVis = entries.some(function (en) {
            return en.isIntersecting;
          });
          visible = isVis && document.visibilityState !== 'hidden';
          if (visible) startLoop();
          else stopLoop();
        },
        { threshold: 0.02 }
      );
      io.observe(canvas);
    }

    resize();
    startLoop();

    return {
      pause: function () {
        paused = true;
        stopLoop();
      },
      resume: function () {
        paused = false;
        startLoop();
      },
      destroy: function () {
        destroyed = true;
        stopLoop();
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('resize', onResize);
        if (ro) {
          ro.disconnect();
          ro = null;
        }
        if (io) {
          io.disconnect();
          io = null;
        }
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 11. initScrollReveal(root?)
   * ---------------------------------------------------------------------- */
  function initScrollReveal(root) {
    var noop = { refresh: function () {}, destroy: function () {} };
    if (!hasDOM()) return noop;

    var scope = safeGetEl(root) || document;
    var io = null;

    if (!isReducedMotion() && typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            var en = entries[i];
            if (en.isIntersecting) {
              en.target.classList.add('is-in');
              io.unobserve(en.target);
            }
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
      );
    }

    function refresh() {
      var els = safeQueryAll('.lp-rv', scope);
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        var delay = el.getAttribute('data-rv-delay');
        if (delay != null && delay !== '') {
          el.style.transitionDelay = /ms|s$/.test(delay) ? delay : delay + 'ms';
        }
        if (el.classList.contains('is-in')) continue;
        if (!io || isReducedMotion()) {
          el.classList.add('is-in');
        } else {
          io.observe(el);
        }
      }
    }

    refresh();

    return {
      refresh: refresh,
      destroy: function () {
        if (io) {
          io.disconnect();
          io = null;
        }
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 11b. initTaxSwap(rootOrOpts?)
   * ---------------------------------------------------------------------- */
  function initTaxSwap(rootOrOpts) {
    var noop = {
      swap: function () {},
      pause: function () {},
      resume: function () {},
      refresh: function () {},
      destroy: function () {}
    };
    if (!hasDOM()) return noop;

    var isOptsObj =
      rootOrOpts &&
      typeof rootOrOpts === 'object' &&
      rootOrOpts.nodeType !== 1 &&
      ('root' in rootOrOpts || 'intervalMs' in rootOrOpts);
    var scope = safeGetEl(isOptsObj ? rootOrOpts.root : rootOrOpts) || document;
    var defaultInterval = Math.max(
      1400,
      Number(isOptsObj && rootOrOpts.intervalMs) || 4200
    );

    var grids = [];
    if (scope && scope.classList && scope.classList.contains('lp-tax-swap-grid')) {
      grids = [scope];
    } else {
      grids = safeQueryAll('.lp-tax-swap-grid', scope);
    }
    if (!grids.length) return noop;

    var controllers = [];

    function findTitleEl(card) {
      return card.querySelector('[data-tax-title], .lp-tax-title, h3, h4, strong');
    }
    function findDescEl(card) {
      return card.querySelector('[data-tax-desc], .lp-tax-desc, p');
    }
    function findIconEl(card) {
      return card.querySelector('[data-tax-icon], .lp-tax-icon');
    }
    function readCardBg(card) {
      if (card.style && typeof card.style.getPropertyValue === 'function') {
        var inlineBg = card.style.getPropertyValue('--tc-bg');
        if (inlineBg) return inlineBg.trim();
      }
      if (typeof window.getComputedStyle === 'function') {
        try {
          var cs = window.getComputedStyle(card).getPropertyValue('--tc-bg');
          if (cs) return cs.trim();
        } catch (_) {
          // Ignore
        }
      }
      return '';
    }

    function captureOriginals(card) {
      var titleEl = findTitleEl(card);
      var descEl = findDescEl(card);
      var iconEl = findIconEl(card);
      if (titleEl && card.dataset.origTitle == null) {
        card.dataset.origTitle = titleEl.textContent || '';
      }
      if (descEl && card.dataset.origDesc == null) {
        card.dataset.origDesc = descEl.textContent || '';
      }
      if (iconEl && card.dataset.origIcon == null) {
        card.dataset.origIcon = iconEl.textContent || '';
      }
      if (card.dataset.origBg == null) {
        card.dataset.origBg = readCardBg(card);
      }
      if (!card.dataset.taxSet) {
        card.dataset.taxSet = 'orig';
      }
    }

    function applyCardSet(card, useAlt) {
      var titleEl = findTitleEl(card);
      var descEl = findDescEl(card);
      var iconEl = findIconEl(card);
      var altTitle = card.getAttribute('data-alt-title');
      var altDesc = card.getAttribute('data-alt-desc');
      var altIcon = card.getAttribute('data-alt-icon');
      var altBg = card.getAttribute('data-alt-bg') || card.getAttribute('data-alt-tc-bg');

      if (titleEl) {
        var nextTitle = useAlt && altTitle != null ? altTitle : card.dataset.origTitle;
        if (nextTitle != null) titleEl.textContent = nextTitle;
      }
      if (descEl) {
        var nextDesc = useAlt && altDesc != null ? altDesc : card.dataset.origDesc;
        if (nextDesc != null) descEl.textContent = nextDesc;
      }
      if (iconEl) {
        var nextIcon = useAlt && altIcon != null ? altIcon : card.dataset.origIcon;
        if (nextIcon != null) iconEl.textContent = nextIcon;
      }
      if (altBg != null || card.dataset.origBg != null) {
        var nextBg = useAlt && altBg != null ? altBg : card.dataset.origBg;
        if (nextBg) card.style.setProperty('--tc-bg', nextBg);
      }
      card.dataset.taxSet = useAlt ? 'alt' : 'orig';
      card.classList.toggle('is-swapped', Boolean(useAlt));
    }

    grids.forEach(function (grid) {
      var cards = safeQueryAll('.lp-tax-card', grid);
      var swappable = cards.filter(function (c) {
        return (
          c.getAttribute('data-alt-title') != null ||
          c.getAttribute('data-alt-desc') != null ||
          c.getAttribute('data-alt-icon') != null ||
          c.getAttribute('data-alt-bg') != null ||
          c.getAttribute('data-alt-tc-bg') != null
        );
      });
      if (!swappable.length) return;

      var intervalMs = Math.max(
        1400,
        Number(grid.getAttribute('data-swap-ms')) || defaultInterval
      );
      var useAlt = false;
      var timerId = null;
      var pendingTimers = [];
      var paused = false;
      var hovered = false;
      var visible = true;
      var destroyed = false;
      var io = null;

      swappable.forEach(captureOriginals);

      function clearPending() {
        for (var i = 0; i < pendingTimers.length; i++) {
          clearTimeout(pendingTimers[i]);
        }
        pendingTimers.length = 0;
      }

      function stopTimer() {
        if (timerId != null) {
          clearInterval(timerId);
          timerId = null;
        }
      }

      function doSwap() {
        if (destroyed) return;
        useAlt = !useAlt;
        clearPending();
        var reduced = isReducedMotion();
        for (var i = 0; i < swappable.length; i++) {
          (function (card, idx) {
            if (reduced) {
              applyCardSet(card, useAlt);
              return;
            }
            var delay = idx * 55;
            var outTimer = setTimeout(function () {
              if (destroyed) return;
              card.style.transition =
                'opacity 260ms ' + EASING.morph + ', transform 280ms ' + EASING.snap;
              card.style.opacity = '0';
              card.style.transform = 'translate3d(0,10px,0)';
              var inTimer = setTimeout(function () {
                if (destroyed) return;
                applyCardSet(card, useAlt);
                void card.offsetWidth;
                card.style.transition =
                  'opacity 340ms ' + EASING.morph + ', transform 420ms ' + EASING.spring;
                card.style.opacity = '1';
                card.style.transform = 'translate3d(0,0,0)';
              }, 260);
              pendingTimers.push(inTimer);
            }, delay);
            pendingTimers.push(outTimer);
          })(swappable[i], i);
        }
      }

      function startTimer() {
        stopTimer();
        if (destroyed || paused || hovered || !visible || isReducedMotion()) return;
        timerId = setInterval(doSwap, intervalMs);
      }

      function onEnter() {
        hovered = true;
        stopTimer();
      }
      function onLeave() {
        hovered = false;
        startTimer();
      }
      function onFocusOut(ev) {
        if (!grid.contains(ev.relatedTarget)) {
          hovered = false;
          startTimer();
        }
      }
      function onVisibility() {
        visible = document.visibilityState !== 'hidden';
        if (visible) startTimer();
        else stopTimer();
      }

      grid.addEventListener('pointerenter', onEnter);
      grid.addEventListener('pointerleave', onLeave);
      grid.addEventListener('focusin', onEnter);
      grid.addEventListener('focusout', onFocusOut);
      document.addEventListener('visibilitychange', onVisibility);

      if (typeof IntersectionObserver === 'function') {
        io = new IntersectionObserver(
          function (entries) {
            var isVis = entries.some(function (en) {
              return en.isIntersecting;
            });
            visible = isVis && document.visibilityState !== 'hidden';
            if (visible) startTimer();
            else stopTimer();
          },
          { threshold: 0.05 }
        );
        io.observe(grid);
      }

      startTimer();

      controllers.push({
        swap: doSwap,
        pause: function () {
          paused = true;
          stopTimer();
        },
        resume: function () {
          paused = false;
          startTimer();
        },
        refresh: function () {
          if (destroyed) return;
          swappable.forEach(function (card) {
            // Re-capture originals cleanly when language switcher updates Set A text.
            if (card.dataset.taxSet !== 'alt') {
              var titleEl = findTitleEl(card);
              var descEl = findDescEl(card);
              var iconEl = findIconEl(card);
              if (titleEl) card.dataset.origTitle = titleEl.textContent || '';
              if (descEl) card.dataset.origDesc = descEl.textContent || '';
              if (iconEl) card.dataset.origIcon = iconEl.textContent || '';
              var bg = readCardBg(card);
              if (bg) card.dataset.origBg = bg;
            }
          });
        },
        destroy: function () {
          destroyed = true;
          stopTimer();
          clearPending();
          grid.removeEventListener('pointerenter', onEnter);
          grid.removeEventListener('pointerleave', onLeave);
          grid.removeEventListener('focusin', onEnter);
          grid.removeEventListener('focusout', onFocusOut);
          document.removeEventListener('visibilitychange', onVisibility);
          if (io) {
            io.disconnect();
            io = null;
          }
          for (var i = 0; i < swappable.length; i++) {
            swappable[i].style.opacity = '';
            swappable[i].style.transform = '';
            swappable[i].style.transition = '';
          }
        }
      });
    });

    if (!controllers.length) return noop;

    return {
      swap: function () {
        for (var i = 0; i < controllers.length; i++) controllers[i].swap();
      },
      pause: function () {
        for (var i = 0; i < controllers.length; i++) controllers[i].pause();
      },
      resume: function () {
        for (var i = 0; i < controllers.length; i++) controllers[i].resume();
      },
      refresh: function () {
        for (var i = 0; i < controllers.length; i++) controllers[i].refresh();
      },
      destroy: function () {
        for (var i = 0; i < controllers.length; i++) controllers[i].destroy();
        controllers.length = 0;
      }
    };
  }

  /* -------------------------------------------------------------------------
   * 12. mountHome(opts?) / unmountHome() / reinitText(root?)
   * ---------------------------------------------------------------------- */
  var _homeState = null;

  function reinitText(root) {
    if (!hasDOM()) return;
    var scope = safeGetEl(root) || (_homeState && _homeState.homeEl) || document;
    if (_homeState) {
      if (_homeState.weightHover) _homeState.weightHover.refresh();
      if (_homeState.dualButtons) _homeState.dualButtons.refresh();
      if (_homeState.scrollScrub) _homeState.scrollScrub.refresh();
      if (_homeState.taxSwap) _homeState.taxSwap.refresh();
    } else {
      initWeightHover(scope);
      initDualButtons(scope);
    }
  }

  function unmountHome() {
    if (!_homeState) return;
    var st = _homeState;
    _homeState = null;
    var keys = [
      'preloader',
      'navMorph',
      'weightHover',
      'dualButtons',
      'heroMosaic',
      'scrollScrub',
      'taxSwap',
      'foldersHover',
      'featureTilt',
      'confettiClock',
      'pixelDissolve',
      'scrollReveal'
    ];
    for (var i = 0; i < keys.length; i++) {
      var handle = st[keys[i]];
      if (handle && typeof handle.destroy === 'function') {
        try {
          handle.destroy();
        } catch (_) {
          // Never throw on teardown
        }
      }
    }
  }

  function mountHome(opts) {
    if (!hasDOM()) return null;
    var o = opts || {};
    unmountHome();

    var homeEl = safeGetEl(o.homeEl) || safeGetEl('#home') || document;
    var navEl = safeGetEl(o.navEl) || safeGetEl('.lp-nav') || safeGetEl('#nav');
    var bodyEl = safeGetEl(o.bodyEl) || document.body;

    var st = {
      homeEl: homeEl,
      preloader: null,
      navMorph: null,
      weightHover: null,
      dualButtons: null,
      heroMosaic: null,
      scrollScrub: null,
      taxSwap: null,
      foldersHover: null,
      featureTilt: null,
      confettiClock: null,
      pixelDissolve: null,
      scrollReveal: null
    };

    if (!o.skipPreloader) {
      var preOpts = o.preloaderOpts || {};
      st.preloader = initPreloader({
        el: preOpts.el,
        navEl: preOpts.navEl || navEl,
        storageKey: preOpts.storageKey,
        durationMs: preOpts.durationMs,
        force: preOpts.force,
        forceDuration: preOpts.forceDuration,
        autoCreate: preOpts.autoCreate
      });
    }

    if (o.manageNav !== false) {
      st.navMorph = initNavMorph({
        navEl: navEl,
        bodyEl: bodyEl,
        darkBands: o.darkBands,
        forceCompact: o.forceCompact,
        threshold: o.navThreshold
      });
    }

    st.weightHover = initWeightHover(o.textRoot || document);
    st.dualButtons = initDualButtons(o.textRoot || document);
    st.heroMosaic = initHeroMosaic({
      container:
        o.mosaicContainer ||
        safeGetEl('#heroMosaic', homeEl) ||
        safeGetEl('.lp-mosaic', homeEl) ||
        safeGetEl('#lp-mosaic', homeEl),
      phraseEl:
        o.phraseEl ||
        safeGetEl('#heroRotateWord', homeEl) ||
        safeGetEl('.lp-phrase', homeEl) ||
        safeGetEl('#lp-phrase', homeEl),
      words: o.words,
      intervalMs: o.intervalMs
    });
    st.scrollScrub = initScrollScrub({ root: homeEl });
    st.taxSwap = initTaxSwap({
      root: homeEl,
      intervalMs: o.taxSwapIntervalMs
    });
    st.foldersHover = initFoldersHover(o.foldersContainer || safeGetEl('.lp-folders', homeEl));
    st.featureTilt = initFeatureTilt(homeEl);
    st.confettiClock = initConfettiClock(
      o.clockCanvas ||
        safeGetEl('#confettiClock', homeEl) ||
        safeGetEl('canvas.lp-confetti-clock', homeEl) ||
        safeGetEl('#lp-confetti-clock', homeEl)
    );
    st.pixelDissolve = initPixelDissolve(
      o.dissolveCanvas ||
        safeGetEl('#pixelDissolve', homeEl) ||
        safeGetEl('canvas.lp-pixel-dissolve', homeEl) ||
        safeGetEl('#lp-pixel-dissolve', homeEl)
    );
    st.scrollReveal = initScrollReveal(homeEl);

    _homeState = st;
    return st;
  }

  /* -------------------------------------------------------------------------
   * Public Exports
   * ---------------------------------------------------------------------- */
  return {
    EASING: EASING,
    COLORS: COLORS,
    MOSAIC_SHAPES: MOSAIC_SHAPES,
    isReducedMotion: isReducedMotion,
    initPreloader: initPreloader,
    initNavMorph: initNavMorph,
    initWeightHover: initWeightHover,
    initDualButtons: initDualButtons,
    initHeroMosaic: initHeroMosaic,
    initScrollScrub: initScrollScrub,
    initTaxSwap: initTaxSwap,
    initFoldersHover: initFoldersHover,
    initFeatureTilt: initFeatureTilt,
    initConfettiClock: initConfettiClock,
    initPixelDissolve: initPixelDissolve,
    initScrollReveal: initScrollReveal,
    reinitText: reinitText,
    mountHome: mountHome,
    unmountHome: unmountHome,
    _helpers: {
      clamp: clamp,
      lerp: lerp,
      smoothstep: smoothstep,
      gaussian: gaussian,
      bayer4x4: bayer4x4,
      hash2D: hash2D,
      cubicBezier: cubicBezier,
      segmentGraphemes: segmentGraphemes,
      computeOverlapRatio: computeOverlapRatio,
      computeSectionProgress: computeSectionProgress,
      computeDistractionMetrics: computeDistractionMetrics,
      computeIntroWordState: computeIntroWordState,
      computeIntroClusterMetrics: computeIntroClusterMetrics,
      computeOutroWordState: computeOutroWordState,
      computeWheelState: computeWheelState,
      computeRoadmapCardLayout: computeRoadmapCardLayout,
      getDualBtnAngle: getDualBtnAngle,
      getFolderOffset: getFolderOffset
    }
  };
});
