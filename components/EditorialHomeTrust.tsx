"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { learnerReviews } from "@/data/home-learner-reviews";

const counts = [
  ["6 years", "Focused on exam preparation"],
  ["200+", "Practice questions in most supported states"],
  ["100+", "Social media study guides collected"],
  ["3,000+", "People helped"],
] as const;
const total = learnerReviews.length;
const average = learnerReviews.reduce((sum, review) => sum + review.rating, 0) / total;

function Stars({ value }: { value: number }) {
  return (
    <span className="learner-stars" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <span className="learner-star" key={index}>
          ☆<span style={{ inlineSize: `${Math.min(1, Math.max(0, value - index)) * 100}%` }}>★</span>
        </span>
      ))}
    </span>
  );
}

function slideStart(track: HTMLDivElement, index: number) {
  return track.children[index].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left;
}

export function EditorialHomeTrust() {
  const trackRef = useRef<HTMLDivElement>(null);
  const requested = useRef<number | null>(null);
  const [current, setCurrent] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let timer: number | undefined;
    const settle = () => {
      const index = requested.current ?? learnerReviews.reduce((nearest, _, candidate) => {
        return Math.abs(slideStart(track, candidate) - track.scrollLeft) <
          Math.abs(slideStart(track, nearest) - track.scrollLeft) ? candidate : nearest;
      }, 0);
      requested.current = null;
      setCurrent(index);
      setAnnouncement(`Review ${index + 1} of ${total}`);
    };
    const defer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 120);
    };
    const event = "onscrollend" in track ? "scrollend" : "scroll";
    const handler = event === "scrollend" ? settle : defer;
    track.addEventListener(event, handler, { passive: true });
    return () => {
      track.removeEventListener(event, handler);
      window.clearTimeout(timer);
    };
  }, []);

  function goTo(index: number) {
    const track = trackRef.current;
    if (!track || index < 0 || index >= total) return;
    const left = Math.min(slideStart(track, index), track.scrollWidth - track.clientWidth);
    setCurrent(index);
    if (Math.abs(left - track.scrollLeft) < 1) {
      requested.current = null;
      setAnnouncement(`Review ${index + 1} of ${total}`);
      return;
    }
    requested.current = index;
    track.scrollTo({ left });
  }

  function onTrackKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const active = requested.current ?? current;
    const destinations: Partial<Record<string, number>> = {
      ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: total - 1,
    };
    const destination = destinations[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    goTo(destination);
  }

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
        {counts.map(([value, label]) => (
          <div className="editorial-card learner-stat" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <section className="learner-reviews" aria-labelledby="learner-experiences" aria-roledescription="carousel">
        <div className="learner-reviews-header">
          <div>
            <h2 id="learner-experiences">Learner experiences</h2>
            <p>Feedback on state-specific practice and explanations.</p>
          </div>
          <a className="learner-rating" href="#learner-review-cards"
            aria-label={`${average} out of 5, based on these ${total} reviews`}>
            <Stars value={average} />
            <span><strong>{average}/5</strong> · Based on these {total} reviews</span>
          </a>
        </div>

        <div className="learner-review-bar">
          <p>Edited for clarity and length.</p>
          <div className="learner-review-controls">
            <span aria-hidden="true">{current + 1} of {total}</span>
            <button type="button" className="btn btn-ghost" aria-label="Previous review" aria-controls="learner-review-cards"
              aria-disabled={current === 0} onClick={() => goTo((requested.current ?? current) - 1)}>←</button>
            <button type="button" className="btn btn-ghost" aria-label="Next review" aria-controls="learner-review-cards"
              aria-disabled={current === total - 1} onClick={() => goTo((requested.current ?? current) + 1)}>→</button>
          </div>
        </div>

        <div className="learner-review-track" id="learner-review-cards" ref={trackRef} tabIndex={0}
          role="group" aria-label="Learner reviews" onKeyDown={onTrackKey}>
          {learnerReviews.map((review, index) => (
            <article className="editorial-card learner-review" key={review.id}
              role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${total}`}>
              <header className="learner-review-person">
                <img src={`/images/learner-reviews/${review.id}.webp`} width={56} height={56} alt="" loading="lazy" decoding="async" />
                <div>
                  <h3>{review.name}</h3>
                  <p>{review.location}</p>
                </div>
              </header>
              <p className="learner-review-score"><Stars value={review.rating} /><span>{review.rating}/5</span></p>
              {review.paraphrased
                ? <p className="learner-review-text"><strong>Paraphrased</strong> · {review.text}</p>
                : <blockquote className="learner-review-text">“{review.text}”</blockquote>}
            </article>
          ))}
        </div>

        <div className="learner-review-markers" role="group" aria-label="Choose a review">
          {learnerReviews.map((review, index) => (
            <button key={review.id} type="button" aria-label={`Go to review ${index + 1}: ${review.name}`}
              aria-controls="learner-review-cards" aria-current={current === index || undefined} onClick={() => goTo(index)}>
              <span aria-hidden="true">{index + 1}</span>
            </button>
          ))}
        </div>
        <span role="status" className="visually-hidden">{announcement}</span>
      </section>

      <details className="learner-review-disclosure">
        <summary>About these reviews</summary>
        <p>The rating is the average of the eight reviews shown here. The reviewers agreed to share their names, photos, and feedback about using RekaExam. RekaExam supplied the four figures shown above. Those figures have not been independently verified.</p>
        <h3>How we edited the reviews</h3>
        <p>We removed a reference to passing on the first try from the Florida review because it was unclear which test the reviewer meant. In the Washington review, we removed a reference to going into the exam and kept the feedback on rules and practice. We summarized the Massachusetts review in the editor’s own words, keeping the study topics and removing claims about passing and official exam alignment. In the Texas review, we shortened “I felt fully prepared on test day!” to “I felt fully prepared!” We kept all eight original ratings, including the three- and four-star reviews.</p>
      </details>
    </section>
  );
}
