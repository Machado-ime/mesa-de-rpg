# Separa opções de jogador (subclasses, espécies, talentos, antecedentes, itens, classes) a partir de _secoes.json, com uma config por livro.
import json, sys, re, unicodedata
S=json.load(open(sys.argv[1])); meta=json.load(open(sys.argv[2])); cfg=json.load(open(sys.argv[3])); out=sys.argv[4]
def slug(t): t=unicodedata.normalize('NFKD',t).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+','-',t).strip('-')
def nopg(t): return re.sub(r'\s*<!-- p\. \d+ -->\s*','\n\n',t).strip()
CL='Bender|Tamer|Barbarian|Bard|Cleric|Druid|Fighter|Monk|Paladin|Ranger|Rogue|Sorcerer|Warlock|Wizard|Artificer|Jaeger|Apothecary|Blood Hunter'
res={}
for c in cfg:
    cat=c['cat']; lv=c['lv']; skip=re.compile(c.get('skip','^$'),re.I)
    idx=[i for i,x in enumerate(S) if c['a']<=x['pagina']<=c['b'] and x['nivel']==lv and not skip.search(x['titulo'])]
    for i in idx:
        x=S[i]; parts=['\n\n'.join(x['texto'])]
        for y in S[i+1:]:
            if y['nivel']<=lv or y['pagina']>c['b']+1: break
            parts.append('#'*min(6,y['nivel']-lv+3)+' '+y['titulo']); parts.append('\n\n'.join(y['texto']))
        n=x['titulo'].strip(); cls=c.get('cls','')
        if cls=='prefix':
            m=re.match(r'^('+CL+r')(?: Patron)?\s*[:\-–]\s*(.+)$',n,re.I)
            if m: cls, n = m.group(1).title(), m.group(2).strip()
            else: cls=''
        elif cls=='parent':
            par=[p for p in x['caminho'][:-1] if re.search(CL,p,re.I)]
            cls=(re.search(CL,par[-1],re.I).group(0).title() if par else '')
        it={'id':meta['sigla']+'-'+slug(n),'n':n,'src':meta['sigla'],'rg':meta['regras'],'p':x['pagina'],'t':nopg('\n\n'.join(p for p in parts if p.strip()))}
        if cat=='subclasses': it['ce']=cls
        res.setdefault(cat,[]).append(it)
for k,v in res.items():
    json.dump({'meta':meta,'itens':v},open(f'{out}/{k}.json','w'),ensure_ascii=False,indent=1)
    print(k,len(v),'|',', '.join((i.get('ce','')+':' if i.get('ce') else '')+i['n'] for i in v)[:600])
