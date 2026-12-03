import SharedPage from "@/app/preview/[state]/page";
import { pageMeta } from "@/lib/seo";
export const metadata = { ...pageMeta({ title: "Indiana Notary Exam Prep", description: "Find Indiana’s first-commission checklist, official exam guidance, study cards and practice in one place.", path: "/indiana/", index: true }), robots: { index: true, follow: true } };
export default function Page() { return SharedPage({ params: Promise.resolve({ state: "indiana" }) }); }
