/* ===== MODO MESTRE (mestre): campanhas, fichas compartilhadas e edição pelo mestre =====
   Dados compartilhados (todos com acesso de Colaborador leem e escrevem; quem é mestre é checado aqui na página):
     campanhas/<CODIGO>                 {nome, mestre:<id>, mestreNome, criada}
     campanhas/<CODIGO>/fichas/<id>~<cid> {dono, donoNome, cid, nome, desc, ficha, tab, porNome, em}
   Uma ficha ligada a campanha guarda S.camp={id,nome,mestre}; S._ts é um relógio (max(_ts+1, agora)) para decidir a versão mais nova.
   Bloco independente: envolve (wrap) save, pushCloud, loadFrom, touchIdx, renderChars, goto, logout e renderAll. */
(function(){
const G={tab:"t"+Math.random().toString(36).slice(2,10),lastBody:null,campBody:null,seen:{},q:{},watchPath:null,unsub:null,pending:null,
  view:null,mine:null,unsubMine:null,players:null,unsubPlayers:null,prev:null};
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const bodyOf=o=>JSON.stringify(o,(k,v)=>(k==="_ts"||k==="mode")?undefined:v);
const clean=o=>JSON.parse(JSON.stringify(o));
const fichaPath=(camp,uid,cid)=>"campanhas/"+camp+"/fichas/"+uid+"~"+(cid||"ragnar");
const myPath=()=>(S&&S.camp&&AUTH.id&&UI.cid&&UI.cid!=="__gm")?fichaPath(S.camp.id,AUTH.id,UI.cid):null;
const online=()=>!!(AUTH.in&&AUTH.db&&AUTH.id);
const hm=t=>t?new Date(t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"";
function bump(){ S._ts=Math.max((+S._ts||0)+1,Date.now()); }
function stats(f){ try{ return calc(Object.assign(structuredClone(DEFAULT),f),()=>{ const mx=hpMax(); return {mx,hp:S.hp==null?mx:S.hp,ac:ac(),lv:LEVEL}; }); }catch(e){ return null; } }
/* uma escrita por vez em cada documento */
function enqueue(path,fn){ const p=(G.q[path]||Promise.resolve()).then(fn,fn); G.q[path]=p.catch(()=>{}); return p; }
function writeShared(path,base,porNome){
  const doc=Object.assign({},base,{nome:S.name||"Sem nome",desc:descOf(S),ficha:clean(S),tab:G.tab,porNome,em:Date.now()});
  return enqueue(path,()=>AUTH.db.doc(path).set(doc));
}

/* ---------- salvamento ---------- */
async function pushCamp(force){
  const p=myPath(); if(!p||!online()||UI.gm) return;
  if(!force&&!(p in G.seen)) return;                       // ainda não lemos a versão da campanha
  if(!force&&(+S._ts||0)<(G.seen[p]||0)) return;           // a campanha tem versão mais nova esperando
  const b=bodyOf(S); if(!force&&b===G.campBody) return; G.campBody=b;
  try{ await writeShared(p,{dono:AUTH.id,donoNome:AUTH.name||"Jogador",cid:UI.cid||"ragnar"},AUTH.name||"Jogador"); }
  catch(e){ G.campBody=null; toast("Não consegui salvar a ficha na campanha"); }
}
async function pushGM(){
  const g=UI.gm; if(!g||!online()) return;
  if((+S._ts||0)<(G.seen[g.path]||0)) return;
  const b=bodyOf(S); if(b===G.campBody) return; G.campBody=b;
  try{ await writeShared(g.path,{dono:g.dono,donoNome:g.donoNome,cid:g.cid},(AUTH.name||"Mestre")+" (mestre)"); }
  catch(e){ G.campBody=null; toast("Não consegui salvar a ficha do jogador"); }
}
const _save=save;
save=function(){
  const b=bodyOf(S); if(b!==G.lastBody){ G.lastBody=b; bump(); }
  if(UI.gm){ clearTimeout(AUTH.t); AUTH.t=setTimeout(()=>{ AUTH.t=null; pushGM(); },700); return; }
  return _save.apply(this,arguments);
};
const _push=pushCloud;
pushCloud=function(){
  if(UI.gm){ AUTH.t=null; pushGM(); return; }
  const r=_push.apply(this,arguments); pushCamp(); return r;
};
const _lf=loadFrom;
loadFrom=function(){ const r=_lf.apply(this,arguments); G.lastBody=bodyOf(S); G.campBody=null; return r; };

/* ---------- escuta ao vivo da ficha compartilhada ---------- */
function editing(){ const a=document.activeElement; return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.closest("#editMode,#useMode,#wzModal,.modal-bg")); }
function applyRemote(d){
  const mode=S.mode; loadFrom(d.ficha); S.mode=mode;
  G.campBody=bodyOf(S); renderAll();
  toast(`Ficha atualizada por ${d.porNome||"outra pessoa"}`);
}
function watch(){
  const want=UI.gm?UI.gm.path:(UI.screen==="sheet"&&online()?myPath():null);
  if(want===G.watchPath) return;
  if(G.unsub){ try{ G.unsub(); }catch(e){} G.unsub=null; }
  G.watchPath=want; G.pending=null; if(!want) return;
  const path=want;
  G.unsub=AUTH.db.doc(path).onSnapshot(snap=>{
    if(G.watchPath!==path) return;
    if(!snap.exists){
      if(snap.metadata&&snap.metadata.fromCache) return;
      if(UI.gm&&UI.gm.path===path){ toast("Esta ficha saiu da campanha"); gmExit("camp"); }
      else if(S.camp&&myPath()===path){ const n=S.camp.nome; S.camp=null; save(); touchIdx(); renderAll(); toast(`${S.name||"O personagem"} não está mais na campanha ${n}`); }
      return;
    }
    const d=snap.data()||{}, f=d.ficha; if(!f) return;
    if(d.tab===G.tab){ if(!(path in G.seen)) G.seen[path]=0; return; }
    const ts=+f._ts||0; G.seen[path]=Math.max(G.seen[path]||0,ts);
    if(ts<=(+S._ts||0)){ if(bodyOf(f)===bodyOf(S)) G.campBody=bodyOf(S); else if(!UI.gm) pushCamp(); return; }
    if(editing()){ G.pending={path,d}; return; }
    applyRemote(d);
  },()=>{ if(G.watchPath===path){ G.watchPath=null; G.unsub=null; } });
}
document.addEventListener("focusout",()=>setTimeout(()=>{
  const p=G.pending; if(!p||editing()) return; G.pending=null;
  if(p.path===G.watchPath&&(+p.d.ficha._ts||0)>(+S._ts||0)) applyRemote(p.d);
},0));

/* ---------- mestre abrindo a ficha de um jogador ---------- */
async function gmOpen(docId){
  const v=G.view, row=(G.players||[]).find(x=>x.id===docId); if(!v||!row||!row.d.ficha) return;
  if(AUTH.t){ clearTimeout(AUTH.t); pushCloud(); }
  if(!UI.gm) G.prev={cid:UI.cid||"ragnar"};
  const path="campanhas/"+v.id+"/fichas/"+docId, d=row.d;
  UI.gm={path,camp:v.id,campNome:v.nome,dono:d.dono,donoNome:d.donoNome,cid:d.cid};
  UI.cid="__gm"; loadFrom(d.ficha); S.mode=S.mode||"use";
  G.seen[path]=+d.ficha._ts||0; G.campBody=bodyOf(S);
  UI.screen="sheet"; renderAll(); window.scrollTo(0,0);
}
async function gmExit(to){
  if(!UI.gm) return;
  if(AUTH.t){ clearTimeout(AUTH.t); AUTH.t=null; await pushGM(); }
  UI.gm=null; const c=(G.prev&&G.prev.cid)||"ragnar"; G.prev=null;
  try{ await loadChar(c); }catch(e){ UI.cid=c; }
  _goto(to||"camp");
}
const _goto=goto;
goto=function(sc){
  if(UI.gm&&sc!=="sheet"){ gmExit(sc==="chars"?"camp":sc); return; }
  return _goto.apply(this,arguments);
};
const _lo=logout;
logout=function(){
  if(UI.gm){ if(AUTH.t){ clearTimeout(AUTH.t); AUTH.t=null; pushGM(); } UI.gm=null; G.prev=null; UI.cid="ragnar";
    try{ loadFrom(JSON.parse(localStorage.getItem(KEY)||"{}")); }catch(e){ loadFrom({}); } }
  stopLists(); return _lo.apply(this,arguments);
};

/* ---------- índice de personagens: guarda a campanha de cada um ---------- */
const _ti=touchIdx;
touchIdx=function(){
  const r=_ti.apply(this,arguments); if(UI.gm||UI.cid==="__gm") return r;
  const e=readIdx().find(x=>x.id===(UI.cid||"ragnar")); if(!e) return r;
  const c=S.camp?{id:S.camp.id,nome:S.camp.nome}:null;
  if(JSON.stringify(e.camp||null)!==JSON.stringify(c)){ e.camp=c; writeIdx(); }
  return r;
};
const _rc=renderChars;
renderChars=function(){
  const r=_rc.apply(this,arguments);
  const cards=$("mc_grid").querySelectorAll(".wz-char");
  CH.list.forEach((c,i)=>{ if(c.camp&&cards[i]){ const s=document.createElement("div"); s.className="cp-badge"; s.textContent="🏰 "+c.camp.nome; cards[i].appendChild(s); } });
  return r;
};

/* ---------- tela de campanhas ---------- */
function ensureDom(){
  if($("campScreen")) return;
  const sec=document.createElement("section"); sec.id="campScreen"; sec.className="hide";
  sec.innerHTML=`<div class="menu-wrap"><button class="back" onclick="campBack()">← Voltar</button><div id="cp_body"></div></div>`;
  const ref=$("editMode"); ref.parentNode.insertBefore(sec,ref);
  const bn=document.createElement("div"); bn.id="campBanner"; bn.className="hide"; ref.parentNode.insertBefore(bn,ref);
  const grid=document.querySelector("#menuScreen .menu-grid");
  if(grid&&!$("mc_camp")){ const b=document.createElement("button"); b.id="mc_camp"; b.className="menu-card"; b.onclick=()=>goto("camp");
    b.innerHTML=`<div class="ic">🏰</div><div class="t">Campanhas</div><div class="d">Modo mestre: crie campanhas, veja e altere as fichas dos jogadores. Ou entre numa campanha com seu personagem.</div>`;
    grid.appendChild(b); }
}
function stopLists(){
  if(G.unsubMine){ try{G.unsubMine();}catch(e){} G.unsubMine=null; } G.mine=null;
  if(G.unsubPlayers){ try{G.unsubPlayers();}catch(e){} G.unsubPlayers=null; } G.players=null;
}
function listMine(){
  if(G.unsubMine||!online()) return;
  const t=setTimeout(()=>{ if(G.mine===null){ G.mineSlow=true; paintCamp(); } },10000);
  G.unsubMine=AUTH.db.collection("campanhas").where("mestre","==",AUTH.id).onSnapshot(s=>{
    clearTimeout(t); G.mineSlow=false;
    G.mine=s.docs.map(x=>({id:x.id,d:x.data()||{}})).sort((a,b)=>(b.d.criada||0)-(a.d.criada||0)); paintCamp();
  },()=>{ clearTimeout(t); G.unsubMine=null; G.mine=[]; paintCamp(); });
}
function listPlayers(){
  if(G.unsubPlayers){ try{G.unsubPlayers();}catch(e){} } G.players=null;
  const id=G.view&&G.view.id; if(!id) return;
  G.unsubPlayers=AUTH.db.collection("campanhas/"+id+"/fichas").onSnapshot(s=>{
    if(!G.view||G.view.id!==id) return;
    G.players=s.docs.map(x=>({id:x.id,d:x.data()||{}})).sort((a,b)=>String(a.d.nome||"").localeCompare(String(b.d.nome||""))); paintCamp();
  },()=>{ G.players=[]; paintCamp(); });
}
function paintCamp(){
  if(UI.screen!=="camp") return; const box=$("cp_body"); if(!box) return;
  if(!online()){ box.innerHTML=`<h1>Campanhas</h1><div class="note">As campanhas ficam na conta. Entre com a sua conta do Claude (não no modo "neste aparelho") para criar ou entrar numa campanha.</div>`; return; }
  const ae=document.activeElement, keep=ae&&ae.id&&ae.id.startsWith("cp_")?{id:ae.id,v:ae.value}:null;
  const kv={}; ["cp_code","cp_newname","cp_char"].forEach(i=>{ const e=$(i); if(e) kv[i]=e.value; });
  box.innerHTML=G.view?campView():campHome();
  Object.keys(kv).forEach(i=>{ const e=$(i); if(e&&kv[i]!=null&&(e.tagName!=="SELECT"||[...e.options].some(o=>o.value===kv[i]))) e.value=kv[i]; });
  if(keep){ const e=$(keep.id); if(e){ e.focus(); } }
}
function campHome(){
  const chars=readIdx();
  const inCamp=chars.filter(c=>c.camp);
  const mine=G.mine;
  return `<h1>🏰 Campanhas</h1><div class="sub">Crie uma campanha como mestre, ou entre numa com o código que o mestre passar</div>
  <div class="cp-box"><h2>Entrar numa campanha</h2>
    <div class="row"><label>Código <input id="cp_code" maxlength="6" placeholder="ex.: K7P2QX" style="width:120px;text-transform:uppercase;letter-spacing:.1em" onkeydown="if(event.key==='Enter')campJoin()"></label>
    <label>Personagem <select id="cp_char">${chars.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}${c.camp?" (já em "+esc(c.camp.nome)+")":""}</option>`).join("")}</select></label>
    <button class="primary" onclick="campJoin()">Entrar com este personagem</button></div>
    <p class="small">O mestre da campanha passa a ver esta ficha e pode alterá-la. Cada personagem fica em uma campanha por vez.</p>
    ${inCamp.length?`<div class="cp-grid">${inCamp.map(c=>`<div class="cp-card click" onclick="openChar('${esc(c.id)}')"><div class="t">${esc(c.name)}</div><div class="d">${esc(c.desc||"")}</div><span class="cp-badge">🏰 ${esc(c.camp.nome)}</span></div>`).join("")}</div>`:""}
  </div>
  <div class="cp-box"><h2>Campanhas que eu mestro</h2>
    <div class="row"><input id="cp_newname" placeholder="Nome da nova campanha" style="flex:1;min-width:200px" onkeydown="if(event.key==='Enter')campCreate()"><button class="primary" onclick="campCreate()">Criar campanha</button></div>
    ${mine===null?`<p class="small">${G.mineSlow?"Não consegui carregar as campanhas ainda. Verifique a conexão.":'<span class="spin"></span>Carregando…'}</p>`
      :mine.length?`<div class="cp-grid">${mine.map(c=>`<div class="cp-card click" onclick="campOpen('${esc(c.id)}')"><div class="t">${esc(c.d.nome||"Campanha")}</div><div class="d">Código <span class="cp-code" style="font-size:14px">${esc(c.id)}</span></div><div class="d">Criada em ${esc(hm(c.d.criada))}</div></div>`).join("")}</div>`
      :`<p class="small">Você ainda não mestra nenhuma campanha.</p>`}
  </div>`;
}
function campView(){
  const v=G.view, ps=G.players;
  return `<h1>🏰 ${esc(v.nome)}</h1><div class="sub">Você é o mestre desta campanha</div>
  <div class="cp-box"><div class="row"><span>Código para os jogadores:</span><span class="cp-code">${esc(v.id)}</span><button onclick="campCopy()">Copiar</button><span class="sp" style="flex:1"></span><button onclick="campRename()">Renomear</button><button class="danger" onclick="campDelete()">Apagar campanha</button></div>
  <p class="small">Cada jogador abre Campanhas, digita o código e escolhe o personagem. As fichas aparecem aqui ao vivo, e o que você mudar vai direto para a ficha do jogador.</p></div>
  <div class="cp-box"><h2>Personagens</h2>
  ${ps===null?`<p class="small"><span class="spin"></span>Carregando…</p>`:!ps.length?`<p class="small">Nenhum personagem entrou ainda. Passe o código <b>${esc(v.id)}</b> para os jogadores.</p>`
   :`<div class="cp-grid">${ps.map(p=>{ const d=p.d, st=d.ficha?stats(d.ficha):null;
     return `<div class="cp-card"><div class="t">${esc(d.nome||"Sem nome")}</div><div class="d">${esc(d.desc||"")}</div><div class="d">Jogador: ${esc(d.donoNome||"?")}</div>
     ${st?`<div class="st"><span>PV <b>${esc(st.hp)}/${esc(st.mx)}</b></span><span>CA <b>${esc(st.ac)}</b></span><span>Nível <b>${esc(st.lv)}</b></span></div>`:""}
     <div class="small">Última alteração: ${esc(d.porNome||"?")}, ${esc(hm(d.em))}</div>
     <div class="row" style="margin-top:8px"><button class="primary" onclick="gmOpen('${esc(p.id)}')">Abrir ficha</button><button onclick="campKick('${esc(p.id)}')">Tirar da campanha</button></div></div>`; }).join("")}</div>`}
  </div>${window.hoGmBox?hoGmBox(v):""}`;
}
window.campBack=function(){ if(G.view){ G.view=null; if(G.unsubPlayers){ try{G.unsubPlayers();}catch(e){} G.unsubPlayers=null; } G.players=null; paintCamp(); window.scrollTo(0,0); } else goto("menu"); };
window.campOpen=function(id){ const c=(G.mine||[]).find(x=>x.id===id); if(!c) return; G.view={id,nome:c.d.nome||"Campanha"}; listPlayers(); paintCamp(); window.scrollTo(0,0); };
window.campCopy=async function(){ try{ await navigator.clipboard.writeText(G.view.id); toast("Código copiado"); }catch(e){ toast("Código: "+G.view.id); } };
function newCode(){ const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s=""; for(let i=0;i<6;i++) s+=A[Math.floor(Math.random()*A.length)]; return s; }
window.campCreate=async function(){
  const e=$("cp_newname"), nome=(e&&e.value||"").trim(); if(!nome){ toast("Dê um nome para a campanha"); if(e) e.focus(); return; }
  if(!online()) return;
  try{
    let code=null;
    for(let i=0;i<5&&!code;i++){ const c=newCode(), r=AUTH.db.doc("campanhas/"+c);
      const a=await r.acquire({holder:G.tab,ttlMs:5000}); if(!a.acquired) continue;
      const s=await r.get(); if(!s.exists||!(s.data()||{}).nome) code=c; }
    if(!code){ toast("Não consegui criar agora. Tente de novo."); return; }
    await AUTH.db.doc("campanhas/"+code).set({nome:nome.slice(0,80),mestre:AUTH.id,mestreNome:AUTH.name||"Mestre",criada:Date.now()});
    e.value=""; G.view={id:code,nome}; listPlayers(); paintCamp(); toast(`Campanha criada. Código ${code}`);
  }catch(err){ toast(err&&err.code==="invalid_argument"?"Sua conta não tem permissão para gravar nesta página":"Não consegui criar a campanha"); }
};
window.campRename=function(){
  const v=G.view; const box=$("cp_body"); if(!box) return;
  const row=box.querySelector(".cp-box .row");
  row.innerHTML=`<input id="cp_rn" value="${esc(v.nome)}" style="flex:1;min-width:200px"><button class="primary" id="cp_rn_ok">Salvar nome</button><button onclick="paintCampPub()">Cancelar</button>`;
  const inp=$("cp_rn"); inp.focus(); inp.select();
  const go=async()=>{ const nome=inp.value.trim(); if(!nome) return; try{ await AUTH.db.doc("campanhas/"+v.id).update({nome:nome.slice(0,80)}); v.nome=nome; toast("Nome salvo"); }catch(e){ toast("Não consegui renomear"); } paintCamp(); };
  $("cp_rn_ok").onclick=go; inp.onkeydown=ev=>{ if(ev.key==="Enter") go(); if(ev.key==="Escape") paintCamp(); };
};
window.paintCampPub=paintCamp;
window.campKick=function(docId){
  const p=(G.players||[]).find(x=>x.id===docId); if(!p) return;
  ask(`Tirar ${p.d.nome||"este personagem"} da campanha? A ficha continua com o jogador, só deixa de aparecer aqui.`,"Tirar da campanha",async()=>{
    try{ await AUTH.db.doc("campanhas/"+G.view.id+"/fichas/"+docId).delete(); toast("Personagem retirado"); }catch(e){ toast("Não consegui retirar"); }
  });
};
window.campDelete=function(){
  const v=G.view;
  ask(`Apagar a campanha ${v.nome}? Os personagens saem dela, mas as fichas continuam com os jogadores. Isso não pode ser desfeito.`,"Apagar campanha",async()=>{
    try{
      const s=await AUTH.db.collection("campanhas/"+v.id+"/fichas").get();
      for(const d of s.docs) await AUTH.db.doc("campanhas/"+v.id+"/fichas/"+d.id).delete();
      await AUTH.db.doc("campanhas/"+v.id).delete();
      campBack(); toast("Campanha apagada");
    }catch(e){ toast("Não consegui apagar a campanha"); }
  });
};
window.campJoin=async function(){
  const code=(($("cp_code")||{}).value||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,""), cid=($("cp_char")||{}).value;
  if(code.length!==6){ toast("O código tem 6 letras e números"); return; }
  if(!cid||!online()) return;
  try{
    const s=await AUTH.db.doc("campanhas/"+code).get(); const c=s.exists?s.data():null;
    if(!c||!c.nome){ toast("Não achei campanha com esse código"); return; }
    if(cid!==UI.cid) await loadChar(cid);
    if(S.camp&&S.camp.id===code){ toast(`${S.name} já está nessa campanha`); return; }
    if(S.camp&&S.camp.id!==code){ try{ await AUTH.db.doc(myPath()).delete(); }catch(e){} }
    S.camp={id:code,nome:c.nome,mestre:c.mestreNome||""}; save();
    await pushCamp(true); G.seen[myPath()]=+S._ts||0;
    touchIdx(); if($("cp_code")) $("cp_code").value=""; paintCamp();
    toast(`${S.name||"Personagem"} entrou na campanha ${c.nome}`);
  }catch(e){ toast(e&&e.code==="invalid_argument"?"Sua conta não tem permissão para gravar nesta página":"Não consegui entrar na campanha"); }
};
window.campLeave=function(){
  if(!S.camp) return; const n=S.camp.nome, p=myPath();
  ask(`Tirar ${S.name||"este personagem"} da campanha ${n}? O mestre deixa de ver a ficha.`,"Sair da campanha",async()=>{
    S.camp=null; save(); touchIdx(); renderAll();
    try{ await AUTH.db.doc(p).delete(); }catch(e){}
    toast(`Saiu da campanha ${n}`);
  });
};
window.gmOpen=gmOpen;
window.gmBack=()=>gmExit("camp");

/* ---------- faixa na ficha ---------- */
function paintBanner(){
  const bn=$("campBanner"); if(!bn) return;
  const sheet=UI.screen==="sheet";
  if(sheet&&UI.gm){
    bn.className="gm"; bn.innerHTML=`<span>🎲 <b>Modo mestre</b> · ${esc(UI.gm.campNome)} · ficha de <b>${esc(UI.gm.donoNome||"jogador")}</b>. O que você mudar vai direto para a ficha do jogador.</span><span class="sp"></span><button onclick="gmBack()">← Voltar à campanha</button>`;
  } else if(sheet&&S.camp){
    bn.className="pl"; bn.innerHTML=`<span>🏰 Na campanha <b>${esc(S.camp.nome)}</b>${S.camp.mestre?` (mestre: ${esc(S.camp.mestre)})`:""}. O mestre vê e pode alterar esta ficha.</span><span class="sp"></span>${window.hoPlBtn?hoPlBtn(S.camp.id):""}<button onclick="campLeave()">Sair da campanha</button>`;
  } else bn.className="hide";
}
const _ra=renderAll;
renderAll=function(){
  ensureDom();
  const camp=UI.screen==="camp";
  if(camp&&!AUTH.in) UI.screen="login";
  let r;
  if(UI.screen==="camp"){
    UI.screen="chars"; try{ r=_ra.apply(this,arguments); } finally{ UI.screen="camp"; }
    $("charsScreen").classList.add("hide"); $("campScreen").classList.remove("hide");
    $("hdrName").textContent="Campanhas"; $("hdrSub").textContent="Modo mestre"; $("btnMenu").textContent="☰ Menu";
    listMine(); paintCamp();
  } else {
    r=_ra.apply(this,arguments);
    $("campScreen").classList.add("hide");
    if(UI.screen==="sheet"&&UI.gm){ $("btnMenu").textContent="← Campanha"; $("hdrSub").textContent=`Modo mestre · ficha de ${UI.gm.donoNome||"jogador"}`; }
  }
  paintBanner();
  try{ watch(); }catch(e){ console.error("mestre",e); }
  return r;
};
ensureDom();
})();
