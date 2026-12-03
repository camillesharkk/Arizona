import { officialExam } from "./exam-config";

export const arizonaHomeFaq = [
  {
    question: "What’s on the Arizona notary exam, and how do I register?",
    answer:
      "The exam has 45 questions, lasts 60 minutes, and requires a score of 80% to pass. It covers the Arizona Notary Public Reference Manual, which is available inside the exam. Register through Pearson VUE to test online or at a test center. The exam costs $35 per attempt.",
    links: [
      {
        label: "Pearson VUE — Arizona Notary Exam",
        href: officialExam.bookingUrl,
      },
    ],
  },
  {
    question: "What is an Arizona notary bond, and where can I get one?",
    answer:
      "Arizona requires a $5,000 surety bond. You can buy it through a surety or insurance agency that offers Arizona notary bonds. The $5,000 is the bond amount. Your premium is the price you pay, and it varies by provider.",
    links: [
      {
        label: "Arizona New Notary Instructions",
        href: "https://azsos.gov/business/notary-public/new-notary",
      },
    ],
  },
  {
    question:
      "Where can I read or download the Arizona Notary Public Reference Manual?",
    answer:
      "Download the official manual from the Arizona Secretary of State. It explains how to identify signers, keep journal records, and carry out common notarial acts.",
    links: [
      {
        label: "Download the Official Manual",
        href: "https://azsos.gov/sites/default/files/docs/Notary-Manual-Oct-2026.pdf",
      },
    ],
  },
  {
    question: "Where can I take an Arizona notary practice test?",
    answer:
      "Choose Quick 10 for a short knowledge check, Topic Practice to work on one area, or Full 45 for a complete practice session. Each Full 45 draws 45 distinct questions from our 203-question bank.",
    links: [
      {
        label: "Arizona Notary Practice Test",
        href: "/arizona-notary-practice-test/",
      },
    ],
  },
  {
    question: "How do I renew my Arizona notary commission?",
    answer:
      "You can start up to two months before your commission expires. Pass the exam, obtain a new bond, and follow the Secretary of State’s filing instructions. Complete the renewal form online, then print and sign it for filing with the required documents and fee.",
    links: [
      {
        label: "Official Renewal Instructions",
        href: "https://azsos.gov/business/notary-public/existing-notaries",
      },
      {
        label: "Renewal Form",
        href: "https://apps.azsos.gov/apps/notary/application/",
      },
    ],
  },
  {
    question: "Where can I find an Arizona notary exam study guide?",
    answer:
      "Our Arizona study guide explains the rules with examples. Start with identification, personal appearance, journals, and the different notarial acts. Then use Quick 10 to see which topics you need to review.",
    links: [
      {
        label: "Arizona Notary Study Guide",
        href: "/arizona-notary-study-guide/",
      },
    ],
  },
  {
    question: "Is there a free Arizona notary practice test?",
    answer:
      "Yes. Quick 10 and free Topic Practice use our 60 free questions. You can also try one free Full 45 in this browser before signing in. That session can include Pro questions.",
    links: [
      {
        label: "Start Free Quick 10",
        href: "/arizona-notary-practice-test/?mode=quick&start=1",
      },
    ],
  },
  {
    question: "Where can I find the 2026 Arizona notary manual?",
    answer:
      "Use the 2026 reference manual linked by the Arizona Secretary of State. Check the revision date when you download it, since the state may update the manual during the year.",
    links: [
      {
        label: "Current Official Manual",
        href: "https://azsos.gov/media/143",
      },
    ],
  },
  {
    question: "How do I look up an Arizona notary?",
    answer:
      "Use the Secretary of State’s Notary Search to find a notary by county or ZIP code or check whether a specific notary is active. You can also search for electronic or remote online notaries.",
    links: [
      {
        label: "Official Arizona Notary Search",
        href: "https://apps.azsos.gov/apps/notary/search/Default.aspx",
      },
    ],
  },
  {
    question: "How much does it cost to become a notary in Arizona?",
    answer:
      "The standard state filing fee is $43, and the exam costs $35 per attempt. That’s $78 in exam and filing fees if you pass on your first attempt. Budget separately for the bond premium, stamp, and journal.",
    links: [
      {
        label: "Official Arizona Fees and Filing Instructions",
        href: "https://azsos.gov/business/notary-public/notary-resources",
      },
    ],
  },
  {
    question: "How much does a notary make in Arizona?",
    answer:
      "Income depends on how many notarizations you perform, what you charge, and your expenses. Arizona’s official manual lists a maximum of $10 per notary public signature for standard notarizations. To estimate gross revenue, multiply your typical fee by the number of paid notarizations you expect.",
    links: [
      {
        label: "Official Notary Fee Schedule",
        href: "https://azsos.gov/sites/default/files/docs/Notary-Manual-Oct-2026.pdf#page=53",
      },
    ],
  },
  {
    question: "How long does it take to become a notary in Arizona?",
    answer:
      "The Secretary of State lists about four weeks to process the application. Add time to prepare for and schedule the exam, get your bond, and submit your paperwork.",
    links: [
      {
        label: "Official Arizona Filing and Processing Information",
        href: "https://azsos.gov/business/notary-public/notary-resources",
      },
    ],
  },
] as const;
