# Tasks

## 1. Theme tokens (no visible change)

- [x] 1.1 Capture baseline screenshots of the current page at 1366×768 and 390×844 (saved outside the repo) for later comparison. Verify that both images exist.
- [x] 1.2 Add the theme tokens (`R G B` channel triplets such as `--hi-400`, plus `--hi-text`/`--hi-metal`) to `:root` in `css/styles.css` with today's exact values. Keep the old `--forest-*`/`--gold-*`/`--ivory*` names as the fixed brand palette for the launch ceremony. Verify that the page renders unchanged.
- [x] 1.3 Replace the palette-colored hex and `rgba()` literals in `css/styles.css` (outside the `.pm-*` phone mockup rules) with token uses, keeping neutral black/white shadows literal. Verify with `grep` that no `227,200,135`, `207,174,98`, `251,247,236`, `42,147,97` or `31,122,77` literals remain outside `.pm-*`.
- [x] 1.4 Add the `--vignette`, `--grain-opacity` and glow-strength tokens used by `.lp-bg` layers. Verify that new screenshots of the default page match the 1.1 baseline.

## 2. Preset themes

- [x] 2.1 Create `css/themes.css` with `html[data-theme=…]` blocks for `navy`, `maroon`, `teal`, `royal` and `ivory` (forest = `:root`), overriding the channel tokens (the `--hi-text`/`--hi-metal` gradients follow automatically). Link it in `index.html` after `styles.css`. Verify each by setting `data-theme` in devtools.
- [x] 2.2 Tune each preset so body text vs. `--bg` is ≥ 4.5:1 and the launch button label vs. its metal is ≥ 4.5:1. Record the measured ratios in a comment at the top of `css/themes.css`.
- [x] 2.3 Visual pass on the `ivory` light theme (vignette, glows, guest card, kicker lines, footer). Verify by screenshot at both sizes that nothing is invisible or muddy.

## 3. Theme engine and persistence

- [x] 3.1 Create `js/theme-core.js` with the preset catalogue (id, Bengali name, swatch colors), `apply(choice)`, custom palette derivation (HSL steps and luminance-based `--fg`/`--on-hi`) and the `themechange` event. Verify that `apply({id:'custom', bg:'#F5F0E1', accent:'#1F7A4D', hi:'#A8873F'})` gives dark text at ≥ 4.5:1.
- [x] 3.2 Save and load the `ccms-theme` key with validation and `try/catch`. Verify that a corrupt value (`localStorage.ccms-theme = "{bad"`), an unknown ID and blocked storage all load the default theme with no console errors.
- [x] 3.3 Load `js/theme-core.js` synchronously at the top of `<head>` in `index.html` so it applies the saved theme before first paint. Verify that after reloading with a saved `maroon` and with a saved custom palette, the theme is already set when `<body>` starts parsing.

## 4. Picker UI

- [x] 4.1 Build the theme button and panel in `js/theme.js` (appended to `<body>`) with Bengali labels (থিম পরিবর্তন, নিজস্ব রং, পটভূমি, অ্যাকসেন্ট, হাইলাইট, ডিফল্টে ফিরুন), and style them in `css/themes.css` using theme tokens. Verify that at 1366×768 and 390×844 the button covers no header, title, guest card or launch button.
- [x] 4.2 Wire up presets as a radiogroup (click, arrows, Enter/Space), the custom color inputs (live, rAF-throttled, pre-filled from the active theme) and reset. Verify each spec scenario by hand: preset switch, custom live update, reset with reload.
- [x] 4.3 Add keyboard and dismiss behavior: focus moves into the panel on open, Escape or an outside click closes it, and focus returns to the button. Verify with keyboard only.
- [x] 4.4 Hide the theme button while the launch animation plays (`body.no-scroll` without `.is-present`). Verify that during the animation it is neither visible nor reachable with Tab, and that it returns on the showcase and after the overlay closes.

## 5. Canvas motes and fixed areas

- [x] 5.1 Make `js/main.js` read mote and link colors from `--hi-300`, `--hi-400`, `--hi-500` and `--ac-500`, and refresh them (recoloring existing motes) on `themechange`. Verify that switching to `teal` turns new motes teal and mint.
- [x] 5.2 Confirm that the in-phone app screens look the same under `navy` and `ivory` as under the default. Verify with computed styles of `.pm-screen`, `.pm-welcome` and `.pm-h`.

## 6. Launch animation and showcase follow the theme

- [x] 6.1 Move the picker to the bottom-left corner (panel aligned left, z-index above the overlay). Verify the button sits in the corner and the open panel stays on screen.
- [x] 6.2 Tokenize `css/launch.css` outside the phone hardware. Add `--lx-*`, `--lx-btn*` and `--flash-*` defaults to `:root` and derive them in `theme-core.js`. Declare `--hi-text`/`--hi-metal` on `:root, .lx`. Verify with `grep` that only the logo plate and the QR white remain as literals.
- [x] 6.3 Give light themes a dark stage. Emit `html[data-theme] .lx` blocks from `deriveStage()`, and apply custom palettes as a generated `<style>`. Verify that under ivory `.lx` has `--fg: 251 247 236`, and that a custom accent reaches `.lx`.
- [x] 6.4 Add `canvasColor()` and route every forest-tuned color in `js/celebration.js` (constants, sprites, metal ramp, iris and per-frame mixes) and `js/fireworks.js` through it. Rebuild sprites and art on `themechange`. Verify that frozen frames (`?preview=launch&t=1.5|2.8|4.5`) under forest match the original pixel for pixel (≤ 3/255), and that royal and maroon frames show a recolored gateway, iris and stage.
- [x] 6.5 Show the picker on the showcase. Include it in the overlay's Tab loop, and let Escape close the panel before the overlay. Verify: picker visible once `.is-present` is set, Tab cycles close → Play Store → theme button, Escape with the panel open keeps the overlay open, and a theme change there recolors the overlay.

## 7. Integration

- [x] 7.1 Bump the `?v=` cache-busting strings for `styles.css`, `themes.css`, `launch.css`, `main.js`, `celebration.js`, `fireworks.js`, `theme-core.js` and `theme.js` in `index.html`, then run through all twelve presets, custom, reset and reload in Chrome and Firefox, plus one mobile viewport. Verify that every spec scenario in `specs/site-theming/spec.md` passes.
- [x] 7.2 Run `openspec validate add-theme-switcher --strict` and verify that it passes.

## Workflow follow-up

- Archive the change once it has been reviewed and deployed.
