import { NextResponse } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/durable-limit";
import { getSession } from "@/lib/session";
import { stateByCode } from "@/lib/states";
import { getStore } from "@/lib/store";
import { factTextLimit, personalFactLimit, type FactsByChapter } from "@/lib/study-guide-facts";

const headers = { "Cache-Control": "private, no-store" };
const text = z.string().trim().min(1).max(factTextLimit);
const change = z.object({
  owner: z.string().min(1).max(128),
  chapter: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,79}$/i),
  revision: z.string().uuid().nullable(),
  edits: z.array(z.object({ original: z.string().min(1).max(factTextLimit * 2), text })).max(personalFactLimit),
  added: z.array(text).max(personalFactLimit),
});

function reply(data: object, status = 200) {
  return NextResponse.json(data, { headers, status });
}

function storageKey(request: Request) {
  const state = stateByCode(new URL(request.url).searchParams.get("state") ?? "");
  return state ? "STUDY_GUIDE_FACTS_" + state.code : null;
}

export async function GET(request: Request) {
  const key = storageKey(request);
  if (!key) return reply({ error: "Unknown study guide" }, 400);
  const session = await getSession();
  if (!session) return reply({ owner: null, chapters: {} });
  const saved = await (await getStore()).getStudyPlan(session.id, key);
  return reply({ owner: session.id, chapters: saved?.document ?? {} });
}

export async function PUT(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "This save request was rejected." }, 403);
  const session = await getSession();
  if (!session) return reply({ error: "Sign in to save to your account." }, 401);
  const key = storageKey(request);
  const body = change.safeParse(await request.json().catch(() => null));
  if (!key || !body.success) return reply({ error: "Check the fact text and try again." }, 400);

  const { owner, chapter, revision, edits, added } = body.data;
  if (owner !== session.id) return reply({ error: "Your account changed. Reopen the editor to continue." }, 409);

  return (await getStore()).accountTransaction(session.id, async store => {
    const row = await store.getStudyPlan(session.id, key);
    const chapters = (row?.document ?? {}) as FactsByChapter;
    const previous = Object.hasOwn(chapters, chapter) ? chapters[chapter] : undefined;
    if ((previous?.revision ?? null) !== revision) {
      return reply({ error: "These facts changed on another device. Cancel and reopen the editor to see the latest version." }, 409);
    }
    if (!previous && Object.keys(chapters).length >= 40) {
      return reply({ error: "This study guide reached its chapter limit." }, 400);
    }
    // Keep the new revision even after restoring all the defaults, so a stale editor cannot overwrite it.
    const saved = { revision: crypto.randomUUID(), edits, added };
    await store.saveStudyPlan({ userId: session.id, state: key, document: { ...chapters, [chapter]: saved } });
    return reply(saved);
  });
}
