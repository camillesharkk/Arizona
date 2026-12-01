import { prepPageEnabled } from "@/lib/state-release";
import { notFound } from "next/navigation";
import { QuestionsClient } from "@/components/QuestionsClient";
import { PublicStateQuestionBank } from "@/components/PublicStateQuestionBank";
import { prepPacks } from "@/lib/prep-pack";

const codes: Partial<Record<string, "NY" | "PA" | "LA" | "IN" | "CT" | "NC">> = {
  "new-york": "NY", pennsylvania: "PA", louisiana: "LA", indiana: "IN", connecticut: "CT", "north-carolina": "NC",
};

export default async function Page({ params, searchParams }: {
  params: Promise<{ state: string }>;
  searchParams?: Promise<{ topic?: string }>;
}) {
  const { state } = await params;
  if (!prepPageEnabled(state)) notFound();
  const code = codes[state];
  if (!code) notFound();
  const pack = prepPacks[code];
  const query = await searchParams;
  return (
    <PublicStateQuestionBank code={code} name={pack.name} paths={pack.paths}>
      <QuestionsClient stateCode={code} topic={query?.topic} focusOnLoad={false} />
    </PublicStateQuestionBank>
  );
}
