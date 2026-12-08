import { publicBrand } from "@/lib/brand";
import { homeTrustEvidence } from "@/data/home-trust";

export function EditorialHomeTrust({ examMode = false }: { examMode?: boolean }) {
  return (
    <section className="editorial-wrap editorial-section learner-trust" aria-labelledby="learner-trust-heading">
      <div className="learner-trust-intro">
        <div>
          <h2 id="learner-trust-heading">How to study with {publicBrand}</h2>
        </div>
      </div>
      <div className="learner-evidence-grid">
        {homeTrustEvidence.map(item => (
          <article className="editorial-card learner-evidence" key={item.title}>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <a href={item.href}>{item.label} <span aria-hidden="true">→</span></a>
          </article>
        ))}
      </div>
      <a className="editorial-hero-link" href="#state-selection">{examMode ? "Choose your exam to explore practice tools" : "Choose your state to practice by topic"} <span aria-hidden="true">↗</span></a>
    </section>
  );
}
