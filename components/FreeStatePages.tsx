import { GuideFactsProvider, GuideKeyFacts } from "@/components/GuideKeyFacts";
import { fullStateGuides } from "@/data/full-state-guides";
import { MemberCopy } from "@/components/MemberCopy";
import { prepPacks } from '@/lib/prep-pack';
import Link from 'next/link';
import { AnswerExplain } from '@/components/AnswerExplain';
import { freeStateContent } from '@/data/free-state-content';
import { fullStateCards } from '@/data/full-state-cards';
import { assessmentGuideTitle, commissionGuides, notarialDutyTopics } from '@/data/state-commission-guides';
import { freeStateFeatures, freeStatePaths, type FreeStateCode } from '@/lib/free-state-catalog';
import { isActiveQuestion } from '@/lib/question-status';

export function FreeStateSources({ code, ids }: { code: FreeStateCode; ids?: readonly string[] }) {
  const content = freeStateContent[code]!;
  const sources = ids ? content.sources.filter(source => ids.includes(source.id)) : content.sources;
  return <section id="sources"><h2>Official sources</h2><ul>{sources.map(source =>
    <li key={source.id}><a href={source.url}>{source.title}</a><p>{source.reference} · Checked {source.checkedAt}</p></li>
  )}</ul></section>;
}

export function FreeStateHome({ code }: { code: FreeStateCode }) {
  const content = freeStateContent[code]!;
  const site = freeStatePaths(content.slug);
  const pack = prepPacks[code];
  const counts = pack.counts();
  const officialFirst = content.processKind !== 'Independent exam';
  const handbook = content.sources.find(source => /handbook|manual/i.test(source.title));
  return <main className="wrap hero state-home">
    <h1>{content.name} Notary Prep</h1>
    <p className="lede">{content.summary}</p>
    <div className="tool-row">
      <Link className={officialFirst ? 'btn btn-ghost' : 'btn btn-primary'} href={`${site.practice}?mode=quick&start=1`}><MemberCopy member={officialFirst ? 'Start Member Practice' : 'Start Member Quick 10'}>{freeStateFeatures[code]?.practiceLabel || 'Start Free Quick 10'}</MemberCopy></Link>
      <a className={officialFirst ? 'btn btn-primary' : 'btn btn-ghost'} href={content.officialNext.url}>{content.officialNext.label}</a>
    </div>
    {officialFirst && handbook ? <p><a href={handbook.url}>Read the official handbook</a></p> : null}
    <p><MemberCopy member={pack.freeLaunch ? 'Ten original questions with explanations and official references.' : `${counts.published} original questions with explanations and official references. ${counts.free} starter questions and ${counts.pro} Pro questions.`}>{pack.freeLaunch ? 'Ten free original questions with explanations and official references.' : `${counts.published} original questions with explanations and official references. ${counts.free} free questions and ${counts.pro} Pro questions.`}</MemberCopy></p>
    {pack.fullReady ? <section className="card"><h2>{pack.fullTitle}</h2><p>{pack.fullDetail}</p><div className="tool-row">
      <Link prefetch={false} className="btn btn-primary" href={`${site.practice}?mode=full`}>Start Comprehensive Practice</Link>
      {pack.purchaseEnabled !== false ? <Link prefetch={false} className="btn btn-ghost" href={site.pricing}>Get 60-Day Pro</Link> : null}</div></section> : null}
    <section className="card"><h2>First-time application</h2><p>{content.training}</p><p>{content.assessment}</p>
      {commissionGuides[code] ? <ul>
        <li><Link href={site.become}>{content.name} first-time notary application and filing steps</Link></li>
        <li><Link href={site.examGuide}>{assessmentGuideTitle(code, content.name)}</Link></li>
      </ul> : <Link className="btn btn-ghost card-action" href={site.become}>Application steps and exceptions</Link>}
    </section>
    <section><h2>Study and review</h2><div className="tool-row">
      <Link className="btn btn-ghost" href={site.study}>Study Guide</Link>
      <Link prefetch={false} className="btn btn-ghost" href={site.mistakes}>Wrong Answers</Link>
      <Link className="btn btn-ghost" href={site.resources}>Official resources</Link>
      {!pack.freeLaunch ? <><Link className="btn btn-ghost" href={site.studyCards}>Study Cards</Link><Link className="btn btn-ghost" href={site.daily}>Daily Study</Link></> : null}
    </div></section>
    {notarialDutyTopics[code] ? <p><Link href={site.laws}>{content.name} rules for performing notarial acts</Link></p> : null}
    <FreeStateSources code={code} />
  </main>;
}

