# V2 design and accessibility

## Visual system
- Brand green: `#176b4a`
- DM Sans body text and Manrope headings, with system fallbacks.
- Soft neutral page background, white/dark surfaces, restrained borders and shadows.
- Menu remains the primary content; supporting bus, weather and calendar panels follow it.

## Responsive layout
- 320 px: one menu card per row, stacked header navigation and compact week controls.
- 375–390 px: two menu cards per row.
- 768 px: three menu cards per row.
- 1366–1920 px: five menu cards per row, bounded content width.
- Playwright verifies no horizontal overflow at all six tested widths.

## Accessibility
- Swedish document language and semantic landmarks.
- Skip link with a focusable main target.
- Explicit accessible names for icon-only buttons and controls.
- Visible keyboard focus, reduced-motion support and native dialog settings.
- axe-core WCAG 2.1 AA scan in light and dark themes.
- Print stylesheet focuses on the weekly menu.

## Verified interactions
- Menu loading and empty/error states.
- Previous/next week and direct shared-week URLs.
- Gävle weather forecast and refresh action.
- Month navigation and known study days on 7–8 January 2027.
- Dark mode, larger text, persistence and reset.
- Print output.

## Manual visual review
Screenshots at 390 px mobile and 1366 px desktop were reviewed after Chromium tests. Cards, spacing, navigation, menu text, bus times, weather and calendar remain readable and aligned. No horizontal overflow was observed.
