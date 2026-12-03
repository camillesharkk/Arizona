import { MemberCopy } from "@/components/MemberCopy";
import { prepPacks } from '@/lib/prep-pack';
import Link from 'next/link';
import { AnswerExplain } from '@/components/AnswerExplain';
import { freeStateContent } from '@/data/free-state-content';
import { fullStateCards } from '@/data/full-state-cards';
import { freeStateFeatures, freeStatePaths, type FreeStateCode } from '@/lib/free-state-catalog';
import { isActiveQuestion } from '@/lib/question-status';

export function FreeStateSources({ code }: { code: FreeStateCode }) {
  const content = freeStateContent[code]!;
  return <section id="sources"><h2>Official sources</h2><ul>{content.sources.map(source =>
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
      <Link className="btn btn-primary" href={`${site.practice}?mode=full`}>Start Comprehensive Practice</Link>
      {pack.purchaseEnabled !== false ? <Link className="btn btn-ghost" href={site.pricing}>Get 60-Day Pro</Link> : null}</div></section> : null}
    <section className="card"><h2>First-time application</h2><p>{content.training}</p><p>{content.assessment}</p>
      <Link className="btn btn-ghost card-action" href={site.become}>Application steps and exceptions</Link>
    </section>
    <section><h2>Study and review</h2><div className="tool-row">
      <Link className="btn btn-ghost" href={site.study}>Study Guide</Link>
      <Link className="btn btn-ghost" href={site.mistakes}>Wrong Answers</Link>
      <Link className="btn btn-ghost" href={site.resources}>Official resources</Link>
      {!pack.freeLaunch ? <><Link className="btn btn-ghost" href={site.studyCards}>Study Cards</Link><Link className="btn btn-ghost" href={site.daily}>Daily Study</Link><Link className="btn btn-ghost" href={site.questions}>Question Bank</Link></> : null}
    </div></section>
    <FreeStateSources code={code} />
  </main>;
}

export function FreeStateApplication({ code }: { code: FreeStateCode }) {
  const content = freeStateContent[code]!;
  const site = freeStatePaths(content.slug);
  const officialApplication = content.officialApplication ?? content.officialNext;
  return <main className="wrap hero">
    <h1>How to Become a Notary in {content.name}</h1>
    <p className="lede">{content.summary}</p>
    <div className="tool-row"><a className="btn btn-primary" href={officialApplication.url}>{officialApplication.label}</a>
      <Link className="btn btn-ghost" href={`${site.practice}?mode=quick&start=1`}><MemberCopy member={<>Start Member Quick 10</>}>Start Free Quick 10</MemberCopy></Link></div>
    <section><h2>Training before you apply</h2><p>{content.training}</p>
      <p><Link href={site.examGuide}>Check the official assessment requirements</Link></p>
    </section>
    <section><h2>Application order</h2><ol>{content.steps.map(step => <li key={step}>{step}</li>)}</ol></section>
    {content.exceptions.length ? <section><h2>Applicant exceptions</h2><ul>{content.exceptions.map(item => <li key={item}>{item}</li>)}</ul></section> : null}
    <section><h2>Renewing a commission</h2><p>{content.renewal}</p></section>
    <section><h2>Remote online notarization</h2><p>{content.ron}</p></section>
    {content.difference ? <section><h2>Process clarification</h2><p>{content.difference}</p></section> : null}
    <FreeStateSources code={code} />
  </main>;
}

export function FreeStateAssessment({ code }: { code: FreeStateCode }) {
  const content = freeStateContent[code]!;
  const site = freeStatePaths(content.slug);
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
    <h1>{content.name} Notary {content.processKind}</h1>
    <section id="assessment"><h2>Official assessment requirements</h2><p>{content.assessment}</p><p>{content.training}</p>
      {specs.length ? <ul>{specs.map(spec => <li key={spec}>{spec}</li>)}</ul> : null}
      <p><a href={content.officialNext.url}>{content.officialNext.label}</a></p>
      <p><Link href={site.become}>See when to take this step in the application process</Link></p>
    </section>
    <nav aria-label="Study topics"><h2>Study topics</h2><ul>{content.topics.map(topic => <li key={topic.id}><a href={`#${topic.id}`}>{topic.label}</a></li>)}</ul></nav>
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
    </section>)}
    <FreeStateSources code={code} />
  </main>;
}

export function FreeStateLaws({ code }: { code: FreeStateCode }) {
  const content = freeStateContent[code]!;
  const site = freeStatePaths(content.slug);
  const cards = fullStateCards[code] || [];
  const topics = content.topics.slice(1).flatMap(topic => {
    const card = cards.find(item => item.study === topic.id);
    return card ? [{ topic, card }] : [];
  });
  return <main className="wrap hero">
    <h1>{content.name} Notary Laws and Duties</h1>
    <p>Use these rules and official references when reviewing {content.name} notarial acts.</p>
    {topics.map(({ topic, card }) => <section className="card" key={topic.id}>
      <h2>{topic.label}</h2>
      <p>{card.rule}</p><p>{card.boundary}</p>
      <p><a href={card.sourceUrl}>{card.source}</a></p>
    </section>)}
    <section><h2>Remote authority</h2><p>{content.ron}</p></section>
    <p><Link href={site.study}>Read the full study chapters</Link> · <Link href={site.resources}>Browse official manuals and online services</Link></p>
    <FreeStateSources code={code} />
  </main>;
}
