import assert from "node:assert/strict";
import sharp from "sharp";
import { AVATAR_MAX_BYTES, AVATAR_SIZE, avatarImageType, avatarObjectKey, profileAvatarUrl } from "../lib/avatar-format.ts";
import { AvatarInputError, prepareAvatarUpload } from "../lib/avatar-image.ts";

function request(bytes, mime, options = {}) {
  return new Request("http://localhost/api/account/avatar/", {
    method: "POST", headers: { "Content-Type": mime, ...options }, body: bytes,
  });
}

const raw = sharp({ create: { width: 350, height: 420, channels: 3, background: "#234567" } });
for (const format of ["jpeg", "png", "webp"]) {
  const mime = `image/${format}`;
  const original = await raw.clone().withMetadata({ orientation: 6 }).toFormat(format).toBuffer();
  assert.equal(avatarImageType(original), mime);
  const saved = await prepareAvatarUpload(request(original, mime));
  const metadata = await sharp(saved).metadata();
  assert.equal(metadata.format, "webp");
  assert.equal(metadata.width, AVATAR_SIZE);
  assert.equal(metadata.height, AVATAR_SIZE);
  assert.equal(metadata.exif, undefined);
  assert.equal(metadata.icc, undefined);
}

for (const [body, type] of [
  [Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"), "image/png"],
  [[0xff, 0xd8, 0xff], "image/jpeg"],
  [await raw.clone().png().toBuffer(), "image/webp"],
]) {
  await assert.rejects(prepareAvatarUpload(request(Buffer.from(body), type)), AvatarInputError);
}

await assert.rejects(prepareAvatarUpload(request(Buffer.alloc(1), "image/png", { "Content-Length": String(AVATAR_MAX_BYTES + 1) })), { status: 413 });
await assert.rejects(prepareAvatarUpload(request(Buffer.alloc(AVATAR_MAX_BYTES + 1), "image/png")), { status: 413 });

const id = "e3d23701-b083-4e71-8609-1940fe217c83";
assert.equal(avatarObjectKey(profileAvatarUrl(id)), `profile-avatars/${id}.webp`);
assert.equal(avatarObjectKey(`https://attacker.example/api/profile-avatars/${id}/`), null);
assert.equal(avatarObjectKey(`/api/profile-avatars/${id}/?other=1`), null);

console.log("Avatar formats, decoding, re-encoding, upload limits and object keys verified.");
