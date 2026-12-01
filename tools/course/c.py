# Helpers para o conteúdo do curso
UNITS=[]
def U(uid, level, title, src, intro, sents, pairs, tips=None):
    UNITS.append({"id":uid,"level":level,"title":title,"src":src,"intro":intro,"s":sents,"pairs":pairs,"tips":tips or []})
def S(en, pt, k=None, tip=None, alt=None, ptalt=None):
    d={"en":en,"pt":pt}
    if k: 
        assert k in en, (k,en)
        d["k"]=k
    if tip: d["tip"]=tip
    if alt: d["alt"]=alt
    if ptalt: d["ptalt"]=ptalt
    return d
EXTRA={}
STORIES={}
def M(uid, sents, pairs=()):
    """Acrescenta frases (en, pt, k, tip) e pares a uma unidade já criada."""
    lst=EXTRA.setdefault(uid,{"s":[],"pairs":[]})
    for t in sents:
        en,pt=t[0],t[1]; k=t[2] if len(t)>2 else None; tip=t[3] if len(t)>3 else None
        alt=t[4] if len(t)>4 else None
        lst["s"].append(S(en,pt,k,tip,alt))
    lst["pairs"].extend([list(p) for p in pairs])
def ST(uid, title, cast, lines, qs):
    """História: cast = {"A":"Nome",...}; lines = [(quem, en, pt)]; qs = [(depois_da_linha, pergunta, [opções], correta, explicação)]"""
    STORIES[uid]={"title":title,"cast":cast,"lines":[{"who":w,"en":e,"pt":p} for w,e,p in lines],
                  "qs":[{"after":a,"q":q,"o":o,"a":c,"e":x} for a,q,o,c,x in qs]}
    for a,q,o,c,x in qs: assert 0<=a<len(lines) and 0<=c<len(o), (uid,q)
