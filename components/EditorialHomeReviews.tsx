"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { PublicAvatar } from "@/components/PublicAvatar";
import { homeWebsiteRating } from "@/data/home-trust";
import type { PublicWebsiteReview } from "@/lib/website-review-model";

function Stars({ value }: { value: number }) {
  return (
    <span className="learner-stars" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <span className="learner-star" key={index}>
          ☆<span style={{ inlineSize: `${Math.round(Math.min(1, Math.max(0, value - index)) * 100)}%` }}>★</span>
        </span>
      ))}
    </span>
  );
}

function slideStart(track: HTMLDivElement, index: number) {
  return track.children[index].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left;
}

export function EditorialHomeReviews({ featured, latest, unavailable }: {
  featured: PublicWebsiteReview[];
  latest: PublicWebsiteReview[];
  unavailable: boolean;
}) {
  const total = featured.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const requested = useRef<number | null>(null);
  const [current, setCurrent] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let timer: number | undefined;
    const settle = () => {
      const index = requested.current ?? featured.reduce((nearest, _, candidate) => {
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
  }, [featured, total]);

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
    <section className="editorial-wrap editorial-section learner-trust learner-experiences">
      <div className="learner-rating" role="img" aria-label={`Website rating: ${homeWebsiteRating.value} out of 5`}>
        <Stars value={homeWebsiteRating.value} />
        <span><strong>{homeWebsiteRating.value}/5</strong> · Website rating</span>
      </div>
      <section className="learner-reviews" aria-labelledby="learner-experiences" aria-roledescription={total ? "carousel" : undefined}>
        <div className="learner-reviews-header">
          <div>
            <h2 id="learner-experiences">Featured learner reviews</h2>
            <p>Feedback on state-specific practice and explanations.</p>
          </div>
          <div className="learner-review-links">
            <a className="btn btn-ghost" href="/reviews/">Read all reviews</a>
            <a className="btn btn-primary" href="/reviews/?write=1#write-review">Write a review</a>
          </div>
        </div>
        {total > 0 ? <>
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
          {featured.map((review, index) => (
            <article className="editorial-card learner-review clarity-mask" key={review.id}
              role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${total}`}>
              <ReviewContent review={review} />
            </article>
          ))}
        </div>

        <div className="learner-review-markers" role="group" aria-label="Choose a review">
          {featured.map((review, index) => (
            <button key={review.id} type="button" aria-label={`Go to review ${index + 1}: ${review.name}`}
              aria-controls="learner-review-cards" aria-current={current === index || undefined} onClick={() => goTo(index)}>
              <span aria-hidden="true">{index + 1}</span>
            </button>
          ))}
        </div>
        <span role="status" className="visually-hidden">{announcement}</span>
        </> : <p>{unavailable ? "Featured reviews are temporarily unavailable." : "No featured reviews to show."}</p>}
      </section>
      <section className="learner-latest" aria-labelledby="learner-latest-heading">
        <h2 id="learner-latest-heading">Latest reviews</h2>
        {latest.length > 0 ? (
          <div className="learner-evidence-grid">
            {latest.map(review => (
              <article className="editorial-card learner-review clarity-mask" key={review.id}>
                <ReviewContent review={review} />
              </article>
            ))}
          </div>
        ) : <p>{unavailable ? "Latest reviews are temporarily unavailable." : "No reviews submitted yet."}</p>}
      </section>
    </section>
  );
}

function ReviewContent({ review }: { review: PublicWebsiteReview }) {
  const text = review.paraphrased
    ? <p className="learner-review-text"><strong>Paraphrased</strong> · {review.text}</p>
    : <blockquote className="learner-review-text">“{review.text}”</blockquote>;

  return (
    <>
      <header className="learner-review-person">
        <PublicAvatar name={review.name} src={review.avatarUrl} size={56} />
        <div>
          <h3>{review.name}</h3>
          {review.location && <p>{review.location}</p>}
        </div>
      </header>
      <p className="learner-review-score"><Stars value={review.rating} /><span>{review.rating}/5</span></p>
      {review.text.length <= 280 ? text : (
        <details className="learner-review-more">
          <summary><span className="learner-review-preview">{review.text.slice(0, 180).trimEnd()}… </span><span className="learner-expand">Read more</span><span className="learner-collapse">Show less</span></summary>
          {text}
        </details>
      )}
    </>
  );
}
