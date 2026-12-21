import json
import unittest
from pathlib import Path
from validate_citation_observation import validate
ROOT=Path(__file__).parent
PLAN=json.loads((ROOT/"citation-prompts-v1.json").read_text())
SCHEMA=json.loads((ROOT/"citation-observation-schema.json").read_text())

class ObservationTests(unittest.TestCase):
    def setUp(self):
        self.r=dict(caseId="en-A",platform="ChatGPT",model="synthetic",utc="2026-12-20T00:00:00Z",browsing=True,status="observed",discovery=1,identity="correct",retrieval=1,citation=1,accuracy="correct",sourceUrls=["https://example.org/"],evidenceReference="synthetic fixture",limitations="")
    def test_valid(self): self.assertEqual(validate(self.r,PLAN,SCHEMA),[])
    def test_no_source(self):
        self.r["sourceUrls"]=[]
        self.assertIn("citation_without_source",validate(self.r,PLAN,SCHEMA))
    def test_unknown_case(self):
        self.r["caseId"]="fake"
        self.assertIn("unknown_case",validate(self.r,PLAN,SCHEMA))
    def test_unavailable(self):
        self.r.update(status="unavailable",discovery=None,identity=None,retrieval=None,citation=None,accuracy=None,sourceUrls=[])
        self.assertEqual(validate(self.r,PLAN,SCHEMA),[])
    def test_unobserved_score(self):
        self.r["status"]="not_run"
        self.assertIn("unobserved_citation",validate(self.r,PLAN,SCHEMA))
    def test_browsing(self):
        self.r["browsing"]=False
        self.assertIn("browsing_not_confirmed",validate(self.r,PLAN,SCHEMA))
    def test_invalid_url(self):
        self.r["sourceUrls"]=["javascript:alert(1)"]
        self.assertIn("invalid_source_url",validate(self.r,PLAN,SCHEMA))
    def test_time(self):
        self.r["utc"]="2026-12-20T00:00:00"
        self.assertIn("invalid_utc",validate(self.r,PLAN,SCHEMA))

if __name__=="__main__": unittest.main()
