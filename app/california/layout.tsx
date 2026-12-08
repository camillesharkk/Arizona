import { brandedTitle } from "@/lib/brand";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StateTheme } from "@/components/StateTheme";

export const metadata: Metadata = {
  title: { absolute: brandedTitle("California Notary Exam Practice") },
  description: "Free California notary practice questions, Study Card samples, and a 45-question practice exam.",
  robots: { index: true, follow: true },
};

export default function CaliforniaLayout({ children }: { children: ReactNode }) {
  return (
    <div data-state="CA">
      <StateTheme state="CA" />
      {children}
    </div>
  );
}
