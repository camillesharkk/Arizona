
import assert from "node:assert/strict";
import { getPracticeQuestions, gradePractice } from "../lib/canada-drone-practice.ts";

const questions = getPracticeQuestions();
assert.equal(questions.length, 10);
assert.equal(new Set(questions.map((question) => question.id)).size, 10);
for (const question of questions) {
  assert.deepEqual(Object.keys(question).sort(), ["id", "options", "prompt", "topic"]);
  assert.equal(question.options.length, 4);
  assert.equal(new Set(question.options).size, 4);
}

const response = new FormData();
assert.equal(gradePractice(response), null);

const answers = ["1", "3", "0", "2", "1", "0", "3", "2", "0", "1"];
questions.forEach((question, index) => response.set(question.id, answers[index]!));
const perfect = gradePractice(response);
assert.equal(perfect?.score, 10);
assert.equal(perfect?.items.length, 10);
for (const item of perfect?.items ?? []) {
  assert.equal(item.optionFeedback.length, 4);
  assert.ok(item.optionFeedback.every(Boolean));
  assert.ok(item.source.url.startsWith("https://"));
}
response.set(questions[0]!.id, "2");
assert.equal(gradePractice(response)?.score, 9);
response.append(questions[0]!.id, "1");
assert.equal(gradePractice(response), null);
response.set(questions[0]!.id, "4");
assert.equal(gradePractice(response), null);
response.set(questions[0]!.id, new Blob(["1"]));
assert.equal(gradePractice(response), null);

console.log("Canada drone practice: question visibility, score and malformed submissions verified.");
