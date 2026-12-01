# Notary Prep visual standard

Use the [Community Insights listing](https://arizonanotaryprep.com/community-insights/) as the visual reference for the public site, study workspace and account pages. Apply it on desktop and mobile across all states. Keep each page’s content order, navigation patterns and interactions.

- Use the warm canvas `--bg` (`#f6f5ee`) for the page and full-width content wrappers. Let transparent wrappers inherit that canvas.
- Use sage `--sidebar-background` (`#e8ede1`) for the sidebar and mobile drawer. Use `--bg-2` (`#edf1e7`) for inset panels and thumbnail wells. The active navigation uses deep green with ivory text.
- Use `--glass-fill` (ivory `--surface`, `#fffefa`), `--card-edge`, `--radius` and `--card-shadow` for cards and panels. Use the same surface for study cards, topic practice, explanations and forms. Keep illustrations contained in their thumbnail or media frame.
- Use `--ink` for main text, `--muted` for secondary text and `--brand` for actions. Use `--control-line` for input boundaries and `--focus-color` for keyboard focus. Keep semantic status colors, clear state labels and system colors in forced-colors mode.
- Use shared tokens from [editorial-theme.css](../app/editorial-theme.css), including in CSS modules. Page and card surfaces stay flat and warm. Reserve pure white for content that requires it, such as inverse text or the original pixels of an image. White page overrides, cool glass gradients and frosted background images fall outside this theme.
- Omit unknown publication or verification dates from the interface. Preserve real dates and their labels, including “Last checked” in Community Insights.

Before releasing a surface change, compare Community Insights, state study cards and Topic Practice on desktop and at 390px. Also check one public question page, a study guide, a form and keyboard focus against the canvas and card colors.
