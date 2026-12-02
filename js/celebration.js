/* =========================================================
   Launch experience — starts ONLY on button click.
   Timeline:
     0.00s  ribbon drawn taut, bow appears
     0.95s  scissors glide in and open
     2.25s  snip      (.is-snip)     spark burst at the cut
     2.40s  cut       (.is-cut)      halves swing away, gold flakes drift
     3.20s  showcase  (.is-showcase) phone approaches the viewer, then settles aside
     5.70s  present   (.is-present)  app introduction + feature list;
                                     phone screens cycle in step with the list
   ========================================================= */
(function () {
  var btn = document.getElementById('launchBtn');
  var overlay = document.getElementById('launchOverlay');
  if (!btn || !overlay) return;

  var cfg = window.SITE_CONFIG || {};
  var closeBtn = document.getElementById('closeOverlay');
  var logoEl = document.getElementById('lxLogo');
  var cutMark = overlay.querySelector('.lx-cutmark');
  var slot = overlay.querySelector('.phone-slot');
  var shots = Array.prototype.slice.call(overlay.querySelectorAll('.ph-shot'));
  var feats = Array.prototype.slice.call(overlay.querySelectorAll('.show-features li'));
  var sky = document.getElementById('lxSky');
  var conf = document.getElementById('lxConfetti');
  var sctx = sky.getContext('2d');
  var cctx = conf.getContext('2d');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var T_SNIP = 2250, T_CUT = 2400, T_SHOW = 3200, T_PRESENT = 5700, SHOT_MS = 3400;
  var STAGES = ['is-ceremony', 'is-snip', 'is-cut', 'is-showcase', 'is-present'];
  overlay.style.setProperty('--shot-ms', SHOT_MS + 'ms');

  /* ---------- App logo (CCMS) — falls back to the DNCRP logo ---------- */
  if (logoEl) {
    var appLogo = new Image();
    appLogo.onload = function () { logoEl.src = appLogo.src; logoEl.alt = 'CCMS অ্যাপের লোগো'; };
    appLogo.src = cfg.appLogo || 'assets/ccms-logo.png';
  }

  /* Champagne golds — RGB triplets and two-sided foil pairs */
  var GOLDS = ['243,226,179', '227,200,135', '207,174,98', '251,241,214'];
  var IVORY = '255,250,236';
  var FOIL = [['#F3E2B3', '#B8954A'], ['#E3C887', '#9A7A34'], ['#FBF1D6', '#CDBF98'], ['#CFAE62', '#7A5A1E']];

  var W = 0, H = 0, DPR = 1;
  var sparks = [], glints = [], flakes = [];
  var raf = 0, last = 0, timers = [], shotTimer = 0, shotIdx = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = overlay.clientWidth; H = overlay.clientHeight;
    [sky, conf].forEach(function (c) {
      c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
    });
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  /* ---------- Golden particles ---------- */
  function cutPoint() {
    if (!cutMark) return { x: W / 2, y: H / 2 };
    var r = cutMark.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function snipBurst() {
    var c = cutPoint();
    for (var i = 0; i < 46; i++) {
      var a = rand(0, Math.PI * 2), sp = rand(1.5, 6.5);
      sparks.push({ x: c.x, y: c.y, px: c.x, py: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6,
        rgb: i % 4 ? pick(GOLDS) : IVORY, life: 1, decay: rand(0.028, 0.045) });
    }
  }

  // four-point glints that twinkle once around the centre of the stage
  function scatterGlints(n) {
    for (var i = 0; i < n; i++) {
      glints.push({ x: W * rand(0.2, 0.8), y: H * rand(0.18, 0.82), r: rand(3, 7),
        t: -rand(0, 1.6), dur: rand(0.9, 1.5), rgb: pick(GOLDS) });
    }
  }

  // small gold foil flakes drifting down
  function goldFall(n) {
    for (var i = 0; i < n; i++) {
      flakes.push({ x: rand(0, W), y: rand(-H * 0.5, -10), vx: rand(-0.4, 0.4), vy: rand(0.8, 1.8),
        w: rand(4, 7), h: rand(6, 10), rot: rand(0, 6.28), vr: rand(-0.06, 0.06),
        flip: rand(0, 6.28), vf: rand(0.05, 0.12), sway: rand(0, 6.28), c: pick(FOIL) });
    }
  }

  function stepSky(dt) {
    sctx.globalCompositeOperation = 'destination-out';
    sctx.fillStyle = 'rgba(0,0,0,0.3)';
    sctx.fillRect(0, 0, W, H);
    sctx.globalCompositeOperation = 'lighter';
    sctx.lineCap = 'round';
    var i, s, g;
    for (i = sparks.length - 1; i >= 0; i--) {
      s = sparks[i];
      s.px = s.x; s.py = s.y;
      s.vx *= Math.pow(0.93, dt); s.vy = s.vy * Math.pow(0.93, dt) + 0.08 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.life -= s.decay * dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      sctx.strokeStyle = 'rgba(' + (s.life > 0.6 ? IVORY : s.rgb) + ',' + s.life.toFixed(3) + ')';
      sctx.lineWidth = 1.4 * (0.6 + s.life * 0.5);
      sctx.beginPath(); sctx.moveTo(s.px, s.py); sctx.lineTo(s.x, s.y); sctx.stroke();
    }
    for (i = glints.length - 1; i >= 0; i--) {
      g = glints[i];
      g.t += dt / 60;
      if (g.t < 0) continue;
      var k = g.t / g.dur;
      if (k >= 1) { glints.splice(i, 1); continue; }
      var a = Math.sin(k * Math.PI), r = g.r * (0.6 + a * 0.6);
      sctx.strokeStyle = 'rgba(' + g.rgb + ',' + (a * 0.9).toFixed(3) + ')';
      sctx.lineWidth = 1;
      sctx.beginPath();
      sctx.moveTo(g.x - r, g.y); sctx.lineTo(g.x + r, g.y);
      sctx.moveTo(g.x, g.y - r * 1.4); sctx.lineTo(g.x, g.y + r * 1.4);
      sctx.stroke();
      sctx.fillStyle = 'rgba(' + IVORY + ',' + a.toFixed(3) + ')';
      sctx.beginPath(); sctx.arc(g.x, g.y, 1.1, 0, 6.283); sctx.fill();
    }
    sctx.globalCompositeOperation = 'source-over';
  }

  function stepFlakes(dt) {
    cctx.clearRect(0, 0, W, H);
    for (var i = flakes.length - 1; i >= 0; i--) {
      var p = flakes[i];
      p.sway += 0.04 * dt;
      p.x += (p.vx + Math.sin(p.sway) * 0.5) * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      if (p.y > H + 20) { flakes.splice(i, 1); continue; }
      var face = Math.cos(p.flip);
      cctx.save();
      cctx.globalAlpha = 0.9;
      cctx.translate(p.x, p.y); cctx.rotate(p.rot);
      cctx.scale(1, Math.max(0.1, Math.abs(face)));
      cctx.fillStyle = face > 0 ? p.c[0] : p.c[1];
      cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      cctx.restore();
    }
  }

  function loop(t) {
    var dt = last ? Math.min((t - last) / 16.67, 3) : 1;
    last = t;
    stepSky(dt);
    stepFlakes(dt);
    if (sparks.length || glints.length || flakes.length || overlay.classList.contains('is-cut') === false) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = 0; // particles finished: stop drawing
      sctx.clearRect(0, 0, W, H); cctx.clearRect(0, 0, W, H);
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
  function showShot(i) {
    shotIdx = i;
    shots.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
    feats.forEach(function (f) { f.classList.remove('is-on'); });
    var f = feats[i];
    if (f) { void f.offsetWidth; f.classList.add('is-on'); }
  }
  function startShots() {
    showShot(0);
    clearInterval(shotTimer);
    shotTimer = setInterval(function () { showShot((shotIdx + 1) % shots.length); }, SHOT_MS);
  }

  function run() {
    resize();
    if (reduced) {
      overlay.classList.add('is-showcase', 'is-present');
      startShots();
      return;
    }
    last = 0;
    raf = requestAnimationFrame(loop);
    requestAnimationFrame(function () {
      overlay.classList.add('is-ceremony');
      later(function () { overlay.classList.add('is-snip'); snipBurst(); }, T_SNIP);
      later(function () {
        overlay.classList.add('is-cut');
        goldFall(46); scatterGlints(22);
        later(function () { goldFall(24); }, 900);
      }, T_CUT);
      later(function () { measurePhone(); overlay.classList.add('is-showcase'); }, T_SHOW);
      later(function () { overlay.classList.add('is-present'); startShots(); }, T_PRESENT);
    });
  }

  function stopAll() {
    cancelAnimationFrame(raf); raf = 0;
    timers.forEach(clearTimeout); timers = [];
    clearInterval(shotTimer); shotTimer = 0;
    sparks = []; glints = []; flakes = [];
    sctx.clearRect(0, 0, W, H); cctx.clearRect(0, 0, W, H);
  }

  function resetState() {
    overlay.classList.add('lx-reset');
    STAGES.forEach(function (c) { overlay.classList.remove(c); });
    shots.forEach(function (s, k) { s.classList.toggle('is-active', k === 0); });
    feats.forEach(function (f) { f.classList.remove('is-on'); });
    void overlay.offsetWidth;
    overlay.classList.remove('lx-reset');
  }

  function open() {
    stopAll(); resetState();
    overlay.hidden = false;
    overlay.classList.add('is-open');
    document.body.classList.add('no-scroll');
    closeBtn.focus();
    run();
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
    setTimeout(function () { btn.classList.remove('is-pressing'); open(); }, 450);
  });

  closeBtn.addEventListener('click', close);
  window.addEventListener('resize', function () { if (!overlay.hidden) resize(); });

  document.addEventListener('keydown', function (e) {
    if (overlay.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); } // the close button is the dialog's only control
  });

  // Preview hook for screenshots: index.html?preview=launch
  if (/[?&]preview=launch\b/.test(location.search)) open();
})();
