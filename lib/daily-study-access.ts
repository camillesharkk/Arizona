import "server-only";

import { NextResponse } from "next/server";
import { LIVE_STATES } from "@/lib/ca-site";
import { getArizonaEntitlement } from "@/lib/entitlements";
import { getSession } from "@/lib/session";
import { productionStateBlocked } from "@/lib/state-release";
import type { StateCode } from "@/lib/types";

const privateDailyStudyHeaders = { "Cache-Control": "private, no-store" };

export function dailyStudyJson(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: privateDailyStudyHeaders });
}

export async function dailyStudyAccount(_state: StateCode) {
  const session = await getSession();
  const entitlement = session ? await getArizonaEntitlement(session.id) : null;
  return { session, allowed: Boolean(entitlement), entitlement };
}

export async function requireDailyStudyAccess(req: Request) {
  const requested = new URL(req.url).searchParams.get("state") || "AZ";
  const state = LIVE_STATES.find(code => code === requested);
  if (!state) return { response: dailyStudyJson({ error: "Unknown state" }, 400) } as const;
  if (productionStateBlocked(state)) return { response: dailyStudyJson({ error: "State not available" }, 404) } as const;
  const { session, entitlement } = await dailyStudyAccount(state);
  if (!session) return { response: dailyStudyJson({ error: "Sign in required" }, 401) } as const;
  if (!entitlement) return { response: dailyStudyJson({ error: "Pro required for the full study plan." }, 402) } as const;
  return { session, state, entitlement } as const;
}
