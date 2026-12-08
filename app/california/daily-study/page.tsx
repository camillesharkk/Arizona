import { brandedTitle } from "@/lib/brand";
import { DailyStudyPageContent } from "@/components/DailyStudyPageContent";
import { canonicalUrl } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: brandedTitle("California Daily Study") },
  description: "Try a California Daily Study sample. Pro and Lifetime Pro unlock a personal study plan and scheduled reviews.",
  alternates: { canonical: canonicalUrl("/california/daily-study/") },
  robots: { index: false, follow: false },
};

export default function Page() {
  return <DailyStudyPageContent stateCode="CA" />;
}
