/* =========================================================
   Page behaviour: logo and links from config
   ========================================================= */
(function () {
  var cfg = window.SITE_CONFIG || {};
  var office = cfg.office || {};
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  /* Play Store link: used once a real URL is set in config.js,
     otherwise the link keeps pointing to the website. */
  var playReady = cfg.playStoreUrl && cfg.playStoreUrl.indexOf('REPLACE_WITH') === -1;
  if (playReady) $$('[data-play-link]').forEach(function (a) { a.href = cfg.playStoreUrl; });

  if (cfg.websiteUrl) {
    $$('[data-website-link]').forEach(function (a) { a.href = cfg.websiteUrl; });
    $$('[data-website-text]').forEach(function (el) { el.textContent = cfg.websiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''); });
    if (!playReady) $$('[data-play-link]').forEach(function (a) { a.href = cfg.websiteUrl; });
  }
  if (office.hotline) $$('[data-hotline]').forEach(function (el) { el.textContent = office.hotline; });
  if (office.hotlineTel) $$('[data-hotline-link]').forEach(function (a) { a.href = 'tel:' + office.hotlineTel; });

  /* Logo: use assets/logo.png if present */
  var logo = new Image();
  logo.onload = function () {
    $$('[data-logo]').forEach(function (slot) {
      slot.textContent = '';
      var img = document.createElement('img');
      img.src = logo.src;
      img.alt = 'জাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তরের লোগো';
      slot.appendChild(img);
      slot.classList.add('has-img');
    });
  };
  logo.src = 'assets/logo.png';

  /* Ambient champagne light motes drifting upward, faintly joined */
  var dust = document.getElementById('lpDust');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (dust && dust.getContext && !calm) {
    var ctx = dust.getContext('2d'), W = 0, H = 0, motes = [];
    var mouse = { x: -9999, y: -9999 };
    /* mote colours follow the theme: highlight steps and the accent (css/styles.css tokens) */
    var COLORS, LINE;
    var readColors = function () {
      var cs = getComputedStyle(document.documentElement);
      var tok = function (n, fb) { var v = cs.getPropertyValue(n).trim(); return v ? v.split(/\s+/).join(',') : fb; };
      COLORS = [tok('--hi-300', '243,226,179'), tok('--hi-400', '227,200,135'), tok('--hi-500', '207,174,98'), tok('--ac-300', '77,190,134')];
      LINE = tok('--hi-400', '227,200,135');
      for (var q = 0; q < motes.length; q++) motes[q].c = COLORS[(Math.random() * COLORS.length) | 0];
    };
    readColors();
    document.addEventListener('themechange', readColors);
    var LINK = 130;
    var size = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = dust.clientWidth; H = dust.clientHeight;
      dust.width = W * dpr; dust.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    var spawn = function (anyY) {
      return { x: Math.random() * W, y: anyY ? Math.random() * H : H + 10, r: 0.8 + Math.random() * 1.6,
        vy: 0.12 + Math.random() * 0.3, sway: Math.random() * 6.28, c: COLORS[(Math.random() * COLORS.length) | 0],
        a: 0.25 + Math.random() * 0.45 };
    };
    size();
    var count = Math.round(Math.min(70, W * H / 20000));
    for (var i = 0; i < count; i++) motes.push(spawn(true));
    window.addEventListener('resize', size);

    (function tick() {
      if (document.body.classList.contains('no-scroll')) { requestAnimationFrame(tick); return; } // hidden under the launch overlay
      ctx.clearRect(0, 0, W, H);
      var j, k, m, n, dx, dy, d;
      for (j = 0; j < motes.length; j++) {
        m = motes[j];
        m.y -= m.vy; m.sway += 0.012; m.x += Math.sin(m.sway) * 0.25;
        // motes gently lean away from the pointer
        dx = m.x - mouse.x; dy = m.y - mouse.y; d = dx * dx + dy * dy;
        if (d < 14400) { d = Math.sqrt(d) || 1; m.x += dx / d * 0.8; m.y += dy / d * 0.8; }
        if (m.y < -10) motes[j] = m = spawn(false);
      }
      ctx.lineWidth = 0.8;
      for (j = 0; j < motes.length; j++) {
        m = motes[j];
        for (k = j + 1; k < motes.length; k++) {
          n = motes[k]; dx = m.x - n.x; dy = m.y - n.y;
          if (Math.abs(dx) > LINK || Math.abs(dy) > LINK) continue;
          d = Math.sqrt(dx * dx + dy * dy);
          if (d < LINK) {
            ctx.strokeStyle = 'rgba(' + LINE + ',' + (0.07 * (1 - d / LINK)) + ')';
            ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(n.x, n.y); ctx.stroke();
          }
        }
      }
      for (j = 0; j < motes.length; j++) {
        m = motes[j];
        var g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3);
        g.addColorStop(0, 'rgba(' + m.c + ',' + m.a + ')');
        g.addColorStop(1, 'rgba(' + m.c + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 3, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(tick);
    })();

    window.addEventListener('pointermove', function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY;
    }, { passive: true });
  }
})();
