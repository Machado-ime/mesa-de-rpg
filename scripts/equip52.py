import sys, re, json, pymupdf
pdf, p0, p1, out, lang = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5]
d=pymupdf.open(pdf)
rows=[]
for extra in sys.argv[6:]: rows.append({'pagina':0,'categoria':None,'linha':extra,'celulas':[extra]})
for pn in range(p0,p1+1):
    page=d[pn-1]
    for t in page.find_tables().tables:
        cat=None
        for r in t.extract():
            cells=[re.sub(r'\s+',' ',c or '').strip() for c in r]
            ne=[c for c in cells if c]
            if not ne: continue
            if len(ne)==1 and not re.search(r'\d',ne[0]) : cat=ne[0]; continue
            rows.append({'pagina':pn,'categoria':cat,'linha':' '.join(ne),'celulas':ne})
W=r'(?P<w>[\d½¼/,.]+ (?:lb\.|kg)|—)'; C=r'(?P<c>[\d,.]+ (?:CP|SP|EP|GP|PP|PC|PP|PE|PO|PPT))'
weap=re.compile(rf'^(?P<n>.+?) (?P<d>\d+d\d+|\d+) (?P<t>Bludgeoning|Piercing|Slashing) (?P<p>.*?) ?(?P<m>Cleave|Graze|Nick|Push|Sap|Slow|Topple|Vex) {W} {C}$')
arm=re.compile(rf'^(?P<n>.+?) (?P<ac>\+?\d+(?: \+ Dex modifier(?: \(max 2\))?)?) (?P<s>—|Str \d+) (?P<st>Disadvantage|—) {W} {C}$')
gen=re.compile(rf'^(?P<n>.+?) {W} {C}$')
res={'armas':[],'armaduras':[],'outros':[]}
for r in rows:
    l=r['linha']
    if lang=='en' and not weap.match(l):
        mm=re.match(r'^(.*\d[\d,]* (?:CP|SP|EP|GP|PP)) (.+)$',l)
        if mm:
            head,tail=mm.groups()
            h2=re.match(r'^(.+? \d+d\d+ (?:Bludgeoning|Piercing|Slashing) )(.*?) ?(Cleave|Graze|Nick|Push|Sap|Slow|Topple|Vex) (.+)$',head)
            if h2: l=f"{h2.group(1)}{h2.group(2)}, {tail} {h2.group(3)} {h2.group(4)}"
    m=weap.match(l) if lang=='en' else None
    if m: res['armas'].append({'nome':m['n'],'dano':m['d']+' '+m['t'],'propriedades':m['p'].strip(),'maestria':m['m'],'peso':m['w'],'custo':m['c'],'categoria':r['categoria'],'pagina':r['pagina']}); continue
    m=arm.match(l) if lang=='en' else None
    if m: res['armaduras'].append({'nome':m['n'],'ca':m['ac'],'forca':m['s'],'furtividade':m['st'],'peso':m['w'],'custo':m['c'],'categoria':r['categoria'],'pagina':r['pagina']}); continue
    m=gen.match(l)
    if m: res['outros'].append({'nome':m['n'],'peso':m['w'],'custo':m['c'],'categoria':r['categoria'],'pagina':r['pagina']}); continue
    res['outros'].append({'nome':r['celulas'][0],'linha':l,'categoria':r['categoria'],'pagina':r['pagina']})
json.dump(res,open(out,'w'),ensure_ascii=False,indent=1)
print({k:len(v) for k,v in res.items()})
