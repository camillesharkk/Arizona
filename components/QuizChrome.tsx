"use client";

import { LoadingFeedback, useWaitingPhase } from "@/components/LoadingFeedback";
import { MessageDialog } from "@/components/MessageDialog";

export function RestartPracticeDialog({ onClose }: { onClose: (restart: boolean) => void }) {
  return (
    <MessageDialog title="Start a new set?" onClose={(result) => onClose(result === "restart")}>
      <p>Starting a new set will replace this unfinished one.</p>
      <form className="row message-dialog-close" method="dialog">
        <button className="btn btn-ghost" type="submit" value="keep" data-dialog-autofocus>Keep practicing</button>
        <button className="btn btn-primary" type="submit" value="restart">Start new set</button>
      </form>
    </MessageDialog>
  );
}

export function BookmarkIcon() {
  return (
    <svg className="flag-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 1.5h8v13l-4-2.4-4 2.4v-13z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export function FlagIcon() {
  return (
    <svg className="flag-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 1.5v13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M3 2.2h8.2L9.4 5l1.8 2.8H3" fill="currentColor" />
    </svg>
  );
}

export function LoadingNote({ text = "Loading your questions…", inline = false }: { text?: string; inline?: boolean }) {
  const phase = useWaitingPhase(inline);
  if (!inline) return <LoadingFeedback pending label={text} detail="Still waiting for the requested information." onBack={() => history.back()} />;
  return <span className="loading-row" role="status">
    {phase !== "initial" && phase !== "long" && <span className="spinner wait-spinner" aria-hidden="true" />}
    {phase === "long" ? "Still working…" : text}
  </span>;
}

export function QuestionJump({
  ids,
  index,
  flagged,
  onJump,
  disabled = false,
}: {
  ids: string[];
  index: number;
  flagged: string[];
  onJump: (index: number) => void;
  disabled?: boolean;
}) {
  const flaggedAt = ids.flatMap((id, i) => (flagged.includes(id) ? [i] : []));
  function jumpFlagged() {
    const next = flaggedAt.find((i) => i > index) ?? flaggedAt[0];
    if (next != null) onJump(next);
  }
  return (
    <div className="q-jump-wrap">
      <button className="chip" type="button" onClick={jumpFlagged} disabled={disabled || flaggedAt.length === 0}>
        <FlagIcon /> Flagged ({flaggedAt.length})
      </button>
      <div className="q-jump" aria-label="Question numbers">
        {ids.map((id, i) => (
          <button
            key={id}
            className={`q-num${i === index ? " on" : ""}`}
            type="button"
            aria-current={i === index ? "true" : undefined}
            disabled={disabled}
            onClick={() => onJump(i)}
          >
            {i + 1}
            {flagged.includes(id) ? <FlagIcon /> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ExamNav({
  prevDisabled,
  nextDisabled,
  onPrev,
  onNext,
  previousLabel = "Previous",
  nextLabel,
  progress,
  submit,
}: {
  prevDisabled: boolean;
  nextDisabled: boolean;
  onPrev: () => void;
  onNext: () => void;
  previousLabel?: string;
  nextLabel: string;
  progress: string;
  submit?: boolean;
}) {
  return (
    <div className="home-exam-nav">
      <div className="exam-nav">
        <button className="btn btn-ghost" type="button" disabled={prevDisabled} onClick={onPrev}>
          {previousLabel}
        </button>
        <span className="exam-nav-progress">{progress}</span>
        <button className={submit ? "btn btn-sage" : "btn btn-primary"} type="button" disabled={nextDisabled} onClick={onNext}>
          {nextLabel}
        </button>
      </div>
    </div>
  );
}
