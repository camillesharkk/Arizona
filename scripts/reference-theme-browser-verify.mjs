import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const base = process.env.THEME_BASE || 'http://localhost:3465';
const playwright = process.env.QUESTION_SESSION_PLAYWRIGHT || '.tools/browser/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(resolve(playwright)).href);
const output = process.env.THEME_OUTPUT;
if (output) await mkdir(output, { recursive: true });

const canvas = 'rgb(255, 255, 255)';
const ivory = 'rgb(255, 254, 250)';
const sage = 'rgb(232, 237, 225)';
const cases = [
  ['home', '/', '.editorial-faq details'],
  ['state-home', '/new-jersey/'],
  ['study-cards', '/new-jersey/study-cards/', '.study-face'],
  ['practice', '/new-jersey/practice/'],
  ['practice-questions', '/new-york/practice/#question-bank', 'section[aria-labelledby="sample-questions"] > article.card'],
  ['practice-question', '/new-jersey/practice/?mode=quick&start=1', '.card:has(> .quiz-stem)'],
  ['study-guide', '/new-jersey/study-guide/'],
  ['article', '/utah/guides/test-background-bond-oath-checklist/'],
  ['wrong-answers', '/new-jersey/wrong-answers/'],
  ['daily-study', '/new-jersey/daily-study/'],
  ['community', '/community-insights/'],
  ['reviews', '/reviews/'],
  ['pricing', '/pricing/'],
  ['login', '/login/'],
  ['contact', '/contact/'],
  ['legal', '/legal/cookies/'],
  ['not-found', '/theme-test-missing-page/'],
];
const browser = await chromium.launch({ channel: 'chrome' });
const rows = [];
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    for (const [name, route, cardSelector] of cases) {
      const page = await context.newPage();
      const response = await page.goto(base + route, { waitUntil: 'load' });
      const expectedStatus = name === 'not-found' ? 404 : 200;
      assert.equal(response.status(), expectedStatus, route);
      const actual = new URL(page.url());
      const expected = new URL(route, base);
      assert.equal(actual.pathname + actual.hash, expected.pathname + expected.hash);
      assert.equal(await page.locator('main h1').count(), 1, route);
      if (cardSelector) await page.locator(cardSelector).first().waitFor();
      const row = await page.evaluate(selector => {
        const theme = getComputedStyle(document.documentElement);
        const style = element => element && getComputedStyle(element);
        const firstVisible = candidates => [...document.querySelectorAll(candidates)].find(element => element.getClientRects().length);
        const card = selector && style(firstVisible(selector));
        const sidebar = style(firstVisible('.study-sidebar'));
        const primary = style(firstVisible('.btn-primary'));
        return {
          canvas: style(document.body).backgroundColor,
          surfaceToken: theme.getPropertyValue('--glass-fill').trim(),
          sidebar: sidebar?.backgroundColor,
          card: card && { background: card.backgroundColor, image: card.backgroundImage },
          primary: primary?.backgroundColor,
          overflow: document.documentElement.scrollWidth - innerWidth,
        };
      }, cardSelector);
      rows.push({ name, route, width, ...row });
      if (output && ['home', 'study-cards', 'practice-question', 'wrong-answers', 'community'].includes(name)) {
        await page.screenshot({ path: resolve(output, name + '-' + width + '.png'), animations: 'disabled' });
      }
      assert.equal(row.canvas, canvas, route + ' page canvas');
      assert.equal(row.surfaceToken, '#fffefa', route + ' shared card token');
      if (row.sidebar) assert.equal(row.sidebar, sage, route + ' sidebar');
      if (cardSelector) assert.deepEqual(row.card, { background: ivory, image: 'none' }, route + ' card surface');
      if (name === 'study-cards') {
        await page.getByRole('button', { name: 'Show answer', exact: true }).click();
        await page.getByRole('button', { name: 'Show question', exact: true }).waitFor();
        assert.equal(await page.locator('.study-face').evaluate(el => getComputedStyle(el).backgroundColor), ivory);
        if (output) await page.screenshot({ path: resolve(output, 'study-cards-answer-' + width + '.png'), animations: 'disabled' });
      }
      await page.close();
    }
    if (width === 390) {
      const page = await context.newPage();
      await page.goto(base + '/reviews/');
      const trigger = page.getByRole('button', { name: 'Open study navigation' });
      await trigger.focus();
      assert.equal(await trigger.evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
      await page.keyboard.press('Enter');
      const close = page.getByRole('button', { name: 'Close navigation' });
      assert.equal(await close.evaluate(el => document.activeElement === el), true);
      assert.equal(await page.locator('.study-drawer').evaluate(el => getComputedStyle(el).backgroundColor), sage);
      await page.keyboard.press('Escape');
      await page.getByRole('dialog', { name: 'Study navigation' }).waitFor({ state: 'hidden' });
      await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Open study navigation');
    }
    await context.close();
  }
} finally {
  await browser.close();
  if (output) await writeFile(resolve(output, 'theme-report.json'), JSON.stringify({ base, checkedAt: new Date().toISOString(), rows }, null, 2));
}
console.log('Theme verified on ' + rows.length + ' page and viewport combinations.');
