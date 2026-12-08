import Link from "next/link";
import { canadaDroneExam as exam, canadaDroneHomePath } from "@/lib/learning-projects";
import { pageMeta } from "@/lib/seo";

import { canadaDroneOffer } from "@/lib/canada-drone-offer";

export const metadata = pageMeta({
  title: "Level 1 Complex Full-Access Plan",
  description: "See the Canadian-dollar price and terms for the Reka Level 1 Complex prep plan and try the free preview.",
  path: exam.paths.pricing,
  index: false,
});

export default function Pricing() {
  const offer = canadaDroneOffer;
  return <main className="wrap hero">
    <h1>Level 1 Complex full-access plan</h1>
    <p className="lede">The free preview is available. Full-access purchases are closed.</p>
    <section className="card">
      <h2>{offer.currency + " $" + (offer.amountMinor / 100).toFixed(2)}</h2>
      <p>{offer.accessDays} days of continuous access starting when confirmed payment activates access. One-time payment with no automatic renewal.</p>
      <ul>
        <li>The full plan will include this project’s complete prep content and paid study features.</li>
        <li>Saved learning records stay available after access expires. Buying access again lets you continue.</li>
      </ul>
      <Link className="btn btn-primary" href={exam.paths.practice}>Try the free questions</Link>
    </section>
  </main>;
}
