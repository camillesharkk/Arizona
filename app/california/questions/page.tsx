import { MemberCopy } from "@/components/MemberCopy";
import type { Metadata } from "next";
import { QuestionsClient } from "@/components/QuestionsClient";
import { PublicStateQuestionBank } from "@/components/PublicStateQuestionBank";
import { caQuestionCounts } from "@/data/ca-questions";
import { CA_EXAM, areaLabel, caPaths } from "@/lib/ca-site";
import { caStudyTopics } from "@/lib/ca-topics";
import { canonicalUrl } from "@/lib/site";

const counts = caQuestionCounts();

export const metadata: Metadata = {
  title: { absolute: "California Notary Practice Questions" },
  description: "Review California notary samples with answers, explanations, and official sources. Practice more by topic in the full question bank.",
  alternates: { canonical: canonicalUrl("/california/questions/") },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  return (
    <PublicStateQuestionBank code="CA" name="California" paths={caPaths} intro={<div className="card">
        <p>{counts.published} published questions. {counts.free}<MemberCopy member={<> are available to all learners. Each item has one answer and an explanation tied to the official source. The full practice exam uses 40 scored items and 5 unscored items. The official exam is closed book, one hour, and uses a scaled score of 70 rather than a percent.</>}> are free. Each item has one answer and an explanation tied to the official source. The full practice exam uses 40 scored items and 5 unscored items. The official exam is closed book, one hour, and uses a scaled score of 70 rather than a percent.</MemberCopy></p>
        <ul>
          {CA_EXAM.quotas.map((quota) => (
            <li key={quota.area}>{areaLabel(quota.area)}: {counts.areas[quota.area]} published, {quota.count} scored on a full exam</li>
          ))}
        </ul>
      </div>}>
      <QuestionsClient
        stateCode="CA"
        topic={topic}
        focusOnLoad={false}
        topicChoices={caStudyTopics.map((topic) => ({ id: topic.id, short: topic.label, label: topic.label }))}
      />
    </PublicStateQuestionBank>
  );
}
