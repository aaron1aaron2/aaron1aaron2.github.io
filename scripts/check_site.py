"""Check public routes and portfolio page requirements with Python's standard library."""
from collections import Counter
import json
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
HOME_FLAGSHIPS = {
    'featured-monitoring': 'assets/projects/harbor-ai.jpg',
    'featured-inspection': 'assets/projects/inspection-on-site-wide.jpg',
}
DIAGRAM_DIR = PUBLIC / 'assets' / 'projects' / 'diagrams'
DIAGRAM_MANIFEST = json.loads((ROOT / 'docs' / 'diagrams' / 'manifest.json').read_text(encoding='utf-8'))
SVG = '{http://www.w3.org/2000/svg}'
PDFS = {
    f'downloads/Aaron_Ho_{kind}_{language}.pdf'
    for kind in ('Resume', 'CV') for language in ('zh', 'en')
}


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids = []
        self.references = []
        self.downloads = []
        self.case_urls = []
        self.covers = Counter()
        self.cards = []
        self.active_card = None
        self.in_case_heading = False
        self.home_project_section = None
        self.home_flagship = None
        self.home_flagship_photos = {}
        self.home_project_links = []
        self.home_project_lists = 0
        self.home_project_extras = []
        self.publication_links = []
        self.in_publication = False
        self.catalogue_relationships = []
        self.active_parent = None
        self.has_contents = False
        self.has_figure = False
        self.diagrams = []
        self.in_diagram = None
        self.diagram_refs = []
        self.story_results = 0
        self.feed(path.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        classes = set(attrs.get('class', '').split())
        if tag == 'section' and attrs.get('id') in ('work', 'competitions'):
            self.home_project_section = attrs['id']
        if self.home_project_section:
            if tag == 'article' and self.home_project_section == 'work' and attrs.get('id') in HOME_FLAGSHIPS:
                self.home_flagship = attrs['id']
                self.home_flagship_photos[self.home_flagship] = []
            if tag == 'img' and self.home_flagship:
                self.home_flagship_photos[self.home_flagship].append(attrs['src'])
            if tag == 'a' and 'original-media' not in classes:
                self.home_project_links.append(attrs['href'])
                if self.home_project_section == 'work' and not self.home_flagship:
                    self.home_project_extras.append('link outside a flagship')
            if tag == 'ul' and 'profile-project-index' in classes:
                self.home_project_lists += 1
            if not self.home_flagship and (tag in ('article', 'dl', 'figure', 'img', 'p') or 'project-tags' in classes):
                self.home_project_extras.append(tag)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        if tag == 'article' and 'directory-item' in classes:
            self.active_card = attrs['id']
            self.active_parent = attrs.get('data-parent')
            self.cards.append(self.active_card)
        if tag == 'p' and 'project-relation' in classes:
            self.catalogue_relationships.append((self.active_card, self.active_parent))
        if tag == 'article' and 'research-entry' in classes:
            self.publication_links.append([])
            self.in_publication = True
        if tag == 'a' and self.in_publication:
            self.publication_links[-1].append(attrs['href'])
        if tag == 'nav' and 'project-contents' in classes:
            self.has_contents = True
        if tag == 'figure' and self.active_card:
            self.covers[self.active_card] += 1
        if tag == 'figure' and 'case-visual' in classes:
            self.has_figure = True
            self.in_diagram = attrs.get('data-diagram')
        if tag == 'img' and self.in_diagram:
            self.diagrams.append((self.in_diagram, attrs.get('src'), attrs.get('alt')))
        if tag == 'img' and (attrs.get('src') or '').startswith('assets/projects/diagrams/'):
            self.diagram_refs.append(attrs['src'])
        if 'story-result' in classes:
            self.story_results += 1
        if tag == 'a' and 'download' in attrs:
            self.downloads.append(attrs['href'])
        if tag == 'div' and self.active_card and 'directory-entry-heading' in classes:
            self.in_case_heading = True
        if tag == 'a' and self.in_case_heading:
            self.case_urls.append(attrs['href'])
        for attribute in ('href', 'src', 'srcset'):
            if attribute in attrs:
                paths = attrs[attribute].split(',') if attribute == 'srcset' else [attrs[attribute]]
                self.references.extend(part.strip().split()[0] for part in paths if part.strip())


    def handle_endtag(self, tag):
        if tag == 'figure':
            self.in_diagram = None
        if tag == 'section':
            self.home_project_section = None
        if tag == 'div' and self.in_case_heading:
            self.in_case_heading = False
        if tag == 'article':
            self.home_flagship = None
            self.active_card = None
            self.active_parent = None
            self.in_publication = False


def require(condition, message):
    if not condition:
        raise SystemExit(message)


# 已合併的舊網址只放轉址頁：必須指向存在的同語言頁，不列入其他頁面規則。
REDIRECT = re.compile(r'http-equiv="refresh" content="0; url=([^"]+)"')
redirects = {}
for path in sorted(PUBLIC.glob('*.html')):
    match = REDIRECT.search(path.read_text(encoding='utf-8'))
    if match:
        redirects[path.name] = match.group(1)
pages = {path.name: Page(path) for path in sorted(PUBLIC.glob('*.html')) if path.name not in redirects}
for name, target in redirects.items():
    require(target in pages, f'{name}: redirect target missing')
    require(name.endswith('-en.html') == target.endswith('-en.html'), f'{name}: redirect changes language')
DIAGRAMS_BY_PAGE = {}
manifest_files = set()
for entry in DIAGRAM_MANIFEST['cases']:
    require(sum(figure['core'] for figure in entry['figures']) >= 1, f"{entry['slug']}: manifest has no core diagram")
    for locale, page_name in entry['pages'].items():
        DIAGRAMS_BY_PAGE[page_name] = entry
    for figure in entry['figures']:
        require(set(figure['files']) == {'zh-Hant', 'en'}, f"{figure['id']}: diagram is not a zh-Hant/en pair")
        for locale, source in figure['files'].items():
            require(source.endswith(f"-{locale}.svg"), f'{source}: wrong locale suffix')
            require(source not in manifest_files, f'{source}: listed twice in the manifest')
            manifest_files.add(source)
            require((PUBLIC / source).is_file(), f'{source}: missing diagram file')
            svg = ElementTree.parse(PUBLIC / source).getroot()
            require(svg.findtext(f'{SVG}title') and svg.findtext(f'{SVG}desc') and svg.get('role') == 'img',
                    f'{source}: incomplete accessible SVG')
            require(svg.get('{http://www.w3.org/XML/1998/namespace}lang') == locale, f'{source}: wrong SVG language')
on_disk = {f'assets/projects/diagrams/{path.name}' for path in DIAGRAM_DIR.glob('*')}
require(on_disk == manifest_files, f'Orphan or unregistered diagram files: {sorted(on_disk ^ manifest_files)}')
case_refs = Counter(ref for name, page in pages.items() if name.startswith('project-') for ref in page.diagram_refs)
require(set(case_refs) == manifest_files and all(count == 1 for count in case_refs.values()),
        'Each manifest diagram must appear exactly once on its case page')
all_refs = {ref for page in pages.values() for ref in page.diagram_refs}
require(all_refs <= manifest_files, f'Unregistered diagram references: {sorted(all_refs - manifest_files)}')
cases = {name for name in pages if name.startswith('project-')}
for name, page in pages.items():
    require(len(page.ids) == len(set(page.ids)), f'{name}: duplicate section ID')
    require(set(page.downloads) >= PDFS, f'{name}: missing PDF download')
    require(page.has_contents == (name in cases or name.startswith('projects')), f'{name}: contents missing or unexpected')
    for ref in page.references:
        url = urlsplit(ref)
        if url.scheme or url.netloc:
            continue
        target = (PUBLIC / (unquote(url.path) or name)).resolve()
        require(target.is_relative_to(PUBLIC) and target.is_file(), f'{name}: broken file link {ref}')
        if target.name in pages and url.fragment:
            require(unquote(url.fragment) in pages[target.name].ids, f'{name}: broken section link {ref}')
    if name in cases:
        counterpart = name.replace('-en.html', '.html') if name.endswith('-en.html') else name[:-5] + '-en.html'
        require(counterpart in cases, f'{name}: missing Chinese or English counterpart')
        sections = ('case-problem', 'case-system', 'case-decisions', 'case-results')
        require(all(section in page.ids for section in sections), f'{name}: incomplete case structure')
        order = [page.ids.index(section) for section in sections]
        require(order == sorted(order), f'{name}: case sections out of order')
        require(page.has_figure, f'{name}: missing case figure')
        locale = 'en' if name.endswith('-en.html') else 'zh-Hant'
        entry = DIAGRAMS_BY_PAGE.get(name)
        require(entry is not None, f'{name}: case missing from docs/diagrams/manifest.json')
        expected = [figure['files'][locale] for figure in entry['figures']]
        found = [source for _, source, _ in page.diagrams]
        require(sorted(found) == sorted(expected), f'{name}: case diagrams differ from the manifest')
        require(any(figure['core'] and figure['files'][locale] in found for figure in entry['figures']),
                f'{name}: missing core diagram')
        for kind, source, description in page.diagrams:
            require(source and description and source.endswith(f'-{kind}-{locale}.svg'),
                    f'{name}: missing accessible diagram description or wrong locale')
        require(2 <= page.story_results <= 5, f'{name}: expected two to five design story results')
    if name in ('index.html', 'index-en.html'):
        expected_photos = {key: [photo] for key, photo in HOME_FLAGSHIPS.items()}
        require(page.home_flagship_photos == expected_photos, f'{name}: missing or incorrect flagship photo')
        require(page.home_project_lists == 1 and not page.home_project_extras,
                f'{name}: use two showcases under products and a simple list under competitions')
        require(len(set(page.home_project_links)) == len(page.home_project_links), f'{name}: duplicate homepage case links')
        require(all(len(links) == 1 for links in page.publication_links), f'{name}: each research entry must have one case link')
        thesis = 'project-mcienet-en.html' if name == 'index-en.html' else 'project-mcienet.html'
        require(page.publication_links.count([thesis]) == 1 and thesis not in page.home_project_links,
                f'{name}: the MCIENet thesis belongs in research')
        require(all(link in cases for link in page.home_project_links), f'{name}: homepage project list must point to cases')
    if name.startswith('projects'):
        require(all(card and parent for card, parent in page.catalogue_relationships),
                f'{name}: explicit platform relation is only for a child case')
        locale_cases = {case for case in cases if case.endswith('-en.html') == name.endswith('-en.html')}
        require(len(page.cards) == len(set(page.cards)) == len(locale_cases), f'{name}: catalogue count mismatch')
        require(locale_cases <= set(page.case_urls), f'{name}: missing case links')
        require(all(1 <= page.covers[card] <= 3 for card in page.cards), f'{name}: missing or excess catalogue figures')

for path in sorted(PDFS):
    require((PUBLIC / path).read_bytes().startswith(b'%PDF-'), f'Invalid PDF: {path}')
site_map = (ROOT / 'docs' / 'SITE_MAP.md').read_text(encoding='utf-8')
map_pages = re.findall(r'\(\.\./public/([^/)]+\.html)\)', site_map)
require(Counter(map_pages) == Counter(pages.keys()), 'Website map and public pages differ')
print(f'Checked {len(pages)} pages, {len(redirects)} redirects, {len(cases) // 2} bilingual cases, {len(manifest_files)} diagram files, four PDFs and the website map.')
