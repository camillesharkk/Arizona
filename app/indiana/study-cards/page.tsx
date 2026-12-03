import SharedPage from "@/app/preview/[state]/study-cards/page";
import { pageMeta } from "@/lib/seo";
export const metadata = { ...pageMeta({ title: "Indiana Notary Study Cards", description: "Use Indiana study cards to recall a notarial rule, check its limits and read the official reference before practicing.", path: "/indiana/study-cards/", index: true }), robots: { index: true, follow: true } };
export default function Page({ searchParams }: { searchParams: Promise<{ topic?: string }> }) { return SharedPage({ params: Promise.resolve({ state: "indiana" }), searchParams }); }
