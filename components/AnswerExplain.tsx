import { AnswerSource } from "@/components/AnswerSource";
import { ExplanationBody } from "@/components/ExplanationBody";
import type { AnswerEvidenceFields } from "@/lib/answer-evidence";
import type { Question } from "@/lib/types";
import type { Letter } from "@/lib/answer-sequence";
import { TutorPanel } from "@/components/TutorPanel";

export function AnswerExplain({
  explanation,
  question,
  wrongNote,
  expanded = false,
  reviewLinks,
  optionFeedback,
  selected,
}: {
  explanation: string;
  question: AnswerEvidenceFields & Partial<Pick<Question,
    "question_id" | "state" | "version" | "option_a" | "option_b" | "option_c" | "option_d">>;
  wrongNote?: string;
  reviewLinks?: { href: string; label: string }[];
  expanded?: boolean;
  optionFeedback?: Record<string, string>;
  selected?: Letter;
}) {
  return (
    <div className="answer-result">
      <details className="answer-explanation" open={expanded}>
        <summary className="explain-toggle">
          Explanation<span aria-hidden="true">⌄</span>
        </summary>
        <ExplanationBody explanation={explanation} wrongNote={wrongNote} />
        {optionFeedback && <div>
          <h4>Why the other choices are incorrect</h4>
          <ul className="answer-option-notes">{Object.entries(optionFeedback).map(([letter, feedback]) => (
            <li key={letter}><strong>{letter}.</strong> {feedback}</li>
          ))}</ul>
        </div>}
        {reviewLinks?.length ? (
          <nav className="tool-row" aria-label="Related study tools">
            {reviewLinks.map((link) => (
              <a className="chip" href={link.href} key={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
        ) : null}
      </details>
      <AnswerSource question={question} />
      {question.question_id && question.state && (
        <TutorPanel q={{
          question_id: question.question_id,
          state: question.state,
          version: question.version,
          option_a: question.option_a,
          option_b: question.option_b,
          option_c: question.option_c,
          option_d: question.option_d,
        }} selected={selected} />
      )}
    </div>
  );
}
