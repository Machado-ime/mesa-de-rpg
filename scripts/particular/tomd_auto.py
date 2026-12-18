# Converte um PDF em Markdown por capítulo + índice de seções (JSON). Uso: tomd.py <pdf> <cfg> <outdir>
import sys, re, json, os, pymupdf
pdf, out = sys.argv[1], sys.argv[2]
import collections
_d=pymupdf.open(pdf); _c=collections.Counter(); _n=collections.Counter()
for _p in _d:
    for _b in _p.get_text('dict')['blocks']:
        for _l in _b.get('lines',[]):
            for _s in _l['spans']:
                _t=_s['text'].strip()
                if _t: k=(round(_s['size'],1),_s['font']); _c[k]+=len(_t); _n[k]+=1
_sz=collections.Counter()
for (s,f),v in _c.items(): _sz[s]+=v
BODY=_sz.most_common(1)[0][0]
_hs=collections.Counter()
for (s,f),v in _c.items():
    if BODY+1.4<=s<=45 and v/_n[(s,f)]<45: _hs[s]+=v
cand=sorted([s for s,v in _hs.items() if v>=80], reverse=True)
tiers=[]
for s in cand:
    if tiers and tiers[-1][-1]-s<=0.6: tiers[-1].append(s)
    else: tiers.append([s])
SZLV={}
for i,t in enumerate(tiers[:9]):
    for s in t: SZLV[s]=min(i+1,6)
HF={k:SZLV[k[0]] for k,v in _c.items() if k[0] in SZLV and v/_n[k]<45}
print('corpo',BODY,'niveis',tiers[:6], file=sys.stderr)
cfg={'maxh':45}
_pc=collections.Counter()
def MARG(bb,W,H): return bb[1]<0.075*H or bb[3]>0.925*H or bb[2]<0.06*W or bb[0]>0.94*W
for _p in _d:
    seen=set(); _H=_p.rect.height; _W=_p.rect.width
    for _b in _p.get_text('dict')['blocks']:
        for _l in _b.get('lines',[]):
            t=''.join(x['text'] for x in _l['spans']).strip()
            if not MARG(_l['bbox'],_W,_H): continue
            if t and len(t)<70 and not t.isdigit(): seen.add(re.sub(r'\d+','#',t))
    _pc.update(seen)
REP={t for t,v in _pc.items() if v>max(8,0.12*len(_d))}
print('cabecalhos repetidos',sorted(REP)[:15], file=sys.stderr)
LINES=[]
def clean(t): return re.sub(r'[\t\r\xa0]+',' ',t)
def level(s): return HF.get((round(s['size'],1),s['font']))
def islabel(s): return False
d = pymupdf.open(pdf)
items=[]  # (kind, level, text, page)
for pno,p in enumerate(d, start=1):
    H=p.rect.height
    W=p.rect.width
    bl=[b for b in p.get_text('dict', sort=False)['blocks'] if 'lines' in b]
    def ck(b):
        x0,y0,x1,y1=b['bbox']
        if x1-x0>0.6*W: return (0,y0)
        return (0 if (x0+x1)/2<W/2 else 1, y0)
    bl.sort(key=ck)
    for b in bl:
        mx=max((sp['size'] for l in b['lines'] for sp in l['spans']), default=0)
        btxt=''.join(sp['text'] for l in b['lines'] for sp in l['spans']).strip()
        if mx<13 and len(btxt)<70 and (b['bbox'][1] < 0.045*H or b['bbox'][3] > 0.965*H): continue  # cabeçalho/rodapé
        para=[]; head=None
        def fpara():
            global para
            if not para: return
            txt=''
            for ln in para:
                if txt.endswith('\xad'): txt=txt[:-1]+ln
                elif txt.endswith('-') and not txt.endswith(' -'): txt=txt[:-1]+ln
                else: txt+=(' ' if txt else '')+ln
            txt=re.sub(r'\*\*\s*\*\*','',txt); txt=re.sub(r'(?<!\*)\*\s*\*(?!\*)','',txt); txt=re.sub(r' +',' ',txt.replace('\xad',''))
            items.append(('p',0,txt,pno)); para=[]
        def fhead():
            global head
            if head: items.append(('h',head[0],re.sub(r'\s+',' ',head[1].replace('\xad','')).strip(),pno)); head=None
        for l in b['lines']:
            _raw=''.join(x['text'] for x in l['spans']).strip()
            if re.sub(r'\d+','#',_raw) in REP and MARG(l['bbox'],W,H): continue
            if _raw: LINES.append([pno,_raw,round(max(x['size'] for x in l['spans']),1),any('Bold' in x['font'] or 'Semi' in x['font'] or 'Black' in x['font'] or 'Heavy' in x['font'] for x in l['spans'] if x['text'].strip())])
            line=''
            lvs=[level(sp) for sp in l['spans'] if clean(sp['text']).strip()]
            hl=next((x for x in lvs if x), None); htxt=''
            hf=next((sp['font'] for sp in l['spans'] if clean(sp['text']).strip() and level(sp)), None)
            for s in l['spans']:
                t=clean(s['text'])
                if hl and (level(s) or s['font']==hf or 'SC700' in s['font'] or not t.strip()): htxt+=t; continue
                if not t.strip(): line+=t; continue
                if islabel(s): line+=f"**{t.strip()}** "; continue
                f=s['font']; bold='Bold' in f or 'SemiBold' in f; it='Italic' in f or 'Ita' in f
                st=t.strip(); pre=t[:len(t)-len(t.lstrip())]; post=t[len(t.rstrip()):]
                if bold and it: line+=f"{pre}***{st}***{post}"
                elif bold: line+=f"{pre}**{st}**{post}"
                elif it: line+=f"{pre}*{st}*{post}"
                else: line+=t
            if hl and htxt.strip():
                if head and head[0]==hl and not para: head=(hl, head[1]+' '+htxt.strip())
                else: fpara(); fhead(); head=(hl, htxt.strip())
            line=line.strip()
            if line:
                fhead(); para.append(line)
        fhead(); fpara()
# monta seções
os.makedirs(out, exist_ok=True)
secs=[]; path=[]; cur=None
for k,lv,t,pg in items:
    if k=='h':
        path=[x for x in path if x[0]<lv]+[(lv,t)]
        cur={'titulo':t,'nivel':lv,'caminho':[x[1] for x in path],'pagina':pg,'texto':[]}; secs.append(cur)
    else:
        if cur is None: cur={'titulo':'(início)','nivel':1,'caminho':['(início)'],'pagina':pg,'texto':[]}; secs.append(cur)
        if pg!=cur.get('_lp',cur['pagina']): cur['texto'].append(f'<!-- p. {pg} -->')
        cur['_lp']=pg; cur['texto'].append(t)
for s in secs: s.pop('_lp',None)
m=[]
for s in secs:
    if m and not m[-1]['texto'] and m[-1]['nivel']==s['nivel'] and m[-1]['pagina']==s['pagina'] and len(m[-1]['titulo'])<40:
        t=m[-1]['titulo']+' '+s['titulo']; s['titulo']=t; s['caminho']=s['caminho'][:-1]+[t]; m[-1]=s
    else: m.append(s)
secs=m
json.dump(secs, open(os.path.join(out,'_secoes.json'),'w'), ensure_ascii=False, indent=1)
print(len(secs),'seções')
json.dump(LINES, open(os.path.join(out,'_linhas.json'),'w'), ensure_ascii=False)
