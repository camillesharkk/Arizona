import argparse
import csv
import json
from collections import defaultdict, deque
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from zipfile import ZipFile


ORIGIN = 'https://arizonanotaryprep.com'
STATE_NAMES = ('arizona arkansas california colorado connecticut hawaii illinois indiana '
               'louisiana maine maryland missouri montana nebraska nevada new-jersey '
               'new-mexico new-york north-carolina ohio oregon pennsylvania rhode-island texas utah '
               'vermont wisconsin wyoming').split()
PAGE_TASKS = {
    '': ('state hub', 'Choose a study or commission route', 'notary prep'),
    'practice': ('practice', 'Start a practice session', 'notary practice test'),
    'questions': ('sample bank', 'Read sample questions and explanations', 'notary exam questions'),
    'become-a-notary': ('application', 'Apply for a traditional commission', 'how to become a notary'),
    'exam-guide': ('exam guide', 'Find the official assessment workflow', 'notary exam guide'),
    'passing-score': ('passing score', 'Understand exam scores, results and retakes', 'notary exam passing score'),
    'laws': ('laws', 'Read applicable rules and duties', 'notary laws'),
    'new-laws': ('laws', 'Read rule changes and official evidence', 'notary laws'),
    'resources': ('resources', 'Find official materials and topic guides', 'official notary resources'),
    'study-guide': ('study guide', 'Study state rules by chapter', 'notary study guide'),
    'study-cards': ('study cards', 'Review and recall rule distinctions', 'notary study cards'),
    'pricing': ('pricing', 'Compare published access and plans', 'notary exam prep pricing'),
}
AZ_ROUTES = {
    'arizona-notary-exam': '', 'arizona-notary-practice-test': 'practice',
    'arizona-notary-exam-questions': 'questions', 'arizona-notary-study-guide': 'study-guide',
    'arizona-notary-study-cards': 'study-cards', 'arizona-notary-exam-prep': 'exam-guide',
    'arizona-notary-exam-passing-score': 'passing-score',
}


