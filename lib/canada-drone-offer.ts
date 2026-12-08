export const canadaDroneOffer = Object.freeze({
  amountMinor: 3990,
  currency: "CAD",
  accessDays: 90,
} as const);

const millisecondsPerDay = 24 * 60 * 60 * 1000;

export function canadaDroneAccessExpiry(confirmedGrantAt: Date): Date {
  const expiry = new Date(confirmedGrantAt.getTime() + canadaDroneOffer.accessDays * millisecondsPerDay);
  if (!Number.isFinite(expiry.getTime())) {
    throw new RangeError("The confirmed grant must have a valid access expiry.");
  }
  return expiry;
}
