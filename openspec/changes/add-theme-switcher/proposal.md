# Proposal

## Why

The landing page has one fixed look: deep forest green with champagne gold. Every color is hard-coded in `css/styles.css`, `css/launch.css` and the canvas scripts. Visitors cannot change it, and the organisers cannot try a different look without hand-editing about 200 color values. We want anyone viewing the page to be able to pick from a few ready-made themes, or set their own colors, and have the page keep that choice.

## What Changes

- Add a **theme picker**: a small button in the bottom-left corner that opens a panel, labelled in Bengali like the rest of the page. It is hidden while the launch animation plays and is available again on the showcase page after it.
- Ship **twelve preset theme templates**. The current forest-and-gold look stays as the default, and eleven more are added: navy and gold, maroon and gold, teal, royal purple, midnight and silver, sunset, rose, olive, and three light themes (ivory, sky and lavender).
- Add a **custom color option**. The visitor picks a background color, an accent color and a highlight (metallic) color. The page builds a full palette from those three colors, keeping text readable.
- **Remember the choice** in the browser. It is applied before the first paint on later visits, so the page never flashes the default theme first. A **reset** control goes back to the default.
- Refactor the landing page and launch overlay styles so their colors come from theme tokens (CSS custom properties) instead of literal values. The canvas drawings (ambient motes, the launch animation and fireworks) follow the active theme too.
- No **BREAKING** changes. With no saved choice, the page looks exactly as it does today.

## Capabilities

### New Capabilities
- `site-theming`: lets the visitor choose how the site is colored: the landing page, the launch animation and the showcase after it. It covers the preset theme catalogue, the custom palette, persisting and restoring the choice, and the picker control.

### Modified Capabilities
- None. `openspec/specs/` holds no capabilities yet. The home-page and launch-ceremony requirements from archived changes were never synced into main specs, and this change does not alter their behavior.

## Impact

- **CSS**: `css/styles.css` colors are moved onto theme tokens. A new `css/themes.css` holds the preset palettes and the picker styles.
- **JS**: a new `js/theme-core.js`, loaded synchronously in `<head>`, holds the preset catalogue, palette generation and persistence, and applies the saved theme before first paint. A new deferred `js/theme.js` builds and runs the picker. `js/main.js` reads mote colors from the tokens.
- **HTML**: `index.html` gains the new stylesheet and two script tags, plus cache-busting version bumps. The picker markup is built by script.
- **Launch animation and showcase**: `css/launch.css`, `js/celebration.js` and `js/fireworks.js` follow the theme too. On a light theme the animation keeps a dark stage.
- **Out of scope**: the app screens inside the phone mockups (they show the real app UI), the phone hardware and the official logos. See design.md.
- **Storage**: one `localStorage` key. No server, accounts or new dependencies.
