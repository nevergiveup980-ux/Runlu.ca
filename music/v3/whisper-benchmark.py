"""Measure recognition errors on known synthetic speech fixtures, not on real songs."""
import argparse
import json
import re
import unicodedata
from pathlib import Path

# Two original, synthetic speech phrases per language. Chinese traditional equivalents
# are supplied explicitly for these references only, not a general script converter.
REFERENCES = {
    "en-1": ("en", "The morning light comes through the window. We begin a new day.", None),
    "en-2": ("en", "A quiet river flows beside the old stone bridge.", None),
    "zh-1": ("zh", "清晨的阳光照进窗户。我们开始新的一天。", "清晨的陽光照進窗戶。我們開始新的一天。"),
    "zh-2": ("zh", "河边有一座古老的石桥，远处的山静静等候。", "河邊有一座古老的石橋，遠處的山靜靜等候。"),
}

def characters(s):
    return [c for c in unicodedata.normalize("NFKC", s).casefold()
            if unicodedata.category(c)[0] in "LN"]

def tokens(s, lang, aliases=None):
    if lang == "zh":
        return [aliases.get(c,c) if aliases else c for c in characters(s)]
    return re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", s).casefold(), re.UNICODE)

def distance(a,b):
    prev=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        row=[i]
        for j,y in enumerate(b,1):
            row.append(min(row[-1]+1,prev[j]+1,prev[j-1]+(x!=y)))
        prev=row
    return prev[-1]

def measure(sample, hypothesis):
    lang,ref,trad=REFERENCES[sample]
    aliases={}
    if trad:
        a,b=characters(ref),characters(trad)
        if len(a)!=len(b):
            raise ValueError("Reference variants differ in length")
        aliases=dict(zip(b,a))
    a=tokens(ref,lang,aliases)
    b=tokens(hypothesis,lang,aliases)
    return {"metric":"CER" if lang=="zh" else "WER","errors":distance(a,b),
            "reference_units":len(a),"hypothesis":hypothesis,
            "rate":round(distance(a,b)/len(a),4)}

def read_srt(path):
    blocks=re.split(r"\n\s*\n",path.read_text(encoding="utf-8").strip())
    return " ".join(" ".join(block.splitlines()[2:]) for block in blocks)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("sample",choices=REFERENCES)
    p.add_argument("srt",type=Path)
    p.add_argument("--model",choices=["tiny","base","small"],required=True)
    p.add_argument("--timing",type=Path,required=True)
    args=p.parse_args()
    seconds,rss=args.timing.read_text().split()
    result=measure(args.sample,read_srt(args.srt))
    result.update(model=args.model,sample=args.sample,wall_seconds=float(seconds),peak_rss_kib=int(rss))
    print("RMS_BENCH "+json.dumps(result,ensure_ascii=False,sort_keys=True))
