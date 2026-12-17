# Tasks

## 1. Tokens and background

- [x] 1.1 Add `--sun-500/600` tokens and a `/* Journey */` section stub to `css/styles.css`; verify the page still renders unchanged in the browser
- [x] 1.2 Replace `.lp-light`, `.lp-arc` and `#lpDust` in `index.html` with the sun disc, the stitch-border SVG (one `<symbol>` repeated with `<use>`) and 6–8 motif SVGs (tag, receipt, scale, shield), all `aria-hidden="true"`; verify they are visible at 1366×768 and that the stitch ring rotates
- [x] 1.3 Remove the mote canvas block from `js/main.js`, keeping the config and logo binding; verify there are no console errors and the logo still loads

## 2. Header and hero content

- [x] 2.1 Add the ministry line under the org name in `.lp-head`; verify it shows and wraps cleanly at 375px
- [x] 2.2 Add the one-line purpose statement and the three feature chips under the `h1`; verify the page has exactly one `h1` (`document.querySelectorAll('h1').length === 1`)
- [x] 2.3 Add the hotline link (`data-hotline-link` / `data-hotline`) and verify it shows "১৬১২১" and its href is `tel:16121`
- [x] 2.4 Restyle `.guest--inline` as the invitation card with a stitched double border and corner ornaments; verify all four guest lines show and the name is still the `h2`

## 3. Complaint journey and launch button

- [x] 3.1 Build the journey rail markup: four labelled stations joined by a dashed line, with a larger `#launchBtn` directly below at the rail's width; verify that clicking the button still opens the overlay
- [x] 3.2 Add the station highlight loop and the flowing dash animation in CSS; verify the stations light up in order every 2 s
- [x] 3.3 Add the ≤860px layout, where the journey becomes a vertical or compact four-step list and the button spans the full width; verify at 375px that `document.documentElement.scrollWidth === innerWidth`
- [x] 3.4 Verify the focus ring on `#launchBtn` by tabbing to it, and that Enter opens the overlay

## 4. Responsive, motion and accessibility

- [x] 4.1 Tune the `max-height: 760px` and `max-width: 1100/860/560/360px` breakpoints; verify there is no vertical scroll and everything is visible at 1366×768 and 1280×720, and that 1920×1080 looks balanced
- [x] 4.2 Extend the `prefers-reduced-motion` rules to the sun ring, the motifs and the journey; verify with DevTools motion emulation that nothing animates and all stations show as done
- [x] 4.3 Check text contrast over the background with DevTools; verify that body text is ≥4.5:1 and large text is ≥3:1

## 5. Integration checks

- [x] 5.1 Open `index.html?preview=launch` and run a full click-through launch; verify that the portal, fireworks and the showcase phone (shared `.pm-device` styles) look unchanged
- [x] 5.2 Verify that the home phone slider still cycles every 3 s and that the dots respond to clicks and arrow keys
- [x] 5.3 Bump the `?v=` query on the script tags in `index.html` and verify that a hard reload loads the new files

## Workflow follow-up

- Archive the change after review, with `openspec archive redesign-home-page`.
