#!/usr/bin/env python3
"""Rebuilds sitemap.xml from the tracked pages. Run it after adding a page.

Left out: pages marked noindex, pages inside another page, and personal tools.
"""
import re
import subprocess
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE = 'https://www.rabiatsadiq.com/'
SKIP = ('audio-playground/app/', 'hq-daily-planner.html', 'sticky-counter.html')


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True).strip()


rows = []
for page in git('ls-files', '*.html').splitlines():
    html = (ROOT / page).read_text(encoding='utf-8')
    if page.startswith(SKIP) or re.search(r'<meta[^>]+noindex', html):
        continue
    url = SITE + re.sub(r'(^|/)index\.html$', r'\1', page)
    changed = git('log', '-1', '--format=%as', '--', page) or date.today().isoformat()
    rows.append(f'  <url><loc>{url}</loc><lastmod>{changed}</lastmod></url>')

(ROOT / 'sitemap.xml').write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + '\n'.join(sorted(rows)) + '\n</urlset>\n', encoding='utf-8')
print(f'sitemap.xml: {len(rows)} pages')
