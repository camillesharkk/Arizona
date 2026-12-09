import Link from "next/link";
import type { ReactNode } from "react";
import { StatePicker } from "@/components/StatePicker";
import { EditorialHomeCommunity } from "@/components/EditorialHomeCommunity";
import { EditorialHomePlans } from "@/components/EditorialHomePlans";
import { EditorialHomeTrust } from "@/components/EditorialHomeTrust";
import { EditorialHomeReviews } from "@/components/EditorialHomeReviews";
import { getHomeWebsiteReviews } from "@/lib/website-reviews-store";
import { HomeLearning, HomeSample, type SampleQuestion } from "@/components/HomeSample";
import { JsonLd, faqJson } from "@/components/JsonLd";
import { brandDescription, brandTagline, publicBrand } from "@/lib/brand";
import { notaryHomePath } from "@/lib/learning-projects";
import { paths } from "@/lib/paths";
import { stateByCode } from "@/lib/states";
import { communityInsights, communityInsightsUpdatedAt, homepageCommunityInsights } from "@/data/community-insights";
import { publishedNyQuestions } from "@/data/ny-content";
import { guarantee } from "@/lib/pricing/membership-benefits";
import { PRO_DURATION_DAYS } from "@/lib/pricing/catalog";
import { publicSourceUrl, sourceDate, sourceLinkLabel } from "@/lib/community-source";

const faqs = [
  { q: "What can I try for free?", a: "Choose your state to find free practice questions, explanations and study resources where available. Available tools vary by state." },
  { q: "How are the two Pro plans different?", a: `60-Day Pro provides ${PRO_DURATION_DAYS} days of access across available states. Lifetime Pro has no expiration and includes a separate official exam guarantee fee.`, href: paths.pricing, label: "Compare plans" },
  { q: "Will my membership renew automatically?", a: "Both Pro plans are one-time purchases. Neither renews automatically.", href: paths.terms, label: "Terms of use" },
  { q: "What are Community Insights?", a: "Our editors use public discussions to identify study topics and cite official sources for the rules. You can also join the separate on-site discussion.", href: paths.community, label: "Explore Community Insights" },
  { q: "How does the Lifetime Pro exam guarantee work?", a: `If you fail a qualifying official notary exam taken after purchase, request a refund of the ${guarantee} guarantee fee within 30 days of the official result. Provide your order number, exam and result dates, and official proof. Lifetime Pro stays active.`, href: paths.refund + "#lifetime", label: "Read the full refund terms" },
];

function getSampleQuestion(): SampleQuestion {
  const item = publishedNyQuestions().find(question => question.question_id === "ny-008" && question.is_free);
  if (!item) throw new Error("The reviewed New York homepage sample must remain free.");
  const options = [item.option_a, item.option_b, item.option_c, item.option_d];
  return {
    text: item.question_text,
    options,
    correct: ["A", "B", "C", "D"].indexOf(item.correct_option),
    reason: item.explanation,
    feedback: (["A", "B", "C", "D"] as const).map(option => item.option_feedback?.[option] ?? ""),
    verified: item.last_verified_at,
    questionId: item.question_id,
    state: item.state,
    version: item.version,
  };
}

const insightsByState = new Map(homepageCommunityInsights.map(item => [item.state, item]));
for (const item of [...communityInsights].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))) {
  if (item.state !== "General" && !insightsByState.has(item.state)) insightsByState.set(item.state, item);
}
const featuredInsights = [...insightsByState.values()].slice(0, 6).map(item => ({
  id: item.id, state: item.state, title: item.title, summary: item.summary,
  platform: item.platform, checkedAt: item.checkedAt, postUrl: publicSourceUrl(item.platform, item.postUrl)?.href ?? "",
  publishedAt: sourceDate(item.source) ?? null, sourceKind: item.source?.type === "comment" ? "public comment" : "public post",
  sourceLabel: sourceLinkLabel(item.platform, item.source),
  officialUrl: item.officialUrl, studyHref: item.studyHref, studyLabel: item.studyLabel,
  stateName: stateByCode(item.state)?.name ?? item.state,
}));

const question = getSampleQuestion();

