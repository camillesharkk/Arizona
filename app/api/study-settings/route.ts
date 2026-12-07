import { z } from "zod";
import { dailyStudyView, saveStudySettings } from "@/lib/daily-study";
import { getStore } from "@/lib/store";
import { isFreeState } from "@/lib/free-state-catalog";
import { dailyStudyJson, requireDailyStudyAccess } from "@/lib/daily-study-access";

const schema = z.object({
  mode: z.enum(["recommended", "custom"]).optional(),
  targetDate: z.string().optional(),
  weekdays: z.array(z.number().int()).optional(),
  newCards: z.number().int().nullable().optional(),
  newQuestions: z.number().int().nullable().optional(),
  reviewTarget: z.number().int().nullable().optional(),
  timeZone: z.string().optional(),
  restore: z.boolean().optional(),
});

export async function GET(req: Request) {
  const access = await requireDailyStudyAccess(req);
  if (access.response) return access.response;
  const { session, state, entitlement } = access;
  const timeZone = new URL(req.url).searchParams.get("timeZone") || undefined;
  const read = () => dailyStudyView(session.id, timeZone, undefined, state, entitlement);
  return dailyStudyJson((isFreeState(state) || ["NY", "PA", "LA", "CT", "NC", "IN"].includes(state)) ? await (await getStore()).learningTransaction(session.id, read) : await read());
}

export async function POST(req: Request) {
  const access = await requireDailyStudyAccess(req);
  if (access.response) return access.response;
  const { session, state, entitlement } = access;
  const body = schema.safeParse(await req.json().catch(() => null));
  if (!body.success) return dailyStudyJson({ error: "Invalid" }, 400);
  const update = async () => {
    await saveStudySettings(session.id, body.data, body.data.timeZone, state);
    return dailyStudyJson(await dailyStudyView(session.id, body.data.timeZone, undefined, state, entitlement));
  };
  try {
    return (isFreeState(state) || ["NY", "PA", "LA", "CT", "NC", "IN"].includes(state)) ? await (await getStore()).learningTransaction(session.id, update) : await update();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save";
    return dailyStudyJson({ error: message }, 400);
  }
}
