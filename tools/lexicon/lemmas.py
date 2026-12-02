"""Extrai as palavras do curso (frases, histórias, conversas) e agrupa por lema.
Uso: python tools/lexicon/lemmas.py  -> imprime/grava lemmas.json (forma -> lema)."""
import json, re, os, collections
from lemminflect import getAllLemmas
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
DATA = os.path.join(ROOT, "app", "data")
TOKEN = re.compile(r"[A-Za-z][A-Za-z]*(?:'[a-z]+)?(?:-[A-Za-z]+)*")
CONTRACTIONS = {"i'm","you're","he's","she's","it's","we're","they're","i've","you've","we've","they've","i'll","you'll","he'll","she'll","it'll","we'll","they'll","i'd","you'd","he'd","she'd","we'd","they'd","don't","doesn't","didn't","can't","won't","isn't","aren't","wasn't","weren't","haven't","hasn't","hadn't","wouldn't","couldn't","shouldn't","mustn't","let's","that's","what's","there's","here's","who's","how's","where's","when's","name's","y'all","ain't","that'll","there'll","who'd","what'd","why'd","how'd","shouldn't","needn't","mightn't","c'mon"}
def texts():
    c = json.load(open(os.path.join(DATA, "course.json"), encoding="utf-8"))
    t = json.load(open(os.path.join(DATA, "talk.json"), encoding="utf-8"))
    for u in c["units"]:
        for s in u["s"]: yield s["en"]
        if u.get("story"):
            for l in u["story"]["lines"]: yield l["en"]
    for cv in t["talks"]:
        for tu in cv["turns"]:
            yield tu["q"]
            yield from tu["models"]
def lemma_of(w):
    if w in CONTRACTIONS: return w
    L = getAllLemmas(w)
    if any(v and v[0] == w for v in L.values()): return w
    for pos in ("VERB", "NOUN", "ADJ", "ADV"):
        if pos in L: return L[pos][0]
    return w
def tokens(s):
    for m in TOKEN.finditer(s):
        w = m.group(0)
        low = w.lower()
        if low.endswith("'s") and low not in CONTRACTIONS: low = low[:-2]   # possessivo: Mike's -> mike
        yield w, low
def collect():
    freq = collections.Counter(); caps = collections.Counter(); ex = {}
    for s in texts():
        for i, (w, low) in enumerate(tokens(s)):
            freq[low] += 1
            if w[0].isupper() and i > 0: caps[low] += 1
            ex.setdefault(low, s)
    forms = {}
    for w in freq:
        if caps[w] == freq[w] and w not in ("i",): continue    # nome próprio (sempre maiúsculo no meio da frase)
        forms[w] = lemma_of(w)
    return forms, freq, ex
if __name__ == "__main__":
    forms, freq, ex = collect()
    lem = collections.defaultdict(list)
    for f, l in forms.items(): lem[l].append(f)
    print(len(forms), "formas,", len(lem), "lemas")
    json.dump({"forms": forms, "freq": {l: sum(freq[f] for f in fs) for l, fs in lem.items()}, "ex": {l: ex[fs[0]] for l, fs in lem.items()}},
              open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "lemmas.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
