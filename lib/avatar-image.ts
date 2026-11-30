import sharp from "sharp";
import { AVATAR_MAX_BYTES, AVATAR_SIZE, AVATAR_TYPES, avatarImageType } from "./avatar-format.ts";

export class AvatarInputError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function prepareAvatarUpload(req: Request) {
  const type = req.headers.get("content-type");
  if (!AVATAR_TYPES.some((allowed) => allowed === type)) {
    throw new AvatarInputError("Choose a JPEG, PNG, or WebP image.", 415);
  }
  if (Number(req.headers.get("content-length")) > AVATAR_MAX_BYTES) {
    throw new AvatarInputError("Choose a photo with a file size of 5 MB or less.", 413);
  }
  const reader = req.body?.getReader();
  if (!reader) throw new AvatarInputError("Choose a photo before saving.", 400);
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      size += chunk.value.byteLength;
      if (size > AVATAR_MAX_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new AvatarInputError("Choose a photo with a file size of 5 MB or less.", 413);
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = Buffer.concat(chunks, size);
  if (avatarImageType(bytes) !== type) {
    throw new AvatarInputError("Choose a valid JPEG, PNG, or WebP image.", 415);
  }
  try {
    const source = sharp(bytes, { failOn: "error", limitInputPixels: 32_000_000 });
    const meta = await source.metadata();
    if (`image/${meta.format}` !== type) throw new Error("Unexpected image format");
    return await source.rotate().resize(AVATAR_SIZE, AVATAR_SIZE, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
  } catch {
    throw new AvatarInputError("This photo could not be opened. Try another JPEG, PNG, or WebP image.", 422);
  }
}
