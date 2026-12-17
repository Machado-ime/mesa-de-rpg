import sys, re, json, os, unicodedata
src, outdir, metaf = sys.argv[1:4]
S=json.load(open(src)); meta=json.load(open(metaf))
def body(x): return '\n\n'.join(x['texto'])
def nopg(t): return re.sub(r'\s*<!-- p\. \d+ -->\s*',' ',t).strip()
def slug(t): t=unicodedata.normalize('NFKD',t).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+','-',t).strip('-')
def title(t): return t.title() if t.isupper() else t
os.makedirs(outdir+'/json',exist_ok=True); os.makedirs(outdir+'/md',exist_ok=True)
def save(n,it): json.dump({'meta':meta,'itens':it},open(f'{outdir}/json/{n}.json','w'),ensure_ascii=False,indent=1); print(n,len(it))
SP=re.compile(r'^\*?(?:(\d)(?:st|nd|rd|th)[- ](?:level|Circle) (.+?)|(.+?) [Cc]antrip)(?: \(ritual\))?\*?(?=\s|$)')
spells=[]; mons=[]
for i,x in enumerate(S):
    if not x['texto']: continue
    t0=x['texto'][0].strip(); h=' '.join(x['texto'])
    m=SP.match(t0)
    if m and 'Casting Time' in h and 'Duration' in h:
        k=h.find('Duration:'); rest=h[k+9:].strip()
        DUR=re.match(r'^((?:Concentration, up to |Up to )?(?:\d+ \w+)|Instantaneous|Until dispelled(?: or triggered)?|Special)',rest)
        du=DUR.group(1) if DUR else ''; desc=rest[len(du):].strip()
        g=lambda a,b: (re.search(rf'{a}:\s*(.*?)\s*{b}:',h).group(1) if re.search(rf'{a}:\s*(.*?)\s*{b}:',h) else '')
        up=''
        for u in ('At Higher Levels','Cast at Higher Circles','At Higher Circles'):
            kk=desc.find(f'***{u}.***')
            if kk>=0: up=desc[kk:].replace(f'***{u}.***','').strip(); desc=desc[:kk].strip()
        lvl=int(m.group(1)) if m.group(1) else 0
        spells.append({'id':slug(x['titulo']),'nome':title(x['titulo']),'nivel':lvl,'escola':(m.group(2) or m.group(3) or '').strip('* '),'tempo':g('Casting Time','Range'),
            'alcance':g('Range','Components'),'componentes':g('Components','Duration'),'duracao':du,'concentracao':'Concentration' in du,'ritual':'ritual' in t0.lower(),
            'texto':nopg(desc),'nivel_superior':nopg(up),'pagina':x['pagina']})
    elif re.search(r'(^|\s)(Armor Class|AC) \d+',' '.join(x['texto'][:3])) and re.search(r'Hit Points|HP \d',h) and re.search(r'Challenge|CR \d|Level \d+',h):
        mons.append({'id':slug(x['titulo']),'nome':title(x['titulo']),'tipo':t0.strip('* ')[:120],'texto':body(x),'pagina':x['pagina']})
save('magias',spells); save('monstros',mons)
CH=[i for i,x in enumerate(S) if x['nivel']==1]
for n,i in enumerate(CH):
    end=CH[n+1] if n+1<len(CH) else len(S)
    md=[f"<!-- {meta['atribuicao']} -->",f"# {title(S[i]['titulo'])}",f"*Página {S[i]['pagina']}*",body(S[i])]
    for y in S[i+1:end]: md.append('#'*min(6,y['nivel'])+' '+title(y['titulo'])+f"  <!-- p. {y['pagina']} -->"); md.append(body(y))
    open(f"{outdir}/md/{n:02d}-{slug(S[i]['titulo'])[:40]}.md",'w').write('\n\n'.join(p for p in md if p.strip())+'\n')
json.dump({'meta':meta,'secoes':S},open(f'{outdir}/json/secoes.json','w'),ensure_ascii=False)
