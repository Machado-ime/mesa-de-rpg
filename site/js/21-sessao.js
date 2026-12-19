/* ===== MODO SESSÃO (sessao): o mestre liga a sessão da campanha e a mesa vira uma tela em 3 colunas =====
   Dados:
     campanhas/<CODIGO>/sessao/atual   {ativa, inicio, por, em}   só o mestre grava; jogadores e mestre leem
     data/users/<id>/_notas_<CODIGO>   {txt, em}                  notas da sessão, só do mestre (conta dele)
   Tela: usa a tela do mapa (#mapScreen). Com a sessão ligada ganha a classe ss-on:
     esquerda = abas do mestre (#ss_left) · centro = o escudo, parte comum (mapa) · direita = personagens, rolagens e iniciativa.
   Jogadores da campanha recebem a faixa "Sessão em andamento" em qualquer tela.
   Bloco independente: envolve (wrap) renderAll e logout. */
(function(){
const SS={on:{},un:{},nomes:{},tab:"grupo",fichas:null,unF:null,fCode:null,notes:{},noteT:null,watchKey:"",dismiss:{}};
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const online=()=>!!(AUTH.in&&AUTH.db&&AUTH.id);
const hm=t=>{ try{ return new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }catch(e){ return ""; } };
const path=c=>"campanhas/"+c+"/sessao/atual";
const notasPath=c=>"data/users/"+AUTH.id+"/_notas_"+c;
const M=()=>window.MP||{};
const mapCode=()=>UI.screen==="map"&&M().code&&M().ready?M().code:null;
const ativa=c=>!!(c&&SS.on[c]&&SS.on[c].ativa);
function stats(f){ try{ return calc(Object.assign(structuredClone(DEFAULT),f),()=>{ const mx=hpMax(); return {mx,hp:S.hp==null?mx:S.hp,ac:ac(),lv:LEVEL}; }); }catch(e){ return null; } }

/* ---------- quais campanhas observar: as que eu mestro, as em que jogo e a do mapa aberto ---------- */
let mineIds=[], joinedIds=[], loadedLists=false;
async function loadLists(){
  if(loadedLists||!online()) return; loadedLists=true;
  try{ const s=await AUTH.db.collection("campanhas").where("mestre","==",AUTH.id).get(); mineIds=s.docs.map(d=>{ SS.nomes[d.id]=(d.data()||{}).nome||d.id; return d.id; }); }catch(e){}
  try{ const s=await AUTH.db.doc("data/users/"+AUTH.id+"/_campanhas").get(); joinedIds=((s.exists&&(s.data()||{}).list)||[]).map(x=>{ SS.nomes[x.id]=x.nome||x.id; return x.id; }); }catch(e){}
  watchAll();
}
function wanted(){
  const ids=new Set(mineIds.concat(joinedIds));
  try{ (readIdx()||[]).forEach(c=>{ if(c.camp&&c.camp.id){ ids.add(c.camp.id); SS.nomes[c.camp.id]=SS.nomes[c.camp.id]||c.camp.nome; } }); }catch(e){}
  const J=window.campMinhas&&campMinhas(); if(J) J.forEach(x=>{ ids.add(x.id); SS.nomes[x.id]=x.nome||SS.nomes[x.id]; });
  const mc=mapCode(); if(mc){ ids.add(mc); if(M().nome) SS.nomes[mc]=M().nome; }
  return [...ids].filter(c=>/^[A-Z0-9]{6}$/.test(c)).sort();
}
function watchAll(){
  if(!online()){ stopAll(); return; }
  const want=wanted(), key=want.join(","); if(key===SS.watchKey) return; SS.watchKey=key;
  for(const c in SS.un) if(!want.includes(c)){ try{ SS.un[c](); }catch(e){} delete SS.un[c]; delete SS.on[c]; }
  want.forEach(c=>{ if(SS.un[c]) return;
    SS.un[c]=AUTH.db.doc(path(c)).onSnapshot(s=>{ const was=ativa(c); SS.on[c]=s.exists?s.data()||{}:null; if(was!==ativa(c)){ if(!ativa(c)) delete SS.dismiss[c]; paint(); } else paintBar(); },()=>{ SS.on[c]=null; });
  });
}
function stopAll(){ for(const c in SS.un){ try{ SS.un[c](); }catch(e){} } SS.un={}; SS.on={}; SS.watchKey=""; stopFichas(); }

/* ---------- ligar e desligar ---------- */
window.ssStart=async function(c){
  c=c||mapCode(); if(!c||!online()) return;
  try{ await AUTH.db.doc(path(c)).set({ativa:true,inicio:Date.now(),por:AUTH.name||"Mestre",em:Date.now()}); SS.on[c]={ativa:true,inicio:Date.now()};
    if(mapCode()!==c&&window.mpOpen) mpOpen(c); else paint(); toast("Sessão iniciada. Os jogadores veem o aviso para entrar."); }
  catch(e){ toast(e&&e.code==="invalid_argument"?"Só o mestre inicia a sessão (ou as regras do Firebase ainda não foram atualizadas)":"Não consegui iniciar a sessão"); }
};
window.ssEnd=function(c){
  c=c||mapCode(); if(!c) return;
  ask("Encerrar a sessão? O mapa, as rolagens e as fichas continuam na campanha.","Encerrar sessão",async()=>{
    try{ await AUTH.db.doc(path(c)).set({ativa:false,fim:Date.now(),inicio:(SS.on[c]&&SS.on[c].inicio)||null,por:AUTH.name||"Mestre",em:Date.now()}); SS.on[c]={ativa:false}; paint(); toast("Sessão encerrada"); }
    catch(e){ toast("Não consegui encerrar a sessão"); }
  });
};
window.ssEnter=function(c){ SS.dismiss[c]=true; if(window.mpOpen) mpOpen(c); };
window.ssHide=function(c){ SS.dismiss[c]=true; paintBar(); };
window.ssTab=function(t){ SS.tab=t; paintLeft(); };

/* ---------- faixa "sessão em andamento" (fora da tela da sessão) ---------- */
function paintBar(){
  let bar=$("ss_bar");
  if(!bar){ bar=document.createElement("div"); bar.id="ss_bar"; bar.className="hide"; bar.setAttribute("role","status"); const h=document.querySelector("header"); (h&&h.parentNode?h.parentNode:document.body).insertBefore(bar,h?h.nextSibling:document.body.firstChild); }
  const mc=mapCode();
  const L=AUTH.in&&UI.screen!=="login"?Object.keys(SS.on).filter(c=>ativa(c)&&c!==mc&&!SS.dismiss[c]):[];
  if(!L.length){ bar.className="hide"; bar.innerHTML=""; return; }
  bar.className="";
  bar.innerHTML=L.map(c=>{ const gm=mineIds.includes(c);
    return `<div class="ss-bar-it"><span class="ss-dot"></span><span><b>Sessão em andamento</b> · ${esc(SS.nomes[c]||c)}${gm?" (você é o mestre)":""}${SS.on[c].inicio?" · desde "+esc(hm(SS.on[c].inicio)):""}</span><span class="sp"></span><button class="primary" onclick="ssEnter('${esc(c)}')">Entrar na sessão</button><button onclick="ssHide('${esc(c)}')" aria-label="Esconder aviso">×</button></div>`; }).join("");
}

/* ---------- tela da sessão (sobre a tela do mapa) ---------- */
function stopFichas(){ if(SS.unF){ try{ SS.unF(); }catch(e){} SS.unF=null; } SS.fichas=null; SS.fCode=null; }
function subFichas(c){
  if(SS.fCode===c) return; stopFichas(); SS.fCode=c;
  SS.unF=AUTH.db.collection("campanhas/"+c+"/fichas").onSnapshot(s=>{ if(SS.fCode!==c) return;
    SS.fichas=s.docs.map(d=>({id:d.id,d:d.data()||{}})).sort((a,b)=>String(a.d.nome||"").localeCompare(String(b.d.nome||""))); if(SS.tab==="grupo") paintLeft(); },()=>{ SS.fichas=[]; paintLeft(); });
}
function loadNotes(c){
  if(c in SS.notes) return; SS.notes[c]=null;
  AUTH.db.doc(notasPath(c)).get().then(s=>{ SS.notes[c]=(s.exists&&(s.data()||{}).txt)||""; if(SS.tab==="notas") paintLeft(); }).catch(()=>{ SS.notes[c]=""; paintLeft(); });
}
window.ssNote=function(v){ const c=mapCode(); if(!c) return; SS.notes[c]=v; clearTimeout(SS.noteT); const st=$("ss_nst"); if(st) st.textContent="…";
  SS.noteT=setTimeout(()=>{ AUTH.db.doc(notasPath(c)).set({txt:String(v).slice(0,20000),em:Date.now()}).then(()=>{ const e=$("ss_nst"); if(e) e.textContent="Salvo."; }).catch(()=>{ const e=$("ss_nst"); if(e) e.textContent="Não consegui salvar"; }); },700); };
const TABS=[["grupo","Grupo"],["notas","Notas"],["npcs","NPCs"],["historia","História"]];
function leftHtml(c){
  const t=SS.tab;
  let h=`<div class="ss-tabs" role="tablist">${TABS.map(([k,n])=>`<button role="tab" aria-selected="${k===t}" class="${k===t?"on":""}" onclick="ssTab('${k}')">${n}</button>`).join("")}</div><div class="ss-pane">`;
  if(t==="grupo"){
    const F=SS.fichas;
    h+=F===null?`<p class="small"><span class="spin"></span>Carregando…</p>`:!F.length?`<p class="small">Nenhum personagem na campanha ainda.</p>`
      :F.map(p=>{ const d=p.d, st=d.ficha?stats(d.ficha):null, pct=st&&st.mx?Math.max(0,Math.min(100,Math.round(100*st.hp/st.mx))):0;
        return `<div class="ss-pc"><div class="t">${esc(d.nome||"Sem nome")}</div><div class="small">${esc(d.desc||"")} · ${esc(d.donoNome||"")}</div>
        ${st?`<div class="ss-hp" title="PV ${esc(st.hp)} de ${esc(st.mx)}"><i style="width:${pct}%" class="${pct<=25?"low":pct<=50?"mid":""}"></i></div><div class="st"><span>PV <b>${esc(st.hp)}/${esc(st.mx)}</b></span><span>CA <b>${esc(st.ac)}</b></span><span>Nv <b>${esc(st.lv)}</b></span></div>`:""}
        ${window.gmOpen?`<button onclick="ssSheet('${esc(c)}','${esc(p.id)}')">Abrir ficha</button>`:""}</div>`; }).join("");
  } else if(t==="notas"){
    const v=SS.notes[c];
    h+=v===null||v===undefined?`<p class="small"><span class="spin"></span>Carregando…</p>`
      :`<textarea id="ss_notes" aria-label="Notas da sessão" placeholder="Lembretes do mestre para esta sessão: ganchos, nomes, o que os jogadores combinaram…" oninput="ssNote(this.value)">${esc(v)}</textarea><div class="small"><span id="ss_nst"></span> Só você vê estas notas.</div>`;
  } else {
    h+=`<p class="small">${t==="npcs"?"Quadro de NPCs com retrato, descrição e notas secretas, e o botão para mostrar aos jogadores no centro.":"Momentos da história: o roteiro da sessão em passos, marcados conforme a mesa avança."}</p><p class="small"><i>Chega no próximo passo.</i></p>`;
  }
  return h+"</div>";
}
/* abre a ficha do jogador pelo caminho de sempre (Campanhas > campanha > Abrir ficha), esperando as listas chegarem */
window.ssSheet=function(c,fid){ if(!window.campOpen) return; goto("camp"); let n=0;
  const tenta=()=>{ const b=document.querySelector(`#campScreen [onclick="gmOpen('${fid}')"]`); if(b){ b.click(); return; }
    if(!document.querySelector("#campScreen [data-uid]")) campOpen(c); if(++n<40) setTimeout(tenta,150); else toast("Não consegui abrir a ficha agora"); };
  setTimeout(tenta,50); };
function paintLeft(){
  const el=$("ss_left"); if(!el) return; const c=mapCode(); if(!c) return;
  const ae=document.activeElement; if(ae&&ae.id==="ss_notes"&&el.contains(ae)) return;   // não apaga o que o mestre está digitando
  el.innerHTML=`<h2>Só o mestre vê</h2>`+leftHtml(c);
}
function paint(){
  watchAll(); paintBar();
  const scr=$("mapScreen"); if(!scr) return;
  const wrap=scr.querySelector(".menu-wrap"), c=mapCode(), on=ativa(c), gm=!!(c&&M().gm);
  scr.classList.toggle("ss-on",on); document.body.classList.toggle("ss-sessao",on&&UI.screen==="map");
  if(on&&UI.screen==="map"){ $("hdrName").textContent="Sessão"; $("hdrSub").textContent=M().nome||""; }
  // faixa da sessão no topo da tela do mapa
  let top=$("ss_top");
  if(c&&(on||gm)){
    if(!top){ top=document.createElement("div"); top.id="ss_top"; wrap.insertBefore(top,$("mp_body")); }
    top.className=on?"on":"";
    top.innerHTML=on?`<span class="ss-dot"></span><b>Sessão em andamento</b><span class="small">· no centro, o escudo: o que o mestre e os jogadores veem juntos</span><span class="small">${SS.on[c].inicio?"desde "+esc(hm(SS.on[c].inicio)):""}${gm?"":" · mestre: "+esc(M().mestreNome||"")}</span><span class="sp"></span>${gm?`<button class="danger" onclick="ssEnd()">Encerrar sessão</button>`:""}`
      :`<span>Pronto para jogar?</span><span class="small">Ao iniciar, os jogadores da campanha recebem o aviso para entrar e a tela vira o escudo do mestre.</span><span class="sp"></span><button class="primary" onclick="ssStart()">▶ Iniciar sessão</button>`;
  } else if(top) top.remove();
  // coluna da esquerda (só o mestre)
  let left=$("ss_left");
  if(on&&gm){
    if(!left){ left=document.createElement("aside"); left.id="ss_left"; left.setAttribute("aria-label","Abas do mestre"); wrap.insertBefore(left,$("mp_body")); }
    subFichas(c); loadNotes(c); paintLeft();
  } else { if(left) left.remove(); if(!on) stopFichas(); }
  wrap.classList.toggle("ss-grid",on&&gm);
}

/* botão na tela da campanha (mestre) */
function campBtn(){
  const cp=$("cp_body"); if(!cp) return; const code=cp.querySelector(".cp-box .row .cp-code"); if(!code) { return; }
  const c=code.textContent.trim(), row=code.closest(".row"); let b=$("ss_cpbtn");
  if(b&&b.dataset.c===c&&b.dataset.on===String(ativa(c))) return;
  if(b) b.remove();
  b=document.createElement("button"); b.id="ss_cpbtn"; b.dataset.c=c; b.dataset.on=String(ativa(c)); b.className="primary";
  b.textContent=ativa(c)?"● Voltar à sessão":"▶ Iniciar sessão"; b.onclick=()=>ativa(c)?ssEnter(c):ssStart(c);
  const sp=row.querySelector(".sp"); row.insertBefore(b,sp||null);
}

const _ra=renderAll;
renderAll=function(){ const r=_ra.apply(this,arguments); try{ if(AUTH.in) loadLists(); paint(); campBtn(); }catch(e){ console.error("sessao",e); } return r; };
const _lo=logout;
logout=function(){ stopAll(); mineIds=[]; joinedIds=[]; loadedLists=false; SS.notes={}; SS.dismiss={}; const r=_lo.apply(this,arguments); try{ paint(); }catch(e){} return r; };
let raf=0;
new MutationObserver(()=>{ if(raf) return; raf=requestAnimationFrame(()=>{ raf=0; try{
  if(UI.screen==="map"){ const c=mapCode(), w=$("mapScreen"); const need=c&&(ativa(c)||M().gm);
    if((need&&!$("ss_top"))||(!need&&$("ss_top"))||(ativa(c)&&M().gm&&!$("ss_left"))||(w&&w.classList.contains("ss-on")!==ativa(c))) paint(); else watchAll(); }
  if(UI.screen==="camp") campBtn();
}catch(e){} }); }).observe(document.body,{childList:true,subtree:true});
})();
