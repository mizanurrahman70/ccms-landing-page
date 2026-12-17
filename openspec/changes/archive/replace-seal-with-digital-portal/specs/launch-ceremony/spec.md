# Spec Delta

## Purpose

Defines the opening sequence of the app-launch overlay, from pressing the launch button to the app introduction. It presents the CCMS app's launch as DNCRP opening a digital portal, with the app's smartphone coming out of it.

## ADDED Requirements

### Requirement: Digital portal forms on launch
When the launch overlay opens with motion allowed, a round digital portal SHALL form in the centre of the screen, drawn in the site's green and gold palette. The ceremony SHALL NOT show a document, a seal stamp, a ribbon or scissors.

#### Scenario: Launch button starts the portal
- **WHEN** the user presses "উদ্বোধন করুন" and the overlay opens
- **THEN** light streams in and a glowing round portal with a rotating segmented ring builds up in the centre of the screen within about 1 s

#### Scenario: No earlier ceremony graphics remain
- **WHEN** any frame of the ceremony is rendered
- **THEN** no document sheet, seal stamp, ink imprint, ribbon or scissors is drawn

### Requirement: DNCRP logo at the portal centre
The DNCRP logo SHALL appear in the centre of the portal once it has formed. It SHALL stay clearly visible until the portal starts to open.

#### Scenario: Logo visible in the formed portal
- **WHEN** about 1.3 s have passed since the overlay opened
- **THEN** the full-colour DNCRP logo is visible, centred inside the portal

#### Scenario: Logo image unavailable
- **WHEN** the DNCRP logo image fails to load
- **THEN** a drawn emblem appears in its place and the ceremony continues

### Requirement: Portal opens slowly
After the logo has been shown, the portal SHALL open gradually, over at least 1.2 s rather than instantly. Its centre, carrying the logo, SHALL part to reveal a bright opening.

#### Scenario: Gradual opening
- **WHEN** the portal is partway through opening
- **THEN** the centre is partly parted, with light visible through the gap, and the opening keeps widening on later frames

#### Scenario: Opening marks the stage
- **WHEN** the portal starts to open
- **THEN** the overlay gains the `is-cut` class

### Requirement: Smartphone comes out of the portal
Once the portal is open, the CCMS app smartphone, showing the real app screens, SHALL come out of the portal's opening toward the viewer. It SHALL then settle into its place beside the introduction content.

#### Scenario: Phone starts inside the portal
- **WHEN** the showcase stage begins
- **THEN** the phone first appears small and centred inside the portal's opening, then grows toward the viewer

#### Scenario: Phone settles beside the content
- **WHEN** the phone has finished its entrance on a viewport wider than 760 px
- **THEN** the phone is on the left and the introduction content is on the right

#### Scenario: Narrow screen layout
- **WHEN** the phone has finished its entrance on a viewport 760 px wide or narrower
- **THEN** the phone is above the introduction content, both centred

### Requirement: Introduction content appears with the phone
The introduction content SHALL appear beside the phone once it has settled. This content is the greeting banner, the app label, the title, the description, the feature list and the download box. The feature matching the current phone screen SHALL light up as the screens cycle.

#### Scenario: Present phase follows
- **WHEN** about 5.7 s have passed since the overlay opened
- **THEN** the overlay gains `is-present`, the introduction content rises in, and the screenshots and features start cycling together

### Requirement: Fireworks and cinematic sound
A soft, calm soundtrack SHALL accompany the whole ceremony, in sync with the picture. It SHALL have no booms, engine-like rising pitch or accelerating ticks. When the phone comes out, a soft chord bloom and a flash of light SHALL play, and the fireworks with their sound SHALL start.

#### Scenario: Sound follows the picture
- **WHEN** the ceremony runs live with sound allowed
- **THEN** quiet blips play as the portal forms, a light sweep plays during the logo scan, a chime plays as the logo locks in, and a warm, quiet chord plays while the portal opens

#### Scenario: Swell during the opening
- **WHEN** the portal starts to open during a live run with sound allowed
- **THEN** a warm chord swells gently until the phone comes out

#### Scenario: Hit and fireworks on emergence
- **WHEN** the phone comes out of the portal during a live run
- **THEN** a soft chord bloom sounds, a flash of light bursts from the portal, and the fireworks start within the same frame

#### Scenario: Sound stops on close
- **WHEN** the user closes the overlay during the ceremony
- **THEN** all ceremony sound and fireworks stop

### Requirement: Digital scene around the portal
While the portal forms and opens, the screen around it SHALL show a digital scene. This is a grid floor in perspective, a network of light nodes that link up and send data pulses into the portal, and falling columns of Bangla digits. A status read-out under the portal SHALL show progress in Bangla.

#### Scenario: Scene builds with the portal
- **WHEN** about 1 s has passed since the overlay opened
- **THEN** the grid floor, the node network and the digit columns are visible, and corner brackets frame the portal

#### Scenario: Status read-out
- **WHEN** the portal is forming
- **THEN** a typed Bangla status line and a progress percentage in Bangla digits appear under the portal; the line changes when the portal opens and again as the phone appears

#### Scenario: Logo materialises as a hologram
- **WHEN** the scan line reveals the logo
- **THEN** the logo shows brief glitch tears and scan lines, then settles into a clean image

### Requirement: Deterministic playback and preview
Each run of the ceremony SHALL look identical. `index.html?preview=launch&t=<seconds>` SHALL render a single frozen frame of the ceremony at that time, without sound.

#### Scenario: Frozen preview frame
- **WHEN** the page is opened with `?preview=launch&t=2.5`
- **THEN** the overlay shows the portal-opening frame at 2.5 s, without running the animation or playing sound

#### Scenario: Repeat runs match
- **WHEN** the overlay is closed and opened again
- **THEN** the ceremony plays again from the start, with the same particle patterns as the previous run

### Requirement: Reduced motion skips the ceremony
When the user prefers reduced motion, the overlay SHALL skip the portal and go straight to the phone and the introduction content, with no fireworks and no cinematic sound.

#### Scenario: Reduced-motion user opens the overlay
- **WHEN** `prefers-reduced-motion: reduce` is set and the user presses the launch button
- **THEN** no portal animation plays, and the phone and introduction content appear at once

### Requirement: Ceremony adapts to viewport size
The portal and logo SHALL scale to fit the viewport on phones and desktops, at device pixel ratios up to 2. They SHALL lay out again when the window is resized during the ceremony.

#### Scenario: Narrow phone viewport
- **WHEN** the overlay opens on a 360 px-wide viewport
- **THEN** the whole portal and logo fit on screen without clipping

#### Scenario: Resize mid-ceremony
- **WHEN** the window is resized before the phone comes out
- **THEN** the portal is laid out again, centred for the new size, and the ceremony continues
