/* =========================================================
   Launch experience — starts ONLY on button click.

   The ceremony is drawn on one canvas at device resolution and runs on
   a single clock (physics in fixed 1/120 s steps), so every frame is
   reproducible and the cut happens exactly where the blades meet.

   Timeline (seconds after the overlay opens):
     0.00  ribbon fades in taut across the stage; a light sweep runs along the satin
     0.35  gold scissors glide in from the lower right, opening as they come
     1.70  scissors align on the centre of the ribbon
     2.25  blades close; they slow as they bite into the satin and the slit grows
    ~2.79  the satin parts (.is-cut): golden flash, a few sparks; the two halves
           recoil outward, then swing down and away under their own weight
     3.05  scissors ease out toward the viewer and fade
     3.35  showcase (.is-showcase): the phone approaches from the foreground
     5.85  present  (.is-present):  app introduction + feature list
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
    IN0: 0.35, IN1: 1.70,          // scissors travel in
    OPEN0: 0.80, OPEN1: 1.65,      // blades open while travelling
    ALIGN1: 2.20,                  // final alignment nudge ends
    CLOSE0: 2.25, BITE: 2.55,      // fast close until the blades reach the satin
    SQUEEZE1: 2.86, SHUT: 2.94,    // slow squeeze through the fabric, then the blades shut
    EXIT0: 3.0, EXIT1: 3.8,      // scissors leave
    RELEASE: 3.45,                 // ribbon posts let go: the halves drop out of frame
    SHOW: 3.35, PRESENT: 5.85,
    END: 9.0                       // drawing stops (canvas is faded out by then)
  };
  var STEP = 1 / 120;
  var fw = window.LxFireworks || null;
  var live = false;   // false while rendering a frozen preview frame

  /* Scissors geometry, in local units: pivot at 0,0, blades point to -y */
  var BLADE_L = 262;   // pivot → tip
  var EDGE_E = 12;     // each cutting edge sits this far past the axis, so the
                       // shear point moves out along the blades as they close
  var D_MID = 152;     // distance pivot → ribbon centre along the axis
  var TILT = 18 * Math.PI / 180; // axis leans this far left of vertical
  var OPEN = 24 * Math.PI / 180, BITE_A = 7.2 * Math.PI / 180, SQUEEZE_A = 3.3 * Math.PI / 180;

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

  // seeded random so every run (and every preview frame) is identical
  var seed = 1;
  function rnd() {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function rand(a, b) { return a + rnd() * (b - a); }

  /* ---------- Layout ---------- */
  var W = 0, H = 0, DPR = 1, G = null;

  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = overlay.clientWidth; H = overlay.clientHeight;
    stage.width = Math.round(W * DPR); stage.height = Math.round(H * DPR);
    var rh = clamp(Math.min(H * 0.075, W * 0.085), 34, 68);   // ribbon width on screen
    var S = rh / 60;                                          // scissors scale (60 local units ≈ ribbon)
    var C = { x: W / 2, y: H * (W < 700 ? 0.42 : 0.46) };     // cut point
    var u = { x: -Math.sin(TILT), y: -Math.cos(TILT) };       // axis, pivot → tips
    var halfUnits = rh / 2 / Math.cos(TILT) / S;              // half the ribbon, measured along the axis
    G = {
      rh: rh, hw: rh / 2, S: S, C: C, u: u,
      pivot: { x: C.x - u.x * D_MID * S, y: C.y - u.y * D_MID * S },
      d1: D_MID - halfUnits, d2: D_MID + halfUnits,          // near (lower) and far (upper) ribbon edge
      postL: { x: -rh * 1.2, y: C.y }, postR: { x: W + rh * 1.2, y: C.y },
      gravity: 1.25 * Math.max(H, 600)
    };
  }

  /* =========================================================
     Ribbon: a chain of particles (Verlet) carrying a twist angle
     per node, so the satin can turn edge-on and show its back.
     ========================================================= */
  var ribbon = null;   // { pieces: [...], cut: bool, slit: 0..1 }

  function makePiece(n) {
    return {
      n: n, x: new Float64Array(n), y: new Float64Array(n), ox: new Float64Array(n), oy: new Float64Array(n),
      phi: new Float64Array(n), om: new Float64Array(n),
      pin0: null, pin1: null, rest: 10, cutEnd: -1, base: 0, sp: 10   // cutEnd: index of the freshly cut end, -1 if none
    };
  }

  function buildRibbon() {
    // physics nodes are fairly far apart (stiffer, like real satin);
    // drawing goes through a smooth spline, so the curve is never faceted
    var spacing = clamp(G.rh * 0.42, 14, 28);
    var nL = Math.max(8, Math.round((G.C.x - G.postL.x) / spacing));
    var nR = Math.max(8, Math.round((G.postR.x - G.C.x) / spacing));
    var p = makePiece(nL + nR + 1);
    for (var i = 0; i < p.n; i++) {
      p.x[i] = i <= nL ? lerp(G.postL.x, G.C.x, i / nL) : lerp(G.C.x, G.postR.x, (i - nL) / nR);
      p.y[i] = G.C.y;
    }
    p.ox.set(p.x); p.oy.set(p.y);
    p.pin0 = G.postL; p.pin1 = G.postR; p.sp = (G.C.x - G.postL.x) / nL;
    ribbon = { pieces: [p], cut: false, slit: 0, k: nL, spacingL: (G.C.x - G.postL.x) / nL, spacingR: (G.postR.x - G.C.x) / nR };
  }

  // gentle idle twist so the satin catches light along its length
  function idleTwist(x, t) { return 0.2 * Math.sin(x * 0.0056 + t * 0.7) + 0.08 * Math.sin(x * 0.016 - t * 0.45); }

  function holdTaut(t) {
    // before the cut the ribbon is held taut by its posts; it only breathes
    var p = ribbon.pieces[0], n = p.n - 1;
    var breathe = Math.sin(t * 1.3) * 1.2;
    for (var i = 0; i < p.n; i++) {
      var s = i / n;
      var x = i <= ribbon.k ? lerp(G.postL.x, G.C.x, i / ribbon.k) : lerp(G.C.x, G.postR.x, (i - ribbon.k) / (n - ribbon.k));
      var y = G.C.y + Math.sin(Math.PI * s) * breathe;
      p.ox[i] = p.x[i]; p.oy[i] = p.y[i];
      p.x[i] = x; p.y[i] = y;
      p.phi[i] = idleTwist(x, t);
    }
  }

  function cutRibbon() {
    var src = ribbon.pieces[0], k = ribbon.k;
    var L = makePiece(k + 1), R = makePiece(src.n - k);
    for (var i = 0; i <= k; i++) {
      L.x[i] = src.x[i]; L.y[i] = src.y[i]; L.ox[i] = src.ox[i]; L.oy[i] = src.oy[i]; L.phi[i] = src.phi[i];
    }
    for (var j = 0; j < R.n; j++) {
      R.x[j] = src.x[k + j]; R.y[j] = src.y[k + j]; R.ox[j] = src.ox[k + j]; R.oy[j] = src.oy[k + j]; R.phi[j] = src.phi[k + j];
    }
    L.sp = ribbon.spacingL; R.sp = ribbon.spacingR;
    R.base = G.C.x - G.postL.x;   // arc-length offset: keeps the lighting pattern continuous across the cut
    L.pin0 = G.postL; L.cutEnd = L.n - 1;
    R.pin1 = G.postR; R.cutEnd = 0;
    // the ribbon was stretched taut: rest lengths are shorter, so each half springs back toward its post
    L.rest = ribbon.spacingL * 0.976; R.rest = ribbon.spacingR * 0.976;
    // the blades' last push nudges the fresh ends down; they also start to twist
    var push = 70 * STEP;
    for (i = 0; i < 9; i++) {
      var f = Math.exp(-i / 3);
      var li = L.n - 1 - i, ri = i;
      L.oy[li] -= push * f; R.oy[ri] -= push * f;
      L.om[li] = 2.6 * f; R.om[ri] = -2.2 * f;
    }
    ribbon.pieces = [L, R];
    ribbon.cut = true;
  }

  function stepPiece(p, dt) {
    var i, n = p.n, g = G.gravity * dt * dt, damp = 0.986;   // satin is light: plenty of air drag
    for (i = 0; i < n; i++) {
      var vx = (p.x[i] - p.ox[i]) * damp, vy = (p.y[i] - p.oy[i]) * damp;
      p.ox[i] = p.x[i]; p.oy[i] = p.y[i];
      p.x[i] += vx; p.y[i] += vy + g;
    }
    var r = p.rest, r2 = r * 2 * 0.995;
    for (var it = 0; it < 30; it++) {
      if (p.pin0) { p.x[0] = p.pin0.x; p.y[0] = p.pin0.y; }
      if (p.pin1) { p.x[n - 1] = p.pin1.x; p.y[n - 1] = p.pin1.y; }
      for (i = 0; i < n - 1; i++) {
        var dx = p.x[i + 1] - p.x[i], dy = p.y[i + 1] - p.y[i];
        var d = Math.sqrt(dx * dx + dy * dy) || 1e-6, diff = (d - r) / d * 0.5;
        p.x[i] += dx * diff; p.y[i] += dy * diff; p.x[i + 1] -= dx * diff; p.y[i + 1] -= dy * diff;
      }
      // bending stiffness: satin curves in long soft arcs instead of folding like a chain
      for (i = 0; i < n - 2; i++) {
        dx = p.x[i + 2] - p.x[i]; dy = p.y[i + 2] - p.y[i];
        d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
        if (d < r2) { diff = (d - r2) / d * 0.3; p.x[i] += dx * diff; p.y[i] += dy * diff; p.x[i + 2] -= dx * diff; p.y[i + 2] -= dy * diff; }
      }
      for (i = 0; i < n - 4; i += 1) {
        dx = p.x[i + 4] - p.x[i]; dy = p.y[i + 4] - p.y[i];
        d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
        var r4 = r * 4 * 0.975;
        if (d < r4) { diff = (d - r4) / d * 0.12; p.x[i] += dx * diff; p.y[i] += dy * diff; p.x[i + 4] -= dx * diff; p.y[i + 4] -= dy * diff; }
      }
    }
    if (p.pin0) { p.x[0] = p.pin0.x; p.y[0] = p.pin0.y; }
    if (p.pin1) { p.x[n - 1] = p.pin1.x; p.y[n - 1] = p.pin1.y; }
    // twist travels along the ribbon as a damped wave; posts hold their end
    for (i = 0; i < n; i++) {
      var a = i > 0 ? p.phi[i - 1] : p.phi[i + 1], b = i < n - 1 ? p.phi[i + 1] : p.phi[i - 1];
      p.om[i] += (160 * (a + b - 2 * p.phi[i]) - 1.6 * p.om[i]) * dt;
    }
    for (i = 0; i < n; i++) p.phi[i] += p.om[i] * dt;
    if (p.pin0) { p.phi[0] = 0; p.om[0] = 0; }
    if (p.pin1) { p.phi[n - 1] = 0; p.om[n - 1] = 0; }
  }

  /* =========================================================
     Scissors choreography: everything is a pure function of time
     ========================================================= */
  function openAngle(t) {
    if (t < T.CLOSE0) return lerp(2 * Math.PI / 180, OPEN, sineInOut(seg(t, T.OPEN0, T.OPEN1)));
    if (t < T.BITE) return lerp(OPEN, BITE_A, easeInOut(seg(t, T.CLOSE0, T.BITE)));
    // the satin resists: the blades slow down while they shear through it
    if (t < T.SQUEEZE1) return lerp(BITE_A, SQUEEZE_A, sineInOut(seg(t, T.BITE, T.SQUEEZE1)));
    if (t < T.EXIT0) return lerp(SQUEEZE_A, 0, easeOutCubic(seg(t, T.SQUEEZE1, T.SHUT)));
    return lerp(0, 11 * Math.PI / 180, sineInOut(seg(t, T.EXIT0, T.EXIT0 + 0.55))); // the hand relaxes
  }

  // how far the shear point has travelled across the ribbon (0 = lower edge, 1 = cut through)
  function slitAt(t) {
    var th = openAngle(t);
    if (th <= 1e-4) return 1;
    var h = EDGE_E / Math.tan(th);
    return clamp((h - G.d1) / (G.d2 - G.d1), 0, 1);
  }

  function scissorsPose(t, tCut) {
    var S = G.S, u = G.u, P = G.pivot;
    var rot = -TILT, x = P.x, y = P.y, alpha = 1, scale = 1;
    // approach along a curve from the lower right; stops a little short, then aligns precisely
    var k = seg(t, T.IN0, T.IN1);
    var short = 10 * S * (1 - sineInOut(seg(t, T.IN1 - 0.1, T.ALIGN1)));
    x += W * 0.55 * (1 - easeOutCubic(k)) - u.x * short;
    y += H * 0.75 * (1 - easeOutQuint(k)) - u.y * short;
    rot += 0.55 * (1 - easeOutCubic(k)) + 0.025 * (1 - sineInOut(seg(t, T.IN1 - 0.1, T.ALIGN1)));
    alpha = seg(t, T.IN0, T.IN0 + 0.35);
    // the snip: a short push into the cut, then back
    if (tCut >= 0 && t >= tCut) {
      var j = Math.exp(-(t - tCut) * 18) * Math.sin(Math.min(t - tCut, 0.2) * 16);
      x += u.x * 3 * S * j; y += u.y * 3 * S * j;
    }
    // exit: drift down-right toward the viewer, turning, and fade
    var e = easeInCubic(seg(t, T.EXIT0, T.EXIT1));
    if (e > 0) {
      x += W * 0.3 * e; y += H * 0.95 * e; rot += 0.3 * e; scale = 1 + 0.22 * e;   // toward the viewer
      alpha *= 1 - sineInOut(seg(t, T.EXIT0 + 0.08, T.EXIT0 + 0.45));
    }
    return { x: x, y: y, rot: rot, th: openAngle(t), alpha: alpha, scale: scale * S };
  }

  /* =========================================================
     Scissors drawing (vector, redrawn every frame → sharp at any DPR)
     Geometry of the FRONT half; the back half is its mirror image.
     ========================================================= */
  var BLADE = new Path2D('M -12 10 L -12 -200 C -12 -232 -9 -252 -6 -262 C -1 -250 8 -226 12 -190 C 15.5 -150 15.5 -80 15 -30 L 15 10 Z');
  var BEVEL = new Path2D('M -12 2 L -12 -200 C -12 -232 -9 -252 -6 -262 C -6.6 -246 -6.4 -226 -5.6 -200 L -5.6 2 Z');
  var SHANK = new Path2D('M 8 12 C 6 40 -4 62 -18 84 L -35 79 C -22 58 -13 38 -13 12 Z');
  var RING = { cx: -42, cy: 130, rx: 27, ry: 37, rot: 0.32, w: 11 };
  var FINGER = new Path2D('M -58 168 C -66 178 -66 188 -70 196 C -80 184 -78 166 -64 152 Z'); // little finger rest
  var GEM = new Path2D('M -16 50 C -12 44 -6 44 -4 50 C -6 56 -12 60 -16 50 Z');

  function ringPath(dr) {
    var p = new Path2D();
    p.ellipse(RING.cx, RING.cy, RING.rx + dr, RING.ry + dr, RING.rot, 0, Math.PI * 2);
    return p;
  }
  var RING_MID = ringPath(0), RING_IN = ringPath(-3.6), RING_OUT = ringPath(5.2), RING_INNER_EDGE = ringPath(-5.2);
  // everything of one half in a single path (nonzero winding: every part runs the same
  // way round, and the ring's inner ellipse runs the other way to leave the finger hole)
  var SILHOUETTE = (function () {
    var p = new Path2D();
    p.addPath(BLADE); p.addPath(SHANK); p.addPath(FINGER);
    p.ellipse(RING.cx, RING.cy, RING.rx + RING.w / 2, RING.ry + RING.w / 2, RING.rot, 0, Math.PI * 2);
    p.ellipse(RING.cx, RING.cy, RING.rx - RING.w / 2, RING.ry - RING.w / 2, RING.rot, Math.PI * 2, 0, true);
    p.moveTo(18, 0); p.arc(0, 0, 18, 0, Math.PI * 2);
    return p;
  })();

  // gold whose highlight slides as the metal turns toward or away from the light
  function goldGradient(x0, y0, x1, y1, worldAngle, bias) {
    var hl = clamp(0.46 + 0.26 * Math.sin(worldAngle * 2.2 + bias), 0.24, 0.72);
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#5A3F0F');
    g.addColorStop(0.1, '#9B722A');
    g.addColorStop(clamp(hl - 0.2, 0.12, 1), '#D2AE5E');
    g.addColorStop(hl, '#FFF3CF');
    g.addColorStop(clamp(hl + 0.07, 0, 0.96), '#F1D48C');
    g.addColorStop(clamp(hl + 0.28, 0, 0.97), '#B38935');
    g.addColorStop(1, '#4E360B');
    return g;
  }

  function drawHalf(pose, front) {
    var a = pose.rot + (front ? pose.th : -pose.th);
    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(a);
    ctx.scale(front ? pose.scale : -pose.scale, pose.scale);
    var wa = front ? a : -a; // angle the polished faces see the light at

    // cast shadow: one blurred pass of the combined silhouette, which the metal then covers
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 16 * pose.scale * DPR;
    ctx.shadowOffsetX = 9 * pose.scale * DPR; ctx.shadowOffsetY = 15 * pose.scale * DPR;
    ctx.fillStyle = '#6B4C14';
    ctx.fill(SILHOUETTE);
    ctx.restore();

    // handle
    ctx.fillStyle = goldGradient(-36, 10, 8, 80, wa, 1.1); ctx.fill(SHANK);
    ctx.fillStyle = goldGradient(-80, 150, -56, 196, wa, 2.0); ctx.fill(FINGER);
    ctx.lineWidth = RING.w;
    ctx.strokeStyle = goldGradient(RING.cx - RING.rx, RING.cy - RING.ry, RING.cx + RING.rx, RING.cy + RING.ry, wa, 0.4);
    ctx.stroke(RING_MID);
    ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(255,247,220,0.75)'; ctx.stroke(RING_IN);       // rolled inner rim catching light
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(58,38,6,0.8)'; ctx.stroke(RING_OUT);              // outer contour
    ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(58,38,6,0.6)'; ctx.stroke(RING_INNER_EDGE);
    // enamel inlay in the brand's green
    var gem = ctx.createLinearGradient(-16, 44, -4, 58);
    gem.addColorStop(0, '#3FAE78'); gem.addColorStop(0.5, '#155A38'); gem.addColorStop(1, '#0B2F1D');
    ctx.fillStyle = gem; ctx.fill(GEM);
    ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.stroke(GEM);

    // blade body, bevelled cutting edge, engraving, honed edge glint
    ctx.fillStyle = goldGradient(-12, 0, 15.5, 0, wa, 0); ctx.fill(BLADE);
    var bev = ctx.createLinearGradient(-12, 0, -5.6, 0);
    bev.addColorStop(0, 'rgba(255,250,232,0.95)'); bev.addColorStop(1, 'rgba(226,192,112,0.35)');
    ctx.fillStyle = bev; ctx.fill(BEVEL);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(4, -16); ctx.bezierCurveTo(6, -80, 6.5, -150, 1.5, -206);
    ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(92,62,14,0.55)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5.4, -16); ctx.bezierCurveTo(7.4, -80, 7.9, -150, 2.9, -206);
    ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(255,246,214,0.45)'; ctx.stroke();
    ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(60,40,8,0.75)'; ctx.stroke(BLADE);
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-12, -200); ctx.bezierCurveTo(-12, -232, -9, -252, -6, -262);
    ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(255,252,238,0.9)'; ctx.stroke();

    // pivot boss
    var boss = ctx.createRadialGradient(-5, -6, 1, 0, 0, 18);
    boss.addColorStop(0, '#FFF4D2'); boss.addColorStop(0.45, '#D6B266'); boss.addColorStop(1, '#6B4C14');
    ctx.fillStyle = boss; ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(60,40,8,0.8)'; ctx.stroke();
    ctx.restore();
  }

  function drawScrew(pose) {
    ctx.save();
    ctx.translate(pose.x, pose.y); ctx.rotate(pose.rot); ctx.scale(pose.scale, pose.scale);
    var g = ctx.createRadialGradient(-3, -3, 0.5, 0, 0, 8.5);
    g.addColorStop(0, '#FFFBEA'); g.addColorStop(0.5, '#E2C47E'); g.addColorStop(1, '#7A5A1E');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(60,40,8,0.9)'; ctx.stroke();
    ctx.rotate(0.6); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(70,46,10,0.9)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, 1.2); ctx.lineTo(5, 1.2); ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,246,214,0.6)'; ctx.stroke();
    ctx.restore();
  }

  function localToWorld(pose, front, lx, ly) {
    var a = pose.rot + (front ? pose.th : -pose.th), s = pose.scale;
    lx *= front ? s : -s; ly *= s;
    return { x: pose.x + lx * Math.cos(a) - ly * Math.sin(a), y: pose.y + lx * Math.sin(a) + ly * Math.cos(a) };
  }

  /* =========================================================
     Satin drawing
     ========================================================= */
  // key light from the upper left and in front; H is the half-vector toward the viewer
  var LX = -0.3, LY = -0.6, LZ = 0.74, HX, HY, HZ;
  (function () { var l = Math.sqrt(LX * LX + LY * LY + LZ * LZ); LX /= l; LY /= l; LZ /= l;
    var hx = LX, hy = LY, hz = LZ + 1, h = Math.sqrt(hx * hx + hy * hy + hz * hz); HX = hx / h; HY = hy / h; HZ = hz / h; })();
  var RED = [150, 14, 32], DEEP = [58, 4, 13], SPEC = [255, 205, 196];
  function rgb(c, m) { return 'rgb(' + clamp(c[0] * m | 0, 0, 255) + ',' + clamp(c[1] * m | 0, 0, 255) + ',' + clamp(c[2] * m | 0, 0, 255) + ')'; }
  function mixRgb(c, m, s, k) {
    return 'rgb(' + clamp(lerp(c[0] * m, s[0], k) | 0, 0, 255) + ',' + clamp(lerp(c[1] * m, s[1], k) | 0, 0, 255) + ',' + clamp(lerp(c[2] * m, s[2], k) | 0, 0, 255) + ')';
  }

  // dense, spline-smoothed copy of a piece for drawing
  var DX = [], DY = [], DP = [], DS = [];
  var TX = [], TY = [], BX = [], BY = [], NX = [], NY = [], TGX = [], TGY = [], HWv = [];

  function resample(p) {
    var n = p.n, sub = Math.max(2, Math.ceil(p.sp / 5)), m = 0;
    for (var i = 0; i < n - 1; i++) {
      var i0 = i > 0 ? i - 1 : 0, i3 = i + 2 < n ? i + 2 : n - 1;
      var x0 = p.x[i0], y0 = p.y[i0], x1 = p.x[i], y1 = p.y[i], x2 = p.x[i + 1], y2 = p.y[i + 1], x3 = p.x[i3], y3 = p.y[i3];
      for (var k = 0; k < sub; k++) {
        var u = k / sub, u2 = u * u, u3 = u2 * u;   // Catmull-Rom
        DX[m] = 0.5 * (2 * x1 + (-x0 + x2) * u + (2 * x0 - 5 * x1 + 4 * x2 - x3) * u2 + (-x0 + 3 * x1 - 3 * x2 + x3) * u3);
        DY[m] = 0.5 * (2 * y1 + (-y0 + y2) * u + (2 * y0 - 5 * y1 + 4 * y2 - y3) * u2 + (-y0 + 3 * y1 - 3 * y2 + y3) * u3);
        DP[m] = lerp(p.phi[i], p.phi[i + 1], u);
        DS[m] = p.base + (i + u) * p.sp;
        m++;
      }
    }
    DX[m] = p.x[n - 1]; DY[m] = p.y[n - 1]; DP[m] = p.phi[n - 1]; DS[m] = p.base + (n - 1) * p.sp;
    return m + 1;
  }

  function pieceEdges(p, n) {
    var tanA = Math.tan(TILT), cutEnd = p.cutEnd < 0 ? -1 : p.cutEnd === 0 ? 0 : n - 1;
    for (var i = 0; i < n; i++) {
      var i0 = i > 0 ? i - 1 : i, i1 = i < n - 1 ? i + 1 : i;
      var tx = DX[i1] - DX[i0], ty = DY[i1] - DY[i0], l = Math.sqrt(tx * tx + ty * ty) || 1;
      tx /= l; ty /= l;
      var nx = -ty, ny = tx;
      var c = Math.cos(DP[i]);
      var hw = G.hw * Math.max(Math.abs(c), 0.07);
      TGX[i] = tx; TGY[i] = ty; NX[i] = nx; NY[i] = ny; HWv[i] = hw;
      TX[i] = DX[i] - nx * hw; TY[i] = DY[i] - ny * hw;
      BX[i] = DX[i] + nx * hw; BY[i] = DY[i] + ny * hw;
      if (i === cutEnd) {
        // the cut follows the blade line, so the fresh end is slanted
        var s = hw * tanA * (c >= 0 ? 1 : -1);
        TX[i] -= tx * s; TY[i] -= ty * s; BX[i] += tx * s; BY[i] += ty * s;
      }
    }
    return cutEnd;
  }

  function drawPiece(p, t, sweepX) {
    var n = resample(p), i;
    var ce = pieceEdges(p, n);

    // soft cast shadow: the silhouette, offset, filled and then widened in six faint steps at low
    // opacity. One path, no blur filter: cheap at any resolution, overlaps never double up.
    // (traced through every 4th spline point: the shadow is soft, so fewer vertices to stroke)
    var sil = new Path2D(), stepS = 4;
    sil.moveTo(TX[0], TY[0]);
    for (i = stepS; i < n - 1; i += stepS) sil.lineTo(TX[i], TY[i]);
    sil.lineTo(TX[n - 1], TY[n - 1]); sil.lineTo(BX[n - 1], BY[n - 1]);
    for (i = n - 1 - stepS; i > 0; i -= stepS) sil.lineTo(BX[i], BY[i]);
    sil.lineTo(BX[0], BY[0]);
    sil.closePath();
    ctx.save();
    ctx.translate(G.rh * 0.12, G.rh * 0.4);
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fill(sil);
    ctx.strokeStyle = 'rgba(0,0,0,0.045)';
    for (var sw = 1; sw <= 6; sw++) { ctx.lineWidth = G.rh * 0.13 * sw; ctx.stroke(sil); }
    ctx.restore();

    // satin, filled in short runs (~8 px). Each run is lit from its own surface normal:
    // the normal comes from the twist (phi) and a gentle lengthwise undulation (psi),
    // so the sheen rolls along the ribbon.
    var run = Math.max(1, Math.round(8 / Math.max(1, p.sp / Math.max(2, Math.ceil(p.sp / 5)))));
    for (var i0 = 0; i0 < n - 1; i0 += run) {
      var i1 = Math.min(i0 + run, n - 1), im = (i0 + i1) >> 1;
      var phi = DP[im], c = Math.cos(phi), front = c >= 0;
      var sx = DS[im];   // position along the original ribbon, in px
      var psi = 0.42 * Math.sin(sx * 0.005 + t * 0.55) + 0.2 * Math.sin(sx * 0.0016 - t * 0.35 + 1);
      var nx = Math.sin(psi) * c, ny = -Math.sin(phi), nz = Math.cos(psi) * c;
      if (!front) { nx = -nx; ny = -ny; nz = -nz; }
      var dif = Math.max(0, nx * LX + ny * LY + nz * LZ);
      var spec = Math.pow(Math.max(0, nx * HX + ny * HY + nz * HZ), 8);
      var tx = TGX[im], ty = TGY[im];
      var aniso = 0.5 + 0.5 * Math.cos(2 * (Math.atan2(ty, tx) - 0.3));   // satin sheen follows the weave
      var sweep = sweepX > -1e5 ? Math.exp(-Math.pow((DX[im] - sweepX) / (W * 0.09), 2)) : 0;
      var L = (front ? 0.34 + 0.82 * dif : 0.26 + 0.55 * dif) + sweep * 0.12;
      var K = clamp(spec * (front ? 1.05 : 0.22) * (0.45 + 0.55 * aniso) + sweep * 0.32, 0, 0.9);

      var g = ctx.createLinearGradient(TX[im], TY[im], BX[im], BY[im]);
      // 7 stops: stays on the GPU's fast gradient path (more than 8 falls back to a texture)
      g.addColorStop(0, rgb(DEEP, L * 0.8));
      g.addColorStop(0.05, rgb(RED, L * 1.04));                      // woven selvedge
      g.addColorStop(0.22, mixRgb(RED, L * 0.95, SPEC, K * 0.5));
      g.addColorStop(0.5, mixRgb(RED, L * 1.05, SPEC, K * 0.7));
      g.addColorStop(0.8, mixRgb(RED, L * 0.94, SPEC, K * 0.42));
      g.addColorStop(0.95, rgb(RED, L * 0.98));
      g.addColorStop(1, rgb(DEEP, L * 0.72));
      ctx.fillStyle = g;

      // overlap the next run by half a pixel so no seams show
      var ex = TGX[i1] * 0.6, ey = TGY[i1] * 0.6, e1 = i1 === n - 1 ? 0 : 1;
      ctx.beginPath();
      ctx.moveTo(TX[i0], TY[i0]);
      for (i = i0 + 1; i < i1; i++) ctx.lineTo(TX[i], TY[i]);
      ctx.lineTo(TX[i1] + ex * e1, TY[i1] + ey * e1);
      ctx.lineTo(BX[i1] + ex * e1, BY[i1] + ey * e1);
      for (i = i1 - 1; i >= i0; i--) ctx.lineTo(BX[i], BY[i]);
      ctx.closePath(); ctx.fill();
    }

    // selvedge threads along both edges
    ctx.lineWidth = Math.max(0.6, G.rh * 0.014);
    ctx.strokeStyle = 'rgba(255,170,170,0.16)';
    for (var side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      for (i = 0; i < n; i = i === n - 1 ? n : Math.min(i + 2, n - 1)) {
        var off = (HWv[i] - G.rh * 0.07) * side;
        var px = DX[i] + NX[i] * off, py = DY[i] + NY[i] * off;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // the fresh cut edge: a thin bright line of cut fibres
    if (ce >= 0) {
      ctx.beginPath(); ctx.moveTo(TX[ce], TY[ce]); ctx.lineTo(BX[ce], BY[ce]);
      ctx.lineWidth = Math.max(0.8, G.rh * 0.02); ctx.strokeStyle = 'rgba(255,190,180,0.5)'; ctx.stroke();
    }
  }

  function drawSlit(prog) {
    // the shear line growing from the lower edge up through the satin
    if (prog <= 0) return;
    var tanA = Math.tan(TILT), hw = G.hw, C = G.C;
    var bx = C.x + hw * tanA, by = C.y + hw, tx = C.x - hw * tanA, ty = C.y - hw;
    var ex = lerp(bx, tx, prog), ey = lerp(by, ty, prog);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey);
    ctx.lineWidth = Math.max(1.4, G.rh * 0.035); ctx.strokeStyle = 'rgba(28,0,4,0.85)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + 1.2, by); ctx.lineTo(ex + 1.2, ey);
    ctx.lineWidth = Math.max(0.6, G.rh * 0.012); ctx.strokeStyle = 'rgba(255,200,190,0.45)'; ctx.stroke();
  }

  /* =========================================================
     Effects: golden flash at the cut, sparks, glitter, gold flakes
     ========================================================= */
  var sparks = [], glitter = [], flakes = [];
  var FOIL = [['#F3E2B3', '#B8954A'], ['#E3C887', '#9A7A34'], ['#FBF1D6', '#CDBF98'], ['#CFAE62', '#7A5A1E']];

  function burst() {
    var C = G.C, S = G.S, i, a, sp;
    for (i = 0; i < 22; i++) {
      a = rand(0, Math.PI * 2); sp = rand(160, 470) * S;
      sparks.push({ x: C.x, y: C.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60 * S, life: 1, decay: rand(1.6, 2.8) });
    }
    for (i = 0; i < 26; i++) {
      a = rand(0, Math.PI * 2); sp = rand(30, 190) * S;
      glitter.push({ x: C.x + rand(-6, 6), y: C.y + rand(-G.hw, G.hw), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70 * S,
        r: rand(0.8, 1.8) * Math.max(S, 0.8), life: 1, decay: rand(0.45, 0.85), tw: rand(0, 6.28) });
    }
  }
  function goldFall(n) {
    for (var i = 0; i < n; i++) {
      flakes.push({ x: rand(0.08, 0.92) * W, y: rand(-H * 0.45, -12), vx: rand(-14, 14), vy: rand(55, 110),
        w: rand(4, 7), h: rand(6, 10), rot: rand(0, 6.28), vr: rand(-2.4, 2.4),
        flip: rand(0, 6.28), vf: rand(2.4, 5), sway: rand(0, 6.28), c: FOIL[(rnd() * FOIL.length) | 0] });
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
    for (i = flakes.length - 1; i >= 0; i--) {
      s = flakes[i]; s.sway += 2.4 * dt;
      s.x += (s.vx + Math.sin(s.sway) * 26) * dt; s.y += s.vy * dt; s.rot += s.vr * dt; s.flip += s.vf * dt;
      if (s.y > H + 20) flakes.splice(i, 1);
    }
  }

  function drawFx(t, tCut) {
    var i, s;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (tCut >= 0 && t >= tCut) {
      var k = t - tCut, a = k < 0.05 ? k / 0.05 : Math.exp(-(k - 0.05) * 6.5);
      if (a > 0.004) {
        var r = G.rh * (1.6 + k * 2.6);
        var g = ctx.createRadialGradient(G.C.x, G.C.y, 0, G.C.x, G.C.y, r);
        g.addColorStop(0, 'rgba(255,248,225,' + (0.6 * a).toFixed(3) + ')');
        g.addColorStop(0.35, 'rgba(243,214,140,' + (0.22 * a).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(243,214,140,0)');
        ctx.fillStyle = g; ctx.fillRect(G.C.x - r, G.C.y - r, r * 2, r * 2);
        // a fine horizontal light streak, like a lens catching the flash
        var sw = W * (0.18 + k * 0.5), sh = Math.max(1, G.S * 1.4);
        var lg = ctx.createLinearGradient(G.C.x - sw, 0, G.C.x + sw, 0);
        lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(0.5, 'rgba(255,244,214,' + (0.42 * a).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.fillStyle = lg; ctx.fillRect(G.C.x - sw, G.C.y - sh / 2, sw * 2, sh);
      }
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
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    for (i = 0; i < flakes.length; i++) {
      s = flakes[i];
      var face = Math.cos(s.flip);
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.scale(1, Math.max(0.12, Math.abs(face)));
      ctx.fillStyle = face > 0 ? s.c[0] : s.c[1];
      ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      ctx.restore();
    }
  }

  // small four-point glint travelling to the blade tip as the scissors settle
  function drawGlint(pose, t) {
    var k = seg(t, 1.85, 2.4);
    if (k <= 0 || k >= 1) return;
    var a = Math.sin(k * Math.PI), p = localToWorld(pose, true, -6, -258), r = 14 * G.S * (0.6 + a * 0.5);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.6);
    g.addColorStop(0, 'rgba(255,248,226,' + (0.55 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,248,226,0)');
    ctx.fillStyle = g; ctx.fillRect(p.x - r * 2, p.y - r * 2, r * 4, r * 4);
    ctx.strokeStyle = 'rgba(255,250,236,' + (0.85 * a).toFixed(3) + ')'; ctx.lineWidth = Math.max(0.8, G.S); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - r, p.y); ctx.lineTo(p.x + r, p.y); ctx.moveTo(p.x, p.y - r * 1.3); ctx.lineTo(p.x, p.y + r * 1.3); ctx.stroke();
    ctx.restore();
  }

  /* =========================================================
     Clock
     ========================================================= */
  var simT = 0, tCut = -1, acc = 0, raf = 0, lastTs = 0, running = false, released = false;
  var applied = {};
  var stats = { frames: 0, worst: 0, sum: 0, work: 0, workWorst: 0, cer: { n: 0, sum: 0, worst: 0 }, show: { n: 0, sum: 0, worst: 0 } };

  function stage_(name) {
    if (applied[name]) return;
    applied[name] = true;
    overlay.classList.add(name);
    if (name === 'is-showcase') measurePhone();
    if (name === 'is-present') startShots();
  }

  function step() {
    simT += STEP;
    var t = simT;
    if (!ribbon.cut) {
      holdTaut(t);
      ribbon.slit = t >= T.CLOSE0 ? slitAt(t) : 0;   // only the closing stroke cuts
      if (t >= T.BITE && ribbon.slit >= 1) {
        tCut = t; cutRibbon(); burst();
        if (live && fw) fw.start();   // fireworks + sound the instant the blades shut
      }
    } else {
      if (!released && t >= T.RELEASE) {
        released = true;
        ribbon.pieces.forEach(function (p) { p.pin0 = null; p.pin1 = null; });
      }
      ribbon.pieces.forEach(function (p) { stepPiece(p, STEP); });
      if (flakes.length === 0 && t > tCut + 0.25 && t < tCut + 0.3) goldFall(18);
    }
    stepFx(STEP);
  }

  // Fade a group of drawings as ONE layer, so overlapping metal parts don't show
  // through each other while the scissors fade in or out. Only used while fading.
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

    // a slow, barely-there push-in toward the cut point
    var push = 1 + 0.035 * (1 - easeOutCubic(seg(t, 0, 2.7)));
    ctx.translate(G.C.x, G.C.y); ctx.scale(push, push); ctx.translate(-G.C.x, -G.C.y);

    var pose = scissorsPose(t, tCut);
    var ribbonAlpha = easeOutCubic(seg(t, 0, 0.6));

    // warm light pooled around the scissors
    if (pose.alpha > 0) {
      var lc = localToWorld(pose, true, 0, -120), lr = 300 * pose.scale;
      var lg = ctx.createRadialGradient(lc.x, lc.y, 0, lc.x, lc.y, lr);
      lg.addColorStop(0, 'rgba(251,236,196,' + (0.09 * pose.alpha).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(251,236,196,0)');
      ctx.fillStyle = lg; ctx.fillRect(lc.x - lr, lc.y - lr, lr * 2, lr * 2);
    }

    if (pose.alpha > 0) withAlpha(pose.alpha, function () { drawHalf(pose, false); });

    var sweepX = ribbon.cut ? -1e6 : lerp(-W * 0.3, W * 1.3, sineInOut(seg(t, 0.4, 2.6)));
    ctx.globalAlpha = ribbonAlpha;
    ribbon.pieces.forEach(function (p) { drawPiece(p, t, sweepX); });
    if (!ribbon.cut) drawSlit(ribbon.slit);
    ctx.globalAlpha = 1;

    if (pose.alpha > 0) withAlpha(pose.alpha, function () { drawHalf(pose, true); drawScrew(pose); drawGlint(pose, t); });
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
    if (t < T.END || sparks.length || glitter.length) {
      render(t);
      var work = performance.now() - w0;
      stats.work += work; if (work > stats.workWorst) stats.workWorst = work;
      raf = requestAnimationFrame(frame);
    } else {
      running = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, stage.width, stage.height);
    }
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
    seed = 20261202;
    simT = 0; tCut = -1; acc = 0; lastTs = 0; released = false; applied = {};
    sparks = []; glitter = []; flakes = [];
    stats = { frames: 0, worst: 0, sum: 0, work: 0, workWorst: 0, cer: { n: 0, sum: 0, worst: 0 }, show: { n: 0, sum: 0, worst: 0 } };
    layout(); buildRibbon();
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
    var cut = ribbon && ribbon.cut;
    layout();
    if (!cut) buildRibbon();      // still taut: rebuild it for the new stage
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
