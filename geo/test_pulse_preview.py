import unittest
from pulse_preview import render

class PreviewTests(unittest.TestCase):
    def test_unknown_and_escape(self):
        s={"metrics":{},"freshness":[],"sourceRevision":"<script>","generatedUtc":"test"}
        h=render(s)
        self.assertIn("Awaiting data",h)
        self.assertIn("—",h)
        self.assertNotIn("Not available",h)
        self.assertIn("&lt;script&gt;",h)
        self.assertNotIn("<script>",h)
        self.assertIn("noindex,nofollow",h)
        self.assertIn("No live traffic connected",h)

if __name__ == "__main__":
    unittest.main()
