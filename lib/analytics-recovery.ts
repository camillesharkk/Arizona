import { hasUnconfirmedPendingPurchase, recoverPendingPurchase } from "./analytics.ts";
import { paths } from "./paths.ts";

/** Starts at mount, on checkout completion, and when the user returns. */
export function observePendingPurchases() {
  let stopped = false;
  let inFlight = false;
  let attempts = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const controller = new AbortController();
  const poll = async () => {
    if (window.location.pathname === paths.dashboard && new URLSearchParams(window.location.search).get("checkout") === "success") return;
    if (stopped || inFlight || !hasUnconfirmedPendingPurchase()) return;
    inFlight = true;
    attempts += 1;
    let done = false;
    try {
      const res = await fetch("/api/billing/access/?summary=1", { cache: "no-store", signal: controller.signal });
      if (stopped || res.status === 401) { done = true; return; }
      if (res.ok) {
        const access = await res.json();
        if (stopped) return;
        if (Array.isArray(access.orders)) recoverPendingPurchase(access.orders, access.lifetimePro === true);
        done = !hasUnconfirmedPendingPurchase();
      }
    } catch { /* Analytics must not affect the page or payment. */ }
    finally {
      inFlight = false;
      if (!stopped && !done && attempts < 20) timer = setTimeout(poll, 3000);
    }
  };
  const restart = () => {
    if (timer) clearTimeout(timer);
    attempts = 0;
    void poll();
  };
  void poll();
  window.addEventListener("az:checkout-change", restart);
  window.addEventListener("focus", restart);
  window.addEventListener("storage", restart);
  return () => {
    stopped = true;
    controller.abort();
    if (timer) clearTimeout(timer);
    window.removeEventListener("az:checkout-change", restart);
    window.removeEventListener("focus", restart);
    window.removeEventListener("storage", restart);
  };
}
