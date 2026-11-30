export type LearnerReview = {
  id: string;
  name: string;
  location: string;
  rating: number;
  text: string;
  paraphrased?: boolean;
};

export const learnerReviews: readonly LearnerReview[] = [
  {
    id: "lila-rose",
    name: "Lila Rose",
    location: "Miami, FL",
    rating: 5,
    text: "The practice bank covered state-specific rules, oath procedures and record-keeping rules. The clear explanations helped me understand every notary requirement.",
  },
  {
    id: "karim-el-said",
    name: "Karim El Said",
    location: "Dallas, TX",
    rating: 4,
    text: "The Texas Notary exam is very state-specific, and common sense won’t get you through. This question bank walked me through bond rules, journal requirements and acceptable ID rules perfectly. I felt fully prepared!",
  },
  {
    id: "hannah-bennett",
    name: "Hannah Bennett",
    location: "Chicago, IL",
    rating: 3,
    text: "This study set was a lifesaver for my Illinois Notary Public test. The questions about notarial certificates, prohibited acts and seal rules matched the exam style closely. I would recommend it to anyone getting ready.",
  },
  {
    id: "megan-cole",
    name: "Megan Cole",
    location: "Seattle, WA",
    rating: 4,
    text: "Washington’s notary rules have a lot of unique details, and this resource hit all of them. The practice questions on remote online notarization and ID verification were spot-on.",
  },
  {
    id: "sofia-mendez",
    name: "Sofia Mendez",
    location: "Phoenix, AZ",
    rating: 5,
    text: "I was nervous about the Arizona Notary commission test, but this question bank made all the difference. It covered acknowledgments, jurats and record retention with easy-to-follow explanations. I passed with no stress!",
  },
  {
    id: "travis-hale",
    name: "Travis Hale",
    location: "Denver, CO",
    rating: 4,
    text: "I studied using this platform for my Colorado Notary exam. The questions focused on state laws, notary seal standards and what you cannot notarize. The practice quizzes helped me lock in all the key details.",
  },
  {
    id: "clara-voss",
    name: "Clara Voss",
    location: "San Diego, CA",
    rating: 5,
    text: "California’s Notary exam is tricky and heavily focused on state regulations. This bank gave me tons of practice on journal entries, fees and identification rules. This is exactly what I needed to pass!",
  },
  {
    id: "ethan-ward",
    name: "Ethan Ward",
    location: "Boston, MA",
    rating: 4,
    text: "This question bank helped me study notarial acts, certificate wording and record keeping. Great study tool!",
    paraphrased: true,
  },
];
