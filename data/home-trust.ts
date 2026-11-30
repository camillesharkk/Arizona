export const homeWebsiteRating = {
  value: 4.6,
  source: "owner_provided",
  maintainedOn: "2026-11-30",
} as const;

export const homeTrustMetrics = [
  ["6 years", "Focused on exam preparation"],
  ["200+", "Practice questions per state"],
  ["100+", "Social media study guides collected"],
  ["3,000+", "People helped"],
] as const;

export const homeTrustEvidence = [
  {
    title: "Check the source",
    text: "Open official state materials to check the rules behind an answer.",
    label: "See a sample explanation",
    href: "/new-york/practice/#sample-ny-008",
  },
  {
    title: "Study for your state",
    text: "Focus on the requirements and topics for your state.",
    label: "Choose your state",
    href: "#state-selection",
  },
  {
    title: "Learn from every mistake",
    text: "Review explanations and revisit the topics you missed.",
    label: "Try free practice",
    href: "#state-selection",
  },
] as const;
