/* =========================================================
   Fit to screen
   At the ceremony the page is shown in a browser window on a projector or TV, where the
   window is often much shorter than the screen (title bar, tabs, taskbar). Nothing may be
   cut off there: the guest card, the launch button, the feature list and the QR code must
   all be on screen without scrolling. When the content is taller than the window, this
   shrinks it (CSS zoom, so it stays sharp) just enough to fit; it never enlarges past the
   size the stylesheet chose. Small screens (single column) scroll as usual.
   ========================================================= */
(function () {
  'use strict';
  var MIN = 0.55;                                   // never smaller than this: past it, scrolling is better
  var wide = window.matchMedia('(min-width: 861px)');
  var lp = document.querySelector('.lp');
  var parts = lp ? lp.querySelectorAll('.lp-head, .lp-hero, .lp-foot') : [];
  var overlay = document.getElementById('launchOverlay');
  var show = overlay && overlay.querySelector('.lx-show');
  var copy = overlay && overlay.querySelector('.show-copy');

  function setZoom(els, z) {
    for (var i = 0; i < els.length; i++) els[i].style.zoom = z == null ? '' : String(z);
  }
  /* largest zoom in [MIN, max] for which fits() holds; a few layouts, only on resize */
  function search(els, max, fits) {
    setZoom(els, max);
    if (fits()) return max;
    var lo = MIN, hi = max;
    for (var i = 0; i < 9; i++) {
      var mid = (lo + hi) / 2;
      setZoom(els, mid);
      if (fits()) lo = mid; else hi = mid;
    }
    setZoom(els, lo);
    return lo;
  }

  function fitLanding() {
    if (!lp) return;
    setZoom(parts, null);
    if (!wide.matches) return;
    var H = window.innerHeight;
    search(parts, 1, function () { return lp.getBoundingClientRect().height <= H + 1; });
  }

  function fitShowcase() {
    if (!copy || overlay.hidden) return;
    copy.style.zoom = '';
    if (!wide.matches) return;
    var pref = parseFloat(getComputedStyle(copy).zoom) || 1;   // the size the stylesheet chose for this screen
    search([copy], pref, function () { return show.scrollHeight <= show.clientHeight + 1; });
  }

  function fitAll() { fitLanding(); fitShowcase(); }

  var queued = 0;
  function queue() { if (!queued) queued = requestAnimationFrame(function () { queued = 0; fitAll(); }); }

  window.addEventListener('resize', queue);
  if (wide.addEventListener) wide.addEventListener('change', queue);
  /* Bengali web fonts change line heights: measure again once they are in */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  window.addEventListener('load', queue);
  document.addEventListener('themechange', queue);
  /* the showcase has no size while the overlay is hidden: fit it the moment it opens, before the
     phone's resting slot is measured for its flight (celebration.js, at .is-showcase) */
  if (overlay && window.MutationObserver) {
    new MutationObserver(function () { if (!overlay.hidden) fitShowcase(); })
      .observe(overlay, { attributes: true, attributeFilter: ['hidden'] });
  }
  fitAll();
})();
