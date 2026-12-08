export const notaryHomePath = "/us/notary/";
export const canadaDroneHomePath = "/canada/drone/";
const droneRoot = canadaDroneHomePath + "level-1-complex/";

export const canadaDroneExam = {
  id: "canada-drone-level-1-complex",
  country: "CA",
  jurisdiction: "canada",
  category: "drone",
  level: "level-1-complex",
  language: "en",
  contentVersion: "1-preview",
  status: "public-preview",
  title: "Canada Drone Level 1 Complex",
  questions: 50,
  minutes: 90,
  passPercent: 80,
  paths: {
    home: droneRoot,
    requirements: droneRoot + "requirements/",
    guide: droneRoot + "study-guide/",
    practice: droneRoot + "practice/",
    resources: droneRoot + "resources/",
    cards: droneRoot + "study-cards/",
    daily: droneRoot + "daily-study/",
    review: droneRoot + "review/",
    progress: droneRoot + "progress/",
    community: droneRoot + "community-insights/",
    mock: droneRoot + "mock-exam/",
    pricing: droneRoot + "pricing/",
  },
} as const;

export function isCanadaDronePath(pathname: string) {
  return pathname === canadaDroneHomePath.slice(0, -1) || pathname.startsWith(canadaDroneHomePath);
}

export function notaryExamId(stateCode: string) {
  return "us-notary-" + stateCode.toLowerCase();
}

export function globalCatalogEnabled() {
  return process.env.REKA_GLOBAL_CATALOG !== "0";
}

export function canadaPublicContentEnabled() {
  return process.env.REKA_CANADA_PUBLIC_CONTENT !== "0";
}
