"use client";

import { useState, type ReactNode } from "react";
import { markCanadaLesson, useCanadaLearning } from "@/lib/canada-learning-client";

export function LessonProgress({ lessonIds }: { lessonIds: string[] }) {
  const { data, status, retry } = useCanadaLearning();
  if (status === "loading") return <p role="status">Loading saved reading progress…</p>;
  if (status === "error") return <p>Saved reading progress is unavailable. <button className="btn btn-ghost" type="button" onClick={retry}>Retry</button></p>;
  const complete = lessonIds.filter(id => data.lessons[id]).length;
  return <p role="status">{complete} of {lessonIds.length} lessons marked read in this browser.</p>;
}

export function LessonReadButton({ moduleId, children }: { moduleId: string; children: ReactNode }) {
  const { data, status, retry } = useCanadaLearning();
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const read = status === "ready" && Boolean(data.lessons[moduleId]);
  const unavailable = status !== "ready" || saving;

  async function save() {
    if (unavailable) return;
    setNotice("");
    setSaving(true);
    const saved = await markCanadaLesson(moduleId, !read);
    setSaving(false);
    setNotice(saved ? (read ? "Marked unread." : "Marked read.") : "Could not save reading progress. Try again.");
  }

  return <>
    <div className="row" role="group" aria-label="Lesson actions">
      <button className="btn btn-primary" type="button" aria-disabled={unavailable} onClick={() => void save()}>
        {saving ? "Saving…" : read ? "Mark as unread" : "Mark as read"}
      </button>
      {status === "error" && <button className="btn btn-ghost" type="button" onClick={retry}>Retry saved progress</button>}
      {children}
    </div>
    <p className="lesson-read-status" role="status">{notice || (status === "loading" ? "Loading saved reading progress…" : status === "error" ? "Saved reading progress is unavailable." : read ? "You have marked this lesson read." : "")}</p>
  </>;
}
