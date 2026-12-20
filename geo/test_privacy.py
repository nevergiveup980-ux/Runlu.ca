"""Regression checks for rejected public registry and translation inputs."""
import copy
import json
import unittest
from validate import ROOT, validate
from validate_translations import inspect
from audit_migration import safe

class PrivacyTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((ROOT / "geo/registry.json").read_text(encoding="utf-8"))

    def test_private_status(self):
        self.data["assets"][0]["publicStatus"] = "private"
        with self.assertRaises(ValueError):
            validate(self.data)

    def test_opt_out(self):
        self.data["assets"][0]["geoEligible"] = False
        with self.assertRaises(ValueError):
            validate(self.data)

    def test_duplicate(self):
        self.data["assets"].append(copy.deepcopy(self.data["assets"][0]))
        with self.assertRaises(ValueError):
            validate(self.data)

    def test_unsafe_urls(self):
        for url in [
            "https://runlu.ca/control-center.html",
            "https://runlu.ca/apple-dashboard.html",
            "https://runlu.ca/asset-ledger.html",
            "https://runlu.ca/master-vault.html",
            "https://runlu.ca/guanshi-vault.html",
            "https://runlu.ca/core/index.html",
            "https://runlu.ca/pulse/index.html",
            "https://runlu.ca/%63ore/index.html",
            "https://runlu.ca/a/../core/index.html",
            "https://runlu.ca/about-runlu.html?token=test",
            "https://runlu.ca/about-runlu.html#private",
            "https://example.org/about-runlu.html",
        ]:
            with self.subTest(url=url):
                self.data["assets"][0]["canonicalUrl"] = url
                with self.assertRaises(ValueError):
                    validate(self.data)
                with self.assertRaises(ValueError):
                    inspect(url)
                self.assertFalse(safe(url))

if __name__ == "__main__":
    unittest.main()
