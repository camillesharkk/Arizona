import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { freeStatePaths } from "@/lib/free-state-catalog";
import { pageMeta } from "@/lib/seo";

const paths = freeStatePaths("montana");
const sosApplication = "https://sosmt.gov/notary/applying-for-a-commission-new-%20%20%20%20%20and-renewal/";
const sosExam = "https://sosmt.gov/notary/montana-notary-exam/";
const sosAcademy = "https://sosmt.gov/notary/academy/";
const sosHandbook = "https://sosmt.gov/notary/notary-handbook/";
const sosTools = "https://sosmt.gov/notary/bonds-stamps-and-journals-tools-of-the-trade/";
const sosRules = "https://sosmt.gov/notary/montana-notary-statutes-and-administrative-rules/";
const rules = "https://mca.legmt.gov/bills/mca/title_0010/chapter_0050/part_0060";
const section = (id: string) => `${rules}/section_${id}/0010-0050-0060-${id}.html`;
const verifiedOn = "2026-12-02";
const guides = {
  "become-a-notary": {
    path: paths.become,
    heading: "How to Become a Notary in Montana",
    title: "How to Become a Notary in Montana | Requirements & Application",
    description: "Check Montana notary eligibility, complete training and the exam, prepare your bond and oath, and file a new or renewal commission application.",
  },
  "exam-guide": {
    path: paths.examGuide,
    heading: "Montana Notary Exam Guide",
    title: "Montana Notary Exam Guide | Requirements, Topics & Practice",
    description: "Find Montana’s official notary exam, review the published passing and retake rules, and work through original examples and a free Quick 10.",
  },
};

export type MontanaGuide = keyof typeof guides;

export function montanaGuideMetadata(guide: MontanaGuide, index: boolean) {
  return pageMeta({ ...guides[guide], index });
}

export function MontanaNotaryGuides({ guide }: { guide: MontanaGuide }) {
  const { heading, path } = guides[guide];
  return <main className="wrap hero">
    <Breadcrumb items={[{ name: "Home", path: "/" }, { name: "Montana", path: paths.home }, { name: heading, path }]} />
    <h1>{heading}</h1>
    {guide === "become-a-notary" ? <ApplicationGuide /> : <ExamGuide />}
    <p className="notice">Official sources checked <time dateTime={verifiedOn}>December 2, 2026</time>.</p>
  </main>;
}

function ApplicationGuide() {
  return <>
    <p className="lede">Start with eligibility, then gather the certificates, bond and oath you need to file with the Montana Secretary of State.</p>
    <p className="tool-row">
      <a className="btn btn-primary" href="https://biz.sosmt.gov/">Open the official filing portal</a>
      <Link href={paths.examGuide}>Montana notary exam guide</Link>
    </p>
    <div className="grid">
      <section className="card">
        <h2>Check your eligibility</h2>
        <p>Applicants must be at least 18, be U.S. citizens or permanent legal residents, and be able to read and write English. Check the grounds for denial before you pay for training or a bond.</p>
        <p>Montana residency is one qualifying connection. Other statutory routes include a qualifying Montana business or employment, a current Montana professional license, or being the spouse or legal dependent of military personnel assigned to active duty in Montana. Check the exact conditions for the route that applies to you.</p>
        <p><a href={section("0190")}>MCA § 1-5-619(1)–(2)</a> · <a href={section("0210")}>MCA § 1-5-621 grounds for denial</a></p>
      </section>
      <section className="card">
        <h2>First-time application checklist</h2>
        <ol>
          <li><strong>Save your training certificate.</strong> Complete at least four hours of approved education within the 12 months before applying. <a href={sosAcademy}>Montana Notary Academy</a> · <a href={section("0200")}>MCA § 1-5-620(3)(a)</a></li>
          <li><strong>Save the exam certificate.</strong> Pass the official exam within the six months before filing. Keep an electronic copy to upload. <Link href={paths.examGuide}>How to prepare for the Montana exam</Link> · <a href={sosRules}>ARM 44.15.101(4)(a)</a></li>
          <li><strong>Prepare the $25,000 bond and oath.</strong> Use the state’s standardized bond form. Sign as the principal, then sign again before another notary for the statement and oath. Use the same official name and signature on the required documents. <a href={sosTools}>SOS bond instructions</a> · <a href={section("0190")}>MCA § 1-5-619(4)(c)–(d)</a></li>
          <li><strong>Upload your documents and pay the filing fee.</strong> Select the new commission application in the state portal. Upload your training and exam certificates, completed bond with oath, and any supporting records the application requires. The nonrefundable state filing fee is $25. <a href={sosApplication}>SOS application instructions and payment options</a></li>
        </ol>
      </section>
      <section className="card">
        <h2>Plan your filing date</h2>
        <p>For a dated first-time bond, file within 30 days before or after its effective date. When renewing, check the filing window around your current commission’s expiration. The fee and filing date do not establish when approval will arrive. Wait for your commission to be effective and make sure a valid bond or equivalent assurance is on file before acting as a notary.</p>
        <p><a href={section("0190")}>MCA § 1-5-619(4)(d), (4)(f) and (5)</a> · <a href={sosTools}>SOS bond timing</a></p>
      </section>
      <section className="card">
        <h2>Prepare your stamp and journal</h2>
        <p>After receiving your commission certificate, use it to order the required Montana stamp. Check that the commissioned name, residence and expiration date agree with the certificate. Prepare a tamper-proof paper or tamper-evident electronic journal before your first act.</p>
        <p><a href={sosTools}>SOS stamp specifications and journal options</a> · <a href={section("0160")}>MCA § 1-5-616</a> · <a href={section("0180")}>MCA § 1-5-618</a></p>
      </section>
      <section className="card">
        <h2>Renew an existing commission</h2>
        <p>A commission lasts four years. For renewal, use approved continuing education of at least four hours within the preceding 12 months, or at least two hours in each of the preceding three years. You still need a passing exam certificate, a new bond and oath, and the renewal filing. If your commission has expired, pause notarizations until your renewed commission is effective.</p>
        <p><a href={section("0190")}>MCA § 1-5-619(4)–(5)</a> · <a href={section("0200")}>MCA § 1-5-620(3)(b)</a> · <a href={sosApplication}>SOS renewal instructions</a></p>
      </section>
    </div>
    <p className="tool-row">
      <Link href={paths.examGuide}>Study for the Montana notary exam</Link>
      <Link href={`${paths.practice}?mode=quick`}>Start free Montana Quick 10</Link>
    </p>
  </>;
}

