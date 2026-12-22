import unittest
from html.parser import HTMLParser
from build_about_five_language_preview import build
class Inspect(HTMLParser):
    def __init__(self):
        super().__init__(); self.options=[]; self.translations=[]; self.scripts=[]; self.links=[]; self.robots=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='option': self.options.append(a.get('value'))
        if 'data-zh-hant' in a: self.translations.append(a)
        if tag=='script': self.scripts.append(a)
        if tag=='a': self.links.append(a)
        if tag=='meta' and a.get('name')=='robots': self.robots.append(a.get('content'))
class PreviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.output=build(); cls.p=Inspect(); cls.p.feed(cls.output)
    def test_options(self): self.assertEqual(self.p.options,['en','zh','zh-Hant','fr','es'])
    def test_translations(self):
        self.assertEqual(len(self.p.translations),40)
        for a in self.p.translations:
            for k in ['data-en','data-zh','data-zh-hant','data-fr','data-es']: self.assertTrue(a.get(k))
    def test_robots(self): self.assertEqual(self.p.robots,['noindex,nofollow'])
    def test_scripts(self): self.assertEqual(self.p.scripts,[{}])
    def test_links(self): self.assertTrue(self.p.links); self.assertTrue(all(a.get('href')=='#' for a in self.p.links))
    def test_storage(self): self.assertIn("runlu_geo_about_preview_language",self.output)
    def test_banner(self): self.assertIn('OFFLINE REVIEW',self.output)
if __name__=='__main__': unittest.main()
