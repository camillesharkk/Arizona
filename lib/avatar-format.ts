export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_SIZE = 256;
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function avatarImageType(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) return "image/png";
  if (String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF"
    && String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export function profileAvatarUrl(id: string) {
  return `/api/profile-avatars/${id}/`;
}

export function avatarObjectKey(url: string) {
  const match = /^\/api\/profile-avatars\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/$/.exec(url);
  return match ? `profile-avatars/${match[1]}.webp` : null;
}
