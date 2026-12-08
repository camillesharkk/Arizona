import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { canadaDroneExam as exam, canadaPublicContentEnabled } from "@/lib/learning-projects";

export default function CanadaDroneLayout({ children }: { children: ReactNode }) {
  if (!canadaPublicContentEnabled()) notFound();
  return <>
    <nav className="wrap row" aria-label="Canada drone project">
      <Link href="/">All projects</Link>
      <Link href={exam.paths.home}>Level 1 Complex</Link>
      <Link href={exam.paths.requirements}>Requirements</Link>
      <Link href={exam.paths.guide}>Study guide</Link>
      <Link href={exam.paths.practice}>Free practice</Link>
      <Link href={exam.paths.cards}>Study cards</Link>
      <Link href={exam.paths.resources}>Official sources</Link>
      <Link href={exam.paths.pricing}>Plan details</Link>
    </nav>
    {children}
  </>;
}
