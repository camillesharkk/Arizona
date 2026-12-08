# Notary Prep visual standard

The approved default is the background and visual style from commit `2933078` (Keep header and study layouts stable while loading). All new content inherits this theme unless the owner explicitly requests a change. Apply it across the public site, all states, the study workspace, account pages and the mobile layout. Keep each page’s content order, navigation patterns and interactions.

- Use the warm canvas `--bg` (`#f6f5ee`) for the page and full-width content wrappers. Let transparent wrappers inherit that canvas.
- Use sage `--sidebar-background` (`#e8ede1`) for the sidebar and mobile drawer. Use `--bg-2` (`#edf1e7`) for inset panels and thumbnail wells. The active navigation uses deep green with ivory text.
- Use `--glass-fill` (ivory `--surface`, `#fffefa`), `--card-edge`, `--radius` and `--card-shadow` for cards and panels. Use the same surface for study cards, topic practice, explanations and forms. Keep illustrations contained in their thumbnail or media frame.
- Use `--ink` for main text, `--muted` for secondary text and `--brand` for actions. Use `--control-line` for input boundaries and `--focus-color` for keyboard focus. Keep semantic status colors, clear state labels and system colors in forced-colors mode.
- Use shared tokens from [editorial-theme.css](../app/editorial-theme.css), including in CSS modules. Page and card surfaces stay flat and warm. Reserve pure white for content that requires it, such as inverse text or the original pixels of an image. White page overrides, cool glass gradients and frosted background images fall outside this theme.
- Omit unknown publication or verification dates from the interface. Preserve real dates and their labels, including “Last checked” in Community Insights.

For implementation and browser checks, follow the [Notary Prep site theme skill](../.agents/skills/notary-site-theme/SKILL.md).
