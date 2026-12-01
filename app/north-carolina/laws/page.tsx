import { ncOfficial, NC_CHECKED } from "@/data/nc-resources";
import { ncPaths } from "@/lib/nc-site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "North Carolina Notary Law",
  description: "Find the North Carolina Notary Public Act, administrative rules, and 2026 manual for traditional notary practice.",
  path: ncPaths.laws,
  index: true,
});

export default function Page() {
  return (
    <main className="wrap hero public-learning-page">
      <h1>North Carolina notary law</h1>
      <p>Start with Article 1 for traditional notary requirements. Use the administrative code for agency procedures and the manual to prepare for class.</p>
      <p>Source review recorded on <time dateTime={NC_CHECKED}>{NC_CHECKED}</time>.</p>

      <section className="card">
        <h2>Official sources</h2>
        <ul>
          <li>
            <h3><a href={ncOfficial.statutes}>Chapter 10B, Article 1, Notary Public Act</a></h3>
            <p>The General Assembly’s online text covers commissioning, authorized acts, identification, certificates, and fees. Start with <a href={ncOfficial.courseLaw}>G.S. 10B-8</a> for the course and exam. Check the history below the section you need for amendment citations.</p>
          </li>
          <li>
            <h3><a href={ncOfficial.rules}>Secretary of State Chapter 7 rules, July 2025 (PDF)</a></h3>
            <p>Use this dated compilation to locate the administrative rule for topics such as initial appointment, forms, or discipline. For the latest codified wording and the effective date of an individual rule, check the OAH listing.</p>
          </li>
          <li>
            <h3><a href={ncOfficial.currentRules}>Office of Administrative Hearings, 18 NCAC Chapter 7</a></h3>
            <p>Use the live Notary Public Division listing to find an individual rule and its history note. For example, the <a href="https://www.oah.nc.gov/sos-original-rules/open">OAH filing for 18 NCAC 07B .0101 (PDF)</a> shows a July 1, 2025 amendment date. The <a href="https://www.oah.nc.gov/rules-division/participating-rulemaking-process/about-north-carolina-administrative-code">OAH Administrative Code overview</a> also links to the full code.</p>
          </li>
          <li>
            <h3><a href={ncOfficial.manual}>North Carolina Notary Public Manual, 2026 edition</a></h3>
            <p>Published by the UNC School of Government on <time dateTime="2026-04-07">April 7, 2026</time>, this Secretary of State manual covers traditional and electronic notarization. Use it for course preparation and practical examples.</p>
          </li>
        </ul>
      </section>

      <section>
        <h2>Two rules to look up</h2>
        <ul>
          <li>For a traditional act, check appearance and identification before proceeding. The principal or subscribing witness must be personally known or identified through satisfactory evidence. <a href="https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_10B/GS_10B-20.html">Read G.S. 10B-20(c)</a>.</li>
          <li>The fee ceiling for a traditional acknowledgment, jurat, verification, or proof is $10 per notarized principal signature. Travel reimbursement is addressed separately and requires the principal’s prior written agreement. <a href="https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_10B/GS_10B-31.html">Read G.S. 10B-31</a>.</li>
        </ul>
      </section>

      <section>
        <h2>Study and practice</h2>
        <ul>
          <li><a href={ncPaths.become}>North Carolina application checklist</a></li>
          <li><a href={ncPaths.study}>North Carolina study guide</a></li>
          <li><a href={ncPaths.practice}>North Carolina practice questions and quizzes</a></li>
        </ul>
      </section>
    </main>
  );
}
