/* ===== FICHA AO LADO DO MAPA (lado): na tela do mapa, a ficha do jogador fica à esquerda e o mapa à direita =====
   UI.lado = id do personagem mostrado ao lado do mapa (null quando não há). Quem lê: 04 (condições, retrato, diário),
   06 (escuta da ficha compartilhada) e 22 (condições e medidas).
   Só para quem joga: o mestre usa a coluna da esquerda da sessão (js/21-sessao.js).
   À direita, #ld_box (dentro de #mp_body) lista as imagens que o mestre mostrou; sem nenhuma escolhida, aparece o mapa.
   A escolha da imagem vale só neste aparelho. Precisa ser o último bloco a envolver renderAll. */
(function(){
"use strict";
const L={img:null,code:null,tentou:null};
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const mapa=()=>UI.screen==="map"&&AUTH.in&&window.MP&&MP.code&&MP.ready?MP.code:null;

/* ---------- qual ficha vai ao lado ---------- */
function quer(){
  const c=mapa();
  return c&&!MP.gm&&!UI.gm&&UI.cid&&CH.busy!==UI.cid&&S&&S.camp&&S.camp.id===c?UI.cid:null;
}
/* a ficha aberta não é desta campanha: abre a do personagem do jogador que está nela */
async function carregar(c){
  if(L.tentou===c||MP.gm||UI.gm||CH.busy) return; L.tentou=c;
  const p=(readIdx()||[]).find(x=>x.camp&&x.camp.id===c); if(!p||p.id===UI.cid) return;
  try{ await loadChar(p.id); }catch(e){ console.error("lado",e); return; }
  if(mapa()===c) renderAll();
}

/* ---------- mapa ou imagem ---------- */
function imagens(){
  const box=$("ld_box"), scr=$("mapScreen"), c=mapa(); if(!scr) return;
  if(c!==L.code){ L.code=c; L.img=null; }
  if(!box||!c||!window.hoImgs){ scr.classList.remove("ld-im"); return; }
  hoImgs.sub(c);
  const I=hoImgs.list(), h=I.find(x=>x.id===L.img)||null; if(!h) L.img=null;
  scr.classList.toggle("ld-im",!!h);
  box.innerHTML=!I.length?"":`<div class="ld-bar" role="group" aria-label="O que aparece aqui"><button class="${h?"":"on"}" aria-pressed="${!h}" onclick="ldImg(null)">🗺️ Mapa</button>${I.map(x=>`<button class="${x===h?"on":""}" aria-pressed="${x===h}" onclick="ldImg('${esc(x.id)}')"><img src="${esc(x.d.img)}" alt=""><span>${esc(x.d.titulo||"Imagem")}</span>${hoImgs.novo(x)?'<span class="ho-new">novo</span>':""}</button>`).join("")}</div>`
    +(h?`<figure class="ld-fig"><img src="${esc(h.d.img)}" alt="${esc(h.d.titulo||"Imagem do mestre")}">${h.d.texto?`<figcaption>${esc(h.d.texto)}</figcaption>`:""}</figure>`:"");
}
/* tocar de novo na imagem escolhida volta para o mapa */
window.ldImg=function(id){ L.img=id&&id!==L.img?id:null; const h=L.img&&hoImgs.list().find(x=>x.id===L.img); if(h) hoImgs.visto(h); imagens(); };

/* chamado pelo mapa sempre que ele se redesenha */
let t=0;
window.ldPaint=function(){
  imagens();
  const c=mapa(); if(!c) L.tentou=null;
  if(quer()!==(UI.lado||null)){ clearTimeout(t); t=setTimeout(()=>{ if(quer()!==(UI.lado||null)) renderAll(); },0); }
  else if(c&&!UI.lado) carregar(c);
};

function medir(){ const m=document.querySelector("main"); if(!UI.lado||!m) return; document.body.style.setProperty("--ld-top",m.offsetTop+"px"); document.body.style.setProperty("--ld-z",document.documentElement.style.zoom||"1"); }
addEventListener("resize",medir);

const _ra=renderAll;
window.renderAll=renderAll=function(){
  UI.lado=quer();
  const r=_ra.apply(this,arguments);
  if(!quer()) UI.lado=null;
  document.body.classList.toggle("lado",!!UI.lado);
  if(UI.lado){
    $("editMode").classList.add("hide"); $("useMode").classList.remove("hide");
    try{ renderUse(); save(); medir(); }catch(e){ console.error("lado",e); }   // fora da tela da ficha o núcleo não grava
  } else if(UI.screen!=="sheet"){ $("editMode").classList.add("hide"); $("useMode").classList.add("hide"); }
  return r;
};
})();
