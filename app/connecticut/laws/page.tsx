import { CT_CHECKED_ON, ctExam, ctPaths, ctSources } from '@/lib/ct-site';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta({
  title: 'Connecticut Notary Rules and Current Sources',
  description: 'Find Connecticut notary statutes, the current state manual, licensing instructions, and the July 2026 fee amendment.',
  path: ctPaths.laws,
  index: true,
});

export default function Page() {
  return (
    <main className="wrap hero public-learning-page">
      <h1>Connecticut Rules and Current Sources</h1>
      <p>Find the state law for a notarial act, the manual for examples, and the licensing instructions for your commission.</p>
      <p>Source review recorded on <time dateTime={CT_CHECKED_ON}>{CT_CHECKED_ON}</time>.</p>

      <section>
        <h2>Official sources</h2>
        <ul>
          <li>
            <h3><a href={ctSources.statutes}>Connecticut General Statutes, Chapter 33</a></h3>
            <p>Sections 3-94a through 3-95b cover notarial acts, appointment, seals, fees, and remote notarization. Start here for the legal authority or limits of an act. Read the online chapter alongside the fee amendment below.</p>
          </li>
          <li>
            <h3><a href={ctSources.feeAct}>Public Act 26-81, Section 13 (PDF)</a></h3>
            <p>Check this amendment to C.G.S. § 3-95 before quoting a notarial fee. Effective <time dateTime="2026-07-01">July 1, 2026</time>, the ceiling is $10 per act, plus mileage capped at the IRS business standard mileage rate. See also section 5.8 of the state manual.</p>
          </li>
          <li>
            <h3><a href={ctSources.manual}>Connecticut Notary Public Manual, {ctExam.manualVersion} (PDF)</a></h3>
            <p>Use chapter 4 for procedures and sample certificates, including acknowledgments in section 4.2 and the sample jurat in section 4.9. The Secretary of the State also directs first-time applicants to the manual for the application exam.</p>
          </li>
          <li>
            <h3><a href={ctSources.licensing}>Secretary of the State licensing instructions</a></h3>
            <p>Use the live licensing page for first applications, renewals, name or address changes, and instructions for recording the oath and appointment certificate. It also posts the July 2026 fee update.</p>
          </li>
        </ul>
      </section>

      <section>
        <h2>Study and practice</h2>
        <ul>
          <li><a href={ctPaths.become}>First application checklist</a></li>
          <li><a href={ctPaths.study}>Connecticut study guide</a></li>
          <li><a href={`${ctPaths.practice}?mode=quick`}>Practice with the Connecticut handbook</a></li>
        </ul>
      </section>
    </main>
  );
}
