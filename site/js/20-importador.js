(function(){
"use strict";
/* =====================================================================
   Importador local de PDF
   - O jogador escolhe o PDF dele; pdf.js (vendor/pdfjs, junto do site) lê
     o arquivo aqui no navegador. Nada é enviado para servidor, banco, API,
     log ou analytics.
   - O texto extraído fica no IndexedDB "mesa-importados" deste navegador,
     separado por pessoa (AUTH.id; sem conta = "local").
   - Mapas de seções (site/mapas/*.json) têm só títulos e páginas.
   - Guarda: antes de qualquer gravação no banco (Firestore ou banco do
     Claude), troca por um aviso qualquer texto que repita 10+ palavras
     seguidas do que foi importado. Assim nem um texto colado num campo da
     ficha sai do aparelho.
   ===================================================================== */
const DBN="mesa-importados", VER=1;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const dono=()=>(typeof AUTH!=="undefined"&&AUTH&&AUTH.id)||"local";
const $i=id=>document.getElementById(id);
const say=t=>{ try{ toast(t); }catch(e){} };

/* ---------------- IndexedDB ----------------
   livros  : [dono,livro]   -> {dono,livro,titulo,arquivo,tamanho,sha256,paginas,semTexto,colunas,corpo,mapa,importadoEm,titulos:[[norm,pag,idx,tam]]}
   paginas : [dono,livro,n] -> {dono,livro,n,linhas:[[texto,tamanho,coluna,largura]]}
   secoes  : [dono,livro,id]-> {dono,livro,id,tipo,titulo,pIni,pFim,nivel,classe,paras:[[ehTitulo,texto]],ok}
   notas   : [dono,chave]   -> {dono,chave,nome,texto,em}   (notas pessoais; também só neste aparelho) */
let dbP=null;
function idb(){ if(dbP) return dbP; dbP=new Promise((ok,no)=>{ if(!window.indexedDB){ no(new Error("Este navegador não tem IndexedDB")); return; }
  const r=indexedDB.open(DBN,VER);
  r.onupgradeneeded=()=>{ const d=r.result;
    if(!d.objectStoreNames.contains("livros")) d.createObjectStore("livros",{keyPath:["dono","livro"]});
    if(!d.objectStoreNames.contains("paginas")) d.createObjectStore("paginas",{keyPath:["dono","livro","n"]});
    if(!d.objectStoreNames.contains("secoes")) d.createObjectStore("secoes",{keyPath:["dono","livro","id"]});
    if(!d.objectStoreNames.contains("notas")) d.createObjectStore("notas",{keyPath:["dono","chave"]}); };
  r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); r.onblocked=()=>no(new Error("banco bloqueado por outra aba")); });
  dbP.catch(()=>{ dbP=null; }); return dbP; }
function tx(stores,mode,fn){ return idb().then(d=>new Promise((ok,no)=>{ const t=d.transaction(stores,mode); let out;
  try{ out=fn(t); }catch(e){ no(e); return; } t.oncomplete=()=>ok(out&&out.result!==undefined&&out instanceof IDBRequest?out.result:out); t.onerror=t.onabort=()=>no(t.error); })); }
const req=r=>new Promise((ok,no)=>{ r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); });
const faixa=(...pre)=>IDBKeyRange.bound(pre,pre.concat([[]]));   /* [] é maior que qualquer número/texto */
function getAll(store,range){ return idb().then(d=>req(d.transaction(store).objectStore(store).getAll(range))); }
function getOne(store,key){ return idb().then(d=>req(d.transaction(store).objectStore(store).get(key))); }

/* ---------------- mapas (só títulos e páginas) ---------------- */
const MAP_CAMPOS=new Set(["id","tipo","titulo","pIni","pFim","classe","nivel","pai","aliases"]);
const MAP={idx:null, cache:{}};
function validarMapa(m){ /* recusa qualquer coisa que pareça trecho de livro */
  if(!m||typeof m!=="object"||!Array.isArray(m.secoes)) throw new Error("mapa sem lista de seções");
  for(const s of m.secoes){
    for(const k of Object.keys(s)) if(!MAP_CAMPOS.has(k)) throw new Error(`campo "${k}" não é permitido no mapa`);
    const txts=[s.id,s.tipo,s.titulo,s.classe,s.pai].concat(s.aliases||[]).filter(x=>x!=null);
    for(const t of txts) if(typeof t!=="string"||t.length>80) throw new Error("texto longo demais no mapa (só títulos)");
    if(!(s.pIni>0)||!(s.pFim>=s.pIni)) throw new Error(`páginas inválidas em ${s.id}`); }
  return m; }
async function indiceMapas(){ if(MAP.idx) return MAP.idx; try{ MAP.idx=(await (await fetch("mapas/indice.json",{cache:"no-cache"})).json()).mapas||[]; }catch(e){ MAP.idx=[]; } return MAP.idx; }
async function mapaDe(livro){ if(livro in MAP.cache) return MAP.cache[livro];
  const ent=(await indiceMapas()).find(x=>x.livro===livro); let m=null;
  if(ent){ try{ m=validarMapa(await (await fetch("mapas/"+ent.arquivo,{cache:"no-cache"})).json()); }catch(e){ console.warn("mapa ignorado:",ent.arquivo,e.message); m=null; } }
  MAP.cache[livro]=m; return m; }
