import json,sys,re
f=sys.argv[1]; S=json.load(open(f)); out=[]
for x in S:
    if re.fullmatch(r'[\d\s|]+',x['titulo']) or len(x['titulo'])<2:
        if out: out[-1]['texto']+=x['texto']; continue
    out.append(x)
json.dump(out,open(f,'w'),ensure_ascii=False,indent=1); print(len(S),'->',len(out))
