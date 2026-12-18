(function(){
/* Biblioteca: tudo o que a Mesa tem de regras abertas num lugar só, com busca geral (estilo biblioteca do Shard).
   Fontes: SRD 5.1 e 5.2.1 (Wizards, CC BY 4.0), Black Flag 1.2 (Kobold Press, CC BY 4.0) e resumos próprios do Livro do Jogador. */
const $$=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const nk=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const BB={q:"",view:"",data:{},loading:{},timer:null};
window.BB=BB;
function load(name){ const R=window.RG&&RG.data; if(R&&R[name]) return Promise.resolve(R[name]); if(BB.data[name]) return Promise.resolve(BB.data[name]);
  if(!BB.loading[name]) BB.loading[name]=fetch("regras/"+name+".json").then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }).then(j=>{ BB.data[name]=j; if(window.RG&&RG.data&&!RG.data[name]) RG.data[name]=j; return j; }).catch(e=>{ delete BB.loading[name]; throw e; });
  return BB.loading[name]; }
const LIC={a:"SRD 5.1 (regras 2014), Wizards of the Coast, CC BY 4.0",b:"SRD 5.2.1 (regras 2024), Wizards of the Coast, CC BY 4.0",bf:"Black Flag Reference Document 1.2, Kobold Press (Open Design LLC), CC BY 4.0"};
const strip=t=>String(t||"").replace(/\*\*\*?|#{1,6}\s*/g,"");
/* categorias: arquivo, rótulo, ícone, como listar e para onde ir */
const CAT=[
 {k:"classes",f:"classes",t:"Classes",ic:"🛡️",d:"12 classes, tabela por nível, características e subclasses do SRD",go:"rclasses",
  L:d=>d.itens.map((c,i)=>({n:c.n,en:c.en,s:"Livro do Jogador p. "+c.p,r:c.r,tx:c.a?strip(c.a.tb):"",lic:"a",open:()=>{ RG.cls=i; RG.clsSrc="a"; goto("rclasses"); }}))},
 {k:"subclasses",f:"subclasses",t:"Subclasses",ic:"🗝️",d:"A subclasse de cada classe que o SRD abre (2014 e 2024), com texto completo",view:"subclasses",
  L:d=>d.itens.map(x=>({n:x.n,en:"",s:x.c+" · regras "+x.ed+(x.p?" · p. "+x.p:""),tx:x.t,lic:x.ed==="2014"?"a":"b",open:()=>{ const C=(window.RG&&RG.data.classes)?RG.data.classes.itens:[]; const i=C.findIndex(c=>c.en===x.ce); if(i>=0){ RG.cls=i; RG.clsSrc=x.ed==="2014"?"a":"b"; } goto("rclasses"); }}))},
 {k:"especies",f:"especies",t:"Espécies e raças",ic:"🧝",d:"Raças 2014, espécies 2024 e linhagens",go:"rraces",
  L:d=>d.itens.map(x=>({n:x.n,en:x.en,s:x.p?"p. "+x.p:"",r:x.r,tx:strip(x.b||x.a||""),lic:x.b?"b":"a"}))},
 {k:"antecedentes",f:"antecedentes",t:"Antecedentes",ic:"📜",d:"Antecedentes do SRD 5.2.1 e 5.1, com atributos, talento e equipamento",view:"antecedentes",
  L:d=>d.itens.map(x=>({n:x.n,en:x.en,s:"Regras "+x.ed+(x.p?" · p. "+x.p:""),tx:x.t,lic:x.ed==="2014"?"a":"b"}))},
 {k:"talentos",f:"talentos",t:"Talentos",ic:"🎖️",d:"Talentos do Livro do Jogador (resumo nosso) e do SRD 2024",go:"rfeats",
  L:d=>d.itens.map(x=>({n:x.n,en:x.en,s:(x.pre?"Pré-requisito: "+x.pre+" · ":"")+(x.p?"p. "+x.p:""),r:x.r,tx:x.t||"",lic:"b"}))},
 {k:"magias",f:"magias",t:"Magias",ic:"✨",d:"Todas as magias do Livro do Jogador e do SRD, com texto 2014 e 2024",go:"spells",
  L:d=>d.itens.map(x=>({n:x.n,en:x.en,s:x.p?"Livro do Jogador p. "+x.p:"Regras 2024",r:x.r,tx:strip((x.b&&x.b.t)||(x.a&&x.a.t)||""),lic:x.b?"b":"a",open:()=>{ if(typeof SP!=="undefined") SP.q=x.n; const i=document.getElementById("sp_q"); if(i) i.value=x.n; goto("spells"); }}))},
 {k:"blackflag",f:"blackflag",t:"Magias do Black Flag",ic:"🏴",d:"Magias da Kobold Press que não existem no SRD (texto em inglês)",view:"blackflag",
  L:d=>d.itens.map(x=>({n:x.en,en:"",s:`${x.lv?x.lv+"º círculo":"Truque"} · ${x.es} · ${x.tm} · ${x.al} · ${x.du}${x.cc?" · concentração":""}${x.ri?" · ritual":""}`,tx:x.t+(x.u?"\n\n"+x.u:"")+(x.co?"\n\nComponentes: "+x.co:""),lic:"bf"}))},
 {k:"monstros",f:"monstros",t:"Monstros",ic:"🐉",d:"655 criaturas do SRD com ficha clicável e encontros",go:"bestiary",
  L:d=>d.itens.map(x=>({n:x.n,en:x.en,s:`ND ${x.nd==null?"—":x.nd} · ${x.t} · regras ${x.ed}`,tx:"",lic:x.ed==="2014"?"a":"b",open:()=>{ if(window.BS){ BS.q=x.n; BS.ed=x.ed; } goto("bestiary"); }}))},
 {k:"itens",f:"itens",t:"Itens mágicos",ic:"💎",d:"Itens mágicos do SRD 5.2.1 e 5.1, com sintonização",go:"rmagic",
  L:d=>d.itens.map(x=>({n:x.n,en:"",s:String(x.tr||"").replace(/,/g,", ")+(x.at?" · sintonização":""),tx:x.t,lic:x.ed==="2014"?"a":"b",open:()=>{ if(window.RG) RG.q=x.n; goto("rmagic"); }}))},
 {k:"equip24",f:"equip24",t:"Equipamento 2024 (SRD)",ic:"⚔️",d:"Armas com maestria, armaduras, propriedades e equipamento de aventura das regras 2024",view:"equip24",
  L:d=>d.itens.map(x=>({n:x.n,en:"",s:x.s+(x.p?" · p. "+x.p:""),tx:x.t,lic:"b"}))},
 {k:"particular",f:null,t:"Texto dos seus livros",ic:"🔒",d:"Seções dos seus livros pagos, lidas do seu PDF só neste aparelho",view:"particular",
  L:()=>window.PART?PART.lista():[]},
 {k:"equip",f:null,t:"Equipamento",ic:"🎒",d:"Armas, armaduras, ferramentas, montarias e serviços (resumo do Livro do Jogador)",go:"items",
  L:()=>(typeof ITEMS!=="undefined"?ITEMS:[]).map(i=>({n:i.n,en:"",s:[i.s||i.c,i.p,i.w].filter(v=>v&&v!=="–").join(" · "),r:i.d||"",tx:"",lic:"",open:()=>{ if(typeof IT!=="undefined") IT.q=i.n; const e=document.getElementById("it_q"); if(e) e.value=i.n; goto("items"); }}))}
];
window.bbGo=k=>{ const c=CAT.find(x=>x.k===k); if(!c) return; if(c.view){ BB.view=c.view; BB.q=""; paint(); window.scrollTo(0,0); } else goto(c.go); };
window.bbQ=v=>{ BB.q=v; clearTimeout(BB.timer); BB.timer=setTimeout(()=>{ paint(true); },180); };
window.bbBack=()=>{ if(BB.view){ BB.view=""; paint(); window.scrollTo(0,0); } else goto("menu"); };
const RES={};
window.bbOpen=(k,i)=>{ const r=(RES[k]||[])[i]; if(r&&r.open) r.open(); };
function rowHtml(c,r,i){ return `<details class="bb-row"><summary><b>${E(r.n)}</b>${r.en&&r.en!==r.n?` <span class="sm">(${E(r.en)})</span>`:""} <span class="sm">· ${E(r.s||"")}</span>${r.r?`<div class="sm">${E(r.r)}</div>`:""}</summary>
  ${r.tx?`<div class="tx">${E(r.tx)}</div><div class="bb-src">${E(r.src||LIC[r.lic]||"")}</div>`:""}${r.open||c.go?`<button onclick="bbOpen('${c.k}',${i})">Abrir em ${E(c.t)}</button>`:""}</details>`; }
function allLoaded(){ return Promise.all(CAT.map(c=>c.f?load(c.f).then(d=>[c.k,d]).catch(()=>[c.k,null]):Promise.resolve([c.k,c.L?{itens:[]}:null]))); }
function search(){ const q=nk(BB.q); const box=$$("bb_res"); if(!box) return;
  if(q.length<2){ box.innerHTML=""; return; }
  box.innerHTML=`<p class="small">Procurando…</p>`;
  allLoaded().then(list=>{ if(nk(BB.q)!==q) return; let h="", tot=0; const miss=list.filter(([k,d])=>!d&&CAT.find(x=>x.k===k).f).map(([k])=>CAT.find(x=>x.k===k).t);
    list.forEach(([k,d])=>{ const c=CAT.find(x=>x.k===k); if(!d) return; const all=c.L(d); const hit=all.filter(r=>nk(r.n+" "+(r.en||"")).includes(q));
      RES[k]=all; if(!hit.length) return; tot+=hit.length;
      h+=`<div class="bb-h">${c.ic} ${E(c.t)} (${hit.length})</div>`+hit.slice(0,25).map(r=>rowHtml(c,r,all.indexOf(r))).join("")+(hit.length>25?`<p class="small">Mais ${hit.length-25}: abra ${E(c.t)} para ver todos.</p>`:""); });
    if(miss.length) h=`<p class="small" role="status">⚠️ Não consegui carregar ${E(miss.join(", "))}. Verifique a conexão e <button onclick="bbPaint(true)">busque de novo</button>.</p>`+h;
    box.innerHTML=tot||miss.length?h:`<p class="small">Nada encontrado para “${E(BB.q)}”. Busque em português ou em inglês.</p>`; });
}
function listView(k){ const c=CAT.find(x=>x.k===k); const body=$$("bb_body");
  (c.f?load(c.f):Promise.resolve({itens:[]})).then(d=>{ if(BB.view!==c.view) return; const all=c.L(d); RES[k]=all; const q=nk(BB.q); const L=all.filter(r=>!q||nk(r.n+" "+(r.en||"")+" "+(r.s||"")).includes(q));
    const res=$$("bb_res"); const h=L.map(r=>rowHtml(c,r,all.indexOf(r))).join("")||`<p class="small">Nada encontrado.</p>`;
    if(res) res.innerHTML=h;
  }).catch(()=>{ const res=$$("bb_res"); if(res) res.innerHTML=`<p class="small">Não consegui carregar agora.</p>`; }); }
function paint(onlyRes){ const body=$$("bb_body"); if(!body) return;
  if(BB.view){ const c=CAT.find(x=>x.view===BB.view);
    if(!onlyRes) body.innerHTML=`<h1 style="text-align:center">${c.ic} ${E(c.t)}</h1><div class="sub" style="text-align:center">${E(c.d)}</div>
      <div class="bb-q"><input id="bb_q" value="${E(BB.q)}" placeholder="🔎 Filtrar…" aria-label="Filtrar ${E(c.t)}" oninput="bbQ(this.value)"></div><div id="bb_res"><p class="small">Carregando…</p></div>
      <div class="bb-src" style="margin-top:12px">${c.k==="particular"?"Fica só no navegador deste aparelho. Nada disso é publicado.":E(c.k==="blackflag"?LIC.bf:LIC.b+" · "+LIC.a)+". Texto oficial em inglês."}</div>`;
    if(!onlyRes&&c.k==="particular"&&window.PART) body.querySelector(".sub").insertAdjacentHTML("afterend",PART.painel());
    listView(c.k); return; }
  if(!onlyRes) body.innerHTML=`<h1 style="text-align:center">📚 Biblioteca</h1><div class="sub" style="text-align:center">Classes, espécies, antecedentes, talentos, magias, monstros e itens. Busque tudo de uma vez ou escolha uma seção.</div>
    <div class="bb-q"><input id="bb_q" value="${E(BB.q)}" placeholder="🔎 Buscar em toda a biblioteca (ex.: dragão, fireball, acólito)" aria-label="Buscar em toda a biblioteca" oninput="bbQ(this.value)"></div>
    <div id="bb_res"></div>
    <div class="bb-grid">${CAT.map(c=>`<button class="bb-card" onclick="bbGo('${c.k}')"><span class="c" id="bb_n_${c.k}"></span><div class="t">${c.ic} ${E(c.t)}</div><div class="d">${E(c.d)}</div></button>`).join("")}</div>
    <div class="bb-out"><b>O que não está aqui:</b> o texto completo dos livros pagos (Livro do Jogador, Guia do Mestre, Xanathar, Tasha e outros) e o conteúdo vendido em lojas como o marketplace do Shard Tabletop. Eles têm direitos autorais e a Mesa é pública. Do Livro do Jogador, a Mesa traz resumos próprios com o número da página.
    <div class="bb-src">Fontes abertas: ${E(LIC.a)}; ${E(LIC.b)}; ${E(LIC.bf)}.</div></div>`;
  search();
  if(!onlyRes) CAT.filter(c=>c.f).forEach(c=>load(c.f).then(d=>{ const e=$$("bb_n_"+c.k); if(e) e.textContent=d.itens.length; }).catch(()=>{}));
}
window.bbPaint=paint;
function ensureDom(){
  if(!$$("bbScreen")){ const sec=document.createElement("section"); sec.id="bbScreen"; sec.className="hide";
    sec.innerHTML=`<div class="menu-wrap" style="max-width:1100px;text-align:left"><button class="back" onclick="bbBack()">← Voltar</button><div id="bb_body"></div></div>`;
    const ref=$$("editMode"); if(ref) ref.parentNode.insertBefore(sec,ref); else document.querySelector("main").appendChild(sec); }
  const grid=document.querySelector("#menuScreen .menu-grid");
  if(grid&&!$$("mc_biblio")){ const b=document.createElement("button"); b.id="mc_biblio"; b.className="menu-card"; b.onclick=()=>{ BB.view=""; goto("biblio"); };
    b.innerHTML=`<div class="ic">📚</div><div class="t">Biblioteca</div><div class="d">Tudo num lugar só: classes, espécies, antecedentes, talentos, magias, monstros e itens, com busca geral</div>`; grid.insertBefore(b,grid.firstChild); }
}
const _ra=renderAll;
window.renderAll=renderAll=function(){
  ensureDom(); let r;
  if(UI.screen==="biblio"){
    if(typeof AUTH!=="undefined"&&!AUTH.in){ UI.screen="login"; r=_ra.apply(this,arguments); $$("bbScreen").classList.add("hide"); return r; }
    UI.screen="chars"; try{ r=_ra.apply(this,arguments); } finally{ UI.screen="biblio"; }
    ["charsScreen","campScreen","mapScreen","rgScreen","bsScreen"].forEach(id=>{ const e=$$(id); if(e) e.classList.add("hide"); });
    $$("bbScreen").classList.remove("hide");
    $$("hdrName").textContent="Biblioteca"; $$("hdrSub").textContent="Regras abertas: SRD 5.1, SRD 5.2.1 e Black Flag"; $$("btnMenu").textContent="☰ Menu";
    paint();
  } else { r=_ra.apply(this,arguments); const e=$$("bbScreen"); if(e) e.classList.add("hide"); }
  return r; };
ensureDom();
})();
