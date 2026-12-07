export const CHECKOUT_TIMEOUT_MS = 25_000;

/** Stop awaiting non-abortable work, such as loading the Paddle SDK. */
export async function untilCheckoutAbort<T>(operation: Promise<T>, signal: AbortSignal): Promise<T> {
  let abort: (() => void) | undefined;
  const aborted = new Promise<never>((_, reject) => {
    abort = () => reject(signal.reason);
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort, { once: true });
  });
  try {
    return await Promise.race([aborted, operation]);
  } finally {
    if (abort) signal.removeEventListener("abort", abort);
  }
}