export function FreeStateApplication({ code }: { code: FreeStateCode }) {
  const content = freeStateContent[code]!;
  const site = freeStatePaths(content.slug);
  const guide = commissionGuides[code];
  const filingSource = content.sources.find(source => source.id === guide?.filingSources[0]);
  const officialApplication = content.officialApplication ?? content.officialNext;
  const filingUrl = guide?.filingUrl ?? filingSource?.url ?? officialApplication.url;
  return <main className="wrap hero">
    <h1>How to Become a Notary in {content.name}</h1>
    <p className="lede">{guide ? `Prepare and file your first ${content.name} notary commission application.` : content.summary}</p>
    <div className="tool-row"><a className="btn btn-primary" href={filingUrl}>{guide ? `Open ${content.name}’s official application instructions` : officialApplication.label}</a>
      {!guide ? <Link className="btn btn-ghost" href={`${site.practice}?mode=quick&start=1`}><MemberCopy member={<>Start Member Quick 10</>}>Start Free Quick 10</MemberCopy></Link> : null}</div>
    {guide ? <>
      <section><h2>Eligibility</h2><p>{guide.eligibility}</p></section>
      <section><h2>What to gather before filing</h2><p>{guide.materials}</p></section>
      <p><Link href={site.examGuide}>{assessmentGuideTitle(code, content.name)}</Link></p>
    </> : <section><h2>Training before you apply</h2><p>{content.training}</p>
      <p><Link href={site.examGuide}>Check the official assessment requirements</Link></p>
    </section>}
    <section><h2>Application order</h2><ol>{content.steps.map(step => <li key={step}>{step}</li>)}</ol></section>
    {content.exceptions.length ? <section><h2>Applicant exceptions</h2><ul>{content.exceptions.map(item => <li key={item}>{item}</li>)}</ul></section> : null}
    <section><h2>Renewing a commission</h2><p>{content.renewal}</p></section>
    <section><h2>Remote online notarization</h2><p>{content.ron}</p></section>
    {content.difference ? <section><h2>Process clarification</h2><p>{content.difference}</p></section> : null}
    <FreeStateSources code={code} ids={guide?.filingSources} />
    {guide ? <p><Link href={site.resources}>{content.name} notary forms and agency resources</Link>{' · '}<Link href={`${site.practice}?mode=quick&start=1`}><MemberCopy member={<>Start Member Quick 10</>}>Start Free Quick 10</MemberCopy></Link></p> : null}
  </main>;
}

