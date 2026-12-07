import { AccessLoading } from "@/components/AccessLoading";
import Link from "next/link";
import { Suspense } from "react";
import { PracticeOverview } from "@/components/PracticeAfterword";
import { PracticeQuestionContent } from "@/components/PracticeQuestionContent";
import { StatePracticeLaunch } from "@/components/StatePracticeLaunch";
import { prepPacks } from "@/lib/prep-pack";
import { publicPracticeSamples } from "@/lib/public-practice-samples";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Free New York Notary Practice Test | Questions & Explanations",
  description: "Start with a free New York notary practice test. Try original NYS questions, read the explanations and official references, and review what you missed.",
  path: "/new-york/practice/",
  index: true,
});

export default function Page() {
  const pack = prepPacks.NY;
  const counts = pack.counts();
  const { study, studyCards, mistakes } = pack.paths;
  return <main className="wrap hero" data-public-practice>
    <h1>New York Notary Practice Test</h1>
    <p>Start with Quick 10 for free and see the explanation after each answer. The New York bank has {counts.free} free questions out of {counts.published}. This site’s full practice uses {pack.fullCount} questions in {pack.fullMinutes} minutes.</p>
    <p>These original questions help you study for the NYS notary exam. <Link href={study}>Read the New York study guide</Link> or <a href="#sample-questions">see the free samples</a>.</p>
    <PracticeOverview>Full practice shows explanations after you submit. The state’s written exam is multiple choice and allows one hour after instructions. The <a href="https://dos.ny.gov/july-december-2026-notary-written-exam-info-and-schedule">New York Department of State bulletin</a>, updated November 24, 2026 and checked November 27, reports pass or fail and gives no question count or numeric passing score.</PracticeOverview>
    <Suspense fallback={<div data-practice-loading="launcher"><AccessLoading detail="Checking access before opening practice." /></div>}><StatePracticeLaunch stateCode="NY" /></Suspense>
    <PracticeQuestionContent code="NY"
      samples={publicPracticeSamples("NY")}
      links={[{ href: study, label: "New York study guide" }, { href: studyCards, label: "New York study cards" }, { href: mistakes, label: "Review wrong answers" }]}
    />
  </main>;
}
