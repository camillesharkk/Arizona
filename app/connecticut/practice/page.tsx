import { MemberCopy } from "@/components/MemberCopy";
import { Suspense } from 'react';
import { StatePracticeLaunch } from '@/components/StatePracticeLaunch';
import { ctQuestionCounts } from '@/data/ct-content';
import { ctPaths, ctExam } from '@/lib/ct-site';
import { pageMeta } from '@/lib/seo';
export const metadata = pageMeta({ title: 'Connecticut Handbook Practice', description: 'Free Quick 10, topic practice and untimed comprehensive Connecticut scenarios.', path: ctPaths.practice, index: true });
export default function Page() {
  const counts = ctQuestionCounts();
  return <main className="wrap hero"><h1>Connecticut Handbook Practice</h1>
    <p>This site's practice. {counts.published} original questions, {counts.free}<MemberCopy member={<> in the starter set and </>}> free and </MemberCopy>{counts.pro} Pro. Comprehensive Practice draws {ctExam.practiceQuestionCount} questions with no time limit.</p>
    <Suspense fallback={<p role="status">Loading practice…</p>}><StatePracticeLaunch stateCode="CT" /></Suspense>
  </main>;
}
