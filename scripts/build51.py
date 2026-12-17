import sys, re, json, os, unicodedata, pymupdf
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from tab2014 import cols2014
src, lang, outdir, pdf = sys.argv[1:5]
S=json.load(open(src))
EN=lang=='en'
attr={'en':'This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.',
 'es':'Este trabajo incluye material del Documento de referencia del sistema 5.1 ("SRD 5.1") de Wizards of the Coast LLC, disponible en https://dnd.wizards.com/resources/systems-reference-document. El SRD 5.1 tiene licencia Creative Commons Attribution 4.0 International, disponible en https://creativecommons.org/licenses/by/4.0/legalcode.'}[lang]
meta={'fonte':'SRD 5.1 (Wizards of the Coast)'+('' if EN else ' en español'),'licenca':'CC-BY-4.0','atribuicao':attr,'idioma':lang,'regras':'2014'}
JUNK=[r'System Reference Document 5\.1 \d+',r'Documento de referencia del sistema 5\.1\.? ?\d*',r'\*?Prohibida la reventa\.[^*]*?personal\.?\*?',r'Not for resale\. Permission granted to print or photocopy this document for personal use only\.']
def cl(t):
    for j in JUNK: t=re.sub(j,'',t)
    return re.sub(r'[-‐‑‒–]{2,}|[‐‑]','-',t).strip()
for x in S:
    x['titulo']=cl(x['titulo']); x['texto']=[cl(t) for t in x['texto'] if cl(t)]
def chapters(): return [(i,x) for i,x in enumerate(S) if x['nivel']==1]
CH=chapters()
def chap_range(pred):
    for n,(i,x) in enumerate(CH):
        if pred(x['titulo']): return i,(CH[n+1][0] if n+1<len(CH) else len(S))
    return None
def body(x): return '\n\n'.join(x['texto'])
def nopg(t): return re.sub(r'\s*<!-- p\. \d+ -->\s*',' ',t).strip()
def kids(i):
    lv=S[i]['nivel']; j=i+1; out=[]
    while j<len(S) and S[j]['nivel']>lv: out.append(S[j]); j+=1
    return out
def full(i):
    parts=[body(S[i])]+['#'*min(6,k['nivel']+1)+' '+k['titulo']+'\n\n'+body(k) for k in kids(i)]
    return '\n\n'.join(p for p in parts if p.strip())
def slug(t):
    t=unicodedata.normalize('NFKD',t).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+','-',t).strip('-')
os.makedirs(outdir+'/json',exist_ok=True); os.makedirs(outdir+'/md',exist_ok=True)
def save(name,items): json.dump({'meta':meta,'itens':items},open(f'{outdir}/json/{name}.json','w'),ensure_ascii=False,indent=1); print(name,len(items))
CLASSES_EN=['Barbarian','Bard','Cleric','Druid','Fighter','Monk','Paladin','Ranger','Rogue','Sorcerer','Warlock','Wizard']
CLASSES_ES=['Bárbaro','Bardo','Brujo','Clérigo','Druida','Explorador','Guerrero','Hechicero','Mago','Monje','Paladín','Pícaro']
CN=CLASSES_EN if EN else CLASSES_ES
ES2EN=dict(zip(CLASSES_ES,['Barbarian','Bard','Warlock','Cleric','Druid','Ranger','Fighter','Sorcerer','Wizard','Monk','Paladin','Rogue']))
COLS={"Barbarian":["Rages","Rage Damage"],"Bard":["Cantrips Known","Spells Known"]+[str(i) for i in range(1,10)],"Cleric":["Cantrips Known"]+[str(i) for i in range(1,10)],
 "Druid":["Cantrips Known"]+[str(i) for i in range(1,10)],"Fighter":[],"Monk":["Martial Arts","Ki Points","Unarmored Movement"],"Paladin":[str(i) for i in range(1,6)],
 "Ranger":["Spells Known"]+[str(i) for i in range(1,6)],"Rogue":["Sneak Attack"],"Sorcerer":["Sorcery Points","Cantrips Known","Spells Known"]+[str(i) for i in range(1,10)],
 "Warlock":["Cantrips Known","Spells Known","Spell Slots","Slot Level","Invocations Known"],"Wizard":["Cantrips Known"]+[str(i) for i in range(1,10)]}
