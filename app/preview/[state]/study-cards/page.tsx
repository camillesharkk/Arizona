import Link from "next/link";
import { notFound } from "next/navigation";
import { StudyCardsPageContent } from "@/components/StudyCardsPageContent";
import { prepPacks, type PrepCode } from "@/lib/prep-pack";
import { prepPageEnabled } from "@/lib/state-release";

const codes: Record<string, PrepCode> = { "new-york": "NY", pennsylvania: "PA", louisiana: "LA", indiana: "IN", "north-carolina": "NC" };

export default async function Page({ params, searchParams }: {
  params: Promise<{ state: string }>;
  searchParams: Promise<{ topic?: string; card?: string }>;
}) {
  const { state } = await params;
  const code = codes[state];
  if (!code || !prepPageEnabled(state)) notFound();
  const pack = prepPacks[code];
  return <StudyCardsPageContent stateCode={code} title={pack.name + " Study Cards"}
    topics={pack.topics} paths={pack.paths} query={await searchParams}
    guideBaseHref={code === "NY" ? pack.paths.study : undefined}
    memberIntroduction={code === "NY" ? <p>Review <Link href={pack.paths.studyCards + "?topic=appointment"}>notarial terms and acts</Link>, compare <Link href={pack.paths.studyCards + "?topic=fees"}>which fee applies</Link>, or work through <Link href={pack.paths.studyCards + "?topic=electronic"}>electronic notarization and identity rules</Link>. Then practice the same topic with new questions.</p> : undefined} />;
}
