/* =========================================================
   Grand launch celebration — starts ONLY on button click.
   Fireworks bursts + brand-coloured confetti, built in CSS.
   ========================================================= */
(function () {
  var btn = document.getElementById('launchBtn');
  var overlay = document.getElementById('launchOverlay');
  var fx = document.getElementById('fxLayer');
  var closeBtn = document.getElementById('closeOverlay');
  var dlLink = document.getElementById('overlayDownload');
  if (!btn || !overlay || !fx) return;

  var timer = null;
  var built = false;

  // Deterministic pseudo-random so the pattern looks the same every launch
  function rng(seed) {
    return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  }

  function buildParticles() {
    if (built) return;
    built = true;
    var r = rng(11);
    var frag = document.createDocumentFragment();

    var sparkColors = [
      ['#F2D27A', '#FFF3C4'], ['#B9F2D1', '#FFFFFF'], ['#65B99A', '#B9F2D1'],
      ['#F2D27A', '#B9F2D1'], ['#FFFFFF', '#F2D27A']
    ];
    var spots = [
      { x: '18%', y: '28%', d: 0.0,  s: 1.1 },
      { x: '80%', y: '22%', d: 0.45, s: 1.0 },
      { x: '50%', y: '14%', d: 0.9,  s: 0.8 },
      { x: '30%', y: '64%', d: 1.35, s: 0.9 },
      { x: '72%', y: '60%', d: 1.75, s: 1.05 },
      { x: '90%', y: '78%', d: 0.25, s: 0.75 },
      { x: '8%',  y: '80%', d: 2.05, s: 0.8 }
    ];

    spots.forEach(function (p, i) {
      var pal = sparkColors[i % sparkColors.length];
      var burst = document.createElement('div');
      burst.className = 'burst';
      burst.style.left = p.x;
      burst.style.top = p.y;
      burst.style.transform = 'scale(' + p.s + ')';

      var flash = document.createElement('div');
      flash.className = 'flash';
      flash.style.animationDelay = p.d + 's';
      burst.appendChild(flash);

      for (var k = 0; k < 16; k++) {
        var arm = document.createElement('div');
        arm.className = 'arm';
        arm.style.transform = 'rotate(' + (k * 22.5) + 'deg)';
        var spark = document.createElement('div');
        var c = pal[k % 2];
        spark.className = 'spark';
        spark.style.background = c;
        spark.style.boxShadow = '0 0 8px ' + c;
        spark.style.animationDelay = p.d + 's';
        arm.appendChild(spark);
        burst.appendChild(arm);
      }
      frag.appendChild(burst);
    });

    var confColors = ['#4B925D', '#65B99A', '#B9F2D1', '#F2D27A', '#D9B45A', '#FFFFFF'];
    for (var i = 0; i < 64; i++) {
      var w = 6 + Math.round(r() * 6);
      var conf = document.createElement('div');
      conf.className = 'conf' + (i % 2 === 0 ? ' sway' : '');
      conf.style.left = (r() * 100).toFixed(1) + '%';
      conf.style.width = w + 'px';
      conf.style.height = (w + 4 + Math.round(r() * 8)) + 'px';
      conf.style.background = confColors[i % confColors.length];
      conf.style.animationDuration = (3.6 + r() * 3.4).toFixed(2) + 's';
      conf.style.animationDelay = (r() * 2.6).toFixed(2) + 's';
      conf.style.borderRadius = i % 5 === 0 ? '50%' : '2px';
      frag.appendChild(conf);
    }
    fx.appendChild(frag);
  }

  // Re-trigger CSS animations each time the overlay opens
  function restartAnimations() {
    overlay.querySelectorAll('.ov-text, .ov-icon').forEach(function (el) {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });
  }

  function open() {
    buildParticles();
    overlay.hidden = false;
    document.body.classList.add('no-scroll');
    restartAnimations();
    closeBtn.focus();
  }

  function close(keepScroll) {
    clearTimeout(timer);
    overlay.hidden = true;
    document.body.classList.remove('no-scroll');
    btn.classList.remove('is-pressing');
    if (!keepScroll) btn.focus({ preventScroll: true });
  }

  btn.addEventListener('click', function () {
    if (btn.classList.contains('is-pressing')) return;
    btn.classList.add('is-pressing');
    clearTimeout(timer);
    timer = setTimeout(function () {
      btn.classList.remove('is-pressing');
      open();
    }, 650);
  });

  closeBtn.addEventListener('click', function () { close(); });
  if (dlLink) dlLink.addEventListener('click', function () { close(true); });

  document.addEventListener('keydown', function (e) {
    if (overlay.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    // Keep focus inside the dialog
    if (e.key === 'Tab') {
      var items = [closeBtn, dlLink].filter(Boolean);
      var idx = items.indexOf(document.activeElement);
      e.preventDefault();
      var next = e.shiftKey ? (idx <= 0 ? items.length - 1 : idx - 1) : (idx + 1) % items.length;
      items[next].focus();
    }
  });
})();
