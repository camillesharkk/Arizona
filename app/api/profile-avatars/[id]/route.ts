import { openProfileAvatar } from "@/lib/profile-avatars";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const body = await openProfileAvatar((await params).id);
    if (!body) return new Response(null, { status: 404 });
    return new Response(body, { headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Robots-Tag": "noindex",
    } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
