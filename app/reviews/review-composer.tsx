"use client";

import dynamic from "next/dynamic";
import type { ReviewFormProps } from "./review-form";

const ReviewForm = dynamic(() => import("./review-form"), { loading: () => <p role="status">Loading review form…</p> });

export function ReviewComposer(props: ReviewFormProps) {
  return <ReviewForm {...props} />;
}
