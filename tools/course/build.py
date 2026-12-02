# Gera app/data/course.json a partir das unidades (u_*.py), frases extras e histórias (x_*.py)
# + frases/questões já existentes no app. Uso: python tools/course/build.py
# Depois valide: python tools/course/validate.py
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c import UNITS, EXTRA, STORIES
import u_a1,u_a2,u_b1,u_b2,u_c1
import x_a1,x_a2,x_b1,x_b2,x_c1
from teach import TEACH
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","app","data")
LV_COLOR={"A1":"#58cc02","A2":"#1cb0f6","B1":"#ce82ff","B2":"#ff9600","C1":"#ff4b4b"}
cache={}
def load(f):
    if f not in cache: cache[f]=json.load(open(f"{SRC}/{f}",encoding="utf-8"))
    return cache[f]
def clean(s): return re.sub(r"<[^>]+>","",s).strip()
out=[]; stats=[]; gseen=set()
for u in UNITS:
    mod,sec=u["src"]
    sents=[dict(x, id=f"{u['id']}-s{i+1}") for i,x in enumerate(u["s"])]
    ex=EXTRA.get(u["id"],{"s":[],"pairs":[]})
    sents+= [dict(x, id=f"{u['id']}-n{i+1}") for i,x in enumerate(ex["s"])]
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
                    if n<3 or n>14 or en.lower() in seen or en.lower().strip(" .!?") in gseen: continue
                    if "(" in en or en[-1] not in ".?!": continue
                    seen.add(en.lower()); extra.append({"en":en,"pt":pt})
    extra=extra[:10]
    gseen |= {x["en"].lower().strip(" .!?") for x in sents+extra}
    for i,x in enumerate(extra): x["id"]=f"{u['id']}-x{i+1}"
    qs=[q for q in load(f"{mod}.json")["questions"] if q["topic"]==sec]
    mcq=[{"q":clean(q["question"]) if False else q["question"],"o":q["options"],"a":q["answer"],"e":q.get("explanation","")} for q in qs if isinstance(q["answer"],int)]
    assert sec in [s["title"] for s in load(f"{mod}-study.json")["sections"]], (mod,sec)
    out.append({"id":u["id"],"level":u["level"],"color":LV_COLOR[u["level"]],"title":u["title"],"intro":u["intro"],"tips":u["tips"],
                "module":mod,"section":sec,"s":sents+extra,"pairs":u["pairs"]+ex["pairs"],"mcq":mcq,"story":STORIES.get(u["id"]),"teach":TEACH[u["id"]]})
    stats.append((u["id"],len(sents),len(extra),len(mcq)))
assert set(STORIES)<= {u["id"] for u in UNITS}
json.dump({"version":3,"units":out},open(os.path.join(SRC,"course.json"),"w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
for s in stats: print(s)
print("total sentences", sum(a+b for _,a,b,_ in stats), "mcq", sum(c for *_,c in stats))

import talk
assert all(t["unit"] in {u["id"] for u in UNITS} for t in talk.T)
json.dump({"version":1,"talks":talk.T},open(os.path.join(SRC,"talk.json"),"w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
print("talks", len(talk.T), "turnos", sum(len(t["turns"]) for t in talk.T))
