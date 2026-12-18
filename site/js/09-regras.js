(function(){
"use strict";
const RG={data:{},loading:{},cls:null,clsSrc:"a",q:"",rar:"",xq:""};
window.RG=RG;
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $$=id=>document.getElementById(id);
function md(t){ if(!t) return "";
  return String(t).split(/\n{2,}/).map(par=>{ par=par.trim(); if(!par) return "";
    let m=par.match(/^#{1,6}\s*(.+)$/s); if(m) return `<h5>${inl(m[1])}</h5>`;
    return `<p>${inl(par).replace(/\n/g,"<br>")}</p>`; }).join(""); }
function inl(s){ return E(s).replace(/\*\*\*(.+?)\*\*\*/g,"<b><i>$1</i></b>").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\*(.+?)\*/g,"<i>$1</i>").replace(/_(.+?)_/g,"<i>$1</i>"); }
function load(name){ if(RG.data[name]) return Promise.resolve(RG.data[name]);
  if(!RG.loading[name]) RG.loading[name]=fetch("regras/"+name+".json").then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(j=>{ RG.data[name]=j; return j; }).catch(e=>{ delete RG.loading[name]; throw e; });
  return RG.loading[name]; }
const nk=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().trim();
/* abre o PDF do aparelho na página (se o livro estiver vinculado na aba Livros) */
window.rgPage=function(book,pg){ try{ if(typeof BKF!=="undefined"&&BKF.meta&&BKF.meta[book]){ try{ localStorage.setItem("mesa-livros-pg:"+book,pg); }catch(e){} pvOpen(book); return; } }catch(e){}
  toast("Vincule o PDF deste livro na aba Livros para abrir direto na página "+pg+"."); };
const pgLink=(book,pg,label)=>`<button class="rg-lnk" onclick="event.stopPropagation();rgPage('${book}',${+pg})">${label||"p. "+pg}</button>`;
const BOOKNAME={phb14:"Livro do Jogador",volo:"Guia do Volo"};
function srcNote(meta,k){ return `<div class="rg-src">${k==="a"?"SRD 5.1 (regras 2014)":"SRD 5.2.1 (regras 2024)"}, texto oficial em inglês, Wizards of the Coast, licença CC BY 4.0. ${E(meta[k==="a"?"a51":"a52"])}</div>`; }

/* ---------------- MAGIAS: resumo + seta com texto completo ---------------- */
function spellBody(r,meta){
  let h="";
  if(r.a){ h+=`<div class="rg-txt">${md(r.a.t)}${r.a.u?`<p><b><i>At Higher Levels.</i></b> ${inl(r.a.u)}</p>`:""}${r.a.c?`<div class="rg-src">Components: ${E(r.a.c)}</div>`:""}${srcNote(meta,"a")}</div>`;
    if(r.b) h+=`<details class="rg-det"><summary>Versão 2024 (SRD 5.2.1)</summary><div class="rg-txt">${md(r.b.t)}${r.b.u?`<p><b><i>Using a Higher-Level Spell Slot.</i></b> ${inl(r.b.u)}</p>`:""}${srcNote(meta,"b")}</div></details>`; }
  else if(r.b){ h+=`<div class="rg-txt">${md(r.b.t)}${r.b.u?`<p><b><i>Using a Higher-Level Spell Slot.</i></b> ${inl(r.b.u)}</p>`:""}${r.b.c?`<div class="rg-src">Components: ${E(r.b.c)}</div>`:""}${srcNote(meta,"b")}</div>`; }
  else { h+=`<div class="rg-txt"><p>${E(r.d||r.r)}</p><div class="rg-src">Esta magia não faz parte do SRD (texto aberto), então aqui fica só o nosso resumo. Texto completo no Livro do Jogador, ${pgLink("phb14",r.p)}.</div></div>`; }
  return h; }
function decorateSpells(){
  const list=$$("sp_list"); if(!list) return;
  const go=d=>{ const meta=d.meta, by={}; d.itens.forEach(r=>{ if(!r.x) by[r.n]=r; });
    list.querySelectorAll(".sprow").forEach(row=>{ if(row.querySelector(".rg-sp")) return;
      const b=row.querySelector("button.addit"); const m=b&&/addSpell\((\d+)/.exec(b.getAttribute("onclick")||""); if(!m) return;
      const sp=PHB_SPELLS[+m[1]]; const r=sp&&by[sp[0]]; if(!r) return;
      const div=document.createElement("div"); div.className="rg-sp";
      div.innerHTML=`<span class="rs">${E(r.r)}</span>${r.en?` <span class="sm" style="color:var(--muted);font-size:11px">(${E(r.en)})</span>`:""}<details class="rg-det"><summary>${r.a||r.b?"Texto completo":"Resumo detalhado"}</summary></details>`;
      const det=div.querySelector("details"); det.addEventListener("toggle",()=>{ if(det.open&&!det.dataset.f){ det.dataset.f=1; det.insertAdjacentHTML("beforeend",spellBody(r,meta)); } });
      row.appendChild(div); });
    extraSpells(d); };
  if(RG.data.magias) go(RG.data.magias);
  else load("magias").then(()=>{ if(typeof UI!=="undefined"&&UI.screen==="spells") decorateSpells(); }).catch(()=>{ const n=document.createElement("div"); n.className="rg-note"; n.textContent="Não consegui carregar os resumos e textos das magias agora."; list.prepend(n); });
}
const CLS_EN={P:"Paladin",B:"Bard",W:"Warlock",C:"Cleric",D:"Druid",F:"Sorcerer",M:"Wizard",R:"Ranger"};
function extraSpells(d){
  const list=$$("sp_list"); if(!list||list.querySelector(".rg-extra")) return;
  const q=nk(typeof SP!=="undefined"?SP.q:"");
  const ex=d.itens.filter(r=>r.x&&(SP.lv==="all"||r.lv===+SP.lv)&&(!SP.cls||(r.cl||[]).includes(CLS_EN[SP.cls]))&&(!SP.conc||r.cc)&&(!SP.rit||r.ri)&&(!q||nk(r.n+" "+r.en+" "+r.es).includes(q)));
  if(!ex.length) return;
  const w=document.createElement("div"); w.className="rg-extra";
  w.innerHTML=`<div class="rg-h2">Magias novas das regras 2024 (SRD 5.2.1)</div><div class="rg-note">Não existem no Livro do Jogador 2014. Nomes em português traduzidos por nós (provisórios).</div>`+
    ex.map((r,i)=>`<div class="rg-row"><span class="n">${E(r.n)}</span> <span class="sm">(${E(r.en)}) · ${r.lv?r.lv+"º nível":"Truque"} · ${E(r.es)} · ${E(r.tm)} · ${E(r.al)} · ${E(r.du)}${r.ri?" · ritual":""}</span>
      <div>${E(r.r)}</div><details class="rg-det" data-x="${i}"><summary>Texto completo</summary></details></div>`).join("");
  w.querySelectorAll("details").forEach(det=>det.addEventListener("toggle",()=>{ if(det.open&&!det.dataset.f){ det.dataset.f=1; det.insertAdjacentHTML("beforeend",spellBody(ex[+det.dataset.x],d.meta)); } }));
  list.appendChild(w);
}
if(typeof renderSpellsScreen==="function"){ const _rss=renderSpellsScreen; window.renderSpellsScreen=renderSpellsScreen=function(){ const r=_rss.apply(this,arguments); try{ decorateSpells(); }catch(e){ console.error("regras",e); } return r; }; }

/* ---------------- telas novas: Classes, Espécies e raças, Itens mágicos ---------------- */
const SCR={rclasses:["Classes","Livro do Jogador + SRD (texto oficial em inglês)"],rraces:["Espécies e raças","Livro do Jogador, Guia do Volo e SRD"],rmagic:["Itens mágicos","SRD 5.2.1 (texto oficial em inglês)"],rfeats:["Talentos","Livro do Jogador + SRD"]};
const CLS_IC={Barbarian:"🪓",Bard:"🎻",Warlock:"👁️",Cleric:"✝️",Druid:"🌿",Sorcerer:"🔥",Fighter:"⚔️",Rogue:"🗡️",Wizard:"📖",Monk:"👊",Paladin:"🛡️",Ranger:"🏹"};
function ensureDom(){
  if(!$$("rgScreen")){ const sec=document.createElement("section"); sec.id="rgScreen"; sec.className="hide";
    sec.innerHTML=`<div class="menu-wrap rg-wrap"><button class="back" onclick="rgBack()">← Voltar</button><div id="rg_body"></div></div>`;
    const ref=$$("editMode"); if(ref) ref.parentNode.insertBefore(sec,ref); else document.body.appendChild(sec); }
  const grid=document.querySelector("#menuScreen .menu-grid");
  if(grid&&!$$("mc_rclasses")){
    [["rclasses","🛡️","Classes","As 12 classes: resumo, tabela por nível e características (texto completo do SRD)"],
     ["rraces","🧝","Espécies e raças","Raças do Livro do Jogador e do Guia do Volo, espécies das regras 2024"],
     ["rmagic","💎","Itens mágicos","264 itens mágicos do SRD com busca e raridade"],
     ["rfeats","🎖️","Talentos","Os 42 talentos do Livro do Jogador e os do SRD 2024, com busca"]].forEach(([k,ic,t,d])=>{
      const b=document.createElement("button"); b.id="mc_"+k; b.className="menu-card"; b.onclick=()=>goto(k);
      b.innerHTML=`<div class="ic">${ic}</div><div class="t">${t}</div><div class="d">${d}</div>`; grid.appendChild(b); }); }
}
window.rgBack=function(){ if(UI.screen==="rclasses"&&RG.cls!=null){ RG.cls=null; paint(); window.scrollTo(0,0); return; } goto("menu"); };
window.rgSet=function(k,v){ RG[k]=v; paint(); };
function wait(name){ $$("rg_body").innerHTML=`<p class="small">Carregando…</p>`;
  load(name).then(()=>{ if(SCR[UI.screen]) paint(); }).catch(()=>{ $$("rg_body").innerHTML=`<p class="small">Não consegui carregar estes dados agora. Verifique a conexão.</p><button onclick="rgPaint()">Tentar de novo</button>`; }); }
function paint(){ const sc=UI.screen, body=$$("rg_body"); if(!body) return;
  if(sc==="rclasses"){ const d=RG.data.classes; if(!d) return wait("classes"); body.innerHTML=RG.cls==null?classList(d):classView(d); }
  else if(sc==="rraces"){ const d=RG.data.especies; if(!d) return wait("especies"); body.innerHTML=races(d); }
  else if(sc==="rfeats"){ const d=RG.data.talentos; if(!d) return wait("talentos"); body.innerHTML=featsView(d); const i=$$("rg_fq"); if(i&&RG._focus){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } }
  else if(sc==="rmagic"){ const d=RG.data.itens; if(!d) return wait("itens"); body.innerHTML=magic(d); const i=$$("rg_q"); if(i&&RG._focus){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } }
}
window.rgPaint=paint;
function classList(d){
  return `<h1 style="text-align:center">Classes</h1><div class="sub" style="text-align:center">Resumo nosso + página do Livro do Jogador. Clique para ver tabela e características com o texto oficial do SRD.</div>
  <div class="rg-grid">${d.itens.map((c,i)=>`<button class="rg-card" onclick="RG.cls=${i};RG.clsSrc='a';rgPaint();scrollTo(0,0)"><span class="rg-ic">${CLS_IC[c.en]||"⚔️"}</span><div class="t">${E(c.n)}</div><div class="s">${E(c.en)} · Livro do Jogador p. ${c.p}</div><div class="d">${E(c.r)}</div></button>`).join("")}</div>
  <div class="rg-note">Ilustrações: ícones de game-icons.net (CC BY 3.0). As imagens dos livros não vão para o site por direitos autorais; abra o PDF do seu aparelho pela página indicada.</div>`; }
function classView(d){ const c=d.itens[RG.cls]; if(!c) return ""; const k=c[RG.clsSrc]?RG.clsSrc:(c.a?"a":"b"); const s=c[k];
  let h=`<h1 style="text-align:center">${CLS_IC[c.en]||""} ${E(c.n)}</h1><div class="sub" style="text-align:center">${E(c.en)} · ${pgLink("phb14",c.p,"Livro do Jogador p. "+c.p)}</div><p>${E(c.r)}</p>
   <div class="rg-tabs">${c.a?`<button class="${k==="a"?"on":""}" onclick="rgSet('clsSrc','a')">Regras 2014 (SRD 5.1)</button>`:""}${c.b?`<button class="${k==="b"?"on":""}" onclick="rgSet('clsSrc','b')">Regras 2024 (SRD 5.2.1)</button>`:""}</div>`;
  if(!s) return h+`<p class="small">Sem texto do SRD para esta classe.</p>`;
  h+=`<div class="rg-h2">Traços básicos</div><div class="rg-txt">${md(s.tb)}</div>`;
  const t=s.tab; if(t&&t.niveis){ h+=`<div class="rg-h2">Tabela por nível</div><div class="rg-tab"><table><tr><th>Nível</th><th>Prof.</th><th>Características</th>${t.colunas.map(x=>`<th>${E(/^\d$/.test(x)?x+"º":x)}</th>`).join("")}</tr>`+
    Object.keys(t.niveis).sort((a,b)=>a-b).map(n=>{ const r=t.niveis[n]; return `<tr><td>${n}</td><td>${E(r.prof)}</td><td class="f">${E(r.features)}</td>${(r.cols||[]).map(v=>`<td>${E(v)}</td>`).join("")}</tr>`; }).join("")+`</table></div>`; }
  h+=`<div class="rg-h2">Características</div>`+s.f.map(f=>`<details class="rg-det rg-row"><summary><b>${f[0]?"Nível "+f[0]+": ":""}${E(f[1])}</b></summary><div class="rg-txt">${md(f[2])}</div></details>`).join("");
  if(s.sub&&s.sub.length) h+=`<div class="rg-h2">Subclasse do SRD</div>`+s.sub.map(x=>`<details class="rg-det rg-row"><summary><b>${E(x[0])}</b></summary><div class="rg-txt">${md(x[1])}</div></details>`).join("")+`<div class="rg-note">As outras subclasses estão só nos livros (veja a página indicada).</div>`;
  return h+srcNote(d.meta,k); }
function races(d){ const g=(src,title,book,note)=>{ const L=d.itens.filter(r=>r.src===src); if(!L.length) return "";
  return `<div class="rg-h2">${title}</div>${note?`<div class="rg-note">${note}</div>`:""}`+L.map(r=>`<div class="rg-row"><span class="n">${E(r.n)}</span>${r.en&&r.en!==r.n?` <span class="sm">(${E(r.en)})</span>`:""}${r.p?` <span class="sm">· ${pgLink(book,r.p,BOOKNAME[book]+" p. "+r.p)}</span>`:""}
    ${r.r?`<div>${E(r.r)}</div>`:""}
    ${r.a?`<details class="rg-det"><summary>Texto completo, regras 2014 (SRD 5.1)</summary><div class="rg-txt">${md(r.a)}${srcNote(d.meta,"a")}</div></details>`:""}
    ${r.b?`<details class="rg-det"><summary>Texto completo, regras 2024 (SRD 5.2.1)</summary><div class="rg-txt">${md(r.b)}${srcNote(d.meta,"b")}</div></details>`:""}</div>`).join(""); };
  return `<h1 style="text-align:center">Espécies e raças</h1>`+g("phb","Livro do Jogador (2014)","phb14")+g("volo","Guia do Volo para Monstros","volo","Resumos nossos com a página do livro. O texto do Volo não é aberto, então não aparece aqui.")+g("srd52","Só nas regras 2024 (SRD 5.2.1)","")+`<div class="rg-note">Ilustrações dos livros não vão para o site por direitos autorais.</div>`; }
const RAR=[["","Todas"],["common","Comum"],["uncommon","Incomum"],["rare","Raro"],["very rare","Muito raro"],["legendary","Lendário"],["artifact","Artefato"],["varies","Varia"]];
const rarOf=s=>{ s=nk(s); for(const k of ["very rare","legendary","artifact","uncommon","rare","common","varies"]) if(s.includes(k)) return k; return ""; };
window.rgQ=function(v){ RG.q=v; RG._focus=1; paint(); RG._focus=0; };
function magic(d){ const q=nk(RG.q);
  const L=d.itens.map((x,i)=>[x,i]).filter(([x])=>(!RG.rar||rarOf(x.tr)===RG.rar)&&(!q||nk(x.n+" "+x.tr).includes(q)));
  setTimeout(()=>{ document.querySelectorAll("#rg_body details[data-i]").forEach(det=>det.addEventListener("toggle",()=>{ if(det.open&&!det.dataset.f){ det.dataset.f=1; const x=d.itens[+det.dataset.i]; det.insertAdjacentHTML("beforeend",`<div class="rg-txt">${md(x.t)}${srcNote(d.meta,x.ed==="2014"?"a":"b")}</div>`); } })); },0);
  return `<h1 style="text-align:center">Itens mágicos</h1><div class="sub" style="text-align:center">Do SRD 5.2.1 e 5.1 (texto oficial em inglês, aberto). Os do Livro do Mestre não estão aqui.</div>
   <div class="row" style="margin-bottom:8px"><input id="rg_q" value="${E(RG.q)}" placeholder="🔎 Buscar item (nome em inglês)…" oninput="rgQ(this.value)" style="flex:1;min-width:200px;padding:8px 10px;font-size:15px"><span class="small">${L.length} itens</span></div>
   <div class="rg-tabs">${RAR.map(([k,n])=>`<button class="${RG.rar===k?"on":""}" onclick="rgSet('rar','${k}')">${n}</button>`).join("")}</div>`+
   L.map(([x,i])=>`<div class="rg-mrow"><details class="rg-det rg-row" data-i="${i}"><summary><span class="n">${E(x.n)}</span> <span class="sm">· ${E(x.tr.replace(/,/g,", ").replace(/RequiresAttunement/,"Requires Attunement"))}${x.at?" · sintonização":""}</span></summary></details><button class="addit" title="Adicionar à ficha de ${E(S.name||"personagem")}" aria-label="Adicionar ${E(x.n)} à ficha" onclick="mgAdd(${i})">+</button></div>`).join(""); }

/* ---------------- TALENTOS ---------------- */
RG.fq=""; RG.fsrc="";
window.rgFQ=function(v){ RG.fq=v; RG._focus=1; paint(); RG._focus=0; };
function featsView(d){ const q=nk(RG.fq);
  const L=d.itens.filter(f=>(!RG.fsrc||f.src===RG.fsrc)&&(!q||nk(f.n+" "+(f.en||"")+" "+(f.r||"")+" "+(f.pre||"")).includes(q)));
  const row=f=>`<div class="rg-row"><span class="n">${E(f.n)}</span> <span class="sm">(${E(f.en)})${f.cat?" · "+E(f.cat):""}${f.p?" · "+pgLink("phb14",f.p,"Livro do Jogador p. "+f.p):""}</span>
    ${f.pre?`<div class="sm">Pré-requisito: ${E(f.pre)}</div>`:""}${f.r?`<div>${E(f.r)}</div>`:""}
    ${f.a?`<details class="rg-det"><summary>Texto completo, regras 2014 (SRD 5.1)</summary><div class="rg-txt">${md(f.a)}${srcNote(d.meta,"a")}</div></details>`:""}
    ${f.b?`<details class="rg-det"><summary>${f.src==="srd52"?"Texto completo":"Versão 2024 (SRD 5.2.1)"}</summary><div class="rg-txt">${md(f.b)}${srcNote(d.meta,"b")}</div></details>`:""}
    ${f.src==="phb"&&!f.a&&!f.b?`<div class="rg-src">Texto completo só no livro (não está no SRD aberto).</div>`:""}</div>`;
  const g=(src,t,note)=>{ const x=L.filter(f=>f.src===src); return x.length?`<div class="rg-h2">${t} (${x.length})</div>${note?`<div class="rg-note">${note}</div>`:""}`+x.map(row).join(""):""; };
  return `<h1 style="text-align:center">Talentos</h1><div class="sub" style="text-align:center">Regra opcional: no lugar de um incremento de atributo, o personagem pode pegar um talento (com aprovação do Mestre).</div>
   <div class="row" style="margin-bottom:8px"><input id="rg_fq" value="${E(RG.fq)}" placeholder="🔎 Buscar talento…" oninput="rgFQ(this.value)" style="flex:1;min-width:200px;padding:8px 10px;font-size:15px"><span class="small">${L.length} talentos</span></div>
   <div class="rg-tabs">${[["","Todos"],["phb","Livro do Jogador (2014)"],["srd52","Regras 2024 (SRD)"]].map(([k,n])=>`<button class="${RG.fsrc===k?"on":""}" onclick="rgSet('fsrc','${k}')">${n}</button>`).join("")}</div>`+
   g("phb","Livro do Jogador (2014)","Resumos nossos com a página do livro. Imobilizador é o único que também está no SRD 5.1.")+
   g("srd52","Regras 2024 (SRD 5.2.1)","Os talentos de 2024 que estão no SRD aberto. Nomes em português traduzidos por nós (provisórios).")+
   (L.length?"":`<p class="small">Nenhum talento encontrado.</p>`); }
/* nome do talento na subida de nível e na criação: lista para escolher e resumo automático */
window.rgFeatPick=function(path,v){ try{ const o=Function("return "+path)(); o.feat=v; const d=RG.data.talentos; const f=d&&d.itens.find(x=>nk(x.n)===nk(v)&&x.src==="phb")||d&&d.itens.find(x=>nk(x.n)===nk(v));
  if(f&&!(o.note||"").trim()) o.note=f.r||f.n; if(typeof wzRender==="function") wzRender(); }catch(e){} };
function featList(){ let dl=$$("rg_featlist"); if(!dl){ dl=document.createElement("datalist"); dl.id="rg_featlist"; document.body.appendChild(dl); }
  const d=RG.data.talentos; if(d&&!dl.childElementCount) dl.innerHTML=d.itens.filter(f=>f.src==="phb").map(f=>`<option value="${E(f.n)}">${E(f.r||"")}</option>`).join(""); }
if(typeof asiWidget==="function"){ const _aw=asiWidget; window.asiWidget=asiWidget=function(l,c,path){ const h=_aw.apply(this,arguments);
  if(!RG.data.talentos) load("talentos").then(featList).catch(()=>{}); else featList();
  return h.replace(/<input placeholder="Nome do talento"/,`<input list="rg_featlist" onchange="rgFeatPick('${path}',this.value)" placeholder="Nome do talento (escolha da lista ou digite)"`); }; }

const _ra=renderAll;
window.renderAll=renderAll=function(){
  ensureDom(); let r;
  if(SCR[UI.screen]){
    if(typeof AUTH!=="undefined"&&!AUTH.in){ UI.screen="login"; r=_ra.apply(this,arguments); $$("rgScreen").classList.add("hide"); return r; }
    const me=UI.screen; UI.screen="chars"; try{ r=_ra.apply(this,arguments); } finally{ UI.screen=me; }
    ["charsScreen","campScreen","mapScreen"].forEach(id=>{ const e=$$(id); if(e) e.classList.add("hide"); });
    $$("rgScreen").classList.remove("hide");
    $$("hdrName").textContent=SCR[me][0]; $$("hdrSub").textContent=SCR[me][1]; $$("btnMenu").textContent="☰ Menu";
    paint();
  } else { r=_ra.apply(this,arguments); const e=$$("rgScreen"); if(e) e.classList.add("hide"); }
  return r; };
ensureDom();
})();
