import { brandAssets, brandedTitle, publicBrand } from "@/lib/brand";
import { canonicalUrl } from "@/lib/site";

export function pageMeta(opts: {
  title: string;
  description: string;
  path: string;
  keywords?: string;
  index?: boolean;
}) {
  const url = canonicalUrl(opts.path);
  const title = brandedTitle(opts.title);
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
      images: [brandAssets.share],
    },
    twitter: {
      card: "summary_large_image" as const,
      images: [brandAssets.share],
      title,
      description: opts.description,
    },
    robots: { index: opts.index !== false, follow: true },
  };
}
