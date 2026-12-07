import { LIVE_STATES } from "@/lib/ca-site";
import { freeStateFeatures, isFreeState } from "@/lib/free-state-catalog";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, setSessionCookie } from "@/lib/session";
import { getStore } from "@/lib/store";
import { checkoutUrl } from "@/lib/billing";
import { paddlePaymentLink } from "@/lib/billing/paddle-public";
import { siteUrl } from "@/lib/site";
import { grantArizonaPro60d, hasArizonaPro } from "@/lib/entitlements";
import { isLifetimeProProduct, isSiteProProduct } from "@/lib/pro-products";
import { getCommerceRepo } from "@/lib/commerce";
import { assertQuoteStillValid, abandonQuote, confirmPaidOrder } from "@/lib/commerce/service";
import { ensureLemonCheckout } from "@/lib/billing/lemon-checkout";
import { getLemonConfig, isLemonProvider } from "@/lib/billing/lemonsqueezy";
import { ensurePaddleCheckout } from "@/lib/billing/paddle-checkout";
import { CURRENCY } from "@/lib/pricing/catalog";
import { getPaddleCheckoutConfig, isPaddleProvider, isPositiveCents } from "@/lib/billing/paddle";
import { getLifetimeCheckoutAvailability } from "@/lib/billing/lifetime-availability";

const postSchema = z.object({
  quoteId: z.string().uuid(),
  sourceState: z.enum(LIVE_STATES).optional(),
  checkoutAttemptId: z.string().uuid().optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const raw = await req.json().catch(() => null);
  const body = postSchema.safeParse(raw);
  if (!body.success) return NextResponse.json({ error: "quote_required" }, { status: 400 });
  if (isFreeState(body.data.sourceState) && freeStateFeatures[body.data.sourceState]?.purchase === false) {
    return NextResponse.json({ error: "State purchasing awaits checkout validation" }, { status: 403 });
  }
  const repo = await getCommerceRepo();
  const quote = await repo.getQuote(body.data.quoteId);
  if (!quote || quote.userId !== session.id) return NextResponse.json({ error: "quote_not_found" }, { status: 404 });
  if (await repo.hasActiveLifetimePro(session.id, new Date().toISOString())) {
    return NextResponse.json({ error: "lifetime_already_owned" }, { status: 409 });
  }
  if (isLifetimeProProduct(quote.productCode) && !await getLifetimeCheckoutAvailability()) {
    return NextResponse.json({ error: "LIFETIME_PRODUCT_UNAVAILABLE" }, { status: 503 });
  }

  if (quote.currency !== CURRENCY) return NextResponse.json({ error: "currency_mismatch" }, { status: 400 });
  if (!isPositiveCents(quote.finalPriceCents)) return NextResponse.json({ error: "price_invalid" }, { status: 400 });

  if (isPaddleProvider()) {
    const cfg = getPaddleCheckoutConfig();
    if (!cfg.ok) {
      return NextResponse.json({ error: cfg.error, missing: cfg.missing }, { status: 503 });
    }
    const paddle = await ensurePaddleCheckout({
      repo,
      quote,
      config: cfg.config,
      sourceState: body.data.sourceState,
      checkoutAttemptId: body.data.checkoutAttemptId,
    });
    if (!paddle.ok) return NextResponse.json({ error: paddle.error }, { status: paddle.status });
    const successOrigin = siteUrl();
    const paymentLink = paddlePaymentLink(paddle.checkoutUrl, successOrigin);
    return NextResponse.json({
      transactionId: paddle.transactionId,
      quoteId: paddle.quoteId,
      finalPriceCents: paddle.finalPriceCents,
      productCode: quote.productCode,
      paymentPending: paddle.paymentPending,
      checkoutUrl: paymentLink,
      resumeOnPaymentLink: paymentLink !== paddle.checkoutUrl,
      successOrigin,
      provider: "paddle",
    });
  }

  const valid = await assertQuoteStillValid(repo, quote);
  if (!valid.ok) {
    await abandonQuote(repo, quote.id);
    return NextResponse.json({ error: valid.error }, { status: valid.error === "PRICE_CHANGED" ? 409 : 400 });
  }

  if (isLemonProvider()) {
    const cfg = getLemonConfig();
    if (!cfg.ok) {
      return NextResponse.json({ error: cfg.error, missing: cfg.missing }, { status: 503 });
    }
    const store = await getStore();
    const user = await store.getUserById(session.id);
    if (!user?.email) return NextResponse.json({ error: "account_email_required" }, { status: 400 });
    const lemon = await ensureLemonCheckout({
      repo,
      quote,
      email: user.email,
      config: cfg.config,
    });
    if (!lemon.ok) return NextResponse.json({ error: lemon.error }, { status: lemon.status });
    return NextResponse.json({
      url: lemon.url,
      quoteId: lemon.quoteId,
      finalPriceCents: lemon.finalPriceCents,
    });
  }

  const checkout = checkoutUrl(session);
  if (checkout.includes("checkout=mock")) {
    return NextResponse.json({
      url: `/api/billing/checkout/?mock=success&quoteId=${encodeURIComponent(quote.id)}`,
      quoteId: quote.id,
      finalPriceCents: quote.finalPriceCents,
    });
  }
  return NextResponse.json({ url: checkout, quoteId: quote.id, finalPriceCents: quote.finalPriceCents });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("mock") !== "success") return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (process.env.NODE_ENV === "production" || isLemonProvider() || isPaddleProvider()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const quoteId = url.searchParams.get("quoteId") || "";
  if (!quoteId) return NextResponse.json({ error: "quote_required" }, { status: 400 });
  const repo = await getCommerceRepo();
  const result = await confirmPaidOrder(repo, {
    userId: session.id,
    quoteId,
    provider: "mock",
    providerOrderId: `mock-${quoteId}`,
    grantPro: async (opts) => {
      if (!isSiteProProduct(opts.productCode)) throw new Error("product_mismatch");
      return grantArizonaPro60d(opts);
    },
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409 });
  const store = await getStore();
  const user = await store.getUserById(session.id);
  if (user) {
    await setSessionCookie({
      id: user.id,
      email: user.email,
      plan: (await hasArizonaPro(user.id)) ? "pro" : "free",
      planStatus: "active",
      emailVerified: user.emailVerified,
      name: user.name,
      deviceSessionId: session.deviceSessionId,
    });
  }
  return NextResponse.redirect(new URL("/dashboard/?upgraded=1", req.url));
}
