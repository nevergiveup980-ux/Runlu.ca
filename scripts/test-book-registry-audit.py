#!/usr/bin/env python3
"""Mutation tests for the candidate; run against the source pages in the checkout."""
import copy, json, sys
from pathlib import Path
from importlib.util import spec_from_file_location,module_from_spec
spec=spec_from_file_location('book_audit',Path(__file__).with_name('audit-book-registry.py') if Path(__file__).with_name('audit-book-registry.py').exists() else Path(__file__).with_name('audit.py'));audit=module_from_spec(spec);spec.loader.exec_module(audit)
reg=json.loads(Path(sys.argv[1]).read_text());home=Path(sys.argv[2]).read_text();cat=Path(sys.argv[3]).read_text()
def check(r=reg,h=home,c=cat): return audit.audit(r,audit.Parse(h).root,audit.Parse(c).root)[0]
assert not check();print('PASS baseline inventory')
for name,mutate in [('missing work',lambda r:r['works'].pop(0)),('duplicate work',lambda r:r['works'].append(copy.deepcopy(r['works'][0]))),('duplicate edition',lambda r:r['works'][1]['store_links'].append(r['works'][0]['store_links'][0])),('invalid URL',lambda r:r['works'][0]['store_links'].append('http://books.apple.com/ca/book/id123')),('missing title language',lambda r:r['works'][0]['titles'].pop('fr')),('misassigned storefront',lambda r:r['works'][0]['store_links'].remove(r['works'][0]['store_links'][0])),('unverified state',lambda r:r['works'][0].update(publication_state='verified_live')),('duplicate URL in one work',lambda r:r['works'][0]['store_links'].append(r['works'][0]['store_links'][0]))]:
    r=copy.deepcopy(reg);mutate(r);assert check(r),name;print('PASS reject '+name)
assert check(h=home.replace('id="tlc-release-preview"','id="tlc-release-preview"',1).replace('class="book-preview-card has-cover" id="tlc-release-preview"','class="book-preview-hidden" id="tlc-release-preview"',1));print('PASS detect missing homepage card')
assert check(c=cat.replace('https://books.apple.com/ca/book/the-last-civilization/id6849636415','https://books.apple.com/ca/book/the-last-civilization/id123456',1));print('PASS detect altered catalog storefront')
assert check(c=cat.replace('href="the-glass-throne.html"','href="unknown.html"',1));print('PASS detect changed catalog detail link')
assert audit.vendor('https://books.google.com/books?id=ZPAxEgAAQBAJ')==audit.vendor('https://play.google.com/store/books/details?id=ZPAxEgAAQBAJ');print('PASS Google preview/Purchase identity deduplication')
