import { brandedTitle } from "@/lib/brand";
import { DailyStudyPageContent } from "@/components/DailyStudyPageContent";
import { canonicalUrl } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: brandedTitle("Hawaii Daily Study") },
  description: "Try a Hawaii Daily Study sample. Pro and Lifetime Pro unlock a personal study plan and scheduled reviews.",
  alternates: { canonical: canonicalUrl("/hawaii/daily-study/") },
  robots: { index: false, follow: false },
};

export default function Page() {
  return <DailyStudyPageContent stateCode="HI" />;
}
