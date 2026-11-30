import { homeTrustEvidence, homeTrustMetrics } from "@/data/home-trust";

export function EditorialHomeTrust() {
  return (
    <section className="editorial-wrap editorial-section learner-trust" aria-labelledby="learner-trust-heading">
      <div className="learner-trust-intro">
        <div>
          <p className="editorial-kicker"><span />Why study with RekaExam</p>
          <h2 id="learner-trust-heading">Prepare with clarity. Practice with confidence.</h2>
          <p>State-specific practice, clear explanations, and insights from fellow learners.</p>
        </div>
        <p className="learner-edition">December 2026 edition</p>
      </div>
      <dl className="learner-stats">
        {homeTrustMetrics.map(([value, label]) => (
          <div className="editorial-card learner-stat" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="learner-evidence-grid">
        {homeTrustEvidence.map(item => (
          <article className="editorial-card learner-evidence" key={item.title}>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <a href={item.href}>{item.label} <span aria-hidden="true">→</span></a>
          </article>
        ))}
      </div>
      <a className="editorial-hero-link" href="#state-selection">Choose your state to practice by topic <span aria-hidden="true">↗</span></a>
    </section>
  );
}