def load(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def first(row, key):
    return next(iter(row.get(key, [])), '')


def with_root_slash(url):
    return ORIGIN + '/' if url == ORIGIN else url


def classify(path, row):
    parts = path.strip('/').split('/')
    head = parts[0]
    state = head if head in STATE_NAMES else ('arizona' if 'arizona' in head else '')
    location = state.replace('-', ' ').title()
    route = parts[1] if len(parts) > 1 else AZ_ROUTES.get(head, '')
    if path == '/':
        return '', 'national hub', 'Find notary public practice by state', 'notary practice tests by state'
    if state and route in PAGE_TASKS and (
        head in AZ_ROUTES or (head == state and len(parts) <= 2)
    ):
        kind, task, cluster = PAGE_TASKS[route]
        return location, kind, task, f'{location} {cluster}'
    if state:
        return location, 'topic guide', 'Resolve the specific topic in the heading', first(row, 'headings')
    site_tasks = {
        '/community-insights/': ('community', 'Find sourced learning topics and discussions', 'notary community insights'),
        '/reviews/': ('reviews', 'Read learner feedback', 'notary exam prep reviews'),
        '/pricing/': PAGE_TASKS['pricing'],
    }
    return ('', *site_tasks.get(path, ('site utility', 'Find the service named in the heading', first(row, 'headings'))))


def write_csv(path, header, records):
    with path.open('w', encoding='utf-8-sig', newline='') as output:
        writer = csv.writer(output)
        writer.writerow(header)
        writer.writerows(records)


parser = argparse.ArgumentParser()
parser.add_argument('snapshot', type=Path)
parser.add_argument('output', type=Path)
parser.add_argument('--baseline', type=Path)
parser.add_argument('--legacy-groups', type=Path)
parser.add_argument('--manifest', type=Path)
parser.add_argument('--release')
parser.add_argument('--gsc-export', type=Path, help='GSC Performance CSV ZIP, filtered to the desired scope')
parser.add_argument('--gsc-period', help='Date interval and filters for the GSC ZIP')
args = parser.parse_args()
snapshot = load(args.snapshot)
rows = {row['path']: row for row in snapshot['rows']}
sitemap = set(snapshot['sitemap'])
baseline = {row['path']: row for row in load(args.baseline)['rows']} if args.baseline else {}
args.output.mkdir(parents=True, exist_ok=True)
gsc_pages = {}
if args.gsc_export and args.gsc_period:
    with ZipFile(args.gsc_export) as archive:
        file = next(name for name in archive.namelist() if name.casefold() in ('pages.csv', '\u7f51\u9875.csv'))
        values = csv.reader(archive.read(file).decode('utf-8-sig').splitlines())
        next(values)
        gsc_pages = {with_root_slash(url): (clicks, impressions) for url, clicks, impressions, *_ in values}

depth = {'/': (0, '')}
queue = deque(['/'])
while queue:
    source = queue.popleft()
    for href in rows.get(source, {}).get('links', []):
        url = urlsplit(urljoin(ORIGIN + source, href))
        target = url.path
        if url.netloc != urlsplit(ORIGIN).netloc or target in depth or url.query:
            continue
        row = rows.get(target, {})
        if row.get('status') == 200 and not row.get('redirects'):
            depth[target] = (depth[source][0] + 1, source)
            queue.append(target)

records = []
redirects = []
changed = []
missing_dates = []
problems = []
for path, row in sorted(rows.items()):
    source = ORIGIN + path
    canonical = with_root_slash(first(row, 'canonical'))
    hops = row.get('redirects', [])
    final = urlsplit(row.get('final', ''))
    robots = ', '.join(filter(None, [first(row, 'robots'), row.get('x_robots')]))
    indexed = path in sitemap
    state, kind, task, cluster = classify(path, row)
    previous = baseline.get(path, {})
    changed_content = bool(previous and (
        previous.get('body_hash') != row.get('body_hash')
        or previous.get('title') != row.get('title')
        or previous.get('description') != row.get('description')
        or previous.get('redirects') != hops
    ))
    if not urlsplit(path).query and indexed and (not previous or changed_content):
        changed.append(source)
    intent_decision = 'Retain'
    basis = 'Direct canonical for the described task'
    if hops:
        intent_decision = 'Merge' if hops[0]['status'] in (301, 308) else 'Utility redirect'
        basis = 'Permanent historical entry' if intent_decision == 'Merge' else 'Existing temporary redirect'
        target = ORIGIN + final.path + (f'?{final.query}' if final.query else '')
        redirects.append([source, hops[0]['status'], target, len(hops), row.get('status'), canonical])
        if intent_decision == 'Merge' and previous.get('redirects') != hops and not urlsplit(path).query:
            changed.append(source)
    elif canonical and canonical != source:
        intent_decision, basis, target = 'Variant', 'Canonical selection for alternate entry', canonical
    elif indexed:
        target = source
        if changed_content:
            intent_decision, basis = 'Update', 'Title, description or public body changed from deployment baseline'
    else:
        intent_decision, basis, target = 'Excluded', 'Non-sitemap entry or app utility', canonical or ''
    if indexed:
        if (row.get('status') != 200 or hops or [with_root_slash(url) for url in row.get('canonical', [])] != [source] or 'noindex' in robots
                or any(len(row.get(field, [])) != 1 for field in ('headings', 'title', 'description'))
                or row.get('contains_han') or row.get('placeholder')
                or any(with_root_slash(og) != source for og in row.get('og_url', []))
                or any(item.get('error') for item in row.get('jsonld', []) if isinstance(item, dict))):
            problems.append([source, row.get('status'), canonical, robots, row.get('og_url'),
                             row.get('headings'), row.get('contains_han'), row.get('placeholder')])
        if not snapshot['lastmod'].get(path):
            missing_dates.append([source, kind, 'No route-specific substantive date mapped in the sitemap'])
    clicks, impressions = gsc_pages.get(source, ('', ''))
    records.append([source, state, kind, task, cluster, target, first(row, 'headings') if indexed else '',
                    'No query/page join', impressions, clicks, args.gsc_period if source in gsc_pages else '',
                    'Not obtained', intent_decision, target,
                    hops[0]['status'] if hops else row.get('status'), row.get('status'), canonical, robots,
                    first(row, 'title'), first(row, 'description'), first(row, 'headings'), basis,
                    snapshot['lastmod'].get(path), depth.get(path, ('', ''))[0]])

write_csv(args.output / 'url-intent-map.csv',
          ['url', 'state', 'page_type', 'search_intent', 'primary_cluster', 'preferred_landing_url', 'secondary_terms',
           'gsc_query', 'gsc_impressions', 'gsc_clicks', 'gsc_period', 'us_monthly_search_volume',
           'disposition', 'target_url', 'initial_http', 'final_http', 'canonical', 'robots', 'title', 'description',
           'h1', 'decision_basis', 'lastmod', 'home_link_depth'], records)
write_csv(args.output / 'redirects.csv',
          ['source', 'initial_http', 'target', 'hops', 'final_http', 'final_canonical'], redirects)
write_csv(args.output / 'home-link-graph.csv', ['url', 'depth', 'parent'],
          ([ORIGIN + path, *depth.get(path, ('', ''))] for path in sorted(sitemap)))
write_csv(args.output / 'lastmod-gaps.csv', ['url', 'page_type', 'reason'], missing_dates)
write_csv(args.output / 'indexability-issues.csv',
          ['url', 'http', 'canonical', 'robots', 'open_graph', 'h1', 'han_text_flag', 'placeholder'], problems)

exact = []
for field in ('title', 'description', 'headings', 'body_hash'):
    groups = defaultdict(list)
    for path in sorted(sitemap):
        values = rows[path].get(field)
        if isinstance(values, list):
            values = tuple(values)
        if values:
            groups[values].append(path)
    for matches in groups.values():
        if len(matches) > 1:
            exact.append([field, ' | '.join(matches), 'Open and compare the public task'])
write_csv(args.output / 'duplicate-candidates.csv', ['field', 'paths', 'review'], exact)

near = []
shingles = [(path, set(rows[path].get('shingles', []))) for path in sorted(sitemap)]
for index, (left, a) in enumerate(shingles):
    if len(a) < 60:
        continue
    for right, b in shingles[index + 1:]:
        if min(len(a), len(b)) < .82 * max(len(a), len(b)):
            continue
        common = len(a & b)
        similarity = common / (len(a) + len(b) - common)
        if .82 <= similarity < 1:
            reviewed = (left != '/pricing/' and right != '/pricing/'
                        and left.endswith('/pricing/') and right.endswith('/pricing/'))
            disposition = ('Retain state checkout entry: shared Pro terms; state bank counts and practice return.'
                           if reviewed else 'Compare purpose and shared rule wording')
            near.append([left, right, round(similarity, 4), disposition])
write_csv(args.output / 'near-duplicate-candidates.csv', ['url_a', 'url_b', 'jaccard', 'review'], near)

if args.legacy_groups:
    with args.legacy_groups.open(encoding='utf-8-sig', newline='') as existing:
        check = []
        for entry in csv.DictReader(existing):
            row = rows.get(entry['path'], {})
            check.append([entry['field'], entry['group'], ORIGIN + entry['path'], entry['disposition'],
                          first(row, 'canonical'), row.get('status'), first(row, 'title')])
    write_csv(args.output / 'historical-duplicate-disposition.csv',
              ['signal', 'group', 'historical_url', 'previous_disposition', 'current_canonical', 'final_http', 'title'], check)

summary = {
    'environment': snapshot['origin'], 'observed_at_utc': snapshot.get('observed_at_utc'),
    'sitemap_urls': len(sitemap), 'crawled_urls': len(rows), 'unreachable_from_home': sorted(sitemap - depth.keys()),
    'max_depth': max((depth[path][0] for path in sitemap if path in depth), default=0),
    'indexability_issues': len(problems), 'lastmod_missing': len(missing_dates), 'redirect_sources': len(redirects),
    'exact_duplicate_groups': len(exact), 'near_duplicate_pairs': len(near),
    'non_200_final': [path for path, row in rows.items() if row.get('status') != 200],
}
(args.output / 'crawl-summary.json').write_text(json.dumps(summary, indent=2) + '\n', encoding='utf-8')
if args.manifest and args.release and changed:
    args.manifest.write_text(json.dumps({'release': args.release, 'urls': changed}, indent=2) + '\n', encoding='utf-8')
print(json.dumps(summary, indent=2))
