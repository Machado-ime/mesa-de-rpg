import sys, collections, pymupdf
d=pymupdf.open(sys.argv[1]); c=collections.Counter(); ex={}
for p in d:
    for b in p.get_text('dict')['blocks']:
        for l in b.get('lines',[]):
            for s in l['spans']:
                k=(round(s['size'],1), s['font']); c[k]+=len(s['text'])
                ex.setdefault(k, s['text'][:40])
for k,v in c.most_common(25): print(k,v,repr(ex[k]))
