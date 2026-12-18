# Magias 2014 e 2024 a partir de _secoes.json
import json, sys, re, unicodedata
S=json.load(open(sys.argv[1])); meta=json.load(open(sys.argv[2])); out=sys.argv[3]
def slug(t): t=unicodedata.normalize('NFKD',t).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+','-',t).strip('-')
def nopg(t): return re.sub(r'\s*<!-- p\. \d+ -->\s*',' ',t).replace('*','').strip()
R24=re.compile(r'^\W*(?:Level (\d) (\w+)|(\w+) Cantrip)\b(?: \(([^)]*)\))?',re.I)
R14=re.compile(r'^\W*(?:(\d)(?:st|nd|rd|th)[- ]level (\w+)|(\w+) cantrip)(?: \(ritual\))?',re.I)
LBL=['Casting Time','Range','Components','Duration','Class(?:es)?','Spell Lists?']
sp=[]
for x in S:
    h=' '.join(x['texto']).replace('**','')
    if 'Casting Time' not in h or 'Duration' not in h: continue
    m=R24.match(h) or R14.match(h)
    if not m: continue
    def g(lbl):
        mm=re.search(rf'{lbl}:\s*(.*?)(?=\s+(?:{"|".join(LBL)}):|$)',h)
        return mm.group(1).strip() if mm else ''
    dur=g('Duration'); cls=g('Class(?:es)?') or g('Spell Lists?') or (m.group(4) if m.lastindex and m.lastindex>=4 and m.group(4) else '')
    # texto após a última etiqueta
    last=max((mm.end() for l in LBL for mm in re.finditer(rf'{l}:\s*',h)),default=0)
    rest=h[last:]
    for l in ('Duration','Class','Classes','Spell List','Spell Lists'):
        pass
    # corta o valor da última etiqueta
    lastlbl=None
    for l in LBL:
        for mm in re.finditer(rf'({l}):\s*',h):
            if mm.end()==last: lastlbl=l
    if lastlbl=='Duration':
        DM=re.match(r'^((?:Concentration, up to |Up to )?(?:\d+ \w+)|Instantaneous|Until dispelled(?: or triggered)?|Special|Permanent)',rest)
        desc=rest[len(DM.group(1)) if DM else 0:].strip()
    else:
        desc=re.sub(r'^[A-Z][\w ,()-]*?(?:Wizard|Warlock|Sorcerer|Druid|Cleric|Bard|Paladin|Ranger|Artificer|Bender|\))\s','',rest,count=1).strip()
    val=rest[:len(rest)-len(desc)].strip()
    if lastlbl=='Duration': dur=val
    elif lastlbl and lastlbl.startswith(('Class','Spell')): cls=val
    up=''
    for u in ('Using a Higher-Level Spell Slot.','At Higher Levels.','Cantrip Upgrade.'):
        k=desc.find(u)
        if k>=0: up=desc[k+len(u):].strip(); desc=desc[:k].strip(); break
    lv=int(m.group(1)) if m.group(1) else 0
    sp.append({'id':meta['sigla']+'-'+slug(re.sub(r'^(Cantrips|\d\w\w-Level Spells?)\s+','',x['titulo'])),'n':re.sub(r'^(Cantrips|\d\w\w-Level Spells?)\s+','',x['titulo'].title() if x['titulo'].isupper() else x['titulo']),'src':meta['sigla'],'rg':meta['regras'],'nivel':lv,'escola':(m.group(2) or m.group(3) or '').title(),
      'tempo':g('Casting Time'),'alcance':g('Range'),'componentes':g('Components'),'duracao':dur,'concentracao':'Concentration' in dur,'ritual':'ritual' in h[:80].lower(),
      'classes':cls,'t':nopg(desc),'nivel_superior':nopg(up),'p':x['pagina']})
json.dump({'meta':meta,'itens':sp},open(out,'w'),ensure_ascii=False,indent=1)
print('magias',len(sp),'|',', '.join(s['n'] for s in sp)[:300])
