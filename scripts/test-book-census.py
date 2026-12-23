#!/usr/bin/env python3
import copy, json, sys
from pathlib import Path
from importlib.util import spec_from_file_location,module_from_spec
spec=spec_from_file_location('audit',Path(__file__).with_name('audit-book-census.py'));a=module_from_spec(spec);spec.loader.exec_module(a)
reg=json.loads(Path(sys.argv[1]).read_text());root=Path(sys.argv[2]);assert not a.audit(reg,root)[0];print('PASS baseline')
mutations=[('missing work',lambda r:r['works'].pop(0)),('duplicate work',lambda r:r['works'].append(copy.deepcopy(r['works'][0]))),('missing source',lambda r:r['sources'].pop()),('changed source SHA',lambda r:r['sources'][0].update(sha='0'*40)),('wrong platform id',lambda r:r['works'][0]['offers'][0].update(platform_id='apple:1')),('missing storefront URL',lambda r:r['works'][0]['offers'].pop()),('wrong source attribution',lambda r:r['works'][0]['offers'][0].update(source_paths=[])),('wrong availability',lambda r:r['works'][0]['offers'][0].update(availability='live')),('false live verification',lambda r:r['works'][0].update(live_verified=True)),('wrong work state',lambda r:r['works'][0].update(state='explicitly_unpublished')),('missing title',lambda r:r['works'][0]['titles'].pop('fr')),('missing series volume',lambda r:next(x for x in r['works'] if x['id']=='the-tomorrow-protocol')['volumes'].pop()),('unsupported volume publication',lambda r:next(x for x in r['works'] if x['id']=='the-tomorrow-protocol')['volumes'][0].update(store_state='published'))]
for name,mutate in mutations:
    r=copy.deepcopy(reg);mutate(r);assert a.audit(r,root)[0],name;print('PASS reject '+name)
assert a.offer_id('https://play.google.com/store/books/details/John_Zhang_THE_GLASS_THRONE?id=JwkmEgAAQBAJ')=='google:JwkmEgAAQBAJ';assert a.offer_id('https://readmoo.com/book/210510304000101')=='readmoo:210510304000101';assert a.offer_id('https://books.apple.com:bad/book/id1') is None;print('PASS canonical platform parsing')