function ExamGuide() {
  return <>
    <p className="lede">Read the official exam rules, practice looking up Montana notarial procedures, and test your understanding with original scenarios.</p>
    <p className="tool-row">
      <Link className="btn btn-primary" href={`${paths.practice}?mode=quick`}>Start free Montana Quick 10</Link>
      <a className="btn btn-ghost" href={sosExam}>Open the official Montana exam</a>
    </p>
    <div className="grid">
      <section className="card">
        <h2>Official Montana notary exam</h2>
        <p>New and renewing applicants must pass the exam before they apply. The test linked from the Secretary of State’s exam page lists 30 questions. Montana’s administrative rule requires 80% to pass. If you do not pass in three attempts, wait three months before trying again. Pass within the six months before application and save the certificate.</p>
        <p><a href={sosExam}>SOS exam entry</a> · <a href={sosRules}>ARM 44.15.101(4)(a)</a> · <a href={section("0200")}>MCA § 1-5-620(1)</a></p>
        <p>Quick 10 and the examples below are original Notary Exam Prep exercises. Use the state’s exam page to take the official assessment.</p>
      </section>
      <section className="card">
        <h2>Build a study plan</h2>
        <ol>
          <li>Start with an approved course in the <a href={sosAcademy}>Montana Notary Academy</a>. The state’s course of study covers notarial laws, procedures, rules and ethics. <a href={section("0200")}>MCA § 1-5-620(2)</a></li>
          <li>Use the <a href={sosHandbook}>state handbook</a> to review acknowledgments, verifications on oath or affirmation, signature witnessing and certificates. Look up the requirements for each act under <a href={section("0030")}>MCA § 1-5-603</a> and compare the <a href={section("0100")}>short forms in § 1-5-610</a>.</li>
          <li>Practice reading a scenario in order. Identify the requested act, check how the signer appears and proves identity, then find the certificate and journal requirements. Review <a href={section("0090")}>§ 1-5-609 on certificates</a> and <a href={section("0180")}>§ 1-5-618 on journals</a>.</li>
          <li>Take a <Link href={`${paths.practice}?mode=quick`}>free Quick 10</Link> and revisit the cited rule for each miss. Use <Link href={paths.studyCards}>Montana Study Cards</Link> to review concepts before trying another set.</li>
        </ol>
      </section>
      <section className="card">
        <h2>Common mistakes and worked examples</h2>
        <h3>A friend delivers a signed acknowledgment</h3>
        <p>The friend brings the document and a copy of the signer’s ID. Can you take the absent signer’s acknowledgment?</p>
        <details className="explain">
          <summary>Show answer and explanation</summary>
          <p><strong>Answer:</strong> No. The signer must appear and make the acknowledgment. A friend delivering a document cannot make the acknowledgment for that signer.</p>
          <p><a href={section("0030")}>MCA § 1-5-603(1) and (9)(a)</a></p>
        </details>
        <h3>A driver’s license expired two years ago</h3>
        <p>For an in-person act, the signer shows a driver’s license that expired two years ago. Does the expiration alone rule it out?</p>
        <details className="explain">
          <summary>Show answer and explanation</summary>
          <p><strong>Answer:</strong> No. Montana allows a driver’s license that expired no more than three years before the act as evidence of identity. The notary still has to determine the signer’s identity and can ask for additional evidence if needed.</p>
          <p><a href={section("0030")}>MCA § 1-5-603(12)(b)(i)(A) and (14)</a></p>
        </details>
      </section>
    </div>
    <p>When you pass, save the certificate for filing. The <Link href={paths.become}>Montana commission application guide</Link> covers eligibility, documents and the official filing portal.</p>
  </>;
}
