import sys, re, json, pymupdf
pdf=sys.argv[1]; classes=json.loads(sys.argv[2]); COLS=json.loads(sys.argv[3])
d=pymupdf.open(pdf)
TOK=re.compile(r'^(—|–|\+?\d+(,\d+)?|\d*[dD]\d+|ft\.|m)$')
def parse(text, ncols):
    toks=re.sub(r'\s+',' ',text).strip().split(' ')
    if not toks or not toks[0].isdigit(): return None
    L=int(toks[0]); prof=toks[1]; rest=toks[2:]
    tk=[]; words=[]
    for w in rest:
        if TOK.match(w) and (w not in ('ft.','m') or tk): 
            if w in ('ft.','m'): tk[-1]+=' '+w
            else: tk.append(w)
        else: words.append(w)
    # tokens excedentes voltam para o texto (ex.: números dentro de nomes)
    extra=tk[:-ncols] if ncols else tk; cols=tk[-ncols:] if ncols else []
    feats=' '.join(words+extra) if extra else ' '.join(words)
    return L,{'prof':prof,'features':feats.replace('- ',''),'cols':cols}
out={}
for name,pg in classes.items():
    ncols=len(COLS.get(name,[])); best=None
    for pn in (pg,pg+1,pg+2):
        page=d[pn-1]
        for t in page.find_tables().tables:
            rows=t.extract()
            if len(rows)>=8 and any((r[0] or '').strip().startswith('1') for r in rows):
                if best is None or len(rows)>len(best[2]): best=(pn,t.bbox,rows,page)
        if best: break
    if not best: out[name]=None; continue
    pn,bb,rows,page=best
    lv={}
    for r in rows:
        res=parse(' '.join(c for c in r if c), ncols)
        if res: lv[res[0]]=res[1]
    if 20 not in lv:
        words=[w for w in page.get_text('words') if w[1]>bb[3]-4 and w[1]<bb[3]+30 and w[0]>=bb[0]-5 and w[2]<=bb[2]+5]
        y20=next((w[1] for w in sorted(words,key=lambda w:w[0]) if w[4]=='20'),None)
        words=[w for w in words if y20 is not None and abs(w[1]-y20)<3]
        words.sort(key=lambda w:w[0])
        res=parse(' '.join(w[4] for w in words), ncols)
        if res and res[0]==20: lv[20]=res[1]
    out[name]={'pagina':pn,'colunas':COLS.get(name,[]),'niveis':{k:lv[k] for k in sorted(lv)}}
json.dump(out,sys.stdout,ensure_ascii=False)
