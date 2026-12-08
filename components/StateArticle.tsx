import { publicBrand } from "@/lib/brand";
import Link from "next/link";
import { ArticleLink, ArticleView } from "@/components/ArticleLink";
import { Breadcrumb } from "@/components/Breadcrumb";
import { JsonLd, articleJson, faqJson } from "@/components/JsonLd";
import { packFor } from "@/lib/prep-pack";
import { ArticleStudyActions } from '@/components/ArticleStudyActions';
import { articlePaths } from '@/lib/article-study-actions';
import { stateSeoArticles } from '@/lib/seo-article-catalog';
import type { StateArticle } from "@/lib/state-articles";
import { isFreeState } from '@/lib/free-state-catalog';
import { assessmentGuideTitle, commissionGuides, notarialDutyTopics } from '@/data/state-commission-guides';

export function StateArticlePage({ article }: { article: StateArticle }) {
  const pack = packFor(article.state);
  const site = articlePaths(article.state);
  const home = site.home;
  const stateName = pack ? pack.name : article.state === 'AZ' ? 'Arizona' : article.state === "CA" ? "California" : "Hawaii";
  const resources = article.state === 'AZ' ? '/arizona-notary-exam-guides/' : site.resources;
  const related = new Map(article.related.map(item => [item.href, item.label]));
  const code = article.state;
  if (isFreeState(code)) {
    const topic = `${article.slug} ${article.kicker}`;
    const addGuides = /application|apply|commission|education|training|exam|assessment|practice|retake/i.test(topic);
    const addDuties = /fee|record|journal|law|certificat|seal|identity|remote|acts|copy|witness/i.test(topic);
    if (commissionGuides[code]) {
      if (addGuides || related.has(site.become)) related.set(site.become, `${stateName} first-time notary application and filing steps`);
      if (addGuides || related.has(site.examGuide)) related.set(site.examGuide, assessmentGuideTitle(code, stateName));
    }
    if (notarialDutyTopics[code]) {
      if (addDuties || related.has(site.laws)) related.set(site.laws, `${stateName} rules for performing notarial acts`);
      if (addDuties || related.has(site.resources)) related.set(site.resources, `${stateName} official notary portals, forms, and manuals`);
    }
  }
  const moreArticles = stateSeoArticles[article.state].filter(item => item.path !== article.path && !article.related.some(link => link.href === item.path)).slice(-3);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: stateName, path: home },
    { name: "Resources", path: resources },
    { name: article.kicker, path: article.path },
  ];
  const graph: Record<string, unknown>[] = [
    articleJson({
      headline: article.h1,
      description: article.description,
      path: article.path,
      datePublished: article.published ?? article.updated,
      dateModified: article.updated,
    }),
  ];
  if (article.faqs?.length) graph.push(faqJson(article.faqs));
  return (
    <main className="wrap hero">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": graph }} />
      <ArticleView articleId={article.id} articleState={article.state} />
      <Breadcrumb items={crumbs} />
      <p className="kicker">{article.kicker}</p>
      <h1>{article.h1}</h1>
      <p className="lede">{article.lede}</p>
      <p>
        <ArticleLink
          className="btn btn-primary"
          articleId={article.id}
          articleState={article.state}
          href={article.ledeCta.href}
          label={article.ledeCta.label}
          placement={article.ledeCta.placement}
          targetMode={article.ledeCta.targetMode}
        />
      </p>
      <p className="notice">
        Published {article.published ?? article.updated}.
        {article.published ? ` Updated ${article.updated}.` : ""} {publicBrand}. {article.checked}
      </p>
      {article.sections.map((section) => (
        <section className="card" key={section.heading} style={{ marginTop: 18 }}>
          <h2>{section.heading}</h2>
          <p>{section.body}</p>
          {section.points ? (
            <ul>
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          ) : null}
          {section.link ? (
            <p>
              <ArticleLink
                articleId={article.id}
                articleState={article.state}
                href={section.link.href}
                label={section.link.label}
                placement={section.link.placement}
                targetMode={section.link.targetMode}
              />
            </p>
          ) : null}
        </section>
      ))}
      {article.faqs?.map((item) => (
        <details className="card" key={item.q} style={{ marginTop: 12 }}>
          <summary>
            <strong>{item.q}</strong>
          </summary>
          <p>{item.a}</p>
        </details>
      ))}
      <p style={{ marginTop: 18 }}>
        <ArticleLink
          articleId={article.id}
          articleState={article.state}
          href={article.endCta.href}
          label={article.endCta.label}
          placement={article.endCta.placement}
          targetMode={article.endCta.targetMode}
        />
      </p>
      <ArticleStudyActions state={article.state} articleId={article.id} />
      <section className="card" style={{ marginTop: 24 }}>
        <h2>Related reading</h2>
        <ul>
          {[...related].map(([href, label]) => (
            <li key={href}>
              {href.startsWith("/") ? <Link href={href}>{label}</Link> : <a href={href}>{label}</a>}
            </li>
          ))}
          {moreArticles.map(item => <li key={item.path}><Link href={item.path}>{item.title}</Link></li>)}
        </ul>
      </section>
    </main>
  );
}
