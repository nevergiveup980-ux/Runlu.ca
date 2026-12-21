import tempfile,unittest,json,hashlib
from pathlib import Path
from extract_public_facts import extract

class ExtractionTests(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory();self.addCleanup(t.cleanup);self.root=Path(t.name)
        (self.root/"geo").mkdir()
        (self.root/"frontiers.html").write_text('<a data-en="Read Season One →">one</a><a data-en="Read Season One →">one</a><a data-en="Read Season Two →">two</a>',encoding="utf-8")
        (self.root/"about-runlu.html").write_text('<option value="en">English</option><option value="zh">Chinese</option>')
        (self.root/"llms.txt").write_text("Last reviewed: 2026-10-21\n")
        (self.root/"geo/registry.json").write_text(json.dumps({"assets":[{"assetId":"a","publicStatus":"public","geoEligible":True},{"assetId":"b","publicStatus":"private","geoEligible":False}]}))
    def get(self): return extract(self.root,"2026-12-21")
    def test_counts(self):
        self.assertEqual([f["value"] for f in self.get()["facts"]],[2,["en","zh-Hans"],"2026-10-21",1])
    def test_provenance(self):
        for f in self.get()["facts"]:
            raw=(self.root/f["sourcePath"]).read_bytes()
            self.assertEqual(f["blobSha"],hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest())
    def test_no_release(self):
        d=self.get();self.assertFalse(d["releaseApproved"])
        self.assertTrue(all(not f["runtimeVerified"] and not f["releaseApproved"] for f in d["facts"]))
    def test_missing_seasons(self):
        (self.root/"frontiers.html").write_text("")
        with self.assertRaises(ValueError):self.get()
    def test_ambiguous_date(self):
        (self.root/"llms.txt").write_text("Last reviewed: 2026-10-21\nLast reviewed: 2026-10-22\n")
        with self.assertRaises(ValueError):self.get()
    def test_missing_languages(self):
        (self.root/"about-runlu.html").write_text("")
        with self.assertRaises(ValueError):self.get()

if __name__=="__main__":unittest.main()
