"use server";

import { notFound } from "next/navigation";
import { getPracticeFeedback, gradePractice } from "@/lib/canada-drone-practice";
import { canadaPublicContentEnabled } from "@/lib/learning-projects";

export type PracticeScore = NonNullable<ReturnType<typeof gradePractice>>;

export type PracticeResult =
  | { status: "invalid" }
  | { status: "graded"; results: PracticeScore; finishedAt: number };

export async function submitPractice(
  domain: string | undefined,
  _previous: PracticeResult | null,
  formData: FormData,
): Promise<PracticeResult> {
  if (!canadaPublicContentEnabled()) notFound();
  if (domain !== undefined && typeof domain !== "string") return { status: "invalid" };
  const results = gradePractice(formData, domain);
  return results ? { status: "graded", results, finishedAt: Date.now() } : { status: "invalid" };
}

export async function checkPracticeQuestion(domain: string | undefined, id: string, answer: number) {
  if (!canadaPublicContentEnabled()) notFound();
  if (domain !== undefined && typeof domain !== "string") return null;
  return getPracticeFeedback(id, answer, domain);
}
