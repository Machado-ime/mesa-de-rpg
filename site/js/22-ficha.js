/* ===== FICHA (ficha): modo de uso em uma coluna de quadros, com navegação no topo e o registro ao lado =====
   O HTML está em index.html (#useMode). Este bloco só completa o que renderUse não faz:
   tabela de ações com usos, tabela de armas com alcance e notas, armaduras, características por origem, retrato.
   #s_atk continua sendo preenchida (escondida): o PDF da ficha lê dela. */
(function(){
"use strict";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const cap=s=>String(s||"").replace(/^./,c=>c.toUpperCase());
const TIPO=h=>/bônus/i.test(h)?["AB","Ação bônus"]:/reação/i.test(h)?["R","Reação"]:/^ação/i.test(h)?["A","Ação"]:null;
const nome=d=>[...d.querySelector("summary").childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim();

/* ---------- ações: características ativas, com os usos ao lado ---------- */
function acoes(){
  const box=$("fs_act"); if(!box) return;
  const res=[...$("u_res").querySelectorAll(".res")].map(r=>({r,n:nrm((r.querySelector("span")||r).textContent.replace(/\(.*?\)/g,"")),pips:r.querySelector(".pips")})).filter(x=>x.pips);
  const usados=new Set();
  const feats=[...document.querySelectorAll("#s_feats details.feat")].filter(d=>d.querySelector(".how"));
  box.innerHTML="";
  if(!feats.length) return;
  box.innerHTML=`<thead><tr><th></th><th>Ação</th><th>Tipo</th><th>Usos</th></tr></thead>`;
  const tb=document.createElement("tbody"); box.appendChild(tb);
  feats.forEach(d=>{
    const n=nome(d), k=nrm(n), how=d.querySelector(".how").textContent.trim(), t=TIPO(how);
    const m=res.find(x=>x.n===k||k.startsWith(x.n+" ")||k.startsWith(x.n+":")||x.n.startsWith(k+" "));
    const tr=document.createElement("tr");
    tr.innerHTML=`<td></td><td><button class="fs-link">${esc(n)}</button></td><td>${t?`<span class="fs-ab" title="${t[1]}">${t[0]}</span>`:`<span class="small">${esc(how)}</span>`}</td><td></td>`;
    tr.querySelector(".fs-link").onclick=()=>{ d.open=true; ir(d); };
    const u=document.createElement("button"); u.className="fs-mini"; u.textContent="usar"; u.setAttribute("aria-label","Usar "+n);
    if(m){ usados.add(m.r); tr.lastElementChild.appendChild(m.pips.cloneNode(true)); }
    const livre=m&&m.pips.querySelector(".pip:not(.used)");
    if(m&&!livre) u.disabled=true;
    u.onclick=()=>{
      if(k==="destruicao divina"){ smite(); return; }
      if(k==="cura pelas maos"){ const e=$("u_lay"); if(e){ ir(e); e.focus({preventScroll:true}); } return; }
      if(k==="voto de inimizade"){ const e=$("u_vowTarget"); if(e){ ir(e); e.focus({preventScroll:true}); } return; }
      if(k==="abjurar inimigo"){ abjure(); return; }
      if(k==="resistencia de pedra"&&$("s_stone").querySelector("button:not(:disabled)")){ stoneEndurance(); return; }
      addLog(`⚡ Usou <b>${esc(n)}</b>`,"⚡"); if(livre) livre.click();
    };
    tr.firstElementChild.appendChild(u); tb.appendChild(tr);
  });
  usados.forEach(r=>r.classList.add("hide"));
}

/* ---------- armas: mesma conta de #s_atk, com alcance e propriedades ---------- */
function armas(){
  const tb=$("fs_atk"); if(!tb) return; tb.innerHTML="";
  const wl=invWeapons(), src=[...$("s_atk").querySelectorAll("tr")];
  const td=(...n)=>{ const c=document.createElement("td"); n.forEach(x=>typeof x==="string"?c.insertAdjacentHTML("beforeend",x):c.appendChild(x)); return c; };
  // golpe desarmado
  const mg=S.cls==="monge", mod=mg?Math.max(M("for"),M("des")):M("for");
  const dado=mg?"1d"+((S.rules==="2024"?[6,8,10,12]:[4,6,8,10])[LEVEL>=17?3:LEVEL>=11?2:LEVEL>=5?1:0]):"1";
  const g=document.createElement("tr");
  g.append(td("Golpe desarmado"),td("1,5 m"),td(`<button onclick="rollD20('Ataque: Golpe desarmado',${PROF+mod},true)">${sgn(PROF+mod)}</button>`),td(`<button onclick="rollDamage('Golpe desarmado','${dado}',${mod})">${mg?dado+sgn(mod):Math.max(0,1+mod)}</button>`),td("<i>concussão</i>"));
  tb.appendChild(g);
  wl.forEach((w,i)=>{
    const c=src[i]&&src[i].children; if(!c||c.length<3) return; const it=ITEMS[w.idx];
    const tr=document.createElement("tr"), n=td(...[...c[0].childNodes].map(x=>x.cloneNode(true)));
    n.insertAdjacentHTML("beforeend",`<div class="small">${esc(it.s||"")}</div>`);
    const props=(String(it.d||"").split(" · ")[1]||"").replace(/\s*\([^)]*\)/g,"").trim();
    const q=w.q>1||w.thrown?`<div class="fs-q">qtd. <button onclick="invQty(${w.idx},-1)" aria-label="Menos um: ${esc(w.n)}">−</button> ${w.q} <button onclick="invQty(${w.idx},1)" aria-label="Mais um: ${esc(w.n)}">+</button></div>`:"";
    tr.append(n,td(esc(w.thrown||w.ammo||(w.reach?"3 m":"1,5 m"))),td(c[1].firstElementChild.cloneNode(true)),td(c[2].querySelector("button").cloneNode(true)),td(`<i>${esc(w.t)}</i>${props?" | "+esc(props.toLowerCase()):""}${q}`));
    tb.appendChild(tr);
  });
  const arm=invItems().filter(x=>isArmor(ITEMS[x.i])||isShield(ITEMS[x.i]));
  $("fs_arm").innerHTML=arm.map(x=>{ const it=ITEMS[x.i]; return `<button aria-pressed="${!!x.e}" onclick="toggleEquip(${x.i})"><i class="o ${x.e?"on":""}"></i>${esc(it.n)}${x.m?" +"+x.m:""} <span class="small">${esc(((it.d||"").match(/CA \+?\d+/)||[""])[0])}</span></button>`; }).join("");
  const na=($("s_atkNotes").textContent.match(/(\d) ataques por ação/)||[])[1]; $("fs_natk").textContent=na?`(${na} ataques)`:"";
}

/* ---------- características: um grupo por origem, como capítulos ---------- */
function carac(){
  const box=$("s_feats"); if(!box) return; const all=[...box.querySelectorAll("details.feat")]; if(!all.length) return;
  box.querySelectorAll(".fgroup,:scope>.small").forEach(e=>e.remove());
  const G=[["cls",($("s_class").textContent||"Classe").replace(/ · 2024$/,"")],["race",$("s_race").textContent||"Espécie"],["bg",$("s_bg").textContent||"Antecedente"]];
  G.forEach(([t,n])=>{ const L=all.filter(d=>d.querySelector("summary .tag."+t)); if(!L.length) return;
    const h=document.createElement("h3"); h.className="fs-gh"; h.textContent=n; box.appendChild(h); L.forEach(d=>box.appendChild(d)); });
}

function resto(){
  const r=raceObj()||{}, s=subObj()||{};
  $("fs_size").textContent=cap(s.size||r.size||"Médio"); $("fs_prof").textContent=sgn(PROF);
  $("fs_pint").textContent=10+skillMod("Intuição"); $("fs_pinv").textContent=10+skillMod("Investigação");
  $("fs_death").classList.toggle("hide",S.hp>0&&!S.death.s&&!S.death.f);
  $("fs_tempz").classList.toggle("hide",!S.temp);
  const t=$("fs_tok"); t.style.backgroundImage=S.portrait?`url('${S.portrait}')`:""; t.textContent=S.portrait?"":(S.name||"?").trim().charAt(0).toUpperCase();
  t.title=S.portrait?"Trocar retrato":"Enviar retrato";
  const mag=!!$("u_spells").querySelector(".spellrow")||!!slotMaxes().some(m=>m>0);
  document.querySelector('#fs_nav [data-go="fs_magias"]').classList.toggle("hide",!mag);
}

/* ---------- condições: mostra só as ativas até tocar em "Adicionar condição" ---------- */
let abertas=false;
window.fsConds=()=>{ abertas=!abertas; conds(); };
function conds(){
  const c=$("cx_card"); if(!c||!c.firstElementChild) return; c.classList.toggle("fs-fech",!abertas);
  let b=$("fs_cxb"); if(!b){ b=document.createElement("button"); b.id="fs_cxb"; b.onclick=fsConds; }
  b.textContent=abertas?"Fechar lista":"Adicionar condição"; b.setAttribute("aria-expanded",String(abertas)); c.appendChild(b);
}

/* ---------- navegação ---------- */
function topo(){ const h=document.querySelector("header"); return h&&getComputedStyle(h).position==="sticky"?h.offsetHeight:0; }
function ir(el){ el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:el.closest(".fs-nav")?"start":"center"}); }
window.fsRetrato=()=>{ const f=$("pt_file"); if(f) f.click(); };
$("fs_nav").addEventListener("click",e=>{ const b=e.target.closest("button[data-go]"); if(!b) return; const el=$(b.dataset.go);
  el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:"start"}); });
function medir(){ $("useMode").style.setProperty("--fs-top",topo()+"px"); }
addEventListener("resize",medir);

const _ru=renderUse;
window.renderUse=renderUse=function(){ const r=_ru.apply(this,arguments);
  for(const f of [carac,acoes,armas,resto]) try{ f(); }catch(e){ console.error("ficha",e); }
  return r; };
const _ra=renderAll;
window.renderAll=renderAll=function(){ const r=_ra.apply(this,arguments); if(UI.lado||(UI.screen==="sheet"&&S.mode==="use")) try{ conds(); medir(); }catch(e){ console.error("ficha",e); } return r; };
try{ if(UI.screen==="sheet"&&S.mode==="use") renderAll(); }catch(e){}
})();
