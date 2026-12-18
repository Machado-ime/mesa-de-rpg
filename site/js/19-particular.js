(function(){
"use strict";
/* Livros particulares: conteúdo de livros pagos que a pessoa importa no próprio aparelho.
   Os arquivos (gerados fora do repositório, um pacote por livro: <sigla>/json/*.json com meta.uso "PARTICULAR")
   ficam só no IndexedDB deste navegador. Nada é enviado à conta, ao banco das campanhas ou à Mesa pública. */
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const DB="mesa-particular", ST="pacotes";
const PL={monstros:"monstros",subclasses:"subclasses",classes:"classes",especies:"espécies",antecedentes:"antecedentes",talentos:"talentos",magias:"magias",itens:"itens"};
const KINDS={monstros:"Monstro",subclasses:"Subclasse",classes:"Classe",especies:"Espécie",antecedentes:"Antecedente",talentos:"Talento",magias:"Magia",itens:"Item"};
const P={pk:{}, ready:null};
function idb(){ return new Promise((ok,no)=>{ if(!window.indexedDB){ no(new Error("sem IndexedDB")); return; }
  const r=indexedDB.open(DB,1); r.onupgradeneeded=()=>{ r.result.createObjectStore(ST); }; r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); }); }
function tx(mode,fn){ return idb().then(db=>new Promise((ok,no)=>{ const t=db.transaction(ST,mode); const s=t.objectStore(ST); const out=fn(s); t.oncomplete=()=>ok(out&&out.result!==undefined?out.result:out); t.onerror=()=>no(t.error); })); }
function loadAll(){ return tx("readonly",s=>s.getAll()).then(list=>{ P.pk={}; (list||[]).forEach(p=>{ if(p&&p.meta&&p.meta.sigla) P.pk[p.meta.sigla]=p; }); return P.pk; }).catch(()=>P.pk); }
function refresh(){ if(window.bsMergeHome) bsMergeHome(); if(window.BB&&window.bbPaint&&typeof UI!=="undefined"&&UI.screen==="biblio") bbPaint();
  const e=document.getElementById("bb_n_particular"); if(e) e.textContent=P.lista().length||""; }
P.all=kind=>{ const a=[]; Object.values(P.pk).forEach(p=>{ (p.kinds[kind]||[]).forEach(x=>a.push(x)); }); return a; };
P.titulo=sig=>(P.pk[sig]&&P.pk[sig].meta.fonte)||sig;
P.lista=()=>{ const a=[]; Object.values(P.pk).forEach(p=>{ Object.keys(KINDS).forEach(k=>{ (p.kinds[k]||[]).forEach(x=>{
    const sub=[KINDS[k], x.ce?x.ce:"", x.t&&k==="monstros"?x.t:"", x.nd!=null&&k==="monstros"?"ND "+x.nd:"", p.meta.fonte+(x.p?" p. "+x.p:"")].filter(Boolean).join(" · ");
    a.push({n:x.n||x.nome, en:"", s:sub, tx:k==="monstros"?"":(x.t||x.texto||""), src:"🔒 "+p.meta.fonte+" ("+(p.meta.editora||"")+"). Uso particular, só neste aparelho.",
      open:k==="monstros"?()=>{ if(window.BS){ BS.q=x.n; BS.ed="part"; } goto("bestiary"); }:null}); }); }); }); return a; };
P.painel=()=>{ const L=Object.values(P.pk);
  return `<div class="pt-box"><p class="small">Escolha a pasta <b>Livros/regras/particular</b> do seu computador. A Mesa lê os arquivos .json de cada livro e guarda uma cópia só neste navegador. Em outro aparelho, importe de novo.</p>
  <label class="pt-btn">📂 Importar pasta<input type="file" id="pt_dir" webkitdirectory multiple hidden onchange="ptImport(this.files)"></label>
  <label class="pt-btn">📄 Importar arquivos .json<input type="file" id="pt_files" accept=".json,application/json" multiple hidden onchange="ptImport(this.files)"></label>
  ${L.length?`<ul class="pt-list">${L.map(p=>`<li><b>${E(p.meta.fonte)}</b> <span class="small">${E(Object.keys(p.kinds).filter(k=>KINDS[k]).map(k=>p.kinds[k].length+" "+(p.kinds[k].length>1?PL[k]:KINDS[k].toLowerCase())).join(", "))} · regras ${E(p.meta.regras||"")}</span> <button onclick="ptDel('${E(p.meta.sigla)}')" aria-label="Tirar ${E(p.meta.fonte)} deste aparelho">Tirar</button></li>`).join("")}</ul>`:`<p class="small">Nenhum livro importado neste aparelho.</p>`}</div>`; };
window.ptImport=files=>{ const fs=Array.from(files||[]).filter(f=>/\.json$/i.test(f.name)&&!/secoes\.json$/i.test(f.name));
  if(!fs.length){ toast("Nenhum arquivo .json nessa pasta"); return; }
  Promise.all(fs.map(f=>f.text().then(t=>{ let j; try{ j=JSON.parse(t); }catch(e){ return null; }
    const kind=f.name.replace(/\.json$/i,"").toLowerCase();
    if(!j||!j.meta||!j.meta.sigla||!Array.isArray(j.itens)||!KINDS[kind]) return null;
    if(!/PARTICULAR/i.test(j.meta.uso||"")) return null;
    return {kind, j}; }))).then(rs=>{ rs=rs.filter(Boolean); if(!rs.length){ toast("Não achei pacotes de livro particular nesses arquivos"); return; }
    const by={}; rs.forEach(({kind,j})=>{ const s=j.meta.sigla; const p=by[s]||(by[s]=P.pk[s]?{meta:j.meta,kinds:Object.assign({},P.pk[s].kinds)}:{meta:j.meta,kinds:{}});
      p.meta=j.meta; p.kinds[kind]=j.itens.map(x=>Object.assign({},x,{src:s})); });
    return tx("readwrite",s=>{ Object.values(by).forEach(p=>s.put(p,p.meta.sigla)); }).then(loadAll).then(()=>{ refresh(); toast(Object.keys(by).length+" livro(s) importado(s) neste aparelho"); }); })
  .catch(()=>toast("Não consegui importar neste navegador")); };
window.ptDel=sig=>ask(`Tirar ${P.titulo(sig)} deste aparelho? O PDF e os arquivos da pasta continuam no computador.`,"Tirar",()=>{ tx("readwrite",s=>s.delete(sig)).then(loadAll).then(refresh); });
window.PART=P;
P.ready=loadAll().then(()=>{ refresh(); return P.pk; });
})();
