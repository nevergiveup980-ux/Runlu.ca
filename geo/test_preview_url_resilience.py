import unittest
from preview_url_resilience import render

class PreviewTests(unittest.TestCase):
    def test_review_only(self):
        h=render({"aliases":[{"source":"/books.html","target":"/book/","statusCode":301}]},{"status":"candidate_generated","sha256":"abc"},{"status":"ready_for_manual_review","reasonCodes":[],"aiUrls":107})
        for s in ("noindex,nofollow","/books.html","/book/","107","Release not approved","Runtime routing unverified","abc"):
            self.assertIn(s,h)
    def test_blocked_and_escaped(self):
        h=render({"aliases":[{"source":"<script>","target":"/book/","statusCode":301}]},{"status":"blocked","sha256":None},{"status":"blocked","reasonCodes":["<script>"]})
        self.assertNotIn("<script>",h)
        self.assertIn("&lt;script&gt;",h)
        self.assertNotIn("/book/",h)

if __name__=="__main__": unittest.main()
