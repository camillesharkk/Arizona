import { brandedTitle } from "@/lib/brand";
import { MemberCopy } from "@/components/MemberCopy";
import type { Metadata } from "next";
import { StateCheckout } from "@/components/StateCheckout";
import { caQuestionCounts } from "@/data/ca-questions";
import { caCards } from "@/data/ca-cards";
import { canonicalUrl } from "@/lib/site";
import { CA_EXAM, caPaths } from "@/lib/ca-site";
import { AI_LIMIT_FREE, AI_LIMIT_PRO } from "@/lib/product";

const counts = caQuestionCounts();

export const metadata: Metadata = {
  title: { absolute: brandedTitle("California Notary Practice Access") },
  description: "Compare free California notary practice with Pro plans for repeat full practice exams and a higher AI Tutor allowance.",
  alternates: { canonical: canonicalUrl("/california/pricing/") },
};

export default function Page() {
  return (
    <main className="wrap">
      <h1>California Pro</h1>
      <div className="card">
        <p>{counts.free} of {counts.published} published questions and five Study Card samples are free. One full {CA_EXAM.questionCount}-question practice exam is included. Pro opens all {caCards.length} Study Cards.</p>
        <p>Sign in to review missed or saved questions by topic and sync your progress. Try a fixed Daily Study sample, or unlock your daily plan with Pro.</p>
        <p>Pro lets you take additional full practice exams and raises your daily AI Tutor allowance from {AI_LIMIT_FREE} to {AI_LIMIT_PRO}. One purchase covers Pro features across available states.</p>
        <a className="btn btn-ghost" href={`${caPaths.practice}?mode=quick`}>Check My Knowledge — 10 Questions</a>
      </div>
      <StateCheckout source="CA" />
    </main>
  );
}
