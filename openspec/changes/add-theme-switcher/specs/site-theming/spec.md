# Spec Delta

## Purpose

Lets any visitor choose how the CCMS launch site is colored (the landing page, the launch animation and the showcase page after it), from a set of preset themes or a custom palette, and keeps that choice in their browser.

## ADDED Requirements

### Requirement: Default theme
With no saved theme choice, the landing page SHALL render in the "বনানী" (forest and gold) theme, which looks the same as the page before this change.

#### Scenario: First visit
- **GIVEN** the browser has no saved theme choice
- **WHEN** the landing page loads
- **THEN** the page uses the forest and gold theme
- **AND** it is visually identical to the page before this change

### Requirement: Preset theme catalogue
The picker SHALL offer exactly twelve preset themes, each with a Bengali name and a color preview swatch: বনানী (forest and gold, the default), নীলাম্বর (navy and gold), রক্তিম (maroon and gold), সাগর (teal), রাজকীয় (royal purple), আইভরি (light ivory), রাত্রি (midnight and silver), গোধূলি (sunset), গোলাপ (rose), জলপাই (olive), আকাশ (light sky) and বেগুনি (light lavender).

#### Scenario: Listing presets
- **WHEN** the visitor opens the theme picker
- **THEN** twelve preset options are shown, each with its Bengali name and a swatch of its colors
- **AND** the active theme is marked as selected

### Requirement: Switching themes
Selecting a preset SHALL immediately recolor the landing page (background, text, accents, buttons, cards, borders and ambient light motes) without reloading the page.

#### Scenario: Picking a preset
- **WHEN** the visitor selects "নীলাম্বর"
- **THEN** the landing page recolors to the navy and gold palette right away, with no page reload
- **AND** the picker marks "নীলাম্বর" as selected

### Requirement: Custom palette
The picker SHALL let the visitor set a custom theme from three colors: background, accent and highlight. The page SHALL derive all of its theme colors from those three and apply them live as the colors change.

#### Scenario: Setting custom colors
- **WHEN** the visitor chooses the custom option and changes the background, accent or highlight color
- **THEN** the landing page updates to a palette built from the chosen colors while they adjust them
- **AND** the custom option is marked as selected

#### Scenario: Starting a custom palette
- **WHEN** the visitor opens the custom option for the first time
- **THEN** the three color inputs start with the colors of the currently active preset

### Requirement: Readable text in every theme
Every preset and every custom palette SHALL keep the body text at a contrast ratio of at least 4.5:1 against the page background. For a custom palette, the page SHALL choose light or dark text based on how light the chosen background is.

#### Scenario: Light custom background
- **WHEN** the visitor picks a very light custom background color, such as #F5F0E1
- **THEN** body text switches to a dark color with at least 4.5:1 contrast

#### Scenario: Presets meet contrast
- **WHEN** each of the twelve presets is applied in turn
- **THEN** body text contrast against the main background is at least 4.5:1 in every one

### Requirement: Persisted choice
The page SHALL save the visitor's theme choice, including custom colors, in the browser. On later visits it SHALL apply that choice before the first paint, so the default theme never flashes first.

#### Scenario: Returning visitor
- **GIVEN** the visitor selected "রক্তিম" on an earlier visit
- **WHEN** they load the page again
- **THEN** the page first renders in the maroon and gold theme, with no flash of the default theme

#### Scenario: Returning with custom colors
- **GIVEN** the visitor saved a custom palette
- **WHEN** they load the page again
- **THEN** the same custom colors are applied and pre-filled in the picker

#### Scenario: Storage unavailable or corrupt
- **WHEN** browser storage is blocked, or the saved value is unreadable or names an unknown theme
- **THEN** the page loads in the default theme without errors, and theme switching still works for the current visit

### Requirement: Reset to default
The picker SHALL provide a reset control that restores the default theme and clears the saved choice.

#### Scenario: Resetting
- **GIVEN** a non-default theme is active
- **WHEN** the visitor presses reset
- **THEN** the page returns to the forest and gold theme, and a reload also shows the default theme

### Requirement: Accessible picker control
The theme picker SHALL open from a labelled button in the bottom-left corner that does not cover the header, title, guest card, launch button or footer address. It SHALL be fully usable with the keyboard and close with Escape or an outside click.

#### Scenario: Keyboard use
- **WHEN** the visitor tabs to the theme button and presses Enter
- **THEN** the panel opens and focus moves into it
- **AND** they can reach and select every preset, the custom inputs and reset by keyboard alone
- **AND** pressing Escape closes the panel and returns focus to the theme button

### Requirement: Picker availability around the launch
The theme picker SHALL be hidden and unfocusable while the launch animation plays. It SHALL be available again on the showcase page once the animation has finished, above the overlay and within its keyboard focus loop. Escape SHALL close an open theme panel before it closes the overlay.

#### Scenario: During the launch animation
- **WHEN** the visitor presses "উদ্বোধন করুন" and the animation is playing
- **THEN** the theme button and panel are not visible and cannot be focused

#### Scenario: On the showcase after the animation
- **WHEN** the animation has finished and the app showcase is presented
- **THEN** the theme button is visible and clickable in the bottom-left corner
- **AND** Tab moves between the close button, the Play Store link and the theme button
- **AND** pressing Escape with the theme panel open closes only the panel

### Requirement: Themed launch animation and showcase
The active theme SHALL also color the launch animation (gateway rings, iris, light, dust and fireworks) and the showcase page after it. Under the default theme the launch SHALL look as it did before this change.

#### Scenario: Launch under another theme
- **GIVEN** the visitor has chosen "রাজকীয়"
- **WHEN** they start the launch
- **THEN** the gateway, its light and the stage background use the royal purple and gold palette
- **AND** the showcase text, labels and buttons use the same palette

#### Scenario: Changing the theme on the showcase
- **WHEN** the visitor picks another theme on the showcase page
- **THEN** the showcase recolors right away

#### Scenario: Light theme launch
- **WHEN** the আইভরি theme is active and the launch starts
- **THEN** the animation plays on a dark stage tinted with the theme's accent, with light text on the showcase

### Requirement: Fixed-color areas
The app screens inside the phone mockups, the phone hardware and the official logos SHALL keep their own colors whatever theme is active.

#### Scenario: Phone mockup under another theme
- **WHEN** the visitor applies any non-default theme
- **THEN** the in-phone app screens look the same as under the default theme
