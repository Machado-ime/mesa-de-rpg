# Gera JSON estruturado + Markdown a partir de _secoes.json do SRD 5.2.1 (en/es)
import sys, re, json, os
src, lang, outdir, tabfile = sys.argv[1:5]
S=json.load(open(src)); TAB=json.load(open(tabfile)) if tabfile!='-' else {}
L={'en':dict(lic='SRD 5.2.1 (Wizards of the Coast), CC-BY-4.0',
  attr='This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.',
  R=dict(classes=(28,82),origins=(83,86),feats=(87,88),equip=(89,103),spells=(104,175),glossary=(176,191),toolbox=(192,203),items=(204,253),monsters=(254,999)),
  spell=r'^\*?(?:Level (?P<l>\d) (?P<s1>\w+)|(?P<s2>\w+) Cantrip) \((?P<c>[^)]*)\)\*?', feat=r'Feat', bg='Ability Scores:', sp='Creature Type:', lvl=r'^Level (\d+): (.+)$', sub='Subclass',
  F=dict(ct='Casting Time',rg='Range',cp='Components',du='Duration'), conc='Concentration', rit='Ritual', up=('Using a Higher-Level Spell Slot','Cantrip Upgrade'),
  ac='AC', hp='HP', spd='Speed', cr='CR', abil=['Str','Dex','Con','Int','Wis','Cha'], att='Requires Attunement'),
 'es':dict(lic='SRD 5.2.1 en español (Wizards of the Coast), CC-BY-4.0',
  attr='Este trabajo incluye material del Documento de referencia del sistema 5.2.1 ("SRD 5.2.1") de Wizards of the Coast LLC, disponible en https://www.dndbeyond.com/srd. El SRD 5.2.1 tiene licencia Creative Commons Attribution 4.0 International, disponible en https://creativecommons.org/licenses/by/4.0/legalcode.',
  R=dict(classes=(32,88),origins=(89,93),feats=(94,96),equip=(97,113),spells=(114,193),glossary=(194,210),toolbox=(211,222),items=(223,277),monsters=(278,999)),
  spell=r'^\*?(?:(?P<s1>\w+) de nivel (?P<l>\d)|Truco de (?P<s2>\w+)) \((?P<c>[^)]*)\)\*?', feat=r'Dote', bg='Puntuaciones de característica:', sp='Tipo de criatura:', lvl=r'^Nivel (\d+): (.+)$', sub='Subclase',
  F=dict(ct='Tiempo de lanzamiento',rg='Alcance',cp='Componentes',du='Duración'), conc='Concentración', rit='Ritual', up=('Con un espacio de conjuro de nivel superior','Usar un espacio de conjuro de nivel superior','Mejora de truco'),
  ac='CA:', hp='PG:', spd='Velocidad:', cr='VD', abil=['Fue','Des','Con','Int','Sab','Car'], att='requiere sintonización')}[lang]
def inr(x,k): a,b=L['R'][k]; return a<=x['pagina']<=b
def body(x): return '\n\n'.join(t for t in x['texto'])
def nopg(t): return re.sub(r'\s*<!-- p\. \d+ -->\s*',' ',t).strip()
def kids(i):
    lv=S[i]['nivel']; j=i+1; out=[]
    while j<len(S) and S[j]['nivel']>lv: out.append(S[j]); j+=1
    return out
def full(i):  # texto da seção + subseções
    parts=[body(S[i])]
    for k in kids(i): parts.append('#'*min(6,k['nivel']+1)+' '+k['titulo']+'\n\n'+body(k))
    return '\n\n'.join(p for p in parts if p.strip())
def slug(t): 
    import unicodedata
    t=unicodedata.normalize('NFKD',t).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','-',t).strip('-')
meta={'fonte':L['lic'],'licenca':'CC-BY-4.0','atribuicao':L['attr'],'idioma':lang,'regras':'2024'}
os.makedirs(outdir+'/json',exist_ok=True); os.makedirs(outdir+'/md',exist_ok=True)
def save(name,items):
    json.dump({'meta':meta,'itens':items},open(f'{outdir}/json/{name}.json','w'),ensure_ascii=False,indent=1)
    print(name,len(items))
