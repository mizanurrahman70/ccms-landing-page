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

  /* Ambient light motes drifting upward, joined by faint lines like a network */
  var dust = document.getElementById('lpDust');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (dust && dust.getContext && !calm) {
    var ctx = dust.getContext('2d'), W = 0, H = 0, motes = [];
    var mouse = { x: -9999, y: -9999 };
    var COLORS = ['242,210,122', '217,180,90', '101,185,154', '75,146,93'];
    var LINK = 130;
    var size = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = dust.clientWidth; H = dust.clientHeight;
      dust.width = W * dpr; dust.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    var spawn = function (anyY) {
      return { x: Math.random() * W, y: anyY ? Math.random() * H : H + 10, r: 1.2 + Math.random() * 2.4,
        vy: 0.12 + Math.random() * 0.3, sway: Math.random() * 6.28, c: COLORS[(Math.random() * COLORS.length) | 0],
        a: 0.35 + Math.random() * 0.45 };
    };
    size();
    var count = Math.round(Math.min(80, W * H / 16000));
    for (var i = 0; i < count; i++) motes.push(spawn(true));
    window.addEventListener('resize', size);

    (function tick() {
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
            ctx.strokeStyle = 'rgba(58,122,76,' + (0.16 * (1 - d / LINK)) + ')';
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

    /* soft spotlight follows the pointer */
    var lp = document.querySelector('.lp');
    window.addEventListener('pointermove', function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY;
      if (lp) { lp.style.setProperty('--mx', e.clientX + 'px'); lp.style.setProperty('--my', e.clientY + 'px'); }
    }, { passive: true });
  }
})();
