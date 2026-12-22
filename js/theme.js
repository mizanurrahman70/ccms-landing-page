/* =========================================================
   Theme picker: a corner button that opens a small panel with
   the twelve preset themes, a custom colour option and reset.
   Palette logic and the saved choice live in js/theme-core.js,
   which has already applied the saved theme in <head>.
   ========================================================= */
(function () {
  'use strict';
  var T = window.CCMSTheme;
  if (!T) return;

  var current = T.current || { id: T.DEFAULT };
  var el = function (tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  };
  var swatch = function (bg, accent, hi) {
    var s = el('span', { 'class': 'tp-sw', 'aria-hidden': 'true' });
    s.style.setProperty('--sw-bg', bg); s.style.setProperty('--sw-ac', accent); s.style.setProperty('--sw-hi', hi);
    return s;
  };

  /* ---------- markup ---------- */
  var btn = el('button', {
    type: 'button', 'class': 'tp-btn', 'aria-label': 'থিম পরিবর্তন', 'aria-expanded': 'false', 'aria-controls': 'tpPanel',
    html: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.3-4-7.7-9-7.7z"/>' +
      '<circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7" r="1.2" fill="currentColor"/><circle cx="15.5" cy="7.5" r="1.2" fill="currentColor"/></svg>'
  });

  var radios = [];
  var group = el('div', { 'class': 'tp-presets', role: 'radiogroup', 'aria-labelledby': 'tpPresetsLabel' });
  T.PRESETS.forEach(function (p) {
    var r = el('button', { type: 'button', role: 'radio', 'class': 'tp-opt', 'data-id': p.id, 'aria-checked': 'false', tabindex: '-1' },
      [swatch(p.bg, p.accent, p.hi), el('span', { 'class': 'tp-name', text: p.name })]);
    radios.push(r); group.appendChild(r);
  });
  var customSw = swatch('#000', '#000', '#000');
  var customRadio = el('button', { type: 'button', role: 'radio', 'class': 'tp-opt tp-opt--custom', 'data-id': 'custom', 'aria-checked': 'false', tabindex: '-1' },
    [customSw, el('span', { 'class': 'tp-name', text: 'নিজস্ব রং' })]);
  radios.push(customRadio); group.appendChild(customRadio);

  var inputs = {};
  var field = function (key, label) {
    var id = 'tpColor-' + key;
    inputs[key] = el('input', { type: 'color', id: id, 'class': 'tp-color' });
    return el('div', { 'class': 'tp-field' }, [inputs[key], el('label', { 'for': id, text: label })]);
  };
  var custom = el('fieldset', { 'class': 'tp-custom' }, [
    el('legend', { text: 'নিজস্ব রং বেছে নিন' }),
    el('div', { 'class': 'tp-fields' }, [field('bg', 'পটভূমি'), field('accent', 'অ্যাকসেন্ট'), field('hi', 'হাইলাইট')])
  ]);
  var reset = el('button', { type: 'button', 'class': 'tp-reset', text: 'ডিফল্টে ফিরুন' });

  var panel = el('div', { id: 'tpPanel', 'class': 'tp-panel', role: 'dialog', 'aria-label': 'থিম', hidden: '' }, [
    el('p', { 'class': 'tp-title', id: 'tpPresetsLabel', text: 'থিম বেছে নিন' }), group, custom, reset
  ]);
  var wrap = el('div', { 'class': 'tp' }, [panel, btn]);
  document.body.appendChild(wrap);

  /* ---------- state ---------- */
  var baseColors = function (choice) {
    if (choice.id === 'custom') return { bg: choice.bg, accent: choice.accent, hi: choice.hi };
    var p = T.find(choice.id) || T.find(T.DEFAULT);
    return { bg: p.bg, accent: p.accent, hi: p.hi };
  };
  /* colours the custom option starts from: the last custom palette, else the active preset */
  var customDraft = current.id === 'custom' ? baseColors(current) : null;

  function fillInputs(c) {
    ['bg', 'accent', 'hi'].forEach(function (k) { inputs[k].value = c[k].toLowerCase(); });
    customSw.style.setProperty('--sw-bg', c.bg); customSw.style.setProperty('--sw-ac', c.accent); customSw.style.setProperty('--sw-hi', c.hi);
  }
  function sync() {
    radios.forEach(function (r) {
      var on = r.getAttribute('data-id') === current.id;
      r.setAttribute('aria-checked', on ? 'true' : 'false');
      r.tabIndex = on ? 0 : -1;
    });
    fillInputs(customDraft || baseColors(current));
  }
  function choose(choice, persist) {
    current = T.apply(choice);
    if (current.id === 'custom') customDraft = baseColors(current);
    if (persist !== false) T.save(current);
    sync();
    document.dispatchEvent(new CustomEvent('themechange', { detail: current }));
  }
  sync();

  /* ---------- presets: a radio group (click, arrows, Enter/Space) ---------- */
  group.addEventListener('click', function (e) {
    var r = e.target.closest('[role="radio"]'); if (!r) return;
    var id = r.getAttribute('data-id');
    if (id === 'custom') {
      var c = customDraft || baseColors(current);
      choose({ id: 'custom', bg: c.bg, accent: c.accent, hi: c.hi });
    } else choose({ id: id });
    r.focus();
  });
  group.addEventListener('keydown', function (e) {
    var i = radios.indexOf(document.activeElement); if (i < 0) return;
    var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (e.key === 'Home') d = -i; if (e.key === 'End') d = radios.length - 1 - i;
    if (d === undefined) return;
    e.preventDefault();
    radios[(i + d + radios.length) % radios.length].click();
  });

  /* ---------- custom colours: live while dragging, saved as they go ---------- */
  var frame = 0;
  custom.addEventListener('input', function () {
    if (frame) return;
    frame = requestAnimationFrame(function () {
      frame = 0;
      choose({ id: 'custom', bg: inputs.bg.value.toUpperCase(), accent: inputs.accent.value.toUpperCase(), hi: inputs.hi.value.toUpperCase() });
    });
  });

  reset.addEventListener('click', function () {
    customDraft = null;
    choose({ id: T.DEFAULT });   /* saving the default clears the stored choice */
  });

  /* ---------- open / close ---------- */
  function open() {
    panel.hidden = false; btn.setAttribute('aria-expanded', 'true');
    (radios.filter(function (r) { return r.tabIndex === 0; })[0] || radios[0]).focus();
  }
  function close(refocus) {
    if (panel.hidden) return;
    panel.hidden = true; btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus();
  }
  btn.addEventListener('click', function () { panel.hidden ? open() : close(true); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); close(true); }
  });
  document.addEventListener('pointerdown', function (e) {
    if (!panel.hidden && !wrap.contains(e.target)) close(false);
  });

  /* ---------- out of the way while the launch animation plays ----------
     Hidden from the moment the overlay opens until its showcase page is presented
     (.is-present), then available again so the theme can be changed there too. */
  var overlay = document.getElementById('launchOverlay');
  var watch = function () {
    var open = document.body.classList.contains('no-scroll');
    var busy = open && !(overlay && overlay.classList.contains('is-present'));
    if (busy) close(false);
    wrap.hidden = busy;
    wrap.classList.toggle('tp--over', open && !busy);
  };
  var mo = new MutationObserver(watch);
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  if (overlay) mo.observe(overlay, { attributes: true, attributeFilter: ['class'] });
  watch();
})();
