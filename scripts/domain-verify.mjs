import assert from "node:assert/strict";
import { testLoader } from "./pack-test-utils.mjs";

const primary = "https://www.rekaexam.com";
const legacy = "https://arizonanotaryprep.com";
const load = testLoader();
const { canonicalUrl, siteUrl } = load("lib/site.ts");
const { resetUrl, verifyUrl, verificationEmailHtml } = load("lib/email.ts");
const { paddleSuccessUrl, paddlePaymentLink, paddleCheckoutFallback } = load("lib/billing/paddle-public.ts");
const token = "a+b&c";

process.env.NEXT_PUBLIC_SITE_URL = legacy;
process.env.VERCEL_URL = "preview.vercel.app";
process.env.VERCEL_ENV = "production";
assert.equal(canonicalUrl(), primary + "/");
assert.equal(canonicalUrl("pricing/"), primary + "/pricing/");
assert.equal(siteUrl(), primary);
delete process.env.NEXT_PUBLIC_SITE_URL;
assert.equal(siteUrl(), primary);
for (const link of [verifyUrl(token), resetUrl(token)]) {
  const url = new URL(link);
  assert.equal(url.origin, primary);
  assert.equal(url.searchParams.get("token"), token);
}
const returnTo = "/california/practice/?mode=quick&area=law#sample";
const verificationLink = verifyUrl(token, returnTo);
assert.equal(new URL(verificationLink).searchParams.get("next"), returnTo);
assert.match(verificationEmailHtml(verificationLink), /&amp;next=/);
assert.equal(new URL(verifyUrl(token, "//example.invalid")).searchParams.get("next"), null);
const paymentReturn = new URL(paddleSuccessUrl(siteUrl(), true, "txn_example"));
assert.equal(paymentReturn.origin, primary);
assert.equal(paymentReturn.pathname, "/dashboard/");
assert.equal(paymentReturn.searchParams.get("txn"), "txn_example");
const checkout = "/?_ptxn=txn_example&plan=lifetime";
const migrated = paddlePaymentLink(legacy + checkout, siteUrl());
assert.equal(migrated, primary + checkout);
assert.equal(paddleCheckoutFallback(migrated, "txn_example", "www.rekaexam.com", true), null);
assert.equal(paddleCheckoutFallback(migrated, "txn_example", "www.rekaexam.com", true, true), migrated);
assert.equal(paddleCheckoutFallback(migrated, "txn_wrong", "www.rekaexam.com", true, true), null);
assert.equal(paddlePaymentLink("https://www.arizonanotaryprep.com" + checkout, siteUrl()), primary + checkout);
assert.equal(paddlePaymentLink("https://arizonanotaryprep.com.example" + checkout, siteUrl()), "https://arizonanotaryprep.com.example" + checkout);
assert.equal(paddlePaymentLink("paddle-overlay:txn_example", siteUrl()), "paddle-overlay:txn_example");

process.env.VERCEL_ENV = "preview";
assert.equal(siteUrl(), "https://preview.vercel.app");
assert.equal(canonicalUrl(), primary + "/");
assert.equal(paddlePaymentLink(legacy + checkout, siteUrl()), legacy + checkout);
process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3157/";
assert.equal(siteUrl(), "http://localhost:3157");
assert.equal(new URL(resetUrl(token)).origin, "http://localhost:3157");
console.log("Domain verification passed");
