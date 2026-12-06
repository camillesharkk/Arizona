import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const origin = process.env.QUESTION_SESSION_BASE || 'http://127.0.0.1:3417';
const playwright = process.env.QUESTION_SESSION_PLAYWRIGHT || '.tools/browser/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(path.resolve(playwright)));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const questions = Array.from({ length: 195 }, (_, i) => ({
  question_id: `resume-${i + 1}`, question_text: `Practice prompt ${i + 1}`,
  option_a: 'First choice', option_b: 'Second choice', option_c: 'Third choice', option_d: 'Fourth choice',
  state: 'AZ', topic: 'duties', difficulty: 'easy', is_free: false, version: 1,
}));
const saved = {
  version: 1, owner: 'resume-fixture', state: 'AZ', mode: 'questions:all:all', seed: 37,
  idx: 180, questionIds: questions.map(item => item.question_id), flaggedIds: ['resume-180'],
  answers: { 'resume-180': 'A', 'resume-181': 'A' }, done: false, recordedIds: ['resume-180', 'resume-181'],
  topicCorrect: 1,
};

try {
  const page = await browser.newPage();
  const offsets = [];
  const reveals = [];
  const key = 'az-sitting:AZ:resume-fixture:questions:all:all';
  await page.addInitScript(({ key, saved }) => {
    if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, JSON.stringify(saved));
  }, { key, saved });
  await page.route('**/api/auth/me/', route => route.fulfill({ json: { user: { id: saved.owner, plan: 'pro' } } }));
  await page.route('**/api/practice/batch/', route => {
    const { offset } = route.request().postDataJSON();
    offsets.push(offset);
    if (offsets.length > 2) return route.fulfill({ status: 429, json: { error: 'Fixture batch quota reached' } });
    return route.fulfill({ json: {
      token: `topic-fixture-token-${offset}`, questions: questions.slice(offset, offset + 15), total: questions.length,
      nextOffset: offset + 15 < questions.length ? offset + 15 : null, freeCount: 0, topicCount: 0,
    } });
  });
  await page.route('**/api/practice/feedback/', route => {
    const entries = route.request().postDataJSON().answers.filter(item => item.display);
    reveals.push(entries.map(item => item.questionId));
    return route.fulfill({ json: {
      results: entries.map(({ questionId }) => ({ questionId, correctOption: questionId === 'resume-181' ? 'A' : 'B', explanation: 'Restored practice rule.', optionFeedback: {}, canonical: 'A' })),
    } });
  });
  const firstBatch = page.waitForRequest(request => request.url().endsWith('/api/practice/batch/'));
  await page.goto(origin + '/arizona-notary-practice-test/#question-bank', { waitUntil: 'domcontentloaded' });
  assert.equal((await firstBatch).postDataJSON().offset, 180, 'Resume requests the saved page directly');
  await page.locator('.quiz-stem').filter({ hasText: 'Practice prompt 181' }).waitFor();
  assert.deepEqual(offsets, [180]);
  assert.deepEqual(reveals, [['resume-181']]);
  await page.getByRole('button', { name: 'Previous answer', exact: true }).click();
  await page.locator('.quiz-stem').filter({ hasText: 'Practice prompt 180' }).waitFor();
  await page.getByText(/Restored practice rule/).first().waitFor();
  assert.deepEqual(offsets, [180, 165]);
  assert.deepEqual(reveals, [['resume-181'], ['resume-180']]);
  await page.getByRole('button', { name: 'Back to this question', exact: true }).click();
  await page.locator('.quiz-stem').filter({ hasText: 'Practice prompt 181' }).waitFor();
  const persisted = await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)), key);
  assert.deepEqual(persisted.questionIds, saved.questionIds);
  assert.deepEqual(persisted.answers, saved.answers);
  assert.equal(persisted.topicCorrect, 1);
  assert.equal(JSON.stringify(persisted).includes('Restored practice rule.'), false);
  console.log('Topic page 13 restored with one request, previous page loaded on demand, and saved answers stayed intact.');
} finally {
  await browser.close();
}
