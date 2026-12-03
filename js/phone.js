/* Phone mockup slider: 4 app screens, auto-advance every 3 s, dots jump to a screen. */
(function () {
  var root = document.querySelector('.pm');
  if (!root) return;
  var screen = root.querySelector('.pm-screen');
  var slides = Array.prototype.slice.call(root.querySelectorAll('.pm-slide'));
  var dots = Array.prototype.slice.call(root.querySelectorAll('.pm-dots button'));
  if (!slides.length) return;

  var INTERVAL = 3000;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var idx = 0, timer = 0;

  function show(n) {
    idx = (n + slides.length) % slides.length;
    slides.forEach(function (s, k) {
      s.classList.toggle('is-active', k === idx);
      s.setAttribute('aria-hidden', k === idx ? 'false' : 'true');
    });
    dots.forEach(function (d, k) {
      d.setAttribute('aria-selected', k === idx ? 'true' : 'false');
      d.tabIndex = k === idx ? 0 : -1;
    });
    // white status bar / home indicator on the green welcome screen, dark on the app screens
    screen.classList.toggle('is-light-bar', slides[idx].getAttribute('data-bar') === 'light');
  }

  function play() {
    clearInterval(timer);
    if (!reduced && !document.hidden) timer = setInterval(function () { show(idx + 1); }, INTERVAL);
  }

  dots.forEach(function (d, k) {
    d.addEventListener('click', function () { show(k); play(); });
    d.addEventListener('keydown', function (e) {
      var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      show(idx + step); play();
      dots[idx].focus();
    });
  });

  document.addEventListener('visibilitychange', play);
  show(0);
  play();
})();
