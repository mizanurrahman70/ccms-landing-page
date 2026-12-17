# Spec Delta

## Purpose

Defines the opening sequence of the app-launch overlay: what plays between pressing the launch button and the phone showcase. It presents the app's launch as an official DNCRP seal of approval.

## ADDED Requirements

### Requirement: Seal-stamp ceremony replaces the ribbon cut
When the launch overlay opens with motion allowed, the ceremony SHALL show an official document sheet, a seal stamp coming down onto it, and a DNCRP seal imprint left on the sheet. The ceremony SHALL NOT show a ribbon or scissors.

#### Scenario: Launch button starts the seal ceremony
- **WHEN** the user presses "উদ্বোধন করুন" and the overlay opens
- **THEN** a document sheet appears on the stage, then a seal stamp descends and presses onto it

#### Scenario: No ribbon or scissors remain
- **WHEN** any frame of the ceremony is rendered
- **THEN** no ribbon, satin or scissors graphics are drawn

### Requirement: Imprint shows DNCRP identity
After the stamp lifts, the imprint left on the document SHALL be a round red-ink seal. It SHALL show the DNCRP logo in its centre, and ring text in Bangla naming the directorate and marking the app as approved.

#### Scenario: Imprint is readable after the stamp lifts
- **WHEN** the stamp has lifted clear of the document
- **THEN** a round red seal with the DNCRP logo and the Bangla ring text is visible on the sheet

#### Scenario: Logo image unavailable
- **WHEN** the DNCRP logo image fails to load
- **THEN** the imprint is still drawn, with its ring text and an emblem drawn in its place, and the ceremony continues

### Requirement: Impact moment drives celebration and stage state
The moment the stamp touches the document SHALL be the ceremony's climax. At that moment the overlay SHALL enter its `is-cut` stage, and the fireworks and sound SHALL start.

#### Scenario: Fireworks start on impact
- **WHEN** the stamp face reaches the document during a live run
- **THEN** fireworks and sound start within the same frame, and the overlay gains the `is-cut` class

#### Scenario: Impact feedback
- **WHEN** the stamp lands
- **THEN** the stamp briefly squashes, the stage shakes slightly, and gold sparks and an ink spread appear around the imprint

### Requirement: Hand-off to the showcase keeps its timing
The ceremony SHALL finish and fade out so that the phone showcase starts about 3.35 s after the overlay opens and the app introduction about 5.85 s after, as it does today.

#### Scenario: Showcase follows the ceremony
- **WHEN** about 3.35 s have passed since the overlay opened
- **THEN** the overlay gains `is-showcase`, the phone approaches, and the ceremony canvas fades out

#### Scenario: Present phase follows
- **WHEN** about 5.85 s have passed since the overlay opened
- **THEN** the overlay gains `is-present`, and the feature list and screenshots start cycling

### Requirement: Deterministic playback and preview
Each run of the ceremony SHALL look identical. `index.html?preview=launch&t=<seconds>` SHALL render a single frozen frame of the ceremony at that time.

#### Scenario: Frozen preview frame
- **WHEN** the page is opened with `?preview=launch&t=2.0`
- **THEN** the overlay shows the ceremony frame at 2.0 s, without running the animation

#### Scenario: Repeat runs match
- **WHEN** the overlay is closed and opened again
- **THEN** the ceremony plays again from the start, and spark and ink patterns match the previous run

### Requirement: Reduced motion skips the ceremony
When the user prefers reduced motion, the overlay SHALL skip the ceremony and go straight to the showcase and present phases.

#### Scenario: Reduced-motion user opens the overlay
- **WHEN** `prefers-reduced-motion: reduce` is set and the user presses the launch button
- **THEN** no stamp animation plays, and the phone showcase and features appear at once

### Requirement: Ceremony adapts to viewport size
The document, stamp and imprint SHALL scale to fit the viewport on phones and desktops, at device pixel ratios up to 2, and SHALL re-lay out when the window is resized during the ceremony.

#### Scenario: Narrow phone viewport
- **WHEN** the overlay opens on a 360 px-wide viewport
- **THEN** the document, stamp and imprint fit fully on screen without clipping

#### Scenario: Resize mid-ceremony
- **WHEN** the window is resized before the stamp lands
- **THEN** the scene is laid out again for the new size and the ceremony continues
