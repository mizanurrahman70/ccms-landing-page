/* =========================================================
   Grand launch experience — starts ONLY on button click.
   Timeline: countdown ৩-২-১ → ribbon cut + curtains part →
   logo medallion reveal, with canvas fireworks and confetti.
   ========================================================= */
(function () {
  var btn = document.getElementById('launchBtn');
  var overlay = document.getElementById('launchOverlay');
  if (!btn || !overlay) return;

  var cfg = window.SITE_CONFIG || {};
  var closeBtn = document.getElementById('closeOverlay');
  var dlLink = document.getElementById('overlayDownload');
  var replayBtn = document.getElementById('replayLaunch');
  var countEl = document.getElementById('lxCount');
  var logoEl = document.getElementById('lxLogo');
  var sky = document.getElementById('lxSky');
  var conf = document.getElementById('lxConfetti');
  var sctx = sky.getContext('2d');
  var cctx = conf.getContext('2d');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- App logo (CCMS) — falls back to the DNCRP logo ---------- */
  var appLogo = new Image();
  appLogo.onload = function () { logoEl.src = appLogo.src; logoEl.alt = 'CCMS অ্যাপের লোগো'; };
  appLogo.src = cfg.appLogo || 'assets/ccms-logo.png';

  var GOLD = ['#F2D27A', '#D9B45A', '#FFF3C4'];
  var PALETTE = ['#F2D27A', '#D9B45A', '#FFF3C4', '#B9F2D1', '#65B99A', '#4B925D', '#FFFFFF'];
  var W = 0, H = 0, DPR = 1;
  var rockets = [], sparks = [], flashes = [], pieces = [];
  var raf = 0, last = 0, timers = [], intervals = [];

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = overlay.clientWidth; H = overlay.clientHeight;
    [sky, conf].forEach(function (c) {
      c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
    });
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  /* ---------- Fireworks ---------- */
  function launchRocket(x, targetY) {
    x = x == null ? rand(W * 0.15, W * 0.85) : x;
    targetY = targetY == null ? rand(H * 0.15, H * 0.45) : targetY;
    var g = 0.12, dist = H - targetY;
    rockets.push({ x: x, y: H + 10, vx: rand(-0.6, 0.6), vy: -Math.sqrt(2 * g * dist), g: g,
      color: pick(PALETTE), type: pick(['peony', 'peony', 'ring', 'willow', 'crackle']) });
  }

  function explode(r) {
    var type = r.type, n, i, a, sp;
    var c1 = r.color, c2 = pick(PALETTE);
    flashes.push({ x: r.x, y: r.y, life: 1, size: type === 'willow' ? 130 : 100 });
    if (type === 'ring') {
      n = 60; sp = rand(3.4, 4.2);
      var tilt = rand(0.45, 1);
      for (i = 0; i < n; i++) {
        a = (i / n) * Math.PI * 2;
        addSpark(r.x, r.y, Math.cos(a) * sp, Math.sin(a) * sp * tilt, i % 2 ? c1 : c2, 0.016, 0.985, 0.04);
      }
    } else if (type === 'willow') {
      n = 90;
      for (i = 0; i < n; i++) {
        a = rand(0, Math.PI * 2); sp = rand(0.8, 3.6);
        addSpark(r.x, r.y, Math.cos(a) * sp, Math.sin(a) * sp, pick(GOLD), 0.0075, 0.975, 0.035);
      }
    } else {
      n = type === 'crackle' ? 70 : 110;
      for (i = 0; i < n; i++) {
        a = rand(0, Math.PI * 2); sp = Math.pow(Math.random(), 0.45) * 5.4;
        var s = addSpark(r.x, r.y, Math.cos(a) * sp, Math.sin(a) * sp, i % 3 ? c1 : c2, rand(0.011, 0.017), 0.972, 0.05);
        if (type === 'crackle') s.twinkle = true;
      }
    }
  }

  function addSpark(x, y, vx, vy, color, decay, drag, g) {
    var s = { x: x, y: y, px: x, py: y, vx: vx, vy: vy, color: color, life: 1, decay: decay, drag: drag, g: g, twinkle: false };
    sparks.push(s);
    return s;
  }

  function stepSky(dt) {
    // fade previous frame to leave trails
    sctx.globalCompositeOperation = 'destination-out';
    sctx.fillStyle = 'rgba(0,0,0,0.22)';
    sctx.fillRect(0, 0, W, H);
    sctx.globalCompositeOperation = 'lighter';

    var i, r, s, f;
    for (i = rockets.length - 1; i >= 0; i--) {
      r = rockets[i];
      var px = r.x, py = r.y;
      r.x += r.vx * dt; r.y += r.vy * dt; r.vy += r.g * dt;
      sctx.strokeStyle = 'rgba(255,243,196,0.9)'; sctx.lineWidth = 2;
      sctx.beginPath(); sctx.moveTo(px, py); sctx.lineTo(r.x, r.y); sctx.stroke();
      if (Math.random() < 0.5) addSpark(r.x, r.y, rand(-0.4, 0.4), rand(0.5, 1.2), '#F2D27A', 0.05, 0.96, 0.02);
      if (r.vy >= -0.4) { explode(r); rockets.splice(i, 1); }
    }
    for (i = sparks.length - 1; i >= 0; i--) {
      s = sparks[i];
      s.px = s.x; s.py = s.y;
      s.vx *= Math.pow(s.drag, dt); s.vy = s.vy * Math.pow(s.drag, dt) + s.g * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.life -= s.decay * dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      var alpha = s.twinkle && s.life < 0.6 ? (Math.random() < 0.5 ? 1 : 0.1) * s.life : s.life;
      sctx.globalAlpha = Math.max(0, alpha);
      sctx.strokeStyle = s.color; sctx.lineWidth = 1.8;
      sctx.beginPath(); sctx.moveTo(s.px, s.py); sctx.lineTo(s.x, s.y); sctx.stroke();
    }
    sctx.globalAlpha = 1;
    for (i = flashes.length - 1; i >= 0; i--) {
      f = flashes[i];
      var grd = sctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size);
      grd.addColorStop(0, 'rgba(255,246,214,' + (0.35 * f.life) + ')');
      grd.addColorStop(1, 'rgba(255,246,214,0)');
      sctx.fillStyle = grd;
      sctx.fillRect(f.x - f.size, f.y - f.size, f.size * 2, f.size * 2);
      f.life -= 0.08 * dt;
      if (f.life <= 0) flashes.splice(i, 1);
    }
    sctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- Confetti ---------- */
  function addPiece(x, y, vx, vy) {
    if (pieces.length > 400) return;
    pieces.push({ x: x, y: y, vx: vx, vy: vy, w: rand(7, 12), h: rand(10, 18), rot: rand(0, 6.28), vr: rand(-0.15, 0.15),
      flip: rand(0, 6.28), vf: rand(0.08, 0.2), sway: rand(0, 6.28), color: pick(PALETTE), round: Math.random() < 0.2 });
  }
  function cannon(fromLeft, count) {
    for (var i = 0; i < count; i++) {
      var a = fromLeft ? rand(-1.35, -0.55) : rand(-2.6, -1.8);
      var sp = rand(11, 20);
      addPiece(fromLeft ? -10 : W + 10, H * 0.92, Math.cos(a) * sp, Math.sin(a) * sp);
    }
  }
  function rain(count) {
    for (var i = 0; i < count; i++) addPiece(rand(0, W), rand(-H * 0.4, -20), rand(-1, 1), rand(1, 3));
  }
  function stepConfetti(dt) {
    cctx.clearRect(0, 0, W, H);
    for (var i = pieces.length - 1; i >= 0; i--) {
      var p = pieces[i];
      p.vx *= Math.pow(0.985, dt); p.vy = p.vy * Math.pow(0.985, dt) + 0.22 * dt;
      if (p.vy > 3.2) p.vy = 3.2; // terminal velocity → gentle float
      p.sway += 0.05 * dt;
      p.x += (p.vx + Math.sin(p.sway) * 0.8) * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      if (p.y > H + 30) { pieces.splice(i, 1); continue; }
      cctx.save();
      cctx.translate(p.x, p.y); cctx.rotate(p.rot); cctx.scale(1, Math.cos(p.flip));
      cctx.fillStyle = p.color;
      if (p.round) { cctx.beginPath(); cctx.arc(0, 0, p.w / 2, 0, 6.283); cctx.fill(); }
      else cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      cctx.restore();
    }
  }

  function loop(t) {
    var dt = last ? Math.min((t - last) / 16.67, 3) : 1;
    last = t;
    stepSky(dt);
    stepConfetti(dt);
    raf = requestAnimationFrame(loop);
  }

  /* ---------- Timeline ---------- */
  function showCount(text) {
    countEl.classList.remove('pop');
    countEl.textContent = text;
    void countEl.offsetWidth; // restart the animation
    countEl.classList.add('pop');
  }

  function celebrate() {
    cannon(true, 90); cannon(false, 90);
    later(function () { rain(120); }, 350);
    [0, 160, 320, 520, 760].forEach(function (d, i) {
      later(function () { launchRocket(W * (0.18 + i * 0.16), H * rand(0.16, 0.36)); }, d);
    });
    later(function () { cannon(true, 50); cannon(false, 50); }, 2600);
    intervals.push(setInterval(function () { launchRocket(); if (Math.random() < 0.5) launchRocket(); }, 900));
    later(function () {
      clearInterval(intervals.shift());
      intervals.push(setInterval(function () { launchRocket(); rain(14); }, 1800));
    }, 12000);
  }

  function run() {
    resize();
    if (reduced) { overlay.classList.add('is-cut', 'is-reveal'); return; }
    last = 0;
    raf = requestAnimationFrame(loop);
    requestAnimationFrame(function () { overlay.classList.add('is-intro'); });
    later(function () { showCount('৩'); }, 500);
    later(function () { showCount('২'); }, 1300);
    later(function () { showCount('১'); }, 2100);
    later(function () { overlay.classList.add('is-cut'); }, 2950);
    later(function () { overlay.classList.add('is-reveal'); celebrate(); }, 3400);
  }

  function stopAll() {
    cancelAnimationFrame(raf); raf = 0;
    timers.forEach(clearTimeout); timers = [];
    intervals.forEach(clearInterval); intervals = [];
    rockets = []; sparks = []; flashes = []; pieces = [];
    sctx.clearRect(0, 0, W, H); cctx.clearRect(0, 0, W, H);
    countEl.classList.remove('pop'); countEl.textContent = '';
  }

  function resetState() {
    overlay.classList.add('lx-reset');
    overlay.classList.remove('is-intro', 'is-cut', 'is-reveal');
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

  function close(keepScroll) {
    stopAll(); resetState();
    overlay.hidden = true;
    overlay.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    btn.classList.remove('is-pressing');
    if (!keepScroll) btn.focus({ preventScroll: true });
  }

  /* ---------- Rocket take-off: the button's rocket grows big and flies away ---------- */
  function flyRocket(done) {
    var icon = btn.querySelector('svg');
    if (!icon || reduced || !icon.animate) { done(); return; }
    var r = icon.getBoundingClientRect();
    var rocket = document.createElement('div');
    rocket.className = 'fly-rocket';
    rocket.setAttribute('aria-hidden', 'true');
    rocket.appendChild(icon.cloneNode(true));
    rocket.style.left = r.left + 'px'; rocket.style.top = r.top + 'px';
    rocket.style.width = r.width + 'px'; rocket.style.height = r.height + 'px';
    document.body.appendChild(rocket);

    var vw = window.innerWidth, vh = window.innerHeight;
    var big = Math.min(vw, vh) < 700 ? 6 : 8;
    var cx = vw / 2 - (r.left + r.width / 2), cy = vh / 2 - (r.top + r.height / 2);
    var ex = vw - r.left + 260, ey = -(r.top + 360);   // off the top-right corner

    var anim = rocket.animate([
      { transform: 'translate(0,0) scale(1)', easing: 'cubic-bezier(.2,.8,.3,1)' },
      { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(' + big + ')', offset: 0.42, easing: 'ease-in-out' },
      { transform: 'translate(' + (cx - 10) + 'px,' + (cy + 12) + 'px) scale(' + (big + 0.3) + ')', offset: 0.55, easing: 'cubic-bezier(.6,0,.9,.5)' },
      { transform: 'translate(' + ex + 'px,' + ey + 'px) scale(' + (big + 4) + ')' }
    ], { duration: 1700, fill: 'forwards' });

    // smoke and flame from the exhaust (bottom-left of the rocket)
    var start = performance.now();
    var trail = setInterval(function () {
      var b = rocket.getBoundingClientRect();
      var t = (performance.now() - start) / 1700;
      var size = Math.max(14, b.width * (t > 0.5 ? 0.55 : 0.35));
      var puff = document.createElement('span');
      puff.className = 'fly-puff' + (t > 0.5 ? ' hot' : '');
      puff.style.width = puff.style.height = size + 'px';
      puff.style.left = (b.left + b.width * 0.12 - size / 2) + 'px';
      puff.style.top = (b.bottom - b.height * 0.12 - size / 2) + 'px';
      document.body.appendChild(puff);
      puff.animate([
        { transform: 'scale(.5)', opacity: 0.95 },
        { transform: 'translate(' + (-size * 0.3) + 'px,' + (size * 0.4) + 'px) scale(2.2)', opacity: 0 }
      ], { duration: 900, easing: 'ease-out', fill: 'forwards' }).onfinish = function () { puff.remove(); };
    }, 28);

    anim.onfinish = function () { clearInterval(trail); rocket.remove(); };
    setTimeout(done, 1450); // open the ceremony as the rocket leaves the screen
  }

  btn.addEventListener('click', function () {
    if (btn.classList.contains('is-pressing')) return;
    btn.classList.add('is-pressing');
    flyRocket(function () { btn.classList.remove('is-pressing'); open(); });
  });

  closeBtn.addEventListener('click', function () { close(); });
  if (dlLink) dlLink.addEventListener('click', function () { close(true); });
  if (replayBtn) replayBtn.addEventListener('click', function () { stopAll(); resetState(); closeBtn.focus(); run(); });
  window.addEventListener('resize', function () { if (!overlay.hidden) resize(); });

  document.addEventListener('keydown', function (e) {
    if (overlay.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') { // keep focus inside the dialog
      var items = [closeBtn, dlLink, replayBtn].filter(Boolean);
      var idx = items.indexOf(document.activeElement);
      e.preventDefault();
      var next = e.shiftKey ? (idx <= 0 ? items.length - 1 : idx - 1) : (idx + 1) % items.length;
      items[next].focus();
    }
  });

  // Preview hook for screenshots: index.html?preview=launch
  if (/[?&]preview=launch\b/.test(location.search)) open();
})();
