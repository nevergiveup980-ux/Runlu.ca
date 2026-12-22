"""Read-only evidence audit against immutable Git revisions and current checkout."""
import hashlib,json,subprocess,re
from pathlib import Path
from review_observation_batches import BATCHES
from discover_public_assets import ROOT
FACT_REV="3849d978d76b56895362ce7fd9304fd2d236defe"
LANG_REV="07f1ef268abdf6237ad3308d8815af5ab518713d"
EXPANSION_REV="b869056a34d2749118b3710a3423522f6bcf70b7"
def blob(raw):
    return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
def historical(root,revision,path):
    if not re.fullmatch(r"[0-9a-f]{40}",revision) or not re.fullmatch(r"[A-Za-z0-9._/-]+",path) or any(p in ("",".","..") for p in path.split("/")):
        raise ValueError("unsafe evidence locator")
    return subprocess.check_output(["git","show",revision+":"+path],cwd=root)
def records(root):
    for batch in BATCHES:
        for f in json.loads((root/batch).read_text())["facts"]:
            yield ("fact",f["factId"],FACT_REV,f["sourcePath"],f["blobSha"])
    d=json.loads((root/"geo/core-language-expansion-candidates.json").read_text())
    for f in d["pages"]+d["dependencies"]:
        yield ("language",f["path"],LANG_REV,f["path"],f["blobSha"])
    for f in json.loads((root/"geo/first-expansion-review.json").read_text())["candidates"]:
        yield ("expansion",f["path"],EXPANSION_REV,f["path"],f["blobSha"])
def audit(root=ROOT,reader=historical):
    root=Path(root).resolve()
    rows=[]
    for category,ident,revision,path,sha in records(root):
        old=blob(reader(root,revision,path))
        p=root/path
        if not p.resolve().is_relative_to(root) or p.is_symlink():raise ValueError("unsafe current path")
        current=blob(p.read_bytes()) if p.is_file() else None
        rows.append(dict(category=category,id=ident,path=path,revision=revision,expected=sha,historical=old,current=current,historicalMatched=old==sha,currentStatus="unchanged" if current==sha else "review_required"))
    return dict(records=rows,historicalMatched=sum(r["historicalMatched"] for r in rows),currentReviewRequired=sum(r["currentStatus"]=="review_required" for r in rows),releaseApproved=False,runtimeVerified=False)
if __name__=="__main__":
    result=audit()
    print(json.dumps(result,ensure_ascii=False,indent=2))
    raise SystemExit(not all(r["historicalMatched"] for r in result["records"]))
