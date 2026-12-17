# Proposal

## Why

The launch overlay now opens with DNCRP pressing its seal onto an approval document. That says "approved", but it doesn't say "digital". The CCMS app moves DNCRP's complaint service online, so a **Digital Portal** fits the launch better: the DNCRP logo sits at its centre, the portal slowly opens, and the CCMS app comes out of it into the citizen's hands. That shows DNCRP opening a new digital door, and the fireworks and a cinematic sound make it a launch moment.

## What Changes

- **Remove** the seal-stamp ceremony from `js/celebration.js`: the document sheet, the brass stamp, the slam and shake, the red-ink imprint and the ink bleed.
- **Add** a digital-portal ceremony on the same `#lxStage` canvas, in the site's forest-green and gold palette:
  1. **Portal forms**: gold and green light particles stream in and draw a round portal in the centre of the screen. It has a glowing outer ring, a rotating segmented "digital" ring with tick marks and data dots, and a faint circuit or hex pattern inside.
  2. **DNCRP logo**: the DNCRP logo (`assets/logo.png`) appears in the centre of the portal, revealed by a scan line, and glows softly.
  3. **Portal opens slowly**: the rings spin up and the centre disc carrying the logo splits into two halves that slide apart over about 1.4 s. A bright tunnel of light is revealed behind them.
  4. **The phone comes out**: the existing CCMS smartphone (with the real app screens) starts small, deep inside the portal's opening, comes toward the viewer, and then settles into its slot. **The introduction content on the right side** (greeting banner, title, description, feature list, QR and Play Store box) appears beside it as it does today. On narrow screens the content is stacked below the phone.
  5. **Fireworks and cinematic sound**: a low cinematic swell builds while the portal opens. When the phone breaks out of the portal there is a deep cinematic hit with a flash of light, and the existing fireworks start at the same moment.
- **Add** cinematic sound cues to `js/fireworks.js`. They are synthesised with Web Audio on the same audio graph as the fireworks, so no audio files are added. The cues are a rising swell and an impact hit, exposed as new methods on `window.LxFireworks`.
- **Change** the phone's entrance (`phoneIn` in `css/launch.css`) so it starts small inside the portal and grows out of it, instead of starting oversized at 1.7×.
- The stage classes stay `is-ceremony → is-cut → is-showcase → is-present`. `is-cut` now means "the portal has started to open".
- The timeline is retuned: the phone comes out at about 3.2 s and the introduction appears at about 5.7 s (it was 3.35 s and 5.85 s). All times stay in the one `T` object.
- These all stay: the reduced-motion path (no portal and no sound, so the showcase appears at once), `?preview=launch&t=…`, `__lxStats()`, the close and keyboard handling, and screenshot/feature cycling.

## Capabilities

### New Capabilities
- `launch-ceremony`: the animated opening of the launch overlay. It covers the portal, the logo, the portal opening, the phone coming out next to the introduction content, the timing of the fireworks and sound, and its behaviour with reduced motion, on resize and in preview mode.
  (The earlier `replace-ribbon-with-seal-stamp` change was moved into `archive/` without syncing its spec, so `openspec/specs/` is empty. This change therefore adds `launch-ceremony` as a new capability. Its requirements replace the seal-stamp ones.)

### Modified Capabilities
<!-- none: openspec/specs/ has no specs -->

## Impact

- `js/celebration.js`: the scene code is rewritten (the document, stamp and imprint code becomes portal, logo, opening and emergence code). The clock, helpers, `layout()`, `withAlpha`, the stage classes, the phone measuring, screenshot cycling, open/close, preview and stats are kept. The comment at the top of the file is updated.
- `js/fireworks.js`: two new sound cues (a swell and a hit) and the header comment.
- `css/launch.css`: `phoneIn` keyframes (the phone comes out of the portal), the `.lx-stage` fade timing, and header comments.
- `index.html`: overlay comment only. The markup does not change.
- Assets: reuses `assets/logo.png`. No new files, fonts or libraries.
- The landing page outside the overlay, the config, and the QR and Play Store flows do not change.
