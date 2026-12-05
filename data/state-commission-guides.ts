import type { FreeStateCode } from '@/lib/free-state-catalog';

type CommissionGuide = {
  eligibility: string;
  materials: string;
  filingUrl?: string;
  examSource: string;
  filingSources: string[];
  examSources?: string[];
  afterAssessment: string;
};

export const commissionGuides: Partial<Record<FreeStateCode, CommissionGuide>> = {
  RI: {
    eligibility: 'Check the age, immigration status, English literacy, and Rhode Island residence, employment or practice requirements. Rhode Island attorneys and CPAs in good standing have a separate route.',
    materials: 'Prepare both pages of the application, original signatures, the oath taken before a Rhode Island notary, and the filing fee. Follow the form instructions for proof of any professional exception.',
    filingSources: ['ri-sos-apply', 'ri-application', 'ri-law-15'],
    examSource: 'ri-sos-resources',
    examSources: ['ri-manual', 'ri-standards'],
    afterAssessment: 'Complete the separate two-page commission application and arrange the oath before submitting it. The recommended Knowledge Assessment supports preparation for the application.',
  },
  NM: {
    eligibility: 'Confirm that you are at least 18, reside or work in New Mexico, can read and write English, and meet the Secretary of State’s suitability requirements.',
    materials: 'Gather the course completion certificate, notarized oath and $10,000 bond. For online filing, prepare the required PDFs and the $30 filing fee. The Secretary of State can provide a paper application on request.',
    filingSources: ['nm-initial', 'nm-stamp', 'nm-procedure-rule'],
    examSource: 'nm-training',
    examSources: ['nm-ordinary-provider-specs', 'nm-ron-provider-specs'],
    afterAssessment: 'Save the provider certificate for the application. The bond and notarized oath are separate filing items.',
  },
  VT: {
    eligibility: 'Check that you are at least 18, are a U.S. citizen or permanent legal resident, and reside, work or practice in Vermont. Review the profession-specific exemptions before filing.',
    materials: 'Have the notarized oath, the applicable jurisprudence answer sheet and the filing fee ready for OPR Online Services. Check the application instructions for any fee or examination exemption.',
    filingSources: ['vt-application', 'vt-rules', 'vt-5341'],
    examSource: 'vt-exam',
    examSources: ['vt-rules'],
    afterAssessment: 'Keep the completed answer sheet for the OPR upload. Submit it with the application and the separately notarized oath if the examination applies to you.',
  },
  MD: {
    eligibility: 'Read the Secretary of State’s eligibility rules and check whether your Maryland residence or employment qualifies you for the appointment.',
    materials: 'Collect your identification, any required address documentation, legislative district information, three references, and both provider certificates.',
    filingSources: ['md-new', 'md-eligibility', 'md-faq'],
    examSource: 'md-providers',
    examSources: ['md-comar-exam-standards', 'md-comar-provider'],
    afterAssessment: 'Save the course completion certificate and the separate Certificate of Passing. The initial online application asks for both.',
  },
  WI: {
    eligibility: 'Use DFI’s four-year commissioning instructions to check the requirements that apply to your application.',
    materials: 'Prepare the exam certificate, the oath, the $500 surety bond, and samples of your seal and signature for the DFI filing.',
    filingSources: ['wi-file', 'wi-ch1'],
    examSource: 'wi-exam',
    examSources: ['wi-intro', 'wi-handbook'],
    afterAssessment: 'Download the passing certificate immediately. DFI’s instructions say the exam system cannot regenerate it. Keep the certificate for the four-year application.',
  },
  OH: {
    eligibility: 'Check the Secretary of State’s qualifications and whether the attorney route changes the required background check or assessment.',
    materials: 'Gather the BCI report where required, a signature sample, and the approved provider’s course and test completion evidence for online filing.',
    filingUrl: 'https://www.ohiosos.gov/notary/become-a-notary-in-ohio/application-process',
    filingSources: ['oh-qualifications', 'oh-process'],
    examSource: 'oh-education',
    examSources: ['oh-course-rules'],
    afterAssessment: 'Keep the approved provider’s completion evidence for the online application. The application and later oath are separate from the provider test.',
  },
  OR: {
    eligibility: 'Check the Secretary of State’s commissioning qualifications before taking the Notary Basics course.',
    materials: 'Have your education number for the state’s exam and application workflow. After the state sends the oath, have it notarized and return it with the processing fee as directed.',
    filingSources: ['or-application', 'or-qualifications'],
    examSource: 'or-application',
    examSources: ['or-exam-format', 'or-guide'],
    afterAssessment: 'Follow the state’s exam and application workflow after passing. Watch for the emailed oath and follow the return and payment instructions on the application guide.',
  },
  IL: {
    eligibility: 'Check which filing route applies to you. Illinois residents normally file online, with a hardship paper option. Qualifying nonresidents use the separate paper application.',
    materials: 'Prepare your identification, provider course completion certificate, and signed bond and oath documents for the appropriate filing route.',
    filingSources: ['il-apply', 'il-services'],
    examSource: 'il-services',
    examSources: ['il-2025', 'il-handbook'],
    afterAssessment: 'Keep the provider’s course completion certificate for your application. Check the filing deadline and resident or nonresident instructions before submitting.',
  },
  NJ: {
    eligibility: 'Check the official residence or employment and practice rules. The exam portal directs attorneys to the separate registration step.',
    materials: 'Prepare the legislative endorsement and application payment for online registration. Keep the commission documents for the later county-clerk oath.',
    filingUrl: 'https://www.njportal.com/DOR/Notary',
    filingSources: ['nj-manual', 'nj-enacted-education'],
    examSource: 'nj-portal',
    examSources: ['nj-manual', 'nj-enacted-education'],
    afterAssessment: 'After passing, continue to the separate registration application. Follow the county-clerk oath instructions after the commission is issued.',
  },
  UT: {
    eligibility: 'Check the state qualifications, including the Utah residence or qualifying employment route, before starting the application.',
    materials: 'Complete the background-check step, then prepare the signed $5,000 bond matching your application name and the notarized oath for upload.',
    filingSources: ['ut-process', 'ut-faq'],
    examSource: 'ut-process',
    examSources: ['ut-guide', 'ut-journal-2026'],
    afterAssessment: 'Pay the state charge to obtain your result. Follow the background-check instructions and continue to the bond and oath uploads in the application.',
  },
  WY: {
    eligibility: 'Check the residence, employment or practice qualifications, or any applicable military-family route in the current state form.',
    materials: 'Use the current paper form. Include the required examination section or approved provider certificate, the notarized application and oath, and the filing fee.',
    filingSources: ['wy-application', 'wy-home'],
    examSource: 'wy-application',
    examSources: ['wy-education', 'wy-rules'],
    afterAssessment: 'Leave the completed examination section in your application or attach the approved provider certificate where the form directs. Then complete the signature, oath and delivery steps.',
  },
  NV: {
    eligibility: 'Check the Nevada eligibility route for your residence or qualifying Nevada employment or business. Adjoining-state applicants have additional filing requirements.',
    materials: 'Gather the county filing certificate for your bond and oath, training and examination evidence, and the state filing fee before submitting through SilverFlume.',
    filingUrl: 'https://nvsos.gov/index.aspx?page=165',
    filingSources: ['nv-nrs', 'nv-nac'],
    examSource: 'nv-training',
    examSources: ['nv-nrs'],
    afterAssessment: 'Save your training and examination evidence. File the bond and oath with the appropriate county clerk before the state filing in SilverFlume.',
  },
  NE: {
    eligibility: 'Check the minimum age of 19 and the Nebraska residence or qualifying bordering-state employment or business rules.',
    materials: 'Save the exam certificate PDF, obtain the $15,000 bond and take the oath before filing the online application and paying the state fee.',
    filingSources: ['ne-initial', 'ne-age', 'ne-hub'],
    examSource: 'ne-initial',
    examSources: ['ne-faq'],
    afterAssessment: 'Save the passing certificate PDF for the online filing. Complete the bond and oath steps while the certificate is valid.',
  },
  ME: {
    eligibility: 'Check Maine’s commissioning qualifications, including the employment or business route for an out-of-state resident.',
    materials: 'Use the current first-commission paper application with its examination section and the $50 fee. After appointment, retain the certificate of qualification for the Dedimus Justice oath and return.',
    filingSources: ['me-apply', 'me-commission'],
    examSource: 'me-apply',
    examSources: ['me-exam', 'me-renew'],
    afterAssessment: 'Include the completed test section with the first-commission application. Follow the oath and certificate-return instructions after appointment.',
  },
  MO: {
    eligibility: 'Check the resident and nonresident qualifications. A qualifying nonresident uses the Missouri commission in the course of Missouri employment.',
    materials: 'Prepare the correct application and completion evidence. For the later county-clerk appointment, gather the commission letter, bond, photo ID and required fee.',
    filingSources: ['mo-start', 'mo-eligibility', 'mo-renew'],
    examSource: 'mo-start',
    examSources: ['mo-exam', 'mo-written'],
    afterAssessment: 'Submit the resident or nonresident application with the applicable completion evidence. Arrange the bond and county-clerk qualification after state approval.',
  },
};

