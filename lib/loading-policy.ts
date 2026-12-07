export const WAIT_FEEDBACK_MS = 300;
export const WAIT_DETAIL_MS = 3_000;
export const WAIT_LONG_MS = 10_000;
export const READ_TIMEOUT_MS = 15_000;

export type WaitingPhase = "initial" | "loading" | "detailed" | "long";

export function waitingPhase(elapsedMs: number): WaitingPhase {
  if (elapsedMs >= WAIT_LONG_MS) return "long";
  if (elapsedMs >= WAIT_DETAIL_MS) return "detailed";
  return elapsedMs >= WAIT_FEEDBACK_MS ? "loading" : "initial";
}
