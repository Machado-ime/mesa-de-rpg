# Converte um PDF em Markdown por capítulo + índice de seções (JSON). Uso: tomd.py <pdf> <cfg> <outdir>
import sys, re, json, os, pymupdf
CFG = {
 'srd52': {'h': [(25,1,None),(17.5,2,None),(14.5,6,None),(13.9,3,None),(11.9,4,'SemiBold'),(10.4,5,'SemiBold')], 'label': [(11.9,'GillSans')]},
 'srd51en': {'h': [(25,1,None),(17.5,2,None),(13.8,3,None),(11.9,4,None)], 'label': [(10.7,'Calibri-Bold')]},
 'srd51es': {'h': [(25,1,None),(17.5,2,None),(13.8,3,None),(11.9,4,None)], 'label': [(10.9,'Calibri-Bold')]},
 'bfrd': {'h': [(39,1,None),(21.5,2,None),(15.5,3,None),(11.8,4,'Semibold'),(10.95,4,'FranklinGothic'),(10.3,4,'Semibold'),(8.85,5,'SegoeUIBlack')], 'label': [(7.95,'SegoeUI-Semibold')], 'maxh':40},
 'basic':  {'h': [(23,1,None),(19.5,2,None),(16.5,3,None),(14.5,3,None),(11.9,5,'MrsEavesSmallCaps'),(10.9,4,'Bold')], 'label': [(11.9,'ScalaSansScOffc')], 'maxh':30},
}
pdf, cfgname, out = sys.argv[1], sys.argv[2], sys.argv[3]
cfg = CFG[cfgname]
def clean(t): return re.sub(r'[\t\r\xa0]+',' ',t)
def level(s):
    if s['size'] > cfg.get('maxh',99): return None
    for th,lv,need in cfg['h']:
        if s['size']>=th and (need is None or need in s['font']): return lv
    return None
def islabel(s): return any(s['size']>=th and f in s['font'] and s['size']<th+0.5 for th,f in cfg['label'])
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
            line=''
            lvs=[level(sp) for sp in l['spans'] if clean(sp['text']).strip()]
            hl=next((x for x in lvs if x), None); htxt=''
            for s in l['spans']:
                t=clean(s['text'])
                if hl and (level(s) or 'SC700' in s['font'] or not t.strip()): htxt+=t; continue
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