# ---------- magias
spells=[]
for i,x in enumerate(S):
    if x['nivel']!=4 or not inr(x,'spells') or not x['texto']: continue
    m=re.match(L['spell'],x['texto'][0].strip())
    if not m: continue
    lvl=int(m.group('l')) if m.group('l') else 0; school=m.group('s1') or m.group('s2')
    cls=[c.strip() for c in re.split(r',',m.group('c').replace('​',''))]
    F=L['F']; paras=x['texto'][1:]; k=next((n for n,t in enumerate(paras) if F['du']+':' in t),None)
    ct=rg=cp=du=''
    if k is not None:
        h=' '.join(paras[:k+1]); h=re.sub(r'(\w)- (\w)',r'\1\2',h); desc='\n\n'.join(paras[k+1:])
        def fld(a,nxt):
            m=re.search(rf"{a}s?:\s*(.*?)\s*(?={nxt}|$)",h); return m.group(1).strip() if m else ''
        ct=fld(F['ct'],F['rg']); rg=fld(F['rg'],F['cp'].rstrip('s')); cp=fld(F['cp'].rstrip('s'),F['du']); du=fld(F['du'],'$^')
    else: desc='\n\n'.join(paras)
    up=''
    for u in L['up']:
        k=desc.find(f'***{u}.***')
        if k>=0: up=desc[k:].replace(f'***{u}.***','').strip(); desc=desc[:k].strip(); break
    sub=kids(i)
    extra='\n\n'.join('### '+k['titulo']+'\n\n'+body(k) for k in sub)
    spells.append({'id':slug(x['titulo']),'nome':x['titulo'],'nivel':lvl,'escola':school,'classes':cls,
      'tempo':ct,'alcance':rg,'componentes':cp,'duracao':du,'concentracao':L['conc'] in du,'ritual':L['rit'] in ct,
      'texto':nopg(desc),'nivel_superior':nopg(up),'extra':extra,'pagina':x['pagina']})
save('magias',spells)
# ---------- talentos
feats=[]
for i,x in enumerate(S):
    if x['nivel']==4 and inr(x,'feats') and x['texto'] and re.search(L['feat'],x['texto'][0]) and x['texto'][0].startswith('*'):
        cat=x['texto'][0].strip('* ')
        pre=re.search(r'\((?:Prerequisite|Prerrequisito)s?:\s*(.*)\)',cat)
        feats.append({'id':slug(x['titulo']),'nome':x['titulo'],'categoria':re.sub(r'\s*\(.*','',cat),'prerequisito':pre.group(1) if pre else '',
            'texto':'\n\n'.join(x['texto'][1:]),'pagina':x['pagina']})
save('talentos',feats)
# ---------- antecedentes
bgs=[]
for i,x in enumerate(S):
    if x['nivel']==4 and inr(x,'origins') and x['texto'] and x['texto'][0].startswith(L['bg']):
        t=' '.join(x['texto']); bgs.append({'id':slug(x['titulo']),'nome':x['titulo'],'texto':t,'pagina':x['pagina']})
save('antecedentes',bgs)
# ---------- espécies
spc=[]
for i,x in enumerate(S):
    if x['nivel']==4 and inr(x,'origins') and x['texto'] and x['texto'][0].startswith(L['sp']):
        spc.append({'id':slug(x['titulo']),'nome':x['titulo'],'texto':full(i),'pagina':x['pagina']})
save('especies',spc)
# ---------- itens mágicos
RAR=r'(Common|Uncommon|Rare|Very Rare|Legendary|Artifact|común|infrecuente|poco común|rar[oa]|muy rar[oa]|legendari[oa]|artefacto|Varies|varía)'
mi=[]
for i,x in enumerate(S):
    if x['nivel']==4 and inr(x,'items') and x['texto'] and x['texto'][0].startswith('*') and re.search(RAR,x['texto'][0],re.I) and len(x['texto'][0])<160:
        h=x['texto'][0].strip('* ')
        mi.append({'id':slug(x['titulo']),'nome':x['titulo'],'tipo_raridade':h,'sintonizacao':L['att'].lower().replace(' ','') in h.lower().replace(' ',''),
            'texto':'\n\n'.join(x['texto'][1:])+('\n\n'+'\n\n'.join('### '+k['titulo']+'\n\n'+body(k) for k in kids(i)) if kids(i) else ''),'pagina':x['pagina']})
