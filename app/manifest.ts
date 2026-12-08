import type { MetadataRoute } from "next";
import { brandAssets, publicBrand } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: publicBrand,
    short_name: publicBrand,
    description: "State-specific notary public exam practice",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#56758a",
    icons: [
      { src: brandAssets.manifest192, sizes: "192x192", type: "image/png" },
      { src: brandAssets.manifest512, sizes: "512x512", type: "image/png" },
    ],
  };
}
