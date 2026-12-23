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
  var dl = overlay && overlay.querySelector('.show-dl');           // the QR box, in its own column on wide screens
  var accent = overlay && overlay.querySelector('.show-title .accent');

  function setZoom(els, z) {
    for (var i = 0; i < els.length; i++) els[i].style.zoom = z == null ? '' : String(z);
  }
  function inside(el, edge) {
    var r = el.getBoundingClientRect(), e = edge == null ? EDGE : edge;
    return r.left >= e - 1 && r.right <= window.innerWidth - e + 1;
  }
  /* the one-line title must not run under the QR box beside it (fine when the box sits below) */
  function apart(a, b) {
    if (!a || !b) return true;
    var r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    return r.right <= q.left - 24 || r.bottom <= q.top || r.top >= q.bottom;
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
    var copyCol = lp.querySelector('.lp-copy'), phone = lp.querySelector('.pm'), title = lp.querySelector('.lp-title');
    var clear = function () {   // the one-line title must not run into the phone
      return !title || !phone || title.getBoundingClientRect().right <= phone.getBoundingClientRect().left - 24;
    };
    lp.style.minHeight = '0';      // measure the content itself, not the full-height page
    search(parts, MAX, function () {
      return lp.getBoundingClientRect().height <= H + 1 &&
        (!copyCol || inside(copyCol)) && (!phone || inside(phone)) && clear();
    });
    lp.style.minHeight = '';
  }

  function fitShowcase() {
    if (!copy || overlay.hidden) return;
    copy.style.zoom = '';
    if (!wide.matches) return;
    var room = Math.max(EDGE, Math.round(window.innerWidth * 0.035));   // the phone and the QR box keep clear of the screen's sides
    search([copy], MAX, function () {
      return show.scrollHeight <= show.clientHeight + 1 && inside(copy) && (!slot || inside(slot, room)) &&
        (!dl || inside(dl, room)) && apart(accent, dl);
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
