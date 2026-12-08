"use client";

import { LoadingFeedback } from "@/components/LoadingFeedback";

export function AccessLoading({ detail, centered = false }: { detail: string; centered?: boolean }) {
  return <LoadingFeedback pending label="Checking your access…" detail={detail} variant={centered ? "centered" : "panel"}
    onRetry={() => location.reload()} onBack={() => history.back()} />;
}
