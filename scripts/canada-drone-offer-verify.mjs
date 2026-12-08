import assert from "node:assert/strict";
import { canadaDroneAccessExpiry, canadaDroneOffer } from "../lib/canada-drone-offer.ts";

assert.deepEqual(canadaDroneOffer, { amountMinor: 3990, currency: "CAD", accessDays: 90 });

const springGrant = new Date("2026-03-08T01:30:00-05:00");
assert.equal(canadaDroneAccessExpiry(springGrant).toISOString(), "2026-06-06T06:30:00.000Z");
assert.equal(springGrant.toISOString(), "2026-03-08T06:30:00.000Z");

const yearEndGrant = new Date("2026-12-31T23:59:59.999Z");
assert.equal(canadaDroneAccessExpiry(yearEndGrant).toISOString(), "2027-03-31T23:59:59.999Z");
assert.throws(() => canadaDroneAccessExpiry(new Date(NaN)), RangeError);

console.log("Canadian drone offer verified: CAD 39.90 and 90 continuous days from confirmed grant.");
