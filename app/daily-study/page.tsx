import { DailyStudyPageContent } from "@/components/DailyStudyPageContent";
import { pageMeta } from "@/lib/seo";
import { paths } from "@/lib/paths";

export const metadata = pageMeta({
  title: "Daily Study",
  description: "Try an Arizona Daily Study sample. Pro and Lifetime Pro unlock a personal study plan and scheduled reviews.",
  path: paths.daily,
  index: false,
});

export default function Page() {
  return <DailyStudyPageContent stateCode="AZ" />;
}
