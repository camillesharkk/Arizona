import styles from "./reviews.module.css";

export default function ReviewsLoading() {
  return <main className={styles.canvas}><div className={`wrap ${styles.page}`}><h1>Learner reviews</h1><p role="status">Loading reviews…</p></div></main>;
}
