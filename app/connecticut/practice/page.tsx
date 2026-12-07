import { AccessLoading } from "@/components/AccessLoading";
import { MemberCopy } from "@/components/MemberCopy";
import { Suspense } from 'react';
import { PracticeQuestionContent } from "@/components/PracticeQuestionContent";
import { StatePracticeLaunch } from '@/components/StatePracticeLaunch';
import { ctQuestionCounts } from '@/data/ct-content';
import { ctPaths, ctExam } from '@/lib/ct-site';
import { pageMeta } from '@/lib/seo';
export const metadata = pageMeta({ title: 'Connecticut Notary Practice Test | Handbook Questions', description: 'Free Quick 10, topic practice and untimed Connecticut notary scenarios. Read sample answers and handbook citations.', path: ctPaths.practice, index: true });
export default function Page() {
  const counts = ctQuestionCounts();
  return <main className="wrap hero" data-public-practice><h1>Connecticut Notary Practice Test</h1>
    <p>{counts.published} original questions, {counts.free}<MemberCopy member={<> in the starter set and </>}> free and </MemberCopy>{counts.pro} Pro. Comprehensive Practice draws {ctExam.practiceQuestionCount} questions with no time limit.</p>
    <Suspense fallback={<div data-practice-loading="launcher"><AccessLoading detail="Checking access before opening practice." /></div>}><StatePracticeLaunch stateCode="CT" /></Suspense>
    <PracticeQuestionContent code="CT" />
  </main>;
}
