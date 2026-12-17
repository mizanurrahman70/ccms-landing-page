# Spec Delta

## Purpose

The pre-launch home screen of the CCMS app launch site. It introduces DNCRP and the event, shows what the app does for consumers, and gives the chief guest the button that starts the launch ceremony.

## ADDED Requirements

### Requirement: Official identity header
The home screen SHALL show the DNCRP logo, the organisation name "জাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তর" and, beneath it, the ministry line "বাণিজ্য মন্ত্রণালয়, গণপ্রজাতন্ত্রী বাংলাদেশ সরকার".

#### Scenario: Header on load
- **WHEN** the page loads and `assets/logo.png` is available
- **THEN** the header shows the logo image, the organisation name and the ministry line

#### Scenario: Logo missing
- **WHEN** `assets/logo.png` fails to load
- **THEN** the header still shows the organisation name and ministry line, and the logo slot keeps its placeholder

### Requirement: Event details and app title
The home screen SHALL show the event date "বৃহস্পতিবার, ২৪ ডিসেম্বর ২০২৬" in a `<time datetime="2026-12-24">` element, the label "উদ্বোধনী অনুষ্ঠান", the title "সিসিএমএস মোবাইল অ্যাপ" as the page's only `h1`, and a one-line purpose statement about filing and tracking consumer complaints from home.

#### Scenario: Title content
- **WHEN** the page is rendered
- **THEN** exactly one `h1` exists and it reads "সিসিএমএস মোবাইল অ্যাপ"
- **AND** the date and the purpose statement are visible above the fold at 1366×768

### Requirement: Chief guest invitation card
The home screen SHALL present the chief guest as a ceremonial invitation card showing the role label "উদ্বোধন করবেন", the name "শরফ উদ্দিন আহমদ চৌধুরী", the title "সচিব" and the organisation "বাণিজ্য মন্ত্রণালয়", framed by a decorative stitched border.

#### Scenario: Guest card content
- **WHEN** the page is rendered
- **THEN** the card shows all four guest lines, and the guest name is an `h2` labelling the card group

### Requirement: Launch call to action
The home screen SHALL provide a single prominent "উদ্বোধন করুন" button with id `launchBtn` that opens the existing launch ceremony overlay. It SHALL be keyboard-focusable with a visible focus ring.

#### Scenario: Pressing the button
- **WHEN** the user clicks or presses Enter/Space on "উদ্বোধন করুন"
- **THEN** the launch overlay opens exactly as before this change

#### Scenario: Keyboard focus
- **WHEN** the button receives keyboard focus
- **THEN** a clearly visible gold focus outline is drawn around it

### Requirement: Complaint journey path
The home screen SHALL show the four-stage complaint journey "অভিযোগ দাখিল → যাচাই → শুনানি → নিষ্পত্তি" as four connected, labelled stations. The launch button SHALL sit directly below the journey, spanning its width, as the step that completes it.

#### Scenario: Journey visible
- **WHEN** the page is rendered at desktop width
- **THEN** four labelled stations appear connected by a path, with the launch button directly below them at the same width

#### Scenario: Journey animates
- **WHEN** motion is allowed
- **THEN** the stations highlight one after another in a repeating loop

#### Scenario: Journey on narrow screens
- **WHEN** the viewport is 860px wide or less
- **THEN** the journey is still readable as four labelled steps, without horizontal scrolling

### Requirement: Hotline and feature chips
The home screen SHALL show the DNCRP hotline from site config as a `tel:` link, and three feature chips: "অভিযোগ দাখিল", "অবস্থা ট্র্যাকিং" and "নোটিফিকেশন".

#### Scenario: Hotline from config
- **WHEN** `SITE_CONFIG.office.hotline` is "১৬১২১" and `hotlineTel` is "16121"
- **THEN** the page shows "১৬১২১" linking to `tel:16121`

#### Scenario: Feature chips
- **WHEN** the page is rendered
- **THEN** the three feature chips are visible near the title

### Requirement: Bangladesh and consumer-rights visual identity
The home screen background SHALL use a rising-sun disc in flag red and gold behind the phone, a slowly rotating folk-stitch (nakshi-kantha/alpana-style) border around it, and faint consumer-rights motifs (price tag, receipt, balance scale, shield). It SHALL NOT use raster images for these, and SHALL keep text contrast at WCAG AA or better.

#### Scenario: Decorative layer
- **WHEN** the page is rendered
- **THEN** the sun disc, stitch border and motifs are visible, and every decorative element is hidden from assistive technology

#### Scenario: Text contrast
- **WHEN** any body or heading text sits over the decorative background
- **THEN** its contrast ratio against the background is at least 4.5:1 (3:1 for text 24px and larger)

### Requirement: App preview phone
The home screen SHALL keep the phone mockup that cycles the four app screens (welcome, complaint, tracking, notifications), with dot controls operable by mouse and arrow keys.

#### Scenario: Screens cycle
- **WHEN** motion is allowed and the tab is visible
- **THEN** the phone advances to the next screen every 3 seconds

#### Scenario: Dot control
- **WHEN** the user activates the third dot
- **THEN** the tracking screen is shown

### Requirement: Responsive layout
The home screen SHALL fit one viewport with no horizontal scrolling at widths from 320px to 1920px. Below 861px it SHALL use a single centred column with the phone after the call to action.

#### Scenario: Desktop
- **WHEN** the viewport is 1366×768
- **THEN** the title, guest card, launch button and phone are all visible without scrolling

#### Scenario: Mobile
- **WHEN** the viewport is 375px wide
- **THEN** content is in one column, the launch button spans the content width, and there is no horizontal scrollbar

### Requirement: Reduced motion
When the user prefers reduced motion, the home screen SHALL show every element in its final state with no looping or entrance animation.

#### Scenario: Reduced motion preference
- **WHEN** `prefers-reduced-motion: reduce` is set
- **THEN** the stitch border does not rotate, the journey does not loop, the background motifs are static, and the phone does not auto-advance
