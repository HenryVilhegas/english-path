# Gera app/data/course.json a partir das unidades (u_*.py) + frases/questões já existentes no app.
# Uso: python tools/course/build.py
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c import UNITS
import u_a1,u_a2,u_b1,u_b2,u_c1
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","app","data")
LV_COLOR={"A1":"#58cc02","A2":"#1cb0f6","B1":"#ce82ff","B2":"#ff9600","C1":"#ff4b4b"}
cache={}
def load(f):
    if f not in cache: cache[f]=json.load(open(f"{SRC}/{f}",encoding="utf-8"))
    return cache[f]
def clean(s): return re.sub(r"<[^>]+>","",s).strip()
out=[]; stats=[]
for u in UNITS:
    mod,sec=u["src"]
    sents=[dict(x, id=f"{u['id']}-s{i+1}") for i,x in enumerate(u["s"])]
    seen={x["en"].lower() for x in sents}
    extra=[]
    for f in (f"{mod}-study.json",f"{mod}-deep.json"):
        for s in load(f)["sections"]:
            if s["title"]!=sec: continue
            for b in s["blocks"]:
                for raw in b.get("say",[]):
                    parts=[p.strip() for p in raw.split("|")]
                    if len(parts)<2: continue
                    en,pt=clean(parts[0]).replace("↗","").replace("↘","").strip(),clean(parts[1])
                    if not pt or re.search(r"[–/→=]",en) or re.search(r"[–→=]",pt): continue
                    n=len(en.split())
                    if n<3 or n>14 or en.lower() in seen: continue
                    seen.add(en.lower()); extra.append({"en":en,"pt":pt})
    extra=extra[:10]
    for i,x in enumerate(extra): x["id"]=f"{u['id']}-x{i+1}"
    qs=[q for q in load(f"{mod}.json")["questions"] if q["topic"]==sec]
    mcq=[{"q":clean(q["question"]) if False else q["question"],"o":q["options"],"a":q["answer"],"e":q.get("explanation","")} for q in qs if isinstance(q["answer"],int)]
    assert sec in [s["title"] for s in load(f"{mod}-study.json")["sections"]], (mod,sec)
    out.append({"id":u["id"],"level":u["level"],"color":LV_COLOR[u["level"]],"title":u["title"],"intro":u["intro"],"tips":u["tips"],
                "module":mod,"section":sec,"s":sents+extra,"pairs":u["pairs"],"mcq":mcq})
    stats.append((u["id"],len(sents),len(extra),len(mcq)))
json.dump({"version":1,"units":out},open(os.path.join(SRC,"course.json"),"w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
for s in stats: print(s)
print("total sentences", sum(a+b for _,a,b,_ in stats), "mcq", sum(c for *_,c in stats))
