import { revalidatePath } from "next/cache";
import { after, NextResponse } from "next/server";
import { AvatarInputError, prepareAvatarUpload } from "@/lib/avatar-image";
import { durableLimit, sameOrigin } from "@/lib/durable-limit";
import { paths } from "@/lib/paths";
import { cleanupProfileAvatars, getProfileAvatar, removeProfileAvatar, saveProfileAvatar } from "@/lib/profile-avatars";
import { rateLimit } from "@/lib/rate-limit";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to manage your profile photo." }, { status: 401 });
  try {
    return NextResponse.json(await getProfileAvatar(session.id));
  } catch {
    return NextResponse.json({ error: "Profile photo settings are temporarily unavailable." }, { status: 503 });
  }
}

async function mutate(req: Request, remove: boolean) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "This photo request was rejected." }, { status: 403 });
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to manage your profile photo." }, { status: 401 });
  const key = `profile-avatar:${session.id}`;
  const windowMs = 15 * 60_000;
  if (!rateLimit(key, 8, windowMs).ok) {
    return NextResponse.json({ error: "Too many photo changes. Try again in 15 minutes." }, { status: 429 });
  }
  const limit = await durableLimit(key, 8, windowMs);
  if (!limit.ok) {
    return NextResponse.json({ error: "Too many photo changes. Try again later." }, {
      status: 429, headers: { "Retry-After": String(limit.retryAfter) },
    });
  }

  try {
    const profile = await getProfileAvatar(session.id);
    if (!profile.enabled && !remove) {
      return NextResponse.json({ error: "Photo uploads are unavailable because image storage is offline." }, { status: 503 });
    }
    if (remove) {
      // Removing the public reference remains possible during an object storage outage.
      if (profile.avatarUrl) await removeProfileAvatar(session.id);
    } else {
      const image = await prepareAvatarUpload(req);
      profile.avatarUrl = await saveProfileAvatar(session.id, image);
    }
    revalidatePath(paths.community);
    revalidatePath("/reviews/");
    revalidatePath("/");
    return NextResponse.json({ avatarUrl: remove ? null : profile.avatarUrl });
  } catch (error) {
    if (error instanceof AvatarInputError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Your photo could not be changed. Please try again." }, { status: 503 });
  } finally {
    after(() => cleanupProfileAvatars());
  }
}

export function POST(req: Request) {
  return mutate(req, false);
}

export function DELETE(req: Request) {
  return mutate(req, true);
}
