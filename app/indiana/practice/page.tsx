import SharedPage from "@/app/preview/[state]/practice/page";
import { pageMeta } from "@/lib/seo";
export const metadata = { ...pageMeta({ title: "Indiana Notary Practice", description: "Try Indiana Quick 10 or a 30-question practice sitting and review original explanations for the rules you missed.", path: "/indiana/practice/", index: true }), robots: { index: true, follow: true } };
export default function Page() { return SharedPage({ params: Promise.resolve({ state: "indiana" }) }); }
