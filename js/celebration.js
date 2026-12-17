/* =========================================================
   Launch experience — starts ONLY on button click.

   The ceremony is DNCRP putting its official seal on the app: a document
   sheet, a heavy brass seal stamp and the red-ink imprint it leaves. It is
   drawn on one canvas at device resolution and runs on a single clock (fixed
   1/120 s steps, seeded randomness), so every frame is reproducible.

   Timeline (seconds after the overlay opens):
     0.00  the approval document rises onto the stage and settles; a light sweep crosses it
     0.35  the seal stamp comes down from above the frame, its shadow growing on the paper
     1.25  it hovers and winds up (lifts a little, tilts back)
     1.85  it slams down
     2.05  IMPACT (.is-cut): fireworks + sound, stage shake, stamp squash, gold sparks
           and a shockwave; the ink bleeds into the paper under the stamp
     2.45  the stamp lifts away toward the viewer and fades, revealing the DNCRP seal
     2.60  a gold glow ring pulses once around the imprint
     3.00  the document swells slightly and dissolves
     3.35  showcase (.is-showcase): the phone approaches from the foreground
     5.85  present  (.is-present):  app introduction + feature list
   (.is-cut keeps its name from the earlier ribbon ceremony: it now means "the seal has landed")
   ========================================================= */
