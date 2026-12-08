import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { canadaPublicContentEnabled } from "@/lib/learning-projects";

export default function CanadaDroneLayout({ children }: { children: ReactNode }) {
  if (!canadaPublicContentEnabled()) notFound();
  return children;
}
