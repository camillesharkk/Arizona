"use client";

import { useEffect, useState } from "react";
import { readPerformancePreference, savePerformancePreference } from "@/lib/performance-preference";

export function PerformancePreference() {
  const [preference, setPreference] = useState<ReturnType<typeof readPerformancePreference>>(null);
  const [error, setError] = useState(false);

  useEffect(() => setPreference(readPerformancePreference()), []);

  function choose(value: "allow" | "decline") {
    const saved = savePerformancePreference(value);
    setError(!saved);
    if (saved) setPreference(value);
  }

  return (
    <section aria-labelledby="performance-analytics">
      <h2 id="performance-analytics">Optional Core Web Vitals analytics</h2>
      <p>This setting controls optional Google Analytics 4 measurements of page loading, layout stability, and response times on selected public pages. Your choice is saved in this browser. If you allow it, measurement starts on your next eligible page load.</p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={() => choose("allow")}>Allow performance analytics</button>
        <button type="button" className="btn btn-ghost" onClick={() => choose("decline")}>Decline performance analytics</button>
      </div>
      <p role="status">{preference === "allow" ? "Performance analytics allowed." : preference === "decline" ? "Performance analytics declined." : "Performance analytics off until you allow it."}</p>
      {error && <p role="alert">This browser could not save your preference.</p>}
    </section>
  );
}
