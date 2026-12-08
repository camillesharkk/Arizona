import { brandedTitle } from "@/lib/brand";
import type { Metadata } from "next";
import { StudyCardsPageContent } from "@/components/StudyCardsPageContent";
import { caPaths } from "@/lib/ca-site";
import { caStudyTopics } from "@/lib/ca-topics";
import { canonicalUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: brandedTitle("California Notary Study Cards") },
  description: "Flip five free California notary study cards and review the official sources. Pro and Lifetime Pro unlock the full deck.",
  alternates: { canonical: canonicalUrl("/california/study-cards/") },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string; card?: string }> }) {
  return <StudyCardsPageContent stateCode="CA" title="California Notary Study Cards"
    topics={caStudyTopics} paths={caPaths} query={await searchParams} />;
}
