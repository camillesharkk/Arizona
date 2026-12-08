"use server";

import { notFound } from "next/navigation";
import { gradePractice } from "@/lib/canada-drone-practice";
import { canadaPublicContentEnabled } from "@/lib/learning-projects";

export type PracticeResult =
  | { status: "invalid" }
  | { status: "graded"; results: NonNullable<ReturnType<typeof gradePractice>> };

export async function submitPractice(
  _previous: PracticeResult | null,
  formData: FormData,
): Promise<PracticeResult> {
  if (!canadaPublicContentEnabled()) notFound();

  const results = gradePractice(formData);
  return results ? { status: "graded", results } : { status: "invalid" };
}
