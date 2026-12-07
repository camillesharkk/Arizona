import assert from "node:assert/strict";
import { testLoader } from "./pack-test-utils.mjs";
const { upgradeLearningContext } = testLoader()("lib/learning-upgrade.ts");

for (const [feature, path] of [
  ["study_cards", "/new-york/study-cards/?topic=law&card=ny-1"],
  ["daily_study", "/nebraska/daily-study/"],
  ["community_insights", "/community-insights/?state=AZ#reply-composer"],
  ["full_practice", "/arizona-notary-practice-test/?mode=full&start=1"],
  ["study_settings", "/account/study-settings/?state=CA"],
  ["practice_questions", "/california/practice/?mode=practice&area=law#review-ca1"],
  ["practice_questions", "/california/wrong-answers/?view=favorites&attempt=saved-attempt"],
  ["ai_tutor", "/arizona-notary-practice-test/topic/law/?mode=practice#explanation"],
]) {
  assert.equal(upgradeLearningContext(feature, "AZ", path)?.returnTo, path);
}
assert.equal(upgradeLearningContext("daily_study", "AZ", "/daily-study/?token=secret&state=AZ")?.returnTo, "/daily-study/?state=AZ");
assert.equal(upgradeLearningContext("daily_study", "AZ", "/daily-study/?state=AZ&state=email%40example.invalid")?.returnTo, "/daily-study/?state=AZ");
for (const path of ["https://www.rekaexam.com/daily-study/", "//elsewhere.example/daily-study/", "/\\elsewhere.example/daily-study/", "/api/billing/webhook/", "/account/delete/"]) {
  assert.equal(upgradeLearningContext("daily_study", "AZ", path), null, path);
}
assert.equal(upgradeLearningContext("study_settings", "AZ", "/account/delete/"), null);
const oldEnvironment = process.env.VERCEL_ENV;
const oldDatabase = process.env.DATABASE_URL;
try {
  process.env.VERCEL_ENV = "production";
  delete process.env.DATABASE_URL;
  const { getStore } = testLoader()("lib/store/index.ts");
  await assert.rejects(getStore(), /Production database is not configured/);
  process.env.DATABASE_URL = "invalid-configuration";
  await assert.rejects(getStore(), /Production database is not configured/);
} finally {
  if (oldEnvironment === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = oldEnvironment;
  if (oldDatabase === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = oldDatabase;
}
console.log("Feature return paths and production data-store guard passed.");
