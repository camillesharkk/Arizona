import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getStore } from "@/lib/store";
import { getArizonaEntitlement, packFullExamCounts } from "@/lib/entitlements";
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
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null }, { headers: privateHeaders });
  const store = await getStore();
  const [user, entitlements, exams, profile] = await Promise.all([
    store.getUserById(session.id),
    store.listEntitlements(session.id),
    store.listExams(session.id),
    getProfileAvatar(session.id).catch(() => null),
  ]);
  if (!user) return NextResponse.json({ user: null }, { headers: privateHeaders });
  const entitlement = await getArizonaEntitlement(session.id, entitlements);
  const arizonaPro = Boolean(entitlement);
  const lifetimePro = Boolean(entitlement && entitlement.expiresAt === null);
  const expiresAt = entitlement?.expiresAt ?? null;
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
      planStatus: arizonaPro ? "active" : user.plan === "pro" ? "expired" : user.planStatus,
      emailVerified: user.emailVerified,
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
      fullExamCount: count("full"),
      caFullExamCount: count("ca-full"),
      hiFullExamCount: count("hi-full"),
      packFullExamCount: await packFullExamCounts(session.id, exams),
    },
  }, { headers: privateHeaders });
}
