# Extrai fichas de monstro de _linhas.json (saída do tomd_auto.py) no formato do bestiário da Mesa.
import sys, json, re, unicodedata
L=json.load(open(sys.argv[1])); meta=json.load(open(sys.argv[2])); out=sys.argv[3]
TYPES='aberration|beast|celestial|construct|dragon|elemental|fey|fiend|giant|humanoid|monstrosity|ooze|plant|undead|swarm'
TY=re.compile(r'^(Tiny|Small|Medium|Large|Huge|Gargantuan)\b.{0,80}?\b('+TYPES+r')s?\b', re.I)
ACR=re.compile(r'^(Armou?r Class|AC)\s+\d+')
HDR=re.compile(r'^(Actions|Bonus Actions|Reactions|Legendary Actions|Mythic Actions|Traits|Lair Actions|Villain Actions)$', re.I)
def slug(t): t=unicodedata.normalize('NFKD',t).encode('ascii','ignore').decode().lower(); return re.sub(r'[^a-z0-9]+','-',t).strip('-')
anchors=[]
for i,l in enumerate(L):
    if TY.match(l[1]) and len(l[1])<110 and any(ACR.match(L[j][1]) for j in range(i+1,min(i+4,len(L)))): anchors.append(i)
mons=[]; seen={}
for n,i in enumerate(anchors):
    # nome: linha anterior (junta com a de antes se for do mesmo tamanho e curta)
    nm=L[i-1][1].strip(); sz=L[i-1][2]
    if i>=2 and L[i-2][2]==sz and len(L[i-2][1])<30 and len(nm)<30 and L[i-2][0]==L[i-1][0] and not L[i-2][1].endswith('.'): nm=L[i-2][1].strip()+' '+nm
    if len(nm)>60 or nm.endswith('.'): continue
    end=anchors[n+1]-1 if n+1<len(anchors) else len(L)
    body=[]; pg0=L[i][0]
    for l in L[i+1:end]:
        if l[0]>pg0+2: break
        if l[2]>=sz-0.5 and body and not HDR.match(l[1]) and len(body)>8 and l[2]>11: break
        body.append(l)
    # monta parágrafos
    paras=[]
    for p,t,s,b in body:
        t=t.strip()
        if not t or t in ('Score','Mod (Save)'): continue
        if HDR.match(t): paras.append('\n'+t.title() if t.isupper() else '\n'+t); continue
        m=re.match(r'^([A-Z][^.:]{1,60}?(?:\([^)]{1,40}\))?)\. (.*)$',t)
        if b and m and paras and not paras[-1].endswith(('-','—')) and not re.match(r'^(Hit|Melee|Ranged)',t):
            paras.append(f'***{m.group(1)}.*** {m.group(2)}'); continue
        if b and re.match(r'^(Armor Class|AC|Hit Points|HP|Speed|Skills|Senses|Languages|Challenge|CR|Proficiency Bonus|Saving Throws|Damage|Condition|Immunities|Resistances|Vulnerabilities|Gear|Initiative)\b',t):
            paras.append(t); continue
        if paras and not paras[-1].startswith('\n') :
            last=paras[-1]
            paras[-1]=(last[:-1]+t) if (last.endswith('\xad') or (last.endswith('-') and not last.endswith(' -'))) else last+' '+t
        else: paras.append(t)
    txt='\n\n'.join(x.strip() for x in paras).replace('\xad','').replace('\n\n\n','\n\n')
    flat=' '.join(x for _,x,_,_ in body)
    g=lambda rx: (re.search(rx,flat).group(1).strip() if re.search(rx,flat) else '')
    ca=g(r'(?:Armou?r Class|\bAC)\s+(\d+(?:\s*\([^)]*\))?)')
    pv=g(r'(?:Hit Points|\bHP)\s+(\d+(?:\s*\([^)]*\))?)')
    ds=g(r'Speed\s+(.+?)(?=\s+(?:STR|Str\b|MOD|Initiative|Skills|Senses)|$)')[:80]
    ab=re.findall(r'(?<![\d(])(\d{1,2}) \([+−–-]\d+\)',flat)[:6]
    if len(ab)<6:
        ws=[x[1].strip() for x in body]
        if 'Score' in ws:
            k=ws.index('Score'); nums=[w for w in ws[k+1:k+12] if re.fullmatch(r'\d{1,2}',w)][:6]
            if len(nums)==6: ab=nums
    if len(ab)<6:
        ab2=dict(re.findall(r'\b(Str|Dex|Con|Int|Wis|Cha)\s+(\d{1,2})\b',flat))
        ab=[ab2.get(k,'10') for k in ('Str','Dex','Con','Int','Wis','Cha')] if len(ab2)>=6 else (ab+['10']*6)[:6]
    nd=g(r'(?:Challenge|\bCR)\s+(\d+/\d+|\d+)')
    xp=g(r'\(?(?:XP\s*)?([\d,]+)\s*XP') or g(r'XP\s+([\d,]+)')
    nmT=nm.title() if nm.isupper() else nm
    sid=meta['sigla']+'-'+slug(nmT)
    if sid in seen: seen[sid]+=1; sid+=f'-{seen[sid]}'
    else: seen[sid]=1
    mons.append({'id':sid,'n':nmT,'en':nmT,'ed':'part','src':meta['sigla'],'rg':meta['regras'],'t':L[i][1].strip(),'ca':ca,'pv':pv,'ds':ds,'a':[int(x) for x in ab],
                 'nd':nd or None,'xp':int(xp.replace(',','')) if xp else 0,'g':'','tx':txt,'p':L[i][0]})
json.dump({'meta':meta,'itens':mons},open(out,'w'),ensure_ascii=False,indent=1)
print('monstros',len(mons),'sem ND',sum(1 for m in mons if not m['nd']),'sem PV',sum(1 for m in mons if not m['pv']))