async function todosMapas(){ const out=[]; for(const e of await indiceMapas()){ const m=await mapaDe(e.livro); if(m) out.push(m); } return out; }

/* ---------------- leitura do PDF ---------------- */
async function lib(){ if(typeof pvLib==="function") return pvLib();
  throw new Error("leitor de PDF indisponível"); }
async function sha256(buf){ try{ const h=await crypto.subtle.digest("SHA-256",buf); return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,"0")).join(""); }catch(e){ return ""; } }

/* transforma os itens de texto de uma página em linhas na ordem de leitura,
   tratando duas colunas (lê a da esquerda e depois a da direita) */
function linhasDaPagina(tc,W){
  const fr=[];
  for(const it of tc.items){ if(!it.str||!it.str.trim()||!it.transform) continue;   /* espaços soltos às vezes "atravessam" o vão entre colunas */ const s=Math.abs(it.transform[3])||Math.hypot(it.transform[2],it.transform[3])||10;
    fr.push({x:it.transform[4], y:it.transform[5], w:it.width||it.str.length*s*.5, s, t:it.str}); }
  fr.sort((a,b)=>b.y-a.y||a.x-b.x);
  const rows=[];
  for(const f of fr){ const r=rows.length?rows[rows.length-1]:null;
    if(r&&Math.abs(r.y-f.y)<=Math.max(2,Math.min(r.s,f.s)*.45)){ r.f.push(f); r.s=Math.max(r.s,f.s); } else rows.push({y:f.y,s:f.s,f:[f]}); }
  const segs=[];
  for(const r of rows){ r.f.sort((a,b)=>a.x-b.x); let cur=null;
    for(const f of r.f){ const gap=cur?f.x-(cur.x1):0;
      if(cur&&gap>Math.max(f.s*1.6,12)){ segs.push(cur); cur=null; }
      if(!cur) cur={x0:f.x,x1:f.x+f.w,y:r.y,s:f.s,t:f.t};
      else{ cur.t+=(gap>f.s*.15&&!/\s$/.test(cur.t)&&!/^\s/.test(f.t)?" ":"")+f.t; cur.x1=Math.max(cur.x1,f.x+f.w); cur.s=Math.max(cur.s,f.s); } }
    if(cur) segs.push(cur); }
  const mid=W/2, tol=W*.03;
  segs.forEach(g=>{ g.t=g.t.replace(/\s+/g," ").trim(); g.c=g.x1<=mid+tol?"L":g.x0>=mid-tol?"R":"F"; });
  const ok=segs.filter(g=>g.t);
  const nL=ok.filter(g=>g.c==="L").length, nR=ok.filter(g=>g.c==="R").length;
  const duas=nL>=1&&nR>=1&&(nL+nR)>=Math.max(3,ok.length*.5);
  if(!duas) return {linhas:ok.map(g=>[g.t,+g.s.toFixed(1),"F",Math.round(g.x1-g.x0)]),colunas:false};
  const out=[]; let L=[],R=[];
  const flush=()=>{ L.concat(R).forEach(g=>out.push([g.t,+g.s.toFixed(1),g.c,Math.round(g.x1-g.x0)])); L=[]; R=[]; };
  for(const g of ok){ if(g.c==="F"){ flush(); out.push([g.t,+g.s.toFixed(1),"F",Math.round(g.x1-g.x0)]); } else (g.c==="L"?L:R).push(g); }
  flush(); return {linhas:out,colunas:true}; }

