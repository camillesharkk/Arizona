"use server";

import { revalidatePath } from "next/cache";
import { durableLimit } from "@/lib/durable-limit";
import { operationsAccess } from "@/lib/operations/report-view";
import { getSession } from "@/lib/session";
import { websiteReviewStore, websiteReviewsDatabaseConfigured } from "@/lib/website-reviews-store";
import { reviewModerationCategories } from "./categories";

type ActionResult = { ok: boolean; message: string };

export async function moderateWebsiteReview(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const session = await getSession();
  if (!session || operationsAccess(session.email, process.env.OPERATIONS_ADMIN_EMAILS) !== "ok") {
    return { ok: false, message: "You do not have review moderation access." };
  }
  const id = form.get("id");
  const action = form.get("action");
  const category = form.get("category");
  const reason = form.get("reason");
  if (typeof id !== "string" || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(id) || (action !== "hide" && action !== "restore") ||
      typeof reason !== "string" || !reason.trim() || Array.from(reason.trim()).length > 350) {
    return { ok: false, message: "Choose an action and enter an internal reason of up to 350 characters." };
  }
  if (action === "hide" && (typeof category !== "string" || !Object.hasOwn(reviewModerationCategories, category))) {
    return { ok: false, message: "Choose a moderation reason." };
  }
  if (!websiteReviewsDatabaseConfigured()) return { ok: false, message: "Review moderation is temporarily unavailable." };
  const limit = await durableLimit(`website-review-admin:${session.id}`, 40, 10 * 60_000);
  if (!limit.ok) return { ok: false, message: "Too many review operations. Wait before trying again." };
  const note = action === "hide" ? `${reviewModerationCategories[category as keyof typeof reviewModerationCategories]} · ${reason.trim()}` : reason.trim();
  try {
    if (!await websiteReviewStore().moderate(session.id, id, action, note)) {
      return { ok: false, message: "The review changed or this action is unavailable. Refresh and try again." };
    }
  } catch {
    return { ok: false, message: "The change could not be saved. Try again." };
  }
  revalidatePath("/");
  revalidatePath("/reviews/");
  revalidatePath("/admin/reviews/");
  return { ok: true, message: "Review moderation saved and recorded." };
}
