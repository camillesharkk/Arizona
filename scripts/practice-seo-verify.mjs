import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import html from "next/dist/compiled/node-html-parser/index.js";
import { testLoader } from "./pack-test-utils.mjs";

const load = testLoader();
const { prepPacks } = load("lib/prep-pack.ts");
const { drawPractice, eligiblePracticeBank, questionByBankId } = load("lib/practice-draw.ts");
const { publicPracticeSamples, publicPracticeSampleVersions } = load("lib/public-practice-samples.ts");
const { resolveAnswerEvidence } = load("lib/answer-evidence.ts");
const { explanationParts } = load("lib/explanation.ts");
const { examStartParams, examCompleteParams } = load("lib/analytics.ts");
const ledger = new Map(readFileSync("docs/question-bank-audit/evidence.jsonl", "utf8")
  .trim().split("\n").map(line => JSON.parse(line)).map(row => [row.id, row]));

const questionsPages = { MO: "missouri", RI: "rhode-island", WI: "wisconsin", OR: "oregon", NM: "new-mexico" };
const addedQuestionStates = [
  "AR", "CA", "CO", "CT", "HI", "IL", "IN", "LA", "ME", "MD", "MT", "NE", "NV", "NJ",
  "NY", "NC", "PA", "TX", "UT", "VT", "WY",
];
const { publicQuestionPageSamples, publicArizonaTopicSamples } = load("lib/public-practice-samples.ts");
const { arizonaTopicNotes } = load("data/arizona-public-topic-notes.ts");
const additionalPracticePaths = { CA: "/california/practice/", HI: "/hawaii/practice/" };
const { paths } = load("lib/paths.ts");

function verifyReviewedSample(sample, state) {
  const question = questionByBankId(sample.question_id);
  assert.ok(question?.is_free, sample.question_id);
  assert.equal(question.state, state);
  assert.equal(question.version, sample.version);
  assert.ok(sample.options[sample.correct]?.trim(), sample.question_id);
  assert.ok(Object.keys(sample.options).filter(letter => letter !== sample.correct).every(letter => sample.optionFeedback[letter]?.trim()), sample.question_id);
  assert.ok(resolveAnswerEvidence(sample).href?.startsWith("https://"));
  const review = ledger.get(sample.question_id);
  assert.match(review?.status, /^(verified_unchanged|revised_rechecked)$/);
  assert.equal(review.version, question.version);
  const fingerprint = createHash("sha256").update(JSON.stringify([
    question.state, question.question_id, question.version, question.question_text, question.scenario_text,
    ...["A", "B", "C", "D"].map(letter => [question[`option_${letter.toLowerCase()}`], question.option_feedback?.[letter]]),
    question.correct_option, question.explanation, question.source_id, question.source_reference,
    question.effective_from, question.topic, question.study_topic, question.is_free,
  ])).digest("hex");
  assert.equal(review.contentSha256, fingerprint, sample.question_id);
}

for (const state of addedQuestionStates) {
  const samples = publicQuestionPageSamples(state);
  assert.equal(samples.length, 5, `${state}: five audited free samples`);
  for (const sample of samples) verifyReviewedSample(sample, state);
}
for (const [topic, note] of Object.entries(arizonaTopicNotes)) {
  const samples = publicArizonaTopicSamples(topic);
  const count = topic === "copy-certification" ? 0 : topic === "electronic-ron" ? 1 : 2;
  assert.equal(samples.length, count, topic);
  assert.ok(note.paragraphs.length && note.sources.length, topic);
  for (const sample of samples) {
    verifyReviewedSample(sample, "AZ");
    assert.equal(questionByBankId(sample.question_id).topic, topic);
  }
}

