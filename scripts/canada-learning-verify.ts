import assert from "node:assert/strict";
import {
  emptyCanadaLearning, latestCanadaAnswers, mergeCanadaLearning, reviewCanadaCard, storeCanadaAttempt,
  type CanadaAttempt,
} from "../lib/canada-learning.ts";

const missed: CanadaAttempt = {
  id: "first", startedAt: 1, finishedAt: 2,
  items: [{ questionId: "exam-entry", topic: "air-law", correct: false }],
};
const corrected: CanadaAttempt = {
  id: "second", startedAt: 3, finishedAt: 4,
  items: [{ questionId: "exam-entry", topic: "air-law", correct: true }],
};
const day = 86_400_000;
const firstReview = reviewCanadaCard(undefined, true, day);
const secondReview = reviewCanadaCard(firstReview, true, 2 * day);
assert.equal(firstReview.dueAt, 2 * day);
assert.equal(secondReview.dueAt, 4 * day);
assert.equal(reviewCanadaCard(secondReview, false, 3 * day).dueAt, 3 * day);

const guest = {
  ...storeCanadaAttempt(emptyCanadaLearning(), missed),
  cards: { intro: secondReview }, favorites: { "exam-entry": true }, lessons: { "air-law": true },
};
const account = {
  ...storeCanadaAttempt(storeCanadaAttempt(emptyCanadaLearning(), missed), corrected),
  cards: { intro: firstReview }, favorites: { "exam-entry": false }, lessons: { "air-law": false },
};
const combined = mergeCanadaLearning(guest, account);
assert.deepEqual(combined.attempts, [corrected, missed]);
assert.deepEqual(combined.cards, { intro: secondReview });
assert.equal(combined.favorites["exam-entry"], false);
assert.equal(combined.lessons["air-law"], false);
assert.deepEqual(latestCanadaAnswers(combined.attempts), corrected.items);
assert.equal(storeCanadaAttempt(combined, corrected), combined);
assert.deepEqual(mergeCanadaLearning(guest, combined), combined);
assert.deepEqual(mergeCanadaLearning(emptyCanadaLearning(), account), account);
console.log("Canada learning replay, guest merge, empty import, account removals and card schedule passed.");
