import { MemberCopy } from "@/components/MemberCopy";
import { PrepStudyGuide } from '@/components/PrepStudyGuide';
import { StudyCardsClient } from '@/components/StudyCardsClient';
import { StateCheckout } from '@/components/StateCheckout';
import { QuestionsClient } from '@/components/QuestionsClient';
import { prepPacks } from '@/lib/prep-pack';
import { fullStateArticles } from '@/lib/seo-article-catalog';
import { Suspense } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { StatePracticeLaunch } from '@/components/StatePracticeLaunch';
import { PracticeAfterword } from '@/components/PracticeAfterword';
import { PublicStateQuestionBank } from '@/components/PublicStateQuestionBank';
import { PublicStudyCardExamples } from '@/components/PublicStudyCardExamples';
import { CloudMistakes } from '@/components/CloudMistakes';
import { DailyStudyClient } from '@/components/DailyStudyClient';
import { FreeStateApplication, FreeStateAssessment, FreeStateLaws, FreeStateSources } from '@/components/FreeStatePages';
import { MontanaNotaryGuides, montanaGuideMetadata } from '@/components/MontanaNotaryGuides';
import { freeStateContent } from '@/data/free-state-content';
import { assessmentGuideTitle, commissionGuides, notarialDutyTopics } from '@/data/state-commission-guides';
import { freeStateCatalog, freeStateFeatures, freeStateForSlug, freeStatePaths, releasedFreeStates } from '@/lib/free-state-catalog';
import { productionStateBlocked } from '@/lib/state-release';
import { pageMeta } from '@/lib/seo';
import { hasPublicQuestionPage, publicPracticeSamples, publicQuestionPageTopics } from '@/lib/public-practice-samples';
import Link from 'next/link';

const sections = ['practice', 'study-guide', 'become-a-notary', 'exam-guide', 'resources', 'laws', 'wrong-answers', 'daily-study', 'questions', 'study-cards', 'pricing', 'passing-score'];
const ohioEducation = 'https://www.ohiosos.gov/notary/become-a-notary-in-ohio/education-and-testing';
export const dynamicParams = false;
export function generateStaticParams() {
  return freeStateCatalog.flatMap(([code, , stateSlug]) => sections.filter(section => section !== 'pricing' || freeStateFeatures[code]?.purchase !== false).map(section => ({ stateSlug, section })));
}

