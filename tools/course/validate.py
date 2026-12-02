"""Validação do course.json com base em duas skills públicas de inglês:
 - tw93/waza  rules/english.md  (English Coaching: padrões de erro de aprendiz)
 - ECNU-ICALK/AutoSkill  "CEFR Level Analysis" (vocabulário, estrutura e tamanho de frase por nível)
Mais checagens de integridade do app. Uso: python tools/course/validate.py  (pip install wordfreq opcional)"""
import json, re, sys, collections
try:
    from wordfreq import zipf_frequency
except ImportError:
    zipf_frequency = None

# --- 1. Padrões de erro (waza English Coaching) ---
PATTERNS = [
 (r"\bdiscuss(es|ed|ing)? about\b", "Redundant preposition", "discuss about → discuss"),
 (r"\bdepend(s|ed|ing)? of\b", "Wrong preposition", "depend of → depend on"),
 (r"\bmarried with\b", "Wrong preposition", "married with → married to"),
 (r"\bgood in\b(?! (the|a|an) )", "Wrong preposition", "good in → good at"),
 (r"\b(I|you|we|they|he|she) (have|has) \d+ years\b", "Unnatural phrasing (calque)", "have N years → am N years old"),
 (r"\bsince \d+ (years|months|days)\b", "Tense error / preposition", "since N years → for N years"),
 (r"\b(didn't|did not|doesn't|don't) (went|saw|did|ate|came|took|made|had|was|were|liked|wanted)\b", "Wrong verb form", "did not + base verb"),
 (r"\bmore (better|worse|bigger|easier)\b", "Double comparative", "more better → better"),
 (r"\bexplain (me|him|her|us|them)\b", "Missing preposition", "explain me → explain to me"),
 (r"\bsay (me|him|her|us|them)\b", "Wrong verb", "say me → tell me"),
 (r"\b(he|she|it) (don't|have)\b(?! to)", "Subject-verb agreement", "he don't → he doesn't"),
 (r"\bI am agree\b", "Wrong verb form", "I am agree → I agree"),
 (r"\bmake a question\b", "Collocation", "make a question → ask a question"),
 (r"\bprefer \w+ than\b", "Wrong preposition", "prefer A than B → prefer A to B"),
 (r"\b(people|police) (is|was|has)\b", "Subject-verb agreement", "people is → people are"),
 (r"\ban? (informations|advices|furnitures|equipments)\b|\b(informations|advices|furnitures)\b", "Uncountable noun", "information/advice"),
 (r"\bit's? (have|has) \w+ (people|things)\b", "Calque 'tem'", "there is/are"),
 (r"\blook forward to (\w+)(?<!ing)\b(?! the| your| our| my| it| that| this| hearing| seeing| meeting| working)", "Gerund vs. base verb", "look forward to + -ing"),
 (r"\bIf \w+ will\b", "Tense error", "if + present (não 'will')"),
 (r"\b(he|she|it) (?!(?:is|was|has|does|can|will|would|should|might|must|could|did|may|because|and|but|or|so|that|when|if|then|also|never|really|just|still|only)\b)(\w+[^s\W])\b(?= (every|always|usually))", "Subject-verb agreement (3rd person)", "he work every → he works"),
]
# artigo a/an
VOWEL_SOUND_EXC = {"hour","honest","honor","heir"}
CONS_SOUND_EXC = {"university","user","one","unique","european","uniform","useful","usual","unit","us","union","once","eu","u.s."}
def article_issues(en):
    out=[]
    for m in re.finditer(r"\b(a|an) ([A-Za-z][\w.-]*)", en):
        art,w=m.group(1).lower(),m.group(2).lower()
        vowel = (w[0] in "aeiou" and not any(w.startswith(x) for x in CONS_SOUND_EXC)) or any(w.startswith(x) for x in VOWEL_SOUND_EXC)
        if art=="a" and vowel: out.append(("Wrong article", f"a {w} → an {w}"))
        if art=="an" and not vowel: out.append(("Wrong article", f"an {w} → a {w}"))
    return out

# --- 2. Calibração CEFR (AutoSkill) ---
MAXLEN = {"A1":9,"A2":11,"B1":13,"B2":15,"C1":18}
RARE  = {"A1":3.0,"A2":2.7}   # zipf mínimo de cada palavra em A1/A2
SLANG_OK = {"gonna","wanna","gotta","lemme","dunno","kinda","whaddaya","shoulda","brb","ttyl","idk","omw","tbh","lol","np","sus","lit","lowkey","cap","stoked","bucks","in-laws","roommates","restroom","aninha","jake","ana","maya","henry","mike","sarah","austin","ohio","recife","boston","texas","minas","uber","canada","são","paulo","sushi","nonstop","oat","muffin","refill","yep"}
GRAMMAR_LEVEL = [  # estruturas que não deveriam aparecer antes do nível
 (r"\bhad \w+ed\b|\bwould have\b|\bshould have\b|\bcould have\b", "B2"),
 (r"^(Never|Rarely|Seldom|Little|Hardly|Only then|Not only|Under no) \w+ \w+", "C1"),
 (r"\b(has|have) been \w+ing\b", "B1"),
]
ORDER=["A1","A2","B1","B2","C1"]

