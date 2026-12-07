import { NextResponse } from "next/server";
import { getSessionAccount } from "@/lib/session";
import { getStore } from "@/lib/store";
import { fullExamCounts, getArizonaEntitlement } from "@/lib/entitlements";
import { AI_LIMIT_FREE, AI_LIMIT_PRO } from "@/lib/product";
import { getProfileAvatar } from "@/lib/profile-avatars";

const privateHeaders = { "Cache-Control": "private, no-store" };

export async function GET() {
  try {
    return await readAccount();
  } catch {
    return NextResponse.json({ error: "Account could not be checked. Please try again." }, {
      status: 503,
      headers: privateHeaders,
    });
  }
}

async function readAccount() {
  const authenticated = await getSessionAccount();
  if (!authenticated) return NextResponse.json({ user: null }, { headers: privateHeaders });
  const { session, account: user } = authenticated;
  const store = await getStore();
  const [entitlements, examCounts, profile] = await Promise.all([
    store.listEntitlements(session.id),
    fullExamCounts(session.id),
    getProfileAvatar(session.id).catch(() => null),
  ]);
  const entitlement = await getArizonaEntitlement(session.id, entitlements);
  const arizonaPro = Boolean(entitlement);
  const lifetimePro = Boolean(entitlement && entitlement.expiresAt === null);
  const expiresAt = entitlement?.expiresAt ?? null;
  return NextResponse.json({
    lifetimePro,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: profile?.avatarUrl ?? null,
      publicNickname: profile?.nickname ?? null,
      plan: arizonaPro ? "pro" : "free",
      planStatus: arizonaPro ? "active" : user.plan === "pro" ? "expired" : user.planStatus,
      emailVerified: user.emailVerified,
      emailDaily: user.emailDaily,
      emailWeekly: user.emailWeekly,
      emailExam: user.emailExam,
      examDate: user.examDate,
      arizonaPro,
      lifetimePro,
      connecticutPro: arizonaPro,
      connecticutProExpiresAt: expiresAt,
      ncPro: arizonaPro,
      ncPlanExpiresAt: expiresAt,
      californiaPro: arizonaPro,
      hawaiiPro: arizonaPro,
      planExpiresAt: expiresAt,
      indianaPro: arizonaPro,
      indianaProExpiresAt: expiresAt,
      aiDailyLimit: arizonaPro ? AI_LIMIT_PRO : AI_LIMIT_FREE,
      ...examCounts,
    },
  }, { headers: privateHeaders });
}