save('itens-magicos',mi)
# ---------- monstros
mon=[]
for i,x in enumerate(S):
    if x['nivel']==6 and x['texto'] and len(x['texto'])>1 and x['texto'][1].startswith(L['ac']):
        t=' '.join(x['texto'][1:8])
        g=lambda r: (re.search(r,t) or [None,''])[1] if re.search(r,t) else ''
        ab={}
        for a in L['abil']:
            m=re.search(rf'\b{a}\s+(\d+)\s+([+−-]\d+)\s+([+−-]\d+)',t)
            if m: ab[a]=int(m.group(1))
        mon.append({'id':slug(x['titulo']),'nome':x['titulo'],'tipo':x['texto'][0].strip('* '),
          'ca':g(rf"{re.escape(L['ac'])}\s*(\d+)"),'pv':g(rf"{re.escape(L['hp'])}\s*(\d+ \([^)]*\))"),'deslocamento':g(rf"{re.escape(L['spd'])}\s*(.*?)(?=\s+(?:MOD|MOD\.)\s)"),
          'atributos':ab,'nd':g(rf"\b{L['cr']}\s+([\d/]+)"),'grupo':x['caminho'][-2] if len(x['caminho'])>1 else '','em_magia':inr(x,'spells'),
          'texto':body(x),'pagina':x['pagina']})
save('monstros',mon)
# ---------- classes
cl=[]; idx=[i for i,x in enumerate(S) if x['nivel']==2 and inr(x,'classes') and not re.search(L['sub'],x['titulo'])]
for n,i in enumerate(idx):
    end=idx[n+1] if n+1<len(idx) else next(j for j,x in enumerate(S) if x['pagina']>L['R']['classes'][1])
    name=S[i]['titulo']; feats=[]; subs={}; curs=None; traits=''; spells_list=''
    for j in range(i+1,end):
        x=S[j]
        if x['nivel']<=3 and re.search(L['sub'],x['titulo']): curs=x['titulo'].split(':',1)[-1].strip(); subs.setdefault(curs,{'nome':curs,'pagina':x['pagina'],'texto':body(x),'caracteristicas':[]}); continue
        if j==i+1 or (x['nivel']==5 and 'Traits' in x['titulo'] or 'Rasgos' in x['titulo']): traits=traits or body(x)
        m=re.match(L['lvl'],x['titulo'])
        if m:
            f={'nivel':int(m.group(1)),'nome':m.group(2).strip(),'texto':full(j),'pagina':x['pagina']}
            (subs[curs]['caracteristicas'] if curs else feats).append(f)
        if re.search(r'Spell List|Lista de conjuros',x['titulo']): spells_list=full(j)
    cl.append({'id':slug(name),'nome':name,'pagina':S[i]['pagina'],'tracos_basicos':traits,'tabela':TAB.get(name),'caracteristicas':feats,
               'subclasses':list(subs.values()),'lista_magias':spells_list})
save('classes',cl)
# ---------- markdown por capítulo
chap=[i for i,x in enumerate(S) if x['nivel']==1]
for n,i in enumerate(chap):
    end=chap[n+1] if n+1<len(chap) else len(S)
    md=[f"<!-- {L['attr']} -->",f"# {S[i]['titulo']}",f"*Página {S[i]['pagina']}*",body(S[i])]
    for x in S[i+1:end]:
        md.append('#'*min(6,x['nivel'])+' '+x['titulo']+f"  <!-- p. {x['pagina']} -->"); md.append(body(x))
    open(f"{outdir}/md/{n:02d}-{slug(S[i]['titulo'])[:40]}.md",'w').write('\n\n'.join(p for p in md if p.strip())+'\n')
json.dump({'meta':meta,'secoes':S},open(f'{outdir}/json/secoes.json','w'),ensure_ascii=False)
