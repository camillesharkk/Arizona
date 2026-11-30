import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import html from "next/dist/compiled/node-html-parser/index.js";
import { testLoader } from "./pack-test-utils.mjs";

const load = testLoader();
const { prepPacks } = load("lib/prep-pack.ts");
const { drawPractice } = load("lib/practice-draw.ts");
const { publicPracticeSamples, publicPracticeSampleVersions } = load("lib/public-practice-samples.ts");
const { resolveAnswerEvidence } = load("lib/answer-evidence.ts");
const { explanationParts } = load("lib/explanation.ts");
const { examStartParams, examCompleteParams } = load("lib/analytics.ts");
const ledger = new Map(readFileSync("docs/question-bank-audit/evidence.jsonl", "utf8")
  .trim().split("\n").map(line => JSON.parse(line)).map(row => [row.id, row]));

const questionsPages = { MO: "missouri", RI: "rhode-island", WI: "wisconsin", OR: "oregon", NM: "new-mexico" };
const { serverStateQuestions } = load("data/full-state-server.ts");

for (const state of ["NY", "OH", "NC", ...Object.keys(questionsPages)]) {
  assert.ok(Object.hasOwn(publicPracticeSampleVersions, state), state);
  const samples = publicPracticeSamples(state);
  assert.equal(samples.length, Object.keys(publicPracticeSampleVersions[state]).length);
  assert.ok(samples.length >= (state === "NC" ? 3 : 5) && samples.length <= 6);
  if (questionsPages[state]) assert.equal(samples.length, 5, state);
  const bank = questionsPages[state] ? serverStateQuestions(state) : prepPacks[state].questions();
  for (const sample of samples) {
    const question = bank.find(row => row.question_id === sample.question_id);
    assert.ok(question?.is_free);
    assert.equal(question.state, state);
    assert.ok(["A", "B", "C", "D"].filter(letter => letter !== sample.correct).every(letter => sample.optionFeedback[letter]?.trim()));
    assert.ok(prepPacks[state].topics.some(topic => sample.guideHref === `${prepPacks[state].paths.study}#${topic.id}`));
    assert.ok(resolveAnswerEvidence(sample).href?.startsWith("https://"));
    const review = ledger.get(sample.question_id);
    assert.match(review.status, /^verified_/);
    assert.equal(review.version, question.version);
    const fingerprint = createHash("sha256").update(JSON.stringify([
      question.state, question.question_id, question.version, question.question_text, question.scenario_text,
      ...["A", "B", "C", "D"].map(letter => [question[`option_${letter.toLowerCase()}`], question.option_feedback?.[letter]]),
      question.correct_option, question.explanation, question.source_id, question.source_reference,
      question.effective_from, question.topic, question.study_topic, question.is_free,
    ])).digest("hex");
    assert.equal(review.contentSha256, fingerprint, sample.question_id);
  }
  if (state === "NC" || questionsPages[state]) continue;
  const start = examStartParams({ mode: "full", questionCount: prepPacks[state].fullCount, plan: "free", state });
  const complete = examCompleteParams({ ...start, mode: "full", questionCount: start.question_count, answeredCount: 40, score: 90, passed: false });
  assert.equal(start.mode, "full40");
  assert.equal(complete.mode, "full40");
  assert.equal(complete.state, state);
}

for (const focusArea of ["acknowledgments", "identification"]) {
  const result = drawPractice({ state: "AZ", seed: 12, isPro: false, mode: "practice", focusArea });
  assert.ok(result.questions.length > 0 && result.questions.length <= 10);
  assert.ok(result.questions.every(question => question.topic === focusArea && question.state === "AZ" && question.is_free));
}
console.log("Reviewed public sample revisions, official references, AZ topic draws, and state-specific full practice analytics passed.");

if (process.env.PRACTICE_SEO_BASE) {
  const base = process.env.PRACTICE_SEO_BASE.replace(/\/$/, "");
  const dist = join(process.env.NEXT_DIST_DIR || ".next", "static");
  const staticFiles = readdirSync(dist, { recursive: true });
  assert.ok(!staticFiles.some(file => file.endsWith(".js.map")), "Production publishes JavaScript source maps");
  const bundles = staticFiles.filter(file => file.endsWith(".js"))
    .map(file => readFileSync(join(dist, file), "utf8"));
  assert.ok(bundles.length);
  const ohio = serverStateQuestions("OH");
  for (const [state, bank] of [
    ["NY", prepPacks.NY.questions()], ["OH", ohio],
    ...Object.keys(questionsPages).map(state => [state, serverStateQuestions(state)]),
  ]) {
    const approved = publicPracticeSampleVersions[state];
    const protectedStems = bank.filter(question => !Object.hasOwn(approved, question.question_id));
    assert.ok(protectedStems.length > 0);
    for (const question of protectedStems) {
      const jsonStem = JSON.stringify(question.question_text).slice(1, -1);
      assert.ok(!bundles.some(bundle => bundle.includes(question.question_text) || bundle.includes(jsonStem)),
        `${question.question_id} is present in a client chunk`);
    }
    const page = questionsPages[state] ? `/${questionsPages[state]}/questions/` : prepPacks[state].paths.practice;
    for (const headers of [{}, { RSC: "1" }]) {
      const response = await fetch(base + page, { headers });
      assert.equal(response.status, 200);
      const markup = await response.text();
      assert.ok(!markup.includes("previous_versions"));
      if (questionsPages[state] && !headers.RSC) {
        const document = html.parse(markup);
        const section = document.querySelector('main section[aria-labelledby="sample-questions"]');
        assert.ok(section && !section.closest('[hidden]') && !section.closest('template'), page);
        const cards = section.querySelectorAll("article");
        const samples = publicPracticeSamples(state);
        assert.deepEqual(cards.map(card => card.id), Array.from(samples, sample => `sample-${sample.question_id}`));
        for (const [index, sample] of samples.entries()) {
          const card = cards[index];
          assert.equal(card.querySelector("h3")?.text, `${index + 1}. ${sample.question_text}`);
          assert.equal(card.querySelector("p > strong")?.text, `Answer: ${sample.correct}. ${sample.options[sample.correct]}`);
          assert.equal(card.querySelector("details dd p")?.text, explanationParts(sample.explanation).rule);
          assert.equal(card.querySelector(".answer-source a")?.getAttribute("href"), resolveAnswerEvidence(sample).href);
          assert.equal(card.querySelector("time")?.getAttribute("datetime"), sample.last_verified_at);
        }
      }
      for (const question of protectedStems) {
        assert.ok(!markup.includes(question.question_text), `${question.question_id} is present in the practice response`);
      }
    }
    console.log(`${state}: inspected HTML, RSC and ${bundles.length} client chunks for ${protectedStems.length} non-sample questions.`);
  }
}
