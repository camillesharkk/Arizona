import { PRIMARY_SITE_ORIGIN } from "../site.ts";

/** Non-secret identifiers for operations reporting. No API keys. */

export const operationsSources = {
  siteUrl: PRIMARY_SITE_ORIGIN,
  github: {
    repoUrl: "https://github.com/camillesharkk/Arizona",
  },
  vercel: {
    team: "sharkkk",
    project: "arizona",
    dashboardUrl: "https://vercel.com/sharkkk/arizona",
  },
  neon: {
    projectName: "Arizona-notary",
  },
  ga4: {
    propertyId: "552874520",
  },
  searchConsole: {
    siteUrl: "sc-domain:arizonanotaryprep.com",
  },
} as const;
