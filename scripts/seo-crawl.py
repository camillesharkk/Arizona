import argparse
import concurrent.futures
import hashlib
import json
import re
import threading
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

import requests
from bs4 import BeautifulSoup


parser = argparse.ArgumentParser()
parser.add_argument('origin')
parser.add_argument('output', type=Path)
parser.add_argument('--paths', type=Path, help='Newline-separated historical paths to recheck')
parser.add_argument('--workers', type=int, default=8)
args = parser.parse_args()
canonical_origin = 'https://arizonanotaryprep.com'
local = threading.local()


def fetch(path):
    if not hasattr(local, 'session'):
        local.session = requests.Session()
    for attempt in range(3):
        try:
            response = local.session.get(args.origin + path, timeout=(5, 15))
            if response.status_code not in {429, 500, 502, 503, 504} or attempt == 2:
                return response
        except requests.RequestException:
            if attempt == 2:
                raise
        threading.Event().wait(1 + attempt)


def normalize(text):
    return ' '.join(text.split())


def scan(path):
    row = {'path': path}
    try:
        response = fetch(path)
        row.update(status=response.status_code, final=response.url,
                   redirects=[{'status': r.status_code, 'location': r.headers.get('location')} for r in response.history],
                   x_robots=response.headers.get('x-robots-tag'), mitigation=response.headers.get('x-vercel-mitigated'))
        if 'text/html' not in response.headers.get('content-type', ''):
            return row
        soup = BeautifulSoup(response.content, 'lxml')
        row['links'] = sorted({a['href'] for a in soup.select('a[href]')
                               if not a.find_parent(['noscript', 'template'])})
        row['og_url'] = [a.get('content') for a in soup.select('meta[property="og:url"]')]
        row['language'] = soup.html.get('lang') if soup.html else None
        row['all_images'] = [{'src': n.get('src'), 'alt': n.get('alt')} for n in soup.select('img') if not n.find_parent('noscript')]
        row['canonical'] = [a.get('href') for a in soup.select('link[rel~=canonical]')]
        row['robots'] = [a.get('content') for a in soup.select('meta[name=robots]')]
        row['title'] = [normalize(a.get_text()) for a in soup.select('title')]
        row['description'] = [normalize(a.get('content', '')) for a in soup.select('meta[name=description]')]
        row['jsonld'] = []
        for script in soup.select('script[type="application/ld+json"]'):
            try:
                row['jsonld'].append(json.loads(script.string or ''))
            except ValueError:
                row['jsonld'].append({'error': 'invalid JSON-LD'})
        main = soup.find('main')
        if main:
            row['headings'] = [normalize(h.get_text(' ')) for h in main.select('h1')]
            row['samples'] = [{
                'id': a['id'], 'answer': a.p.get_text(' ', strip=True) if a.p else '',
                'explanation': normalize(a.select_one('details').get_text(' ')) if a.select_one('details') else '',
                'sources': [l['href'] for l in a.select('a[href^="https://"]')],
            } for a in main.select('article[id^=sample-]')]
            row['images'] = [{'src': n.get('src'), 'alt': n.get('alt')} for n in main.select('img')]
            for child in main.select('nav, aside, footer, script, style, template, noscript, [hidden], [role=status], [aria-label="Continue studying"]'):
                child.decompose()
            body = normalize(main.get_text(' '))
            row['body_hash'] = hashlib.sha256(body.encode()).hexdigest()
            row['body_words'] = len(body.split())
            row['excerpt'] = body[:600]
            row['contains_han'] = bool(re.search(r'[\u3400-\u9fff]', body))
            row['placeholder'] = bool(re.search(r'\b(lorem ipsum|internal note\s*:|insert text here)\b', body, re.I))
            tokens = re.findall(r"[a-z0-9]+", body.lower())
            row['shingles'] = sorted({hashlib.blake2s(' '.join(tokens[i:i+5]).encode(), digest_size=6).hexdigest()
                                      for i in range(len(tokens)-4)})
            row['faq_count'] = sum(1 for n in main.select('details summary') if normalize(n.get_text(' ')).endswith('?'))
            for graph in row['jsonld']:
                if isinstance(graph, dict) and graph.get('@type') == 'FAQPage':
                    row['faq_mismatches'] = [item['name'] for item in graph.get('mainEntity', [])
                                             if normalize(item['name']) not in body or normalize(item['acceptedAnswer']['text']) not in body]
            row['main_links'] = sorted({a['href'] for a in main.select('a[href]')})
    except requests.RequestException as exc:
        row['error'] = str(exc)
    return row


sitemap = fetch('/sitemap.xml')
robots = fetch('/robots.txt')
paths = []
lastmod = {}
if sitemap.ok:
    for node in ElementTree.fromstring(sitemap.content).findall('.//{*}url'):
        location = node.findtext('{*}loc')
        path = urlsplit(location).path or '/'
        paths.append(path)
        lastmod[path] = node.findtext('{*}lastmod')
seed = ['/reviews/', '/community-insights/', '/login/', '/register/', '/contact/', '/wrong-answers/', '/daily-study/', '/account/']
seed += [path.removesuffix('exam-guide/') + 'passing-score/' for path in paths if path.endswith('/exam-guide/') and path.count('/') == 3]
seed += [path + '?mode=quick&start=1' for path in paths if path.endswith('/practice/') or path == '/arizona-notary-practice-test/']
seed += ['/reviews/?page=2', '/community-insights/?sourcesPage=2', '/community-insights/?sourcesPage=3']
seed += ['/arizona/', '/arizona-notary-courses/', '/arizona-notary-training/',
         '/arizona-notary-exam-practice-test/', '/arizona-notary-exam-questions-and-answers/',
         '/arizona/practice-test/', '/arizona/exam-questions/', '/arizona/study-guide/',
         '/arizona/exam-guide/', '/arizona/wrong-answers/', '/arizona/account/', '/legal/contact/',
         '/forgot-password/', '/reset-password/']
if args.paths:
    seed += [line for line in args.paths.read_text(encoding='utf-8-sig').splitlines()
             if line.startswith('/') and not line.startswith('//')]
with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
    rows = list(pool.map(scan, dict.fromkeys(['/', *paths, *seed])))
    known = {row['path'] for row in rows}
    frontier = rows
    while frontier:
        extra = set()
        for row in frontier:
            for href in row.get('links', []):
                target = urlsplit(urljoin(canonical_origin + row['path'], href))
                if (target.hostname == 'arizonanotaryprep.com' and target.path.endswith('/')
                        and target.path not in known and not target.path.startswith(('/api/', '/admin/'))):
                    extra.add(target.path)
        known.update(extra)
        frontier = list(pool.map(scan, sorted(extra)))
        rows.extend(frontier)

args.output.write_text(json.dumps({'origin': args.origin, 'observed_at_utc': datetime.now(timezone.utc).isoformat(),
                                  'sitemap_status': sitemap.status_code,
                                  'robots_status': robots.status_code, 'robots': robots.text, 'sitemap': paths, 'lastmod': lastmod,
                                  'rows': rows}, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'Sitemap {sitemap.status_code}: {len(paths)} entries, {len(rows)} URLs requested')