# ---------- tabela de classe
D=pymupdf.open(pdf)
TOK=re.compile(r'^(—|–|-|\+?\d+(,\d+)?|\d*[dD]\d+|ft\.|m|\d+(st|nd|rd|th|\.º|º)|Unlimited|Ilimitad[ao]s?)$')
def parse_row(text,ncols):
    toks=re.sub(r'\s+',' ',text).strip().split(' ')
    m=re.match(r'^(\d+)(st|nd|rd|th|º|\.º)?$',toks[0]) if toks else None
    if not m or len(toks)<2 or not re.match(r'^\+\d$',toks[1]): return None
    rest=toks[2:]; tk=[]; words=[]
    for w in rest:
        if TOK.match(w) and (w not in ('ft.','m') or tk):
            if w in ('ft.','m'): tk[-1]+=' '+w
            else: tk.append(w)
        else: words.append(w)
    cols=tk[-ncols:] if ncols else []; extra=tk[:-ncols] if ncols else tk
    return int(m.group(1)),{'prof':toks[1],'features':' '.join(words+extra).replace('- ',''),'cols':cols}
def table(a,b,ncols):
    txt=None
    for i in range(a,b):
        t=' '.join(S[i]['texto'])
        if re.search(r'(^|\s)1(st)? \+2 ',t): txt=t; break
    if not txt: return {}
    txt=re.sub(r'<!-- p\. \d+ -->',' ',txt)
    parts=re.split(r'(?:(?<=\s)|^)(?=\d{1,2}(?:st|nd|rd|th)? \+\d )',txt)
    lv={}
    for p in parts:
        r=parse_row(p,ncols)
        if r and r[0] not in lv and 1<=r[0]<=20:
            r[1]['cols']=r[1]['cols']+['—']*(ncols-len(r[1]['cols'])) if len(r[1]['cols'])<ncols else r[1]['cols']
            f=r[1]['features']
            f=re.split(r' (?:Armor|Weapons|Tools|Saving Throws|Skills|Armadura|Armas|Herramientas|Tiradas de salvación|Habilidades):',f)[0]
            f=re.sub(r'\s*(Level ?Bonus|Proficiency|Nivel|Bon\. ?por).*$','',f)
            r[1]['features']=f.strip()
            lv[r[0]]=r[1]
    return {k:lv[k] for k in sorted(lv)}
