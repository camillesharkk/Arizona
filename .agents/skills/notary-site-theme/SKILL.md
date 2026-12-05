---
name: notary-site-theme
description: Apply and verify the Notary Exam Prep reference theme on every page, state, layout and reusable learning card.
---

# Notary Exam Prep site theme

Use the owner’s December 4, 2026 New Jersey Wrong-answer notebook palette on every first-party page, including the homepage, state and article pages, practice, study cards, daily study, wrong answers, community, reviews, pricing, account, authentication, forms and error pages. Apply it on desktop and mobile.

- Use the shared [theme tokens](../../../app/editorial-theme.css). The canvas is warm `--bg` `#F6F5EE`, the sidebar and mobile drawer are sage `--sidebar-background` `#E8EDE1`, and learning cards and panels are solid ivory `--surface` `#FFFEFA`. These are the sampled reference colors.
- Use the shared card radius, border and subtle shadow. Reuse the same ivory on both sides of study cards, in the wrong-answer notebook and on shared practice cards. Keep deep green text and active navigation `#173C36`, and primary actions `#205D4E`.
- Let page wrappers inherit the canvas and use shared variables in CSS modules and new components. Remove CSS overrides that introduce a white page or cool translucent card gradients. Keep illustrations inside their media frames, and preserve meaningful success, warning and error colors.
- Keep existing page order and interactions, keyboard focus rings, system forced colors and the current reduced-motion behavior. See the [visual standard](../../../docs/visual-standard.md).
- On every state's completed Quick 10 result, use the shared `btn btn-ghost` ivory outlined pill for every action in the same row as “Try another Quick 10.” Keep link destinations, labels and button behavior. Allow the row to wrap on mobile, with targets at least 44 CSS pixels tall. The separate primary review action keeps its primary styling.

Run `node scripts/reference-theme-browser-verify.mjs` with `THEME_BASE` pointing to a running local, preview or production site. Set `QUESTION_SESSION_PLAYWRIGHT` if Playwright is outside the repository’s usual `.tools/browser` path. Set `THEME_OUTPUT` to save screenshots and computed-style evidence. Check the 1440px and 390px results, including the drawer focus and flat card surfaces. For a change that touches authenticated views, also check actual study and account screens with an authorized test account.
