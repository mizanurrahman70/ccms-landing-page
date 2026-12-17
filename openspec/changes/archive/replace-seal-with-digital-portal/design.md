# Design

## Context

`js/celebration.js` (828 lines) draws the ceremony on one HiDPI canvas (`#lxStage`). It runs on a fixed-step clock (1/120 s) with a seeded RNG, and drives the overlay stage classes. The seal-specific code includes `buildDoc`, `buildImprint`, `drawEmblem`, `docPose`, `sealPoint`, `stampPose`, `drawDoc`, `drawStamp*`, `goldGradient` and the impact shake. The rest is reusable infrastructure: the helpers and easing, `makeRng`, `rrect`/`star`/`fitText`, `layout()`, `withAlpha`, the `sparks`/`glitter` FX (`burst`/`stepFx`/`drawFx`), `step`/`frame`/`render`, `stage_`/`stageFor`, `measurePhone` (`--dx`/`--dy` = the offset from screen centre to the phone slot), screenshot cycling, open/close, the preview hook and `__lxStats`.

The phone and the introduction content are DOM elements in `.lx-show` (z-index 5, above the canvas at z-index 3). They use a grid: the phone on the left and `.show-copy` on the right, stacked below 760 px. `phoneIn` (3 s) starts the phone at screen centre at 1.7× and moves it into the slot. Sound lives in `js/fireworks.js`: one `AudioContext` is unlocked on the launch click, and a per-show `bus` (with compressor and reverb) is opened by `start()` and closed by `stop()`.

See proposal.md for the motivation and specs/launch-ceremony/spec.md for the requirements.

## Goals / Non-Goals

**Goals:**
- A portal that reads as *digital* and *official*: forest green, gold and white light, precise geometry. Not a fantasy-style swirl.
- The phone looks like it really comes out of the portal opening, which is at screen centre, the same point `measurePhone` already uses.
- At least 60 fps on mid-range phones (script under about 4 ms per frame at DPR 2), the same budget as today.

**Non-Goals:**
- Changing the introduction content, its markup, the feature/screenshot cycling, or the fireworks visuals.
- Audio files, new images, fonts or libraries.
- Real 3D (WebGL). The depth is faked with 2D scale and alpha.

## Decisions

### 1. Timeline (seconds after the overlay opens)

| t | Beat |
|---|------|
| 0.00–0.90 | **Form**: about 160 seeded particles (gold and mint) spiral inward and land on the ring radius. The outer ring draws on as an arc that sweeps to 360°. A segmented "digital" ring (tick marks, 3–4 arc segments, travelling data dots) fades in and rotates slowly. A faint hex/circuit pattern fills the disc. |
| 0.55–1.30 | **Logo**: a horizontal scan line moves down the centre disc and reveals the DNCRP logo (full colour, on an ivory disc with a gold rim) behind it. A soft halo pulses once at 1.3. |
| 1.30–1.80 | **Charge**: the rings speed up, the glow grows brighter and the particles orbit. |
| **1.80 = OPEN0** | `is-cut`. The cinematic swell starts. |
| 1.80–3.20 | **Opening (slow, ease-in-out)**: the centre disc (with the logo) splits vertically into two half-discs that slide apart and fade. Behind them a light tunnel shows: concentric rings scaling toward the viewer and a white-gold core. The outer ring expands about 12%. |
| **3.20 = SHOW** | `is-showcase`: the phone starts at about 0.18× inside the opening. |
| **3.45 = EMERGE** | The phone breaks out of the portal: `fw.cue('hit')`, `fw.start()`, a white flash and shockwave ring, and a spark burst from the portal rim. |
| 3.45–4.60 | The portal dims, and `.lx-stage` fades as the phone settles (CSS). |
| **5.70 = PRESENT** | `is-present`: the introduction content and cycling begin. |

All of these are constants in `T` (`FORM1`, `LOGO0`, `LOGO1`, `OPEN0`, `OPEN1`, `SHOW`, `EMERGE`, `PRESENT`, `END`). `stats.cer`/`stats.show` keep splitting on `T.SHOW`.

### 2. Events are fired by time, as with `IMPACT`
`step()` fires `onOpen()` once at `OPEN0` and `onEmerge()` once at `EMERGE`, the first step where `simT` reaches each. Sound and fireworks are only triggered when `live` is true, so `?preview=launch&t=` stays silent and deterministic. The `tCut` variable becomes `tOpen`, and a new `tEmerge` is added. *Alternative:* detecting emergence from the CSS `animationiteration` or a JS-measured transform. Rejected: the time-based approach is simpler and keeps preview frames reproducible.

### 3. Static artwork is pre-rendered once per layout
These are drawn **once per layout** to offscreen canvases at device resolution: the hex/circuit pattern of the disc, the tick ring, and the two logo half-discs (the ivory disc, gold rim and `assets/logo.png`, split into a left and a right canvas). Each frame then only rotates or translates `drawImage`s, plus a few arcs, gradients and particles. This follows the same pattern as the current `buildDoc`/`buildImprint`. If the logo fails to load, the half-discs are built with a drawn emblem (star and "DNCRP" text) instead, and rebuilt when `logoImg.onload` fires. *Alternative:* drawing the pattern every frame. Rejected because of the per-frame cost on phones.

