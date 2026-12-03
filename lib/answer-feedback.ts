import type { Letter } from "./answer-sequence";
import type { Question } from "./types";

export const ANSWER_FEEDBACK_STREAM = "application/x-ndjson";

export type AnswerFeedback = {
  correct: boolean;
  correctOption: Letter;
  explanation: string;
  optionFeedback: Question["option_feedback"];
  canonical: Letter;
};

export function withAnswerFeedback(question: Question, feedback: AnswerFeedback): Question {
  return { ...question, correct_option: feedback.correctOption, explanation: feedback.explanation, option_feedback: feedback.optionFeedback };
}

export async function gradePractice(token: string, questions: Question[], answers: Record<string, Letter>, signal?: AbortSignal) {
  const deadline = AbortSignal.timeout(30000);
  const response = await fetch("/api/practice/feedback/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
    body: JSON.stringify({
      token,
      action: "grade",
      answers: questions.map(item => ({ questionId: item.question_id, display: answers[item.question_id] })),
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "We couldn't score this set. Your answers are still here.");
  const rows = new Map<string, AnswerFeedback>((body.results || []).map((row: AnswerFeedback & { questionId: string }) => [row.questionId, row]));
  const graded = questions.map(question => {
    const feedback = rows.get(question.question_id);
    return answers[question.question_id] && feedback?.correctOption ? withAnswerFeedback(question, feedback) : question;
  });
  if (graded.some(question => answers[question.question_id] && !question.correct_option)) {
    throw new Error("Feedback is incomplete. Your answers are still here.");
  }
  return { questions: graded, rows, token: body.token as string | undefined };
}

type FeedbackResult = AnswerFeedback | { correctOption?: never; error?: string };

type AnswerCheck = {
  token: string;
  questionId: string;
  display: Letter;
  attemptId: string;
  review?: boolean;
  timeZone?: string;
};

export async function checkPracticeAnswer(
  answer: AnswerCheck,
  onReveal: (feedback: AnswerFeedback) => void = () => {},
): Promise<{ feedback: FeedbackResult; retryable: boolean }> {
  const body = JSON.stringify(answer);
  async function send() {
    const response = await fetch("/api/practice/feedback/", {
      method: "POST",
      signal: AbortSignal.timeout?.(15000),
      headers: { "Content-Type": "application/json", Accept: ANSWER_FEEDBACK_STREAM },
      body,
    }).catch(() => null);
    const result = await readAnswerFeedback(response, onReveal);
    const feedback = !response?.ok && result.correctOption ? {} : result;
    const retryable = !response || response.status === 408 || response.status >= 500
      || (response.ok && !feedback.correctOption);
    return { feedback, retryable };
  }

  const first = await send();
  if (!first.retryable) return first;

  // A response can be lost after the server has already committed this attempt.
  await new Promise(resolve => setTimeout(resolve, 250));
  return send();
}

export async function readAnswerFeedback(
  response: Response | null,
  onReveal: (feedback: AnswerFeedback) => void,
): Promise<FeedbackResult> {
  if (!response) return {};
  if (!response.ok || !response.headers.get("content-type")?.includes(ANSWER_FEEDBACK_STREAM) || !response.body) {
    const body = await response.json().catch(() => null);
    return body && typeof body === "object" ? body : {};
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffered = "";
  let revealed = false;
  async function readLine() {
    let newline = buffered.indexOf("\n");
    while (newline < 0) {
      const part = await reader.read();
      if (part.done) throw new Error("Incomplete answer feedback");
      buffered += decoder.decode(part.value, { stream: true });
      newline = buffered.indexOf("\n");
    }
    const line = buffered.slice(0, newline);
    buffered = buffered.slice(newline + 1);
    return JSON.parse(line);
  }
  try {
    const feedback: AnswerFeedback = await readLine();
    if (!feedback?.correctOption) return {};
    revealed = true;
    onReveal(feedback);
    const saved = await readLine();
    if (saved?.saved === true) return feedback;
  } catch {
    // A truncated stream never confirms a write.
  } finally {
    reader.releaseLock();
  }
  return revealed ? { error: "Your answer was checked, but progress could not be saved." } : {};
}
