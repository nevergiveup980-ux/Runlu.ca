import unittest
from review_identity import screen

def asset(i, title="Work", url=None):
    return {"assetId":i,"canonicalUrl":url or "https://runlu.ca/"+i+".html","titles":{"en":title}}

class IdentityTests(unittest.TestCase):
    def test_clear(self):
        d=screen([asset("a")],{"assets":[]})[0]
        self.assertEqual(d["status"],"ready_for_identity_review")
        self.assertFalse(d["semanticEquivalenceVerified"])
        self.assertFalse(d["releaseApproved"])
    def test_id(self):
        self.assertIn("id_collision",screen([asset("a")],{"assets":[asset("a")]})[0]["reasonCodes"])
    def test_url(self):
        a,b=asset("a"),asset("b",url="https://runlu.ca/a.html")
        self.assertIn("url_collision",screen([b],{"assets":[a]})[0]["reasonCodes"])
    def test_title(self):
        d=screen([asset("a"," ＷＯＲＫ "),asset("b","work")],{"assets":[]})
        self.assertTrue(all("title_similarity_review" in x["reasonCodes"] for x in d))
    def test_translation_collision(self):
        a,b=asset("a"),asset("b","Other")
        a["translations"]={"en":a["canonicalUrl"],"fr":b["canonicalUrl"]}
        self.assertIn("url_collision",screen([b],{"assets":[a]})[0]["reasonCodes"])
    def test_duplicate_group(self):
        a=asset("a")
        a["translations"]={"en":a["canonicalUrl"],"fr":a["canonicalUrl"]}
        self.assertIn("duplicate_translation_url",screen([a],{"assets":[]})[0]["reasonCodes"])
    def test_private(self):
        a=asset("a",url="https://runlu.ca/core/a.html")
        self.assertIn("unsafe_url",screen([a],{"assets":[]})[0]["reasonCodes"])

if __name__ == "__main__":
    unittest.main()
