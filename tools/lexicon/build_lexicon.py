"""Gera app/data/lexicon.json: forma -> lema, verbetes em PT, IPA e pronúncia aproximada.
Fontes: lemmas.py (palavras do curso), gloss/*.txt (verbetes escritos à mão: lema|classe|PT|nota),
CMUdict (pronúncia, domínio público) e lemminflect (relação forma/lema).
Uso: python tools/lexicon/build_lexicon.py"""
import json, os, glob, re
import cmudict
from lemminflect import getAllInflections
from lemmas import collect, DATA
HERE = os.path.dirname(os.path.abspath(__file__))
OVERRIDE = {"lit": "lit", "should": "should", "could": "could", "would": "would", "might": "might",
            "most": "most", "iced": "iced", "parking": "parking"}
IPA = {"AA":"ɑ","AE":"æ","AH":"ʌ","AO":"ɔ","AW":"aʊ","AY":"aɪ","B":"b","CH":"tʃ","D":"d","DH":"ð","EH":"ɛ","ER":"ɝ",
       "EY":"eɪ","F":"f","G":"ɡ","HH":"h","IH":"ɪ","IY":"i","JH":"dʒ","K":"k","L":"l","M":"m","N":"n","NG":"ŋ","OW":"oʊ",
       "OY":"ɔɪ","P":"p","R":"ɹ","S":"s","SH":"ʃ","T":"t","TH":"θ","UH":"ʊ","UW":"u","V":"v","W":"w","Y":"j","Z":"z","ZH":"ʒ"}
PT = {"AA":"á","AE":"é","AH":"â","AO":"ó","AW":"au","AY":"ai","B":"b","CH":"tch","D":"d","DH":"dh","EH":"é","ER":"âr",
      "EY":"ei","F":"f","G":"g","HH":"h","IH":"i","IY":"ii","JH":"dj","K":"k","L":"l","M":"m","N":"n","NG":"ng","OW":"ou",
      "OY":"ói","P":"p","R":"r","S":"s","SH":"sh","T":"t","TH":"th","UH":"u","UW":"uu","V":"v","W":"u","Y":"i","Z":"z","ZH":"j"}
TAG = {"VBD":"passado de","VBN":"particípio de","VBG":"forma -ing de","VBZ":"he/she/it de","NNS":"plural de",
       "JJR":"comparativo de","JJS":"superlativo de","RBR":"comparativo de","RBS":"superlativo de"}
CMU = cmudict.dict()
def phones(word):
    p = CMU.get(word.replace("-", ""))
    if p: return p[0]
    for i in range(3, len(word) - 2):          # palavra composta: cyber + security
        a, b = CMU.get(word[:i]), CMU.get(word[i:])
        if a and b: return a[0] + b[0]
    parts = [CMU.get(x) for x in word.split("-")]
    return sum((x[0] for x in parts), []) if parts and all(parts) else None
def syllables(ph):
    """Agrupa fonemas em sílabas simples: consoantes antes da vogal vão para a sílaba da vogal."""
    out, cur = [], []
    for i, f in enumerate(ph):
        cur.append(f)
        if f[-1].isdigit():
            nxt = ph[i + 1:]
            nv = next((j for j, g in enumerate(nxt) if g[-1].isdigit()), None)
            if nv is None: cur += nxt; out.append(cur); return out
            cons = nxt[:nv]
            keep = cons[:len(cons) - 1] if len(cons) > 1 else []   # uma consoante fica com a próxima sílaba
            cur += keep; out.append(cur); cur = []
            ph = ph[:i + 1] + nxt[len(keep):]
            return out + syllables_rest(nxt[len(keep):])
    if cur: out.append(cur)
    return out
def syllables_rest(ph):
    return syllables(ph) if ph else []
def ipa(ph):
    s = ""
    for syl in syllables(ph):
        st = any(f.endswith("1") for f in syl)
        s += ("ˈ" if st and len(syllables(ph)) > 1 else "") + "".join(IPA[re.sub(r"\d", "", f)] if not (f.startswith("AH") and f.endswith("0")) else "ə" for f in syl)
    return "/" + s + "/"
def respell(ph):
    out = []
    for syl in syllables(ph):
        t = "".join(PT[re.sub(r"\d", "", f)] for f in syl)
        t = re.sub(r"g(?=[ei])", "gu", t)
        out.append(t.upper() if any(f.endswith("1") for f in syl) and len(syllables(ph)) > 1 else t)
    return "-".join(out)
def relation(form, lemma):
    if form == lemma: return None
    for pos in ("VERB", "NOUN", "ADJ", "ADV"):
        infl = getAllInflections(lemma, upos=pos)
        for tag, forms in infl.items():
            if form in forms and tag in TAG: return f"{TAG[tag]} {lemma}"
    return f"forma de {lemma}"
def main():
    forms, freq, ex = collect()
    forms.update({f: l for f, l in OVERRIDE.items() if f in forms})
    gloss = {}
    for f in sorted(glob.glob(os.path.join(HERE, "gloss", "*.txt"))):
        for line in open(f, encoding="utf-8"):
            if "|" not in line: continue
            lemma, pos, pt, note = (line.rstrip("\n").split("|") + [""])[:4]
            assert lemma not in gloss, ("duplicado", lemma)
            gloss[lemma] = {"pos": pos, "pt": pt, "note": note}
    missing = sorted({l for l in forms.values()} - set(gloss))
    assert not missing, ("sem verbete", missing)
    entries = {}
    for lemma, g in gloss.items():
        ph = phones(lemma)
        e = [g["pos"], g["pt"], g["note"]]
        e += [ipa(ph), respell(ph)] if ph else ["", ""]
        entries[lemma] = e
    rel = {f: relation(f, l) for f, l in forms.items() if f != l}
    fpron = {}
    for f, l in forms.items():
        if f == l: continue
        ph = phones(f)
        if ph: fpron[f] = [ipa(ph), respell(ph)]
    out = {"version": 1, "fields": ["pos", "pt", "note", "ipa", "say"], "forms": {f: l for f, l in forms.items() if f != l},
           "rel": {f: r for f, r in rel.items() if r}, "fpron": fpron, "entries": entries}
    path = os.path.join(DATA, "lexicon.json")
    json.dump(out, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    noipa = [l for l, e in entries.items() if not e[3]]
    print(f"{len(entries)} verbetes, {len(out['forms'])} formas flexionadas, {os.path.getsize(path)//1024} KB; sem pronúncia: {len(noipa)}", noipa[:40])
if __name__ == "__main__":
    main()