(function () {
  var btn = document.getElementById('launchBtn');
  var overlay = document.getElementById('launchOverlay');
  var stage = document.getElementById('lxStage');
  if (!btn || !overlay || !stage || !stage.getContext) return;

  var cfg = window.SITE_CONFIG || {};
  var closeBtn = document.getElementById('closeOverlay');
  var logoEl = document.getElementById('lxLogo');
  var slot = overlay.querySelector('.phone-slot');
  var shots = Array.prototype.slice.call(overlay.querySelectorAll('.pm-slide'));
  var phScreen = overlay.querySelector('.pm-screen');
  var feats = Array.prototype.slice.call(overlay.querySelectorAll('.show-features li'));
  var ctx = stage.getContext('2d');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SHOT_MS = 3400;
  var STAGES = ['is-ceremony', 'is-cut', 'is-showcase', 'is-present'];
  overlay.style.setProperty('--shot-ms', SHOT_MS + 'ms');

  /* Choreography, in seconds */
  var T = {
    DOC0: 0, DOC1: 0.8,            // document rises and settles
    SWEEP0: 0.5, SWEEP1: 1.6,      // light sweep across the paper
    DROP0: 0.35, DROP1: 1.25,      // stamp comes in
    HOVER0: 1.25, SLAM0: 1.85,     // wind-up, then the slam
    IMPACT: 2.05,                  // stamp face meets the paper
    BLEED1: 2.5,                   // ink has spread to the seal's full size
    LIFT0: 2.45, LIFT1: 3.05,      // stamp lifts away and fades
    GLOW0: 2.6, GLOW1: 3.25,       // glow ring around the imprint
    FADE0: 3.0, FADE1: 3.6,        // document dissolves
    SHOW: 3.35, PRESENT: 5.85,
    END: 4.5                       // drawing stops (the ceremony has dissolved by then)
  };
  var STEP = 1 / 120;
  var fw = window.LxFireworks || null;
  var live = false;   // false while rendering a frozen preview frame

  var INK = '#B3162B';   // DNCRP red stamp ink
  var SERIF = '"Noto Serif Bengali", "Hind Siliguri", serif';
  var SANS = '"Hind Siliguri", "Noto Sans Bengali", sans-serif';
  var SEAL_TOP = 'জাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তর';
  var SEAL_BOTTOM = 'অনুমোদিত';

  /* ---------- App logo (CCMS) — falls back to the DNCRP logo ---------- */
  if (logoEl) {
    var appLogo = new Image();
    appLogo.onload = function () { logoEl.src = appLogo.src; logoEl.alt = 'CCMS অ্যাপের লোগো'; };
    appLogo.src = cfg.appLogo || 'assets/ccms-logo.png';
  }

  /* ---------- helpers ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function easeOutCubic(k) { return 1 - Math.pow(1 - k, 3); }
  function easeOutQuint(k) { return 1 - Math.pow(1 - k, 5); }
  function easeInOut(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function easeInCubic(k) { return k * k * k; }
  function sineInOut(k) { return 0.5 - 0.5 * Math.cos(Math.PI * k); }
  var TAU = Math.PI * 2;

  // seeded random so every run (and every preview frame) is identical
  function makeRng(s) {
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var rnd = makeRng(1);
  function rand(a, b) { return a + rnd() * (b - a); }

  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function star(c, x, y, r, rot) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r;
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }
  // a line of text, shrunk to fit maxW
  function fitText(c, s, x, y, weight, size, family, color, maxW) {
    c.font = weight + ' ' + size + 'px ' + family;
    var m = c.measureText(s).width;
    if (m > maxW) c.font = weight + ' ' + (size * maxW / m) + 'px ' + family;
    c.fillStyle = color; c.fillText(s, x, y);
  }

  // Split Bangla text into shaping-safe clusters: vowel signs and other marks stay
  // with their consonant, and a hasanta (্) joins the next letter into a conjunct.
  function clusters(str) {
    var out = [], cur = '', chars = Array.from(str);
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i].codePointAt(0);
      var mark = (c >= 0x0981 && c <= 0x0983) || c === 0x09BC || (c >= 0x09BE && c <= 0x09CD) || c === 0x09D7 ||
                 c === 0x09E2 || c === 0x09E3 || c === 0x200C || c === 0x200D;
      var joined = cur && cur.charCodeAt(cur.length - 1) === 0x09CD;
      if (cur && !mark && !joined) { out.push(cur); cur = ''; }
      cur += chars[i];
    }
    if (cur) out.push(cur);
    return out;
  }

  // Text on a circle, centred on angle `mid`. Top text runs clockwise with its letters
  // pointing outward; bottom text runs counter-clockwise, still upright. Returns the
  // angle it spans. The font shrinks until the text fits in `maxSpan`.
  function arcText(c, str, cx, cy, rad, mid, top, weight, size, family, gap, maxSpan) {
    var parts = clusters(str), widths = [], total, i;
    function measure() {
      c.font = weight + ' ' + size + 'px ' + family;
      total = 0; widths.length = 0;
      for (i = 0; i < parts.length; i++) { widths.push(c.measureText(parts[i]).width); total += widths[i]; }
      total += gap * (parts.length - 1);
    }
    measure();
    if (total / rad > maxSpan) { var k = maxSpan * rad / total; size *= k; gap *= k; measure(); }
    var span = total / rad, acc = 0;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (i = 0; i < parts.length; i++) {
      var a = top ? mid - span / 2 + (acc + widths[i] / 2) / rad : mid + span / 2 - (acc + widths[i] / 2) / rad;
      c.save();
      c.translate(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      c.rotate(top ? a + Math.PI / 2 : a - Math.PI / 2);
      c.fillText(parts[i], 0, 0);
      c.restore();
      acc += widths[i] + gap;
    }
    return span;
  }

  /* ---------- Layout ---------- */
  var W = 0, H = 0, DPR = 1, G = null;

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = overlay.clientWidth; H = overlay.clientHeight;
    stage.width = Math.round(W * DPR); stage.height = Math.round(H * DPR);
    var narrow = W < 700;
    var dh = Math.min(H * (narrow ? 0.6 : 0.66), 560);
    var dw = dh * 0.78;                                   // portrait sheet
    if (dw > W * 0.88) { dw = W * 0.88; dh = dw / 0.78; }
    var R = Math.max(dw * 0.25, 70);                      // seal radius: ≥ 140 px across
    G = {
      dw: dw, dh: dh, f: dw / 400, R: R, S: R / 110,
      C: { x: W / 2, y: H * (narrow ? 0.47 : 0.5) },      // document centre
      seal: { x: dw * 0.08, y: dh * 0.16 },               // seal centre, relative to the document centre
      P: null                                             // seal centre on screen at impact
    };
    buildDoc(); buildImprint();
  }

  /* =========================================================
     Artwork rendered once per layout to offscreen canvases
     ========================================================= */
  var docCv = document.createElement('canvas');
  var inkCv = document.createElement('canvas');
  var logoImg = new Image(), logoOk = false;
  logoImg.onload = function () { logoOk = true; refreshArt(); };
  logoImg.src = 'assets/logo.png';   // DNCRP logo: its centre disc goes inside the seal

  // web fonts may arrive after the first layout: redraw the artwork with them
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('700 20px "Noto Serif Bengali"'),
      document.fonts.load('800 20px "Noto Serif Bengali"'),
      document.fonts.load('500 20px "Hind Siliguri"')
    ]).then(refreshArt, function () {});
  }

  function refreshArt() {
    if (!G) return;
    buildDoc(); buildImprint();
    if (!running && simT > 0 && !overlay.hidden) render(simT);   // frozen preview frame
  }

  // The approval document: paper, gold border, heading, text lines, signature
  function buildDoc() {
    var f = G.f, dw = G.dw, dh = G.dh, pad = Math.ceil(44 * f), i;
    G.pad = pad;
    docCv.width = Math.ceil((dw + pad * 2) * DPR); docCv.height = Math.ceil((dh + pad * 2) * DPR);
    var c = docCv.getContext('2d'), r = makeRng(7);
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, dw + pad * 2, dh + pad * 2);
    c.translate(pad, pad);

    // soft drop shadow (shadow sizes are in canvas pixels, not affected by the transform)
    c.save();
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 30 * f * DPR; c.shadowOffsetY = 16 * f * DPR;
    rrect(c, 0, 0, dw, dh, 8 * f); c.fillStyle = '#F4ECD8'; c.fill();
    c.restore();

    // paper, with a warm edge and fibres
    c.save();
    rrect(c, 0, 0, dw, dh, 8 * f); c.clip();
    var g = c.createLinearGradient(0, 0, dw * 0.3, dh);
    g.addColorStop(0, '#FDF8EC'); g.addColorStop(0.6, '#F6EEDA'); g.addColorStop(1, '#EDE1C4');
    c.fillStyle = g; c.fillRect(0, 0, dw, dh);
    var vg = c.createRadialGradient(dw / 2, dh * 0.45, dh * 0.25, dw / 2, dh * 0.45, dh * 0.78);
    vg.addColorStop(0, 'rgba(150,120,60,0)'); vg.addColorStop(1, 'rgba(150,120,60,.2)');
    c.fillStyle = vg; c.fillRect(0, 0, dw, dh);
    c.lineWidth = 0.6 * f; c.lineCap = 'round';
    for (i = 0; i < 420; i++) {
      var x = r() * dw, y = r() * dh, a = r() * TAU, l = (3 + r() * 6) * f;
      c.strokeStyle = 'rgba(120,95,50,' + (0.04 + r() * 0.08).toFixed(3) + ')';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    c.restore();

    // double gold border with corner diamonds
    c.strokeStyle = '#B8954A';
    c.lineWidth = 1.6 * f; c.strokeRect(12 * f, 12 * f, dw - 24 * f, dh - 24 * f);
    c.lineWidth = 0.7 * f; c.strokeRect(17 * f, 17 * f, dw - 34 * f, dh - 34 * f);
    c.fillStyle = '#B8954A';
    [[12, 12], [dw / f - 12, 12], [12, dh / f - 12], [dw / f - 12, dh / f - 12]].forEach(function (p) {
      var px = p[0] * f, py = p[1] * f, s = 4.5 * f;
      c.beginPath(); c.moveTo(px, py - s); c.lineTo(px + s, py); c.lineTo(px, py + s); c.lineTo(px - s, py); c.closePath(); c.fill();
    });

    // heading
    c.textAlign = 'center'; c.textBaseline = 'middle';
    fitText(c, 'গণপ্রজাতন্ত্রী বাংলাদেশ সরকার', dw / 2, dh * 0.085, '500', 11.5 * f, SANS, '#7A6A44', dw - 70 * f);
    fitText(c, SEAL_TOP, dw / 2, dh * 0.135, '700', 15.5 * f, SERIF, '#0C2C1B', dw - 60 * f);
    var dy = dh * 0.185;
    c.strokeStyle = '#C9A960'; c.lineWidth = 0.9 * f;
    c.beginPath(); c.moveTo(dw * 0.3, dy); c.lineTo(dw * 0.46, dy); c.moveTo(dw * 0.54, dy); c.lineTo(dw * 0.7, dy); c.stroke();
    c.fillStyle = '#B8954A'; star(c, dw / 2, dy, 5 * f, 0);
    fitText(c, 'সিসিএমএস মোবাইল অ্যাপ', dw / 2, dh * 0.255, '800', 27 * f, SERIF, '#154A2E', dw - 60 * f);
    fitText(c, 'শুভ উদ্বোধন ও অনুমোদন', dw / 2, dh * 0.31, '500', 12.5 * f, SANS, '#7A6A44', dw - 70 * f);

    // body text, as grey lines
    var x0 = 36 * f, cw = dw - 72 * f;
    c.fillStyle = 'rgba(70,55,30,.17)';
    for (i = 0; i < 6; i++) {
      var lw = cw * (i === 5 ? 0.45 : 0.7 + r() * 0.3);
      rrect(c, x0, dh * (0.385 + i * 0.045), lw, 3.4 * f, 1.7 * f); c.fill();
    }

    // signature and date lines
    var by = dh * 0.885, sx1 = x0 + dw * 0.34, dx0 = dw - 36 * f - dw * 0.24;
    c.strokeStyle = 'rgba(70,55,30,.45)'; c.lineWidth = 0.8 * f;
    c.beginPath(); c.moveTo(x0, by); c.lineTo(sx1, by); c.moveTo(dx0, by); c.lineTo(dw - 36 * f, by); c.stroke();
    fitText(c, 'অনুমোদনকারী', (x0 + sx1) / 2, by + 11 * f, '500', 10 * f, SANS, '#7A6A44', dw * 0.34);
    fitText(c, 'তারিখ', (dx0 + dw - 36 * f) / 2, by + 11 * f, '500', 10 * f, SANS, '#7A6A44', dw * 0.24);
    c.strokeStyle = '#203063'; c.lineWidth = 1.3 * f; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x0 + 8 * f, by - 6 * f);
    c.bezierCurveTo(x0 + 20 * f, by - 30 * f, x0 + 28 * f, by - 2 * f, x0 + 36 * f, by - 14 * f);
    c.bezierCurveTo(x0 + 44 * f, by - 26 * f, x0 + 50 * f, by - 4 * f, x0 + 62 * f, by - 12 * f);
    c.bezierCurveTo(x0 + 74 * f, by - 20 * f, x0 + 86 * f, by - 6 * f, x0 + 104 * f, by - 10 * f);
    c.stroke();
  }

  // The DNCRP seal: red ink on white, drawn onto the paper with 'multiply' so the
  // white disappears. (No pixel reads: those fail when the page is opened from file://.)
  function buildImprint() {
    var R = G.R, m = R * 1.06, cx = m, cy = m, i;
    inkCv.width = inkCv.height = Math.ceil(m * 2 * DPR);
    var c = inkCv.getContext('2d'), r = makeRng(11);
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#fff'; c.fillRect(0, 0, m * 2, m * 2);

    c.strokeStyle = INK; c.fillStyle = INK;
    function ring(rad, w) { c.lineWidth = w; c.beginPath(); c.arc(cx, cy, rad, 0, TAU); c.stroke(); }
    ring(R * 0.955, R * 0.06); ring(R * 0.875, R * 0.018); ring(R * 0.6, R * 0.03); ring(R * 0.555, R * 0.012);

    // ring text, with a star between the two runs on each side
    var tr = R * 0.738, fs = R * 0.15;
    var a1 = arcText(c, SEAL_TOP, cx, cy, tr, -Math.PI / 2, true, '700', fs, SERIF, R * 0.012, Math.PI * 1.22);
    var a2 = arcText(c, SEAL_BOTTOM, cx, cy, tr, Math.PI / 2, false, '800', fs * 1.08, SERIF, R * 0.008, Math.PI * 0.55);
    var gap = ((-Math.PI / 2 + a1 / 2) + (Math.PI / 2 - a2 / 2)) / 2;
    star(c, cx + Math.cos(gap) * tr, cy + Math.sin(gap) * tr, R * 0.065, gap + Math.PI / 2);
    star(c, cx + Math.cos(Math.PI - gap) * tr, cy + Math.sin(Math.PI - gap) * tr, R * 0.065, -gap - Math.PI / 2);

    // centre: the DNCRP logo's disc, turned into ink; a drawn emblem if the logo is unavailable
    var lr = R * 0.51;
    c.save();
    c.beginPath(); c.arc(cx, cy, lr, 0, TAU); c.clip();
    if (logoOk && 'filter' in c) {
      var iw = logoImg.naturalWidth, ih = logoImg.naturalHeight, sx = iw * 0.4986, sy = ih * 0.53, sr = ih * 0.323;
      c.filter = 'grayscale(1) contrast(1.35)';
      c.drawImage(logoImg, sx - sr, sy - sr, sr * 2, sr * 2, cx - lr, cy - lr, lr * 2, lr * 2);
      c.filter = 'none';
      c.globalCompositeOperation = 'screen';   // white stays white, dark becomes ink
      c.fillStyle = INK; c.fillRect(cx - lr, cy - lr, lr * 2, lr * 2);
    } else {
      drawEmblem(c, cx, cy, lr);
    }
    c.restore();

    // rubber-stamp texture: uneven pressure, speckles, a ragged rim
    c.globalCompositeOperation = 'source-over';
    for (i = 0; i < 3; i++) {
      var ba = r() * TAU, bd = R * (0.45 + r() * 0.4), bx = cx + Math.cos(ba) * bd, by = cy + Math.sin(ba) * bd, br = R * (0.35 + r() * 0.3);
      var bg = c.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, 'rgba(255,255,255,' + (0.25 + r() * 0.2).toFixed(3) + ')'); bg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = bg; c.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    var dotK = Math.max(1, R / 90), n = Math.round(R * R * 0.09);
    for (i = 0; i < n; i++) {
      var a = r() * TAU, d = Math.sqrt(r()) * R, dr = (0.25 + r() * r() * 1.3) * dotK;
      c.fillStyle = 'rgba(255,255,255,' + (0.55 + r() * 0.45).toFixed(3) + ')';
      c.beginPath(); c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, dr, 0, TAU); c.fill();
    }
    c.fillStyle = '#fff';
    for (i = 0; i < 70; i++) {
      var ra = r() * TAU, rd = R * (0.975 + r() * 0.02);
      c.beginPath(); c.arc(cx + Math.cos(ra) * rd, cy + Math.sin(ra) * rd, (0.6 + r() * 1.4) * dotK, 0, TAU); c.fill();
    }
  }

  // fallback centre: scales of justice
  function drawEmblem(c, x, y, r) {
    c.save();
    c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = r * 0.07; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x, y - r * 0.62); c.lineTo(x, y + r * 0.55); c.stroke();                  // post
    c.beginPath(); c.moveTo(x - r * 0.6, y - r * 0.4); c.lineTo(x + r * 0.6, y - r * 0.4); c.stroke(); // beam
    c.beginPath(); c.moveTo(x - r * 0.34, y + r * 0.62); c.lineTo(x + r * 0.34, y + r * 0.62); c.stroke(); // base
    c.beginPath(); c.arc(x, y - r * 0.66, r * 0.08, 0, TAU); c.fill();
    [-1, 1].forEach(function (s) {
      var px = x + s * r * 0.6, py = y - r * 0.4;
      c.lineWidth = r * 0.035;
      c.beginPath(); c.moveTo(px, py); c.lineTo(px - r * 0.2, py + r * 0.42); c.moveTo(px, py); c.lineTo(px + r * 0.2, py + r * 0.42); c.stroke();
      c.beginPath(); c.moveTo(px - r * 0.26, py + r * 0.42); c.quadraticCurveTo(px, py + r * 0.66, px + r * 0.26, py + r * 0.42); c.closePath(); c.fill();
    });
    c.restore();
  }

  /* =========================================================
     Choreography: everything is a pure function of time
     ========================================================= */
  function docPose(t) {
    var k = easeOutQuint(seg(t, T.DOC0, T.DOC1));
    var d = easeInOut(seg(t, T.FADE0, T.FADE1));
    var bump = 0;
    if (t >= T.IMPACT) { var q = t - T.IMPACT; bump = Math.exp(-q * 14) * Math.cos(q * 40); }
    return {
      x: G.C.x, y: G.C.y + (1 - k) * H * 0.35, rot: lerp(0.09, -0.026, k),
      s: (1 + 0.05 * d) * (1 - 0.012 * bump),
      alpha: easeOutCubic(seg(t, T.DOC0, 0.45)) * (1 - d)
    };
  }

  function sealPoint(t) {
    var d = docPose(t), c = Math.cos(d.rot), s = Math.sin(d.rot), lx = G.seal.x, ly = G.seal.y;
    return { x: d.x + (lx * c - ly * s) * d.s, y: d.y + (lx * s + ly * c) * d.s };
  }

  // z: height above the paper (0 = pressed). The stamp is seen from above, so height shows as scale.
  function stampPose(t) {
    var P = sealPoint(t), p = { x: P.x, y: P.y, z: 0, rot: 0, alpha: 1, sq: 0, s: 1 }, k, e;
    if (t < T.DROP0) { p.alpha = 0; return p; }
    if (t < T.HOVER0) {
      e = easeOutCubic(seg(t, T.DROP0, T.DROP1));
      p.z = lerp(1.25, 0.3, e); p.x += (1 - e) * W * 0.22; p.y -= (1 - e) * H * 0.6;
      p.rot = lerp(-0.55, -0.06, e); p.alpha = sineInOut(seg(t, T.DROP0, T.DROP0 + 0.3));
    } else if (t < T.SLAM0) {
      k = sineInOut(seg(t, T.HOVER0, T.SLAM0));
      p.z = 0.3 + 0.14 * k; p.rot = lerp(-0.06, 0.05, k); p.y -= Math.sin(k * Math.PI) * G.R * 0.05;
    } else if (t < T.IMPACT) {
      k = easeInCubic(seg(t, T.SLAM0, T.IMPACT));
      p.z = 0.44 * (1 - k); p.rot = 0.05 * (1 - k);
    } else if (t >= T.LIFT0) {
      e = easeInOut(seg(t, T.LIFT0, T.LIFT0 + 0.45));   // up and away quickly, so the seal shows
      p.z = 1.1 * e; p.x += e * W * 0.3; p.y -= e * H * 0.55; p.rot = 0.45 * e;
      p.alpha = 1 - sineInOut(seg(t, T.LIFT0 + 0.25, T.LIFT1));
    }
    if (t >= T.IMPACT) { k = t - T.IMPACT; p.sq = Math.exp(-k * 9) * Math.cos(k * 30); }
    p.s = (1 + p.z * 1.35) * (1 - 0.04 * p.sq);
    return p;
  }

  /* =========================================================
     Drawing
     ========================================================= */
  function goldGradient(c, r) {
    var g = c.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, '#FBF1D6'); g.addColorStop(0.3, '#E3C887'); g.addColorStop(0.55, '#9A7A34');
    g.addColorStop(0.78, '#F3E2B3'); g.addColorStop(1, '#7A5A1E');
    return g;
  }

  function drawDoc(t, d) {
    var dw = G.dw, dh = G.dh, pad = G.pad, f = G.f;
    ctx.save();
    ctx.translate(d.x, d.y); ctx.rotate(d.rot); ctx.scale(d.s, d.s);
    ctx.drawImage(docCv, -dw / 2 - pad, -dh / 2 - pad, dw + pad * 2, dh + pad * 2);

    var k = seg(t, T.SWEEP0, T.SWEEP1);
    if (k > 0 && k < 1) {   // a band of light glides across the paper
      ctx.save();
      rrect(ctx, -dw / 2, -dh / 2, dw, dh, 8 * f); ctx.clip();
      ctx.rotate(0.38);
      var x = lerp(-dw * 1.1, dw * 1.1, sineInOut(k)), bw = 70 * f, a = Math.sin(k * Math.PI);
      var g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,253,244,' + (0.45 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - bw, -dh * 1.2, bw * 2, dh * 2.4);
      ctx.restore();
    }

    if (tCut >= 0 && t >= tCut) {   // the imprint: ink spreads out from the centre
      var m = G.R * 1.06, b = easeOutCubic(seg(t, T.IMPACT, T.BLEED1));
      ctx.save();
      ctx.translate(G.seal.x, G.seal.y); ctx.rotate(-0.12);
      ctx.beginPath(); ctx.arc(0, 0, m * lerp(0.7, 1, b), 0, TAU); ctx.clip();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.93 * seg(t, T.IMPACT, T.IMPACT + 0.06);
      ctx.drawImage(inkCv, -m, -m, m * 2, m * 2);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawStampShadow(p) {
    var Rs = G.R * 1.06, z = Math.min(p.z, 1.2);
    var x = p.x + z * Rs * 0.5, y = p.y + z * Rs * 0.8 + Rs * 0.04, r = Rs * (1 + z * 0.3);
    var a = p.alpha * 0.55 * (1 - Math.min(z, 1) * 0.7);
    if (a <= 0.003) return;
    var g = ctx.createRadialGradient(x, y, r * Math.max(0.2, 0.62 - z * 0.3), x, y, r * (1.08 + z * 0.35));
    g.addColorStop(0, 'rgba(20,12,4,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(20,12,4,0)');
    var rr = r * (1.08 + z * 0.35);
    ctx.fillStyle = g; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }

  // the seal stamp seen from above: lacquered base, gold collar, brass neck and knob
  function drawStamp(p) {
    var Rs = G.R * 1.06, g, i;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(p.s, p.s);

    // thickness of the base, seen just past its front edge
    g = ctx.createLinearGradient(-Rs, 0, Rs, 0);
    g.addColorStop(0, '#120a05'); g.addColorStop(0.45, '#3d2715'); g.addColorStop(1, '#120a05');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, Rs * 0.09, Rs, 0, TAU); ctx.fill();

    // base top
    g = ctx.createRadialGradient(-Rs * 0.35, -Rs * 0.4, Rs * 0.1, 0, 0, Rs);
    g.addColorStop(0, '#6b4527'); g.addColorStop(0.55, '#4a2e18'); g.addColorStop(1, '#26170b');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, Rs, 0, TAU); ctx.fill();

    // gold bevel, engraved line and studs
    ctx.strokeStyle = goldGradient(ctx, Rs); ctx.lineWidth = Rs * 0.05;
    ctx.beginPath(); ctx.arc(0, 0, Rs * 0.965, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(227,200,135,.5)'; ctx.lineWidth = Rs * 0.012;
    ctx.beginPath(); ctx.arc(0, 0, Rs * 0.82, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(243,226,179,.75)';
    for (i = 0; i < 24; i++) {
      var a = i * TAU / 24;
      ctx.beginPath(); ctx.arc(Math.cos(a) * Rs * 0.89, Math.sin(a) * Rs * 0.89, Rs * 0.014, 0, TAU); ctx.fill();
    }

    // collar shadow on the base, then the gold collar
    g = ctx.createRadialGradient(Rs * 0.05, Rs * 0.08, Rs * 0.5, Rs * 0.05, Rs * 0.08, Rs * 0.8);
    g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-Rs, -Rs, Rs * 2, Rs * 2);
    ctx.fillStyle = goldGradient(ctx, Rs * 0.56);
    ctx.beginPath(); ctx.arc(0, 0, Rs * 0.56, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,20,.6)'; ctx.lineWidth = Rs * 0.02; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,236,.55)'; ctx.lineWidth = Rs * 0.012;
    ctx.beginPath(); ctx.arc(0, 0, Rs * 0.52, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();

    // neck
    g = ctx.createRadialGradient(-Rs * 0.1, -Rs * 0.14, Rs * 0.02, 0, 0, Rs * 0.4);
    g.addColorStop(0, '#E3C887'); g.addColorStop(0.6, '#9A7A34'); g.addColorStop(1, '#5A3F12');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, Rs * 0.38, 0, TAU); ctx.fill();

    // knob: a polished sphere, nearer the viewer so it sits a little higher
    var ky = -Rs * 0.05;
    g = ctx.createRadialGradient(Rs * 0.03, ky + Rs * 0.06, Rs * 0.2, Rs * 0.03, ky + Rs * 0.06, Rs * 0.38);
    g.addColorStop(0, 'rgba(40,25,5,.55)'); g.addColorStop(1, 'rgba(40,25,5,0)');
    ctx.fillStyle = g; ctx.fillRect(-Rs * 0.45, -Rs * 0.45, Rs * 0.9, Rs * 0.9);
    g = ctx.createRadialGradient(-Rs * 0.1, ky - Rs * 0.11, Rs * 0.02, 0, ky, Rs * 0.3);
    g.addColorStop(0, '#FFF8E4'); g.addColorStop(0.25, '#F3D98F'); g.addColorStop(0.62, '#C9A04A'); g.addColorStop(1, '#6E4E16');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, ky, Rs * 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(122,90,30,.55)'; star(ctx, 0, ky, Rs * 0.1, 0);
    ctx.fillStyle = 'rgba(255,253,244,.7)';
    ctx.beginPath(); ctx.ellipse(-Rs * 0.11, ky - Rs * 0.13, Rs * 0.07, Rs * 0.035, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ---------- Sparks, glitter, shockwave and glow ---------- */
  var sparks = [], glitter = [];

  function burst() {
    var P = G.P, R = G.R, S = G.S, i, a, ox, oy, tg, sp;
    for (i = 0; i < 34; i++) {   // thrown off the rim, partly along it
      a = rand(0, TAU); ox = Math.cos(a); oy = Math.sin(a); tg = rnd() < 0.5 ? -1 : 1; sp = rand(200, 520) * S;
      sparks.push({ x: P.x + ox * R * 1.02, y: P.y + oy * R * 1.02,
        vx: (ox * 0.75 - oy * tg * 0.6) * sp, vy: (oy * 0.75 + ox * tg * 0.6) * sp - 40 * S, life: 1, decay: rand(1.6, 2.8) });
    }
    for (i = 0; i < 30; i++) {
      a = rand(0, TAU); ox = Math.cos(a); oy = Math.sin(a); sp = rand(30, 200) * S;
      glitter.push({ x: P.x + ox * R * rand(0.95, 1.1), y: P.y + oy * R * rand(0.95, 1.1), vx: ox * sp, vy: oy * sp - 70 * S,
        r: rand(0.8, 1.8) * Math.max(S, 0.8), life: 1, decay: rand(0.45, 0.85), tw: rand(0, 6.28) });
    }
  }

  function stepFx(dt) {
    var i, s, gS = 520 * G.S;
    for (i = sparks.length - 1; i >= 0; i--) {
      s = sparks[i]; s.vx *= 1 - 3 * dt; s.vy = s.vy * (1 - 3 * dt) + gS * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= s.decay * dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }
    for (i = glitter.length - 1; i >= 0; i--) {
      s = glitter[i]; s.vx *= 1 - 1.6 * dt; s.vy = s.vy * (1 - 1.6 * dt) + 300 * G.S * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= s.decay * dt; s.tw += 14 * dt;
      if (s.life <= 0) glitter.splice(i, 1);
    }
  }

  function drawFx(t, tCut) {
    var i, s, R = G.R;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (tCut >= 0 && t >= tCut) {
      var P = G.P, k = t - tCut, a = k < 0.05 ? k / 0.05 : Math.exp(-(k - 0.05) * 6.5);
      if (a > 0.004) {   // flash around the stamp, and a fine horizontal light streak
        var r = R * (1.4 + k * 2.2), r0 = R * 0.95 / r;   // a halo around the stamp, clear inside it
        var g = ctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, r);
        g.addColorStop(0, 'rgba(255,248,225,0)');
        g.addColorStop(r0, 'rgba(255,248,225,' + (0.42 * a).toFixed(3) + ')');
        g.addColorStop(lerp(r0, 1, 0.35), 'rgba(243,214,140,' + (0.16 * a).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(243,214,140,0)');
        ctx.fillStyle = g; ctx.fillRect(P.x - r, P.y - r, r * 2, r * 2);
        var sw = W * (0.2 + k * 0.5), sh = Math.max(1, G.S * 1.4);
        var lg = ctx.createLinearGradient(P.x - sw, 0, P.x + sw, 0);
        lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(0.5, 'rgba(255,244,214,' + (0.42 * a).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.fillStyle = lg; ctx.fillRect(P.x - sw, P.y - sh / 2, sw * 2, sh);
      }
      var w = seg(k, 0, 0.6);   // shockwave ring
      if (w > 0 && w < 1) {
        ctx.strokeStyle = 'rgba(243,214,140,' + (0.6 * (1 - w) * (1 - w)).toFixed(3) + ')';
        ctx.lineWidth = R * 0.05 * (1 - w) + 1;
        ctx.beginPath(); ctx.arc(P.x, P.y, R * (1.05 + easeOutCubic(w) * 1.6), 0, TAU); ctx.stroke();
      }
    }
    var gk = seg(t, T.GLOW0, T.GLOW1);
    if (gk > 0 && gk < 1 && tCut >= 0) {   // the imprint glows once, red to gold
      var Q = sealPoint(t), ga = Math.sin(gk * Math.PI), gr = R * (1.02 + 0.35 * gk);
      var gg = ctx.createRadialGradient(Q.x, Q.y, 0, Q.x, Q.y, R * 1.55);   // clear over the imprint itself
      gg.addColorStop(0, 'rgba(230,120,90,0)'); gg.addColorStop(0.62, 'rgba(230,120,90,0)');
      gg.addColorStop(0.68, 'rgba(230,120,90,' + (0.16 * ga).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(243,214,140,0)');
      ctx.fillStyle = gg; ctx.fillRect(Q.x - R * 1.6, Q.y - R * 1.6, R * 3.2, R * 3.2);
      ctx.strokeStyle = 'rgba(243,214,140,' + (0.7 * ga).toFixed(3) + ')';
      ctx.lineWidth = R * 0.035 * (1 - gk) + 0.8;
      ctx.beginPath(); ctx.arc(Q.x, Q.y, gr, 0, TAU); ctx.stroke();
    }
    ctx.lineCap = 'round';
    for (i = 0; i < sparks.length; i++) {
      s = sparks[i];
      ctx.strokeStyle = s.life > 0.55 ? 'rgba(255,250,236,' + s.life.toFixed(3) + ')' : 'rgba(227,200,135,' + s.life.toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.8, 1.4 * G.S * (0.5 + s.life * 0.5));
      ctx.beginPath(); ctx.moveTo(s.x - s.vx * 0.028, s.y - s.vy * 0.028); ctx.lineTo(s.x, s.y); ctx.stroke();
    }
    for (i = 0; i < glitter.length; i++) {
      s = glitter[i];
      var tw = 0.55 + 0.45 * Math.sin(s.tw);
      ctx.fillStyle = 'rgba(243,226,179,' + (s.life * tw).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* =========================================================
     Clock
     ========================================================= */
  var simT = 0, tCut = -1, acc = 0, raf = 0, lastTs = 0, running = false, cleared = false;
  var applied = {};
  var stats = { frames: 0, worst: 0, sum: 0, work: 0, workWorst: 0, cer: { n: 0, sum: 0, worst: 0 }, show: { n: 0, sum: 0, worst: 0 } };

  function stage_(name) {
    if (applied[name]) return;
    applied[name] = true;
    overlay.classList.add(name);
    if (name === 'is-showcase') measurePhone();
    if (name === 'is-present') startShots();
  }

  function onImpact() {
    tCut = T.IMPACT;
    G.P = sealPoint(T.IMPACT);
    burst();
    if (live && fw) fw.start();   // fireworks + sound the instant the seal lands
  }

  function step() {
    simT += STEP;
    if (tCut < 0 && simT >= T.IMPACT) onImpact();
    stepFx(STEP);
  }

  // Fade a group of drawings as ONE layer, so overlapping parts don't show
  // through each other while they fade in or out. Only used while fading.
  var layer = null, lctx = null;
  function withAlpha(alpha, draw) {
    if (alpha >= 0.999) { draw(); return; }
    if (!layer) { layer = document.createElement('canvas'); lctx = layer.getContext('2d'); }
    if (layer.width !== stage.width || layer.height !== stage.height) { layer.width = stage.width; layer.height = stage.height; }
    var main = ctx;
    lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, layer.width, layer.height);
    lctx.setTransform(main.getTransform());
    ctx = lctx; draw(); ctx = main;
    main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = alpha;
    main.drawImage(layer, 0, 0);
    main.restore();
  }

  function render(t) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // the slam shakes the stage for a moment
    if (tCut >= 0 && t >= tCut && t - tCut < 0.4) {
      var q = t - tCut, amp = G.R * 0.055 * Math.exp(-q * 13);
      ctx.translate(amp * Math.sin(q * 96), amp * Math.cos(q * 71) * 0.8);
    }
    // a slow, barely-there push-in toward the document
    var push = 1 + 0.035 * (1 - easeOutCubic(seg(t, 0, 2.4)));
    ctx.translate(G.C.x, G.C.y); ctx.scale(push, push); ctx.translate(-G.C.x, -G.C.y);

    var d = docPose(t);
    if (d.alpha > 0.002) {
      var lr = G.dh * 0.95;   // warm light pooled behind the document
      var lg = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, lr);
      lg.addColorStop(0, 'rgba(251,236,196,' + (0.09 * d.alpha).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(251,236,196,0)');
      ctx.fillStyle = lg; ctx.fillRect(d.x - lr, d.y - lr, lr * 2, lr * 2);
      withAlpha(d.alpha, function () { drawDoc(t, d); });
    }

    var p = stampPose(t);
    if (p.alpha > 0.002) {
      drawStampShadow(p);
      withAlpha(p.alpha, function () { drawStamp(p); });
    }
    drawFx(t, tCut);
  }

  function stageFor(t) {
    if (tCut >= 0) stage_('is-cut');
    if (t >= T.SHOW) stage_('is-showcase');
    if (t >= T.PRESENT) stage_('is-present');
  }

  function frame(ts) {
    if (!running) return;
    var dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.1) : STEP;
    if (lastTs) {
      var ms = ts - lastTs;
      stats.frames++; stats.sum += ms; if (ms > stats.worst) stats.worst = ms;
      var ph = simT < T.SHOW ? stats.cer : stats.show; ph.n++; ph.sum += ms; if (ms > ph.worst) ph.worst = ms;
    }
    lastTs = ts;
    var w0 = performance.now();
    acc += dt;
    while (acc >= STEP) { step(); acc -= STEP; }
    var t = simT + acc;
    stageFor(t);
    var drawing = t < T.END || sparks.length || glitter.length;
    if (drawing) {
      render(t);
      var work = performance.now() - w0;
      stats.work += work; if (work > stats.workWorst) stats.workWorst = work;
    } else if (!cleared) {
      cleared = true;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, stage.width, stage.height);
    }
    // the clock keeps running (drawing nothing) until the present stage has been reached
    if (drawing || !applied['is-present']) raf = requestAnimationFrame(frame);
    else running = false;
  }

  /* ---------- Phone: start centred on screen, then settle into its slot ---------- */
  function measurePhone() {
    if (!slot) return;
    var r = slot.getBoundingClientRect();
    overlay.style.setProperty('--dx', (W / 2 - (r.left + r.width / 2)) + 'px');
    overlay.style.setProperty('--dy', (H / 2 - (r.top + r.height / 2)) + 'px');
  }

  /* ---------- Screens cycle with the matching feature ---------- */
  var shotTimer = 0, shotIdx = 0;
  function showShot(i) {
    shotIdx = i;
    shots.forEach(function (s, k) { s.classList.toggle('is-active', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    if (phScreen && shots[i]) phScreen.classList.toggle('is-light-bar', shots[i].getAttribute('data-bar') === 'light');
    feats.forEach(function (f) { f.classList.remove('is-on'); });
    var f = feats[i];
    if (f) { void f.offsetWidth; f.classList.add('is-on'); }
  }
  function startShots() {
    showShot(0);
    clearInterval(shotTimer);
    shotTimer = setInterval(function () { showShot((shotIdx + 1) % shots.length); }, SHOT_MS);
  }

  function resetSim() {
    rnd = makeRng(20261202);
    simT = 0; tCut = -1; acc = 0; lastTs = 0; applied = {}; cleared = false;
    sparks = []; glitter = [];
    stats = { frames: 0, worst: 0, sum: 0, work: 0, workWorst: 0, cer: { n: 0, sum: 0, worst: 0 }, show: { n: 0, sum: 0, worst: 0 } };
    layout();
  }

  function run(seekTo) {
    resetSim();
    if (reduced) {
      overlay.classList.add('is-showcase', 'is-present');
      startShots();
      return;
    }
    stage_('is-ceremony');
    if (seekTo != null) { // deterministic preview of a single frame: ?preview=launch&t=2.8
      overlay.style.animation = 'none';
      while (simT + STEP <= seekTo) step();
      stageFor(seekTo); render(seekTo);
      return;
    }
    live = true;
    running = true;
    raf = requestAnimationFrame(frame);
  }

  function stopAll() {
    running = false; live = false;
    if (fw) fw.stop();
    cancelAnimationFrame(raf); raf = 0;
    clearInterval(shotTimer); shotTimer = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, stage.width, stage.height);
  }

  function resetState() {
    overlay.classList.add('lx-reset');
    STAGES.forEach(function (c) { overlay.classList.remove(c); });
    shots.forEach(function (s, k) { s.classList.toggle('is-active', k === 0); });
    if (phScreen) phScreen.classList.add('is-light-bar');
    feats.forEach(function (f) { f.classList.remove('is-on'); });
    void overlay.offsetWidth;
    overlay.classList.remove('lx-reset');
  }

  function open(seekTo) {
    stopAll(); resetState();
    overlay.hidden = false;
    overlay.classList.add('is-open');
    document.body.classList.add('no-scroll');
    closeBtn.focus();
    run(seekTo);
  }

  function close() {
    stopAll(); resetState();
    overlay.hidden = true;
    overlay.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    btn.classList.remove('is-pressing');
    btn.focus({ preventScroll: true });
  }

  btn.addEventListener('click', function () {
    if (btn.classList.contains('is-pressing')) return;
    btn.classList.add('is-pressing');
    if (fw) fw.unlock();   // the click is the user gesture browsers need to allow sound
    setTimeout(function () { btn.classList.remove('is-pressing'); open(); }, 450);
  });

  closeBtn.addEventListener('click', close);
  window.addEventListener('resize', function () {
    if (overlay.hidden || !G) return;
    layout();                                       // re-fits the document and seal, redraws their artwork
    if (tCut >= 0) G.P = sealPoint(T.IMPACT);       // sparks and flash follow the seal's new position
    if (applied['is-showcase']) measurePhone();
    if (!running && simT > 0) render(simT);   // a frozen preview frame: redraw it at the new size
  });

  document.addEventListener('keydown', function (e) {
    if (overlay.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') { // keep focus inside the dialog: close button ↔ Play Store link
      e.preventDefault();
      var items = [closeBtn, document.getElementById('dlPlay')].filter(Boolean);
      var i = items.indexOf(document.activeElement);
      items[(i + (e.shiftKey ? items.length - 1 : 1)) % items.length].focus();
    }
  });

  // frame timing, for checking smoothness in the browser console: __lxStats()
  window.__lxStats = function () {
    return { frames: stats.frames, avgMs: stats.frames ? +(stats.sum / stats.frames).toFixed(2) : 0, worstMs: +stats.worst.toFixed(2), scriptAvgMs: stats.frames ? +(stats.work / stats.frames).toFixed(2) : 0, scriptWorstMs: +stats.workWorst.toFixed(2),
      ceremonyAvgMs: stats.cer.n ? +(stats.cer.sum / stats.cer.n).toFixed(2) : 0, showcaseAvgMs: stats.show.n ? +(stats.show.sum / stats.show.n).toFixed(2) : 0, cutAt: +tCut.toFixed(3) };
  };

  // Preview hooks for screenshots: index.html?preview=launch  (live)  or  &t=2.8  (one frozen frame)
  if (/[?&]preview=launch\b/.test(location.search)) {
    var m = /[?&]t=([\d.]+)/.exec(location.search);
    open(m ? parseFloat(m[1]) : null);
  }
})();
