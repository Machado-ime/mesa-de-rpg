import sys, collections, pymupdf
d=pymupdf.open(sys.argv[1]); c=collections.Counter(); ex={}
for p in d:
    for b in p.get_text('dict')['blocks']:
        for l in b.get('lines',[]):
            for s in l['spans']:
                if s['size']>=10.4 and s['text'].strip():
                    k=(round(s['size'],1), s['font']); c[k]+=1; ex.setdefault(k,[]).append(s['text'][:30]) if len(ex.get(k,[]))<5 else None
for k,v in sorted(c.items()): print(k,v,ex[k])
