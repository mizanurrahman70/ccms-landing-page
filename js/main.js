/* =========================================================
   Page behaviour: config wiring, nav, reveals, image slots, QR
   ========================================================= */
(function () {
  var cfg = window.SITE_CONFIG || {};
  var office = cfg.office || {};
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  var bnDigits = function (s) { return String(s).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); };

  /* ---------- Fill in links and contact details from config ---------- */
  var playReady = cfg.playStoreUrl && cfg.playStoreUrl.indexOf('REPLACE_WITH') === -1;
  $$('[data-play-link]').forEach(function (a) {
    if (playReady) a.href = cfg.playStoreUrl;
    else a.addEventListener('click', function (e) { e.preventDefault(); });
  });
  if (cfg.websiteUrl) {
    $$('[data-website-link]').forEach(function (a) { a.href = cfg.websiteUrl; });
    $$('[data-website-text]').forEach(function (el) { el.textContent = cfg.websiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''); });
  }
  if (cfg.webAppUrl) $$('[data-webapp-link]').forEach(function (a) { a.href = cfg.webAppUrl; });
  if (office.hotline) $$('[data-hotline]').forEach(function (el) { el.textContent = office.hotline; });
  if (office.hotlineTel) $$('[data-hotline-link]').forEach(function (a) { a.href = 'tel:' + office.hotlineTel; });
  if (office.email) {
    $$('[data-email]').forEach(function (el) { el.textContent = office.email; });
    $$('[data-email-link]').forEach(function (a) { a.href = 'mailto:' + office.email; });
  }
  if (office.address) $$('[data-address]').forEach(function (el) { el.textContent = office.address; });
  if (office.ministry) $$('[data-ministry]').forEach(function (el) { el.textContent = office.ministry; });
  $$('[data-year]').forEach(function (el) { el.textContent = bnDigits(new Date().getFullYear()); });

  /* ---------- Logo: use assets/logo.png if present ---------- */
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

  /* ---------- Screenshots: show real image, else keep placeholder ---------- */
  $$('img[data-screenshot]').forEach(function (img) {
    var fallback = img.nextElementSibling;
    var ok = function () { if (fallback) fallback.style.display = 'none'; };
    var fail = function () { img.remove(); };
    if (img.complete) { img.naturalWidth ? ok() : fail(); }
    else { img.addEventListener('load', ok); img.addEventListener('error', fail); }
  });

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- QR code ---------- */
  var qrBox = document.getElementById('qrBox');
  if (qrBox) {
    if (cfg.useQrImage) {
      qrBox.innerHTML = '<img src="assets/qr.png" alt="Google Play ডাউনলোডের QR কোড">';
    } else if (playReady) {
      var draw = function () {
        if (!window.QRCode) return;
        qrBox.innerHTML = '';
        new window.QRCode(qrBox, { text: cfg.playStoreUrl, width: 92, height: 92, colorDark: '#12321F', colorLight: '#FFFFFF' });
        qrBox.setAttribute('title', 'Google Play ডাউনলোডের QR কোড');
      };
      if (window.QRCode) draw(); else window.addEventListener('load', draw);
    }
    // Otherwise the dashed placeholder stays until a real link is configured.
  }
})();
