import { MemberCopy } from "@/components/MemberCopy";
import type { Metadata } from "next";
import { QuestionsClient } from "@/components/QuestionsClient";
import { PublicStateQuestionBank } from "@/components/PublicStateQuestionBank";
import { hiQuestionCounts } from "@/data/hi-questions";
import { HI_EXAM, hiPaths } from "@/lib/hi-site";
import { hiStudyLabel, hiStudyTopics } from "@/lib/hi-topics";
import { canonicalUrl } from "@/lib/site";

const counts = hiQuestionCounts();

export const metadata: Metadata = {
  title: { absolute: "Hawaii Notary Practice Questions" },
  description: "Review Hawaii notary samples with answers, explanations, and official sources. Practice more by topic in the full question bank.",
  alternates: { canonical: canonicalUrl("/hawaii/questions/") },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  return (
    <PublicStateQuestionBank code="HI" name="Hawaii" paths={hiPaths} intro={<div className="card">
        <p>{counts.published} published questions. {counts.free}<MemberCopy member={<> are available to all learners. Each item has an explanation and a source. Comprehensive Practice draws </>}> are free. Each item has an explanation and a source. Comprehensive Practice draws </MemberCopy>{HI_EXAM.practiceQuestionCount} unique questions. That count is this site's practice setting, not an official form. The official exam is closed book and requires 80 percent. Its length and time are not published.</p>
        <ul>
          {Object.entries(counts.topics).map(([id, count]) => (
            <li key={id}>{hiStudyLabel(id)}: {count} published</li>
          ))}
        </ul>
      </div>}>
      <QuestionsClient
        stateCode="HI"
        topic={topic}
        focusOnLoad={false}
        topicChoices={hiStudyTopics.map((topic) => ({ id: topic.id, short: topic.label, label: topic.label }))}
      />
    </PublicStateQuestionBank>
  );
}
