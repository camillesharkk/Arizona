import Link from "next/link";
import { Suspense } from "react";
import { NotaryHome } from "@/components/NotaryHome";
import { HomeExamPicker } from "@/components/HomeExamPicker";
import { brandAssets } from "@/lib/brand";
import { packFor } from "@/lib/client-pack";
import { canadaDroneExam, canadaPublicContentEnabled, notaryHomePath } from "@/lib/learning-projects";
import { paths } from "@/lib/paths";
import { pageMeta } from "@/lib/seo";
import { getSession } from "@/lib/session";
import { quickPracticeHref } from "@/lib/state-entry";
import { availableStates } from "@/lib/states";
import "./national-home.css";
import "./editorial-home.css";
import "./learner-reviews.css";

export const dynamic = "force-dynamic";

export const metadata = pageMeta({
  title: "Exam Practice & Study Tools",
  brandFirst: true,
  description: "Prepare with Reka using practice questions, clear answer explanations, and focused study tools. Explore US notary exams and Canada drone exam preparation.",
  shareImage: { ...brandAssets.share, url: "/images/brand/reka-home-share.png", alt: "Reka — Exam Practice & Study Tools" },
  path: "/",
});

async function ContinueLearning() {
  const session = await getSession().catch(() => null);
  return session ? <p><Link href={paths.dashboard} prefetch={false}>Continue my Notary study</Link></p> : null;
}

const states = availableStates().flatMap(state => {
  const pack = packFor(state.code);
  const href = quickPracticeHref(state);
  return href && (!pack || (pack.available && pack.quickReady)) ? [{ id: state.code, name: state.name, href }] : [];
});

export default function Page() {
  const canadaExams = canadaPublicContentEnabled() ? [canadaDroneExam].map(exam => ({
    id: exam.id, name: exam.title, href: exam.paths.practice + "?session=quick",
  })) : [];
  return (
    <NotaryHome
      examMode
      examPicker={<>
        <HomeExamPicker states={states} canadaExams={canadaExams} />
        <noscript>
          <style>{".editorial-exam-fields { display: none; }"}</style>
          <a href={notaryHomePath}>US Notary Exams</a>
          {canadaExams.map(exam => <a key={exam.id} href={exam.href}>Canada Drone Exams</a>)}
        </noscript>
      </>}
      continueLearning={<Suspense fallback={null}><ContinueLearning /></Suspense>}
    />
  );
}
