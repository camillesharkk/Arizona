import { createHash } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";

const host = "arizonanotaryprep.com";
const origin = `https://${host}`;
const endpoint = "https://api.indexnow.org/indexnow";
const key = process.env.INDEXNOW_KEY ?? "";
const [manifest, receiptPath] = process.argv.slice(2);
if (!manifest || !receiptPath) throw new Error("Usage: node scripts/seo-indexnow.mjs <release-manifest.json> <receipts.jsonl>");
if (!/^[a-f0-9]{32}$/.test(key)) throw new Error("Set INDEXNOW_KEY to the production verification key.");

const { release, urls } = JSON.parse(readFileSync(manifest, "utf8"));
if (!/^[a-f0-9]{40}$/.test(release ?? "") || !Array.isArray(urls) || !urls.length) {
  throw new Error("The manifest must have a full release SHA and a nonempty list of affected URLs.");
}
const candidates = [...new Set(urls.map((candidate) => {
  const url = new URL(candidate);
  if (url.origin !== origin || url.username || url.password || url.hash || url.search) {
    throw new Error("The manifest must contain only clean production canonical or historical URLs.");
  }
  return url.href;
}))].sort();
const accepted = new Set(existsSync(receiptPath)
  ? readFileSync(receiptPath, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse)
      .filter((entry) => entry.status === 200 || entry.status === 202).map((entry) => entry.batch)
  : []);

const verification = await fetch(`${origin}/${key}.txt`, { redirect: "manual", signal: AbortSignal.timeout(15000) })
  .catch(() => null);
if (verification?.status !== 200 || (await verification.text()).trim() !== key) {
  throw new Error("Production did not serve the correct IndexNow verification file.");
}

const batchSize = 250;
for (let offset = 0; offset < candidates.length; offset += batchSize) {
  const urlList = candidates.slice(offset, offset + batchSize);
  const batch = createHash("sha256").update(JSON.stringify([release, urlList])).digest("hex");
  if (accepted.has(batch)) continue;
  let complete = false;
  for (let attempt = 1; attempt <= 4 && !complete; attempt++) {
    const response = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, urlList }),
      signal: AbortSignal.timeout(20000),
    }).catch(() => null);
    const status = response?.status ?? null;
    complete = status === 200 || status === 202;
    appendFileSync(receiptPath, JSON.stringify({
      release, batch, timestamp: new Date().toISOString(), count: urlList.length,
      status, attempt, requestId: response?.headers.get("x-request-id") ?? null,
    }) + "\n");
    if (complete) break;
    if (status !== null && status !== 429 && status < 500) break;
    if (attempt < 4) {
      const retry = response?.headers.get("retry-after") ?? "";
      const retryMs = /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now();
      if (retryMs > 60000) break;
      await wait(Math.max(1000 * 2 ** (attempt - 1), retryMs || 0));
    }
  }
  if (!complete) throw new Error(`IndexNow did not accept batch ${batch}. See the receipt for status.`);
}
console.log(`Checked IndexNow receipt coverage for ${candidates.length} affected URLs.`);
