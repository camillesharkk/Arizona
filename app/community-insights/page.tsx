import { Suspense } from "react";
import { AccessLoading } from "@/components/AccessLoading";
import { CommunityDiscussions, type CommunitySearchParams } from "@/components/CommunityDiscussions";
import { communityInsights } from "@/data/community-insights";
import { communityDiscussionPath } from "@/lib/community-links";
import { communityStore } from "@/lib/community-store";
import { paths } from "@/lib/paths";
import { pageMeta } from "@/lib/seo";
import "../national-home.css";
import "./discussions.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<CommunitySearchParams> }) {
  const params = await searchParams;
  const insight = communityInsights.find(item => item.id === params.insight);
  const id = typeof params.discussion === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(params.discussion)
    ? params.discussion : null;
  let publicThread = false;
  if (id && process.env.DATABASE_URL) {
    publicThread = await communityStore().publicThread(insight?.id ?? null, id).catch(() => false);
  }
  return pageMeta({
    title: "Notary Exam Community Insights",
    description: "Read sample notary discussions and public archives. Pro and Lifetime Pro unlock the full community, posting and replies.",
    path: publicThread ? communityDiscussionPath(insight?.id, id).split("#")[0] : paths.community,
    index: !params.discussion || publicThread,
  });
}

export default async function CommunityInsightsPage({
  searchParams,
}: {
  searchParams: Promise<CommunitySearchParams>;
}) {
  return (
    <main className="national-home community-home">
      <div className="home-container">
        <Suspense fallback={<><h1>Community Insights</h1><AccessLoading detail="Loading discussions and checking your posting access." /></>}>
          <CommunityDiscussions params={await searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