export async function NotaryHome({ continueLearning, examMode = false, canadaExamHref }: {
  continueLearning?: ReactNode;
  examMode?: boolean;
  canadaExamHref?: string;
} = {}) {
  const reviews = await getHomeWebsiteReviews();
  const pickerLabel = examMode ? "Choose your exam" : "Choose your state";
  const homeFaqs = examMode ? faqs.map((item, index) => index === 0 ? {
    ...item, a: "Choose your exam to find free practice questions, explanations and study resources where available. Tools vary by exam.",
  } : item) : faqs;
  return (
    <main className="editorial-home">
      <JsonLd data={faqJson(homeFaqs)} />
      <section className="editorial-wrap editorial-hero" aria-labelledby="home-title">
        <div>
          <p className="editorial-kicker">{publicBrand} · {brandTagline}</p>
          {examMode ? <>
            <h1 id="home-title" className="editorial-exam-title"><span>Learn. Practice.</span>{" Get "}<span className="editorial-exam-word">exam-ready</span>{" with " + publicBrand + "."}</h1>
            <p className="editorial-lead">{"Build your knowledge with practice questions, clear answer explanations, and focused study tools. Choose your exam and take the next step with " + publicBrand + "."}</p>
          </> : <>
            <h1 id="home-title">Notary Practice Tests by State</h1>
            <p className="editorial-lead"><strong>Know the rule. Know why.</strong> Prepare for your state’s notary public exam with practice questions, answer explanations, and study guides.</p>
            <p>{publicBrand} is {brandDescription}</p>
          </>}
          {examMode ? (
            <nav className="editorial-exam-choices" id="state-selection" tabIndex={-1} aria-labelledby="exam-choice-heading">
              <h2 id="exam-choice-heading">{pickerLabel}</h2>
              <Link className="btn btn-primary" href={notaryHomePath} prefetch={false}>
                US Notary Exams <span aria-hidden="true">→</span>
              </Link>
              {canadaExamHref && (
                <Link className="btn btn-ghost" href={canadaExamHref} prefetch={false}>
                  Canada Drone Exams <span aria-hidden="true">→</span>
                </Link>
              )}
              <div>
                <Link className="editorial-hero-link" href={paths.practice + "?mode=quick&start=1"} prefetch={false}>
                  Arizona Quick 10 <span aria-hidden="true">→</span>
                </Link>
              </div>
            </nav>
          ) : (
            <div>
              <StatePicker indianaPreview={process.env.VERCEL_ENV !== "production" && process.env.STATE_PREVIEW === "1"} />
              <noscript>
                <style>{".editorial-home .home-state-form { display: none; }"}</style>
              </noscript>
            </div>
          )}
          {continueLearning}
          <a href="#community" className="editorial-hero-link">Explore Community Insights ↗</a>
        </div>
        <HomeSample question={question} />
      </section>
      <EditorialHomeTrust examMode={examMode} />
      <EditorialHomeCommunity insights={featuredInsights} updatedAt={communityInsightsUpdatedAt} />
      <HomeLearning question={question} />
      <EditorialHomeReviews {...reviews} />
      <EditorialHomePlans />
      <section className="editorial-wrap editorial-section editorial-faq" id="faq" aria-labelledby="faq-heading">
        <div>
          <p className="editorial-kicker">FAQ</p>
          <h2 id="faq-heading">Before you get started</h2>
          <a href="#contact">Have another question? →</a>
        </div>
        <div className="editorial-faq-list">
          {homeFaqs.map(item => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}{item.href && <> <Link href={item.href}>{item.label}</Link>.</>}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="editorial-wrap" id="contact" aria-labelledby="contact-heading">
        <div className="editorial-contact">
          <div>
            <h2 id="contact-heading">A question? A suggestion?<br />We’re listening.</h2>
            <p>Ask about a plan, report a question, or share an idea for Community Insights.</p>
          </div>
          <Link className="btn btn-primary" href={paths.contact}>Contact Us ↗</Link>
        </div>
      </section>
      <section className="editorial-wrap editorial-final-wrap" aria-labelledby="final-heading">
        <div className="editorial-final">
          <div>
            <h2 id="final-heading">Your next step<br />starts with <em>{examMode ? "your exam." : "your state."}</em></h2>
            <p>{examMode ? "Find your exam." : "Find your state."} Try a free practice session.<br />See what you already know and what to study next.</p>
          </div>
          <a className="btn editorial-yellow-button" href="#state-selection">{pickerLabel} <span aria-hidden="true">→</span></a>
        </div>
      </section>
    </main>
  );
}
