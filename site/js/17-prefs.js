(function(){
"use strict";
const PK="mesa-pref";
const P=Object.assign({size:100,theme:"dark"},(()=>{ try{ return JSON.parse(localStorage.getItem(PK)||"{}"); }catch(e){ return {}; } })());
const $$=id=>document.getElementById(id);
if(P.theme==="night") P.theme="dark";   // nome antigo da ficha escura, que virou o padrão
function apply(){
  document.documentElement.style.zoom=P.size===100?"":String(P.size/100);
  document.body.classList.toggle("pf-night",P.theme!=="paper"&&P.theme!=="hc"); document.body.classList.toggle("pf-paper",P.theme==="paper");
  document.body.classList.toggle("pf-hc",P.theme==="hc");
}
function savePref(){ try{ localStorage.setItem(PK,JSON.stringify(P)); }catch(e){} apply(); paintPop(); }
function paintPop(){
  const p=$$("pf_pop"); if(!p) return;
  const seg=(k,opts)=>`<div class="pf-seg">${opts.map(([v,t])=>`<button class="${P[k]===v?"on":""}" onclick="pfSet('${k}',${typeof v==="number"?v:`'${v}'`})">${t}</button>`).join("")}</div>`;
  p.innerHTML=`<h3>Aparência</h3>
  <div class="pf-l">Tamanho da letra</div>${seg("size",[[100,"100%"],[115,"115%"],[130,"130%"],[150,"150%"]])}
  <div class="pf-l">Tema</div>${seg("theme",[["dark","Ficha escura"],["paper","Ficha clara"],["hc","Alto contraste"]])}
  <p class="small" style="margin:10px 0 0">"Ficha clara" deixa os quadros do modo de uso com fundo de papel. Fica guardado neste aparelho.</p>`;
}
window.pfSet=(k,v)=>{ P[k]=v; savePref(); };
window.pfToggle=v=>{ let p=$$("pf_pop"); const open=v==null?!p:v;
  if(!open){ if(p) p.remove(); return; }
  if(!p){ p=document.createElement("div"); p.id="pf_pop"; p.className="pf-pop"; p.setAttribute("role","dialog"); p.setAttribute("aria-label","Aparência"); document.body.appendChild(p); }
  paintPop(); const b=p.querySelector("button"); if(b) b.focus(); };
document.addEventListener("keydown",e=>{ if(e.key==="Escape") pfToggle(false); });
document.addEventListener("click",e=>{ const p=$$("pf_pop"); if(p&&!e.composedPath().includes(p)&&e.target.id!=="pf_btn") pfToggle(false); });
function ensureBtn(){
  if($$("pf_btn")) return; const m=$$("btnMenu"); if(!m) return;
  const b=document.createElement("button"); b.id="pf_btn"; b.textContent="Aa"; b.title="Aparência: tamanho da letra e tema"; b.setAttribute("aria-label","Aparência");
  b.onclick=e=>{ e.stopPropagation(); pfToggle(); }; m.parentNode.insertBefore(b,m);
}

/* ---------- contadores personalizados (S.counters) ---------- */
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const REST={short:"volta no descanso curto",long:"volta no descanso longo",none:"não volta sozinho"};
function list(){ if(!Array.isArray(S.counters)) S.counters=[]; return S.counters; }
function paintCtr(){
  const res=$$("u_res"); if(!res||typeof S==="undefined"||!S) return;
  let box=$$("u_ctr"); if(!box){ box=document.createElement("div"); box.id="u_ctr"; res.parentNode.insertBefore(box,res.nextSibling); }
  const L=list();
  box.innerHTML=`<h3 style="margin:12px 0 4px;color:#2b2620;font-size:13px">Contadores</h3>`+
   (L.length?"":`<p class="small" style="margin:2px 0">Marque usos de qualquer coisa: kit de curandeiro, cargas de varinha, flechas, rações…</p>`)+
   L.map((c,i)=>{ const left=Math.max(0,c.max-c.used);
     const ctl=c.max<=12?`<span class="pips">${Array.from({length:c.max},(_,k)=>`<button class="pip ${k<left?"":"used"}" aria-label="${esc(c.n)}: ${k<left?"gastar":"recuperar"} 1" onclick="ctrPip(${i},${k<left?1:-1})"></button>`).join("")}</span>`
       :`<button onclick="ctrPip(${i},1)" aria-label="Gastar 1">−</button><span class="num">${left}/${c.max}</span><button onclick="ctrPip(${i},-1)" aria-label="Recuperar 1">+</button>`;
     return `<div class="ctr"><span class="nm">${esc(c.n)} <span class="rs">${left}/${c.max} · ${REST[c.rest]||""}</span></span>${ctl}<button class="x" title="Remover contador" onclick="ctrDel(${i})">✕</button></div>`; }).join("")+
   `<div class="ctr-add"><input type="text" id="ctr_n" placeholder="Novo contador" maxlength="40" onkeydown="if(event.key==='Enter')ctrAdd()"><input type="number" id="ctr_m" min="1" max="999" value="3" style="width:58px" aria-label="Máximo"><select id="ctr_r" aria-label="Quando volta"><option value="long">desc. longo</option><option value="short">desc. curto</option><option value="none">manual</option></select><button onclick="ctrAdd()">+ Adicionar</button></div>`;
}
window.ctrAdd=()=>{ const n=($$("ctr_n").value||"").trim(); const m=Math.max(1,Math.min(999,parseInt($$("ctr_m").value,10)||1)); if(!n){ toast("Dê um nome ao contador"); $$("ctr_n").focus(); return; }
  list().push({n,max:m,used:0,rest:$$("ctr_r").value}); save(); paintCtr(); toast(`Contador "${n}" criado`); };
window.ctrPip=(i,d)=>{ const c=list()[i]; if(!c) return; c.used=Math.max(0,Math.min(c.max,c.used+d)); save(); paintCtr(); };
window.ctrDel=i=>{ const c=list()[i]; if(!c) return; ask(`Remover o contador "${c.n}"?`,"Remover",()=>{ list().splice(i,1); save(); paintCtr(); }); };
function restore(kind){ let n=0; list().forEach(c=>{ if(c.used&&(c.rest==="short"&&true||c.rest==="long"&&kind==="long")){ c.used=0; n++; } }); return n; }
const _sr=shortRest; window.shortRest=shortRest=function(){ restore("short"); return _sr.apply(this,arguments); };
const _lr=longRest; window.longRest=longRest=function(){ restore("long"); return _lr.apply(this,arguments); };


/* ---------- acessibilidade: dá nome a campos e botões que só têm contexto visual ---------- */
function named(el){ if(el.getAttribute("aria-label")||el.getAttribute("aria-labelledby")||el.title) return true;
  if(el.closest("label")) return true; if(el.id&&document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return true;
  return /^(BUTTON)$/.test(el.tagName)&&el.textContent.trim().length>0; }
const short=t=>String(t||"").replace(/\s+/g," ").trim().slice(0,60);
function ctxText(el){
  const td=el.closest("td"); if(td){ const tr=td.parentElement, tbl=td.closest("table"); const idx=[...tr.children].indexOf(td);
    const row=short(tr.children[0]&&tr.children[0]!==td?tr.children[0].textContent:""); const th=tbl&&tbl.querySelector("tr th:nth-child("+(idx+1)+")"); return short((row?row+" ":"")+(th?th.textContent:"")); }
  const cell=el.closest(".cell"); if(cell&&cell.nextElementSibling) return short(cell.nextElementSibling.textContent);
  if(el.placeholder) return short(el.placeholder);
  const prev=el.previousElementSibling; if(prev&&prev.textContent.trim().length<50&&prev.textContent.trim()) return short(prev.textContent);
  const par=el.parentElement; if(par){ const own=[...par.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(" "); if(short(own)) return short(own); const ph=par.previousElementSibling; if(ph&&ph.textContent.trim().length<50) return short(ph.textContent); }
  return ""; }
function a11yFix(){
  const m=document.getElementById("modesBar"); if(m) m.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.classList.contains("on")?"true":"false"));
  document.querySelectorAll("main input:not([type=hidden]):not([type=file]), main select, main textarea, #wzModal input:not([type=hidden]):not([type=file]), #wzModal select, #wzModal textarea").forEach(el=>{ if(named(el)) return; const t=ctxText(el); if(t) el.setAttribute("aria-label",t); });
  document.querySelectorAll("main button").forEach(el=>{ if(named(el)) return; const par=el.parentElement; const grp=par?short(ctxText(par)||par.getAttribute("aria-label")||""):"";
    const sib=par?[...par.children].filter(x=>x.tagName==="BUTTON"):[]; const t=(grp||"Marcar")+(sib.length>1?" "+(sib.indexOf(el)+1):""); el.setAttribute("aria-label",t); });
}
const _ra=renderAll; window.renderAll=renderAll=function(){ const r=_ra.apply(this,arguments); try{ ensureBtn(); paintCtr(); a11yFix(); mqPaint(); }catch(e){ console.error("prefs",e); } return r; };
/* ---------- barra de atalhos do modo de uso (celular) ---------- */
const MQ=[["s_hpCur","❤️ PV"],["fs_atk","⚔️ Ataques"],["s_skills","🎯 Perícias"],["u_res","✨ Recursos"],["u_spells","📖 Magias"],["u_log","🎲 Dados"],["s_equip","🎒 Itens"],["u_notes","📝 Notas"]];
function mqPaint(){ const on=typeof UI!=="undefined"&&UI.screen==="sheet"&&S&&S.mode==="use"; document.body.classList.toggle("mq-on",!!on);
  let b=document.getElementById("mq_bar"); if(!on){ return; }
  if(!b){ b=document.createElement("nav"); b.id="mq_bar"; b.className="mq"; b.setAttribute("aria-label","Atalhos da ficha"); document.body.appendChild(b); }
  let hp="", mx=""; try{ hp=S.hp==null?hpMax():S.hp; mx=hpMax(); }catch(e){}
  b.innerHTML=`<span class="hp">${hp}/${mx}<small>PV${S.temp?` +${S.temp} temp.`:""}</small></span>`+MQ.filter(([id])=>document.getElementById(id)).map(([id,t])=>`<button onclick="mqGo('${id}')">${t}</button>`).join(""); }
window.mqGo=id=>{ const e=document.getElementById(id); if(!e) return; const box=e.closest(".paper,.box,.card")||e; box.scrollIntoView({behavior:"smooth",block:"start"}); };
window.a11yFix=a11yFix;
if(typeof wzRender==="function"){ const _wr=wzRender; window.wzRender=wzRender=function(){ const r=_wr.apply(this,arguments); try{ a11yFix(); }catch(e){} return r; }; }
apply(); ensureBtn(); try{ if(typeof S!=="undefined"&&S) paintCtr(); }catch(e){}
})();
