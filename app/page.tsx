import Link from "next/link";
import { Suspense } from "react";
import { NotaryHome } from "@/components/NotaryHome";
import { StatePicker } from "@/components/StatePicker";
import { brandTagline } from "@/lib/brand";
import { canadaDroneExam, canadaPublicContentEnabled, globalCatalogEnabled, notaryHomePath } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";
import { getSession } from "@/lib/session";
import "./national-home.css";
import "./editorial-home.css";
import "./learner-reviews.css";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return pageMeta(globalCatalogEnabled() ? {
    title: "Learning and Exam Practice",
    description: canadaPublicContentEnabled()
      ? "Choose a Reka study project, from U.S. Notary practice to the Canadian Drone Level 1 Complex preview."
      : "Find study guides and practice resources for your next exam.",
    path: "/",
  } : {
    title: "Notary Practice Tests by State",
    description: "Prepare for your state's notary public exam with practice questions, answer explanations and state-specific study guides.",
    path: "/",
  });
}

async function ContinueLearning() {
  const session = await getSession().catch(() => null);
  return session ? <p><Link href="/dashboard/" prefetch={false}>Continue my Notary study</Link></p> : null;
}

export default function Page() {
  if (!globalCatalogEnabled()) return <NotaryHome />;

  return <main className="wrap hero">
    <p className="kicker">{brandTagline}</p>
    <h1 id="home-title">Choose what to learn</h1>
    <p className="lede">Find focused study guides and practice for your next exam.</p>
    <div className="grid grid-2">
      <section className="card">
        <h2>U.S. Notary Exam Prep</h2>
        <p>Find your state’s study guide and practice questions.</p>
        <Link className="btn btn-primary" href={notaryHomePath}>Explore U.S. Notary</Link>
      </section>
      {canadaPublicContentEnabled() && <section className="card">
        <h2>{canadaDroneExam.title}</h2>
        <p>Check the exam requirements and explore the English-language theory preview.</p>
        <Link className="btn btn-ghost" href={canadaDroneExam.paths.home}>Explore the Canada drone preview</Link>
      </section>}
    </div>
    <Suspense fallback={null}><ContinueLearning /></Suspense>
    <section className="grid" aria-labelledby="state-selection-heading">
      <h2 id="state-selection-heading">Choose a U.S. state</h2>
      <StatePicker indianaPreview={process.env.VERCEL_ENV !== "production" && process.env.STATE_PREVIEW === "1"} />
    </section>
    <nav className="row" aria-label="U.S. Notary resources">
      <Link id="plans" href={notaryHomePath + "#plans"}>Notary Pro plans</Link>
      <Link id="community" href={notaryHomePath + "#community"}>Notary Community Insights</Link>
      <Link id="faq" href={notaryHomePath + "#faq"}>Notary FAQ</Link>
      <Link id="contact" href="/contact/">Contact Reka</Link>
    </nav>
  </main>;
}
