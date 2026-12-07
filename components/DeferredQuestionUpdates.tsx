"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { isQuestionUpdatesPage, questionUpdatesEvent } from "@/lib/open-question-updates";

const QuestionUpdates = dynamic(() => import("./QuestionUpdates").then(module => module.QuestionUpdates), { ssr: false });

export function DeferredQuestionUpdates() {
  const pathname = usePathname();
  const legacy = useSearchParams().has("question-update");
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (active) return;
    const start = () => setActive(true);
    if (legacy) { start(); return; }
    window.addEventListener(questionUpdatesEvent, start);
    let timer: number | undefined;
    let idle: number | undefined;
    const schedule = () => {
      if (!isQuestionUpdatesPage(pathname)) return;
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(start, { timeout: 2_000 });
      else timer = window.setTimeout(start, 1_000);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener(questionUpdatesEvent, start);
      window.removeEventListener("load", schedule);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [active, legacy, pathname]);

  return active ? <QuestionUpdates /> : null;
}
