export const PRIMARY_SITE_ORIGIN = "https://www.rekaexam.com";

export function siteUrl() {
  if (process.env.VERCEL_ENV === "production") return PRIMARY_SITE_ORIGIN;
  const explicit = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/$/, "");
  if (explicit) return explicit;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`.replace(/\/$/, "");
  return "http://localhost:3000";
}

/** Public canonical host. Preview and local hosts must not become the indexed URL. */
export function canonicalUrl(path = "/") {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${PRIMARY_SITE_ORIGIN}${normalized}`;
}

export const publicBrand = "Notary Exam Prep";

export const site = {
  name: publicBrand,
  legalName: "Arizona Notary Exam Practice",
  tagline: "Free Arizona notary practice test and study platform",
  independent:
    "This website is an independent exam preparation resource and is not affiliated with, endorsed by, or operated by the Arizona Secretary of State.",
};
