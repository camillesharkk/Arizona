"use client";

import { useActionState } from "react";
import { moderateWebsiteReview } from "./actions";
import { reviewModerationCategories } from "./categories";

export function ReviewModerationForm({ id, hidden }: { id: string; hidden: boolean }) {
  const [result, action, busy] = useActionState(moderateWebsiteReview, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={hidden ? "restore" : "hide"} />
      {!hidden && (
        <label className="field">Moderation category
          <select name="category" defaultValue="" required>
            <option value="" disabled>Choose a reason</option>
            {Object.entries(reviewModerationCategories).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
      )}
      <label className="field">Internal reason
        <textarea name="reason" rows={2} maxLength={350} required />
      </label>
      <button className="btn btn-ghost" disabled={busy} type="submit">{busy ? "Saving…" : hidden ? "Restore review" : "Hide review"}</button>
      {result && <p role={result.ok ? "status" : "alert"}>{result.message}</p>}
    </form>
  );
}
