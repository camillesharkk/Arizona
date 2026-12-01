import { QuestionsClient } from "@/components/QuestionsClient";
import { PublicStateQuestionBank } from "@/components/PublicStateQuestionBank";
import { inPaths } from "@/lib/in-site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Indiana Notary Practice Questions", description: "Read original Indiana questions about commission eligibility, jurats, acknowledgments, certificates, and seals with answers and official sources.", path: "/indiana/questions/" });

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  return <PublicStateQuestionBank code="IN" name="Indiana" paths={inPaths}>
    <QuestionsClient stateCode="IN" topic={topic} focusOnLoad={false} />
  </PublicStateQuestionBank>;
}
