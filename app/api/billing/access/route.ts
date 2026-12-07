import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getCommerceRepo } from "@/lib/commerce";
import { refundEligibility, releaseMatureRewards } from "@/lib/commerce/service";
import { formatUsd } from "@/lib/pricing/money";
import { getArizonaEntitlement } from "@/lib/entitlements";
import { getStore } from "@/lib/store";

const privateHeaders = { "Cache-Control": "private, no-store" };

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401, headers: privateHeaders });
  const repo = await getCommerceRepo();
  const store = await getStore();
  await releaseMatureRewards(repo);
  const [orders, requests, entitlements] = await Promise.all([
    repo.listOrders(session.id), repo.listRefundRequests(session.id), store.listEntitlements(session.id),
  ]);
  const now = new Date();
  const entitlement = await getArizonaEntitlement(session.id, entitlements, now);
  const pro = Boolean(entitlement);
  const lifetimePro = Boolean(entitlement && entitlement.expiresAt === null);
  const expiresAt = entitlement?.expiresAt ?? null;
  const items = [];
  for (const order of orders) {
    const el = await refundEligibility(repo, { userId: session.id, orderId: order.id });
    items.push({
      orderId: order.id,
      providerOrderId: order.providerOrderId,
      entitlementId: order.entitlementId,
      entitlementActive: entitlements.some(row =>
        row.id === order.entitlementId && row.status === "active" &&
        Date.parse(row.startsAt) <= now.getTime() && (row.expiresAt === null || Date.parse(row.expiresAt) > now.getTime())),
      productCode: order.productCode,
      status: order.status,
      paidAt: order.paidAt,
      amount: formatUsd(order.amountCents),
      amountCents: order.amountCents,
      promotions: {
        newcomer: order.newcomerApplied,
        referralDiscount: order.referralDiscountApplied,
        creditCents: order.creditCents,
      },
      refundedAt: order.refundedAt,
      refundReason: order.refundReason,
      eligibility: el.eligible
        ? { eligible: true, remainingMs: el.remainingMs }
        : { eligible: false, reason: el.reason, usedAt: "usedAt" in el ? el.usedAt : undefined },
    });
  }
  return NextResponse.json({
    lifetimePro,
    arizonaPro: pro,
    californiaPro: pro,
    hawaiiPro: pro,
    planExpiresAt: expiresAt,
    californiaPlanExpiresAt: expiresAt,
    hawaiiPlanExpiresAt: expiresAt,
    orders: items,
    refundRequests: requests.map((r) => ({
      id: r.id,
      orderId: r.orderId,
      status: r.status,
      createdAt: r.createdAt,
      note: r.note,
    })),
  }, { headers: privateHeaders });
}
