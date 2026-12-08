export const publicBrand = "Reka";
export const brandTagline = "Learn. Practice. Grow.";
export const brandDescription = "a learning platform for learners worldwide, with tools for study, practice, skill development, and exam preparation.";

export const brandAssets = {
  mark: "/images/brand/reka-mark-36.webp",
  mark2x: "/images/brand/reka-mark-72.webp",
  favicon: "/images/brand/reka-mark-32.png",
  appleTouchIcon: "/images/brand/reka-mark-180.png",
  manifest192: "/images/brand/reka-mark-192.png",
  manifest512: "/images/brand/reka-mark-512.png",
  share: {
    url: "/images/brand/reka-share.png",
    width: 1200,
    height: 630,
    alt: "Reka — Notary Practice Tests by State",
  },
} as const;

export const verificationSubject = `Verify your ${publicBrand} account`;

export function brandedTitle(topic: string) {
  return topic + " | " + publicBrand;
}