const IMP={busy:false, cancel:false};
/* importa um PDF: arquivo (File/Blob) -> páginas + seções no IndexedDB deste aparelho */
async function importar(arquivo,livro,titulo,opts){
  opts=opts||{}; const prog=opts.prog||(()=>{});
  if(IMP.busy) throw new Error("já há uma importação em andamento");
  IMP.busy=true; IMP.cancel=false;
  try{
    const quem=dono(); const pdfjs=await lib();
    const buf=await arquivo.arrayBuffer(); const hash=await sha256(buf.slice(0));
    let doc;
    try{ doc=await pdfjs.getDocument({data:new Uint8Array(buf),password:opts.senha||undefined,isEvalSupported:false,disableFontFace:true,useSystemFonts:false}).promise; }
    catch(e){ if(e&&e.name==="PasswordException"){ const x=new Error(e.code===2?"senha incorreta":"PDF com senha"); x.senha=true; throw x; } throw e; }
    const N=doc.numPages, mapa=await mapaDe(livro);
    await apagarLivro(livro,quem);              /* reimportar substitui */
    const tamanhos={}; let semTexto=0, colunas=0; const paginas=[];
    for(let n=1;n<=N;n++){
      if(IMP.cancel) throw new Error("importação cancelada");
      const pg=await doc.getPage(n); const vp=pg.getViewport({scale:1});
      const tc=await pg.getTextContent(); pg.cleanup();
      const r=linhasDaPagina(tc,vp.width); if(r.colunas) colunas++;
      const chars=r.linhas.reduce((a,l)=>a+l[0].length,0); if(chars<20) semTexto++;
      r.linhas.forEach(l=>{ const k=Math.round(l[1]*2)/2; tamanhos[k]=(tamanhos[k]||0)+l[0].length; });
      paginas.push({dono:quem,livro,n,linhas:r.linhas});
      if(n%5===0||n===N) prog(n,N);
      if(paginas.length>=25){ const lote=paginas.splice(0); await tx(["paginas"],"readwrite",t=>{ const s=t.objectStore("paginas"); lote.forEach(p=>s.put(p)); }); }
    }
    try{ doc.destroy(); }catch(e){}
    if(paginas.length){ const lote=paginas.splice(0); await tx(["paginas"],"readwrite",t=>{ const s=t.objectStore("paginas"); lote.forEach(p=>s.put(p)); }); }
    const corpo=+Object.entries(tamanhos).sort((a,b)=>b[1]-a[1])[0]?.[0]||10;
    /* tira cabeçalhos e rodapés repetidos e números de página */
    const todas=await getAll("paginas",faixa(quem,livro));
    const cont={}; todas.forEach(p=>{ const ls=p.linhas; [0,1,ls.length-2,ls.length-1].forEach(i=>{ if(i<0||i>=ls.length) return; const k=norm(ls[i][0]).replace(/\d+/g,"#"); if(k) cont[k]=(cont[k]||0)+1; }); });
    const lim=Math.max(4,N*.3);
    todas.forEach(p=>{ const ls=p.linhas; p.linhas=ls.filter((l,i)=>{ const k=norm(l[0]).replace(/\d+/g,"#");
      if(/^#?$/.test(k)&&/^\s*\d{1,4}\s*$/.test(l[0])) return false;
      if((i<2||i>=ls.length-2)&&cont[k]>=lim) return false; return true; }); });
    await tx(["paginas"],"readwrite",t=>{ const s=t.objectStore("paginas"); todas.forEach(p=>s.put(p)); });
    /* índice de títulos para achar seções sem mapa */
    const titulos=[]; todas.forEach(p=>p.linhas.forEach((l,i)=>{ if(ehTitulo(l,corpo)) chavesTitulo(l[0]).forEach(k=>titulos.push([k,p.n,i,l[1]])); }));
    const reg={dono:quem,livro,titulo:titulo||livro,arquivo:arquivo.name||"PDF",tamanho:arquivo.size||buf.byteLength,sha256:hash,paginas:N,semTexto,colunas,corpo,
      mapa:mapa?mapa.livro:null,deslocamento:mapa?(mapa.deslocamento||0):0,avisoEdicao:mapa&&mapa.paginasNoPdf&&mapa.paginasNoPdf!==N?`O mapa espera ${mapa.paginasNoPdf} páginas e este PDF tem ${N}: pode ser outra edição.`:"",
      importadoEm:Date.now(),titulos};
    await tx(["livros"],"readwrite",t=>t.objectStore("livros").put(reg));
    let achadas=0;
    if(mapa){ const porN={}; todas.forEach(p=>porN[p.n]=p); const secs=[];
      for(const s of mapa.secoes){ const paras=recortar(porN,s.titulo,s.pIni+reg.deslocamento,s.pFim+reg.deslocamento,corpo,(s.aliases||[]));
        if(paras) achadas++; secs.push({dono:quem,livro,id:s.id,tipo:s.tipo,titulo:s.titulo,pIni:s.pIni,pFim:s.pFim,nivel:s.nivel==null?null:s.nivel,classe:s.classe||null,paras:paras||[],ok:!!paras}); }
      await tx(["secoes"],"readwrite",t=>{ const st=t.objectStore("secoes"); secs.forEach(x=>st.put(x)); }); }
    reg.secoesMapa=mapa?mapa.secoes.length:0; reg.secoesAchadas=achadas;
    await tx(["livros"],"readwrite",t=>t.objectStore("livros").put(reg));
    PAG.clear(); guarda.recalcular(); if(window.PART&&PART.recarregar) PART.recarregar();
    return reg;
  } finally{ IMP.busy=false; } }

/* "Level 3: Cunning Action", "Paladin Subclass: Oath of Devotion", "3º nível: Ataque Extra" também valem pelo que vem depois dos dois-pontos */
function chavesTitulo(t){ const out=[norm(t)]; const i=String(t).lastIndexOf(":"); if(i>0&&i<String(t).length-2) out.push(norm(String(t).slice(i+1))); return out.filter(Boolean); }
function ehTitulo(l,corpo){ const t=l[0]; if(!t||t.length>70||t.length<3) return false; if(/[.,;]$/.test(t)&&l[1]<corpo*1.25) return false;
  if(l[1]>=corpo*1.12) return true;
  const letras=t.replace(/[^A-Za-zÀ-ÿ]/g,""); return letras.length>=4&&letras===letras.toUpperCase()&&/[A-ZÀ-Ý]/.test(letras); }

/* recorta o texto de uma seção: começa no título e vai até o próximo título do mesmo tamanho ou maior */
function recortar(porN,titulo,p0,p1,corpo,aliases){
  const chaves=[titulo].concat(aliases||[]).map(norm).filter(Boolean); if(!chaves.length) return null;
  const linhas=[]; for(let n=Math.max(1,p0);n<=p1+1;n++){ const p=porN[n]; if(!p) continue; p.linhas.forEach(l=>linhas.push(l)); if(n===p1) linhas.push(null); }
  const bate=l=>chavesTitulo(l[0]).some(k=>chaves.some(c=>k===c||(k.startsWith(c)&&k.length<=c.length+14)));
  let i=linhas.findIndex(l=>l&&bate(l)&&ehTitulo(l,corpo)); if(i<0) i=linhas.findIndex(l=>l&&bate(l)); if(i<0) return null;
  const s0=linhas[i][1], paras=[]; let cur="", larg=0; let passouFim=false;
  const fecha=()=>{ if(cur.trim()) paras.push([0,cur.trim()]); cur=""; };
  for(let j=i+1;j<linhas.length;j++){ const l=linhas[j]; if(l===null){ passouFim=true; continue; }
    if(ehTitulo(l,corpo)&&l[1]>=s0*.95&&(l[1]>corpo*1.12||s0<=corpo*1.12)) break;
    if(passouFim&&ehTitulo(l,corpo)) break;
    if(ehTitulo(l,corpo)){ fecha(); paras.push([1,l[0]]); continue; }
    const t=l[0]; larg=Math.max(larg,l[3]||0);
    if(!cur) cur=t; else if(/[-‐]$/.test(cur)&&/^[a-zà-ÿ]/.test(t)) cur=cur.replace(/[-‐]$/,"")+t; else cur+=" "+t;
    if(/[.!?:]$/.test(t)&&(l[3]||0)<larg*.8) fecha();
    if(paras.length>400) break; }
  fecha(); return paras.length?paras:null; }

/* ---------------- consulta ---------------- */
const PAG=new Map();  /* cache de páginas em memória (por sessão) */
async function paginasDe(livro,n0,n1){ const out={}; const quem=dono();
  for(let n=n0;n<=n1;n++){ const k=quem+"|"+livro+"|"+n; if(!PAG.has(k)) PAG.set(k,await getOne("paginas",[quem,livro,n])||null); const p=PAG.get(k); if(p) out[n]=p; }
  return out; }
async function livros(){ try{ return await getAll("livros",faixa(dono())); }catch(e){ return []; } }
/* texto de uma característica/magia pelo nome. opts: {livro, pagina, ids:[...]} */
async function texto(nome,opts){ opts=opts||{}; const k=norm(nome); if(!k) return null; const quem=dono();
  const ls=await livros(); if(!ls.length) return null;
  const ordem=ls.slice().sort((a,b)=>(b.livro===opts.livro)-(a.livro===opts.livro));
  for(const L of ordem){ /* 1) seção do mapa */
    const secs=await getAll("secoes",faixa(quem,L.livro));
    const s=secs.find(x=>x.ok&&norm(x.titulo)===k); if(s) return {livro:L.livro,titulo:L.titulo,pagina:s.pIni,paras:s.paras,de:"mapa"}; }
  for(const L of ordem){ /* 2) títulos do PDF */
    let cand=(L.titulos||[]).filter(t=>t[0]===k||(t[0].startsWith(k)&&t[0].length<=k.length+14));
    if(!cand.length) continue;
    if(opts.pagina&&L.livro===opts.livro){ const alvo=opts.pagina+(L.deslocamento||0); cand.sort((a,b)=>Math.abs(a[1]-alvo)-Math.abs(b[1]-alvo)); }
    for(const c of cand.slice(0,3)){ const porN=await paginasDe(L.livro,c[1],c[1]+3);
      const paras=recortar(porN,nome,c[1],c[1]+2,L.corpo,[]); if(paras&&paras.length) return {livro:L.livro,titulo:L.titulo,pagina:c[1]-(L.deslocamento||0),paras,de:"titulo"}; } }
  return null; }
async function secoes(){ const out=[]; for(const L of await livros()){ const secs=await getAll("secoes",faixa(dono(),L.livro)); secs.filter(x=>x.ok).forEach(x=>out.push({livro:L.livro,tituloLivro:L.titulo,id:x.id,tipo:x.tipo,titulo:x.titulo,pIni:x.pIni})); } return out; }
/* livro e página vindos dos mapas (para quem não carregou o PDF) */
async function meta(nome){ const k=norm(nome); for(const m of await todosMapas()){ const s=m.secoes.find(x=>norm(x.titulo)===k||(x.aliases||[]).some(a=>norm(a)===k)); if(s) return {livro:m.livro,tituloLivro:m.titulo,pagina:s.pIni,nivel:s.nivel==null?null:s.nivel}; } return null; }
async function nota(nome){ try{ const r=await getOne("notas",[dono(),norm(nome)]); return r?r.texto:""; }catch(e){ return ""; } }
async function salvarNota(nome,txt){ const quem=dono(), ch=norm(nome); if(!ch) return;
  await tx(["notas"],"readwrite",t=>{ const s=t.objectStore("notas"); if(String(txt||"").trim()) s.put({dono:quem,chave:ch,nome,texto:String(txt),em:Date.now()}); else s.delete([quem,ch]); }); }

/* ---------------- apagar ---------------- */
async function apagarLivro(livro,quem){ quem=quem||dono();
  await tx(["livros","paginas","secoes"],"readwrite",t=>{ t.objectStore("livros").delete([quem,livro]); t.objectStore("paginas").delete(faixa(quem,livro)); t.objectStore("secoes").delete(faixa(quem,livro)); });
  PAG.clear(); }
async function apagarTudo(){ /* apaga tudo o que foi importado NESTE aparelho, de todas as pessoas, e as notas */
  if(dbP){ try{ (await dbP).close(); }catch(e){} dbP=null; }
  await new Promise((ok,no)=>{ const r=indexedDB.deleteDatabase(DBN); r.onsuccess=()=>ok(); r.onerror=()=>no(r.error); r.onblocked=()=>ok(); });
  PAG.clear(); guarda.recalcular(); }

/* ---------------- guarda contra envio para a nuvem ---------------- */
const guarda={set:new Set(), pronto:null, bloqueios:0, avisou:false,
  hash(s){ let h=0x811c9dc5; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193); } return h>>>0; },
  janelas(t,add){ const w=norm(t).split(" "); const out=[]; for(let i=0;i+10<=w.length;i++) out.push(this.hash(w.slice(i,i+10).join(" "))); return out; },
  recalcular(){ this.pronto=(async()=>{ const S2=new Set(); try{ const d=await idb();
      const all=await req(d.transaction("paginas").objectStore("paginas").getAll());       /* todas as pessoas deste aparelho */
      all.forEach(p=>{ const txt=p.linhas.map(l=>l[0]).join(" "); this.janelas(txt).forEach(h=>S2.add(h)); });
      const secs=await req(d.transaction("secoes").objectStore("secoes").getAll());
      secs.forEach(s=>s.paras.forEach(pp=>this.janelas(pp[1]).forEach(h=>S2.add(h)))); }catch(e){}
    this.set=S2; return S2; })(); return this.pronto; },
  temTrecho(s){ if(typeof s!=="string"||s.length<40||!this.set.size) return false; return this.janelas(s).some(h=>this.set.has(h)); },
  limpar(v){ if(typeof v==="string") return this.temTrecho(v)?(this.bloqueios++,"[texto do seu livro: fica só no seu aparelho e não é enviado]"):v;
    if(Array.isArray(v)) return v.map(x=>this.limpar(x));
    if(v&&typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype){ const o={}; for(const k of Object.keys(v)) o[k]=this.limpar(v[k]); return o; }
    return v; },
  async antes(d){ if(this.pronto) await this.pronto; const b0=this.bloqueios; const out=this.limpar(d);
    if(this.bloqueios>b0&&!this.avisou){ this.avisou=true; say("Um trecho do seu livro não foi enviado para a nuvem: ele fica só neste aparelho."); }
    return out; } };
