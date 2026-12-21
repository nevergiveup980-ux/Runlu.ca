import unittest
from detect_language_coverage import inspect,normalize
class CoverageTests(unittest.TestCase):
    def test_legacy(self):self.assertEqual(normalize("zh"),"zh-Hans")
    def test_case(self):self.assertEqual(normalize("ZH-hant"),"zh-Hant")
    def test_selector(self):
        r=inspect('<select class="language-select"><option value="en">English</option><option value="zh">中文</option></select>')
        self.assertEqual(r["selectorLanguages"],["en","zh-Hans"])
        self.assertIn("zh-Hant",r["missingSelectorLanguages"])
    def test_unrelated(self):
        self.assertFalse(inspect('<select><option value="en">Other</option></select>')["selectorDetected"])
    def test_data_marker(self):
        self.assertTrue(inspect('<select data-runlu-language-select><option value="fr"></option></select>')["selectorDetected"])
    def test_alternate(self):
        r=inspect('<html lang="en"><link rel="alternate" hreflang="zh-Hant"><link rel="alternate" hreflang="x-default">')
        self.assertEqual(r["alternateLanguages"],["zh-Hant"]);self.assertTrue(r["hasDefaultAlternate"])
        self.assertEqual(r["htmlLanguages"],["en"])
    def test_non_alternate(self):
        self.assertEqual(inspect('<link rel="canonical" hreflang="fr">')["alternateLanguages"],[])
    def test_duplicates(self):
        r=inspect('<select class="lang-toggle"><option value="zh"><option value="zh-Hans"></select>')
        self.assertEqual(r["selectorLanguages"],["zh-Hans"])
    def test_no_semantic_claim(self):
        r=inspect("");self.assertFalse(r["runtimeVerified"]);self.assertFalse(r["semanticEquivalenceVerified"])
    def test_unknown(self):
        self.assertEqual(inspect('<select class="lang-toggle"><option value="de"></select>')["selectorLanguages"],[])
if __name__=="__main__":unittest.main()
