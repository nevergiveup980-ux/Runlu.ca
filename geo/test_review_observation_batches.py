"""Synthetic regression cases for observation batch integrity."""
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from review_observation_batches import BATCHES, collect

class BatchReviewTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name)
        (self.root/"geo").mkdir()
        self.source=self.root/"sample.html"
        raw=b"public sample"
        self.source.write_bytes(raw)
        self.fact=dict(factId="sample",subject="Sample",predicate="count",scope="sample only",
            valueType="count",value=1,sourcePath="sample.html",sourceUrl="https://runlu.ca/sample.html",
            blobSha=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest(),
            observedOn="2026-12-21",method="synthetic",limitations="synthetic only",
            reviewStatus="pending",releaseApproved=False,runtimeVerified=False)
        for i in range(len(BATCHES)): self.write(i,[])
        self.write(0,[self.fact])
    def write(self,i,facts,**overrides):
        data=dict(schemaVersion=1,status="review_only",releaseApproved=False,facts=facts)
        data.update(overrides)
        (self.root/BATCHES[i]).write_text(json.dumps(data),encoding="utf-8")
    def test_valid(self):
        result=collect(self.root)
        self.assertEqual(result["matchedSourceBlobs"],1)
        self.assertEqual(result["mismatches"],[])
        for k in ("semanticVerified","runtimeVerified","releaseApproved"):
            self.assertIs(result[k],False)
    def test_duplicate_across_batches(self):
        self.write(1,[self.fact])
        with self.assertRaisesRegex(ValueError,"duplicate_id"): collect(self.root)
    def test_missing_source(self):
        self.source.unlink()
        self.assertEqual(collect(self.root)["mismatches"],["sample"])
    def test_changed_source(self):
        self.source.write_bytes(b"changed")
        self.assertEqual(collect(self.root)["matchedSourceBlobs"],0)
    def test_traversal(self):
        self.write(0,[dict(self.fact,sourcePath="../sample.html")])
        with self.assertRaisesRegex(ValueError,"invalid_source_path"): collect(self.root)
    def test_private_path(self):
        self.write(0,[dict(self.fact,sourcePath="core/sample.html")])
        with self.assertRaisesRegex(ValueError,"invalid_source_path"): collect(self.root)
    def test_blocked_preserved(self):
        self.write(0,[dict(self.fact,reviewStatus="blocked")])
        self.assertEqual(collect(self.root)["blocked"],["sample"])
    def test_fact_release_flag(self):
        self.write(0,[dict(self.fact,releaseApproved=True)])
        with self.assertRaisesRegex(ValueError,"invalid_review_state"): collect(self.root)
    def test_batch_release_flag(self):
        self.write(0,[self.fact],releaseApproved=True)
        with self.assertRaisesRegex(ValueError,"invalid_registry"): collect(self.root)
    def test_runtime_flag(self):
        self.write(0,[dict(self.fact,runtimeVerified=True)])
        with self.assertRaisesRegex(ValueError,"invalid_review_state"): collect(self.root)
    def test_missing_batch(self):
        (self.root/BATCHES[1]).unlink()
        with self.assertRaises(FileNotFoundError): collect(self.root)
    def test_invalid_value(self):
        self.write(0,[dict(self.fact,value=True)])
        with self.assertRaisesRegex(ValueError,"invalid_value"): collect(self.root)

if __name__=="__main__":
    unittest.main()
