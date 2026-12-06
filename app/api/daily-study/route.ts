import { z } from "zod";
import { addVisibleTime, dailyStudyView, markDailyCard, studyMore } from "@/lib/daily-study";
import { caDailyView } from "@/lib/ca-daily";
import { getStore } from "@/lib/store";
import { dailyStudyJson, requireDailyStudyAccess } from "@/lib/daily-study-access";
import { isFreeState } from "@/lib/free-state-catalog";
import { signPractice } from "@/lib/practice-token";

async function deliver(sessionId: string, state: string, view: { practiceQuestionIds?: string[]; reviewQuestionIds?: string[] }) {
  const ids = [...(view.practiceQuestionIds || []), ...(view.reviewQuestionIds || [])].filter((id, index, all) => all.indexOf(id) === index).slice(0, 80);
  const deliveryToken = ids.length
    ? await signPractice({ sub: sessionId, state: state || "AZ", ids, seed: 0, pv: 2, practice: true, revealed: false, purpose: "delivery", dailyStudy: true })
    : "";
  return dailyStudyJson({ ...view, deliveryToken });
}

export async function GET(req: Request) {
  const access = await requireDailyStudyAccess(req);
  if (access.response) return access.response;
  const { session, state } = access;
  const url = new URL(req.url);
  if (isFreeState(state) || state === "NY" || state === "PA" || state === "LA" || state === "CT" || state === "NC" || state === "IN") return deliver(session.id, state, await (await getStore()).learningTransaction(session.id, () => dailyStudyView(session.id, url.searchParams.get("timeZone") || undefined, undefined, state)));
  if (state === "CA") return deliver(session.id, "CA", await caDailyView(session.id, url.searchParams.get("timeZone") || undefined));
  if (state === "HI") return deliver(session.id, "HI", await dailyStudyView(session.id, url.searchParams.get("timeZone") || undefined, undefined, state));
  const timeZone = url.searchParams.get("timeZone") || undefined;
  return deliver(session.id, "AZ", await dailyStudyView(session.id, timeZone));
}

const bodySchema = z.object({
  action: z.enum(["studied", "remembered", "need-review", "visible", "more"]),
  cardId: z.string().optional(),
  attemptId: z.string().min(8).max(80),
  seconds: z.number().optional(),
});

export async function POST(req: Request) {
  const access = await requireDailyStudyAccess(req);
  if (access.response) return access.response;
  const { session, state } = access;
  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return dailyStudyJson({ error: "Invalid" }, 400);
  const update = async () => {
    if (body.data.action === "visible") {
      await addVisibleTime(session.id, body.data.seconds || 0, body.data.attemptId, state);
    } else if (body.data.action === "more") {
      await studyMore(session.id, state);
    } else if (body.data.cardId) {
      await markDailyCard(session.id, { cardId: body.data.cardId, action: body.data.action, attemptId: body.data.attemptId }, state);
    } else {
      return dailyStudyJson({ error: "Invalid" }, 400);
    }
    const timeZone = new URL(req.url).searchParams.get("timeZone") || undefined;
    return deliver(session.id, state, await dailyStudyView(session.id, timeZone, undefined, state));
  };
  try {
    return (isFreeState(state) || ["NY", "PA", "LA", "CT", "NC", "IN"].includes(state)) ? await (await getStore()).learningTransaction(session.id, update) : await update();
  } catch (error) {
    const message = error instanceof Error && error.message === "not_allowed" ? "That card is not in your plan." : "Could not save";
    return dailyStudyJson({ error: message }, 400);
  }
}
