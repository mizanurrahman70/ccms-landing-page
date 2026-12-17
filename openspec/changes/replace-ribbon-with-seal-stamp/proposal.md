# Proposal

## Why

The launch overlay opens with a ribbon cut by gold scissors. Many launch pages use that idea, and it says nothing about this product. The app is the official DNCRP (National Consumer Rights Protection Directorate) complaint app. A government authority approves things by pressing its official seal onto a document. Replacing the ribbon with a seal stamp makes the launch moment feel like DNCRP itself is approving the app, which makes it unique to this site.

## What Changes

- **Remove** the ribbon-cutting ceremony: the Verlet satin ribbon, the gold scissors, the slit and the ribbon halves falling away (`js/celebration.js`).
- **Add** a seal-stamp ceremony on the same `#lxStage` canvas:
  1. An official document sheet (the CCMS app "approval" page) slides up onto the stage.
  2. A heavy gold-and-brass seal stamp drops from above, hovers, then presses down on the sheet with a short squash and a small camera shake.
  3. When the stamp lifts, a round red-ink DNCRP seal imprint is left on the paper. It has the DNCRP logo in the centre and ring text in Bangla ("জাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তর • অনুমোদিত"). Ink spreads into the paper and gold sparks burst out.
  4. The imprint glows, the document dissolves, and the existing phone showcase takes over.
- Fireworks and sound start at the moment of impact, not at the cut. `LxFireworks.start()` is unchanged.
- The overlay stage classes stay `is-ceremony → is-cut → is-showcase → is-present`, so CSS and the showcase don't need to change. `is-cut` now means "the seal has landed".
- The showcase timings (`SHOW` ≈ 3.35 s, `PRESENT` ≈ 5.85 s), the reduced-motion path, the `?preview=launch&t=…` hook and `__lxStats()` all stay.
- Comments that mention the ribbon or scissors are updated (the `index.html` overlay comment, the `css/launch.css` header, the `js/fireworks.js` header). The "শুভ উদ্বোধন" banner (`.hello-ribbon`) stays as it is. It is a separate decoration in the present phase.

## Capabilities

### New Capabilities
- `launch-ceremony`: the animated opening sequence of the launch overlay. It covers what plays between pressing "উদ্বোধন করুন" and the phone showcase, how it lines up with the fireworks and the stage classes, and how it behaves with reduced motion, on resize and in preview mode.

### Modified Capabilities
<!-- none: no specs exist yet in openspec/specs/ -->

## Impact

- `js/celebration.js`: most of it is rewritten. The ribbon, scissors and cut code are replaced by the document, stamp, imprint and ink code. The clock, stage classes, showcase, phone and feature cycling, open/close, keyboard handling and preview hooks are kept.
- `index.html`: the ceremony comment only. The markup does not change.
- `css/launch.css`: header comments, and the `--ry` comment ("angle after the ribbon cut").
- `js/fireworks.js`: header comment only.
- Assets: reuses `assets/logo.png` (DNCRP logo) inside the seal. No new files or dependencies.
- No change to the landing page outside the overlay, to the config, or to the Play Store and QR flows.