export const notarialDutyTopics: Partial<Record<FreeStateCode, string[]>> = {
  NJ: ['conflicts', 'identity', 'record-ownership', 'records-exception', 'technology-notice', 'copy-comparison'],
  OR: ['certificates', 'records', 'remote'],
  MO: ['journals', 'prohibited-acts', 'seals-fees', 'electronic-ron'],
  OH: ['oath', 'copy-limits', 'incomplete-records', 'ordinary-fees', 'representative-capacity', 'remote-authorization'],
  NM: ['stamp-content', 'stamp-registration', 'retention', 'oath', 'copy-limits', 'separate-authorization', 'lost-journal'],
  ME: ['identification', 'copy-certification', 'journals', 'prohibited-acts', 'electronic-ron'],
  IL: ['identification', 'jurats', 'journals', 'prohibited-acts', 'electronic-ron'],
  WI: ['supplies', 'acts', 'maintenance', 'remote'],
  RI: ['identity', 'acts', 'certificates', 'copies', 'tools-fees', 'conduct', 'records', 'access', 'digital'],
  AR: ['identification', 'journals', 'seals-fees', 'copy-certification', 'prohibited-acts', 'electronic-ron'],
  CO: ['identification', 'acknowledgments', 'journals', 'seals-fees', 'electronic-ron'],
  TX: ['appearance', 'acknowledgments', 'oaths', 'records', 'seals', 'fees', 'ethics', 'online'],
};

export function assessmentGuideTitle(code: FreeStateCode, state: string) {
  if (code === 'RI') return 'Rhode Island Notary Knowledge Assessment Guide';
  if (code === 'VT') return 'Vermont Notary Jurisprudence Exam Guide';
  return `${state} Notary Exam and Training Guide`;
}
