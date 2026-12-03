import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const base = process.env.RUM_TEST_BASE || 'http://127.0.0.1:3426';
assert.equal(new URL(base).hostname, '127.0.0.1', 'This fixture uses a fake provider ID on the local server only');
const playwright = process.env.RUM_TEST_PLAYWRIGHT || '.tools/browser/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(path.resolve(playwright)));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext();
await context.route('https://www.googletagmanager.com/gtag/js**', route => route.fulfill({ contentType: 'application/javascript', body: '' }));
await context.addInitScript(() => {
  window.gtag = (...args) => {
    if (args[0] === 'event' && args[1] === 'web_vital') {
      const events = JSON.parse(localStorage.getItem('rum-browser-evidence') || '[]');
      localStorage.setItem('rum-browser-evidence', JSON.stringify([...events, args[2]]));
    }
  };
});
const page = await context.newPage();
const settings = `${base}/legal/cookies/`;
const events = () => page.evaluate(() => JSON.parse(localStorage.getItem('rum-browser-evidence') || '[]'));

async function visitReviews() {
  await page.goto(`${base}/reviews/?analytics_debug=1&attempt=fixture-private-value`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.azGaMeasurementId === 'G-RUMTEST123');
}

async function interact() {
  await page.evaluate(() => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'RUM browser fixture action';
    button.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:10000';
    button.onclick = () => {
      // Deterministic Event Timing sample for a real, trusted browser click.
      const until = performance.now() + 96;
      while (performance.now() < until) { /* fixture work */ }
      button.style.color = 'navy';
    };
    document.body.append(button);
  });
  await page.getByRole('button', { name: 'RUM browser fixture action' }).click();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

try {
  const staticContext = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await staticContext.newPage();
  for (const route of ['/', '/reviews/']) {
    await staticPage.goto(`${base}${route}`);
    assert.equal(await staticPage.getByRole('link', { name: 'Cookie settings', exact: true }).getAttribute('href'), '/legal/cookies/#performance-analytics');
  }
  await staticContext.close();
  await visitReviews();
  assert.equal(await page.getByRole('link', { name: 'Cookie settings', exact: true }).getAttribute('href'), '/legal/cookies/#performance-analytics');
  await interact();
  await page.goto(settings);
  assert.deepEqual(await events(), [], 'Unset preference sends no Web Vitals');
  await page.getByRole('button', { name: 'Decline performance analytics' }).click();
  await page.getByRole('status').filter({ hasText: 'Performance analytics declined.' }).waitFor();
  await visitReviews();
  await interact();
  await page.goto(settings);
  assert.deepEqual(await events(), [], 'Declined preference sends no Web Vitals');

  await page.getByRole('button', { name: 'Allow performance analytics' }).click();
  await page.getByRole('status').filter({ hasText: 'Performance analytics allowed.' }).waitFor();
  await visitReviews();
  await page.evaluate(() => history.pushState({}, '', '/community-insights/?attempt=fixture-private-value'));
  await interact();
  await page.goto(settings);
  const collected = await events();
  assert.deepEqual(collected.map(event => event.metric_name).sort(), ['CLS', 'INP', 'LCP']);
  for (const event of collected) {
    assert.equal(event.page_type, 'reviews');
    assert.equal(event.route_context, 'after_client_navigation');
    assert.equal(event.metric_navigation, 'navigate');
    assert.equal(event.metric_revision, 1);
    assert.equal(event.metric_unit, event.metric_name === 'CLS' ? 'score' : 'ms');
    assert.equal(event.rum_debug, '1');
    assert.equal(event.rum_version, '1-web-vitals-6_2_2');
    assert.equal(event.debug_mode, true);
    assert.equal(event.traffic_type, 'internal');
    assert.equal(event.page_location, `${base}/`);
    assert.equal(event.page_referrer, `${base}/`);
    assert.doesNotMatch(JSON.stringify(event), /fixture-private-value|source|landing_page|user_id/i);
  }

  await visitReviews();
  await page.evaluate(() => history.pushState({}, '', '/account/?token=fixture-private-value'));
  await interact();
  await page.goto(settings);
  assert.deepEqual(await events(), collected, 'A private SPA route does not emit RUM');
  await page.getByRole('button', { name: 'Decline performance analytics' }).click();
  await page.getByRole('status').filter({ hasText: 'Performance analytics declined.' }).waitFor();
  await visitReviews();
  await interact();
  await page.goto(settings);
  assert.deepEqual(await events(), collected, 'Revocation blocks subsequent full page visits');
  console.log(JSON.stringify({ collected, unset: 'blocked', declined: 'blocked', privateSpa: 'blocked', revoked: 'blocked' }, null, 2));
} finally {
  await browser.close();
}
