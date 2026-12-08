"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { LoadingFeedback } from "@/components/LoadingFeedback";

export function RouteLoadingFeedback() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const [destination, setDestination] = useState<string | null>(null);

  useEffect(() => {
    setDestination(null);
  }, [pathname, query]);

  useEffect(() => {
    const clear = () => setDestination(null);
    const start = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/") ||
          (url.pathname === location.pathname && url.search === location.search)) return;
      setDestination(url.pathname + url.search + url.hash);
    };
    document.addEventListener("click", start, true);
    window.addEventListener("pageshow", clear);
    window.addEventListener("popstate", clear);
    return () => {
      document.removeEventListener("click", start, true);
      window.removeEventListener("pageshow", clear);
      window.removeEventListener("popstate", clear);
    };
  }, []);

  const page = destination?.split(/[?#]/, 1)[0].split("/").filter(Boolean).at(-1);
  const feature = page === "study-cards" ? "Study Cards" : page === "daily-study" ? "Daily Study" : page === "community-insights" ? "Community Insights" : null;

  return <div className={feature ? "route-wait route-wait-centered" : "route-wait"}>
    <LoadingFeedback key={destination} pending={Boolean(destination)} label={feature ? `Opening ${feature}…` : "Opening the page…"}
      detail="Still waiting for the requested page." onRetry={destination ? () => location.assign(destination) : undefined} />
  </div>;
}
