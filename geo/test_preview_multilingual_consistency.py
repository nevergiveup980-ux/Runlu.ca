import unittest
from preview_multilingual_consistency import render
class PreviewTests(unittest.TestCase):
    def test_empty(self):
        h=render(dict(coverage=dict(pages=[],groups=[]),matchedPlanSources=0,planSourceCount=0,baselineMatches=False))
        self.assertIn("noindex,nofollow",h);self.assertIn("Awaiting evidence",h);self.assertIn("release not approved",h)
    def test_escape(self):
        h=render(dict(coverage=dict(pages=[dict(sourcePath="<script>",selectorLanguages=["en"])],groups=[dict(assetId="<script>",registeredLanguages=[])]),matchedPlanSources=1,planSourceCount=1,baselineMatches=True))
        self.assertNotIn("<script>",h);self.assertIn("&lt;script&gt;",h)
if __name__=="__main__":unittest.main()
