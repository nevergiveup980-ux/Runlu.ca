import unittest
from preview_fact_registry import render
class PreviewTests(unittest.TestCase):
    def test_empty(self):
        h=render({"facts":[]},{"status":"ready_for_manual_review","matchedSourceBlobs":0},{"status":"ready_for_manual_review","facts":[]})
        self.assertIn("noindex,nofollow",h);self.assertIn("Release not approved",h)
    def test_escape(self):
        f=dict(subject="<script>",value=None,scope="scope",sourcePath="a",blobSha="b",observedOn="2026-12-21")
        h=render({"facts":[f]},{"status":"blocked","matchedSourceBlobs":0},{"status":"blocked","facts":[]})
        self.assertNotIn("<script>",h);self.assertIn("&lt;script&gt;",h);self.assertIn("Unknown",h)
if __name__=="__main__":unittest.main()
