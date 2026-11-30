import assert from 'node:assert/strict';
import { testLoader } from './pack-test-utils.mjs';

const load = testLoader();
const { LIVE_STATES } = load('lib/ca-site.ts');
const { drawPractice, topicPage, topicPracticeSummary } = load('lib/practice-draw.ts');
const { isActiveQuestion } = load('lib/question-status.ts');
let topicsChecked = 0;
for (const state of LIVE_STATES) {
  const summary = topicPracticeSummary(state);
  assert.ok(summary.total > 0, `${state} has a practice bank`);
  assert.ok(summary.topics.length > 0, `${state} has clickable topics`);
  for (const { id, total, free } of summary.topics) {
    assert.ok(total > 0 && free <= total, `${state}/${id} counts`);
    for (const isPro of [false, true]) {
      const expected = isPro ? total : free;
      const batch = drawPractice({ state, mode: 'practice', focusArea: id, seed: 7, isPro });
      assert.equal(batch.questions.length, Math.min(10, expected), `${state}/${id} sitting count`);
      assert.ok(batch.questions.every(q => q.state === state && isActiveQuestion(q) && (isPro || q.is_free)), `${state}/${id} eligibility`);
      const page = topicPage({ state, topic: id, offset: 0, limit: 15, seed: 7, isPro });
      assert.equal(page.total, expected, `${state}/${id} bank count`);
    }
    topicsChecked++;
  }
  for (const isPro of [false, true]) {
    const bank = topicPage({ state, offset: 0, limit: 0, seed: 7, isPro });
    assert.equal(bank.total, isPro ? summary.total : summary.free, `${state} bank count`);
    if (summary.hard.total) {
      const hard = topicPage({ state, difficulty: 'hard', offset: 0, limit: 15, seed: 7, isPro });
      assert.equal(hard.total, isPro ? summary.hard.total : summary.hard.free, `${state} hard count`);
      assert.ok(hard.questions.every(q => q.difficulty === 'hard' && (isPro || q.is_free)));
    }
  }
  assert.doesNotMatch(JSON.stringify(summary), /question_text|correct_option|explanation|option_feedback/);
}
console.log(`Verified ${topicsChecked} topics in ${LIVE_STATES.length} state banks.`);
