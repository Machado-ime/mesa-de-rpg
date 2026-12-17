import sys,json,re
eqf,secf,outf,p0,p1=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
e=json.load(open(eqf)); S=json.load(open(secf)); meta=json.load(open(outf.replace('equipamento','magias')))['meta']
for a in e['armas']:
    a['propriedades']=a['propriedades'].replace(',,',',')
    if a['pagina']==0: a['pagina']=91; a['categoria']='Martial Ranged Weapons'
desc=[{'nome':x['titulo'],'texto':'\n\n'.join(x['texto']),'pagina':x['pagina'],'secao':' > '.join(x['caminho'][1:-1])} for x in S if p0<=x['pagina']<=p1 and x['nivel']>=3 and x['texto'] and len(' '.join(x['texto']))>40]
e['descricoes']=desc
json.dump({'meta':meta,'itens':e},open(outf,'w'),ensure_ascii=False,indent=1)
print({k:len(v) for k,v in e.items()})