export async function generateMetadata({ params }: { params: Promise<{ stateSlug: string; section: string }> }) {
  const { stateSlug, section } = await params;
  const state = freeStateForSlug(stateSlug);
  if (!state) return {};
  if (state[0] === 'MT' && (section === 'become-a-notary' || section === 'exam-guide')) {
    return montanaGuideMetadata(section, releasedFreeStates.includes('MT') && process.env.VERCEL_ENV !== 'preview');
  }
  if (section === 'questions' && hasPublicQuestionPage(state[0])) return pageMeta({
    title: `${state[1]} Notary Practice Questions | Answers & Explanations`,
    description: `Read free ${state[1]} notary sample questions with answers and official sources. Review ${publicQuestionPageTopics[state[0]]}.`,
    path: `/${stateSlug}/questions/`,
    index: releasedFreeStates.includes(state[0]) && process.env.VERCEL_ENV !== 'preview',
  });
  if (state[0] === 'OH' && section === 'practice') return pageMeta({
    title: 'Ohio Notary Practice Test | Free Questions & Explanations',
    description: 'Try free Ohio notary practice questions, review explanations with official sources, and prepare for your approved course and assessment.',
    path: '/ohio/practice/',
    index: releasedFreeStates.includes('OH') && process.env.VERCEL_ENV !== 'preview',
  });
  if (state[0] === 'OH' && section === 'questions') return pageMeta({
    title: 'Ohio Notary Questions & Answers | Original Examples',
    description: 'Read original Ohio notary scenarios with answers, explanations and official Ohio Revised Code references. Review acknowledgments, jurats and prohibited acts.',
    path: '/ohio/questions/',
    index: releasedFreeStates.includes('OH') && process.env.VERCEL_ENV !== 'preview',
  });
  const content = freeStateContent[state[0]];
  if (!content) return {};
  const name = state[1];
  const guide = commissionGuides[state[0]];
  const dutyIds = notarialDutyTopics[state[0]];
  const duties = dutyIds ? content.topics.filter(topic => dutyIds.includes(topic.id)).slice(0, 3) : [];
  const topics = content.topics.slice(1, 4).map(topic => topic.label.toLowerCase()).join(', ');
  const metadata: Record<string, [string, string]> = {
    practice: [`${name} Notary Practice Test`, `Try ${name} Quick 10 and review explanations for original practice questions on ${topics}.`],
    'become-a-notary': [`How to Become a Notary in ${name}`, guide
      ? `Check your eligibility and follow ${name}’s first-commission filing steps. ${guide.materials.split('. ')[0].replace(/\.$/, '')}.`
      : `Follow ${name}’s first-commission application steps, from eligibility and training through filing, approval and renewal.`],
    'exam-guide': [guide ? assessmentGuideTitle(state[0], name) : `${name} Notary ${content.processKind} Guide`, content.assessment],
    'study-guide': [`${name} Notary Study Guide`, `Read the ${name} study chapters on ${topics}, with worked examples and official references.`],
    laws: [`${name} Notary Laws and Duties`, `Review ${name} notarial duties and restrictions covering ${duties.length ? duties.map(topic => topic.label.toLowerCase()).join(', ') : topics}, with official references for each rule.`],
    resources: [`${name} Official Notary Resources`, `Find ${name} commissioning services, dated official references and study articles in one directory.`],
    'study-cards': [`${name} Notary Study Cards`, `Review ${name} rules on ${topics} with individual cards and official citations.`],
    pricing: [`${name} Notary Pro Access`, `See access options for the ${name} question bank and full practice sets.`],
    questions: [`${name} Notary Question Bank`, `Practice original ${name} questions by topic and review the explanations as you answer.`],
    'wrong-answers': [`${name} Wrong Answers`, `Revisit missed questions from your ${name} practice sessions.`],
    'daily-study': [`${name} Daily Study`, `Review your scheduled study tasks for ${name}.`],
  };
  const [title, description] = metadata[section] || metadata['exam-guide'];
  return pageMeta({ title, description,
    path: `/${stateSlug}/${section}/`, index: releasedFreeStates.includes(state[0]) && !['wrong-answers', 'daily-study'].includes(section) && process.env.VERCEL_ENV !== 'preview' });
}

