# Design

## Context

`js/celebration.js` (883 lines) draws the ceremony on one HiDPI canvas (`#lxStage`). It runs on a fixed-step clock (1/120 s) with a seeded RNG, and drives the overlay stage classes. About 60% of the file is ribbon- and scissors-specific: the Verlet ribbon, the satin shading, the scissors silhouette, the gold metal gradient and the slit. The rest is reusable infrastructure: helpers and easing, `layout()`, the clock (`step`/`frame`/`render` structure), `withAlpha` layering, `stage_`/`stageFor`, the phone measuring, screenshot cycling, open/close, the focus trap, the preview hook and `__lxStats`. Fireworks are a separate module (`window.LxFireworks`). See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:**
- A seal-stamp ceremony that is weighty, official and celebratory, about 3.3 s long, so the existing timeline is kept.
- Keep the existing infrastructure, and replace only the scene-specific code.
- At least 60 fps on mid-range phones (script under ~4 ms per frame at DPR 2).

**Non-Goals:**
- Changing the showcase, phone, present-phase CSS, fireworks visuals or sound.
- Adding images, fonts or libraries.
- Changing the `.hello-ribbon` "শুভ উদ্বোধন" banner.

## Decisions

### 1. Timeline (seconds after the overlay opens)

| t | Beat |
|---|------|
| 0.00–0.55 | Document sheet (cream paper, thin gold border, Bangla heading "সিসিএমএস মোবাইল অ্যাপ" with a few greyed text lines and a signature line) rises and settles with a slight tilt. A light sweep crosses it. |
| 0.35–1.25 | Stamp (brass handle and knob, gold collar, dark rubber base) drops in from above the frame, with its shadow growing on the paper. |
| 1.25–1.85 | It hovers and "winds up": it lifts about 8% and tilts back, while the shadow sharpens. This builds anticipation. |
| 1.85–2.05 | It slams down (ease-in-cubic). |
| **2.05 = IMPACT** | `is-cut`, `fw.start()`, gold spark burst, stage shake (about 6 px, decaying over 0.25 s), stamp squash (scaleY 0.9, scaleX 1.06, springing back). |
| 2.05–2.45 | Stamp holds pressed. Ink "bleeds" in: the imprint mask radius grows from 70% to 100%, with a soft feathered edge. |
| 2.45–3.05 | Stamp lifts and fades up and out of frame, revealing the full imprint. A red-to-gold glow ring pulses once. |
| 3.05–3.35 | Imprint and document scale up slightly and dissolve as the showcase starts (CSS already fades `.lx-stage` at `is-showcase`). |
| 3.35 / 5.85 | `SHOW` / `PRESENT`, unchanged. |

The constants go into the existing `T` object (`DOC0`, `DROP0`, `HOVER0`, `SLAM0`, `IMPACT`, `LIFT0`, `LIFT1`, `SHOW`, `PRESENT`, `END`), so timing stays tunable in one place.

### 2. Impact is time-based, not physics-detected
The ribbon cut needed physics (the slit reaching 1) to decide when it happened. The stamp's motion is a pure function of time, so `IMPACT` is a constant. `step()` fires `onImpact()` once, the first time `simT >= T.IMPACT`, which keeps the preview hook and repeat runs deterministic. *Alternative:* spring physics for the stamp. Rejected: it adds complexity, and eased keyframes already give the weight we want.

### 3. Imprint pre-rendered to an offscreen canvas
The seal (outer ring, inner ring, ring text on a circular path, a star separator, the logo in the centre, everything tinted DNCRP red `#C8102E`-ish) is drawn **once per layout** to an offscreen canvas at device resolution. Ink texture comes from a seeded speckle mask: small random clear dots and an uneven edge, so it looks like a real rubber stamp. Each frame then does a single `drawImage`, clipped by a growing radial mask for the bleed. *Alternative:* drawing the text-on-path every frame. Rejected: `fillText` per glyph costs too much on phones.
- The logo is tinted by drawing `assets/logo.png` onto the offscreen canvas, then `globalCompositeOperation = 'source-in'` with the red fill. If the image hasn't loaded (or fails), a simple drawn emblem (scales-of-justice glyph or star) is used instead, and the cache is rebuilt when the image's `onload` fires.
- Ring text uses the page's Bangla font stack, already loaded for the landing page. The pre-render waits on `document.fonts.ready` where available.

### 4. Stamp and document drawn procedurally with gradients
Following the current scissors approach, the stamp is made of a few paths with linear gradients: a brass handle with a turned knob, a gold collar band with a specular highlight, and a dark rubber foot. The document is a rounded rect with a paper gradient, a faint fibre noise (pre-rendered once), the gold border and placeholder text lines. The existing `withAlpha` helper is reused to fade the stamp as one layer.

### 5. FX reuse
Reuse the existing `sparks`/`glitter` systems and `stepFx`/`drawFx`. Retarget `burst()` to the imprint ring (sparks are emitted tangentially from the rim), and add a short expanding shockwave ring. Remove `flakes`/`goldFall`, which were specific to the ribbon falling.

### 6. Stage class name kept as `is-cut`
Renaming it would touch CSS for no visible gain. A comment documents that it now means "seal landed".

## Risks / Trade-offs

- [The Bangla ring text could look cramped or cut off on small seals] → Compute the font size from the ring circumference and the text length, with a minimum seal diameter of about 150 px, and check it in a 360 px preview.
- [Red ink on the dark overlay background could look muddy] → The imprint sits on the cream document, never directly on the background, and the document stays until the showcase fades.
- [Camera shake can be uncomfortable] → Keep it small (≤6 px, under 0.3 s). Reduced-motion users skip the ceremony entirely (already handled).
- [The logo PNG may be multicolour, so tinting flattens it] → That's intended for a stamp look. If it reads poorly, fall back to the drawn emblem (a one-line switch).
- [Large rewrite of a tuned file] → Keep the infrastructure functions untouched, and replace scene code section by section. Compare frames with `?preview=launch&t=` at the key beats.

## Migration Plan

This is a static site, so the change ships by deploying the updated files. To roll back, revert the commit. No data or config changes.

## Open Questions

- The exact ring wording ("জাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তর • অনুমোদিত • ২০২৬"?) can be adjusted after a visual review, without changing the specs.
