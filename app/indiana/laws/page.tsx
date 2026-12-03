import Link from "next/link";
import { inPaths } from "@/lib/in-site";
import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta({ title: "Indiana Notary Laws and Duties", description: "Find Indiana’s statutory and agency references for identifying signers, certificates and seals, conflicts of interest, fees and remote records.", path: inPaths.laws });

const code = "https://iga.in.gov/laws/2026/ic/titles/33";
const sos = "https://www.in.gov/sboa/files/SOS_Indiana-Notary-Public-Update_NEO_2024.pdf";

export default function Page() {
  return <main className="wrap hero">
    <h1>Indiana Notary Laws and Duties</h1>
    <p><a href={`${code}#33-42`}>Indiana Code Article 33-42</a> and <a href="https://iar.iga.in.gov/code/2026/75/7">75 IAC 7</a> are the official statute and rule indexes. The legislature’s viewers require JavaScript.</p>
    <section className="card"><h2>Identifying the signer and recording the act</h2>
      <p>Establish who is appearing before you and which act is requested before you complete the certificate. An acknowledgment confirms that the person signed the record. When taking a verification on oath or affirmation, administer the oath or affirmation before completing the certificate.</p>
      <p><a href={`${code}#33-42-9`}>Performance of notarial acts</a> · <a href={`${code}#33-42-10-2`}>Indiana official seal requirements</a></p>
    </section>
    <section className="card"><h2>Conflicts, blank documents and fees</h2>
      <p>Do not notarize for yourself, your spouse, or a party whose transaction may directly benefit you or your spouse. Complete the certificate as of the actual act, and do not attach a notarization to a blank document.</p>
      <p><a href={`${sos}#page=12`}>Secretary of State examples of prohibited acts</a> · <a href={`${code}#33-42-14`}>Statutory fee limits</a></p>
    </section>
    <section className="card"><h2>Remote acts and records</h2>
      <p>Before accepting a remote request, verify your additional authorization and the applicable identity, audiovisual recording and electronic journal rules. Consult the remote notarial acts chapter for the requirements that apply to the record.</p>
      <p><a href={`${code}#33-42-17`}>Indiana Code Chapter 17</a> · <Link href={inPaths.resources}>Indiana official resources</Link></p>
    </section>
  </main>;
}
