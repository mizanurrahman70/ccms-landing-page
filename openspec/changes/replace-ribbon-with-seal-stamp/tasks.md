# Tasks

## 1. Clear out the ribbon scene

- [x] 1.1 Remove the ribbon and scissors code from `js/celebration.js`: Verlet pieces, `buildRibbon`/`holdTaut`/`cutRibbon`/`stepPiece`, satin drawing and slit, scissors geometry and pose, `drawHalf`/`drawScrew`/`drawGlint`, and `flakes`/`goldFall`. Keep the helpers, `layout`, clock, `withAlpha`, stages, phone and shots, open/close, keyboard handling and preview hooks. Verify with `grep -ni "ribbon\|scissor\|satin" js/celebration.js`, which should return only the header and comment lines that 4.1 rewrites.
- [x] 1.2 Replace `T` with the seal timeline from design.md (`DOC0`, `DROP0`, `HOVER0`, `SLAM0`, `IMPACT=2.05`, `LIFT0`, `LIFT1`, `SHOW=3.35`, `PRESENT=5.85`, `END`), and update the file's timeline header comment. Verify that `SHOW` and `PRESENT` are unchanged.

## 2. Draw the scene

- [x] 2.1 Make `layout()` compute the document rect, the seal centre and diameter (minimum ~150 px, fitted to 360 px viewports) and the stamp size, all from W/H. Verify with `?preview=launch&t=1.0` at 360×740 and 1440×900: nothing is clipped.
- [x] 2.2 Draw the document sheet (paper gradient, pre-rendered fibre noise, gold border, Bangla heading, placeholder lines, signature line) with its rise-in and light sweep. Verify with `?preview=launch&t=0.6`.
- [x] 2.3 Draw the stamp procedurally (brass handle and knob, gold collar with highlight, rubber foot), its shadow on the paper, and its pose as a function of time (drop, hover wind-up, slam, squash, lift and fade, using `withAlpha`). Verify frames at t=1.0, 1.6, 2.0, 2.1 and 2.8.
- [x] 2.4 Pre-render the imprint to an offscreen canvas once per layout: rings, Bangla ring text on a circular path sized to the circumference, separators, the red-tinted DNCRP logo (`assets/logo.png`) with a drawn-emblem fallback, and a seeded speckle ink mask. Rebuild it when the logo loads and after `document.fonts.ready`. Verify that the imprint is readable at `t=3.0`, and that blocking `logo.png` in DevTools still shows the emblem.
- [x] 2.5 Draw the ink bleed (growing radial clip from 2.05 to 2.45), the post-lift glow pulse, and the scale-and-dissolve from 3.05 to 3.35. Verify frames at t=2.2 and 2.6, and confirm the hand-off to the showcase has no flash.

## 3. Impact, FX and wiring

- [x] 3.1 In `step()`, fire `onImpact()` once when `simT >= T.IMPACT`. It sets `tCut`, triggers the `is-cut` stage through `stageFor`, calls `fw.start()` only when `live`, and starts the stage shake and the squash spring. Verify in a live run: `__lxStats().cutAt ≈ 2.05`, and fireworks and sound start on the slam.
- [x] 3.2 Retarget `burst()` to send sparks tangentially from the seal rim, and add a shockwave ring in `drawFx`. Make the render loop's end condition use the remaining FX. Verify visually at t=2.1–2.4, and check that the canvas clears after `END`.
- [x] 3.3 Update the resize handler: re-layout and rebuild the imprint cache, and redraw a frozen preview frame. Verify by resizing the window at t≈1.5 in a live run: the ceremony continues correctly laid out.
- [x] 3.4 Check that reduced motion skips straight to showcase and present (DevTools: emulate `prefers-reduced-motion`), and that closing and reopening the overlay replays an identical ceremony.

## 4. Copy, comments and final checks

- [x] 4.1 Update the comments that mention the ribbon or scissors: the `index.html` ceremony comment, the `css/launch.css` header and `--ry` comment, and the `js/fireworks.js` header. Verify with `grep -rni "ribbon\|scissor" index.html css js`, which should match only `.hello-ribbon` and its comment.
- [ ] 4.2 Check performance: in a live run on a throttled mobile profile (4× CPU, DPR 2), `__lxStats().scriptAvgMs` < 4 and `ceremonyAvgMs` ≈ 16.7. Record the numbers in the PR or commit message.
- [ ] 4.3 Final visual pass on Chrome and Firefox at desktop and mobile sizes, using `?preview=launch` (live) and the key `t=` frames. Confirm that every spec scenario in `specs/launch-ceremony/spec.md` holds.

## Workflow follow-up

- Confirm the final Bangla ring wording with DNCRP (design.md Open Questions).
- Archive the change after review.
