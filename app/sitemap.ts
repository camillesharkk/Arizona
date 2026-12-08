import { droneModules } from "@/data/canada-drone-content";
import { canadaDroneExam, canadaDroneHomePath, canadaPublicContentEnabled, globalCatalogEnabled, notaryHomePath } from "@/lib/learning-projects";
import { fullStateSummary } from '@/data/full-state-summary';
import { commissionGuides, notarialDutyTopics } from '@/data/state-commission-guides';
import { laReferenceArticles } from '@/data/la-articles';
import { stateSeoArticles } from '@/lib/seo-article-catalog';
import { stateByCode } from '@/lib/states';
import { freeStateCatalog, freeStateFeatures, freeStatePaths, releasedFreeStates } from "@/lib/free-state-catalog";
import { ctPaths } from "@/lib/ct-site";
import { inPaths } from "@/lib/in-site";
import { ncPaths } from "@/lib/nc-site";
import type { MetadataRoute } from "next";
import { paPaths } from "@/lib/pa-site";
import { laPaths } from "@/lib/la-site";
import { nyPaths } from "@/lib/ny-site";
import { seoGuides } from "@/lib/seo-guides";
import { paths } from "@/lib/paths";
import { caPaths } from "@/lib/ca-site";
import { hiPaths } from "@/lib/hi-site";
import { canonicalUrl } from "@/lib/site";
import { communityInsightsUpdatedAt } from "@/data/community-insights";
import { topics as arizonaTopics } from "@/data/exam-config";

export default function sitemap(): MetadataRoute.Sitemap {
  const urls = [
    "/",
    ...(globalCatalogEnabled() ? [notaryHomePath] : []),
    ...(canadaPublicContentEnabled() ? [
      canadaDroneHomePath,
      canadaDroneExam.paths.home,
      canadaDroneExam.paths.requirements,
      canadaDroneExam.paths.guide,
      canadaDroneExam.paths.practice,
      canadaDroneExam.paths.resources,
      canadaDroneExam.paths.cards,
      ...droneModules.map(module => canadaDroneExam.paths.guide + module.id + "/"),
    ] : []),
    ...freeStateCatalog.filter(([code]) => releasedFreeStates.includes(code)).flatMap(([code, , slug]) => {
      const site = freeStatePaths(slug);
      return [site.home, site.practice, site.study, site.become, site.resources, site.examGuide, site.laws, ...(fullStateSummary[code]?.ready ? [site.studyCards, ...(freeStateFeatures[code]?.purchase !== false ? [site.pricing] : [])] : [])];
    }),
    paths.home,
    paths.practice,
    ...arizonaTopics.map(topic => paths.topic(topic.id)),
    paths.study,
    paths.studyCards,
    paths.examPrep,
    paths.guidesIndex,
    paths.passingScore,
    paths.fees,
    paths.bond,
    paths.ron,
    paths.cram,
    paths.mistakesGuide,
    paths.courses,
    paths.become,
    paths.laws,
    paths.law("sb1479-journal-thumbprint"),
    paths.flashcards,
    paths.resources,
    paths.pricing,
    paths.privacy,
    paths.terms,
    paths.refund,
    "/lifetime/",
    paths.community,
    "/reviews/",
    caPaths.home,
    caPaths.practice,
    caPaths.study,
    caPaths.studyCards,
    caPaths.resources,
    caPaths.examGuide,
    caPaths.passingScore,
    caPaths.laws,
    caPaths.become,
    caPaths.pricing,
    hiPaths.home,
    hiPaths.practice,
    hiPaths.study,
    hiPaths.studyCards,
    hiPaths.resources,
    hiPaths.examGuide,
    hiPaths.passingScore,
    hiPaths.laws,
    hiPaths.become,
    hiPaths.pricing,
    nyPaths.home,
    nyPaths.practice,
    nyPaths.study,
    nyPaths.studyCards,
    nyPaths.resources,
    nyPaths.examGuide,
    nyPaths.passingScore,
    nyPaths.laws,
    nyPaths.become,
    nyPaths.pricing,
    paPaths.home,
    paPaths.practice,
    paPaths.study,
    paPaths.studyCards,
    paPaths.resources,
    paPaths.examGuide,
    paPaths.passingScore,
    paPaths.laws,
    paPaths.become,
    paPaths.pricing,
    laPaths.home,
    laPaths.practice,
    laPaths.study,
    laPaths.studyCards,
    laPaths.resources,
    laPaths.examGuide,
    laPaths.passingScore,
    laPaths.laws,
    laPaths.become,
    laPaths.pricing,
    ...[ctPaths, inPaths, ncPaths].flatMap(paths => [paths.home, paths.practice, paths.study, paths.studyCards, paths.resources, paths.examGuide, paths.passingScore, paths.laws, paths.become, paths.pricing]),
  ];
  const articles = Object.entries(stateSeoArticles)
    .filter(([code]) => stateByCode(code)?.status === 'available')
    .flatMap(([, articles]) => articles);
  const indexed = [...new Set([...urls, ...seoGuides.filter((guide) => guide.index !== false).map((guide) => guide.path), ...articles.map((article) => article.path)])];
  const updated = new Map<string, string>([
    ...articles.map((article) => [article.path, article.updated] as const),
    ...Object.values(laReferenceArticles).map((article) => [article.path, article.updated] as const),
    ...seoGuides.flatMap((guide) => guide.index !== false && guide.modified ? [[guide.path, guide.modified] as const] : []),
    [paths.flashcards, "2026-11-07"],
    ["/", "2026-12-03"],
    ["/reviews/", "2026-12-03"],
    [paths.become, "2026-12-03"],
    [paths.examGuide, "2026-12-03"],
    [laPaths.examGuide, "2026-12-03"],
    [nyPaths.become, "2026-12-03"],
    [nyPaths.laws, "2026-12-03"],
    [nyPaths.passingScore, "2026-12-03"],
    [inPaths.examGuide, "2026-12-03"],
    [inPaths.passingScore, "2026-12-03"],
    [inPaths.laws, "2026-12-03"],
    [ncPaths.examGuide, "2026-12-03"],
    [ncPaths.passingScore, "2026-12-03"],
    ...freeStateCatalog.filter(([code]) => releasedFreeStates.includes(code)).flatMap(([code, , slug]) => {
      const state = freeStatePaths(slug);
      const commission = commissionGuides[code];
      const duties = notarialDutyTopics[code];
      return [
        [state.become, commission ? "2026-12-06" : "2026-12-03"],
        [state.examGuide, commission ? "2026-12-06" : "2026-12-03"],
        [state.laws, duties ? "2026-12-06" : "2026-12-03"],
        [state.resources, commission || duties ? "2026-12-06" : "2026-12-03"],
      ] as const;
    }),
    ...["/colorado/", "/new-jersey/", "/montana/", "/oregon/"].map(path => [path, "2026-12-03"] as const),
    [paths.law("sb1479-journal-thumbprint"), "2026-11-27"],
    ...arizonaTopics.map(topic => [paths.topic(topic.id), topic.id === 'copy-certification' ? "2026-12-03" : "2026-12-01"] as const),
    ...(communityInsightsUpdatedAt ? [[paths.community, communityInsightsUpdatedAt] as const] : []),
  ]);
  return indexed.map((path) => ({
    url: canonicalUrl(path),
    ...(path === paths.community ? {} : { changeFrequency: "weekly" as const }),
    priority: updated.has(path) ? 0.7 : 0.8,
    ...(updated.has(path) ? { lastModified: updated.get(path) } : {}),
  }));
}
