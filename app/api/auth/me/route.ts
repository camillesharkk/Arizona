import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getStore } from "@/lib/store";
import { accountProExpiry, ctProCovers, hasLifetimePro } from "@/lib/account-pro";
import { getArizonaEntitlement, indianaEntitlement, packFullExamCounts } from "@/lib/entitlements";
import { stateProCovers, stateProExpiry } from "@/lib/state-pro";
import { AI_LIMIT_FREE, AI_LIMIT_PRO } from "@/lib/product";
import { getProfileAvatar } from "@/lib/profile-avatars";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null }, { headers: { "Cache-Control": "private, no-store" } });
  const store = await getStore();
  const [user, entitlements, exams, profile] = await Promise.all([
    store.getUserById(session.id),
    store.listEntitlements(session.id),
    store.listExams(session.id),
    getProfileAvatar(session.id).catch(() => null),
  ]);
  if (!user) return NextResponse.json({ user: null }, { headers: { "Cache-Control": "private, no-store" } });
  const entitlement = await getArizonaEntitlement(session.id, entitlements);
  const arizonaPro = Boolean(entitlement);
  const lifetimePro = hasLifetimePro(entitlements);
  const connecticutPro = ctProCovers(entitlements);
  const count = (mode: string) => exams.filter(exam => exam.mode === mode).length;
  return NextResponse.json({
    lifetimePro,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: profile?.avatarUrl ?? null,
      publicNickname: profile?.nickname ?? null,
      plan: arizonaPro ? "pro" : "free",
      planStatus: user.planStatus,
      emailVerified: user.emailVerified,
      arizonaPro,
      lifetimePro,
      connecticutPro,
      connecticutProExpiresAt: connecticutPro ? accountProExpiry(entitlements, new Date(), "CT")?.toISOString() ?? null : null,
      ncPro: stateProCovers(entitlements, "NC"),
      ncPlanExpiresAt: stateProExpiry(entitlements, "NC")?.toISOString() ?? null,
      californiaPro: arizonaPro,
      hawaiiPro: arizonaPro,
      planExpiresAt: entitlement?.expiresAt ?? null,
      indianaPro: Boolean(indianaEntitlement(entitlements)),
      indianaProExpiresAt: indianaEntitlement(entitlements)?.expiresAt ?? null,
      aiDailyLimit: arizonaPro ? AI_LIMIT_PRO : AI_LIMIT_FREE,
      fullExamCount: count("full"),
      caFullExamCount: count("ca-full"),
      hiFullExamCount: count("hi-full"),
      packFullExamCount: await packFullExamCounts(session.id, exams),
    },
  }, { headers: { "Cache-Control": "private, no-store" } });
}
