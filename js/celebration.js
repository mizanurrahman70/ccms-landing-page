/* =========================================================
   Launch experience — starts ONLY on button click.

   A holographic gateway of machined gold and emerald glass assembles at the
   centre of a dark stage, a scanning beam reveals the DNCRP logo on it, its
   iris of panels turns and parts over a tunnel of golden light, and the CCMS
   phone comes out of that light toward the viewer.

   Canvas, phone and sound cues all run on ONE clock (fixed 1/120 s steps,
   seeded randomness), so the impact can't drift from the picture and any
   frame can be reproduced with ?preview=launch&t=…

   Timeline (seconds after the overlay opens; every value lives in T below):
     0.00  near-black stage: drifting gold dust, soft volumetric light
     0.15  gold and emerald light gathers; the rings turn in 3D and lock by 1.5
     1.50  a horizontal beam reveals the DNCRP logo
     2.50  OPEN (.is-cut): the iris panels rotate apart over the light tunnel
     2.80  SHOW (.is-showcase): the phone is visible, small and deep in the light
     3.20  EMERGE: it reaches the foreground — soft bloom of sound, golden flash, fireworks
     4.15  the phone glides to its slot while the gateway dims away
     5.70  PRESENT (.is-present): the introduction appears beside the phone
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
  var rig = overlay.querySelector('.phone-rig');
  var rigLight = overlay.querySelector('.phone-light');
  var shots = Array.prototype.slice.call(overlay.querySelectorAll('.pm-slide'));
  var phScreen = overlay.querySelector('.pm-screen');
  var feats = Array.prototype.slice.call(overlay.querySelectorAll('.show-features li'));
  var ctx = stage.getContext('2d');
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function isReduced() { return !!(motionQuery && motionQuery.matches); }

  var SHOT_MS = 3400;
  var STAGES = ['is-ceremony', 'is-cut', 'is-showcase', 'is-present'];
  overlay.style.setProperty('--shot-ms', SHOT_MS + 'ms');

  /* Choreography, in seconds. All timing is here. */
  var T = {
    GATHER0: 0.15, GATHER1: 1.4,   // light particles converge on the rings
    RING0: 0.3, RING1: 1.5,        // the rings appear, turn in 3D and lock into one plane
    IRIS0: 0.75, IRIS1: 1.5,       // the central panels close, completing the gateway
    LOGO0: 1.5, LOGO1: 2.15,       // scanning beam reveals the DNCRP logo
    OPEN0: 2.5, OPEN1: 3.25,       // the panels rotate apart (.is-cut)
    LOGO_OUT0: 2.56, LOGO_OUT1: 2.92, // the logo recedes into the light
    SHOW: 2.8,                     // the phone is visible deep inside (.is-showcase)
    EMERGE: 3.2,                   // it reaches the foreground: impact + flash + fireworks
    GLIDE0: 4.15, GLIDE1: 5.6,     // it glides from the centre to its slot
    FADE0: 3.75, FADE1: 5.0,       // the gateway dims away behind it
    DUST0: 4.6,                    // the dust starts to thin out (gone by END)
    PRESENT: 5.7,                  // introduction content (.is-present)
    END: 5.9                       // drawing stops
  };
  var STEP = 1 / 120;
  var fw = window.LxFireworks || null;
  var live = false;   // false while rendering a frozen preview frame

  var SANS = '"Hind Siliguri", "Noto Sans Bengali", sans-serif';
  /* Colours are tuned for the forest theme; TC() moves one into the active theme
     (js/theme-core.js). themeColors() refreshes everything derived from them. */
  var TC = function (c) { return window.CCMSTheme ? window.CCMSTheme.canvasColor(c) : c; };
  var GOLD, PALE, MINT;
  function themeColors() { GOLD = TC('227,190,112'); PALE = TC('255,243,214'); MINT = TC('112,206,154'); }
  themeColors();

  /* ---------- App logo (CCMS) — falls back to the DNCRP logo ---------- */
  if (logoEl) {
    var appLogo = new Image();
    appLogo.onload = function () { logoEl.src = appLogo.src; logoEl.alt = 'CCMS অ্যাপের লোগো'; };
    appLogo.src = cfg.appLogo || 'assets/ccms-logo.png';
  }

  /* ---------- helpers ---------- */
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function frac(x) { return x - Math.floor(x); }
  function easeOutCubic(k) { return 1 - Math.pow(1 - k, 3); }
  function easeOutQuint(k) { return 1 - Math.pow(1 - k, 5); }
  function easeInOut(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function sineInOut(k) { return 0.5 - 0.5 * Math.cos(Math.PI * k); }
  function rgba(rgb, a) { return 'rgba(' + rgb + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }
  function mix(a, b, k) { return Math.round(lerp(a[0], b[0], k)) + ',' + Math.round(lerp(a[1], b[1], k)) + ',' + Math.round(lerp(a[2], b[2], k)); }

  // seeded random so every run (and every preview frame) is identical
  function makeRng(s) {
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h || w));
    return c;
  }
  // draw a square sprite centred on x,y
  function spr(c, img, x, y, half, alpha) {
    if (alpha <= 0.003) return;
    c.globalAlpha = Math.min(1, alpha);
    c.drawImage(img, x - half, y - half, half * 2, half * 2);
    c.globalAlpha = 1;
  }

  /* =========================================================
     Light sprites — size-independent, built once on first use
     ========================================================= */
  var FX = {};

  function glowSprite(size, rgb, power) {   // smooth falloff, no visible edge
    rgb = TC(rgb);
    var cv = makeCanvas(size), c = cv.getContext('2d'), h = size / 2, g = c.createRadialGradient(h, h, 0, h, h, h);
    for (var i = 0; i <= 12; i++) g.addColorStop(i / 12, rgba(rgb, Math.pow(1 - i / 12, power)));
    c.fillStyle = g; c.fillRect(0, 0, size, size);
    return cv;
  }

  // natural light shafts: smooth periodic noise around the circle
  function shaftSprite(size, seed, kMin, kMax, sharp, rgb, falloff) {
    rgb = TC(rgb);
    var N = 2048, tab = new Float32Array(N), r = makeRng(seed), i, j, lo = 1e9, hi = -1e9;
    for (j = 0; j < 26; j++) {
      var k = Math.round(lerp(kMin, kMax, j / 25)), ph = r() * TAU, w = 0.4 + r();
      for (i = 0; i < N; i++) tab[i] += w * Math.cos(k * i / N * TAU + ph);
    }
    for (i = 0; i < N; i++) { lo = Math.min(lo, tab[i]); hi = Math.max(hi, tab[i]); }
    for (i = 0; i < N; i++) tab[i] = Math.pow((tab[i] - lo) / (hi - lo), sharp);
    var cv = makeCanvas(size), c = cv.getContext('2d'), im = c.createImageData(size, size), d = im.data, h = size / 2, col = rgb.split(',');
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
      var dx = x + 0.5 - h, dy = y + 0.5 - h, rr = Math.sqrt(dx * dx + dy * dy) / h;
      if (rr >= 1) continue;
      var f = (Math.atan2(dy, dx) / TAU + 1) % 1 * N, a0 = f | 0, v = lerp(tab[a0 % N], tab[(a0 + 1) % N], f - a0), o = (y * size + x) * 4;
      d[o] = +col[0]; d[o + 1] = +col[1]; d[o + 2] = +col[2];
      d[o + 3] = 255 * v * falloff(rr) + r() * 0.9;   // a little dither keeps dark gradients from banding
    }
    c.putImageData(im, 0, 0);
    return cv;
  }

  // returns the sprites that still have to be made, one job each
  function fxJobs() {
    var jobs = [];
    function need(name, make) { if (!FX[name]) jobs.push(function () { if (!FX[name]) FX[name] = make(); }); }
    need('glows', function () {
      FX.gold = glowSprite(256, '240,196,110', 2.6);
      FX.pale = glowSprite(256, '255,246,222', 2.6);
      FX.mint = glowSprite(256, '58,160,108', 2.6);
      FX.dot = glowSprite(48, '255,232,176', 2.2);
      FX.dotMint = glowSprite(48, '130,222,170', 2.2);
      return true;
    });
    need('bokeh', function () {   // an out-of-focus mote: a soft flat disc
      var cv = makeCanvas(96), c = cv.getContext('2d'), g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
      g.addColorStop(0, rgba(GOLD, 0.5)); g.addColorStop(0.7, rgba(GOLD, 0.6)); g.addColorStop(0.86, rgba(GOLD, 0.3)); g.addColorStop(1, rgba(GOLD, 0));
      c.fillStyle = g; c.fillRect(0, 0, 96, 96);
      return cv;
    });
    need('shaftA', function () { return shaftSprite(512, 3, 3, 34, 3.2, '250,218,150', function (r) { return Math.pow(1 - r, 1.7); }); });
    need('shaftB', function () { return shaftSprite(512, 9, 4, 46, 3.6, '255,240,206', function (r) { return Math.pow(1 - r, 2.1); }); });
    need('fibre', function () { return shaftSprite(512, 21, 14, 190, 4.2, '255,222,150', function (r) { return Math.pow(Math.sin(Math.PI * Math.pow(r, 0.75)), 1.6); }); });
    need('grain', function () {   // fine static grain behind everything, so the near-black gradients stay smooth on projectors
      var gr = makeCanvas(128), gc = gr.getContext('2d'), im = gc.createImageData(128, 128), rr = makeRng(5);
      for (var i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = rr() * 255; im.data[i + 3] = 255; }
      gc.putImageData(im, 0, 0);
      overlay.style.setProperty('--lx-grain', 'url(' + gr.toDataURL() + ')');
      return true;
    });
    return jobs;
  }

  /* =========================================================
     Machined gold — lit per pixel, so the rings read as metal.
     The ring spans radii r0–r1 (1 = sprite radius); `ch` is its chamfer width.
     Returns the lit ring, its specular highlight on its own (turning that
     sprite makes the light travel round the metal) and a dark copy for the
     ring's side wall when it is seen at an angle.
     ========================================================= */
  var EDGE = 0.985;   // ring radius inside its sprite, leaves room for antialiasing
  var RAMP = [[0, 24, 15, 5], [0.22, 84, 56, 20], [0.45, 158, 116, 48], [0.68, 218, 176, 92], [0.86, 248, 222, 156], [1, 255, 249, 228]];
  var RAMP_LUT, SPEC;
  function buildLut() {
    var ramp = RAMP.map(function (r) { return [r[0]].concat(TC(r.slice(1).join(',')).split(',').map(Number)); });
    SPEC = TC('255,240,200').split(',').map(Number);
    var lut = new Uint8Array(257 * 3), i, n = 1;
    for (i = 0; i <= 256; i++) {
      while (i / 256 > RAMP[n][0]) n++;
      var a = ramp[n - 1], b = ramp[n], k = (i / 256 - a[0]) / (b[0] - a[0]);
      for (var c = 0; c < 3; c++) lut[i * 3 + c] = Math.round(lerp(a[c + 1], b[c + 1], k));
    }
    RAMP_LUT = lut;
  }
  buildLut();
  function metal(px, r0, r1, ch) {
    px = Math.round(px);
    var base = makeCanvas(px), spec = makeCanvas(px), side = makeCanvas(px);
    var bc = base.getContext('2d'), sc = spec.getContext('2d'), im = bc.createImageData(px, px), sm = sc.createImageData(px, px);
    var d = im.data, e = sm.data, h = px / 2, R = h * EDGE, outer = R * r1 + 1, inner = R * r0 - 1, r = makeRng(41), groove = new Float32Array(Math.ceil(h) + 2), x, y, i;
    for (i = 0; i < groove.length; i++) groove[i] = r() - 0.5;   // concentric brushing
    for (y = 0; y < px; y++) {
      var dy = y + 0.5 - h, ext = outer * outer - dy * dy;
      if (ext <= 0) continue;
      var xo = Math.sqrt(ext), hole = inner * inner - dy * dy, xi = hole > 0 ? Math.sqrt(hole) : 0;   // only visit pixels on the ring
      var x0 = Math.max(0, Math.floor(h - xo)), x1 = Math.min(px - 1, Math.ceil(h + xo)), skip0 = Math.ceil(h - xi), skip1 = Math.floor(h + xi) - 1;
      for (x = x0; x <= x1; x++) {
        if (xi && x === skip0 && skip1 > skip0) x = skip1;
        var dx = x + 0.5 - h, dist = Math.sqrt(dx * dx + dy * dy), rr = dist / R;
        var cover = clamp(Math.min(rr - r0, r1 - rr) * R + 0.5, 0, 1);
        if (cover <= 0) continue;
        var u = clamp((rr - r0) / (r1 - r0), 0, 1), cx = dx / dist, cy = dy / dist, v, o = (y * px + x) * 4, edge = u < ch || u > 1 - ch;
        if (edge) {            // polished chamfers catch the key light (upper left) and a soft fill
          var s = u < ch ? -0.72 : 0.72, nz = 0.694, f = Math.max(0, 0.62 * cx * s + 0.5 * cy * s + 0.6 * nz);
          v = 0.1 + 1.05 * Math.pow(Math.max(0, -0.5 * cx * s - 0.66 * cy * s + 0.56 * nz), 2.4) + 0.4 * f * f * f * f;
        } else {               // brushed face: anisotropic highlights fan out from the centre
          var c1 = Math.abs(cx * 0.62 + cy * 0.785), c2 = Math.abs(cx * 0.94 - cy * 0.34);
          v = 0.17 + 0.2 * c1 * c1 + 0.48 * Math.pow(c1, 16) + 0.22 * Math.pow(c2, 34);
          v *= 1 + groove[dist | 0] * 0.16 + (u - 0.5) * 0.12;
        }
        var li = (clamp(v, 0, 1) * 256 | 0) * 3, a = 255 * cover;
        d[o] = RAMP_LUT[li]; d[o + 1] = RAMP_LUT[li + 1]; d[o + 2] = RAMP_LUT[li + 2]; d[o + 3] = a;
        var sp = cx > 0 ? Math.pow(cx, 70) : 0.55 * Math.pow(-cx, 40);
        if (sp > 0.004) { e[o] = SPEC[0]; e[o + 1] = SPEC[1]; e[o + 2] = SPEC[2]; e[o + 3] = a * sp * (edge ? 1 : 0.62); }
      }
    }
    bc.putImageData(im, 0, 0); sc.putImageData(sm, 0, 0);
    var dc = side.getContext('2d');
    dc.drawImage(base, 0, 0); dc.globalCompositeOperation = 'source-atop'; dc.fillStyle = rgba(TC('22,13,3'), 0.7); dc.fillRect(0, 0, px, px);
    return { base: base, spec: spec, side: side };
  }

  /* ---------- Layout ---------- */
  var W = 0, H = 0, DPR = 1, G = null, ART = null;
  var gateCv = makeCanvas(1), gx = gateCv.getContext('2d');        // the gateway, composed on its own layer
  var refCv = makeCanvas(1), rx = refCv.getContext('2d');          // its reflection in the floor
  var bloomA = makeCanvas(1), bloomB = makeCanvas(1);              // reduced copies for the bloom
  var PIXELS = 3.4e6;                                              // canvas budget: keeps 4K and phones smooth

  function sizeUp(w, h) {
    W = w; H = h;
    DPR = Math.min(window.devicePixelRatio || 1, 2, Math.max(0.75, Math.sqrt(PIXELS / Math.max(1, W * H)))) * (quality ? 1 : 0.7);
    var R = clamp(Math.min(W * 0.4, H * 0.315), 70, 360);
    G = {
      R: R, S: R / 250,
      C: { x: W / 2, y: H / 2 },   // the phone comes out of this point (measurePhone uses it too)
      D: R * 0.765,                // the opening
      L: R * 0.5,                  // the logo
      half: R * 1.2                // half-size of the gateway layer
    };
  }

  // The lit artwork takes a few dozen milliseconds. It is built in small jobs, so it can be
  // prepared while the landing page is idle; layout() finishes whatever is still missing.
  // A resize reuses it unless the size really changed.
  function artJobs() {
    var px = clamp(Math.round(G.R * 2 * DPR), 320, 1200), jobs = fxJobs(), art;
    if (ART && (!quality || Math.abs(ART.px / px - 1) <= 0.15)) art = ART; else art = { px: px };
    function need(name, make) { if (!art[name]) jobs.push(function () { if (!art[name]) art[name] = make(); }); }
    need('bezel', function () { return metal(px, 0.928, 1, 0.2); });
    need('segs', function () { return metal(px * 0.86, 0.93, 0.998, 0.16); });
    need('lip', function () { return metal(px * 0.8, 0.955, 0.998, 0.3); });
    need('rim', function () { return metal(px * 0.58, 0.915, 0.998, 0.24); });
    need('flat', function () { buildTicks(px); buildLogo(px); return true; });
    ART = art;
    return jobs;
  }

  function layout() {
    sizeUp(overlay.clientWidth, overlay.clientHeight);
    stage.width = Math.round(W * DPR); stage.height = Math.round(H * DPR);
    gateCv.width = gateCv.height = Math.round(G.half * 2 * DPR);
    refCv.width = Math.round(G.half * DPR); refCv.height = Math.round(G.R * 0.42 * DPR);
    bloomA.width = bloomA.height = Math.max(1, gateCv.width >> 2);
    bloomB.width = bloomB.height = Math.max(1, gateCv.width >> 3);
    artJobs().forEach(function (job) { job(); });
  }

  function prewarm() {
    if (isReduced() || !overlay.hidden) return;
    sizeUp(window.innerWidth, window.innerHeight);
    var jobs = artJobs(), idle = window.requestIdleCallback || function (f) { return setTimeout(f, 60); };
    if (fw && fw.prepare) jobs.push(fw.prepare);
    (function next() {
      if (!overlay.hidden) return;   // already launched: layout() has done the rest
      var job = jobs.shift();
      if (job) idle(function () { job(); next(); });
    })();
  }

  /* ---------- Vector artwork on sprites ---------- */
  var tickCv = makeCanvas(1), logoCv = makeCanvas(1);
  var logoImg = new Image(), logoOk = false;
  logoImg.onload = function () { logoOk = true; refreshArt(); };
  logoImg.src = 'assets/logo.png';

  // web fonts may arrive after the first layout: redraw a frozen frame with them
  if (document.fonts && document.fonts.load) document.fonts.load('600 20px "Hind Siliguri"').then(refreshArt, function () {});

  function refreshArt() {
    if (!ART || !ART.flat) return;
    buildLogo(ART.px);
    if (!running && simT > 0 && !overlay.hidden) render(simT);   // frozen preview frame
  }

  function buildTicks(px) {   // fine graduation marks, like an instrument dial
    tickCv.width = tickCv.height = px;
    var c = tickCv.getContext('2d'), h = px / 2;
    c.translate(h, h);
    for (var i = 0; i < 180; i++) {
      var a = i * TAU / 180, big = i % 15 === 0, mid = i % 5 === 0, r0 = big ? 0.876 : mid ? 0.892 : 0.902;
      c.strokeStyle = rgba(big ? PALE : GOLD, big ? 0.95 : mid ? 0.7 : 0.4);
      c.lineWidth = h * (big ? 0.0065 : 0.003);
      c.beginPath(); c.moveTo(Math.cos(a) * h * r0, Math.sin(a) * h * r0); c.lineTo(Math.cos(a) * h * 0.916, Math.sin(a) * h * 0.916); c.stroke();
    }
  }

  // the original logo, unaltered and in proportion, on a white disc
  function buildLogo(px) {
    var s = Math.round(px * 0.5);
    logoCv.width = logoCv.height = s;
    var c = logoCv.getContext('2d'), h = s / 2;
    c.translate(h, h);
    c.beginPath(); c.arc(0, 0, h - 1, 0, TAU); c.clip();
    c.fillStyle = '#fff'; c.fillRect(-h, -h, s, s);
    if (logoOk) {
      var w = s * 0.9, ih = w * logoImg.naturalHeight / logoImg.naturalWidth;
      c.imageSmoothingQuality = 'high';
      c.drawImage(logoImg, -w / 2, -ih / 2, w, ih);
    } else {   // only if the image can't load
      c.fillStyle = '#1C6B3F'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '700 ' + s * 0.2 + 'px ' + SANS; c.fillText('DNCRP', 0, 0);
    }
  }

  /* =========================================================
     The gateway. Everything below is a pure function of time.
     ========================================================= */
  function openAt(t) { return sineInOut(seg(t, T.OPEN0, T.OPEN1)); }

  // a slow drift of the camera; parts at different depths shift against each other
  function sway(t, z) {
    return { x: z * G.R * 0.11 * Math.sin(t * 1.15 + 0.5), y: z * G.R * 0.07 * Math.sin(t * 0.9 + 1.9) };
  }

  // run `draw` in the plane of a ring tilted by `phi` about an in-plane axis
  function tilted(c, axis, phi, z, t, draw) {
    var o = sway(t, z);
    c.save();
    c.translate(o.x, o.y); c.rotate(axis); c.scale(1, Math.max(0.03, Math.abs(Math.cos(phi)))); c.rotate(-axis);
    draw();
    c.restore();
  }
  function lockK(t, lag) { return 1 - easeOutQuint(seg(t, T.RING0 + lag, T.RING1)); }

  // one metal ring: side wall, lit face, travelling highlight
  function metalRing(t, m, rad, a, axis, phi, z, turn, glow) {
    if (a <= 0.003) return;
    var half = rad / EDGE, depth = G.R * 0.075 * Math.sin(phi) + G.R * 0.012, n = Math.ceil(clamp(Math.abs(depth) / 3, 1, 6));
    var nx = -Math.sin(axis), ny = Math.cos(axis);
    for (var i = n; i > 0; i--) {
      (function (k) {
        gx.save(); gx.translate(nx * depth * k, ny * depth * k);
        tilted(gx, axis, phi, z, t, function () { spr(gx, m.side, 0, 0, half, a); });
        gx.restore();
      })(i / n);
    }
    tilted(gx, axis, phi, z, t, function () {
      spr(gx, m.base, 0, 0, half, a);
      gx.globalCompositeOperation = 'lighter';
      gx.rotate(turn); spr(gx, m.spec, 0, 0, half, a * glow);
      gx.globalCompositeOperation = 'source-over';
    });
  }

  // ---- iris: nine panels whose edges are arcs of equal circles, like a camera shutter ----
  var BLADES = 9;
  function drawIris(open, turn, a, warm) {
    var D = G.D, S = G.S, N = BLADES, rho = D * 1.15, h = rho - D * open, i, cs = Math.cos(Math.PI / N);
    var pr = -h * cs + Math.sqrt(Math.max(0, h * h * cs * cs - h * h + rho * rho));   // corner of the opening
    if (pr >= D * 0.995 || a <= 0.003) return;
    var beta = Math.acos(clamp((D * D + h * h - rho * rho) / (2 * D * h), -1, 1));
    gx.save(); gx.globalAlpha = a; gx.lineJoin = 'round';
    for (i = 0; i < N; i++) {
      var f0 = turn + i * TAU / N, f1 = f0 + TAU / N, mid = f0 + Math.PI + Math.PI / N;
      var ax = Math.cos(f0) * h, ay = Math.sin(f0) * h, bx = Math.cos(f1) * h, by = Math.sin(f1) * h;
      var px = Math.cos(mid) * pr, py = Math.sin(mid) * pr, q0 = f0 - beta, q1 = f1 - beta;
      var a0 = Math.atan2(py - ay, px - ax), a1 = Math.atan2(Math.sin(q0) * D - ay, Math.cos(q0) * D - ax);
      var b1 = Math.atan2(Math.sin(q1) * D - by, Math.cos(q1) * D - bx), b0 = Math.atan2(py - by, px - bx);
      gx.save();
      gx.beginPath();
      gx.arc(ax, ay, rho, a0, a1, false); gx.arc(0, 0, D, q0, q1, false); gx.arc(bx, by, rho, b1, b0, true);
      gx.closePath();
      // emerald-anodised metal; each panel catches the key light at its own angle
      var dir = q0 + Math.PI / N, lit = Math.pow(0.5 + 0.5 * Math.cos(dir + 2.2), 1.6), ox = Math.cos(dir - 1.1) * D * 0.5, oy = Math.sin(dir - 1.1) * D * 0.5;
      var mx = Math.cos(dir) * D * 0.6, my = Math.sin(dir) * D * 0.6, g = gx.createLinearGradient(mx - ox, my - oy, mx + ox, my + oy);
      g.addColorStop(0, 'rgb(' + TC(mix([4, 18, 12], [13, 50, 34], lit)) + ')');
      g.addColorStop(0.55, 'rgb(' + TC(mix([9, 36, 25], [34, 98, 68], lit)) + ')');
      g.addColorStop(1, 'rgb(' + TC(mix([5, 22, 15], [16, 58, 40], lit)) + ')');
      gx.fillStyle = g; gx.fill(); gx.clip();
      // soft shadow from the panel lying over this one
      gx.strokeStyle = rgba(TC('0,6,3'), 0.2);
      [22, 14, 7].forEach(function (w) { gx.lineWidth = w * S; gx.beginPath(); gx.arc(bx, by, rho, b0, b1, false); gx.stroke(); });
      // engraved inlay lines that follow the edge, then the gold edge itself
      gx.lineWidth = Math.max(0.6, 0.9 * S);
      gx.strokeStyle = rgba(GOLD, 0.2 + 0.12 * lit); gx.beginPath(); gx.arc(ax, ay, rho + 11 * S, a0 - 0.5, a1 + 0.3, false); gx.stroke();
      gx.strokeStyle = rgba(MINT, 0.13); gx.beginPath(); gx.arc(ax, ay, rho + 17 * S, a0 - 0.5, a1 + 0.3, false); gx.stroke();
      gx.lineWidth = Math.max(1.4, 3.6 * S);
      gx.strokeStyle = 'rgb(' + TC(mix([112, 78, 30], [255, 226, 158], clamp(0.2 + 0.7 * lit + warm * 0.5, 0, 1))) + ')';
      gx.beginPath(); gx.arc(ax, ay, rho, a0, a1, false); gx.stroke();
      gx.restore();
    }
    gx.restore();
  }

  // ---- the tunnel of golden light behind the panels ----
  function drawTunnel(t, k) {
    var D = G.D, S = G.S, i, p, lift = Math.sqrt(k), boost = seg(t, T.SHOW, T.EMERGE);
    gx.save();
    gx.beginPath(); gx.arc(0, 0, D, 0, TAU); gx.clip();
    var g = gx.createRadialGradient(0, 0, 0, 0, 0, D);
    g.addColorStop(0, TC('#FFF3D0')); g.addColorStop(0.16, TC('#F3CC7C')); g.addColorStop(0.4, TC('#A5732A')); g.addColorStop(0.72, TC('#3C2A10')); g.addColorStop(1, TC('#0A140C'));
    gx.globalAlpha = lift; gx.fillStyle = g; gx.fillRect(-D, -D, D * 2, D * 2); gx.globalAlpha = 1;
    gx.globalCompositeOperation = 'lighter';
    // light-streaked walls: layers of the same texture growing past the viewer in an endless loop
    for (i = 0; i < 4; i++) {
      p = frac(t * 0.62 + i / 4);
      gx.save(); gx.rotate(i * 1.7 + t * 0.12);
      spr(gx, FX.fibre, 0, 0, D * 0.2 * Math.pow(9, p), lift * 0.85 * Math.sin(Math.PI * p));
      gx.restore();
    }
    // structural ribs receding in true perspective
    for (i = 0; i < 6; i++) {
      var z = i + 1 - frac(t * 1.1), r = D / (0.72 + z * 0.62);
      gx.strokeStyle = rgba(TC('255,226,160'), lift * 0.34 / (0.6 + z * 0.4)); gx.lineWidth = Math.max(0.6, 5 * S / (0.7 + z));
      gx.beginPath(); gx.arc(0, 0, r, 0, TAU); gx.stroke();
    }
    spr(gx, FX.gold, 0, 0, D * (0.7 + 0.5 * boost), 0.9 * lift);
    spr(gx, FX.pale, 0, 0, D * (0.34 + 0.5 * boost), lift);
    gx.restore();
  }

  // ---- the DNCRP logo, revealed by a horizontal scanning beam ----
  function drawLogo(t) {
    var k = sineInOut(seg(t, T.LOGO0, T.LOGO1)), out = seg(t, T.LOGO_OUT0, T.LOGO_OUT1);
    if (k <= 0 || out >= 1) return;
    var L = G.L, S = G.S, half = L * 1.1, y = -half + 2 * half * k, a = 1 - easeInOut(out), o = sway(t, 0.5);
    gx.save();
    gx.translate(o.x, o.y);
    var sc = 1 - 0.5 * out * out; gx.scale(sc, sc);   // recedes evenly: never stretched
    // golden glow behind the medallion, strongest just after the reveal
    var glow = 0.34 * k + 0.4 * Math.exp(-Math.pow((t - T.LOGO1 - 0.12) / 0.2, 2)) + 0.9 * seg(t, T.OPEN0, T.OPEN0 + 0.2);
    gx.globalCompositeOperation = 'lighter'; spr(gx, FX.gold, 0, 0, L * 2.05, glow * a); gx.globalCompositeOperation = 'source-over';
    gx.save();
    gx.beginPath(); gx.rect(-half * 1.3, -half * 1.3, half * 2.6, y + half * 1.3); gx.clip();
    gx.save(); gx.globalAlpha = 0.5 * a; gx.fillStyle = TC('#020A06');   // contact shadow on the panels
    for (var i = 0; i < 4; i++) { gx.globalAlpha = 0.16 * a; gx.beginPath(); gx.arc(3 * S, 7 * S, L * (1.1 + i * 0.022), 0, TAU); gx.fill(); }
    gx.restore();
    spr(gx, logoCv, 0, 0, L, a);
    spr(gx, ART.rim.base, 0, 0, half / EDGE, a);
    gx.globalCompositeOperation = 'lighter';
    gx.save(); gx.rotate(-2.2 + t * 1.1); spr(gx, ART.rim.spec, 0, 0, half / EDGE, a * 0.9); gx.restore();
    // freshly revealed surface is still warm from the beam
    if (k < 1) {
      var wg = gx.createLinearGradient(0, y - L * 0.5, 0, y);
      wg.addColorStop(0, rgba(GOLD, 0)); wg.addColorStop(1, rgba(GOLD, 0.5));
      gx.beginPath(); gx.arc(0, 0, L, 0, TAU); gx.clip(); gx.fillStyle = wg; gx.fillRect(-L, y - L * 0.5, L * 2, L * 0.5);
    }
    gx.restore();
    if (k < 1) {   // the beam: a thin hot core inside a wide soft streak
      var b = Math.sin(Math.PI * clamp(k * 1.04, 0, 1)), bw = G.D * 0.98;
      gx.globalCompositeOperation = 'lighter'; b = Math.pow(b, 0.4);
      [[0.075, 0.5, FX.gold], [0.022, 0.95, FX.pale], [0.008, 1, FX.pale]].forEach(function (s) {
        gx.globalAlpha = s[1] * b; gx.drawImage(s[2], -bw, y - G.R * s[0], bw * 2, G.R * s[0] * 2);
      });
    }
    gx.restore();
  }

  function drawGate(t) {
    var R = G.R, S = G.S, i, k = gateCv.width / (G.half * 2), a = seg(t, T.RING0, T.RING0 + 0.6), open = openAt(t);
    gx.setTransform(1, 0, 0, 1, 0, 0); gx.globalCompositeOperation = 'source-over'; gx.globalAlpha = 1;
    gx.clearRect(0, 0, gateCv.width, gateCv.height);
    if (a <= 0) return;
    gx.setTransform(k, 0, 0, k, gateCv.width / 2, gateCv.height / 2);
    var l1 = lockK(t, 0), l2 = lockK(t, 0.08), l3 = lockK(t, 0.16);
    var spin = 0.1 * t + 1.5 * Math.pow(seg(t, T.OPEN0 - 0.35, T.OPEN1 + 0.5), 2), power = seg(t, T.LOGO1, T.OPEN1);

    // dark glass body behind the rings, then the opening
    tilted(gx, -0.6, 0.95 * l3, -0.35, t, function () {
      var g = gx.createRadialGradient(0, 0, G.D * 0.94, 0, 0, R * 0.95);
      g.addColorStop(0, rgba(TC('2,10,7'), 0.96 * a)); g.addColorStop(0.5, rgba(TC('8,34,24'), 0.94 * a)); g.addColorStop(1, rgba(TC('3,14,10'), 0.96 * a));
      gx.fillStyle = g; gx.beginPath(); gx.arc(0, 0, R * 0.95, 0, TAU); if (t >= T.OPEN0) gx.arc(0, 0, G.D, 0, TAU, true); gx.fill();
      if (t >= T.OPEN0) drawTunnel(t, open);
      var close = 1 - easeInOut(seg(t, T.IRIS0, T.IRIS1)), ap = t >= T.OPEN0 ? open : close;
      drawIris(Math.min(ap, 0.995), 0.35 + 1.15 * ap, seg(t, T.IRIS0 - 0.1, T.IRIS0 + 0.3), seg(t, T.OPEN0, T.OPEN0 + 0.25));
    });
    drawLogo(t);

    metalRing(t, ART.lip, R * 0.79, a, -0.6, 0.95 * l3, -0.3, 1.9 - t * 0.8, 0.7 + 0.3 * power);

    // segmented ring: the metal stays lit from one side while the gaps rotate across it
    metalRing(t, ART.segs, R * 0.862, a, 1.35, -1.25 * l2, 0, -0.7 + t * 0.9, 0.7 + 0.3 * power);
    tilted(gx, 1.35, -1.25 * l2, 0, t, function () {
      gx.rotate(-spin * 1.5);
      gx.globalAlpha = a; gx.lineWidth = R * 0.066; gx.strokeStyle = TC('#04120C'); gx.beginPath();
      for (i = 0; i < 6; i++) { var g0 = i * TAU / 6, gw = i % 2 ? 0.05 : 0.2; gx.moveTo(Math.cos(g0) * R * 0.831, Math.sin(g0) * R * 0.831); gx.arc(0, 0, R * 0.831, g0, g0 + gw); }
      gx.stroke();
      // data points inside the wide gaps, switching on and off in a running pattern
      for (i = 0; i < 18; i++) {
        var da = ((i / 6 | 0) * 2) * TAU / 6 + 0.033 + (i % 6) * 0.027, on = frac(Math.sin((i * 7 + Math.floor(t * 5 + i * 0.37)) * 12.9898) * 43758.5453) > 0.45;
        gx.fillStyle = rgba(on ? TC('150,236,188') : MINT, (on ? 0.95 : 0.25) * a);
        gx.beginPath(); gx.arc(Math.cos(da) * R * 0.831, Math.sin(da) * R * 0.831, R * 0.0062, 0, TAU); gx.fill();
      }
      gx.globalAlpha = 1;
    });

    // graduation ring
    tilted(gx, 0.3, 1.1 * l1, 0.1, t, function () { gx.rotate(spin); spr(gx, tickCv, 0, 0, R, a * (0.75 + 0.25 * power)); });
    metalRing(t, ART.bezel, R, a, 0.3, 1.1 * l1, 0.3, -2.2 + t * 0.75, 0.8 + 0.3 * power);

    // a fine outer orbit carrying data points
    var oa = seg(t, 1.0, 1.6);
    if (oa > 0) tilted(gx, 0.3, 1.1 * l1, 0.55, t, function () {
      gx.globalCompositeOperation = 'lighter'; gx.rotate(-spin * 0.8);
      gx.lineWidth = Math.max(0.6, S); gx.strokeStyle = rgba(GOLD, 0.32 * oa);
      for (i = 0; i < 3; i++) { gx.beginPath(); gx.arc(0, 0, R * 1.075, i * TAU / 3, i * TAU / 3 + 1.75 * easeOutCubic(oa)); gx.stroke(); }
      for (i = 0; i < 9; i++) {
        var pa = (i / 3 | 0) * TAU / 3 + 0.25 + (i % 3) * 0.55;
        spr(gx, i % 3 === 1 ? FX.dotMint : FX.dot, Math.cos(pa) * R * 1.075, Math.sin(pa) * R * 1.075, R * 0.026, oa);
      }
    });
    gx.setTransform(1, 0, 0, 1, 0, 0); gx.globalCompositeOperation = 'source-over';
  }

  /* =========================================================
     The stage around it
     ========================================================= */
  // dust in real depth: far motes are pinpoints, near ones drift past out of focus
  var DUST = (function () {
    var r = makeRng(77), out = [];
    for (var i = 0; i < 120; i++) out.push({ x: r() * 2 - 1, y: r() * 2 - 1, z: r(), v: 0.018 + r() * 0.03, ph: r() * TAU, mint: r() < 0.16, a: 0.35 + r() * 0.65 });
    return out;
  })();

  function drawDust(t) {
    var a = seg(t, 0, 0.8) * (1 - seg(t, T.DUST0, T.END)), n = quality ? (W < 700 ? 70 : DUST.length) : 45, span = Math.max(W, H) * 0.62;
    if (a <= 0.003) return;
    var rush = 0.5 * Math.pow(seg(t, T.OPEN0, T.EMERGE + 0.9), 2);   // drawn toward the viewer as the gateway opens
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < n; i++) {
      var d = DUST[i], z = frac(d.z - t * d.v - rush * 0.5), f = 1 / (0.35 + z * 1.5), fade = Math.min(1, z * 6, (1 - z) * 5);
      var x = G.C.x + (d.x + 0.02 * Math.sin(t * 0.7 + d.ph)) * span * f, y = G.C.y + (d.y - t * 0.012 + 0.02 * Math.cos(t * 0.6 + d.ph)) * span * f;
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
      var tw = 0.65 + 0.35 * Math.sin(t * 1.7 + d.ph), near = z < 0.22;
      if (near) spr(ctx, FX.bokeh, x, y, (5 + 13 * (0.22 - z) / 0.22) * Math.max(0.8, G.S), a * d.a * fade * 0.22);
      else spr(ctx, d.mint ? FX.dotMint : FX.dot, x, y, 1.6 + 2.6 * f, a * d.a * fade * tw * 0.85);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // gold and emerald light that converges on the rings and becomes them
  var MOTES = (function () {
    var r = makeRng(31), out = [], radii = [0.965, 0.965, 0.965, 0.9, 0.83, 0.77];
    for (var i = 0; i < 260; i++) {
      out.push({ a: r() * TAU, r0: 1.5 + r() * 1.9, rt: radii[(r() * 6) | 0] + (r() - 0.5) * 0.03, d: r() * 0.5, dur: 0.6 + r() * 0.25,
        spin: 0.9 + r() * 0.9, lift: (r() - 0.5) * 0.9, mint: r() < 0.3, w: 0.6 + r() * 0.9 });
    }
    return out;
  })();
  function motePos(m, t) {
    var k = easeInOut(seg(t, T.GATHER0 + m.d, T.GATHER0 + m.d + m.dur)), rad = G.R * lerp(m.r0, m.rt, k), ang = m.a - m.spin * (1 - k) + 0.12 * t;
    return { x: Math.cos(ang) * rad, y: Math.sin(ang) * rad * lerp(0.72, 1, k) + m.lift * G.R * (1 - k) };
  }
  function drawMotes(t) {
    if (t < T.GATHER0 || t > T.GATHER1 + 0.5) return;
    ctx.save(); ctx.translate(G.C.x, G.C.y);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0, n = quality ? MOTES.length : 130; i < n; i++) {
      var m = MOTES[i], end = T.GATHER0 + m.d + m.dur, a = seg(t, T.GATHER0 + m.d, T.GATHER0 + m.d + 0.25) * (1 - seg(t, end, end + 0.35));
      if (a <= 0.01) continue;
      for (var j = quality ? 4 : 1; j >= 0; j--) {   // a soft tapering tail
        var p = motePos(m, t - j * 0.009), f = 1 - j / 5;
        spr(ctx, m.mint ? FX.dotMint : FX.dot, p.x, p.y, (2 + m.w * 3) * Math.max(0.8, G.S) * (0.4 + 0.6 * f), a * f * f);
      }
    }
    ctx.restore();
  }

  // soft shafts falling from above the stage
  function drawVolume(t, fade) {
    var a = sineInOut(seg(t, 0, 1.3)) * fade, s = Math.max(H * 1.25, W * 0.62);
    ctx.globalCompositeOperation = 'lighter';
    [[FX.shaftA, 0.05, 0.22], [FX.shaftB, -0.07, 0.13]].forEach(function (v, i) {
      ctx.save(); ctx.translate(G.C.x, -H * 0.22); ctx.rotate(1.9 * i + 0.12 * Math.sin(t * 0.35 + i) + t * v[1]);
      spr(ctx, v[0], 0, 0, s, a * v[2]); ctx.restore();
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawReflection(t, sc) {   // polished floor: the gateway mirrored, fading with distance
    var R = G.R, w = refCv.width, h = refCv.height, r = gateCv.width / (G.half * 2), src = R * 0.46;
    rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, w, h);
    rx.translate(0, h); rx.scale(1, -1);
    rx.drawImage(gateCv, 0, (G.half + R * 1.12 - src) * r, gateCv.width, src * r, 0, 0, w, h);
    rx.setTransform(1, 0, 0, 1, 0, 0);
    var g = rx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(0.45, 'rgba(0,0,0,.14)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    rx.globalCompositeOperation = 'destination-in'; rx.fillStyle = g; rx.fillRect(0, 0, w, h);
    ctx.drawImage(refCv, -G.half * sc, R * 1.12 * sc, G.half * 2 * sc, R * 0.42 * sc);
  }

  // bloom: a reduced copy multiplied by itself keeps only the brightest metal and light
  function drawBloom(t, a) {
    var A = bloomA.getContext('2d'), B = bloomB.getContext('2d'), n = bloomA.width, m = bloomB.width, h = G.half;
    A.globalCompositeOperation = 'copy'; A.drawImage(gateCv, 0, 0, n, n);
    A.globalCompositeOperation = 'multiply'; A.drawImage(bloomA, 0, 0);
    var lo = 1 - seg(t, T.LOGO_OUT0, T.LOGO_OUT1);
    if (t > T.LOGO0 && lo > 0) {   // the logo itself must stay crisp and true in colour: no bloom from it
      var o = sway(t, 0.5), u = n / (h * 2);
      A.globalCompositeOperation = 'destination-out'; A.fillStyle = 'rgba(0,0,0,' + lo.toFixed(3) + ')';
      A.beginPath(); A.arc(n / 2 + o.x * u, n / 2 + o.y * u, G.L * 1.02 * u, 0, TAU); A.fill();
    }
    B.globalCompositeOperation = 'copy'; B.drawImage(bloomA, 0, 0, m, m);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a * 0.3; ctx.drawImage(bloomA, -h, -h, h * 2, h * 2);
    ctx.globalAlpha = a * 0.34; ctx.drawImage(bloomB, -h * 1.025, -h * 1.025, h * 2.05, h * 2.05);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  function drawCaption(t) {   // the office's name under its logo, held only while the logo is shown
    var a = sineInOut(seg(t, T.LOGO0 + 0.3, T.LOGO1 + 0.1)) * (1 - seg(t, T.OPEN0 + 0.05, T.OPEN0 + 0.35)), name = cfg.office && cfg.office.name;
    if (a <= 0.003 || !name) return;
    var size = clamp(G.R * 0.092, 14, 28), max = W * 0.88;
    ctx.font = '600 ' + size + 'px ' + SANS; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var w = ctx.measureText(name).width;
    if (w > max) ctx.font = '600 ' + size * max / w + 'px ' + SANS;
    ctx.fillStyle = rgba(TC('247,228,184'), a);
    ctx.fillText(name, G.C.x, Math.min(H - size * 1.2, G.C.y + G.R * 1.33) + (1 - a) * 6);
  }

  /* ---------- Emergence: flash, one soft shockwave, embers ---------- */
  var EMBERS = (function () {
    var r = makeRng(9), out = [];
    for (var i = 0; i < 54; i++) out.push({ a: r() * TAU, v: 0.5 + r() * 1.5, life: 0.9 + r() * 1.1, s: 1.6 + r() * 2.6, up: 0.1 + r() * 0.25 });
    return out;
  })();

  function drawEmergence(t) {
    var R = G.R, C = G.C, k = t - T.EMERGE, i;
    ctx.globalCompositeOperation = 'lighter';
    // light streaming past the phone while it rushes forward (motion impression)
    var rush = Math.exp(-Math.pow((t - T.EMERGE) / 0.16, 2));
    if (rush > 0.01) {
      var p = phoneAt(t);
      for (i = 5; i > 0; i--) {   // zoom-blur echoes just outside the phone's edges
        var f = phoneAt(t + 0.011 * i).s / p.s, w = PH.w * p.s * Math.max(1, f) + i * 3, h = PH.h * p.s * Math.max(1, f) + i * 3, r = w * 0.17;
        ctx.fillStyle = rgba(TC('255,238,204'), 0.07 * rush);
        ctx.beginPath(); roundRect(ctx, C.x - w / 2, C.y - h / 2, w, h, r); ctx.fill();
      }
    }
    if (k >= 0) {
      var a = k < 0.05 ? k / 0.05 : Math.exp(-(k - 0.05) * 4.2), big = Math.max(W, H);
      spr(ctx, FX.gold, C.x, C.y, big * 0.95, 0.42 * a);
      spr(ctx, FX.pale, C.x, C.y, big * 0.55, 0.6 * a);
      ctx.globalAlpha = 0.75 * a; ctx.drawImage(FX.pale, C.x - W * 0.75, C.y - R * 0.05, W * 1.5, R * 0.1); ctx.globalAlpha = 1;   // anamorphic streak
      var q = seg(k, 0, 1.1);
      if (q < 1) {
        var rad = R * (1.05 + 2.1 * easeOutCubic(q));
        for (i = 0; i < 3; i++) {
          ctx.strokeStyle = rgba(TC('246,212,140'), 0.2 * Math.pow(1 - q, 2)); ctx.lineWidth = R * [0.16, 0.07, 0.012][i] * (1 - q * 0.6);
          ctx.beginPath(); ctx.arc(C.x, C.y, rad, 0, TAU); ctx.stroke();
        }
      }
      for (i = 0; i < EMBERS.length; i++) {
        var e = EMBERS[i], m = k / e.life;
        if (m >= 1) continue;
        var d = R * (0.8 + e.v * (1 - Math.exp(-k * 2.6)));
        spr(ctx, FX.dot, C.x + Math.cos(e.a) * d, C.y + Math.sin(e.a) * d - R * e.up * k * 0.4, e.s * Math.max(0.9, G.S) * 1.6, Math.pow(1 - m, 1.5) * Math.min(1, k * 12));
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function roundRect(c, x, y, w, h, r) {
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function render(t) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    var fade = 1 - sineInOut(seg(t, T.FADE0, T.FADE1)), open = openAt(t), C = G.C, R = G.R;
    var k = t - T.EMERGE;
    if (k >= 0 && k < 0.5) {   // the impact is felt, not seen: a ~3 px nudge
      var amp = 3 * Math.exp(-k * 11); ctx.translate(amp * Math.sin(k * 70), amp * 0.8 * Math.cos(k * 58));
    }
    if (fade > 0.002) {
      drawVolume(t, fade);
      // camera: a slow push-in, then through the gateway as the phone comes out
      var sc = 0.94 + 0.06 * sineInOut(seg(t, 0, T.OPEN0)) + 0.06 * open + 0.3 * easeOutCubic(seg(t, T.EMERGE - 0.1, T.FADE1));
      var ga = seg(t, 0.2, 1.4);
      drawGate(t);
      ctx.save(); ctx.translate(C.x, C.y);
      ctx.globalCompositeOperation = 'lighter';
      spr(ctx, FX.mint, 0, 0, R * 2.3, (0.3 * ga + 0.1 * open) * fade);       // light the gateway casts on the air
      spr(ctx, FX.gold, 0, 0, R * 2.1, (0.1 * ga + 0.4 * open) * fade);
      ctx.globalAlpha = (0.2 * ga + 0.5 * open) * fade;                       // and on the floor
      ctx.drawImage(FX.gold, -R * 1.7, R * 1.12 * sc - R * 0.2, R * 3.4, R * 0.4);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = fade;
      if (quality) drawReflection(t, sc);
      ctx.globalAlpha = fade;
      ctx.save(); ctx.scale(sc, sc);
      ctx.drawImage(gateCv, -G.half, -G.half, G.half * 2, G.half * 2);
      if (quality) drawBloom(t, fade);
      ctx.restore(); ctx.globalAlpha = 1;
      if (open > 0) {   // rays pour out of the opening: two layers turning against each other
        var len = R * (1.3 + 2 * open) * sc;
        ctx.globalCompositeOperation = 'lighter';
        ctx.save(); ctx.rotate(t * 0.1); spr(ctx, FX.shaftA, 0, 0, len, 0.62 * open * fade); ctx.restore();
        ctx.save(); ctx.rotate(2 - t * 0.13); spr(ctx, FX.shaftB, 0, 0, len * 0.8, 0.5 * open * fade); ctx.restore();
      }
      ctx.restore();
      drawMotes(t);
      drawCaption(t);
    }
    drawDust(t);
    if (t > T.SHOW && t < T.EMERGE + 2.2) drawEmergence(t);
    placePhone(t);
  }

  /* =========================================================
     The phone — the real component, moved on the same clock
     ========================================================= */
  var PH = { w: 300, h: 620, dx: 0, dy: 0, ry: 0 };   // device size, offset from slot to screen centre, resting angle

  function measurePhone() {
    if (!slot) return;
    var r = slot.getBoundingClientRect();
    PH.w = r.width; PH.h = r.height;
    PH.dx = G.C.x - (r.left + r.width / 2); PH.dy = G.C.y - (r.top + r.height / 2);
    PH.ry = parseFloat(getComputedStyle(slot).getPropertyValue('--ry')) || 0;
  }

  function phoneAt(t) {
    var k = seg(t, T.SHOW, T.EMERGE), s, after = t - T.EMERGE, glide = easeInOut(seg(t, T.GLIDE0, T.GLIDE1));
    if (after < 0) s = 1 / lerp(9, 1.65, Math.pow(k, 0.85));                       // steady travel in depth: natural perspective growth
    else s = 1.1 - (1.1 - 1 / 1.65) * Math.exp(-after * 7) + 0.012 * Math.min(after, 1.5);  // momentum carries it forward, then it hangs
    var turn = after < 0 ? 1 : Math.exp(-after * 2.6);
    return {
      s: lerp(s, 1, glide), m: 1 - glide,
      rx: lerp(2 + 11 * turn, 2, glide), ry: lerp(-5 - 21 * turn, PH.ry, glide),
      o: seg(t, T.SHOW, T.SHOW + 0.14),
      light: after < 0 ? 1 - 0.8 * sineInOut(k) : 0.2 * Math.exp(-after * 5)              // it arrives as light and resolves into glass and metal
    };
  }

  var settled = false;
  function placePhone(t) {
    if (!rig || settled || t < T.SHOW) return;
    if (t >= T.GLIDE1) { settlePhone(); return; }
    var p = phoneAt(t);
    rig.style.opacity = p.o.toFixed(3);
    rig.style.transform = 'translate3d(' + (PH.dx * p.m).toFixed(2) + 'px,' + (PH.dy * p.m).toFixed(2) + 'px,0) scale(' + p.s.toFixed(4) + ') rotateX(' + p.rx.toFixed(2) + 'deg) rotateY(' + p.ry.toFixed(2) + 'deg)';
    if (rigLight) rigLight.style.opacity = p.light.toFixed(3);
  }
  function settlePhone() {   // hand over to the stylesheet, so the resting pose stays responsive
    settled = true;
    overlay.classList.add('is-settled');
    clearPhoneStyles();
  }
  function clearPhoneStyles() {
    if (rig) { rig.style.opacity = ''; rig.style.transform = ''; }
    if (rigLight) rigLight.style.opacity = '';
  }

  /* =========================================================
     Clock
     ========================================================= */
  var simT = 0, tOpen = -1, tEmerge = -1, acc = 0, raf = 0, lastTs = 0, running = false, cleared = false;
  var applied = {};
  var quality = 1, slow = 0;   // drops to 0 (smaller canvas, no bloom or reflection, fewer particles) if the device can't keep up
  var stats = newStats();
  function newStats() { return { frames: 0, worst: 0, sum: 0, work: 0, workWorst: 0, cer: { n: 0, sum: 0, worst: 0 }, show: { n: 0, sum: 0, worst: 0 } }; }

  function stage_(name) {
    if (applied[name]) return;
    applied[name] = true;
    overlay.classList.add(name);
    if (name === 'is-showcase') measurePhone();
    if (name === 'is-present') startShots();
  }

  // the soundtrack: each cue fires on the ceremony clock, so it stays on the picture
  var CUES = [
    [0, 'ambient', T.EMERGE],                    // quiet, even tone under the opening
    [T.IRIS1 - 0.25, 'activate'],                // the gateway locks: two soft notes
    [T.LOGO0, 'scan', T.LOGO1 - T.LOGO0],        // the beam crosses the logo
    [T.LOGO1, 'reveal'],                         // the logo is complete
    [T.LOGO1 + 0.1, 'rise', T.EMERGE - T.LOGO1 - 0.1], // a gentle pad swelling up to the emergence
    [T.EMERGE, 'impact']                         // soft, warm bloom (the fireworks start on the same step)
  ];
  var cueAt = 0;

  function step() {
    simT += STEP;
    while (cueAt < CUES.length && simT >= CUES[cueAt][0]) {
      if (live && fw && fw.cue) fw.cue(CUES[cueAt][1], CUES[cueAt][2]);
      cueAt++;
    }
    if (tOpen < 0 && simT >= T.OPEN0) tOpen = simT;
    if (tEmerge < 0 && simT >= T.EMERGE) { tEmerge = simT; if (live && fw) fw.start(); }
  }

  function stageFor(t) {
    if (t >= T.OPEN0) stage_('is-cut');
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
      slow = ms > 25 ? slow + 1 : Math.max(0, slow - 0.5);
      if (quality && slow > 10) {   // can't keep up: lighter effects on a smaller canvas, from here on
        quality = 0; layout();
      }
    }
    lastTs = ts;
    var w0 = performance.now();
    acc += dt;
    while (acc >= STEP) { step(); acc -= STEP; }
    var t = simT + acc;
    stageFor(t);
    if (t < T.END) {
      render(t);
      var work = performance.now() - w0;
      stats.work += work; if (work > stats.workWorst) stats.workWorst = work;
      raf = requestAnimationFrame(frame);
    } else {
      if (!settled) settlePhone();
      clearStage();
      running = false; raf = 0;
    }
  }

  function clearStage() { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, stage.width, stage.height); }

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
    simT = 0; tOpen = -1; tEmerge = -1; cueAt = 0; acc = 0; lastTs = 0; applied = {}; settled = false; slow = 0;
    stats = newStats();
  }

  function run(seekTo) {
    resetSim();
    if (isReduced()) {   // no ceremony, no sound: straight to the presentation
      overlay.classList.add('is-showcase', 'is-present', 'is-settled');
      startShots();
      return;
    }
    layout();
    stage_('is-ceremony');
    if (seekTo != null) { // deterministic preview of a single frame: ?preview=launch&t=2.8
      overlay.style.animation = 'none'; overlay.classList.add('is-still');
      while (simT + STEP <= seekTo) step();
      simT = seekTo;
      stageFor(seekTo);
      if (seekTo < T.END) render(seekTo); else settlePhone();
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
    clearStage();
  }

  function resetState() {
    overlay.classList.add('lx-reset');
    STAGES.concat('is-settled', 'is-still').forEach(function (c) { overlay.classList.remove(c); });
    clearPhoneStyles();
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
    if (fw && !isReduced()) fw.unlock();   // the click is the user gesture browsers need to allow sound
    setTimeout(function () { btn.classList.remove('is-pressing'); open(); }, 450);
  });

  closeBtn.addEventListener('click', close);

  document.addEventListener('themechange', function () {
    themeColors(); buildLut();
    ['glows', 'bokeh', 'shaftA', 'shaftB', 'fibre'].forEach(function (k) { delete FX[k]; });
    ART = null;
    if (overlay.hidden) prewarm();   // rebuilt while idle; layout() finishes it otherwise
  });
  window.addEventListener('resize', function () {
    if (overlay.hidden || !G) return;
    if (simT <= 0 || simT >= T.END || settled && !running) return;   // the stylesheet handles the settled layout
    layout();                                 // re-centres and re-fits the gateway
    if (applied['is-showcase']) measurePhone();
    if (!running) render(simT);               // a frozen preview frame: redraw it at the new size
  });

  document.addEventListener('keydown', function (e) {
    if (overlay.hidden) return;
    if (e.key === 'Escape') { if (!e.defaultPrevented) close(); return; }   // the theme panel handles its own Escape first
    if (e.key === 'Tab') { // keep focus inside the dialog: close button → Play Store link → theme picker
      e.preventDefault();
      var tp = document.querySelector('.tp:not([hidden])');
      var items = [closeBtn, document.getElementById('dlPlay')].concat(tp ? Array.prototype.filter.call(
        tp.querySelectorAll('button, input'), function (el) { return el.tabIndex >= 0 && el.offsetParent !== null; }) : []).filter(Boolean);
      var i = items.indexOf(document.activeElement);
      items[(i + (e.shiftKey ? items.length - 1 : 1)) % items.length].focus();
    }
  });

  // frame timing, for checking smoothness in the browser console: __lxStats()
  window.__lxStats = function () {
    return { frames: stats.frames, avgMs: stats.frames ? +(stats.sum / stats.frames).toFixed(2) : 0, worstMs: +stats.worst.toFixed(2), scriptAvgMs: stats.frames ? +(stats.work / stats.frames).toFixed(2) : 0, scriptWorstMs: +stats.workWorst.toFixed(2),
      ceremonyAvgMs: stats.cer.n ? +(stats.cer.sum / stats.cer.n).toFixed(2) : 0, showcaseAvgMs: stats.show.n ? +(stats.show.sum / stats.show.n).toFixed(2) : 0, openAt: +tOpen.toFixed(3), emergeAt: +tEmerge.toFixed(3) };
  };

  // Preview hooks for screenshots: index.html?preview=launch  (live)  or  &t=2.8  (one frozen frame)
  if (/[?&]preview=launch\b/.test(location.search)) {
    var m = /[?&]t=([\d.]+)/.exec(location.search);
    open(m ? parseFloat(m[1]) : null);
  } else if (document.readyState === 'complete') prewarm();
  else window.addEventListener('load', prewarm, { once: true });
})();
