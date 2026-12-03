import type { MetadataRoute } from "next";
import { publicBrand } from "@/lib/site";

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
      { src: "/images/brand/notary-study-emblem-192.png", sizes: "192x192", type: "image/png" },
      { src: "/images/brand/notary-study-emblem-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
