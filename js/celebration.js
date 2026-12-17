/* =========================================================
   Launch experience — starts ONLY on button click.

   The ceremony is DNCRP opening a digital portal: light draws a round
   portal at the centre of the screen, the DNCRP logo appears inside it,
   the portal slowly parts, and the CCMS app phone comes out of it. It is
   drawn on one canvas at device resolution and runs on a single clock
   (fixed 1/120 s steps, seeded randomness), so every frame is reproducible.

   Timeline (seconds after the overlay opens):
     0.00  green and gold light streams in and draws the portal ring; a digital
           tick ring and segment ring spin up around a circuit-patterned disc
     0.55  a scan line reveals the DNCRP logo at the centre; a halo pulses at 1.30
     1.30  the rings speed up and the glow brightens
     1.80  OPEN (.is-cut): the centre disc splits and the halves slide apart slowly,
           revealing a tunnel of light; a soft chord starts swelling
     3.20  showcase (.is-showcase): the phone starts small inside the opening
     3.45  EMERGE: the phone breaks out — soft chord bloom, flash, shockwave,
           sparks from the rim, and the fireworks + their sound start
     3.70  the portal dims away behind the settling phone
     5.70  present  (.is-present):  app introduction + feature list beside the phone
   (.is-cut keeps its name from the earlier ceremonies: it now means "the portal has started to open")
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
    FORM1: 0.9,                    // light has drawn the portal ring
    LOGO0: 0.55, LOGO1: 1.3,       // scan line reveals the DNCRP logo
    CHARGE0: 1.3,                  // rings spin up, glow brightens
    OPEN0: 1.8, OPEN1: 3.2,        // the centre parts slowly (.is-cut)
    SHOW: 3.2,                     // the phone starts coming out (.is-showcase)
    EMERGE: 3.45,                  // the phone breaks out: hit + flash + fireworks
    FADE0: 3.7, FADE1: 5.3,        // the portal dims away behind the settling phone
    PRESENT: 5.7,
    END: 5.4                       // drawing stops (the portal has faded by then)
  };
  var STEP = 1 / 120;
  var fw = window.LxFireworks || null;
  var live = false;   // false while rendering a frozen preview frame

  var SANS = '"Hind Siliguri", "Noto Sans Bengali", sans-serif';
  // palette (matches the site): gold, pale gold, mint, forest
  var GOLD = '227,200,135', PALE = '255,244,214', MINT = '127,224,168', LEAF = '42,147,97';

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

  function frac(x) { return x - Math.floor(x); }
  function rgba(rgb, a) { return 'rgba(' + rgb + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')'; }

  /* ---------- Layout ---------- */
  var W = 0, H = 0, DPR = 1, G = null;

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = overlay.clientWidth; H = overlay.clientHeight;
    stage.width = Math.round(W * DPR); stage.height = Math.round(H * DPR);
    // portal radius from the short side, so the ring (and its 12% widening while
    // it opens) stays on screen down to 360 px wide
    var R = clamp(Math.min(W, H) * 0.3, 80, 250);
    G = {
      R: R, S: R / 150,
      C: { x: W / 2, y: H / 2 },   // screen centre: the phone comes out from here (measurePhone uses the same point)
      D: R * 0.78,                 // inner disc: carries the logo and splits open
      L: R * 0.5                   // logo disc
    };
    G.P = G.C;                     // where the emergence flash and sparks come from
    G.hz = G.C.y + R * 0.55;       // horizon of the grid floor
    buildNetwork();
    buildArt();
  }

  /* =========================================================
     Artwork rendered once per layout to offscreen canvases
     ========================================================= */
  var patCv = document.createElement('canvas');   // the inner disc: dark glass, hex grid, circuit traces
  var tickCv = document.createElement('canvas');  // the tick ring
  var logoCv = document.createElement('canvas');  // the DNCRP logo on a white disc with a gold rim
  var hexLitCv = document.createElement('canvas'); // the hex grid lit up, for the light waves
  var scanCv = document.createElement('canvas');  // hologram scan lines over the logo
  var logoImg = new Image(), logoOk = false;
  logoImg.onload = function () { logoOk = true; refreshArt(); };
  logoImg.src = 'assets/logo.png';   // DNCRP logo (if it fails, a drawn emblem takes its place)

  // web fonts may arrive after the first layout: redraw the artwork with them
  if (document.fonts && document.fonts.load) {
    document.fonts.load('700 20px "Hind Siliguri"').then(refreshArt, function () {});
  }

  function refreshArt() {
    if (!G) return;
    buildArt();
    if (!running && simT > 0 && !overlay.hidden) render(simT);   // frozen preview frame
  }

  function buildArt() { buildPattern(); buildHexLit(); buildTicks(); buildLogo(); buildRain(); }

  function canvasFor(cv, half) {
    cv.width = cv.height = Math.ceil(half * 2 * DPR);
    var c = cv.getContext('2d');
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, half * 2, half * 2);
    c.translate(half, half);
    return c;
  }

  function buildPattern() {
    var D = G.D, S = G.S, c = canvasFor(patCv, D), r = makeRng(11), i, j, k;
    c.save();
    c.beginPath(); c.arc(0, 0, D, 0, TAU); c.clip();
    var g = c.createRadialGradient(0, 0, 0, 0, 0, D);
    g.addColorStop(0, '#12492E'); g.addColorStop(0.65, '#0A2D1C'); g.addColorStop(1, '#051910');
    c.fillStyle = g; c.fillRect(-D, -D, D * 2, D * 2);

    // hex grid
    c.strokeStyle = rgba(MINT, 0.11); c.lineWidth = Math.max(0.6, 0.8 * S);
    hexGrid(c, D); c.stroke();

    // circuit traces: runs at 45° steps that end in a pad
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (i = 0; i < 16; i++) {
      var ang = r() * TAU, rad = D * (0.55 + r() * 0.4);
      var px = Math.cos(ang) * rad, py = Math.sin(ang) * rad, dir = Math.round(r() * 8) * Math.PI / 4;
      c.strokeStyle = rgba(GOLD, 0.16 + r() * 0.16); c.fillStyle = c.strokeStyle;
      c.lineWidth = Math.max(0.7, 1.1 * S);
      c.beginPath(); c.moveTo(px, py);
      for (k = 0; k < 3; k++) {
        var len = D * (0.08 + r() * 0.14);
        px += Math.cos(dir) * len; py += Math.sin(dir) * len; c.lineTo(px, py);
        dir += (r() < 0.5 ? -1 : 1) * Math.PI / 4;
      }
      c.stroke();
      c.beginPath(); c.arc(px, py, 2.2 * S, 0, TAU); c.fill();
    }

    // glassy rim light
    var rim = c.createRadialGradient(0, 0, D * 0.8, 0, 0, D);
    rim.addColorStop(0, rgba(MINT, 0)); rim.addColorStop(1, rgba(MINT, 0.16));
    c.fillStyle = rim; c.fillRect(-D, -D, D * 2, D * 2);
    c.restore();
    c.strokeStyle = rgba(GOLD, 0.85); c.lineWidth = Math.max(1, 1.6 * S);
    c.beginPath(); c.arc(0, 0, D - c.lineWidth / 2, 0, TAU); c.stroke();
  }

  function hexGrid(c, D) {
    var s = D / 7.5, hw = Math.sqrt(3) * s, i, j, k;
    c.beginPath();
    for (i = -9; i <= 9; i++) for (j = -9; j <= 9; j++) {
      var x = j * hw + (i & 1 ? hw / 2 : 0), y = i * s * 1.5;
      if (Math.sqrt(x * x + y * y) > D + s) continue;
      for (k = 0; k <= 6; k++) {
        var a = Math.PI / 6 + k * Math.PI / 3;
        c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * s, y + Math.sin(a) * s);
      }
    }
  }

  function buildHexLit() {
    var D = G.D, c = canvasFor(hexLitCv, D);
    c.save();
    c.beginPath(); c.arc(0, 0, D, 0, TAU); c.clip();
    c.strokeStyle = rgba(MINT, 0.75); c.lineWidth = Math.max(0.8, 1.3 * G.S);
    hexGrid(c, D); c.stroke();
    c.restore();
  }

  function buildTicks() {
    var R = G.R, S = G.S, c = canvasFor(tickCv, R);
    c.lineCap = 'butt';
    for (var i = 0; i < 120; i++) {
      var a = i * TAU / 120, major = i % 10 === 0, r1 = R * (major ? 0.955 : 0.925);
      c.strokeStyle = rgba(major ? PALE : GOLD, major ? 0.9 : 0.5);
      c.lineWidth = Math.max(0.8, (major ? 2 : 1) * S);
      c.beginPath(); c.moveTo(Math.cos(a) * R * 0.885, Math.sin(a) * R * 0.885); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke();
    }
    c.strokeStyle = rgba(GOLD, 0.35); c.lineWidth = Math.max(0.6, 0.8 * S);
    c.beginPath(); c.arc(0, 0, R * 0.87, 0, TAU); c.stroke();
  }

  function buildLogo() {
    var L = G.L, S = G.S, half = L * 1.08, c = canvasFor(logoCv, half);
    c.save();
    c.beginPath(); c.arc(0, 0, L, 0, TAU); c.clip();
    c.fillStyle = '#FFFFFF'; c.fillRect(-L, -L, L * 2, L * 2);
    if (logoOk) {
      var w = L * 1.86, h = w * logoImg.naturalHeight / logoImg.naturalWidth;
      c.drawImage(logoImg, -w / 2, -h / 2, w, h);
    } else drawEmblem(c, L);
    c.restore();
    // gold rim with a soft mint halo
    var g = c.createLinearGradient(-L, -L, L, L);
    g.addColorStop(0, '#F3E2B3'); g.addColorStop(0.45, '#C9A23A'); g.addColorStop(0.55, '#E8C877'); g.addColorStop(1, '#8F6E25');
    c.strokeStyle = g; c.lineWidth = L * 0.06;
    c.beginPath(); c.arc(0, 0, L * 1.0, 0, TAU); c.stroke();
    c.strokeStyle = rgba(MINT, 0.45); c.lineWidth = Math.max(0.8, S);
    c.beginPath(); c.arc(0, 0, L * 1.055, 0, TAU); c.stroke();

    var sc = canvasFor(scanCv, half);   // dark hologram scan lines, clipped to the disc
    sc.save();
    sc.beginPath(); sc.arc(0, 0, L, 0, TAU); sc.clip();
    sc.fillStyle = 'rgba(6,40,26,.38)';
    for (var y = -L; y < L; y += 3.2 * S) sc.fillRect(-L, y, L * 2, Math.max(1, 1.3 * S));
    sc.restore();
  }

  // stands in for the DNCRP logo if the image can't load
  function drawEmblem(c, L) {
    c.fillStyle = '#1C6B3F'; c.beginPath(); c.arc(0, 0, L * 0.78, 0, TAU); c.fill();
    c.fillStyle = '#E8B931'; star(c, 0, -L * 0.14, L * 0.36, 0);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    fitText(c, 'DNCRP', 0, L * 0.42, 700, L * 0.24, SANS, '#FBF7EC', L * 1.1);
  }

  /* =========================================================
     Choreography: everything is a pure function of time
     ========================================================= */
  // light motes that stream in and settle on the rings (fixed seed: identical every run)
  var MOTES = (function () {
    var r = makeRng(31), out = [];
    for (var i = 0; i < 160; i++) {
      out.push({
        a: r() * TAU, r0: 1.45 + r() * 1.15,
        rt: r() < 0.7 ? 1 + (r() - 0.5) * 0.1 : 0.835 + (r() - 0.5) * 0.06,
        d: r() * 0.45, dur: 0.45 + r() * 0.35, spin: 1.2 + r() * 1.4,
        gold: r() < 0.68, w: 0.8 + r() * 1.4
      });
    }
    return out;
  })();

  function spinUp(t) { return Math.pow(seg(t, T.CHARGE0, T.OPEN1), 2); }

  function motePos(m, t, R) {
    var k = easeOutCubic(seg(t, m.d, m.d + m.dur));
    var rad = R * lerp(m.r0, m.rt, k);
    var ang = m.a - m.spin * (1 - k) + 0.35 * t + 1.6 * spinUp(t);
    return { x: Math.cos(ang) * rad, y: Math.sin(ang) * rad };
  }

  function drawMotes(t) {
    if (t > 2.3) return;
    var R = G.R, S = G.S;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (var i = 0; i < MOTES.length; i++) {
      var m = MOTES[i], a = seg(t, m.d, m.d + 0.12) * (1 - seg(t, 1.5, 2.3));
      if (a <= 0.01) continue;
      var p1 = motePos(m, t, R), p0 = motePos(m, t - 0.022, R);   // a short light trail
      ctx.strokeStyle = rgba(m.gold ? PALE : MINT, a * 0.9);
      ctx.lineWidth = m.w * S;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    ctx.restore();
  }

  // the tunnel of light seen through the opening
  var STREAKS = (function () {
    var r = makeRng(5), out = [];
    for (var i = 0; i < 28; i++) out.push({ a: r() * TAU, o: r(), v: 0.6 + r() * 0.6 });
    return out;
  })();

  function drawTunnel(t, k) {
    var D = G.D, S = G.S, i, p, open = Math.sqrt(k);   // light comes up quickly once the gap appears
    var boost = seg(t, 2.9, T.EMERGE) * (1 - seg(t, T.EMERGE + 0.2, T.EMERGE + 1.2));
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, D, 0, TAU); ctx.clip();
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, D);
    g.addColorStop(0, rgba('255,252,240', 0.9 * open + 0.1 * boost));
    g.addColorStop(0.22 + 0.1 * boost, rgba('243,214,140', 0.75 * open));
    g.addColorStop(0.6, rgba(LEAF, 0.5 * open));
    g.addColorStop(1, rgba('6,24,15', 0.92 * open));
    ctx.fillStyle = g; ctx.fillRect(-D, -D, D * 2, D * 2);

    ctx.globalCompositeOperation = 'lighter';
    // rings flying toward the viewer
    for (i = 0; i < 8; i++) {
      p = frac(t * 0.55 + i / 8);
      ctx.strokeStyle = rgba('243,226,179', open * 0.5 * Math.sin(Math.PI * p));
      ctx.lineWidth = (0.6 + 2.6 * p) * S;
      ctx.beginPath(); ctx.arc(0, 0, D * p * p, 0, TAU); ctx.stroke();
    }
    // light streaks
    ctx.lineCap = 'round';
    for (i = 0; i < STREAKS.length; i++) {
      var s = STREAKS[i]; p = frac(t * s.v + s.o);
      var r0 = D * p * p * 0.55, r1 = D * p * p, ca = Math.cos(s.a), sa = Math.sin(s.a);
      ctx.strokeStyle = rgba(PALE, open * 0.4 * Math.sin(Math.PI * p));
      ctx.lineWidth = (0.6 + 1.4 * p) * S;
      ctx.beginPath(); ctx.moveTo(ca * r0, sa * r0); ctx.lineTo(ca * r1, sa * r1); ctx.stroke();
    }
    ctx.restore();
    // the aperture's own rim
    ctx.strokeStyle = rgba(GOLD, 0.85 * open); ctx.lineWidth = Math.max(1, 1.6 * S);
    ctx.beginPath(); ctx.arc(0, 0, D, 0, TAU); ctx.stroke();
  }

  // the DNCRP logo, revealed top-down by a scan line
  function drawLogo(t, withScan) {
    var L = G.L, S = G.S, k = seg(t, T.LOGO0, T.LOGO1);
    if (k <= 0) return;
    var half = L * 1.08, sy = -half + 2 * half * k;
    ctx.save();
    ctx.beginPath(); ctx.rect(-half, -half, half * 2, sy + half); ctx.clip();
    var gb = Math.floor(t * 24);
    if (t < T.LOGO1 + 0.3 && hash(gb) < 0.32) {
      // hologram glitch: the logo tears into offset bands with colour fringes
      var bands = 4, bh = half * 2 / bands, src = logoCv.height / (half * 2);
      for (var i = 0; i < bands; i++) {
        var off = (hash(gb * 7 + i) - 0.5) * L * 0.3;
        ctx.drawImage(logoCv, 0, i * bh * src, logoCv.width, bh * src, -half + off, -half + i * bh, half * 2, bh);
      }
      ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = Math.max(1.2, 2 * S);
      ctx.strokeStyle = 'rgba(0,229,255,.55)'; ctx.beginPath(); ctx.arc(-3 * S, 0, L, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,60,120,.5)'; ctx.beginPath(); ctx.arc(3 * S, 0, L, 0, TAU); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    } else ctx.drawImage(logoCv, -half, -half, half * 2, half * 2);
    var sl = 1 - seg(t, T.LOGO1, T.LOGO1 + 0.5);   // scan lines while it materialises
    if (sl > 0) { ctx.globalAlpha *= sl; ctx.drawImage(scanCv, -half, -half, half * 2, half * 2); }
    ctx.restore();
    if (withScan && k < 1) {
      var cw = Math.sqrt(Math.max(0, half * half - sy * sy)) * 1.15, bh = 14 * S;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var vg = ctx.createLinearGradient(0, sy - bh, 0, sy);
      vg.addColorStop(0, rgba(MINT, 0)); vg.addColorStop(1, rgba(MINT, 0.35));
      ctx.fillStyle = vg; ctx.fillRect(-cw, sy - bh, cw * 2, bh);
      var hg = ctx.createLinearGradient(-cw, 0, cw, 0);
      hg.addColorStop(0, rgba(PALE, 0)); hg.addColorStop(0.5, rgba(PALE, 0.95)); hg.addColorStop(1, rgba(PALE, 0));
      ctx.fillStyle = hg; ctx.fillRect(-cw, sy - 0.75 * S, cw * 2, Math.max(1, 1.5 * S));
      ctx.restore();
    }
  }

  // the inner disc: whole until the opening, then two halves that slide apart
  function drawDisc(t, a, open) {
    var D = G.D, S = G.S;
    var ha = a * (1 - seg(open, 0.55, 1));
    if (ha <= 0.002) return;
    var dx = D * 1.05 * open;
    var sides = open > 0 ? [-1, 1] : [0];
    // while opening, the halves retract into the ring like sliding doors
    if (open > 0) { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, D, 0, TAU); ctx.clip(); }
    for (var i = 0; i < sides.length; i++) {
      var s = sides[i];
      ctx.save();
      ctx.globalAlpha = ha;
      ctx.translate(s * dx, 0);
      if (s) { ctx.beginPath(); ctx.rect(s < 0 ? -D - 2 : 0, -D - 2, D + 2, D * 2 + 4); ctx.clip(); }
      ctx.drawImage(patCv, -D, -D, D * 2, D * 2);
      drawHexWave(t);
      drawLogo(t, !s);
      if (s) {   // a glint runs along each cut edge
        var gl = Math.sin(Math.PI * seg(open, 0, 0.7)), ew = Math.max(1.5, 3 * S);
        if (gl > 0.01) {
          ctx.globalCompositeOperation = 'lighter';
          var eg = ctx.createLinearGradient(0, -D, 0, D);
          eg.addColorStop(0, rgba(PALE, 0)); eg.addColorStop(0.5, rgba(PALE, gl)); eg.addColorStop(1, rgba(PALE, 0));
          ctx.fillStyle = eg; ctx.fillRect(s < 0 ? -ew : 0, -D, ew, D * 2);
        }
      }
      ctx.restore();
    }
    if (open > 0) ctx.restore();
    // the halo pulses once as the logo completes
    var h = seg(t, T.LOGO1, T.LOGO1 + 0.6);
    if (!open && h > 0 && h < 1) {
      ctx.strokeStyle = rgba(PALE, 0.7 * (1 - h) * (1 - h));
      ctx.lineWidth = G.L * 0.05 * (1 - h) + 1;
      ctx.beginPath(); ctx.arc(0, 0, G.L * (1.06 + 0.45 * easeOutCubic(h)), 0, TAU); ctx.stroke();
    }
  }

  function drawRings(t, form, charge) {
    var R = G.R, S = G.S, i, spin = spinUp(t), bright = 0.75 + 0.25 * charge;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // tick ring
    var tk = seg(t, 0.2, 0.8);
    if (tk > 0) {
      ctx.save();
      ctx.globalAlpha = tk * (0.7 + 0.3 * charge);
      ctx.rotate(0.22 * t + 3.2 * spin);
      ctx.drawImage(tickCv, -R, -R, R * 2, R * 2);
      ctx.restore();
    }

    // segment ring, turning the other way
    var sg = seg(t, 0.35, 1.0);
    if (sg > 0) {
      ctx.save();
      ctx.rotate(-0.5 * t - 2.4 * spin);
      ctx.lineWidth = R * 0.03; ctx.lineCap = 'butt';
      for (i = 0; i < 4; i++) {
        var a0 = i * TAU / 4;
        ctx.strokeStyle = rgba(i % 2 ? MINT : GOLD, (i % 2 ? 0.55 : 0.7) * sg * bright);
        ctx.beginPath(); ctx.arc(0, 0, R * 0.835, a0, a0 + TAU / 4 * 0.62 * sg); ctx.stroke();
      }
      ctx.restore();
    }

    // outer ring, drawn on by a sweeping head of light
    if (form > 0) {
      var b0 = -Math.PI / 2, b1 = b0 + TAU * form;
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba('207,174,98', 0.22 * bright); ctx.lineWidth = R * 0.075;
      ctx.beginPath(); ctx.arc(0, 0, R, b0, b1); ctx.stroke();
      ctx.strokeStyle = rgba(PALE, 0.95 * bright); ctx.lineWidth = Math.max(1.2, R * 0.014);
      ctx.beginPath(); ctx.arc(0, 0, R, b0, b1); ctx.stroke();
      if (form < 1) {
        ctx.fillStyle = rgba('255,255,255', 0.95);
        ctx.beginPath(); ctx.arc(Math.cos(b1) * R, Math.sin(b1) * R, R * 0.028, 0, TAU); ctx.fill();
      }
    }

    // thin outer mint ring
    var m = seg(t, 0.5, 1.1);
    if (m > 0) {
      ctx.strokeStyle = rgba(MINT, 0.35 * m); ctx.lineWidth = Math.max(0.8, S);
      ctx.beginPath(); ctx.arc(0, 0, R * 1.08, 0, TAU); ctx.stroke();
    }

    // data dots travelling round the ring
    if (sg > 0) {
      for (i = 0; i < 6; i++) {
        var da = i * TAU / 6 + (i % 2 ? 1 : -1) * (t * (0.9 + i * 0.17) + 2 * spin);
        var dr = R * (i % 2 ? 1.08 : 1);
        ctx.fillStyle = rgba(i % 2 ? MINT : PALE, 0.9 * sg);
        ctx.beginPath(); ctx.arc(Math.cos(da) * dr, Math.sin(da) * dr, 2.4 * S, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPortal(t) {
    var C = G.C, R = G.R;
    var form = easeInOut(seg(t, 0.05, T.FORM1));
    var charge = seg(t, T.CHARGE0, T.OPEN0);
    var open = easeInOut(seg(t, T.OPEN0, T.OPEN1));
    var sc = 1 + 0.12 * open;
    var tilt = lerp(0.2, 1, easeOutCubic(seg(t, 0, 1.1)));   // it rises off the floor to face the viewer
    ctx.save();
    ctx.translate(C.x, C.y + (1 - tilt) * R * 0.9); ctx.scale(sc, sc * tilt);   // drawn around its centre from here

    // the glow the portal casts
    var ga = 0.2 * seg(t, 0, 0.9) + 0.14 * charge + 0.22 * open, gr = R * 1.5;
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, gr);
    g.addColorStop(0, rgba(LEAF, ga)); g.addColorStop(0.55, rgba(LEAF, ga * 0.8));
    g.addColorStop(0.75, rgba('207,174,98', ga * 0.35)); g.addColorStop(1, rgba('207,174,98', 0));
    ctx.fillStyle = g; ctx.fillRect(-gr, -gr, gr * 2, gr * 2);

    if (open > 0) drawTunnel(t, open);
    var da = seg(t, 0.25, 0.9);
    if (da > 0) drawDisc(t, da, open);
    drawRings(t, form, charge);
    drawArcs(t);
    if (open > 0) drawRays(t, open);
    drawMotes(t);
    ctx.restore();
  }

  /* =========================================================
     The digital scene around the portal
     ========================================================= */
  var DIGITS = '০১২৩৪৫৬৭৮৯';
  function bn(n) { return String(n).replace(/\d/g, function (d) { return DIGITS[d]; }); }
  // a repeatable pseudo-random value per integer (glitch frames, arc shapes)
  function hash(n) { var x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }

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

  // ---- network of light nodes: they link up, then feed data into the portal ----
  function buildNetwork() {
    var r = makeRng(77), C = G.C, R = G.R, nodes = [], tries = 0, i, j;
    var count = W < 700 ? 22 : 36;
    while (nodes.length < count && tries++ < 500) {
      var x = 14 + r() * (W - 28), y = 14 + r() * (H - 28), dx = x - C.x, dy = y - C.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < R * 1.6) continue;
      nodes.push({ x: x, y: y, t0: 0.1 + r() * 0.8, ph: r(), feed: r() < 0.6, link: -1,
                   rx: C.x + dx / d * R * 1.12, ry: C.y + dy / d * R * 1.12 });
    }
    for (i = 0; i < nodes.length; i++) {
      var best = -1, bd = 1e12;
      for (j = 0; j < nodes.length; j++) {
        if (j === i) continue;
        var ex = nodes[j].x - nodes[i].x, ey = nodes[j].y - nodes[i].y, dd = ex * ex + ey * ey;
        if (dd < bd) { bd = dd; best = j; }
      }
      nodes[i].link = best;
    }
    G.nodes = nodes;
  }

  function drawNetwork(t) {
    var a = seg(t, 0.1, 0.9);
    if (a <= 0) return;
    var N = G.nodes, S = G.S, i, n, m, on;
    var e = tEmerge >= 0 && t >= tEmerge ? Math.exp(-(t - tEmerge) * 3) : 0;   // flash on emergence
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // links between neighbours
    ctx.strokeStyle = rgba(MINT, 0.12 * a + 0.3 * e); ctx.lineWidth = Math.max(0.5, 0.7 * S);
    ctx.beginPath();
    for (i = 0; i < N.length; i++) {
      n = N[i]; m = N[n.link];
      if (!m || t < n.t0 + 0.15 || t < m.t0 + 0.15) continue;
      ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y);
    }
    ctx.stroke();
    // feed lines into the portal, with data pulses that speed up as it charges
    var f = seg(t, 0.95, 1.5) * (1 - seg(t, T.EMERGE, T.EMERGE + 0.4));
    if (f > 0) {
      ctx.strokeStyle = rgba(GOLD, 0.13 * f); ctx.beginPath();
      for (i = 0; i < N.length; i++) { n = N[i]; if (n.feed) { ctx.moveTo(n.x, n.y); ctx.lineTo(n.rx, n.ry); } }
      ctx.stroke();
      var v = 0.6 + 1.6 * spinUp(t), pr = Math.max(1.2, 1.8 * S);
      ctx.fillStyle = rgba(PALE, 0.95 * f); ctx.beginPath();
      for (i = 0; i < N.length; i++) {
        n = N[i]; if (!n.feed) continue;
        var p = frac(t * v + n.ph), q = p * p;
        var px = lerp(n.x, n.rx, q), py = lerp(n.y, n.ry, q);
        ctx.moveTo(px + pr, py); ctx.arc(px, py, pr, 0, TAU);
      }
      ctx.fill();
    }
    // the nodes: a ping ring as each one comes on, then a gentle blink
    for (i = 0; i < N.length; i++) {
      n = N[i]; on = seg(t, n.t0, n.t0 + 0.12);
      if (on <= 0) continue;
      var blink = 0.55 + 0.45 * Math.sin(t * 3 + n.ph * TAU);
      ctx.fillStyle = rgba(n.feed ? PALE : MINT, (0.5 + 0.5 * blink) * on * a + e);
      ctx.beginPath(); ctx.arc(n.x, n.y, Math.max(1.2, 1.7 * S), 0, TAU); ctx.fill();
      var pk = seg(t, n.t0, n.t0 + 0.6);
      if (pk < 1) {
        ctx.strokeStyle = rgba(MINT, 0.6 * (1 - pk)); ctx.lineWidth = Math.max(0.6, S);
        ctx.beginPath(); ctx.arc(n.x, n.y, (3 + 12 * easeOutCubic(pk)) * S, 0, TAU); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---- perspective grid floor under the portal ----
  function drawFloor(t) {
    var a = seg(t, 0.05, 0.8), hz = G.hz, cx = G.C.x, S = G.S, depth = H - hz, i;
    if (a <= 0 || depth < 24) return;
    ctx.save();
    var g = ctx.createLinearGradient(0, hz, 0, H);
    g.addColorStop(0, rgba(MINT, 0)); g.addColorStop(0.3, rgba(MINT, 0.09 * a)); g.addColorStop(1, rgba(MINT, 0.2 * a));
    ctx.strokeStyle = g; ctx.lineWidth = Math.max(0.6, 0.9 * S);
    ctx.beginPath();
    var n = 24, spread = W * 1.8;
    for (i = 0; i <= n; i++) {
      var bx = cx - spread / 2 + spread * i / n;
      ctx.moveTo(cx + (bx - cx) * 0.05, hz); ctx.lineTo(bx, H);
    }
    var flow = frac(t * 0.55);   // cross lines glide toward the viewer
    for (i = 0; i < 12; i++) { var z = (i + flow) / 12, y = hz + depth * z * z; ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    // horizon glow
    var hg = ctx.createLinearGradient(0, 0, W, 0);
    hg.addColorStop(0, rgba(MINT, 0)); hg.addColorStop(0.5, rgba(MINT, 0.35 * a)); hg.addColorStop(1, rgba(MINT, 0));
    ctx.fillStyle = hg; ctx.fillRect(0, hz - 0.75, W, 1.5);
    // the emergence sends a ripple racing across the floor
    if (tEmerge >= 0 && t >= tEmerge && t - tEmerge < 1.3) {
      var k = (t - tEmerge) / 1.3, ek = easeOutCubic(k);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(PALE, 0.6 * (1 - k) * a); ctx.lineWidth = Math.max(1, 2.2 * S * (1 - k));
      ctx.beginPath(); ctx.ellipse(cx, hz, W * 0.9 * ek + 1, depth * ek + 1, 0, 0, Math.PI); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- falling columns of Bangla digits ----
  var rainCv = [];
  function buildRain() {
    var S = G.S, fs = clamp(13 * S, 10, 18), lh = fs * 1.3, n = 18, k, i, r = makeRng(23);
    G.rain = { fs: fs, w: fs * 1.4, h: lh * n, cols: [] };
    for (k = 0; k < 5; k++) {
      var cv = rainCv[k] || (rainCv[k] = document.createElement('canvas'));
      cv.width = Math.ceil(fs * 1.4 * DPR); cv.height = Math.ceil(lh * n * DPR);
      var c = cv.getContext('2d');
      c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, fs * 1.4, lh * n);
      c.font = '600 ' + fs + 'px ' + SANS; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (i = 0; i < n; i++) {   // brighter toward the head of the column (its bottom)
        c.fillStyle = i === n - 1 ? rgba(PALE, 0.95) : rgba(MINT, Math.pow((i + 1) / n, 2.2) * 0.8);
        c.fillText(DIGITS[(r() * 10) | 0], fs * 0.7, lh * (i + 0.5));
      }
    }
    var gap = Math.max(fs * 2.4, 28);
    for (var x = gap / 2; x < W; x += gap) {
      if (Math.abs(x - G.C.x) < G.R * 1.35) continue;   // keep the portal clear
      G.rain.cols.push({ x: x, k: (r() * 5) | 0, v: 0.22 + r() * 0.3, o: r(), a: 0.12 + r() * 0.22 });
    }
  }

  function drawRain(t) {
    var a = seg(t, 0.2, 1.0) * (1 - seg(t, T.EMERGE - 0.2, T.EMERGE + 0.5));
    if (a <= 0.01) return;
    var rn = G.rain, i, c;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, G.hz); ctx.clip();   // the rain stops at the floor's horizon
    for (i = 0; i < rn.cols.length; i++) {
      c = rn.cols[i];
      ctx.globalAlpha = a * c.a;
      ctx.drawImage(rainCv[c.k], c.x - rn.w / 2, -rn.h + frac(t * c.v + c.o) * (G.hz + rn.h), rn.w, rn.h);
    }
    ctx.restore();
  }

  // ---- HUD: brackets closing in, a typed status line and a boot progress bar ----
  var STATUS = [
    [0.35, 'ডিজিটাল পোর্টাল প্রস্তুত হচ্ছে'],
    [T.OPEN0, 'পোর্টাল খুলছে'],
    [T.SHOW - 0.05, 'স্বাগতম — সিসিএমএস অ্যাপ']
  ].map(function (s) { return { t: s[0], parts: clusters(s[1]) }; });

  function drawHud(t) {
    var a = seg(t, 0.3, 0.8) * (1 - seg(t, T.EMERGE, T.EMERGE + 0.35));
    if (a <= 0.01) return;
    var C = G.C, R = G.R, S = G.S, i;
    var k = easeOutCubic(seg(t, 0.3, 1.05)), h = R * lerp(1.85, 1.3, k), hw = Math.min(h, W / 2 - 10), L = R * 0.14;
    ctx.save();
    ctx.strokeStyle = rgba(GOLD, 0.75 * a); ctx.lineWidth = Math.max(1, 1.4 * S); ctx.lineCap = 'square';
    ctx.beginPath();
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sy) {
        var x = C.x + sx * hw, y = C.y + sy * h;
        ctx.moveTo(x - sx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y - sy * L);
      });
    });
    ctx.stroke();
    var fs = clamp(11 * S, 9, 13);
    ctx.font = '700 ' + fs + 'px ' + SANS; ctx.fillStyle = rgba(MINT, 0.75 * a); ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left'; ctx.fillText('DNCRP', C.x - hw, C.y - h - 6 * S);
    ctx.textAlign = 'right'; ctx.fillText('CCMS', C.x + hw, C.y - h - 6 * S);

    var cur = null;
    for (i = 0; i < STATUS.length; i++) if (t >= STATUS[i].t) cur = STATUS[i];
    if (cur) {
      var n = Math.ceil(cur.parts.length * seg(t, cur.t, cur.t + 0.45));
      var txt = cur.parts.slice(0, n).join('');
      var sf = clamp(15 * S, 12, 19), sy = C.y + h + Math.max(20, 24 * S);
      ctx.font = '600 ' + sf + 'px ' + SANS; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = rgba(PALE, 0.92 * a);
      ctx.fillText(txt, C.x, sy);
      if (n < cur.parts.length || frac(t * 2) < 0.5) {   // caret
        ctx.fillStyle = rgba(MINT, 0.9 * a);
        ctx.fillRect(C.x + ctx.measureText(txt).width / 2 + 3, sy - sf * 0.5, Math.max(1.5, 2 * S), sf);
      }
      if (cur === STATUS[0]) {   // boot progress
        var p = easeInOut(seg(t, 0.4, T.OPEN0 - 0.05)), bw = Math.min(R * 1.3, W * 0.6), bh = Math.max(1.5, 2 * S), by = sy + sf * 1.05;
        ctx.fillStyle = rgba(MINT, 0.2 * a); ctx.fillRect(C.x - bw / 2, by, bw, bh);
        ctx.fillStyle = rgba(GOLD, 0.95 * a); ctx.fillRect(C.x - bw / 2, by, bw * p, bh);
        ctx.font = '600 ' + fs + 'px ' + SANS; ctx.fillStyle = rgba(MINT, 0.85 * a);
        ctx.fillText(bn(Math.round(p * 100)) + '%', C.x, by + bh + fs * 0.95);
      }
    }
    ctx.restore();
  }

  // ---- light waves running across the hex grid ----
  function drawHexWave(t) {
    var D = G.D, waves = [[0.85, 1.45], [1.35, 1.95], [2.0, 2.7]], i, k;
    for (i = 0; i < waves.length; i++) {
      k = seg(t, waves[i][0], waves[i][1]);
      if (k <= 0 || k >= 1) continue;
      var r1 = D * 1.15 * easeOutCubic(k), r0 = Math.max(0, r1 - D * 0.24);
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, r1, 0, TAU); ctx.arc(0, 0, r0, 0, TAU, true); ctx.clip();
      ctx.globalAlpha *= 1 - k; ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(hexLitCv, -D, -D, D * 2, D * 2);
      ctx.restore();
    }
  }

  // ---- electric arcs crackling along the ring while it charges ----
  function drawArcs(t) {
    var e = seg(t, T.CHARGE0, T.CHARGE0 + 0.15) * (1 - seg(t, 2.2, 2.6));
    if (e <= 0) return;
    var R = G.R, S = G.S, b = Math.floor(t * 20), k, j;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (k = 0; k < 3; k++) {
      var a0 = hash(b * 3 + k) * TAU, span = 0.45 + hash(b * 5 + k) * 0.6, segs = 10;
      ctx.beginPath();
      for (j = 0; j <= segs; j++) {
        var ang = a0 + span * j / segs, rr = R * (1 + (j > 0 && j < segs ? (hash(b * 31 + k * 7 + j) - 0.5) * 0.1 : 0));
        ctx[j ? 'lineTo' : 'moveTo'](Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.strokeStyle = rgba(MINT, 0.28 * e); ctx.lineWidth = 5 * S; ctx.stroke();
      ctx.strokeStyle = rgba(PALE, 0.95 * e); ctx.lineWidth = Math.max(0.8, 1.2 * S); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- light rays pouring out of the opening ----
  function drawRays(t, open) {
    var a = open * (0.5 + 0.5 * seg(t, 2.8, T.EMERGE)) * (1 - seg(t, T.EMERGE + 0.3, T.EMERGE + 1.6));
    if (a <= 0.01) return;
    var len = G.R * (1.5 + 1.6 * open), n = 14, rot = t * 0.15, i;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createRadialGradient(0, 0, G.D * 0.25, 0, 0, len);
    g.addColorStop(0, rgba(PALE, 0.22 * a)); g.addColorStop(0.5, rgba(GOLD, 0.08 * a)); g.addColorStop(1, rgba(GOLD, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    for (i = 0; i < n; i++) {
      var ang = rot + i * TAU / n + (hash(i) - 0.5) * 0.3, w = 0.04 + hash(i + 20) * 0.07;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang - w) * len, Math.sin(ang - w) * len);
      ctx.lineTo(Math.cos(ang + w) * len, Math.sin(ang + w) * len);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }


  /* ---------- Sparks, glitter, flash and shockwave ---------- */
  var sparks = [], glitter = [];

  function burst() {
    var P = G.P, R = G.R * 1.12, S = G.S, i, a, ox, oy, tg, sp;
    for (i = 0; i < 40; i++) {   // thrown off the rim, partly along it
      a = rand(0, TAU); ox = Math.cos(a); oy = Math.sin(a); tg = rnd() < 0.5 ? -1 : 1; sp = rand(220, 560) * S;
      sparks.push({ x: P.x + ox * R * 1.02, y: P.y + oy * R * 1.02,
        vx: (ox * 0.75 - oy * tg * 0.6) * sp, vy: (oy * 0.75 + ox * tg * 0.6) * sp - 40 * S, life: 1, decay: rand(1.6, 2.8) });
    }
    for (i = 0; i < 34; i++) {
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

  function drawFx(t) {
    var i, s, R = G.R, P = G.P;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (tEmerge >= 0 && t >= tEmerge) {
      var k = t - tEmerge, a = k < 0.06 ? k / 0.06 : Math.exp(-(k - 0.06) * 5);
      if (a > 0.004) {   // flash of light bursting out of the portal
        var r = Math.max(W, H) * 0.75;
        var g = ctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, r);
        g.addColorStop(0, rgba('255,252,240', 0.7 * a));
        g.addColorStop(0.25, rgba('243,214,140', 0.32 * a));
        g.addColorStop(1, rgba('243,214,140', 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      [[0, 0.8, '243,214,140', 2.6], [0.1, 1.05, MINT, 3.4]].forEach(function (sw) {   // two shockwave rings
        var w = seg(k, sw[0], sw[1]);
        if (w <= 0 || w >= 1) return;
        ctx.strokeStyle = rgba(sw[2], 0.7 * (1 - w) * (1 - w));
        ctx.lineWidth = R * 0.06 * (1 - w) + 1;
        ctx.beginPath(); ctx.arc(P.x, P.y, R * (1.12 + easeOutCubic(w) * sw[3]), 0, TAU); ctx.stroke();
      });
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
  var simT = 0, tOpen = -1, tEmerge = -1, acc = 0, raf = 0, lastTs = 0, running = false, cleared = false;
  var applied = {};
  var stats = { frames: 0, worst: 0, sum: 0, work: 0, workWorst: 0, cer: { n: 0, sum: 0, worst: 0 }, show: { n: 0, sum: 0, worst: 0 } };

  function stage_(name) {
    if (applied[name]) return;
    applied[name] = true;
    overlay.classList.add(name);
    if (name === 'is-showcase') measurePhone();
    if (name === 'is-present') startShots();
  }

  // the soundtrack: each cue fires on the ceremony clock, so it stays on the picture
  var CUES = [
    [0, 'boot'],                          // soft breath + quiet digital blips
    [T.LOGO0, 'scan', T.LOGO1 - T.LOGO0], // light sweep over the logo
    [T.LOGO1, 'lock'],                    // chime: the logo is locked in
    [T.OPEN0, 'rise', T.EMERGE - T.OPEN0],// warm, quiet chord under the opening
    [T.EMERGE, 'hit']                     // soft chord bloom + sparkles as the phone comes out
  ];
  var cueAt = 0;

  // the portal starts to part
  function onOpen() { tOpen = T.OPEN0; }

  // the phone breaks out of the portal: flash, sparks, fireworks
  function onEmerge() {
    tEmerge = T.EMERGE;
    burst();
    if (live && fw) fw.start();
  }

  function step() {
    simT += STEP;
    while (cueAt < CUES.length && simT >= CUES[cueAt][0]) {
      if (live && fw && fw.cue) fw.cue(CUES[cueAt][1], CUES[cueAt][2]);
      cueAt++;
    }
    if (tOpen < 0 && simT >= T.OPEN0) onOpen();
    if (tEmerge < 0 && simT >= T.EMERGE) onEmerge();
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

    // the emergence gives the stage a soft shake (about 3 px)
    if (tEmerge >= 0 && t >= tEmerge && t - tEmerge < 0.3) {
      var q = t - tEmerge, amp = 3 * Math.exp(-q * 14);
      ctx.translate(amp * Math.sin(q * 96), amp * Math.cos(q * 71) * 0.8);
    }
    // a slow, barely-there push-in toward the portal
    var push = 1 + 0.035 * (1 - easeOutCubic(seg(t, 0, 2.4)));
    ctx.translate(G.C.x, G.C.y); ctx.scale(push, push); ctx.translate(-G.C.x, -G.C.y);

    var a = 1 - easeInOut(seg(t, T.FADE0, T.FADE1));   // the portal dims away behind the phone
    if (a > 0.002) withAlpha(a, function () {
      drawFloor(t); drawRain(t); drawNetwork(t);
      drawPortal(t);
      drawHud(t);
    });
    drawFx(t);
  }

  function stageFor(t) {
    if (tOpen >= 0) stage_('is-cut');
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
    simT = 0; tOpen = -1; tEmerge = -1; cueAt = 0; acc = 0; lastTs = 0; applied = {}; cleared = false;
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
    layout();                                       // re-centres and re-fits the portal, redraws its artwork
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
      ceremonyAvgMs: stats.cer.n ? +(stats.cer.sum / stats.cer.n).toFixed(2) : 0, showcaseAvgMs: stats.show.n ? +(stats.show.sum / stats.show.n).toFixed(2) : 0, openAt: +tOpen.toFixed(3), emergeAt: +tEmerge.toFixed(3) };
  };

  // Preview hooks for screenshots: index.html?preview=launch  (live)  or  &t=2.8  (one frozen frame)
  if (/[?&]preview=launch\b/.test(location.search)) {
    var m = /[?&]t=([\d.]+)/.exec(location.search);
    open(m ? parseFloat(m[1]) : null);
  }
})();
