export const questionUpdatesEvent = "notary-open-question-updates";

let pending: { id?: string } | null = null;

export function isQuestionUpdatesPage(pathname: string) {
  return pathname === "/" || /account|practice|study|questions|wrong-answers/.test(pathname);
}

export function takeQuestionUpdatesRequest() {
  const value = pending;
  pending = null;
  return value;
}

export function openQuestionUpdates(id?: string) {
  pending = { id };
  window.dispatchEvent(new CustomEvent(questionUpdatesEvent, { detail: id }));
}