export default async function Page({ params, searchParams }: {
  params: Promise<{ stateSlug: string; section: string }>;
  searchParams: Promise<{ topic?: string; attempt?: string; card?: string }>;
}) {
  const { stateSlug, section } = await params;
  const state = freeStateForSlug(stateSlug);
  if (!state || !sections.includes(section) || productionStateBlocked(state[0]) || !freeStateContent[state[0]]) notFound();
  const code = state[0];
  if (section === 'passing-score') permanentRedirect(`/${stateSlug}/exam-guide/`);
  if (code === 'MT' && (section === 'become-a-notary' || section === 'exam-guide')) {
    return <MontanaNotaryGuides guide={section} />;
  }
  const content = freeStateContent[code]!;
  const site = freeStatePaths(stateSlug);
  const pack = prepPacks[code];
  const counts = pack.counts();
  const full = !pack.freeLaunch;
  if (['questions', 'study-cards', 'pricing'].includes(section) && !full) notFound();
  if (section === 'pricing' && pack.purchaseEnabled === false) notFound();
  if (section === 'study-guide' && full) return <PrepStudyGuide code={code} />;
  if (section === 'laws') return <FreeStateLaws code={code} />;
  if (section === 'become-a-notary') return <FreeStateApplication code={code} />;
  if (section === 'exam-guide' || section === 'study-guide') return <FreeStateAssessment code={code} examGuide={section === 'exam-guide'} />;
  if (section === 'pricing') return <main className="wrap hero"><h1>{state[1]} Notary Pro</h1>
    <div className="card"><p>{counts.free} of {counts.published}<MemberCopy member={<> questions are available to all learners. Pro opens the complete bank, repeated Comprehensive Practice and the shared Pro Tutor allowance for 60 days across every available state.</>}> questions are free. Pro opens the complete bank, repeated Comprehensive Practice and the shared Pro Tutor allowance for 60 days across every available state.</MemberCopy></p>
    <p><MemberCopy member={<>Study Cards, the Study Guide and Quick 10 remain available. Comprehensive Practice has 40 questions and no time limit. One full practice is included.</>}>Study Cards, the Study Guide and Quick 10 remain available free. Comprehensive Practice has 40 questions and no time limit. One full practice is included free.</MemberCopy></p>
    <Link className="btn btn-ghost card-action" href={site.practice}>Try practice</Link></div><StateCheckout source={code} /></main>;
  if (section === 'study-cards') {
    const query = await searchParams;
    const cards = pack.cards.map(item => ({ ...item, topic: item.study, back: item.rule, sourceLabel: item.source, locked: false, pending: false }));
    return <main className="wrap hero public-learning-page"><h1>{state[1]} Study Cards</h1><p>{cards.length} independent rule cards with official references.</p>
      <StudyCardsClient cards={cards} initialTopic={pack.topics.some(item => item.id === query.topic) ? query.topic! : 'all'} initialCardId={query.card}
        topics={pack.topics} cardsHref={site.studyCards} dailyHref={site.daily} practiceBaseHref={site.practice} />
      <PublicStudyCardExamples state={code} cards={cards} />
    </main>;
  }
  if (section === 'questions') {
    const query = await searchParams;
    if (hasPublicQuestionPage(code)) return <PublicStateQuestionBank code={code} name={state[1]} paths={site}>
      <QuestionsClient key={`${code}:${query.topic || "all"}`} stateCode={code} topic={query.topic} focusOnLoad={false} />
    </PublicStateQuestionBank>;
    if (code === 'OH') return <main className="wrap hero" data-public-practice>
      <h1>Ohio Notary Questions and Answers</h1>
      <p>Review original Ohio scenarios with answers, explanations and official references. Use the question bank to answer on your own, or <a href="#sample-questions">read the worked examples</a>.</p>
      <p><Link className="btn btn-primary" href={`${site.practice}?mode=quick`}>Start Free Ohio Quick 10</Link></p>
      <nav aria-label="Ohio question topics"><ul>{pack.topics.map(topic => <li key={topic.id}><Link href={`${site.questions}?topic=${encodeURIComponent(topic.id)}#question-bank`}>{topic.label}</Link></li>)}</ul></nav>
      <div id="question-bank"><QuestionsClient key={`${code}:${query.topic || "all"}`} stateCode={code} topic={query.topic} /></div>
      <PracticeAfterword
        publicLanding
        samples={publicPracticeSamples('OH')}
        links={[{ href: site.study, label: 'Ohio study guide' }, { href: site.practice, label: 'Ohio practice' }]}
      />
    </main>;
    return <main className="wrap hero"><h1>{state[1]} Practice Questions</h1><div id="question-bank"><QuestionsClient key={`${code}:${query.topic || "all"}`} stateCode={code} topic={query.topic} /></div></main>;
  }
  if (section === 'practice' && code === 'OH' && full) return <main className="wrap hero">
    <h1>Ohio Notary Practice Test</h1>
    <p>Start with a free Quick 10, practice one topic, or choose Comprehensive Practice.</p>
    <section className="card">
      <h2>What to expect</h2>
      <p>Quick 10 and topic practice draw from {counts.free} free questions out of {counts.published} published questions and give feedback as you answer. Comprehensive Practice uses {pack.fullCount} questions, with explanations after you submit and {pack.fullMinutes ? `a ${pack.fullMinutes}-minute limit` : 'no time limit'}.</p>
      <p>Ohio’s initial non-attorney commission requires education and a test through an approved provider. For training, testing and separate renewal or remote-online requirements, see the <a href={ohioEducation}>Ohio Secretary of State’s education and testing page</a>, checked November 27, 2026.</p>
      <p><Link href={`${site.questions}#sample-questions`}>Read Ohio sample questions and explanations</Link>{' · '}<Link href={site.become}>Ohio application steps</Link></p>
    </section>
    <Suspense fallback={<p role="status">Loading practice…</p>}><StatePracticeLaunch key={code} stateCode={code} /></Suspense>
  </main>;
  if (section === 'practice') return <main className="wrap hero"><h1>{state[1]} Notary Practice</h1>
    <p><MemberCopy member={<>Quick 10 gives ten original questions with explanations and official sources.</>}>Quick 10 gives ten free original questions with explanations and official sources.</MemberCopy></p>
    {full ? <><p>{counts.published} published questions · {counts.free}<MemberCopy member={<> starter · </>}> free · </MemberCopy>{counts.pro} Pro</p><p>{pack.fullDetail}</p>
      <div className="tool-row"><Link className="chip" href={site.study}>Study Guide</Link><Link className="chip" href={site.studyCards}>Study Cards</Link>{pack.purchaseEnabled !== false ? <Link className="chip" href={site.pricing}>60-Day Pro</Link> : null}</div></> : null}
    <Suspense fallback={<p role="status">Loading practice…</p>}><StatePracticeLaunch key={code} stateCode={code} /></Suspense>
  </main>;
  if (section === 'wrong-answers') {
    const query = await searchParams;
    return <CloudMistakes key={code} stateCode={code} initialTopic={query.topic} attemptId={query.attempt} />;
  }
  if (section === 'daily-study') return <main className="wrap hero"><h1>{state[1]} Daily Study</h1><DailyStudyClient key={code} stateCode={code} /></main>;
  if (section === 'resources') {
    const guide = commissionGuides[code];
    const filingSource = content.sources.find(source => source.id === guide?.filingSources[0]);
    return <main className="wrap hero">
      <h1>{state[1]} Official Notary Resources</h1>
      {guide || notarialDutyTopics[code] ? <section>
        <h2>Official portals, forms, and manuals</h2>
        <p>Find the commissioning office, filing instructions and official reference documents for {state[1]}.</p>
        <p><a className="btn btn-primary" href={guide?.filingUrl ?? filingSource?.url ?? content.officialNext.url}>Open {state[1]}’s official notary instructions</a></p>
        <ul>
          <li><Link href={site.become}>{state[1]} first-time notary application and filing steps</Link></li>
          <li><Link href={site.examGuide}>{guide ? assessmentGuideTitle(code, state[1]) : `${state[1]} notary exam and training guide`}</Link></li>
          <li><Link href={site.laws}>{state[1]} rules for performing notarial acts</Link></li>
          <li><Link href={site.practice}><MemberCopy member={<>Quick 10</>}>Free Quick 10</MemberCopy></Link></li>
        </ul>
      </section> : <>
        <a className="btn btn-primary" href={content.officialNext.url}>{content.officialNext.label}</a>
        <p><Link href={site.become}>Application guide</Link> · <Link href={site.laws}>Laws and duties</Link> · <Link href={site.practice}><MemberCopy member={<>Quick 10</>}>Free Quick 10</MemberCopy></Link></p>
      </>}
      {full ? <section><h2>Learning guides</h2><ul>{fullStateArticles[code]?.map(article => <li key={article.id}><Link href={article.path}>{article.title}</Link><p>{article.description}</p></li>)}</ul></section> : null}
      <FreeStateSources code={code} />
    </main>;
  }
  notFound();
}