for (const state of ["NY", "OH", "NC", ...Object.keys(questionsPages)]) {
  assert.ok(Object.hasOwn(publicPracticeSampleVersions, state), state);
  const samples = publicPracticeSamples(state);
  assert.equal(samples.length, Object.keys(publicPracticeSampleVersions[state]).length);
  assert.ok(samples.length >= (state === "NC" ? 3 : 5) && samples.length <= 6);
  if (questionsPages[state]) assert.equal(samples.length, 5, state);
  for (const sample of samples) {
    verifyReviewedSample(sample, state);
    assert.ok(prepPacks[state].topics.some(topic => sample.guideHref === `${prepPacks[state].paths.study}#${topic.id}`));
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
  const publishedPages = [
    ...Object.entries(questionsPages).map(([state, slug]) => [state, `/${slug}/practice/`, publicQuestionPageSamples(state)]),
    ...addedQuestionStates.map(state => [state, additionalPracticePaths[state] ?? prepPacks[state].paths.practice, publicQuestionPageSamples(state)]),
    ["OH", prepPacks.OH.paths.practice, publicPracticeSamples("OH")],
    ...Object.keys(arizonaTopicNotes).map(topic => ["AZ", paths.topic(topic), publicArizonaTopicSamples(topic), topic]),
  ];
  const previouslyPublic = {
    CA: load("lib/ca-topics.ts").caStudyTopics.slice(0, 6).flatMap(topic =>
      load("data/ca-questions.ts").activeCaQuestions().filter(q => q.is_free && q.study_topic === topic.id).slice(0, 1).map(q => q.question_id)),
    HI: load("lib/hi-topics.ts").hiStudyTopics.slice(0, 6).flatMap(topic =>
      load("data/hi-questions.ts").publishedHiQuestions().filter(q => q.is_free && q.study_topic === topic.id).slice(0, 1).map(q => q.question_id)),
    NY: Object.keys(publicPracticeSampleVersions.NY),
    NC: Object.keys(publicPracticeSampleVersions.NC),
  };
  const allPublicIds = new Set([
    ...publishedPages.flatMap(([, , samples]) => samples.map(sample => sample.question_id)),
    ...Object.values(previouslyPublic).flat(),
  ]);
  const stateMoves = publishedPages.filter(([state]) => state !== "AZ").map(([, page]) =>
    [page.replace(/practice\/$/, "questions/"), page]);
  const topicMoves = Object.keys(arizonaTopicNotes).map(topic => [`/arizona/questions/${topic}/`, paths.topic(topic)]);
  const rootMoves = ["/arizona-notary-exam-questions/", "/arizona-notary-exam-questions-and-answers/", "/arizona/exam-questions/"]
    .map(old => [old, paths.practice]);
  const { redirects } = JSON.parse(readFileSync(join(process.env.NEXT_DIST_DIR || ".next", "routes-manifest.json"), "utf8"));
  const slashRedirect = redirects.find(redirect => redirect.source.startsWith("/:notfile("));
  assert.ok(slashRedirect, "Retain slash normalization for ordinary routes");
  const addsSlash = new RegExp(slashRedirect.regex);
  assert.equal(addsSlash.test("/pricing"), true);
  assert.equal(addsSlash.test("/pricing/"), false);
  for (const [old, target] of [...rootMoves, ...stateMoves, ...topicMoves]) {
    assert.equal(addsSlash.test(old.slice(0, -1)), false, "Vercel runs the generic redirect before " + old);
    for (const source of [old, old.slice(0, -1)]) {
      const query = "?topic=identity&difficulty=hard";
      const response = await fetch(base + source + query, { redirect: "manual" });
      assert.equal(response.status, 308, source);
      assert.equal(new URL(response.headers.get("location"), base).href, new URL(target + query, base).href);
      assert.equal((await fetch(base + target + query, { redirect: "manual" })).status, 200, target);
    }
  }
  const banks = new Map([...new Set(publishedPages.map(([state]) => state).concat("OH"))]
    .map(state => [state, eligiblePracticeBank(state)]));
  for (const [state, bank] of banks) {
    const protectedStems = bank.filter(question => !allPublicIds.has(question.question_id));
    assert.ok(protectedStems.length > 0);
    for (const question of protectedStems) {
      const jsonStem = JSON.stringify(question.question_text).slice(1, -1);
      assert.ok(!bundles.some(bundle => bundle.includes(question.question_text) || bundle.includes(jsonStem)),
        `${question.question_id} is present in a client chunk`);
    }
    console.log(`${state}: inspected ${bundles.length} client chunks for ${protectedStems.length} non-sample questions.`);
  }
  for (const [state, page, samples, topic] of publishedPages) {
    const publicIds = new Set([...samples.map(sample => sample.question_id), ...(previouslyPublic[state] ?? [])]);
    const protectedStems = banks.get(state).filter(question => !publicIds.has(question.question_id));
    for (const headers of [{}, { RSC: "1" }]) {
      const response = await fetch(base + page, { headers });
      assert.equal(response.status, 200, page);
      const markup = await response.text();
      assert.ok(!markup.includes("previous_versions"));
      if (samples && !headers.RSC) {
        const document = html.parse(markup);
        const section = document.querySelector('main section[aria-labelledby="sample-questions"]');
        if (samples.length) assert.ok(section && !section.closest('template'), page);
        const cards = section?.querySelectorAll("article") ?? [];
        assert.equal(cards.length, publicIds.size, page);
        const byId = new Map(cards.map(card => [card.id, card]));
        for (const id of publicIds) assert.ok(byId.has(`sample-${id}`), page + " missing " + id);
        for (const sample of samples) {
          const card = byId.get(`sample-${sample.question_id}`);
          assert.equal(card.querySelector("h3")?.text.replace(/^\d+\.\s*/, ""), sample.question_text);
          assert.equal(card.querySelector("p > strong")?.text, `Answer: ${sample.correct}. ${sample.options[sample.correct]}`);
          assert.equal(card.querySelector("details dd p")?.text, explanationParts(sample.explanation).rule);
          assert.equal(card.querySelector(".answer-source a")?.getAttribute("href"), resolveAnswerEvidence(sample).href);
          assert.equal(card.querySelector("time")?.getAttribute("datetime"), sample.last_verified_at);
        }
        if (topic) {
          const note = document.querySelector('main section[aria-labelledby="topic-rule"]');
          assert.ok(note && !note.closest("[hidden]") && note.querySelectorAll("a").length > 0, topic);
        }
      }
      for (const question of protectedStems) {
        assert.ok(!markup.includes(question.question_text), `${question.question_id} is present in the practice response`);
      }
    }
    console.log(`${page}: inspected HTML and RSC for ${protectedStems.length} non-sample questions.`);
  }
}
