/* Organiza o menu inicial em "Jogar" e "Consultar". Os cartões de consulta que a Biblioteca já cobre
   (Magias, Itens, Classes, Espécies, Itens mágicos, Talentos) viram atalhos em linha, para o menu não virar uma parede de cartões. */
(function(){
const JOGAR=["Fichas de personagem","Campanhas","Mapa de batalha","Bestiário"], CONSULTAR=["Biblioteca","Livros"];
const ATALHOS=["Classes","Espécies e raças","Magias","Itens","Itens mágicos","Talentos"];
function org(){
  const ms=document.getElementById("menuScreen"); if(!ms) return; const grid=ms.querySelector(".menu-grid:not(.mn-cons)"); if(!grid) return;
  const cards=[...ms.querySelectorAll(".menu-grid > .menu-card")]; const by={}; cards.forEach(c=>{ const t=c.querySelector(".t"); if(t) by[t.textContent.trim()]=c; });
  if(!JOGAR.every(t=>by[t])||!by["Biblioteca"]) return;          // ainda faltam cartões: tenta no próximo render
  if(ms.dataset.mnOk==="1"&&ms.querySelector(".mn-atalhos")&&ATALHOS.every(t=>!by[t]||by[t].parentNode.classList.contains("mn-hid"))) return;
  grid.classList.add("mn-jogar");
  let hj=ms.querySelector(".mn-h.j"); if(!hj){ hj=document.createElement("div"); hj.className="mn-h j"; hj.textContent="Jogar"; grid.parentNode.insertBefore(hj,grid); }
  JOGAR.forEach(t=>grid.appendChild(by[t])); if(by["Fichas de personagem"]) by["Fichas de personagem"].id=by["Fichas de personagem"].id||"mc_chars_card";
  let hc=ms.querySelector(".mn-h.c"), gc=ms.querySelector(".menu-grid.mn-cons");
  if(!gc){ hc=document.createElement("div"); hc.className="mn-h c"; hc.textContent="Consultar"; gc=document.createElement("div"); gc.className="menu-grid mn-cons"; grid.parentNode.insertBefore(hc,grid.nextSibling); hc.after(gc); }
  CONSULTAR.forEach(t=>{ if(by[t]) gc.appendChild(by[t]); });
  let hid=ms.querySelector(".mn-hid"); if(!hid){ hid=document.createElement("div"); hid.className="mn-hid"; hid.hidden=true; gc.after(hid); }
  let at=ms.querySelector(".mn-atalhos"); if(!at){ at=document.createElement("div"); at.className="mn-atalhos"; gc.after(at); }
  at.innerHTML=`<span class="lbl">Atalhos:</span>`; 
  ATALHOS.forEach(t=>{ const c=by[t]; if(!c) return; hid.appendChild(c); const b=document.createElement("button"); b.textContent=t; b.onclick=()=>c.click(); at.appendChild(b); });
  // o que sobrar (cartões novos de outros blocos) fica em Jogar
  cards.forEach(c=>{ if(c.parentNode===grid||c.parentNode===gc||c.parentNode===hid) return; grid.appendChild(c); });
  ms.dataset.mnOk="1";
}
const _ra=renderAll;
window.renderAll=renderAll=function(){ const r=_ra.apply(this,arguments); try{ if(UI.screen==="menu") org(); }catch(e){ console.error("menu",e); } return r; };
try{ if(typeof UI!=="undefined"&&UI.screen==="menu") org(); }catch(e){}
})();