export function FreeStateAssessment({ code, examGuide }: { code: FreeStateCode; examGuide: boolean }) {
  const content = freeStateContent[code]!;
  const site = freeStatePaths(content.slug);
  const guide = examGuide ? commissionGuides[code] : undefined;
  const examSource = content.sources.find(source => source.id === guide?.examSource);
  const guideQuestionIds = new Set(content.questions.map(question => question.id));
  const guideQuestions = prepPacks[code].questions().filter(question =>
    question.is_free && isActiveQuestion(question) &&
    (guideQuestionIds.has(question.question_id) ||
      (question.replaces_question_id && guideQuestionIds.has(question.replaces_question_id))),
  );
  const specs = [
    content.specs.questions === null ? null : `${content.specs.questions} official questions`,
    content.specs.minutes === null ? null : `${content.specs.minutes} official minutes`,
    content.specs.passing, content.specs.credential,
  ].filter(Boolean);
  return <main className="wrap hero">
    <h1>{guide ? assessmentGuideTitle(code, content.name) : `${content.name} Notary ${content.processKind}`}</h1>
    {guide ? <section><h2>Start with the official exam or training</h2>
      <p><a href={examSource?.url ?? content.officialNext.url}>{examSource?.title ?? content.officialNext.label}</a></p>
    </section> : null}
    <section id="assessment"><h2>Official assessment requirements</h2><p>{content.assessment}</p>
      {!guide ? <p>{content.training}</p> : null}
      {specs.length ? <ul>{specs.map(spec => <li key={spec}>{spec}</li>)}</ul> : null}
      {!guide ? <>
        <p><a href={content.officialNext.url}>{content.officialNext.label}</a></p>
        <p><Link href={site.become}>See when to take this step in the application process</Link></p>
      </> : null}
    </section>
    {guide ? <>
      <section><h2>Prepare for the exam or assessment</h2><p>{content.training}</p>
        <p><Link href={`${site.practice}?mode=quick`}>Practice with {content.name} sample questions</Link></p>
      </section>
      <section><h2>After the exam or assessment</h2><p>{guide.afterAssessment}</p>
        <p><Link href={site.become}>{content.name} first-time notary application and filing steps</Link></p>
      </section>
    </> : null}
    <nav aria-label="Study topics"><h2>Study topics</h2><ul>{content.topics.map(topic => <li key={topic.id}><a href={`#${topic.id}`}>{topic.label}</a></li>)}</ul></nav>
    <GuideFactsProvider stateCode={examGuide ? null : code}>
    {content.topics.map(topic => <section id={topic.id} key={topic.id} className="guide-chapter">
      <h2>{topic.label}</h2>
      {guideQuestions.filter(question => question.study_topic === topic.id).map(question => {
        const answers = { A: question.option_a, B: question.option_b, C: question.option_c, D: question.option_d };
        return <div key={question.question_id}>
          <h3>{question.question_text}</h3>
          <p><strong>Answer: {answers[question.correct_option]}</strong></p>
          <AnswerExplain question={question} explanation={question.explanation} expanded />
        </div>;
      })}
      {!examGuide ? <GuideKeyFacts chapter={topic.id} title={topic.label}
        facts={fullStateGuides[code]?.[topic.id]?.keyFacts ?? (fullStateCards[code] ?? [])
          .filter(card => card.study === topic.id).slice(0, 3).map(card => card.rule)} /> : null}
    </section>)}
    </GuideFactsProvider>
    <FreeStateSources code={code} ids={guide ? [guide.examSource, ...(guide.examSources ?? [])] : undefined} />
    {guide ? <p><Link href={site.resources}>{content.name} notary forms and agency resources</Link></p> : null}
  </main>;
}

export function FreeStateLaws({ code }: { code: FreeStateCode }) {
  const content = freeStateContent[code]!;
  const site = freeStatePaths(content.slug);
  const cards = fullStateCards[code] || [];
  const dutyIds = notarialDutyTopics[code];
  const dutyTopics = dutyIds ? content.topics.filter(topic => dutyIds.includes(topic.id)) : content.topics.slice(1);
  const topics = dutyTopics.flatMap(topic => {
    const card = cards.find(item => item.study === topic.id);
    return card ? [{ topic, card }] : [];
  });
  return <main className="wrap hero">
    <h1>{content.name} Notary Laws and Duties</h1>
    <p>{dutyIds ? `Check the rules that apply when performing ${content.name} notarial acts. Each topic includes an official citation.` : `Use these rules and official references when reviewing ${content.name} notarial acts.`}</p>
    <section aria-labelledby={dutyIds ? 'duty-topics' : undefined}>
      {dutyIds ? <h2 id="duty-topics">Rules by topic</h2> : null}
      {topics.map(({ topic, card }) => {
        const Heading = dutyIds ? 'h3' : 'h2';
        const source = dutyIds ? content.sources.find(item => item.url.split('#')[0] === card.sourceUrl.split('#')[0]) : undefined;
        return <section className="card" key={topic.id}>
          <Heading>{topic.label}</Heading>
          {dutyIds ? <p><strong>{card.front}</strong></p> : null}
          <p>{card.rule}</p><p>{card.boundary}</p>
          <p><a href={card.sourceUrl}>{card.source}</a>{dutyIds && source ? ` · Checked ${source.checkedAt}` : null}</p>
        </section>;
      })}
    </section>
    <section><h2>Remote authority</h2><p>{content.ron}</p></section>
    <p><Link href={site.study}>Read the full study chapters</Link> · <Link href={site.resources}>{dutyIds ? `${content.name} notary forms and agency resources` : 'Browse official manuals and online services'}</Link></p>
    {dutyIds ? null : <FreeStateSources code={code} />}
  </main>;
}
