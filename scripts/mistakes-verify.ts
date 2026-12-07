/** Regression checks for wrong-answer mutations. Run with Node's strip-types support. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import { markMistakePromptSeen, mistakePrompt, readMistakePrompts } from "../lib/mistake-prompts.ts";
import { createMemoryStore } from "../lib/store/memory-store.ts";
import type { QuestionStat } from "../lib/store/types.ts";

const store = createMemoryStore();
let user: { id: string } | null = { id: "owner" };
let failWrites = false;
let pro = false;
let entitlementReads = 0;
let deliverySigns = 0;
const require = createRequire(import.meta.url);
const source = fs.readFileSync(new URL("../app/api/mistakes/route.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const routeModule = { exports: {} as Record<string, (request?: Request) => Promise<Response>> };
const routeRequire = (id: string) => {
  if (id === "next/server") return { NextResponse: { json: (body: unknown, init?: ResponseInit) => Response.json(body, init) } };
  if (id === "@/lib/session") return { getSession: async () => user };
  if (id === "@/lib/store") return { getStore: async () => ({ ...store,
    updateReviewStat: async (...args: Parameters<typeof store.updateReviewStat>) => {
      if (failWrites) throw new Error("simulated database failure");
      return store.updateReviewStat(...args);
    },
  }) };
  if (id === "@/lib/state-release") return { productionStateBlocked: () => false };
  if (id === "@/lib/free-state-catalog") return { isFreeState: (state: string) => ['AR', 'CO', 'IL', 'ME', 'MD', 'MO', 'MT', 'NE', 'NV', 'NJ', 'NM', 'OH', 'OR', 'UT', 'VT', 'WI', 'WY'].includes(state) };
  if (id === "@/lib/entitlements") return { hasStatePro: async () => { entitlementReads++; return pro; } };
  if (id === "@/lib/calendar") return { localDate: () => "2026-12-08" };
  if (id === "@/lib/review-save") return { savedInNotebook: (row: QuestionStat) => row.savedForReview };
  if (id === "@/lib/review-schedule") return { compareMistakes: () => 0, isDue: (row: QuestionStat) => row.nextReviewAt !== null };
  if (id === "@/lib/editorial-updates") return { needsUpdatedReview: () => false };
  if (id === "@/data/question-editorial-events") return { editorialUpdateByQuestion: new Map() };
  if (id === "@/lib/practice-draw") return { questionByBankId: (question_id: string) => ({ question_id, state: "AZ", is_free: question_id !== "paid-favorite", question_text: "Fixture" }) };
  if (id === "@/lib/practice-token") return { signPractice: async () => { deliverySigns++; return "fixture-token"; } };
  if (id.startsWith("@/")) return {};
  return require(id);
};
new Function("require", "module", "exports", compiled)(routeRequire, routeModule, routeModule.exports);
const post = async (body: unknown) => routeModule.exports.POST(new Request("http://localhost/api/mistakes/", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
}));
const stat: QuestionStat = {
  userId: "owner", questionId: "q1", topic: "identification", bank: "arizona-notary-exam", chapter: "id", state: "AZ",
  firstCorrect: false, lastCorrect: false, wrongCount: 3, rightCount: 2, reviewCount: 1, consecutiveCorrect: 0,
  reviewStage: 0, reviewPlan: "v2", lastWrongAt: null, lastReviewedAt: null, nextReviewAt: "2026-10-28T00:00:00Z",
  firstAt: null, lastAt: null, lastSelected: "A", lastCorrectOption: "B", mastered: false, favorited: false, savedForReview: true,
};
await store.upsertStat({ ...stat });
await store.upsertStat({ ...stat, userId: "other" });
assert.equal((await post({ questionId: "q1", favorited: true })).status, 200);
assert.equal((await store.getStat("owner", "q1"))?.favorited, true);
assert.equal((await store.getStat("other", "q1"))?.favorited, false);
assert.equal((await post({ questionId: "q1", favorited: false })).status, 200);
assert.equal((await store.getStat("owner", "q1"))?.favorited, false);
assert.equal((await post({ questionId: "q1", mastered: true })).status, 200);
let result = await store.getStat("owner", "q1");
assert.equal(result?.mastered, true);
assert.equal(result?.nextReviewAt, null);
assert.equal(result?.wrongCount, 3);
assert.equal(result?.lastSelected, "A");
assert.equal(result?.lastCorrect, false);
await store.upsertStat({ ...stat, favorited: true });
const removed = await post({ questionId: "q1", remove: true });
assert.equal(removed.status, 200);
const removedData = await removed.json();
assert.equal("userId" in removedData.stat, false);
result = await store.getStat("owner", "q1");
assert.equal(result?.wrongCount, 0);
assert.equal(result?.savedForReview, false);
assert.equal(result?.favorited, false);
assert.equal(result?.mastered, true);
assert.equal(result?.rightCount, 2);
assert.equal(result?.lastCorrect, false);
assert.equal((await store.getStat("other", "q1"))?.wrongCount, 3);
assert.equal((await post({ questionId: "missing", favorited: true })).status, 404);
assert.equal((await post({ questionId: "q1" })).status, 400);
assert.equal((await post({ questionId: "q1", mastered: "yes" })).status, 400);
user = null;
assert.equal((await post({ questionId: "q1", remove: true })).status, 401);
user = { id: "owner" };
failWrites = true;
const originalError = console.error;
console.error = () => undefined;
try {
  const failed = await post({ questionId: "q1", favorited: true });
  assert.equal(failed.status, 500);
  assert.match((await failed.json()).error, /try again/i);
} finally {
  console.error = originalError;
}
failWrites = false;
await store.upsertStat({ ...stat, questionId: "favorite-only", mastered: true, favorited: true });
const getNotebook = (query = "account=owner") => routeModule.exports.GET(new Request("http://localhost/api/mistakes/?state=AZ&" + query));
const notebook = await (await getNotebook("account=owner&view=favorites")).json();
assert.deepEqual(notebook.mistakes, []);
assert.equal(notebook.favorites[0].questionId, "favorite-only");
assert.equal(notebook.prompts[0]?.questionId, "favorite-only", "a favorite must be usable after it leaves the wrong-answer list");
assert.equal((await getNotebook("account=other")).status, 409);
assert.equal((await post({ questionId: "favorite-only", favorited: false, accountId: "other" })).status, 409);
assert.equal((await store.getStat("owner", "favorite-only"))?.favorited, true);
await store.upsertStat({ ...stat, questionId: "paid-favorite", mastered: true, favorited: true });
const locked = await (await getNotebook("account=owner&view=favorites")).json();
assert.ok(locked.favorites.some((row: QuestionStat) => row.questionId === "paid-favorite"));
assert.equal(locked.prompts.find((row: {questionId: string}) => row.questionId === "paid-favorite").question_text, "");
pro = true;
const unlocked = await (await getNotebook("account=owner&view=favorites")).json();
assert.equal(unlocked.prompts.find((row: {questionId: string}) => row.questionId === "paid-favorite").question_text, "Fixture");
await store.upsertStat({ ...stat, questionId: "paid-favorite", mastered: false, favorited: true });
const fullNotebook = await (await getNotebook()).json();
const previousEntitlementReads = entitlementReads;
const previousSigns = deliverySigns;
const summaryResponse = await getNotebook("account=owner&summary=1");
assert.equal(summaryResponse.headers.get("Cache-Control"), "private, no-store");
assert.deepEqual(await summaryResponse.json(), { state: "AZ", accountId: "owner", studyDay: "2026-12-08", dueCount: 1 });
assert.equal(fullNotebook.dueCount, 1);
assert.equal(entitlementReads, previousEntitlementReads, "Due badges must not fetch entitlements");
assert.equal(deliverySigns, previousSigns, "Due badges must not sign delivery tokens");
assert.equal((await getNotebook("account=other&summary=1")).status, 409);
const unseen = { favorited: false, seenMastered: false, seenFavorite: false };
assert.equal(mistakePrompt("mastered", unseen)?.title, "Mark as mastered?");
assert.equal(mistakePrompt("mastered", { ...unseen, seenMastered: true }), null);
assert.equal(mistakePrompt("favorite", unseen)?.confirm, "Add to Favorites");
assert.equal(mistakePrompt("favorite", { ...unseen, favorited: true }), null);
assert.equal(mistakePrompt("favorite", { ...unseen, seenFavorite: true }), null);
assert.equal(mistakePrompt("remove", { favorited: true, seenMastered: true, seenFavorite: true })?.title, "Delete this record?");
const flags = new Map<string, string>();
const storage = { getItem: (key: string) => flags.get(key) ?? null, setItem: (key: string, value: string) => { flags.set(key, value); } };
assert.deepEqual(readMistakePrompts(storage, "owner"), { mastered: false, favorite: false });
markMistakePromptSeen(storage, "owner", "mastered");
assert.deepEqual(readMistakePrompts(storage, "owner"), { mastered: true, favorite: false });
assert.deepEqual(readMistakePrompts(storage, "other"), { mastered: false, favorite: false });
markMistakePromptSeen(storage, "owner", "favorite");
const seen = readMistakePrompts(storage, "owner");
assert.equal(mistakePrompt("favorite", { favorited: false, seenMastered: seen.mastered, seenFavorite: seen.favorite }), null);
assert.equal(mistakePrompt("remove", { favorited: false, seenMastered: seen.mastered, seenFavorite: seen.favorite })?.confirm, "Delete record");
console.log("Wrong-answer mutations: favorite/unfavorite, master, remove, ownership, history, auth, and failure checks passed.");
