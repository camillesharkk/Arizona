import { brandedTitle } from "@/lib/brand";
import type { Metadata } from "next";
import { StudyCardsPageContent } from "@/components/StudyCardsPageContent";
import { hiPaths } from "@/lib/hi-site";
import { hiStudyTopics } from "@/lib/hi-topics";
import { canonicalUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: brandedTitle("Hawaii Notary Study Cards") },
  description: "Flip five free Hawaii notary study cards and review the official sources. Pro and Lifetime Pro unlock the full deck.",
  alternates: { canonical: canonicalUrl("/hawaii/study-cards/") },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string; card?: string }> }) {
  return <StudyCardsPageContent stateCode="HI" title="Hawaii Notary Study Cards"
    topics={hiStudyTopics} paths={hiPaths} query={await searchParams} />;
}