# ---------- classes
classes=[]
for name in CN:
    rg=chap_range(lambda t: t.strip()==name)
    if not rg: print('sem classe',name); continue
    a,b=rg; en=name if EN else ES2EN[name]; cols=COLS[en]
    tab=table(a,b,len(cols))
    # números da tabela calculados pelas regras de 2014 (o texto do PDF embaralha colunas)
    for L in range(1,21):
        tab.setdefault(L,{'prof':'+'+str(2+(L-1)//4),'features':'','cols':[]})
        tab[L]['cols']=cols2014(en,L,EN); tab[L]['prof']='+'+str(2+(L-1)//4)
    tab={k:tab[k] for k in sorted(tab)}
    if en=='Barbarian' and not tab[2]['features']: tab[2]['features']='Reckless Attack, Danger Sense' if EN else 'Ataque Temerario, Sentido del Peligro'
    lvl2=[i for i in range(a+1,b) if S[i]['nivel']==2]
    feats=[]; subs=[]; basics=''
    if lvl2:
        f0=lvl2[0]; f1=lvl2[1] if len(lvl2)>1 else b
        basics='\n\n'.join(full(i) for i in range(f0+1,f1) if S[i]['nivel']==4 and S[i]['titulo'] in ('Hit Points','Proficiencies','Equipment','Puntos de golpe','Competencias','Equipo'))
        for i in range(f0+1,f1):
            if S[i]['nivel']==3:
                nm=S[i]['titulo']; L=next((l for l,r in tab.items() if nm.lower().split()[0] in r['features'].lower()),None)
                feats.append({'nivel':L,'nome':nm,'texto':full(i),'pagina':S[i]['pagina']})
        for g in lvl2[1:]:
            gend=next((i for i in lvl2 if i>g),b)
            for i in range(g+1,gend):
                if S[i]['nivel']==3:
                    sf=[]
                    for k in range(i+1,gend):
                        if S[k]['nivel']<=3: break
                        if S[k]['nivel']==4:
                            t=body(S[k]); m=re.search(r'(\d+)(?:st|nd|rd|th)[ -]level|(?:nivel|al nivel) (\d+)',t)
                            sf.append({'nivel':int(m.group(1) or m.group(2)) if m else None,'nome':S[k]['titulo'],'texto':full(k),'pagina':S[k]['pagina']})
                    subs.append({'nome':S[i]['titulo'],'grupo':S[g]['titulo'],'texto':body(S[i]),'pagina':S[i]['pagina'],'caracteristicas':sf})
    classes.append({'id':slug(name),'nome':name,'pagina':S[a]['pagina'],'tracos_basicos':basics,'tabela':{'colunas':cols,'niveis':tab},'caracteristicas':feats,'subclasses':subs})
# ---------- listas de magias por classe
spell_cls={}
for i,x in enumerate(S):
    m=re.match(r'^(\w+) Spells$',x['titulo']) if EN else re.match(r'^Conjuros de (\w+)$',x['titulo'],re.I)
    if m and x['nivel']==3:
        c=m.group(1)
        for t in x['texto']+[t for k in kids(i) for t in k['texto']]:
            for nm in re.split(r'\s{2,}|\n',t): pass
        txt=' | '.join(x['texto']+[t for k in kids(i) for t in [k['titulo']]+k['texto']])
        spell_cls[c]=txt
# ---------- magias
SP=re.compile(r'^\*(?:(\d)(?:st|nd|rd|th)-level (\w+)|(\w+) cantrip)( \(ritual\))?\*' if EN else r'^\*(?:(\w+) nivel (\d)|Truco de (\w+))( \(ritual\))?\*',re.I)
spells=[]
for i,x in enumerate(S):
    if x['nivel']!=4 or not x['texto']: continue
    m=SP.match(x['texto'][0].strip())
    if not m: continue
    if EN: lvl=int(m.group(1)) if m.group(1) else 0; school=m.group(2) or m.group(3)
    else: lvl=int(m.group(2)) if m.group(2) else 0; school=m.group(1) or m.group(3)
    paras=x['texto'][1:]; F=('Casting Time','Range','Components','Duration') if EN else ('Tiempo de lanzamiento','Alcance','Componentes','Duración')
    k=next((n for n,t in enumerate(paras) if F[3]+':' in t),None)
    ct=rg=cp=du=''; desc='\n\n'.join(paras)
    if k is not None:
        h=' '.join(paras[:k+1]); desc='\n\n'.join(paras[k+1:])
        def fld(a,nx):
            mm=re.search(rf"{a}:\s*(.*?)\s*(?={nx}|$)",h); return mm.group(1).strip() if mm else ''
        ct=fld(F[0],F[1]+':'); rg=fld(F[1],F[2]+':'); cp=fld(F[2],F[3]+':'); du=fld(F[3],'$^')
        DUR=r'^((?:Concentration, up to |Concentración, hasta |Up to |Hasta )?(?:\d+ \w+|1 \w+)|Instantaneous|Instantáneo|Until dispelled(?: or triggered)?|Hasta que se disipe(?: o se active)?|Special|Especial)'
        mm=re.match(DUR,du)
        if mm and len(du)>len(mm.group(1))+1: desc=(du[len(mm.group(1)):].strip()+'\n\n'+desc).strip(); du=mm.group(1)
    up=''
    for u in (('At Higher Levels',) if EN else ('A niveles superiores','En niveles superiores')):
        kk=desc.find(f'***{u}.***')
        if kk>=0: up=desc[kk:].replace(f'***{u}.***','').strip(); desc=desc[:kk].strip()
    nm=x['titulo']
    cls=[c for c,t in spell_cls.items() if re.search(r'(^|[ |])'+re.escape(nm)+r'($|[ |])',t,re.I)]
    spells.append({'id':slug(nm),'nome':nm,'nivel':lvl,'escola':school,'classes':cls,'tempo':ct,'alcance':rg,'componentes':cp,'duracao':du,
        'concentracao':('Concentration' if EN else 'Concentración') in du,'ritual':bool(m.group(4)),'texto':nopg(desc),'nivel_superior':nopg(up),'pagina':x['pagina']})
save('magias',spells)
save('classes',classes)
# ---------- raças
rg=chap_range(lambda t: t in ('Races','Razas'))
races=[]
if rg:
    for i in range(rg[0]+1,rg[1]):
        if S[i]['nivel']==2 and kids(i): races.append({'id':slug(S[i]['titulo']),'nome':S[i]['titulo'],'texto':full(i),'pagina':S[i]['pagina']})
save('racas',races)
# ---------- talentos / antecedentes
rg=chap_range(lambda t: t in ('Feats','Dotes'))
save('talentos',[{'id':slug(S[i]['titulo']),'nome':S[i]['titulo'],'texto':full(i),'pagina':S[i]['pagina']} for i in range(rg[0]+1,rg[1]) if S[i]['nivel']==3] if rg else [])
bg=[i for i,x in enumerate(S) if x['titulo'] in ('Acolyte','Acólito') and x['nivel']<=3]
save('antecedentes',[{'id':slug(S[i]['titulo']),'nome':S[i]['titulo'],'texto':full(i),'pagina':S[i]['pagina']} for i in bg[:1]])
# ---------- itens mágicos
RAR=r'(common|uncommon|rare|very rare|legendary|artifact|rarity varies|común|poco común|infrecuente|rar[oa]|muy rar[oa]|legendari[oa]|artefacto|varía)'
rg=chap_range(lambda t: t in ('Magic Items','Objetos mágicos'))
mi=[]
if rg:
    for i in range(rg[0]+1,rg[1]):
        x=S[i]
        if x['texto'] and x['texto'][0].startswith('*') and re.search(RAR,x['texto'][0],re.I) and len(x['texto'][0])<170:
            h=x['texto'][0].strip('* ')
            mi.append({'id':slug(x['titulo']),'nome':x['titulo'],'tipo_raridade':h,'sintonizacao':('attunement' in h.lower() or 'sintoniza' in h.lower()),'texto':'\n\n'.join(x['texto'][1:]),'pagina':x['pagina']})
save('itens-magicos',mi)
# ---------- monstros
AC='Armor Class' if EN else 'Clase de Armadura'
mon=[]
for i,x in enumerate(S):
    if len(x['texto'])>1 and x['texto'][1].startswith(AC):
        t=' '.join(x['texto'][1:12])
        g=lambda r: (re.search(r,t).group(1) if re.search(r,t) else '')
        ab={}
        for a in (['STR','DEX','CON','INT','WIS','CHA'] if EN else ['FUE','DES','CON','INT','SAB','CAR']):
            pass
        nums=re.findall(r'\b(\d{1,2}) \(([+−-]\d+)\)',t)
        keys=['FOR','DES','CON','INT','SAB','CAR']
        if len(nums)>=6: ab={k:int(v[0]) for k,v in zip(['Str','Dex','Con','Int','Wis','Cha'],nums[:6])}
        mon.append({'id':slug(x['titulo']),'nome':x['titulo'],'tipo':x['texto'][0].strip('* '),'ca':g(AC+r':?\s*(\d+)'),
            'pv':g((r'Hit Points' if EN else r'Puntos de golpe:?')+r'\s*(\d+ \([^)]*\))'),'deslocamento':g((r'Speed' if EN else r'Velocidad:?')+r'\s*(.*?)(?=\s+(?:STR|FUE)\b)'),
            'atributos':ab,'nd':g((r'Challenge' if EN else r'Desafío:?')+r'\s*([\d/]+)'),'grupo':x['caminho'][-2] if len(x['caminho'])>1 else '','texto':body(x),'pagina':x['pagina']})
save('monstros',mon)
# ---------- equipamento (linhas de tabela) + descrições
rg=chap_range(lambda t: t in ('Equipment','Equipo'))
eq={'descricoes':[]}
if rg:
    for i in range(rg[0]+1,rg[1]):
        x=S[i]
        if x['texto']: eq['descricoes'].append({'nome':x['titulo'],'secao':' > '.join(x['caminho'][1:-1]),'texto':body(x),'pagina':x['pagina']})
json.dump({'meta':meta,'itens':eq},open(f'{outdir}/json/equipamento.json','w'),ensure_ascii=False,indent=1)
# ---------- md
for n,(i,x) in enumerate(CH):
    end=CH[n+1][0] if n+1<len(CH) else len(S)
    md=[f"<!-- {attr} -->",f"# {x['titulo']}",f"*Página {x['pagina']}*",body(x)]
    for y in S[i+1:end]: md.append('#'*min(6,y['nivel'])+' '+y['titulo']+f"  <!-- p. {y['pagina']} -->"); md.append(body(y))
    open(f"{outdir}/md/{n:02d}-{slug(x['titulo'])[:40]}.md",'w').write('\n\n'.join(p for p in md if p.strip())+'\n')
json.dump({'meta':meta,'secoes':S},open(f'{outdir}/json/secoes.json','w'),ensure_ascii=False)
