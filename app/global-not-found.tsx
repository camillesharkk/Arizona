import { brandedTitle, publicBrand } from "@/lib/brand";
import NotFound from "./not-found";
import "./globals.css";
import "./editorial-theme.css";

export const metadata = { title: brandedTitle("Page not found"), applicationName: publicBrand, robots: { index: false, follow: true } };

export default function GlobalNotFound() {
  return <html lang="en-US"><body><NotFound /></body></html>;
}
