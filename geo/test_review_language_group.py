import unittest
from types import SimpleNamespace
from review_language_group import review_group, LANGS

def candidate():
    v={k:"https://runlu.ca/sample-"+k+".html" for k in LANGS}
    return dict(assetId="sample", canonicalUrl=v["en"], translations=v, titles={k:"Sample" for k in LANGS})

def inspector(c):
    return lambda u: SimpleNamespace(lang=next(k for k,v in c["translations"].items() if v==u), canonical=[u], noindex=False, alternates=c["translations"])

class LanguageTests(unittest.TestCase):
    def test_complete(self):
        c=candidate()
        self.assertEqual(review_group(c,{"assets":[]},inspector(c)),{"status":"ready_for_manual_review","reasonCodes":[],"languageCount":5,"releaseApproved":False})
    def test_missing(self):
        c=candidate(); del c["translations"]["fr"]; del c["titles"]["fr"]
        self.assertIn("incomplete_or_unknown_languages",review_group(c,{"assets":[]})["reasonCodes"])
    def test_duplicate_and_private(self):
        c=candidate(); c["translations"]["fr"]=c["canonicalUrl"]; c["translations"]["es"]="https://runlu.ca/pulse.html"
        self.assertEqual(set(review_group(c,{"assets":[]})["reasonCodes"]),{"duplicate_translation_url","unsafe_translation_url"})
    def test_cross_asset(self):
        c=candidate()
        self.assertIn("cross_asset_url_conflict",review_group(c,{"assets":[{"assetId":"other","canonicalUrl":c["canonicalUrl"]}]})["reasonCodes"])
    def test_page_mismatch(self):
        c=candidate()
        def bad(u):
            h=inspector(c)(u); h.lang="xx"; h.alternates={}; return h
        self.assertEqual(set(review_group(c,{"assets":[]},bad)["reasonCodes"]),{"page_language_mismatch","missing_reciprocal_hreflang"})
    def test_inspection_failure(self):
        def fail(u): raise OSError("synthetic")
        self.assertIn("page_inspection_failed",review_group(candidate(),{"assets":[]},fail)["reasonCodes"])

if __name__ == "__main__":
    unittest.main()
