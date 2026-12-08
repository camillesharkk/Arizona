import type { ReactNode } from "react";
import { MemberCopy } from "@/components/MemberCopy";
import Link from "next/link";
import { paths } from "@/lib/paths";

export function PrepCtas({ studyCards = false, guide = true, pro = true, fullPractice = true, sitePaths = paths, fullExamLabel = "Full 45 practice exam", children }: {
  children?: ReactNode;
  studyCards?: boolean;
  guide?: boolean;
  pro?: boolean;
  fullPractice?: boolean;
  sitePaths?: { practice: string; study: string; pricing: string; studyCards: string };
  fullExamLabel?: string;
}) {
  return (
    <div className="row" style={{ margin: "16px 0 24px" }}>
      <Link className="btn btn-primary" href={`${sitePaths.practice}?mode=quick`}><MemberCopy member={<>
        Member Quick 10
      </>}>
        Free 10-question test
      </MemberCopy></Link>
      {fullPractice ? <a className="btn btn-ghost" href={`${sitePaths.practice}?mode=full`}>
        {fullExamLabel}
      </a> : null}
      {guide ? (
        <Link className="btn btn-ghost" href={sitePaths.study}>
          Study Guide
        </Link>
      ) : null}
      {pro ? (
        <a className="btn btn-ghost" href={sitePaths.pricing}>
          Pro question bank
        </a>
      ) : null}
      {studyCards ? (
        <a className="btn btn-ghost" href={sitePaths.studyCards}>
          Study Cards
        </a>
      ) : null}
      {children}
    </div>
  );
}
