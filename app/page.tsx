import Link from "next/link";
import { Suspense } from "react";
import { NotaryHome } from "@/components/NotaryHome";
import { canadaDroneExam, canadaPublicContentEnabled } from "@/lib/learning-projects";
import { paths } from "@/lib/paths";
import { pageMeta } from "@/lib/seo";
import { getSession } from "@/lib/session";
import "./national-home.css";
import "./editorial-home.css";
import "./learner-reviews.css";

export const dynamic = "force-dynamic";

export const metadata = pageMeta({
  title: "Notary Practice Tests by State",
  description: "Prepare for your state's notary public exam with free practice questions, answer explanations, and state-specific study guides.",
  path: "/",
});

async function ContinueLearning() {
  const session = await getSession().catch(() => null);
  return session ? <p><Link href={paths.dashboard} prefetch={false}>Continue my Notary study</Link></p> : null;
}

export default function Page() {
  return (
    <NotaryHome
      continueLearning={<Suspense fallback={null}><ContinueLearning /></Suspense>}
      afterHero={canadaPublicContentEnabled() && (
        <div className="editorial-wrap">
          <a className="editorial-project-link" href={canadaDroneExam.paths.home}
            aria-labelledby="canada-project-action canada-project-heading">
            <article className="card editorial-project-card">
              <header>
                <p className="editorial-kicker">Canada · Drone Pilot Exam</p>
                <h2 id="canada-project-heading">Level 1 Complex Drone Exam Prep</h2>
              </header>
              <p>Prepare for Canada’s Level 1 Complex theory exam with introductory study guides, free practice questions, and study cards.</p>
              <span className="btn btn-primary editorial-project-action" id="canada-project-action">
                Explore Level 1 Complex <span aria-hidden="true">→</span>
              </span>
            </article>
          </a>
        </div>
      )}
    />
  );
}
