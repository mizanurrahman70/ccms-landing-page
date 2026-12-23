/* =========================================================
   Fit to screen
   At the ceremony the page is shown in a browser window on a projector or a 70-inch TV.
   Everything must be on screen without scrolling (the guest card, the launch button, the
   feature list, the QR code), and as large as the screen allows so it reads from the back
   of the hall. This scales the content (CSS zoom, so text stays sharp) to the largest size
   that still fits the window: it shrinks on a short window and grows on a big one.
   Small screens (single column) keep their own layout and scroll as usual.
   ========================================================= */
(function () {
  'use strict';
  var MIN = 0.55;            // never smaller than this: past it, scrolling is better
  var MAX = 1.8;             // never larger than this, however big the screen
  var EDGE = 16;             // keep this much clear of the window's left and right edges
  var wide = window.matchMedia('(min-width: 861px)');
  var lp = document.querySelector('.lp');
  var parts = lp ? lp.querySelectorAll('.lp-head, .lp-hero, .lp-foot') : [];
  var overlay = document.getElementById('launchOverlay');
  var show = overlay && overlay.querySelector('.lx-show');
  var copy = overlay && overlay.querySelector('.show-copy');
  var slot = overlay && overlay.querySelector('.phone-slot');

  function setZoom(els, z) {
    for (var i = 0; i < els.length; i++) els[i].style.zoom = z == null ? '' : String(z);
  }
  function inside(el) {
    var r = el.getBoundingClientRect();
    return r.left >= EDGE - 1 && r.right <= window.innerWidth - EDGE + 1;
  }
  /* largest zoom in [MIN, max] for which fits() holds; a few layouts, only on resize */
  function search(els, max, fits) {
    setZoom(els, max);
    if (fits()) return max;
    var lo = MIN, hi = max;
    for (var i = 0; i < 10; i++) {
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
    var copyCol = lp.querySelector('.lp-copy'), phone = lp.querySelector('.pm');
    lp.style.minHeight = '0';      // measure the content itself, not the full-height page
    search(parts, MAX, function () {
      return lp.getBoundingClientRect().height <= H + 1 &&
        (!copyCol || inside(copyCol)) && (!phone || inside(phone));
    });
    lp.style.minHeight = '';
  }

  function fitShowcase() {
    if (!copy || overlay.hidden) return;
    copy.style.zoom = '';
    if (!wide.matches) return;
    search([copy], MAX, function () {
      return show.scrollHeight <= show.clientHeight + 1 && inside(copy) && (!slot || inside(slot));
    });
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
