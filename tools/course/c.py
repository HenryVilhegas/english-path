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
