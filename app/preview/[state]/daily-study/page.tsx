import { prepPageEnabled } from "@/lib/state-release";
import { notFound } from "next/navigation";
import { DailyStudyPageContent } from "@/components/DailyStudyPageContent";
import type { PrepCode } from "@/lib/prep-pack";

const codes: Record<string, PrepCode> = { "new-york": "NY", pennsylvania: "PA", louisiana: "LA", indiana: "IN", connecticut: "CT", "north-carolina": "NC" };

export default async function Page({ params }: { params: Promise<{ state: string }> }) {
  const { state: slug } = await params;
  if (!prepPageEnabled(slug)) notFound();
  const code = codes[slug];
  if (!code) notFound();
  return <DailyStudyPageContent stateCode={code} />;
}
