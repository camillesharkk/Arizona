import assert from "node:assert/strict";
import { waitingPhase, WAIT_FEEDBACK_MS, WAIT_DETAIL_MS, WAIT_LONG_MS, READ_TIMEOUT_MS } from "../lib/loading-policy.ts";
assert.deepEqual([WAIT_FEEDBACK_MS, WAIT_DETAIL_MS, WAIT_LONG_MS], [300, 3000, 10000]);
for (const [delay, expected] of [[0, "initial"], [299, "initial"], [300, "loading"], [2999, "loading"], [3000, "detailed"], [9999, "detailed"], [10000, "long"]]) {
  assert.equal(waitingPhase(delay), expected);
}
assert.ok(READ_TIMEOUT_MS > WAIT_LONG_MS);
console.log("Wait thresholds and separate read timeout verified.");
