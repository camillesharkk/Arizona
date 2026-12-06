import "server-only";

import { cookies } from "next/headers";
import { communityInsights } from "@/data/community-insights";
import { parseStateCookie, STATE_COOKIE } from "@/lib/site-state";

export async function communityState(insightId: string | null) {
  const insight = insightId ? communityInsights.find(item => item.id === insightId) : undefined;
  return parseStateCookie(insight?.state) ?? parseStateCookie((await cookies()).get(STATE_COOKIE)?.value) ?? "AZ";
}