def check(course):
    rep=collections.defaultdict(list); seen={}
    for u in course["units"]:
        lv=u["level"]
        for s in u["s"]:
            en, sid = s["en"], s["id"]
            for rx,cat,fix in PATTERNS:
                if re.search(rx, en, re.I): rep["erro"].append((sid,en,cat,fix))
            for cat,fix in article_issues(en): rep["erro"].append((sid,en,cat,fix))
            n=len(re.findall(r"[\w']+", en))
            if n>MAXLEN[lv]+2: rep["cefr-tamanho"].append((sid,en,f"{n} palavras (máx {MAXLEN[lv]} p/ {lv})",""))
            if zipf_frequency and lv in RARE and not u["id"].startswith(("us-","tips-")):
                en2=re.sub(r"(?<![A-Za-z])'[^']+'","",en)
                for w in re.findall(r"[A-Za-z][a-z']+", en2):
                    wl=re.sub(r"'(s|re|ll|ve|d|m)$","",w.lower()).strip("'")
                    if wl in SLANG_OK or w[0].isupper() and en2.index(w)>0: continue
                    if zipf_frequency(wl,"en")<RARE[lv]: rep["cefr-vocab"].append((sid,en,f"'{w}' raro p/ {lv} (zipf {zipf_frequency(wl,'en'):.1f})",""))
            for rx,need in GRAMMAR_LEVEL:
                if re.search(rx,en) and ORDER.index(lv)<ORDER.index(need) and not u["id"].startswith(("us-","tips-","phr-")):
                    rep["cefr-gramática"].append((sid,en,f"estrutura de {need} em {lv}",""))
            if not s.get("pt","").strip(): rep["integridade"].append((sid,en,"sem tradução",""))
            if s.get("k") and s["k"] not in en: rep["integridade"].append((sid,en,"k fora da frase",""))
            if n<2: rep["integridade"].append((sid,en,"frase curta demais p/ montar",""))
            if re.search(r"\s{2,}|\s[,.?!]", en): rep["integridade"].append((sid,en,"espaçamento",""))
            if en[-1] not in ".?!" and not u["id"]=="us-text": rep["integridade"].append((sid,en,"sem pontuação final",""))
            key=en.lower().strip(" .!?")
            if key in seen and seen[key]!=u["id"]: rep["repetida (reforço)"].append((sid,en,f"também em {seen[key]}",""))
            seen.setdefault(key,u["id"])
        for q in u["mcq"]:
            if not (0<=q["a"]<len(q["o"])): rep["integridade"].append((u["id"],q["q"],"mcq resposta inválida",""))
        for c in u.get("teach") or []:
            for en,_ in c["ex"]:
                for rx,cat,fix in PATTERNS:
                    if re.search(rx,en,re.I): rep["erro"].append((u["id"]+"/aula",en,cat,fix))
            if c.get("vs") and not any(re.search(rx,c["vs"][1],re.I) for rx,_,_ in PATTERNS):
                pass
        if not u.get("teach"): rep["integridade"].append((u["id"],"","sem mini-aula",""))
        st=u.get("story")
        if not st: rep["integridade"].append((u["id"],"","sem história",""))
        else:
            for l in st["lines"]:
                for rx,cat,fix in PATTERNS:
                    if re.search(rx,l["en"],re.I): rep["erro"].append((u["id"]+"/story",l["en"],cat,fix))
                for cat,fix in article_issues(l["en"]): rep["erro"].append((u["id"]+"/story",l["en"],cat,fix))
                if l["who"] not in st["cast"]: rep["integridade"].append((u["id"],l["en"],"personagem sem nome",""))
    return rep

if __name__=="__main__":
    import os
    default=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","app","data","course.json")
    c=json.load(open(sys.argv[1] if len(sys.argv)>1 else default,encoding="utf-8"))
    rep=check(c); total=sum(len(v) for v in rep.values())
    n=sum(len(u["s"]) for u in c["units"])
    print(f"{n} frases, {sum(1 for u in c['units'] if u.get('story'))} histórias verificadas")
    for k,v in rep.items():
        print(f"\n== {k}: {len(v)}")
        for x in v: print("  ", " | ".join(str(i) for i in x if i))
    tp=os.path.join(os.path.dirname(os.path.abspath(sys.argv[1] if len(sys.argv)>1 else default)),"talk.json")
    if os.path.exists(tp):
        tk=json.load(open(tp,encoding="utf-8"))["talks"]; terr=[]
        for t in tk:
            for tu in t["turns"]:
                for m in tu["models"]+[tu["q"]]:
                    for rx,cat,fix in PATTERNS:
                        if re.search(rx,m,re.I): terr.append((t["id"],m,cat))
                    terr+=[(t["id"],m,c) for c,_ in article_issues(m)]
        print(f"\n== conversas: {len(tk)} cenários, respostas-modelo com alerta: {len(terr)}")
        for x in terr: print("  ", " | ".join(x))
        total+=len(terr)
    print("\nTOTAL de alertas:", total)
    # "repetida (reforço)" é informativo; erro de inglês ou de integridade quebra o build.
    sys.exit(1 if rep.get("erro") or rep.get("integridade") else 0)
