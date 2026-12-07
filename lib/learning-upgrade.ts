import { stateByCode } from "./states.ts";
import type { StateCode } from "./types.ts";

export const learningFeatures = ["study_cards", "daily_study", "community_insights", "full_practice", "practice_questions", "ai_tutor", "study_settings", "exam_readiness"] as const;
export type LearningFeature = typeof learningFeatures[number];
export type LearningReturn = { feature: LearningFeature; state: StateCode; returnTo: string };

const key = "notary-learning-return";
const base = "https://notary.invalid";

const practicePath = /^\/(?:arizona-notary-practice-test(?:-free)?(?:\/topic\/[a-z0-9-]+)?|(?:preview\/)?[a-z-]+\/(?:practice|practice-test))\/?$/;
const featurePaths: Record<LearningFeature, RegExp> = {
  community_insights: /^\/community-insights\/?$/,
  daily_study: /^\/(?:[a-z-]+\/|preview\/[a-z-]+\/)?daily-study\/?$/,
  study_cards: /^\/(?:arizona-notary-study-cards|arizona\/flashcards|(?:preview\/)?[a-z-]+\/study-cards)\/?$/,
  full_practice: practicePath,
  practice_questions: /^\/(?:[a-z-]+\/)?wrong-answers\/?$/,
  ai_tutor: practicePath,
  exam_readiness: /^\/dashboard\/?$/,
  study_settings: /^\/account\/study-settings\/?$/,
};

export function learningReturn(params: URLSearchParams): LearningReturn | null {
  const feature = learningFeatures.find(name => name === params.get("learning"));
  const state = stateByCode(params.get("learning_state") ?? "")?.code as StateCode | undefined;
  const raw = params.get("return_to");
  if (!feature || !state || !raw || raw.length > 1000 || !raw.startsWith("/") || raw.startsWith("//") || /[\\\r\n]/.test(raw)) return null;
  const url = new URL(raw, base);
  if (url.origin !== base) return null;
  if (!featurePaths[feature].test(url.pathname) && !(feature === "practice_questions" && practicePath.test(url.pathname))) return null;
  for (const name of new Set(url.searchParams.keys())) {
    const value = url.searchParams.get(name) ?? "";
    const safeValue = name === "topic" ? /^[a-z0-9 _&'-]{1,100}$/i.test(value) : /^[a-z0-9_-]{1,100}$/i.test(value);
    if (!/^(?:state|scope|topic|card|discussion|reply|platform|sourcesPage|insight|sample|view|page|tab|sort|mode|start|area|attempt|difficulty)$/.test(name) ||
      !safeValue) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
  }
  if (!/^#[a-z0-9_-]{1,90}$/i.test(url.hash)) url.hash = "";
  return { feature, state, returnTo: url.pathname + url.search + url.hash };
}

export function upgradeLearningContext(feature: LearningFeature, state: StateCode, returnTo: string) {
  return learningReturn(learningReturnParams({ feature, state, returnTo }));
}

export function learningReturnParams(context: LearningReturn) {
  return new URLSearchParams({ learning: context.feature, learning_state: context.state, return_to: context.returnTo });
}

export function appendLearningReturn(href: string, context: LearningReturn | null) {
  if (!context) return href;
  const url = new URL(href, base);
  for (const [name, value] of learningReturnParams(context)) url.searchParams.set(name, value);
  return href.startsWith("/") ? url.pathname + url.search + url.hash : url.href;
}

export function rememberLearningReturn(context: LearningReturn | null) {
  try {
    if (context) window.sessionStorage.setItem(key, learningReturnParams(context).toString());
    else window.sessionStorage.removeItem(key);
  } catch { /* A checkout can continue without browser storage. */ }
}

export function readLearningReturn() {
  try { return learningReturn(new URLSearchParams(window.sessionStorage.getItem(key) ?? "")); }
  catch { return null; }
}