function embrulharDoc(doc){ if(!doc||doc.__mesaGuarda) return doc; const o=Object.create(doc);
  if(typeof doc.set==="function") o.set=async(d,op)=>doc.set(await guarda.antes(d),op);
  if(typeof doc.update==="function") o.update=async d=>doc.update(await guarda.antes(d));
  o.__mesaGuarda=true; return o; }
function embrulharCol(col){ if(!col||col.__mesaGuarda) return col; const o=Object.create(col);
  if(typeof col.doc==="function") o.doc=id=>embrulharDoc(col.doc(id));
  if(typeof col.where==="function") o.where=(...a)=>embrulharCol(col.where(...a));
  if(typeof col.add==="function") o.add=async d=>col.add(await guarda.antes(d));
  o.__mesaGuarda=true; return o; }
function embrulharDb(db){ if(!db||db.__mesaGuarda) return db; const o=Object.create(db);
  if(typeof db.doc==="function") o.doc=p=>embrulharDoc(db.doc(p));
  if(typeof db.collection==="function") o.collection=(...a)=>embrulharCol(db.collection(...a));
  o.__mesaGuarda=true; return o; }
function instalarGuarda(){ const c=window.claude; if(!c||typeof c.use!=="function"||c.use.__mesaGuarda) return false;
  const orig=c.use.bind(c); const novo=cap=>Promise.resolve(orig(cap)).then(x=>cap==="db"?embrulharDb(x):x); novo.__mesaGuarda=true;
  try{ c.use=novo; }catch(e){}
  if(c.use!==novo){ try{ window.claude=Object.assign(Object.create(c),{use:novo}); }catch(e){ return false; } }
  return true; }
