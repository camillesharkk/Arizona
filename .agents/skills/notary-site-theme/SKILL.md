---
name: notary-site-theme
description: Apply and verify the Notary Exam Prep reference theme on every page, state, layout and reusable learning card.
---

# Notary Exam Prep site theme

Use the approved palette and visual style from commit `2933078` on every first-party page, including the homepage, state and article pages, practice, study cards, daily study, wrong answers, community, reviews, pricing, account, authentication, forms and error pages. Apply it on desktop and mobile. All new content inherits this default unless the owner explicitly requests a theme change.

- Use the shared [theme tokens](../../../app/editorial-theme.css). The canvas is warm `--bg` `#F6F5EE`, the sidebar and mobile drawer are sage `--sidebar-background` `#E8EDE1`, and learning cards and panels are solid ivory `--surface` `#FFFEFA`. These are the sampled reference colors.
- Use the shared card radius, border and subtle shadow. Reuse the same ivory on both sides of study cards, in the wrong-answer notebook and on shared practice cards. Keep deep green text and active navigation `#173C36`, and primary actions `#205D4E`.
- Let page wrappers inherit the canvas and use shared variables in CSS modules and new components. Remove CSS overrides that introduce a white page or cool translucent card gradients. Keep illustrations inside their media frames, and preserve meaningful success, warning and error colors.
- Keep existing page order and interactions, keyboard focus rings, system forced colors and the current reduced-motion behavior. See the [visual standard](../../../docs/visual-standard.md).
- On Question Bank pages across all states, including topic routes and previews, render standalone sample questions after the existing content and interactive bank, inside the same `main`. Preserve the order of the original sections, sample anchors, answers, official evidence and verification dates. Keep the homepage and its existing sample in their original arrangement. Practice, study guide, exam guide and study card layouts follow their existing templates. Use HTML order so desktop, mobile, keyboard and no-JavaScript reading order agree.
- On completed Quick 10 results, show the shared next-step cards after the score and before the individual answer explanations. Use the standard warm canvas and solid ivory card surfaces, one action per card, and a collapsed disclosure for secondary options. Keep action targets at least 44 CSS pixels tall and allow text to wrap on mobile. Place existing state practice overviews ahead of the practice questions.

Run `node scripts/reference-theme-browser-verify.mjs` with `THEME_BASE` pointing to a running local, preview or production site. Set `QUESTION_SESSION_PLAYWRIGHT` if Playwright is outside the repository’s usual `.tools/browser` path. Set `THEME_OUTPUT` to save screenshots and computed-style evidence. Check the 1440px and 390px results, including the drawer focus and flat card surfaces. When changing Question Bank sample placement, verify that the bank precedes the sample in the rendered HTML, existing sample links still work, and the homepage sample stays in its original position. For a change that touches authenticated views, also check actual study and account screens with an authorized test account.
