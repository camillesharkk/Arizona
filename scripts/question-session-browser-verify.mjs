import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { testLoader } from './pack-test-utils.mjs';

const origin = process.env.QUESTION_SESSION_BASE || 'http://127.0.0.1:3417';
const playwright = process.env.QUESTION_SESSION_PLAYWRIGHT || '.tools/browser/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(path.resolve(playwright)));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const bankStates = (process.env.QUESTION_SESSION_STATES || 'AZ,NY,NC,WY').split(',').filter(Boolean);
const { packFor } = testLoader()('lib/prep-pack.ts');
const options = { timeout: 30000 };

try {
  for (const state of bankStates) {
    const page = await browser.newPage();
    const bank = page.locator('#question-bank');
    const batch = '**/api/practice/batch/';
    let release;
    const hold = new Promise(resolve => { release = resolve; });
    const batchRequested = page.waitForRequest(request => request.url().endsWith('/api/practice/batch/') && request.postDataJSON()?.kind === 'topic', options);
    await page.route(batch, async route => {
      await hold;
      await route.continue();
    }, { times: 1 });
    const bankPath = (state === 'AZ' ? '/arizona-notary-practice-test/' : packFor(state).paths.practice) + '#question-bank';
    await page.goto(origin + bankPath, { waitUntil: 'domcontentloaded' });
    await batchRequested;
    try {
      await bank.getByRole('status').filter({ hasText: 'Loading' }).waitFor({ timeout: 3500 });
      assert.equal(await bank.getByText('No questions match these filters.').count(), 0, `${state} does not announce empty while loading`);
    } finally {
      release();
    }
    await bank.locator('.q-option').first().waitFor(options);
    await bank.getByText(/This session correct 0/).waitFor(options);

    if (state === 'AZ' && (process.env.QUESTION_SESSION_BASE || '').includes('127.0.0.1')) {
      let releaseWrong;
      const heldWrong = new Promise(resolve => { releaseWrong = resolve; });
      const obsoleteRequest = page.waitForRequest(request => request.url().endsWith('/api/practice/batch/') && request.postDataJSON()?.filter === 'wrong', options);
      await page.route(batch, async route => {
        await heldWrong;
        await route.continue().catch(() => {});
      }, { times: 1 });
      await bank.getByRole('button', { name: 'Wrong', exact: true }).click();
      const obsolete = await obsoleteRequest;
      const aborted = page.waitForEvent('requestfailed', { predicate: request => request === obsolete, timeout: 5000 });
      try {
        await bank.getByRole('button', { name: 'All topics', exact: true }).click();
        await bank.locator('.q-option').first().waitFor(options);
        await aborted;
      } finally {
        releaseWrong();
      }
    }

    let fail = true;
    await page.route(batch, async route => {
      if (route.request().postDataJSON()?.filter === 'wrong' && fail) {
        fail = false;
        await route.fulfill({ status: 503, json: { error: 'Temporary test failure' } });
      } else {
        await route.continue();
      }
    });
    await bank.getByRole('button', { name: 'Wrong', exact: true }).click();
    await bank.getByRole('alert').waitFor(options);
    await bank.getByRole('button', { name: 'Retry', exact: true }).click();
    await bank.getByText('No questions match these filters.').waitFor(options);
    assert.equal(await bank.locator('.q-option').count(), 0);
    await bank.getByRole('button', { name: 'All topics', exact: true }).click();
    await bank.locator('.q-option').first().waitFor(options);
    await bank.locator('.q-option').first().click();
    const feedback = bank.locator('.answer-result').first();
    await feedback.waitFor(options);
    const explanation = await feedback.innerText();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await feedback.waitFor(options);
    assert.equal(await feedback.innerText(), explanation);
    await page.close();
    console.log(`${state} question bank state transitions and feedback restoration passed`);
  }

  if (process.env.QUESTION_SESSION_SKIP_QUICK !== '1') {
    const page = await browser.newPage();
    const path = packFor('WY').paths.practice + '?mode=quick&start=1';
    const getBatch = () => page.waitForResponse(response => response.url().endsWith('/api/practice/batch/') && response.request().postDataJSON()?.mode === 'quick', options);
    let batch = getBatch();
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    const first = await (await batch).json();
    assert.equal(first.questions.length, 10);
    const question = packFor('WY').questions().find(row => row.question_id === first.questionIds[0]);
    assert.ok(question);
    const correct = question[`option_${question.correct_option.toLowerCase()}`];
    const option = page.locator('.q-option').filter({ hasNotText: correct }).first();
    await option.click();
    const wrong = page.locator('.answer-result.is-wrong').first();
    await wrong.waitFor(options);
    const explanation = await wrong.innerText();
    const stem = await page.locator('.quiz-stem').first().innerText();

    batch = getBatch();
    await page.reload({ waitUntil: 'domcontentloaded' });
    const restored = await (await batch).json();
    assert.deepEqual(restored.questionIds, first.questionIds);
    assert.ok(restored.questions.every(row => !row.correct_option && !row.explanation), 'Batch stays redacted for unanswered questions');
    await wrong.waitFor({ timeout: 5000 });
    assert.equal(await wrong.innerText(), explanation);
    assert.equal(await page.locator('.quiz-stem').first().innerText(), stem);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    assert.notEqual(await page.locator('.quiz-stem').first().innerText(), stem);
    assert.equal(await page.locator('.card:has(> .quiz-stem) .answer-result').count(), 0, 'Next unanswered question stays unrevealed');
    const secondStem = await page.locator('.quiz-stem').first().innerText();
    const secondOption = page.locator('.q-option').first();
    const secondChoice = await secondOption.innerText();
    await secondOption.click();
    await page.locator('.q-option.correct').first().waitFor(options);
    await page.locator('.card:has(> .quiz-stem) .answer-result').first().waitFor(options);
    const secondBatch = getBatch();
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.deepEqual((await (await secondBatch).json()).questionIds, first.questionIds);
    await page.locator('.q-option.correct').first().waitFor(options);
    await page.locator('.card:has(> .quiz-stem) .answer-result').first().waitFor(options);
    assert.equal(await page.locator('.quiz-stem').first().innerText(), secondStem);
    assert.ok((await page.locator('.q-option[aria-pressed=true]').first().innerText()).startsWith(secondChoice));
    await page.getByRole('button', { name: 'Previous answer', exact: true }).click();
    await wrong.waitFor(options);
    assert.match(await wrong.innerText(), /Incorrect/);
    assert.match(await wrong.innerText(), /Last verified/);
    assert.ok((await wrong.locator('.answer-source a').getAttribute('href')).startsWith('https://'));
    await page.close();
    console.log('WY Quick 10 restored both answers and kept unanswered feedback hidden');
  }
} finally {
  await browser.close();
}
