/* =========================================================
   Fireworks + confetti, started the instant the seal stamp lands.
   The visual effect is the original launch fireworks. The opening
   salvo bursts straight away (no rise time); a few rockets follow,
   then the show ends by itself after ~4 s and fades out.

   Sound is synthesised with Web Audio (no files to load) and is
   triggered by the same call that draws each burst, so it can't
   drift. Each burst = sharp crack + low chest thump + mid blast,
   sent through an outdoor reverb with building echoes.
   API: window.LxFireworks.unlock() / .start() / .stop()
   ========================================================= */
(function () {
  var overlay = document.getElementById('launchOverlay');
  var sky = document.getElementById('lxSky');
  var conf = document.getElementById('lxConfetti');
  if (!overlay || !sky || !conf || !sky.getContext) return;

  var sctx = sky.getContext('2d');
  var cctx = conf.getContext('2d');

  var GOLD = ['#D9A21B', '#C9A23A', '#E8B931'];
  var PALETTE = ['#D9A21B', '#E8B931', '#C9A23A', '#2F8F5A', '#1C7C4A', '#4B925D', '#E03A3E'];
  var TYPES = ['peony', 'peony', 'ring', 'willow', 'crackle'];
  var W = 0, H = 0, DPR = 1;
  var rockets = [], sparks = [], flashes = [], pieces = [];
  var raf = 0, last = 0, timers = [], pending = 0, active = false;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function later(fn, ms) {
    pending++;
    timers.push(setTimeout(function () { pending--; fn(); }, ms));
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = overlay.clientWidth; H = overlay.clientHeight;
    [sky, conf].forEach(function (c) {
      c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
    });
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  /* =========================================================
     Sound (Web Audio)
     ========================================================= */
  var AC = window.AudioContext || window.webkitAudioContext;
  var actx = null, noiseBuf = null, irBuf = null;
  var bus = null;          // { in, dry, wet, verb, comp } for the current show
  var voices = 0, MAX_VOICES = 18;

  function audioReady() { return actx && bus && actx.state === 'running'; }

  // Outdoor impulse response: a few discrete echoes off buildings, then a
  // diffuse tail that loses its highs as it decays (air absorption).
  function makeIR() {
    var sr = actx.sampleRate, len = Math.floor(sr * 2.8);
    var buf = actx.createBuffer(2, len, sr);
    var echoes = [[0.11, 0.42], [0.23, 0.3], [0.37, 0.22], [0.58, 0.14], [0.86, 0.08]];
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch), lp = 0;
      for (var i = 0; i < len; i++) {
        var t = i / sr;
        var n = (Math.random() * 2 - 1) * Math.exp(-t / 0.55) * (t < 0.02 ? t / 0.02 : 1);
        var k = 0.5 * Math.exp(-t / 0.7) + 0.04;   // one-pole low-pass, darker over time
        lp += k * (n - lp);
        d[i] = lp * 0.55;
      }
      echoes.forEach(function (e) {
        var at = Math.floor((e[0] + (ch ? 0.013 : 0)) * sr), a = e[1];
        for (var j = 0; j < sr * 0.06 && at + j < len; j++) {
          d[at + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / (sr * 0.012));
        }
      });
    }
    return buf;
  }

  // Must be called from a user gesture (the launch button click) so browsers allow playback.
  function unlock() {
    if (!AC) return;
    try {
      if (!actx) {
        actx = new AC();
        var len = actx.sampleRate * 3;
        noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        irBuf = makeIR();
      }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { actx = null; }
  }

  function openBus() {
    if (!actx) return;
    var b = {};
    b.comp = actx.createDynamicsCompressor();
    b.comp.threshold.value = -10; b.comp.knee.value = 8; b.comp.ratio.value = 4;
    b.comp.attack.value = 0.002; b.comp.release.value = 0.3;
    b.out = actx.createGain(); b.out.gain.value = 0.9;
    b.in = actx.createGain();
    b.dry = actx.createGain(); b.dry.gain.value = 0.75;
    b.wet = actx.createGain(); b.wet.gain.value = 0.6;
    b.verb = actx.createConvolver(); b.verb.buffer = irBuf;
    b.in.connect(b.dry); b.in.connect(b.verb); b.verb.connect(b.wet);
    b.dry.connect(b.comp); b.wet.connect(b.comp); b.comp.connect(b.out); b.out.connect(actx.destination);
    bus = b;
  }
  function closeBus() {
    if (!bus) return;
    var b = bus, now = actx.currentTime;
    b.out.gain.cancelScheduledValues(now);
    b.out.gain.setValueAtTime(b.out.gain.value, now);
    b.out.gain.linearRampToValueAtTime(0, now + 0.3);
    setTimeout(function () { try { b.out.disconnect(); } catch (e) {} }, 500);
    bus = null; voices = 0;
  }

  function voice(dur) {
    if (voices >= MAX_VOICES) return false;
    voices++;
    setTimeout(function () { voices = Math.max(0, voices - 1); }, dur * 1000);
    return true;
  }
  function noise(t0, dur) {
    var src = actx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = rand(0.92, 1.08);
    src.start(t0, Math.random() * 2, dur);
    return src;
  }
  function filter(type, f, q) {
    var n = actx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q != null) n.Q.value = q;
    return n;
  }
  function env(t, peak, attack, decay) {
    var g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return g;
  }
  // per-burst stereo position, then into the shared reverb bus
  function sendTo(node, x) {
    if (actx.createStereoPanner) {
      var p = actx.createStereoPanner();
      p.pan.value = W ? Math.max(-0.7, Math.min(0.7, (x / W) * 2 - 1)) : 0;
      node.connect(p); p.connect(bus.in);
    } else node.connect(bus.in);
  }

  // A shell bursting overhead. `size` 0.6–1.2 scales loudness and depth.
  function sndBurst(x, size) {
    if (!audioReady() || !voice(3)) return;
    var t = actx.currentTime + 0.005, mix = actx.createGain();
    mix.gain.value = size;
    sendTo(mix, x);

    // 1) the crack: very short, bright transient
    var c = noise(t, 0.03), chp = filter('highpass', 1800), ce = env(t, 0.9, 0.0008, 0.035);
    c.connect(chp); chp.connect(ce); ce.connect(mix);

    // 2) the thump you feel: low-passed noise falling in pitch
    var b = noise(t, 0.9), blp = filter('lowpass', 220, 0.9), be = env(t, 1.4, 0.004, 0.55);
    blp.frequency.setValueAtTime(240, t);
    blp.frequency.exponentialRampToValueAtTime(55, t + 0.5);
    b.connect(blp); blp.connect(be); be.connect(mix);

    // 3) the blast body: mid band that rolls off quickly
    var m = noise(t, 1.2), mbp = filter('bandpass', 900, 0.7), me = env(t, 0.5, 0.003, 0.32);
    mbp.frequency.setValueAtTime(1300, t);
    mbp.frequency.exponentialRampToValueAtTime(380, t + 0.35);
    m.connect(mbp); mbp.connect(me); me.connect(mix);
  }

  // dense glitter crackle (crackle shells): many tiny pops with uneven timing
  function sndCrackle(x, delay, dur) {
    if (!audioReady() || !voice(delay + dur + 0.2)) return;
    var t0 = actx.currentTime + delay, n = 70 + (Math.random() * 50 | 0);
    var bp = filter('highpass', 1400), g = actx.createGain();
    g.gain.value = 0.32;
    bp.connect(g); sendTo(g, x);
    for (var i = 0; i < n; i++) {
      var t = t0 + Math.pow(Math.random(), 1.3) * dur;
      var s = noise(t, 0.008), e = env(t, rand(0.15, 1), 0.0004, rand(0.003, 0.009));
      s.connect(e); e.connect(bp);
    }
  }

  // soft sizzle of falling gold (willow shells)
  function sndSizzle(x, dur) {
    if (!audioReady() || !voice(dur + 0.3)) return;
    var t = actx.currentTime + 0.15, s = noise(t, dur + 0.2);
    var hp = filter('highpass', 5200), g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(hp); hp.connect(g); sendTo(g, x);
  }

  // mortar lift: a dull low thud plus a faint airy rise
  function sndLift(x, flight) {
    if (!audioReady() || !voice(flight + 0.2)) return;
    var t = actx.currentTime + 0.003;
    var th = noise(t, 0.25), lp = filter('lowpass', 160, 0.8), te = env(t, 0.5, 0.003, 0.16);
    th.connect(lp); lp.connect(te); sendTo(te, x);
    var h = noise(t, flight), bp = filter('bandpass', 1800, 1.4), he = actx.createGain();
    bp.frequency.setValueAtTime(1200, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + flight);
    he.gain.setValueAtTime(0.0001, t);
    he.gain.exponentialRampToValueAtTime(0.025, t + 0.1);
    he.gain.exponentialRampToValueAtTime(0.0001, t + flight);
    h.connect(bp); bp.connect(he); sendTo(he, x);
  }

  // confetti cannon: a short, papery pop
  function sndPop() {
    if (!audioReady() || !voice(0.4)) return;
    var t = actx.currentTime, n = noise(t, 0.3);
    var bp = filter('bandpass', 1100, 0.9), e = env(t, 0.28, 0.002, 0.12);
    n.connect(bp); bp.connect(e); e.connect(bus.in);
  }

  /* =========================================================
     Fireworks (original effect)
     ========================================================= */
  function launchRocket(x, targetY) {
    x = x == null ? rand(W * 0.15, W * 0.85) : x;
    targetY = targetY == null ? rand(H * 0.15, H * 0.45) : targetY;
    var g = 0.12, dist = H - targetY, vy = -Math.sqrt(2 * g * dist);
    rockets.push({ x: x, y: H + 10, vx: rand(-0.6, 0.6), vy: vy, g: g, color: pick(PALETTE), type: pick(TYPES) });
    sndLift(x, Math.max(0.3, (-vy / g) * 0.01667));   // flight time, in seconds
  }

  // burst a shell directly in the sky, with no rise (used for the opening salvo)
  function burstAt(x, y, type) {
    explode({ x: x, y: y, color: pick(PALETTE), type: type || pick(TYPES) });
  }

  function explode(r) {
    var type = r.type, n, i, a, sp;
    var c1 = r.color, c2 = pick(PALETTE);
    flashes.push({ x: r.x, y: r.y, life: 1, size: type === 'willow' ? 130 : 100 });
    sndBurst(r.x, type === 'willow' || type === 'peony' ? rand(0.95, 1.15) : rand(0.7, 0.9));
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
      sndSizzle(r.x, 1.8);
    } else {
      n = type === 'crackle' ? 70 : 110;
      for (i = 0; i < n; i++) {
        a = rand(0, Math.PI * 2); sp = Math.pow(Math.random(), 0.45) * 5.4;
        var s = addSpark(r.x, r.y, Math.cos(a) * sp, Math.sin(a) * sp, i % 3 ? c1 : c2, rand(0.011, 0.017), 0.972, 0.05);
        if (type === 'crackle') s.twinkle = true;
      }
      // sparks start twinkling once life < 0.6 (≈0.45 s) and are gone by ≈1.2 s
      if (type === 'crackle') sndCrackle(r.x, 0.45, 0.8);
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
    sctx.globalCompositeOperation = 'source-over';

    var i, r, s, f;
    for (i = rockets.length - 1; i >= 0; i--) {
      r = rockets[i];
      var px = r.x, py = r.y;
      r.x += r.vx * dt; r.y += r.vy * dt; r.vy += r.g * dt;
      sctx.strokeStyle = 'rgba(201,162,58,0.9)'; sctx.lineWidth = 2;
      sctx.beginPath(); sctx.moveTo(px, py); sctx.lineTo(r.x, r.y); sctx.stroke();
      if (Math.random() < 0.5) addSpark(r.x, r.y, rand(-0.4, 0.4), rand(0.5, 1.2), '#D9A21B', 0.05, 0.96, 0.02);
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
      grd.addColorStop(0, 'rgba(242,210,122,' + (0.3 * f.life) + ')');
      grd.addColorStop(1, 'rgba(242,210,122,0)');
      sctx.fillStyle = grd;
      sctx.fillRect(f.x - f.size, f.y - f.size, f.size * 2, f.size * 2);
      f.life -= 0.08 * dt;
      if (f.life <= 0) flashes.splice(i, 1);
    }
    sctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- Confetti (original effect) ---------- */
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
    if (!active) return;
    var dt = last ? Math.min((t - last) / 16.67, 3) : 1;
    last = t;
    stepSky(dt);
    stepConfetti(dt);
    // the show is over once nothing is scheduled or on screen: stop drawing
    if (!pending && !rockets.length && !sparks.length && !flashes.length && !pieces.length) {
      active = false; raf = 0;
      sctx.clearRect(0, 0, W, H);
      return;
    }
    raf = requestAnimationFrame(loop);
  }

  /* ---------- Timeline: instant salvo, a short follow-up, then done ---------- */
  function celebrate() {
    // t = 0: first shell bursts on the same frame as the cut
    burstAt(W * 0.5, H * 0.24, 'peony');
    cannon(true, 90); cannon(false, 90); sndPop();
    [[90, 0.26, 0.3, 'ring'], [190, 0.74, 0.28, 'peony'], [320, 0.36, 0.18, 'crackle'], [460, 0.64, 0.2, 'willow']]
      .forEach(function (s) { later(function () { burstAt(W * s[1], H * s[2], s[3]); }, s[0]); });
    later(function () { rain(120); }, 300);
    // a few rockets rise after the salvo, so the sky keeps moving briefly
    [700, 1150, 1600, 2100, 2600].forEach(function (d) { later(function () { launchRocket(); }, d); });
    later(function () { cannon(true, 40); cannon(false, 40); sndPop(); }, 1800);
  }

  function start() {
    stop();
    active = true;
    resize();
    unlock();
    openBus();
    last = 0;
    celebrate();
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    active = false;
    cancelAnimationFrame(raf); raf = 0;
    timers.forEach(clearTimeout); timers = []; pending = 0;
    rockets = []; sparks = []; flashes = []; pieces = [];
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, sky.width, sky.height);
    cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.clearRect(0, 0, conf.width, conf.height);
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0); cctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    closeBus();
  }

  window.addEventListener('resize', function () { if (active) resize(); });
  // pause sound while the tab is hidden; rAF pauses the visuals on its own
  document.addEventListener('visibilitychange', function () {
    if (!actx) return;
    if (document.hidden) actx.suspend(); else actx.resume();
  });

  window.LxFireworks = { unlock: unlock, start: start, stop: stop };
})();
