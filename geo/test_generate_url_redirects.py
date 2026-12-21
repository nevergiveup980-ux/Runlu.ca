import hashlib
import tempfile
import unittest
from pathlib import Path
from generate_url_redirects import generate

class GenerateTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        (self.root/"book").mkdir()
        (self.root/"book/index.html").write_text('<html lang="en"><link rel="canonical" href="https://runlu.ca/book/"></html>')
        (self.root/"notes.html").write_text('<html lang="en"><link rel="canonical" href="https://runlu.ca/notes.html"></html>')
        self.data=dict(schemaVersion=1,status="candidate_only",releaseApproved=False,aliases=[dict(source="/stories.html",target="/notes.html",statusCode=301),dict(source="/books.html",target="/book/",statusCode=301),dict(source="/notes/",target="/notes.html",statusCode=301)])
    def test_exact_rules(self):
        self.assertEqual(generate(self.data,self.root)["rules"],"/books.html /book/ 301\n/notes/ /notes.html 301\n/stories.html /notes.html 301\n")
    def test_deterministic(self):
        first=generate(self.data,self.root)
        self.data["aliases"].reverse()
        self.assertEqual(first,generate(self.data,self.root))
    def test_digest(self):
        r=generate(self.data,self.root)
        self.assertEqual(r["sha256"],hashlib.sha256(r["rules"].encode()).hexdigest())
    def test_blocked_no_output(self):
        self.data["aliases"][0]["target"]="/core/index.html"
        r=generate(self.data,self.root)
        self.assertEqual(r["status"],"blocked")
        self.assertIsNone(r["rules"])
    def test_no_release_or_write(self):
        before=set(self.root.rglob("*"))
        r=generate(self.data,self.root)
        self.assertFalse(r["releaseApproved"])
        self.assertFalse(r["runtimeAccessVerified"])
        self.assertEqual(before,set(self.root.rglob("*")))
    def test_existing_config_untouched(self):
        p=self.root/"_redirects"
        p.write_text("existing configuration")
        generate(self.data,self.root)
        self.assertEqual(p.read_text(),"existing configuration")

if __name__=="__main__": unittest.main()
