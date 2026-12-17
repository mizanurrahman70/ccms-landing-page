# Tasks

## 1. Clear out the seal scene

- [x] 1.1 Remove the seal-specific code from `js/celebration.js`: `buildDoc`, `buildImprint`, `drawEmblem` (keep it only if it is reused for the logo fallback), `docPose`, `sealPoint`, `stampPose`, `goldGradient`, `drawDoc`, `drawStampShadow`, `drawStamp`, the `INK`/`SEAL_*` constants and the document light pool in `render`. Keep the helpers, `layout`, the clock, `withAlpha`, FX, stages, phone measuring, shots, open/close, keyboard handling, preview and stats. Verify that `grep -ni "stamp\|seal\|imprint\|doc" js/celebration.js` returns only comment lines that 4.1 rewrites.
- [x] 1.2 Replace `T` with the portal timeline from design.md (`FORM1`, `LOGO0`, `LOGO1`, `OPEN0=1.8`, `OPEN1=3.2`, `SHOW=3.2`, `EMERGE=3.45`, `PRESENT=5.7`, `END`), and rename `tCut` to `tOpen` and add `tEmerge`, reset in `resetSim()`. Verify that the page loads with no console errors and that `stageFor` still sets all four classes in a live run.

## 2. Draw the portal

- [x] 2.1 Make `layout()` compute the portal centre (W/2, H/2, matching `measurePhone`) and the radius, fitted to the viewport (about 34% of min(W, H), clamped so the outer glow fits at 360 px wide). Verify with `?preview=launch&t=1.5` at 360×740 and 1440×900: the portal is centred and not clipped.
- [x] 2.2 Pre-render the static artwork once per layout: the hex/circuit pattern of the disc, the tick ring, and the left and right logo half-discs (ivory disc, gold rim, `assets/logo.png`, with a drawn-emblem fallback). Rebuild them on logo `onload` and when fonts load. Verify that `t=1.5` shows the full logo, and that blocking `logo.png` in DevTools still shows the emblem.
- [x] 2.3 Draw the formation phase (0–0.9 s): seeded particles spiralling into the ring, the outer ring arc sweeping on, the segmented digital ring with data dots rotating in, and the disc pattern fading in. Verify frames at t=0.3, 0.6 and 0.9.
- [x] 2.4 Draw the logo reveal (scan line, 0.55–1.3 s) and the charge phase (spin-up and glow, 1.3–1.8 s). Verify frames at t=0.8, 1.3 and 1.7.
- [x] 2.5 Draw the slow opening (1.8–3.2 s, ease-in-out): the half-discs slide apart with edge glints, the light tunnel rings scale out from the centre, the core brightens and the outer ring expands. Verify frames at t=2.0, 2.5 and 3.1. The opening must widen gradually, and at 3.1 the centre must be clear.
- [x] 2.6 Draw the emergence effect at `EMERGE`: a white flash, an expanding shockwave ring, `burst()` retargeted to the portal rim, and a soft shake (about 3 px, 0.25 s). Then dim the portal to `END`. Verify frames at t=3.45, 3.6 and 4.2, and check that the canvas clears after `END`.

## 3. Phone emergence, sound and wiring

- [x] 3.1 In `step()`, fire `onOpen()` once at `T.OPEN0` (it sets `tOpen`, so `stageFor` adds `is-cut`, and calls `fw.cue('swell')` when `live`). Also fire `onEmerge()` once at `T.EMERGE` (it sets `tEmerge` and calls `fw.cue('hit')` and `fw.start()` when `live`). Verify that a live run gives `is-cut` at about 1.8 s and fireworks at about 3.45 s, and that `?preview=launch&t=3.5` is silent.
- [x] 3.2 Change `phoneIn` in `css/launch.css`: start at `translate(var(--dx), var(--dy)) scale(.18)` with opacity 0 and a brightness boost, reach about 1.12× at about 40%, then settle into the slot. Retime the `.lx.is-showcase .lx-stage` fade (delay about 0.9 s, 1.4 s long). Verify in a live run at 1440×900 that the phone comes out of the portal centre and ends on the left with the content on the right. At 390×844, check that it ends above the content, centred.
- [ ] 3.3 Add `cue(name)` to `js/fireworks.js`. `'swell'` is detuned low saws through an opening lowpass plus rising noise, about 1.7 s. `'hit'` is a sub boom, a thump and a shimmer tail through the reverb. `cue()` opens the bus if needed, and `start()` keeps an already-open bus so the swell isn't cut. Expose `cue` on `window.LxFireworks`. Verify by ear in Chrome and Firefox: the swell rises, the hit is the loudest single event without clipping, and closing the overlay mid-swell stops all sound.
- [x] 3.4 Update the resize handler so it re-lays out and rebuilds the portal artwork, and redraws a frozen preview frame. Verify by resizing the window at t≈1.5 in a live run: the portal re-centres and the ceremony continues.
- [x] 3.5 Check the reduced-motion path: with `prefers-reduced-motion: reduce` emulated, pressing launch shows the phone and the content at once, with no portal, fireworks or sound.

## 4. Comments and final checks

- [x] 4.1 Update the header and timeline comments in `js/celebration.js`, the header of `css/launch.css` (and the `--ry` comment), the header of `js/fireworks.js` (fireworks start when the phone comes out, plus the new cues), and the overlay comment in `index.html`. Verify that `grep -rni "seal\|stamp\|ribbon cut" js css index.html` finds no stale references. `.hello-ribbon` is a separate element and stays.
- [ ] 4.2 Check performance: in a live run on a throttled mobile profile (4× CPU, DPR 2), `__lxStats()` should show the script average under 4 ms and a ceremony frame average of about 16.7 ms. Record the numbers in the commit message.
- [ ] 4.3 Do a final visual pass in Chrome and Firefox at desktop and mobile sizes, using `?preview=launch` (live) and the key `t=` frames. Confirm that every scenario in `specs/launch-ceremony/spec.md` holds.

## 5. Revision: full digital scene and scored soundtrack

- [x] 5.1 Add the digital scene layers to `js/celebration.js`: grid floor with emergence ripple, Bangla digit rain (pre-rendered strips), node network with links and data pulses, and a HUD with brackets, a typed Bangla status and a progress bar. Verify with `?preview=launch&t=1.0` and `t=1.6` at 1440×900 and 360×740: all layers are visible and nothing is clipped.
- [x] 5.2 Add the portal details: rising tilt, hologram logo glitch and scan lines, hex light waves, electric arcs, light rays from the opening, and a second shockwave. Verify frames at t=0.4, 1.0, 1.6, 2.4 and 3.3.
- [x] 5.3 Replace the sound with five soft cues (`boot`, `scan`, `lock`, `rise`, `hit`) fired from a cue table on the ceremony clock, played through a hall reverb. Use only sine notes and airy noise: no pitch glides, accelerating ticks, sub drops or booms. Verify with an injected analyser during a launch-button run: the sound is soft in character but clearly audible (about 0.4–0.9), the limiter keeps the peak below 1.0, and there are no errors.
- [ ] 5.4 Listen to the soundtrack in Chrome and Firefox on speakers and headphones, and tune the levels if needed.

## Workflow follow-up

- Archive this change with `/openspec-archive-change` (not by moving the folder by hand), so `launch-ceremony` is synced into `openspec/specs/`.
