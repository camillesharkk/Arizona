"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { paths } from "@/lib/paths";
import { caPaths } from "@/lib/ca-site";
import { hiPaths } from "@/lib/hi-site";
import { packNavigationFor } from "@/lib/prep-navigation";
import { appendLearningReturn, learningReturn, learningReturnParams, type LearningFeature } from "@/lib/learning-upgrade";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { LIFETIME_PRO_PRODUCT_CODE, SITE_PRO_PRODUCT_CODE } from "@/lib/pro-products";
import type { StateCode } from "@/lib/types";

const viewed = new Set<string>();
const benefits: Record<LearningFeature, string> = {
  study_cards: "Unlock the full deck and study by topic.",
  daily_study: "Unlock your daily plan, scheduled review, and saved progress.",
  community_insights: "Unlock all discussions, posting, and replies.",
};

export function LearningUpgrade({ feature, stateCode = "AZ", returnTo }: {
  feature: LearningFeature; stateCode?: StateCode; returnTo?: string;
}) {
  const path = usePathname() ?? "/";
  const statePricing = stateCode === "CA" ? caPaths.pricing : stateCode === "HI" ? hiPaths.pricing : packNavigationFor(stateCode)?.paths.pricing;
  const pricing = statePricing?.endsWith("/pricing/") ? statePricing : paths.pricing;

  useEffect(() => {
    const key = [path, feature, stateCode].join("|");
    if (viewed.has(key)) return;
    viewed.add(key);
    trackAnalyticsEvent("learning_sample_view", { feature, state: stateCode });
  }, [feature, path, stateCode]);

  function upgradeHref(anchor: string, source: string) {
    const context = learningReturn(learningReturnParams({ feature, state: stateCode, returnTo: source }));
    return appendLearningReturn(pricing + anchor, context);
  }

  return (
    <aside className="card" aria-label="Unlock the full experience">
      <h2>Unlock with Pro</h2>
      <p>{benefits[feature]}</p>
      <div className="row">
        {[["#pro-checkout", SITE_PRO_PRODUCT_CODE, "See 60-Day Pro"], ["#lifetime-checkout", LIFETIME_PRO_PRODUCT_CODE, "See Lifetime Pro"]].map(([anchor, product, label]) => (
          <a className="btn btn-ghost" key={product} href={upgradeHref(anchor, returnTo ?? path)}
            data-upgrade-source={feature} data-upgrade-feature={feature} data-upgrade-state={stateCode} data-upgrade-product={product}
            onPointerDown={event => { event.currentTarget.href = upgradeHref(anchor, returnTo ?? (location.pathname + location.search + location.hash)); }}
            onClick={event => { event.currentTarget.href = upgradeHref(anchor, returnTo ?? (location.pathname + location.search + location.hash)); }}>
            {label}
          </a>
        ))}
      </div>
    </aside>
  );
}