instalarGuarda(); guarda.recalcular();
/* se AUTH.db já existir (ex.: banco aberto antes deste arquivo), embrulha também */
setInterval(()=>{ try{ if(typeof AUTH!=="undefined"&&AUTH.db&&!AUTH.db.__mesaGuarda) AUTH.db=embrulharDb(AUTH.db); }catch(e){} },1000);

/* ---------------- tela do importador ---------------- */
const CATALOGO=()=>(typeof BOOKS!=="undefined"?BOOKS:[]).filter(b=>b.cat!=="free"&&b.cat!=="home");
function montarModal(){ if($i("imp_modal")) return;
  const d=document.createElement("div"); d.id="imp_modal"; d.className="imp-modal hide"; d.setAttribute("role","dialog"); d.setAttribute("aria-modal","true"); d.setAttribute("aria-labelledby","imp_tt");
  d.innerHTML=`<div class="imp-box">
   <h2 id="imp_tt">📥 Texto dos seus livros</h2>
   <p class="small">Escolha o PDF do seu livro. Ele é lido <b>aqui no navegador</b>: o arquivo e o texto não vão para a internet, para a sua conta nem para a campanha. O texto fica guardado só neste aparelho e só para quem entrou nele. Em outro computador ou celular, importe de novo.</p>
   <div class="imp-form">
     <label>Livro <select id="imp_livro"></select></label>
     <label id="imp_outro_w" class="hide">Nome do livro <input id="imp_outro" maxlength="80" placeholder="Ex.: Meu livro de regras"></label>
     <label class="imp-decl"><input type="checkbox" id="imp_decl"> <span>Este PDF é meu, comprado ou obtido legalmente, e vou usar o texto só para mim.</span></label>
     <div class="imp-acts"><label class="imp-btn primary">📄 Escolher o PDF<input type="file" id="imp_file" accept=".pdf,application/pdf" hidden></label>
     <button id="imp_vinc" class="hide">📚 Usar o PDF já vinculado na aba Livros</button></div>
     <div id="imp_senha_w" class="imp-senha hide"><label>Este PDF tem senha. Digite a senha (fica só nesta tela): <input type="password" id="imp_senha" autocomplete="off"></label><button id="imp_senha_ok">Abrir</button></div>
   </div>
   <div id="imp_prog" class="imp-prog hide" aria-live="polite"><progress id="imp_bar" max="100" value="0"></progress> <span id="imp_msg"></span> <button id="imp_cancel">Cancelar</button></div>
   <h3>Neste aparelho</h3>
   <div id="imp_lista" class="imp-lista"></div>
   <details class="imp-busca"><summary>Procurar um título no texto importado</summary>
     <div class="row"><input id="imp_q" placeholder="Ex.: Sentido Divino" aria-label="Título para procurar"><button id="imp_qb">Procurar</button></div>
     <div id="imp_qres" class="imp-texto"></div></details>
   <div class="row imp-rodape"><button class="danger" id="imp_apagar">🗑 Apagar todos os dados importados deste aparelho</button><button id="imp_fechar">Fechar</button></div>
  </div>`;
  document.body.appendChild(d);
  d.addEventListener("click",e=>{ if(e.target===d) fechar(); });
  d.addEventListener("keydown",e=>{ if(e.key==="Escape") fechar(); });
  $i("imp_fechar").addEventListener("click",fechar);
  $i("imp_livro").addEventListener("change",atualizarForm);
  $i("imp_file").addEventListener("change",e=>{ const f=e.target.files[0]; e.target.value=""; if(f) rodar(f); });
  $i("imp_decl").checked=localStorage.getItem("mesa-importados-decl")==="1";
  const decl=()=>{ const on=$i("imp_decl").checked; try{ localStorage.setItem("mesa-importados-decl",on?"1":"0"); }catch(e){} $i("imp_file").disabled=!on; $i("imp_vinc").disabled=!on; document.querySelector("#imp_modal .imp-btn.primary").classList.toggle("off",!on); };
  $i("imp_decl").addEventListener("change",decl); decl();
  $i("imp_vinc").addEventListener("click",async()=>{ const id=$i("imp_livro").value; try{ const rec=await bkGet(id); if(rec&&rec.blob) rodar({name:rec.name,size:rec.size,arrayBuffer:()=>rec.blob.arrayBuffer()}); else say("O PDF não está mais guardado neste aparelho."); }catch(e){ say("Não consegui ler o PDF vinculado."); } });
  $i("imp_cancel").addEventListener("click",()=>{ IMP.cancel=true; });
  $i("imp_apagar").addEventListener("click",()=>ask("Apagar todo o texto importado e as notas pessoais deste aparelho? Os seus PDFs no computador não são apagados.","Apagar",async()=>{ await apagarTudo(); await lista(); say("Dados importados apagados deste aparelho."); redesenharFicha(); }));
  $i("imp_qb").addEventListener("click",buscar); $i("imp_q").addEventListener("keydown",e=>{ if(e.key==="Enter") buscar(); });
  $i("imp_lista").addEventListener("click",e=>{ const x=e.target.closest("button[data-mapa]"); if(x){ exportarMapa(x.dataset.mapa); return; } const b=e.target.closest("button[data-del]"); if(!b) return; const id=b.dataset.del;
    ask("Apagar deste aparelho o texto importado deste livro?","Apagar",async()=>{ await apagarLivro(id); guarda.recalcular(); await lista(); say("Texto do livro apagado deste aparelho."); redesenharFicha(); }); });
}
let ultimoArquivo=null;
function atualizarForm(){ const v=$i("imp_livro").value; $i("imp_outro_w").classList.toggle("hide",v!=="outro");
  const vinc=typeof BKF!=="undefined"&&BKF.meta&&BKF.meta[v]; $i("imp_vinc").classList.toggle("hide",!vinc); }
