"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { gaScriptSrc, initializeGa, isAuthEmailLinkPath, parseGaMeasurementId } from "@/lib/analytics";

export function GoogleAnalytics() {
  const configured = parseGaMeasurementId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
  const [enabled, setEnabled] = useState(false);
  const sensitive = isAuthEmailLinkPath(usePathname() || "");

  useEffect(() => {
    setEnabled(!sensitive && initializeGa());
  }, [configured, sensitive]);

  if (!configured || !enabled || sensitive) return null;

  return (
    <>
      <Script src={gaScriptSrc(configured)} strategy="afterInteractive" />
    </>
  );
}
