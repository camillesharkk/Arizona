"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { observeDocumentVitals } from "@/lib/web-vitals";

export function PerformanceAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname) observeDocumentVitals(pathname);
  }, [pathname]);
  return null;
}