function abrir(livro){ montarModal(); const sel=$i("imp_livro");
  const opts=CATALOGO().map(b=>`<option value="${esc(b.id)}">${esc(b.t)}${b.ed?` (${esc(b.ed)})`:""}</option>`).join("");
  sel.innerHTML=`<option value="outro">Outro livro (digite o nome)</option>`+opts;
  sel.value=livro&&[...sel.options].some(o=>o.value===livro)?livro:(CATALOGO().find(b=>b.id===(typeof S!=="undefined"&&S.rules==="2024"?"phb24":"phb14"))?(typeof S!=="undefined"&&S.rules==="2024"?"phb24":"phb14"):"outro");
  atualizarForm(); $i("imp_senha_w").classList.add("hide"); $i("imp_prog").classList.add("hide");
  $i("imp_modal").classList.remove("hide"); lista(); setTimeout(()=>sel.focus(),30); }
function fechar(){ const m=$i("imp_modal"); if(m) m.classList.add("hide"); ultimoArquivo=null; }
async function rodar(f,senha){ ultimoArquivo=f; const sel=$i("imp_livro"); let id=sel.value, tit=sel.options[sel.selectedIndex].text;
  if(id==="outro"){ tit=($i("imp_outro").value||"").trim()||String(f.name||"PDF").replace(/\.pdf$/i,""); id="x:"+norm(tit).replace(/ /g,"-").slice(0,40); }
  $i("imp_senha_w").classList.add("hide"); $i("imp_prog").classList.remove("hide"); $i("imp_cancel").classList.remove("hide"); $i("imp_bar").value=0; $i("imp_msg").textContent="Abrindo o PDF neste aparelho…";
  try{ const r=await importar(f,id,tit,{senha,prog:(n,N)=>{ $i("imp_bar").value=Math.round(n/N*100); $i("imp_msg").textContent=`Lendo página ${n} de ${N}…`; }});
    $i("imp_cancel").classList.add("hide"); $i("imp_msg").textContent=resumo(r); ultimoArquivo=null; say("Texto importado. Fica só neste aparelho."); await lista(); redesenharFicha(); }
  catch(e){ if(e&&e.senha){ $i("imp_prog").classList.add("hide"); $i("imp_senha_w").classList.remove("hide"); $i("imp_senha").value=""; $i("imp_senha").focus();
      $i("imp_senha_ok").onclick=()=>rodar(ultimoArquivo,$i("imp_senha").value); if(e.message==="senha incorreta") say("Senha incorreta"); return; }
    $i("imp_cancel").classList.add("hide"); $i("imp_msg").textContent="Não consegui importar: "+(e&&e.message||e); } }
