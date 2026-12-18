(function(){
"use strict";
/* Livros particulares (pagos): a partir de dez/2026 o texto desses livros só entra na Mesa
   pelo importador local de PDF (js/20-importador.js), lido do PDF do próprio jogador no navegador.
   A importação antiga de pacotes .json (extraídos fora do navegador) foi desligada.
   Este arquivo só: (1) lista na Biblioteca os títulos das seções que o jogador importou do PDF dele;
   (2) oferece apagar os pacotes antigos que ainda estejam no IndexedDB "mesa-particular". */
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const DB_ANTIGO="mesa-particular";
const P={antigos:0, itens:[], ready:null};
function contarAntigos(){ return new Promise(ok=>{ if(!window.indexedDB||!indexedDB.databases){ ok(0); return; }
  indexedDB.databases().then(ls=>{ if(!ls.some(d=>d.name===DB_ANTIGO)){ ok(0); return; }
    const r=indexedDB.open(DB_ANTIGO); r.onsuccess=()=>{ const d=r.result; if(!d.objectStoreNames.contains("pacotes")){ d.close(); ok(0); return; }
      const q=d.transaction("pacotes").objectStore("pacotes").count(); q.onsuccess=()=>{ d.close(); ok(q.result||0); }; q.onerror=()=>{ d.close(); ok(0); }; };
    r.onerror=()=>ok(0); }).catch(()=>ok(0)); }); }
async function recarregar(){ P.antigos=await contarAntigos();
  P.itens=window.MESA_PDF?await MESA_PDF.secoes().catch(()=>[]):[];
  const e=document.getElementById("bb_n_particular"); if(e) e.textContent=P.itens.length||"";
  if(window.BB&&window.bbPaint&&typeof UI!=="undefined"&&UI.screen==="biblio") bbPaint(); }
P.all=()=>[];             /* o bestiário não recebe mais monstros de pacotes antigos */
P.titulo=s=>s;
P.lista=()=>P.itens.map(s=>({n:s.titulo, en:"", s:`${s.tipo||"seção"} · ${s.tituloLivro}${s.pIni?" p. "+s.pIni:""}`, tx:"", src:"🔒 Do seu PDF, só neste aparelho.",
  open:()=>{ if(window.MESA_PDF) MESA_PDF.ver(s.titulo); }}));
P.painel=()=>(window.MESA_PDF?MESA_PDF.painel():"")+(P.antigos?`<div class="pt-box"><p class="small">Este aparelho ainda tem ${P.antigos} pacote(s) antigo(s) de livros particulares (arquivos .json extraídos fora do navegador). Eles não são mais usados. <button onclick="ptApagarAntigos()">Apagar pacotes antigos</button></p></div>`:"");
window.ptApagarAntigos=()=>ask("Apagar os pacotes antigos de livros particulares deste aparelho?","Apagar",()=>{ const r=indexedDB.deleteDatabase(DB_ANTIGO); r.onsuccess=r.onerror=r.onblocked=()=>{ recarregar(); toast("Pacotes antigos apagados."); }; });
window.ptImport=()=>toast("A importação de arquivos .json foi desligada. Use 📥 Importar texto de um PDF.");
window.PART=P; P.recarregar=recarregar;
P.ready=Promise.resolve().then(()=>new Promise(r=>setTimeout(r,0))).then(recarregar);
})();
