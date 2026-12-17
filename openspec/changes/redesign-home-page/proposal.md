# Proposal

## Why

The home screen is the page shown on the big screen before the secretary presses "উদ্বোধন করুন". Right now it is a generic dark-green and gold hero: date pill, title, a guest card, the button and a phone. Nothing in it says *Bangladesh* or *consumer rights*, and it could belong to any app launch. The launch is on 24 Dec 2026, so the page should now get a look of its own that tells the audience what CCMS is for: a citizen gets a fair price, files a complaint and follows it to a resolution.

## What Changes

- **Redesign the home screen** (`main.lp` in `index.html`, styled by `css/styles.css`) around a new visual idea, the **"Fair-Price Seal"**:
  - A **rising-sun disc** behind the phone in deep red and gold, ringed by a slow-turning **nakshi-kantha / alpana-style border** of stitched motifs drawn in inline SVG. It points to the national flag and to Bengali craft without copying either.
  - A **complaint journey path**: a dashed gold line that runs across the hero through four stations: অভিযোগ দাখিল → যাচাই → শুনানি → নিষ্পত্তি. It reuses the steps already shown on the app's tracking screen, and the stations light up one after another in a loop.
  - **Consumer-rights motifs** in the background, drawn thin and faint: a price tag, a receipt with a torn edge, a balance scale and a shield. They replace the generic light motes.
- **Restructure the hero layout**: the org header gains the ministry line (বাণিজ্য মন্ত্রণালয়, গণপ্রজাতন্ত্রী বাংলাদেশ সরকার). The title block gets a short one-line purpose statement. The guest card is restyled as a ceremonial **invitation card** with a stitched border. The launch button sits on the journey's final "নিষ্পত্তি" station, so pressing it completes the journey.
- **Add relevant information**: the hotline **১৬১২১** (a `tel:` link, read from `config.js`) and three short feature chips (অভিযোগ দাখিল, অবস্থা ট্র্যাকিং, নোটিফিকেশন).
- **Background**: the `lp-light`, `lp-arc` and `lp-dust` motes are replaced by the sun disc, the motifs and a subtle woven texture. `js/main.js` draws the motifs instead of the motes. It keeps the logo and config wiring as they are.
- **Keep**: `#launchBtn` and the whole launch overlay (portal, fireworks, showcase), the phone mockup slider (`.pm`, `js/phone.js`), the Bengali fonts, reduced-motion support and the responsive single-column layout below 860px.

### Assumptions (no answers were given on these, so defaults were chosen)
- Scope is the **home screen only**. The launch overlay is not restyled.
- The palette stays forest green and gold, with **flag red (#C8102E family)** added as one accent. No new fonts, libraries or image files.
- There is no countdown timer, because the page is shown live at the event.

## Capabilities

### New Capabilities
- `home-page`: the pre-launch landing screen. It covers identity and the header, the event details, the guest invitation card, the launch call to action, the complaint journey, the hotline and feature chips, the decorative background, the phone preview, and how the screen behaves with responsive layouts and reduced motion.

### Modified Capabilities
<!-- none: openspec/specs/ is empty. launch-ceremony was never synced, and its behaviour does not change here. -->

## Impact

- `index.html`: the markup inside `<main class="lp">` (header, hero, background, footer). The overlay markup does not change.
- `css/styles.css`: the background, header, hero, guest and CTA sections are rewritten. The `.pm-*` phone styles stay, because `css/launch.css` reuses `.pm-device`.
- `js/main.js`: the mote canvas is replaced by motif and journey animation, and the hotline is bound from config. A `[data-hotline]` hook already exists.
- `js/phone.js`, `js/celebration.js`, `js/fireworks.js`, `css/launch.css`: no changes.
- Dependencies: none added.
