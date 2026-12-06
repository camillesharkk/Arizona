"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import type { StateCode } from "@/lib/types";

const QuestionsClient = dynamic(() => import("@/components/QuestionsClient").then(module => module.QuestionsClient));

export function PracticeQuestionFilter({ stateCode, topicChoices }: {
  stateCode: StateCode;
  topicChoices?: { id: string; short: string; label: string }[];
}) {
  const params = useSearchParams();
  const topic = params.get("topic") || undefined;
  const difficulty = params.get("difficulty");
  const mode = params.get("mode");
  const details = useRef<HTMLDetailsElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    function openLinkedFilter() {
      const hash = window.location.hash;
      const linked = ["#question-bank", "#interactive-questions", "#start"].includes(hash);
      if (!details.current || (!linked && (hash || mode || (!topic && difficulty !== "hard")))) return;
      details.current.open = true;
      setLoaded(true);
      details.current.scrollIntoView();
    }
    openLinkedFilter();
    window.addEventListener("hashchange", openLinkedFilter);
    return () => window.removeEventListener("hashchange", openLinkedFilter);
  }, [difficulty, mode, topic]);

  return <details ref={details} className="card" onToggle={event => {
    if (event.currentTarget.open) setLoaded(true);
  }}>
    <summary>Choose a topic or browse missed questions</summary>
    {loaded && <QuestionsClient key={`${topic ?? "all"}:${difficulty ?? "all"}`} stateCode={stateCode}
      topic={topic} topicChoices={topicChoices} focusOnLoad={false} />}
  </details>;
}
