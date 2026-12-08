import "server-only";
import { publicBrand, verificationSubject } from "@/lib/brand";
import { randomBytes } from "crypto";
import { paths } from "@/lib/paths";
import { safeAuthReturn } from "@/lib/auth-return";
import { siteUrl } from "@/lib/site";

const TEST_FROM = `${publicBrand} <onboarding@resend.dev>`;

export function mailFrom() {
  const configured = (process.env.EMAIL_FROM || "").trim();
  const legacySender = /^(?:"?(?:Arizona Notary Prep|Notary Exam Prep|RekaExam)"?)\s*(<[^<>]+>)$/i.exec(configured);
  if (legacySender) return `${publicBrand} ${legacySender[1]}`;
  return configured || TEST_FROM;
}

export const mailSiteUrl = siteUrl;

export function newToken() {
  return randomBytes(32).toString("hex");
}

export function verifyUrl(token: string, returnTo?: string) {
  const url = new URL(paths.verify, mailSiteUrl());
  url.searchParams.set("token", token);
  const next = safeAuthReturn(returnTo);
  if (next) url.searchParams.set("next", next);
  return url.href;
}

export function resetUrl(token: string) {
  return `${mailSiteUrl()}${paths.reset}?token=${encodeURIComponent(token)}`;
}

export const VERIFY_SUBJECT = verificationSubject;
export const RESET_SUBJECT = `Reset your ${publicBrand} password`;

export function verificationEmailHtml(link: string) {
  const safeLink = escapeHtml(link);
  return `<p>Confirm your email for ${publicBrand}.</p>
<p><a href="${safeLink}">Verify email</a></p>
<p>If the button does not work, copy this link:</p>
<p>${safeLink}</p>
<p>This link expires in 24 hours.</p>`;
}

export function resetEmailHtml(link: string) {
  return `<p>We received a request to reset your ${publicBrand} password.</p>
<p><a href="${link}">Reset password</a></p>
<p>If the button does not work, copy this link:</p>
<p>${link}</p>
<p>This link expires in 30 minutes. If you did not request it, you can ignore this email.</p>`;
}

export function allowDevEmailTokens() {
  return process.env.NODE_ENV !== "production" && !process.env.RESEND_API_KEY;
}

export function contactToEmail() {
  return (process.env.CONTACT_TO_EMAIL || "").trim();
}

/** Reserved. Do not render in the UI until a real domain mailbox exists. */
export function publicSupportEmail() {
  return (process.env.PUBLIC_SUPPORT_EMAIL || "").trim();
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function contactNoticeHtml(data: {
  name: string;
  email: string;
  phone: string;
  preferred: string;
  message: string;
  submittedAt: string;
  pageUrl: string;
}) {
  return `<p>New contact form submission.</p>
<p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
<p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
<p><strong>Phone:</strong> ${escapeHtml(data.phone || "(none)")}</p>
<p><strong>Preferred contact:</strong> ${escapeHtml(data.preferred)}</p>
<p><strong>Message:</strong></p>
<p>${escapeHtml(data.message).replace(/\n/g, "<br>")}</p>
<p><strong>Submitted at:</strong> ${escapeHtml(data.submittedAt)}</p>
<p><strong>Page URL:</strong> ${escapeHtml(data.pageUrl)}</p>`;
}

export async function sendMail(
  to: string,
  subject: string,
  html: string,
  opts?: { replyTo?: string }
): Promise<{ ok: true; mocked: boolean; messageId?: string } | { ok: false; error: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = mailFrom();

  if (!key) {
    if (process.env.NODE_ENV === "production") {
      console.error("[email] RESEND_API_KEY is not configured");
      return { ok: false, error: "Email service is not configured" };
    }
    console.info("[email:dev] skipped Resend (no API key)", { to, subject, from });
    return { ok: true, mocked: true, messageId: "dev-mock" };
  }

  try {
    const payload: Record<string, unknown> = { from, to, subject, html };
    if (opts?.replyTo) payload.reply_to = opts.replyTo;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { name?: string; message?: string; error?: string };
      console.error("[email] Resend send failed", {
        status: res.status,
        type: errBody.name || errBody.error || undefined,
        message: typeof errBody.message === "string" ? errBody.message.slice(0, 160) : undefined,
        from,
      });
      return { ok: false, error: "Could not send email. Please try again." };
    }
    const json = (await res.json().catch(() => ({}))) as { id?: string };
    console.info("[email] Resend send ok", { subject, from, status: res.status });
    return { ok: true, mocked: false, messageId: json.id };
  } catch {
    console.error("[email] Resend request failed");
    return { ok: false, error: "Could not send email. Please try again." };
  }
}