### 4. The phone comes out through CSS, the portal stays on the canvas
`phoneIn` is changed so that its 0% keyframe is `translate(var(--dx), var(--dy)) scale(.18)` with `opacity: 0`, which puts it at the portal centre, small. It reaches about 1.12× at about 40% (passing in front of the portal, toward the viewer), then eases to its slot at 100%. A short `filter: brightness()` boost in the early keyframes makes it look lit by the portal. The canvas fade on `.lx.is-showcase .lx-stage` is retimed to start at about 0.9 s and last 1.4 s, so the portal is still visible behind the phone as it comes out. `--ry` and the layout and responsive rules are unchanged, so the **right-side introduction content stays exactly where it is**. *Alternative:* drawing the phone on the canvas. Rejected because the real DOM phone, with live screenshots, would then need duplicating.

### 5. Cinematic sound on the fireworks audio graph
Add `cue(name)` to `window.LxFireworks`:
- `'swell'`: about 1.7 s. Two detuned low sawtooths (about 55 and 82 Hz) through a lowpass opening from 200 to 1400 Hz, plus filtered noise rising in pitch. The gain ramps up exponentially and cuts at the hit.
- `'hit'`: a sub boom (a sine falling from 70 to 35 Hz over 1.2 s), a low noise thump and a bright metallic shimmer tail (highpassed noise), sent through the existing reverb.

`cue()` calls `openBus()` if no bus is open. `start()` is changed to keep an existing open bus instead of calling `stop()` → `closeBus()`, so the swell is not cut off when the fireworks start. `stop()` still tears everything down, which covers the case where the user closes the overlay. *Alternative:* a separate `js/cinema-sound.js`. Rejected because a second `AudioContext` would need its own unlock and would duplicate the reverb.

### 6. Reused FX
The `sparks`/`glitter` systems and `withAlpha` are kept. `burst()` is retargeted so it emits from the portal rim at `EMERGE`. The impact shake is replaced by a softer one, about 3 px for 0.25 s, at `EMERGE` only.

### 7. Revision after the first review: a full digital scene and a scored soundtrack
The first build was judged too plain, and its sound (a sawtooth drone and one boom) too thin. The revision keeps the timeline and the stage classes.
- **Scene layers**, drawn back to front inside the same fade: a perspective grid floor, columns of Bangla digits (pre-rendered strips, so each frame only does `drawImage`), the node network with links and inward data pulses, the portal, and a HUD. The HUD has brackets, a typed status line (Bangla clusters keep conjuncts whole) and a progress bar with Bangla digits.
- **Portal details**: the portal rises off the floor (y-scale from 0.2 to 1). The logo materialises as a hologram: band tears and RGB fringes on hashed frames, then scan lines that fade. Light waves cross a pre-rendered lit hex grid. Electric arcs crackle on the ring while it charges, and rays pour from the opening. The emergence sends two shockwaves and a ripple across the floor.
- **Soundtrack**: five cues (`boot`, `scan`, `lock`, `rise`, `hit`) fired by the ceremony clock from a table in `celebration.js`, so the sound stays on the picture and preview frames stay silent. They play through a concert-hall reverb on the existing bus. After review, the sound is deliberately **soft, simple and neutral**. It uses only sine notes and airy filtered noise: quiet blips, a light sweep, a bell chime, a warm D-major chord with a calm music-box line, and a soft chord bloom with sparkles. There are no pitch glides, accelerating ticks, sub drops or "braam", which read as an engine revving and a boom. To make the sound clearly audible, the bus compressor is looser (−6 dB, ratio 2.5), the master gain is 2.2, and a final limiter (−1.5 dB, ratio 20) stops distortion. The ceremony cues get a ×12 gain on the cinematic bus (measured about 0.4–0.9, peak 0.95). The fireworks sound is softened too: the crack, thump and blast are lower with gentler attacks, each burst is mixed at 0.6×, and the crackle, lift and pop are quieter (no clipping).
- *Alternative*: licensed audio files. They would sound more produced than synthesis, but they need sourcing and licensing. The cue table makes it easy to swap a cue for a file later.

## Risks / Trade-offs

- [The phone could read as "zooming" rather than "coming out of" the portal] → Start it at ≤0.2× and opacity 0, centred in the opening, while the tunnel core is at its brightest, and add the flash at `EMERGE`. Check the frames at `t=3.3–3.6`.
- [The logo split could cut through the logo awkwardly] → The split is a clean vertical cut with gold edge glints. If it looks poor in review, fall back to the logo scaling up and dissolving into the light, which only changes the drawing function.
- [Synthesised sound can sound thin on phone speakers] → Put energy in about 80–200 Hz as well as the sub, and tune the levels against the fireworks bursts so the hit is the loudest single event but not clipped (the bus compressor is already in place).
- [Autoplay policies] → Audio is unlocked on the launch-button click, as it is today. If the context isn't running, the cues are skipped silently.
- [The canvas fade overlapping the phone entrance could look muddy] → The canvas is at z-index 3 and the phone at 5, so the phone always draws on top. Only the timing needs tuning.

## Migration Plan

This is a static site, so the change ships by deploying the updated files. To roll back, revert the commit. There are no data or config changes.

## Open Questions

- Exact colours and the density of the hex/circuit pattern, and whether the travelling data dots should form Bangla digits. These can be tuned in visual review without changing the specs.