function resumo(r){ const av=[];
  if(r.semTexto>r.paginas*.5) av.push("A maior parte das páginas não tem texto (PDF escaneado): seria preciso OCR.");
  else if(r.semTexto) av.push(`${r.semTexto} página(s) sem texto (imagem ou escaneada).`);
  if(r.colunas) av.push(`${r.colunas} página(s) em duas colunas, lidas da esquerda para a direita.`);
  if(r.avisoEdicao) av.push(r.avisoEdicao);
  return `${r.paginas} páginas lidas${r.mapa?`, ${r.secoesAchadas} de ${r.secoesMapa} seções do mapa encontradas`:", sem mapa de seções (a busca usa os títulos do PDF)"}. ${av.join(" ")}`; }
async function lista(){ const box=$i("imp_lista"); if(!box) return; const ls=await livros();
  box.innerHTML=ls.length?ls.map(r=>`<div class="imp-item"><div><b>${esc(r.titulo)}</b><div class="small">${esc(r.arquivo)} · importado em ${new Date(r.importadoEm).toLocaleDateString("pt-BR")}</div><div class="small">${esc(resumo(r))}</div></div><div class="imp-bts"><button data-mapa="${esc(r.livro)}" title="Baixa um mapa com só os títulos e as páginas que o importador achou">Gerar mapa</button><button data-del="${esc(r.livro)}" aria-label="Apagar ${esc(r.titulo)} deste aparelho">Apagar</button></div></div>`).join("")
    :`<p class="small">Nenhum texto importado neste aparelho${dono()==="local"?"":" para esta conta"}.</p>`; }
/* gera um rascunho de mapa a partir dos títulos achados no PDF: SÓ títulos (até 80 caracteres) e páginas.
   Serve para montar site/mapas/<livro>.json sem copiar nada do texto. Revise antes de publicar. */
async function exportarMapa(livro){ const L=(await livros()).find(x=>x.livro===livro); if(!L) return;
  const pags=await getAll("paginas",faixa(dono(),livro)); const tit=[];
  pags.forEach(p=>p.linhas.forEach(l=>{ if(ehTitulo(l,L.corpo)&&l[0].length<=80) tit.push({t:l[0],p:p.n,s:l[1]}); }));
  const secoes=tit.map((x,i)=>{ const prox=tit.slice(i+1).find(y=>y.s>=x.s); const fim=prox?Math.max(x.p,prox.p):L.paginas;
    return {id:"sec:"+norm(x.t).replace(/ /g,"-").slice(0,60)+"-"+x.p, tipo:"outro", titulo:x.t, pIni:x.p-(L.deslocamento||0), pFim:fim-(L.deslocamento||0)}; });
  const mapa={formato:1,livro:livro.startsWith("x:")?"":livro,titulo:L.titulo,edicao:"",idioma:"",paginasNoPdf:L.paginas,deslocamento:L.deslocamento||0,
    aviso:"Rascunho gerado no aparelho: só títulos e páginas. Revise os tipos e apague o que não for seção.",secoes};
  validarMapa(mapa);
  const blob=new Blob([JSON.stringify(mapa,null,1)],{type:"application/json"}); const a=document.createElement("a");
  a.href=URL.createObjectURL(blob); a.download="mapa-"+(livro.replace(/[^a-z0-9-]+/gi,"-"))+".json"; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500);
  say(`Mapa com ${secoes.length} títulos baixado. Ele não tem texto do livro.`); }
