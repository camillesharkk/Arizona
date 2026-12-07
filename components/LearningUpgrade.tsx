"use client";

import { useEffect, useId, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { paths } from "@/lib/paths";
import { appendLearningReturn, upgradeLearningContext, type LearningFeature } from "@/lib/learning-upgrade";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { LIFETIME_PRO_PRODUCT_CODE, SITE_PRO_PRODUCT_CODE } from "@/lib/pro-products";
import type { StateCode } from "@/lib/types";

const viewed = new Set<string>();
const benefits: Record<LearningFeature, { title: string; description: string }> = {
  study_cards: { title: "Study Cards", description: "Work through the full deck by topic and review rules, examples, and official sources." },
  daily_study: { title: "Daily Study", description: "Follow a personal study plan and revisit missed material when your reviews are due." },
  community_insights: { title: "Community Insights", description: "Browse the full discussion library, share study questions, and reply to other learners." },
  full_practice: { title: "Comprehensive Practice", description: "Take additional full-length practices to build exam stamina and see which topics need more work." },
  practice_questions: { title: "Full Question Bank", description: "Practice the full set of questions and read detailed explanations and official sources." },
  ai_tutor: { title: "Additional AI Tutor requests", description: "Get more daily explanations so you can work through the rules behind your answers." },
  exam_readiness: { title: "Exam readiness", description: "See a readiness estimate based on your scores and identify the topics to review next." },
  study_settings: { title: "Study Settings", description: "Set an exam target date, study days, and goals for your personal Daily Study plan." },
};

export function LearningUpgrade({ feature, stateCode = "AZ", title: customTitle, returnTo, signedOut = false, sampleHref, sampleLabel = "Continue with the free sample", onBack, backLabel = "Go back" }: {
  feature: LearningFeature;
  stateCode?: StateCode;
  title?: string;
  returnTo?: string;
  signedOut?: boolean;
  sampleHref?: string;
  sampleLabel?: string;
  onBack?: () => void;
  backLabel?: string;
}) {
  const path = usePathname() ?? "/";
  const query = useSearchParams().toString();
  const [hash, setHash] = useState("");
  const titleId = useId();

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, [path, query]);
  const { title, description } = benefits[feature];

  useEffect(() => {
    if (feature !== "study_cards" && feature !== "daily_study" && feature !== "community_insights") return;
    const key = [path, feature, stateCode].join("|");
    if (viewed.has(key)) return;
    viewed.add(key);
    trackAnalyticsEvent("learning_sample_view", { feature, state: stateCode });
  }, [feature, path, stateCode]);

  const source = returnTo ?? (path + (query ? "?" + query : "") + hash);
  const context = upgradeLearningContext(feature, stateCode, source);
  const signInHref = paths.login + "?next=" + encodeURIComponent(context?.returnTo ?? path);

  return (
    <aside className="card" aria-labelledby={titleId}>
      <h2 id={titleId}>Unlock {customTitle ?? title}</h2>
      <p>{description} Full access requires Pro or Lifetime Pro.</p>
      <div className="row">
        {[["#pro-checkout", SITE_PRO_PRODUCT_CODE, "Upgrade to Pro"], ["#lifetime-checkout", LIFETIME_PRO_PRODUCT_CODE, "See Lifetime Pro"]].map(([anchor, product, label]) => (
          <a className={anchor === "#pro-checkout" ? "btn btn-primary" : "btn btn-ghost"} key={product} href={appendLearningReturn(paths.pricing + anchor, context)}
            data-upgrade-source={feature} data-upgrade-feature={feature} data-upgrade-state={stateCode} data-upgrade-product={product}>
            {label}
          </a>
        ))}
        {signedOut && <a className="btn btn-ghost" href={signInHref}>Sign in</a>}
        {sampleHref && <a className="btn btn-ghost" href={sampleHref}>{sampleLabel}</a>}
        {onBack && <button className="btn btn-ghost" type="button" onClick={onBack}>{backLabel}</button>}
      </div>
    </aside>
  );
}
