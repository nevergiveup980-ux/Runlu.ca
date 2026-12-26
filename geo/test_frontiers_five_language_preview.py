import unittest,re
from html.parser import HTMLParser
from build_frontiers_five_language_preview import build,ROOT
class Page(HTMLParser):
    def __init__(self,source):
        super().__init__();self.tags=[];self.feed(source)
    def handle_starttag(self,tag,attrs):self.tags.append((tag,dict(attrs)))
class Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source=build();cls.page=Page(cls.source)
    def test_options(self):
        self.assertEqual([a['value'] for t,a in self.page.tags if t=='option'],['en','zh','zh-Hant','fr','es'])
    def test_attributes(self):
        rows=[a for t,a in self.page.tags if 'data-zh' in a]
        self.assertEqual(len(rows),35)
        self.assertTrue(all(all(a.get('data-'+l) for l in ('en','zh','zh-hant','fr','es')) for a in rows))
    def test_copy_blocks(self):
        for lang in ('en','zh','zh-hant','fr','es'):
            self.assertEqual(sum('copy-'+lang in a.get('class','').split() for t,a in self.page.tags),5)
    def test_links(self):
        original=Page((ROOT/'frontiers.html').read_text())
        self.assertEqual([a.get('href') for t,a in original.tags if t=='a'],[a.get('data-original-href') for t,a in self.page.tags if t=='a'])
        self.assertTrue(all(a.get('href')=='#' for t,a in self.page.tags if t=='a'))
    def test_security(self):
        self.assertIn("default-src 'none'",self.source)
        self.assertIn('noindex,nofollow',self.source)
        self.assertFalse(any(t=='link' or (t=='script' and 'src' in a) for t,a in self.page.tags))
        self.assertEqual(sum(t=='script' for t,a in self.page.tags),1)
    def test_catalog_notice(self):
        self.assertEqual(self.source.count('Offline preview: dynamic catalog not loaded.'),2)
    def test_preference(self):
        self.assertIn('runlu_geo_frontiers_preview_language',self.source)
        self.assertIn('dataset.runluLanguage=choice.effective',self.source)
    def test_banner(self):self.assertIn('OFFLINE REVIEW',self.source)
if __name__=='__main__':unittest.main()