function parasHtml(p){ return p.map(([h,t])=>h?`<p class="imp-sub"><b>${esc(t)}</b></p>`:`<p>${esc(t)}</p>`).join(""); }
async function buscar(){ const q=$i("imp_q").value.trim(), box=$i("imp_qres"); if(!q){ box.innerHTML=""; return; } box.innerHTML=`<p class="small">Procurando…</p>`;
  const r=await texto(q); box.innerHTML=r?`<div class="small imp-src">${esc(r.titulo)}, p. ${esc(r.pagina)} · do seu PDF, lido neste aparelho</div>`+parasHtml(r.paras):`<p class="small">Não achei esse título no texto importado.</p>`; }

/* ---------------- ficha: tocar numa característica abre o texto do PDF local ---------------- */
function nomeDaFeat(sum){ let t=""; for(const n of sum.childNodes){ if(n.nodeType===3) t+=n.textContent; else break; } t=t.trim();
  return t.replace(/^Talento:\s*/,"").replace(/^Estilo de Luta:.*/,"Estilo de Luta"); }
async function preencher(box,nome){ box.innerHTML=`<p class="small">Procurando no seu livro…</p>`;
  let r=null, m=null; try{ m=await meta(nome); r=await texto(nome,m?{livro:m.livro,pagina:m.pagina}:{}); }catch(e){}
  const nt=await nota(nome);
  const ref=r?`${esc(r.titulo)}, p. ${esc(r.pagina)}`:m?`${esc(m.tituloLivro)}, p. ${esc(m.pagina)}${m.nivel!=null?` · nível ${esc(m.nivel)}`:""}`:"";
  box.innerHTML=(r?`<div class="imp-texto">${parasHtml(r.paras)}</div><div class="small imp-src">📖 ${ref}. Do seu PDF, lido neste aparelho; não fica salvo na ficha nem vai para a nuvem.</div>`
      :`<div class="small imp-src">${ref?`📖 ${ref}. `:""}Para ler aqui o texto do livro, carregue o seu PDF (fica só neste aparelho). <button class="imp-abrir">📥 Carregar meu PDF</button></div>`)
    +`<label class="imp-nota small">Minhas notas (só neste aparelho)<textarea rows="2" maxlength="2000">${esc(nt)}</textarea></label>`;
  const b=box.querySelector(".imp-abrir"); if(b) b.addEventListener("click",e=>{ e.preventDefault(); abrir(m&&m.livro); });
  const ta=box.querySelector("textarea"); let tm=null; ta.addEventListener("input",()=>{ clearTimeout(tm); tm=setTimeout(()=>salvarNota(nome,ta.value).catch(()=>{}),400); }); }
function decorarFeats(){ document.querySelectorAll("#s_feats details.feat").forEach(det=>{ if(det.dataset.imp) return; det.dataset.imp=1;
  const sum=det.querySelector("summary"); if(!sum) return; const nome=nomeDaFeat(sum); if(!nome) return;
  const box=document.createElement("div"); box.className="imp-feat"; det.appendChild(box);
  const go=()=>{ if(box.dataset.f) return; box.dataset.f=1; preencher(box,nome); };
  det.addEventListener("toggle",()=>{ if(det.open) go(); }); if(det.open) go(); }); }
function redesenharFicha(){ document.querySelectorAll("#s_feats .imp-feat").forEach(b=>{ b.dataset.f=""; const det=b.closest("details"); if(det&&det.open){ b.dataset.f=1; preencher(b,nomeDaFeat(det.querySelector("summary"))); } }); }
if(typeof window.renderUse==="function"){ const prev=window.renderUse;
  window.renderUse=function(){ const r=prev.apply(this,arguments); try{ decorarFeats(); }catch(e){ console.error("importador",e); } return r; }; }

/* ---------------- entrada na aba Livros ---------------- */
function bannerLivros(){ const st=$i("bk_linkst"); if(!st||$i("imp_banner")) return;
  const d=document.createElement("div"); d.id="imp_banner"; d.className="imp-banner";
  d.innerHTML=`<span>📥 <b>Texto dos seus livros:</b> importe o PDF de um livro seu para ler as características e magias direto na ficha. Tudo fica só neste aparelho.</span> <button id="imp_banner_b">Importar texto de um PDF</button>`;
  st.insertAdjacentElement("afterend",d); $i("imp_banner_b").addEventListener("click",()=>abrir()); }
if(typeof window.renderBooks==="function"){ const prevB=window.renderBooks; window.renderBooks=function(){ const r=prevB.apply(this,arguments); try{ bannerLivros(); }catch(e){} return r; }; }

/* painel para a Biblioteca (substitui a importação de JSON dos livros particulares) */
function painel(){ return `<div class="imp-painel"><p class="small">O texto dos livros pagos só aparece aqui quando você mesmo carrega o seu PDF. Ele é lido no navegador e fica só neste aparelho.</p><button class="imp-btn primary" onclick="MESA_PDF.abrir()">📥 Importar texto de um PDF</button></div>`; }

async function ver(t){ abrir(); const d=document.querySelector("#imp_modal .imp-busca"); if(d) d.open=true; $i("imp_q").value=t; await buscar(); }
window.MESA_PDF={abrir,ver,secoes,exportarMapa,fechar,importar,texto,meta,nota,salvarNota,livros,apagarLivro,apagarTudo,painel,validarMapa,mapaDe,todosMapas,
  _guarda:guarda,_linhasDaPagina:linhasDaPagina,_recortar:recortar,_embrulharDb:embrulharDb};
})();
