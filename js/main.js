/* =========================================================
   Page behaviour: logo, hotline and links from config.
   The home background is pure CSS/SVG (css/styles.css), no script.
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
})();
