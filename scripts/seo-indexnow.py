"""Submit changed Notary Exam Prep URLs after production acceptance."""

import argparse
import hashlib
import json
import os
import re
import time
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlsplit

import requests


HOST = 'arizonanotaryprep.com'
ORIGIN = f'https://{HOST}'
ENDPOINT = 'https://api.indexnow.org/indexnow'
ACCEPTED = {200, 202}
BATCH_SIZE = 250


def retry_delay(header, attempt):
    if header.isdigit():
        seconds = int(header)
    else:
        try:
            seconds = (parsedate_to_datetime(header) - datetime.now(timezone.utc)).total_seconds()
        except (TypeError, ValueError):
            seconds = 0
    return max(2 ** (attempt - 1), seconds)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('receipts', type=Path)
    args = parser.parse_args()
    key = os.environ.get('INDEXNOW_KEY', '')
    if not re.fullmatch(r'[a-f0-9]{32}', key):
        parser.error('Set INDEXNOW_KEY to the production verification key.')
    manifest = json.loads(args.manifest.read_text(encoding='utf-8-sig'))
    release, urls = manifest.get('release', ''), manifest.get('urls')
    if not re.fullmatch(r'[a-f0-9]{40}', release) or not isinstance(urls, list) or not urls:
        parser.error('Use a full release SHA and a nonempty list of affected URLs.')
    for candidate in urls:
        url = urlsplit(candidate)
        if url.scheme != 'https' or url.netloc != HOST or url.query or url.fragment or not url.path:
            parser.error('Only clean canonical or historical production URLs are allowed.')

    accepted = set()
    if args.receipts.exists():
        with args.receipts.open(encoding='utf-8') as receipts:
            accepted = {row['batch'] for row in map(json.loads, filter(str.strip, receipts))
                        if row['status'] in ACCEPTED}

    with requests.Session() as client:
        try:
            check = client.get(f'{ORIGIN}/{key}.txt', timeout=15, allow_redirects=False)
        except requests.RequestException:
            parser.error('Could not reach the production verification file.')
        if check.status_code != 200 or check.text.strip() != key:
            parser.error(f'Production verification did not match (HTTP {check.status_code}).')

        candidates = sorted(set(urls))
        for offset in range(0, len(candidates), BATCH_SIZE):
            batch_urls = candidates[offset:offset + BATCH_SIZE]
            batch = hashlib.sha256(json.dumps([release, batch_urls], separators=(',', ':')).encode()).hexdigest()
            if batch in accepted:
                continue
            for attempt in range(1, 5):
                response = None
                try:
                    response = client.post(ENDPOINT, json={'host': HOST, 'key': key, 'urlList': batch_urls},
                                           timeout=20, allow_redirects=False)
                except requests.RequestException:
                    pass
                status = response.status_code if response is not None else None
                headers = response.headers if response is not None else {}
                with args.receipts.open('a', encoding='utf-8') as receipts:
                    receipts.write(json.dumps({
                        'release': release, 'batch': batch, 'timestamp': datetime.now(timezone.utc).isoformat(),
                        'count': len(batch_urls), 'status': status, 'attempt': attempt,
                        'requestId': headers.get('x-request-id'),
                    }) + '\n')
                if status in ACCEPTED:
                    break
                delay = retry_delay(headers.get('Retry-After', ''), attempt)
                if attempt == 4 or delay > 60 or (status is not None and status != 429 and status < 500):
                    parser.error(f'IndexNow did not accept batch {batch}. See the receipt.')
                time.sleep(delay)
    print(f'Checked IndexNow receipt coverage for {len(candidates)} affected production URLs.')


if __name__ == '__main__':
    main()
