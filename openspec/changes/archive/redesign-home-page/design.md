# Design

## Context

- This is a static page with no build step: `index.html`, `css/styles.css`, `css/launch.css` and plain `js/*.js` files loaded with `defer`. For the motivation, see proposal.md (Why).
- The home screen lives in `<main class="lp">`. The launch overlay (`#launchOverlay`) sits beside it and is driven by `js/celebration.js`, which only looks up `#launchBtn` and elements inside the overlay. So the home markup can be rebuilt freely as long as `#launchBtn` stays.
- The `.pm-*` phone styles in `css/styles.css` are shared with the overlay through `.pm-device--show` in `css/launch.css`, and `js/phone.js` looks up the first `.pm`. Both must keep working.
- `js/main.js` already binds `[data-logo]`, `[data-hotline]` and `[data-hotline-link]` from `SITE_CONFIG`. It also runs the `#lpDust` mote canvas, and pauses it while `body.no-scroll` is set.
- The fonts are Noto Serif Bengali (display) and Hind Siliguri (text). The design tokens are the `--forest-*`, `--emerald-*`, `--gold-*` and `--ivory` custom properties.

## Goals / Non-Goals

**Goals:**
- A recognisably Bangladeshi, consumer-rights look made only with CSS gradients and inline SVG.
- The whole new background costs no more to run than the current mote canvas, and runs smoothly on the event's venue laptop or projector.
- All requirements in `specs/home-page/spec.md`.

**Non-Goals:**
- Restyling the overlay, the portal ceremony or the fireworks.
- Adding pages, scroll sections, a countdown, analytics, or new fonts and libraries.

## Decisions

1. **Layout: a three-zone hero.** The left column holds the identity, title, purpose line, chips and guest invitation card. The right column holds the phone, centred on the sun disc. Under the guest card, a **journey rail** shows four stations joined by a flowing dashed line (CSS, not SVG). The large launch button sits directly beneath it at the same width (≤580px), as the step that completes the journey.
   - *Why:* tying the button to the journey turns "press to launch" into "complete the citizen's journey". That is the part of the design that only this site has.
   - *Alternative:* keep the button under the guest card and show the journey only as decoration. Rejected, because the button and the story would stay disconnected.

2. **Sun disc and stitch border as inline SVG plus CSS.** The disc is a `radial-gradient` from flag red (`--sun-600: #C8102E`, toned down to `#B3122E` on dark) to gold, set at low opacity behind `.pm`. The stitch border is one inline `<svg>` built from a single `<symbol>` (a kantha running-stitch petal and dot) repeated 24× with `<use>` and rotation. It turns with the CSS `spin` keyframe over 180s.
   - *Why:* it stays vector and sharp on projectors, needs no new assets, and one symbol keeps the markup small.
   - *Alternative:* a PNG or SVG file in `assets/`. Rejected, because it adds an asset and the colour can't be themed.

3. **Background motifs move from canvas to SVG.** The `#lpDust` canvas and its mote and link loop are removed from `main.js`. They are replaced by 6–8 absolutely positioned inline SVG line icons (tag, receipt, scale, shield), drawn with a 1px gold stroke at about 8% opacity. They drift slowly using the CSS `drift1`/`drift2` animations.
   - *Why:* this removes a per-frame JavaScript loop. Line-art motifs say "consumer rights" where the generic motes did not.
   - *Alternative:* draw the motifs on the existing canvas. Rejected, because it costs more for no visual gain.

4. **Journey animation in pure CSS.** Each station gets `animation: station 8s infinite` with a delay of `n × 2s`, and the active station glows gold. The path uses an animated `stroke-dashoffset` so the line looks like it flows. With `prefers-reduced-motion`, all stations are shown in the "done" state.
   - *Why:* no JavaScript is needed, and it is easy to pause.

5. **Invitation card**: the existing `.guest--inline` is reused with a new `::before` dashed double border (the kantha stitch) and corner ornaments taken from the stitch `<symbol>`. The markup gains no new content.

6. **Hotline and chips**: the markup uses `<a data-hotline-link><span data-hotline></span></a>`, so the existing `main.js` binding fills it in. No new JavaScript is needed. The chips are a static `<ul>`.

7. **CSS organisation**: the background, header, hero, CTA and guest sections in `styles.css` are rewritten in place. A new `/* Journey */` section and `--sun-*` tokens are added. The `.pm-*` block is left byte-identical, apart from the `.lp-phone` wrapper.

## Risks / Trade-offs

- [Red on green can clash or read as the flag itself] → Use red only in the sun-disc gradient at ≤35% opacity, never for text or buttons.
- [The journey rail crowds the layout at 1366×768] → The rail is 72px tall and uses the existing `max-height: 760px` media query to tighten spacing. Check at 1366×768 and 1280×720.
- [Removing `#lpDust` breaks `main.js`] → Remove the canvas block and the element together. `main.js` already guards it with `if (dust && …)`.
- [The overlay depends on shared `.pm-device` styles] → Leave the `.pm-*` CSS untouched. Check the overlay showcase after the change with `?preview=launch`.
- [Contrast on the gold-on-red disc area] → No text is placed over the disc. Only the phone sits on it.

## Migration Plan

This is a static deploy: replace the three files. To roll back, revert the commit on branch `version3`. Bump the `?v=` cache-busting query on the script tags so venue browsers don't serve stale JavaScript.
