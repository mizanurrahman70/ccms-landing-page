/* =========================================================
   Theme core: preset catalogue, palette derivation, saved choice.
   Loaded synchronously in <head> so a saved theme is applied
   before the first paint (no flash of the default theme).
   The picker UI lives in js/theme.js.
   css/themes.css is generated from PRESETS with derive() below:
     node js/theme-core.js > css/themes.css   (then keep the hand-written tail)
   ========================================================= */
(function (root) {
  'use strict';

  var KEY = 'ccms-theme';

  /* id, Bengali name, and the three base colours: background, accent, highlight (metal).
     'forest' is the page's own design: its tokens are hand-tuned in css/styles.css :root. */
  var PRESETS = [
    { id: 'forest', name: 'বনানী',    bg: '#04140C', accent: '#2A9361', hi: '#CFAE62' },
    { id: 'navy',   name: 'নীলাম্বর', bg: '#050D1F', accent: '#2F5FA8', hi: '#D6B46A' },
    { id: 'maroon', name: 'রক্তিম',   bg: '#1A0507', accent: '#A8323A', hi: '#D9B26A' },
    { id: 'teal',   name: 'সাগর',     bg: '#031516', accent: '#1E8C8C', hi: '#9FD8CB' },
    { id: 'royal',  name: 'রাজকীয়',  bg: '#0E0718', accent: '#6B3FA0', hi: '#D8B86E' },
    { id: 'ivory',  name: 'আইভরি',    bg: '#FBF7EC', accent: '#1F7A4D', hi: '#A8873F' },
    { id: 'midnight', name: 'রাত্রি',   bg: '#07090E', accent: '#3E5C82', hi: '#C9D1DC' },
    { id: 'sunset', name: 'গোধূলি',   bg: '#1A0B04', accent: '#C2601E', hi: '#F0C46A' },
    { id: 'rose',   name: 'গোলাপ',    bg: '#1A0611', accent: '#B83D74', hi: '#EDB9CC' },
    { id: 'olive',  name: 'জলপাই',    bg: '#0E1206', accent: '#6A8A2A', hi: '#D8C67C' },
    { id: 'sky',    name: 'আকাশ',     bg: '#F1F6FB', accent: '#1F5FA8', hi: '#9A7A35' },
    { id: 'lavender', name: 'বেগুনি', bg: '#F6F2FB', accent: '#5B3A9A', hi: '#9A7A35' }
  ];
  var DEFAULT = 'ivory';   /* light: reads best on a projector across the hall */

  /* ---------- colour helpers (sRGB 0–255 arrays) ---------- */
  function parseHex(h) {
    if (typeof h !== 'string' || !/^#[0-9a-f]{6}$/i.test(h)) return null;
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function toHex(c) {
    return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }
  var WHITE = [255, 255, 255], BLACK = [0, 0, 0], IVORY = [251, 247, 236];
  function lum(c) {
    var v = c.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function contrast(a, b) {
    var x = lum(a), y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  /* a deep, slightly tinted ink in the hue of c, for dark text on light surfaces */
  function ink(c) { return mix(mix(c, BLACK, 0.86), [20, 24, 22], 0.35); }
  /* of two candidates, the one that reads best on surface (first wins if it passes 4.5:1) */
  function readable(surface, first, second) {
    return contrast(first, surface) >= 4.5 || contrast(first, surface) >= contrast(second, surface) ? first : second;
  }

  /* lighter/darker steps of the highlight, as fractions of the way to white (+) or black (−).
     Measured from the forest gold so a custom metal behaves like the original. */
  var HI_STEPS = { '50': .82, '200': .78, 'pale': .62, '300': .58, '400': .29, '450': .14,
                   '500': 0, '550': -.15, '600': -.25, '650': -.42, '700': -.5 };
  function toHsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function fromHsl(h, s, l) {
    function f(p, q, t) {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
    }
    if (!s) return [l * 255, l * 255, l * 255];
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
  }
  /* move lightness t of the way to white (+) or black (−), keeping hue; lighter steps get a
     little more saturation, as polished metal does */
  function step(c, t) {
    var x = toHsl(c), l = t >= 0 ? x[2] + (1 - x[2]) * t : x[2] * (1 + t);
    var s = Math.min(1, x[1] * (t >= 0 ? 1 + 0.9 * t : 1 + 0.25 * -t));
    return fromHsl(x[0], s, l);
  }

  /* Build every theme token from three base colours. Returns { token: [r,g,b] | number | string }. */
  function derive(bgHex, acHex, hiHex) {
    var bg = parseHex(bgHex), ac = parseHex(acHex), hi = parseHex(hiHex);
    if (!bg || !ac || !hi) return null;
    var light = lum(bg) > 0.4;
    var t = {};
    t['bg-950'] = bg;
    if (light) {
      t['bg-900'] = mix(bg, WHITE, 0.5);
      t['bg-mid'] = mix(bg, BLACK, 0.025);
      t['bg-shade'] = mix(bg, BLACK, 0.3);
      t.glass = WHITE;
      t.shade = ink(bg);
    } else {
      t['bg-900'] = mix(bg, mix(ac, WHITE, 0.2), 0.1);
      t['bg-mid'] = mix(bg, ac, 0.06);
      t['bg-shade'] = mix(bg, BLACK, 0.5);
      t.glass = IVORY;
      t.shade = bg;
    }
    /* body text: must reach 4.5:1 on the base and on the lighter top of the gradient */
    var fg = light ? ink(bg) : IVORY;
    var alt = light ? IVORY : ink(bg);
    if (Math.min(contrast(fg, t['bg-950']), contrast(fg, t['bg-900'])) < 4.5 &&
        Math.min(contrast(alt, t['bg-950']), contrast(alt, t['bg-900'])) > Math.min(contrast(fg, t['bg-950']), contrast(fg, t['bg-900']))) fg = alt;
    t.fg = fg;

    t['ac-300'] = (function (x) { return fromHsl(x[0], x[1], x[2] + (1 - x[2]) * 0.24); })(toHsl(ac));
    t['ac-500'] = ac;
    t['ac-600'] = mix(ac, BLACK, 0.19);
    t['btn-1'] = mix(ac, WHITE, 0.03);
    t['btn-2'] = mix(ac, BLACK, 0.24);
    t['btn-3'] = mix(ac, BLACK, 0.46);
    t['on-ac'] = readable(t['btn-2'], IVORY, ink(ac));

    /* On a light page the metal scale is mirrored, so the steps used for text
       (300/400, and the title gradient) are the dark ones. */
    Object.keys(HI_STEPS).forEach(function (k) {
      t['hi-' + k] = step(hi, light ? -HI_STEPS[k] * 0.9 : HI_STEPS[k]);
    });
    if (!light) {
      /* gold text on the page must stay legible even if the chosen metal is dark */
      ['300', '400'].forEach(function (k) {
        var c = t['hi-' + k], n = 0;
        while (contrast(c, bg) < 4.5 && n++ < 10) c = mix(c, WHITE, 0.15);
        t['hi-' + k] = c;
      });
    } else {
      ['300', '400'].forEach(function (k) {
        var c = t['hi-' + k], n = 0;
        while (contrast(c, bg) < 4.5 && n++ < 10) c = mix(c, BLACK, 0.15);
        t['hi-' + k] = c;
      });
    }
    t['on-hi'] = readable(t['hi-500'], light ? IVORY : t['bg-900'], light ? ink(hi) : IVORY);

    t.vignette = light ? 0.18 : 0.55;
    t['grain-opacity'] = light ? 0.035 : 0.05;
    t['grain-blend'] = light ? 'multiply' : 'overlay';
    t.glow = light ? 0.55 : 1;

    /* the launch ceremony stage (css/launch.css .lx): near-black, warming to the page colour.
       Lightness is fixed (measured from the forest stage) so every theme stays a dark theatre. */
    var bh = toHsl(light ? stageBase(ac) : bg), bs = Math.min(bh[1], 0.7);
    [0.063, 0.040, 0.020, 0.145, 0.094, 0.053, 0.033].forEach(function (l, i) { t['lx-' + (i + 1)] = fromHsl(bh[0], bs, l); });
    t['lx-btn'] = fromHsl(bh[0], bs * 0.62, 0.106);
    t['lx-btn-hover'] = mix(t['lx-btn'], hi, 0.3);
    t['flash-1'] = step(hi, 0.9);
    t['flash-2'] = step(hi, 0.62);
    t['flash-3'] = step(hi, 0.2);
    t['flash-glow'] = step(hi, 0.5);
    return t;
  }

  /* A light page still needs a dark stage for the ceremony's light: a deep shade of the accent. */
  function stageBase(ac) { var x = toHsl(ac); return fromHsl(x[0], Math.min(x[1], 0.6), 0.047); }

  /* Tokens to set on the ceremony overlay (.lx). Null when the page tokens already suit it. */
  function deriveStage(bgHex, acHex, hiHex) {
    var bg = parseHex(bgHex), ac = parseHex(acHex);
    if (!bg || !ac || lum(bg) <= 0.4) return null;
    return derive(toHex(stageBase(ac)), acHex, hiHex);
  }

  /* ---------- canvas colours ----------
     The ceremony is drawn on canvas with colours tuned for the forest theme. canvasColor()
     moves such a colour into the active theme: golds follow the highlight, greens the accent,
     near-black greens the stage. Lightness is kept, so the lighting design stays intact.
     Neutrals, whites and other hues (the red of the fireworks) are left alone.
     Accepts and returns 'r,g,b' or '#RRGGBB'. */
  var REF = { hi: toHsl([207, 174, 98]), ac: toHsl([42, 147, 97]), bg: toHsl([4, 20, 12]) };
  var shift = null, memo = {};
  function setCanvasBase(bgHex, acHex, hiHex) {
    memo = {};
    if (bgHex.toUpperCase() === '#04140C' && acHex.toUpperCase() === '#2A9361' && hiHex.toUpperCase() === '#CFAE62') { shift = null; return; }
    var bg = parseHex(bgHex), ac = parseHex(acHex);
    shift = { hi: toHsl(parseHex(hiHex)), ac: toHsl(ac), bg: toHsl(lum(bg) > 0.4 ? stageBase(ac) : bg) };
  }
  function moveHsl(x, from, to) {
    var h = x[0] + to[0] - from[0];
    return fromHsl(h - Math.floor(h), Math.min(1, x[1] * (from[1] ? to[1] / from[1] : 1)), x[2]);
  }
  function canvasColor(c) {
    if (!shift) return c;
    if (memo[c]) return memo[c];
    var hex = c.charAt(0) === '#', rgb = hex ? parseHex(c) : c.split(',').map(Number), out = rgb;
    if (rgb && rgb.length === 3) {
      var x = toHsl(rgb), deg = x[0] * 360;
      if (x[1] >= 0.1 && x[2] <= 0.97) {
        if (deg >= 15 && deg <= 75) out = moveHsl(x, REF.hi, shift.hi);
        else if (deg >= 80 && deg <= 200) out = moveHsl(x, x[2] < 0.16 ? REF.bg : REF.ac, x[2] < 0.16 ? shift.bg : shift.ac);
      }
    }
    var r = hex ? toHex(out) : out.map(Math.round).join(',');
    memo[c] = r;
    return r;
  }

  /* token map → CSS declarations */
  function cssText(t) {
    return Object.keys(t).map(function (k) {
      var v = t[k];
      return '--' + k + ': ' + (Array.isArray(v) ? v.map(Math.round).join(' ') : v) + ';';
    });
  }

  function find(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
    return null;
  }

  /* A choice is { id: '<preset>' } or { id: 'custom', bg, accent, hi } with #RRGGBB colours. */
  function valid(choice) {
    if (!choice || typeof choice !== 'object') return false;
    if (choice.id === 'custom') return !!(parseHex(choice.bg) && parseHex(choice.accent) && parseHex(choice.hi));
    return !!find(choice.id);
  }

  /* the CSS for a theme: its page tokens, plus the ceremony stage when it needs its own */
  function themeCss(id, bgHex, acHex, hiHex) {
    var sel = 'html[data-theme="' + id + '"]', st = deriveStage(bgHex, acHex, hiHex);
    return sel + ' {\n  ' + cssText(derive(bgHex, acHex, hiHex)).join('\n  ') + '\n}' +
      (st ? '\n' + sel + ' .lx {\n  ' + cssText(st).join('\n  ') + '\n}' : '');
  }

  var STYLE_ID = 'ccms-theme-custom';
  function apply(choice, doc) {
    doc = doc || root.document;
    var html = doc.documentElement, style = doc.getElementById(STYLE_ID);
    if (!valid(choice)) choice = { id: DEFAULT };
    var base = choice.id === 'custom' ? choice : find(choice.id);
    if (choice.id === 'custom') {
      /* a custom palette is a generated stylesheet, so it reaches the ceremony overlay too */
      if (!style) {
        style = doc.createElement('style'); style.id = STYLE_ID;
        (doc.head || html).appendChild(style);
      }
      style.textContent = themeCss('custom', choice.bg, choice.accent, choice.hi);
    } else if (style) style.parentNode.removeChild(style);
    var tone = lum(parseHex(base.bg)) > 0.4 ? 'light' : 'dark';
    html.style.colorScheme = tone;
    html.setAttribute('data-tone', tone);   /* a light theme also gets a light showcase (css/launch.css) */
    html.setAttribute('data-theme', choice.id);
    setCanvasBase(base.bg, base.accent, base.hi);
    return choice;
  }

  function load() {
    try {
      var raw = root.localStorage.getItem(KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (valid(c)) return c;
      root.localStorage.removeItem(KEY);
    } catch (e) { /* storage blocked or unreadable: fall back to the default */
      try { root.localStorage.removeItem(KEY); } catch (e2) {}
    }
    return null;
  }
  function save(choice) {
    try {
      if (!choice || choice.id === DEFAULT) root.localStorage.removeItem(KEY);
      else root.localStorage.setItem(KEY, JSON.stringify(choice));
    } catch (e) { /* storage blocked: the theme still applies for this visit */ }
  }

  var api = {
    KEY: KEY, PRESETS: PRESETS, DEFAULT: DEFAULT,
    parseHex: parseHex, toHex: toHex, contrast: contrast, lum: lum,
    derive: derive, deriveStage: deriveStage, cssText: cssText, themeCss: themeCss, find: find, valid: valid,
    canvasColor: canvasColor,
    apply: apply, load: load, save: save
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    /* node js/theme-core.js → the generated preset blocks of css/themes.css */
    if (require.main === module) {
      PRESETS.forEach(function (p) {
        if (p.id === 'forest') return;   // its tokens are the hand-tuned :root of css/styles.css
        var t = derive(p.bg, p.accent, p.hi);
        console.log('/* ' + p.name + ' — body text ' + contrast(t.fg, t['bg-950']).toFixed(1) + ':1, button label ' +
          contrast(t['on-ac'], t['btn-2']).toFixed(1) + ':1, badge ' + contrast(t['on-hi'], t['hi-500']).toFixed(1) + ':1 */');
        console.log(themeCss(p.id, p.bg, p.accent, p.hi));
      });
    }
  } else {
    root.CCMSTheme = api;
    /* the event runs on the default theme only: a theme saved earlier on this browser is ignored
       (the picker, js/theme.js, is not loaded). To offer the choice again: apply(load()) and load the picker. */
    api.current = apply({ id: DEFAULT });
  }
})(typeof window !== 'undefined' ? window : globalThis);
