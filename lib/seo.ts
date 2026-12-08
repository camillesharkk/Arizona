import { brandAssets, brandedTitle, publicBrand } from "@/lib/brand";
import { canonicalUrl } from "@/lib/site";

export function pageMeta(opts: {
  title: string;
  description: string;
  path: string;
  keywords?: string;
  index?: boolean;
  brandFirst?: boolean;
  shareImage?: { url: string; width: number; height: number; alt: string };
}) {
  const url = canonicalUrl(opts.path);
  const title = opts.brandFirst ? publicBrand + " | " + opts.title : brandedTitle(opts.title);
  const shareImage = opts.shareImage ?? brandAssets.share;
  return {
    title: { absolute: title },
    description: opts.description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: opts.description,
      url,
      siteName: publicBrand,
      type: "website" as const,
      locale: "en_US",
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image" as const,
      images: [shareImage],
      title,
      description: opts.description,
    },
    robots: { index: opts.index !== false, follow: true },
  };
}
