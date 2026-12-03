"""Check public external source link transport from a seo-crawl.py JSON file."""

import argparse
import csv
import json
import random
import threading
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urldefrag, urljoin, urlsplit

import requests


PORTAL_HOSTS = {
    "classmarker.com", "cpshr.us", "ehawaii.gov", "nationalnotary.org",
    "ncard.us", "njportal.com", "notary.net", "notarypublicunderwriters.com",
    "nvsos-training.com", "pearsonvue.com", "proprofs.com",
}
TEMPORARY = {408, 425, 429, 500, 502, 503, 504}


def external_links(crawl):
    own_host = urlsplit(crawl["origin"]).hostname.removeprefix("www.")
    paths = defaultdict(set)
    for row in crawl["rows"]:
        for link in set(row.get("links", ())) | set(row.get("main_links", ())):
            parsed = urlsplit(urljoin(crawl["origin"], link))
            if parsed.scheme in {"http", "https"} and parsed.hostname and parsed.hostname.removeprefix("www.") != own_host:
                paths[parsed.geturl()].add(row["path"])
    return paths


def is_official(url):
    host = urlsplit(url).hostname
    return host.endswith((".gov", ".edu", ".us")) or any(
        host == portal or host.endswith("." + portal) for portal in PORTAL_HOSTS
    )


def inspect(url, host_slots):
    headers = {"User-Agent": "NotaryExamPrep public source link audit"}
    with host_slots:
        for attempt in (1, 2):
            try:
                with requests.get(url, headers=headers, timeout=(6, 10), stream=True) as response:
                    status = response.status_code
                    retry_after = response.headers.get("Retry-After", "")
                    delay = int(retry_after) if retry_after.isdigit() else 2
                    if status not in TEMPORARY or attempt == 2 or delay > 15:
                        return {
                            "status": status,
                            "final_url": response.url,
                            "content_type": response.headers.get("Content-Type", "").split(";", 1)[0],
                            "redirects": " > ".join(str(h.status_code) for h in response.history),
                            "attempts": attempt,
                            "detail": f"Retry-After {retry_after}" if status in TEMPORARY and retry_after else "",
                        }
            except requests.RequestException as error:
                if attempt == 2:
                    return {"status": "error", "detail": type(error).__name__, "attempts": attempt}
                delay = 2
            time.sleep(delay)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("crawl", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--workers", type=int, default=24)
    parser.add_argument("--include", type=Path, help="Additional newline-separated source URLs to check")
    cache = parser.add_mutually_exclusive_group()
    cache.add_argument("--reuse", type=Path, help="Reuse HTTP 200 observations from an earlier inventory")
    cache.add_argument("--reuse-same-run", type=Path, help="Reuse attempted transport outcomes from this audit run")
    args = parser.parse_args()
    crawl = json.loads(args.crawl.read_text(encoding="utf-8-sig"))
    paths = external_links(crawl)
    for url in args.include.read_text(encoding="utf-8-sig").splitlines() if args.include else ():
        if url.strip():
            paths[url.strip()].add("(editorial source review)")

    cols = ["observed_at_utc", "url", "status", "final_url", "content_type", "redirects", "attempts", "detail", "site_paths"]
    scoped = {urldefrag(url).url for url in paths if is_official(url)}
    results = {}
    prior_inventory = args.reuse_same_run or args.reuse
    if prior_inventory:
        with prior_inventory.open(newline="", encoding="utf-8-sig") as previous:
            for row in csv.DictReader(previous):
                url = urldefrag(row["url"]).url
                can_reuse = bool(row["attempts"]) if args.reuse_same_run else row["status"] == "200"
                if can_reuse and url in scoped:
                    results[url] = {key: row[key] for key in cols if key not in {"url", "site_paths"}}

    reused = len(results)
    targets = sorted(scoped - results.keys())
    random.Random(0).shuffle(targets)
    host_slots = {urlsplit(url).hostname: threading.Semaphore(2) for url in targets}
    observed = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        results.update(zip(targets, pool.map(lambda url: inspect(url, host_slots[urlsplit(url).hostname]), targets)))

    args.output.parent.mkdir(parents=True, exist_ok=True)
    totals = Counter()
    with args.output.open("w", newline="", encoding="utf-8-sig") as output:
        writer = csv.DictWriter(output, fieldnames=cols)
        writer.writeheader()
        for url, referring in sorted(paths.items()):
            result = results.get(urldefrag(url).url, {"status": "outside-source-scope"})
            totals[str(result["status"])] += 1
            writer.writerow({"observed_at_utc": observed, "url": url, **result, "site_paths": " | ".join(sorted(referring))})
    print(json.dumps({"observed_at_utc": observed, "checked_targets": len(targets), "reused_targets": reused, "url_rows": len(paths), "statuses": totals}))


if __name__ == "__main__":
    main()
