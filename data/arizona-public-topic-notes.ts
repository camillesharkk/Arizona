import type { TopicId } from "@/lib/types";

// Public rule summaries checked against the linked Arizona Legislature text on December 1, 2026.
export const arizonaTopicNotes: Record<TopicId, { paragraphs: string[]; sources: { label: string; href: string }[] }> = {
  commission: {
    paragraphs: ["Arizona’s Secretary of State issues a four-year commission to an applicant who meets the statutory requirements. Review the application and renewal requirements before relying on a current or expired commission."],
    sources: [{ label: "A.R.S. § 41-269, commission and qualifications", href: "https://www.azleg.gov/ars/41/00269.htm" }],
  },
  identification: {
    paragraphs: ["Identify the person who appears before you. Arizona distinguishes personal knowledge from satisfactory evidence, which can include an eligible credential or, under the statutory conditions, the sworn or affirmed verification of a credible witness."],
    sources: [{ label: "A.R.S. § 41-255, identification", href: "https://www.azleg.gov/ars/41/00255.htm" }],
  },
  acknowledgments: {
    paragraphs: ["An acknowledgment is the signer’s declaration that they signed the record for its stated purpose. A representative signer also acknowledges their authority to act for the person or entity named in the record."],
    sources: [{ label: "A.R.S. § 41-251(1), acknowledgment", href: "https://www.azleg.gov/ars/41/00251.htm" }],
  },
  jurats: {
    paragraphs: ["A verification on oath or affirmation concerns the truth of a statement in the record. The signer makes the declaration on oath or affirmation before the notarial officer, and Arizona’s short-form certificate records that the statement was signed and sworn to or affirmed."],
    sources: [
      { label: "A.R.S. § 41-251(16), verification on oath or affirmation", href: "https://www.azleg.gov/ars/41/00251.htm" },
      { label: "A.R.S. § 41-265(3), short-form certificate", href: "https://www.azleg.gov/ars/41/00265.htm" },
    ],
  },
  journals: {
    paragraphs: ["The statute calls for a paper journal for acts on tangible records and allows paper or electronic journals for acts on electronic records. Start with the required entry fields, then check the exceptions for signers you personally know and the separate rules for confidential records."],
    sources: [{ label: "A.R.S. § 41-319(A), (B) and (E), journals", href: "https://www.azleg.gov/ars/41/00319.htm" }],
  },
  "seals-fees": {
    paragraphs: ["An Arizona notary public affixes an official stamp to the certificate for a notarial act on a tangible record. For fee limits, use the state’s fee schedule and look up the rate for the particular act."],
    sources: [
      { label: "A.R.S. § 41-264(B), certificates and stamps", href: "https://www.azleg.gov/ars/41/00264.htm" },
      { label: "A.A.C. R2-12-1102, notarial fees", href: "https://apps.azsos.gov/public_services/Title_02/2-12.pdf" },
    ],
  },
  "prohibited-acts": {
    paragraphs: ["An Arizona notarial officer may not act on a record if the officer or their spouse is a party to it or has a direct beneficial interest in it. The statute makes an act that violates this restriction voidable."],
    sources: [{ label: "A.R.S. § 41-252(B), conflicts", href: "https://www.azleg.gov/ars/41/00252.htm" }],
  },
  "new-laws": {
    paragraphs: ["Check which law was effective on the act date. The 2026 changes to deed and power-of-attorney thumbprints took effect September 12, 2026. Use the enacted text to distinguish covered records from the specific exceptions, including the exception for a trustee’s deed resulting from foreclosure."],
    sources: [
      { label: "Laws 2026, chapter 31, § 6", href: "https://www.azleg.gov/legtext/57Leg/2R/laws/0031.pdf#page=5" },
      { label: "Arizona Legislature, General Effective Dates", href: "https://www.azleg.gov/general-effective-dates/" },
    ],
  },
  "copy-certification": {
    paragraphs: [
      "Copy certification concerns whether a copy faithfully reproduces the record or item. The officer must determine that the copy is complete and accurate.",
      "Arizona generally bars a notarial officer from certifying a copy of an Arizona public record. Obtain certified copies of those records from the issuing office. Section 41-319 separately requires a notary public to furnish a certified copy of a public journal record on a qualifying request.",
      "The short-form copy certificate identifies the document and certifies that the copy is true and correct. Use the copy certificate for that act.",
      "For example, a requester brings a complete private record and a photocopy missing the final page. The officer cannot certify that copy as complete. Compare a complete replacement with the record before signing a certificate. For an Arizona public record, refer the requester to its issuing office even if the photocopy is accurate.",
      "A request for a public entry in your notary journal is handled separately. Ask for a written request identifying the month and year of the act, the name of the person whose signature was notarized and the type of record or transaction. Follow the journal statute’s confidentiality rules.",
    ],
    sources: [
      { label: "A.R.S. § 41-253(D), copy certification and public records", href: "https://www.azleg.gov/ars/41/00253.htm" },
      { label: "A.R.S. § 41-319(A) and (F), public journal records", href: "https://www.azleg.gov/ars/41/00319.htm" },
      { label: "A.R.S. § 41-265(5), short-form copy certificate", href: "https://www.azleg.gov/ars/41/00265.htm" },
    ],
  },
  "electronic-ron": {
    paragraphs: ["An Arizona notary who performs a remote online notarization under § 41-263 must be in Arizona. The act requires an authorized method of establishing identity, confirmation that the record is the same record, and an audiovisual recording. Notify the Secretary of State before performing the first remote act."],
    sources: [{ label: "A.R.S. § 41-263(B) and (F), remotely located individuals", href: "https://www.azleg.gov/ars/41/00263.htm" }],
  },
};
