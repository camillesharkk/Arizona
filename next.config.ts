import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Isolate acceptance builds from a concurrently running development server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  reactStrictMode: true,
  experimental: { globalNotFound: true },
  trailingSlash: true,
  // Apply specific legacy redirects before general slash normalization.
  skipTrailingSlashRedirect: true,
  // Keep metadata in the managed head across client-side state navigation.
  htmlLimitedBots: /.*/,
  serverExternalPackages: ["postgres", "posthog-node"],
  productionBrowserSourceMaps: false,
  async headers() {
    const reportOnly = [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'self'",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms https://cdn.paddle.com https://sandbox-cdn.paddle.com",
      "script-src-elem 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms https://cdn.paddle.com https://sandbox-cdn.paddle.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://www.clarity.ms https://c.clarity.ms https://*.clarity.ms",
      "font-src 'self' data:",
      "connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://*.google.com https://us.i.posthog.com https://us-assets.i.posthog.com https://www.clarity.ms https://*.clarity.ms https://cdn.paddle.com https://sandbox-cdn.paddle.com https://buy.paddle.com https://sandbox-buy.paddle.com",
      "frame-src 'self' https://www.googletagmanager.com https://buy.paddle.com https://sandbox-buy.paddle.com",
      "report-uri /api/security/csp-report/",
      "report-to csp",
    ].join("; ");
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          { key: "Content-Security-Policy-Report-Only", value: reportOnly },
          { key: "Reporting-Endpoints", value: 'csp="/api/security/csp-report/"' },
        ],
      },
      {
        source: "/:emailLink(verify-email|reset-password)/",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
      {
        source: "/api/auth/verify/",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
  async redirects() {
    const stateSlugs = [
      "arkansas", "california", "colorado", "connecticut", "hawaii", "illinois", "indiana", "louisiana", "maine",
      "maryland", "missouri", "montana", "nebraska", "nevada", "new-jersey", "new-mexico", "new-york", "north-carolina",
      "ohio", "oregon", "pennsylvania", "rhode-island", "texas", "utah", "vermont", "wisconsin", "wyoming",
    ].join("|");
    const arizonaTopics = [
      "commission", "identification", "acknowledgments", "jurats", "journals",
      "seals-fees", "prohibited-acts", "new-laws", "copy-certification", "electronic-ron",
    ].join("|");
    const previewStates = "new-york|pennsylvania|louisiana|indiana|connecticut|north-carolina";
    const legacyArizonaPractice = "practice/az-notary";
    // Vercel prioritizes generic slash redirects. Exclude only these retired
    // pages so the existing slash policy still applies to every other URL.
    const directRedirectPaths = [
      legacyArizonaPractice,
      "arizona-notary-exam-questions(?:-and-answers)?",
      "arizona/exam-questions",
      `(?:${stateSlugs})/questions`,
      `arizona/questions/(?:${arizonaTopics})`,
      `preview/(?:${previewStates})/questions`,
    ].join("|");
    // Slashless sources also match a final slash. Keep them ahead of host and slash redirects.
    const questionMoves = [
      { source: "/arizona-notary-exam-questions", destination: "/arizona-notary-practice-test/" },
      { source: "/arizona-notary-exam-questions-and-answers", destination: "/arizona-notary-practice-test/" },
      { source: "/arizona/exam-questions", destination: "/arizona-notary-practice-test/" },
      { source: `/:state(${stateSlugs})/questions`, destination: "/:state/practice/" },
      { source: `/arizona/questions/:topic(${arizonaTopics})`, destination: "/arizona-notary-practice-test/topic/:topic/" },
      { source: `/preview/:state(${previewStates})/questions`, destination: "/:state/practice/" },
    ];
    return [
      { source: `/${legacyArizonaPractice}`, destination: "/arizona-notary-practice-test/", permanent: true },
      ...questionMoves.flatMap(move => [
        { ...move, has: [{ type: "host" as const, value: "www.arizonanotaryprep.com" }], destination: `https://arizonanotaryprep.com${move.destination}`, permanent: true },
        { ...move, permanent: true },
      ]),
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.arizonanotaryprep.com" }],
        destination: "https://arizonanotaryprep.com/:path*",
        permanent: true,
      },
      { source: "/arizona/", destination: "/arizona-notary-exam/", permanent: true },
      { source: "/arizona-notary-courses/", destination: "/courses/", permanent: true },
      { source: "/arizona-notary-training/", destination: "/courses/", permanent: true },
      { source: "/arizona-notary-exam-practice-test", destination: "/arizona-notary-practice-test/", permanent: true },
      { source: "/arizona-notary-exam-practice-test/", destination: "/arizona-notary-practice-test/", permanent: true },
      { source: "/arizona/practice-test", destination: "/arizona-notary-practice-test/", permanent: true },
      { source: "/arizona/practice-test/", destination: "/arizona-notary-practice-test/", permanent: true },
      { source: "/arizona/study-guide", destination: "/arizona-notary-study-guide/", permanent: true },
      { source: "/arizona/study-guide/", destination: "/arizona-notary-study-guide/", permanent: true },
      { source: "/arizona/exam-guide", destination: "/arizona-notary-exam-prep/", permanent: true },
      { source: "/arizona/exam-guide/", destination: "/arizona-notary-exam-prep/", permanent: true },
      { source: "/arizona/wrong-answers", destination: "/wrong-answers/", permanent: true },
      { source: "/arizona/wrong-answers/", destination: "/wrong-answers/", permanent: true },
      { source: "/arizona/account", destination: "/account/", permanent: true },
      { source: "/arizona/account/", destination: "/account/", permanent: true },
      { source: "/legal/contact", destination: "/contact/", permanent: true },
      { source: "/legal/contact/", destination: "/contact/", permanent: true },
      { source: "/:file((?!\\.well-known(?:/.*)?)(?:[^/]+/)*[^/]+\\.\\w+)/", destination: "/:file", permanent: true, missing: [{ type: "header", key: "x-nextjs-data" }] },
      { source: `/:notfile((?!.*[/]$)(?!(?:${directRedirectPaths})$)(?!\\.well-known(?:/.*)?)(?:[^/]+/)*[^/\\.]+)`, destination: "/:notfile/", permanent: true },
    ];
  },
};

export default nextConfig;
