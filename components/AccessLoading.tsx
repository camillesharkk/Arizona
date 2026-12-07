"use client";

import { LoadingFeedback } from "@/components/LoadingFeedback";

export function AccessLoading({ detail }: { detail: string }) {
  return <LoadingFeedback pending label="Checking your access…" detail={detail} variant="panel"
    onRetry={() => location.reload()} onBack={() => history.back()} />;
}
