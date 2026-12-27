/* ===== MODO MESTRE (mestre): campanhas, fichas compartilhadas e edição pelo mestre =====
   Dados compartilhados (todos com acesso de Colaborador leem e escrevem; quem é mestre é checado aqui na página):
     campanhas/<CODIGO>                 {nome, mestre:<id>, mestreNome, criada}
     campanhas/<CODIGO>/fichas/<id>~<cid> {dono, donoNome, cid, nome, desc, ficha, tab, porNome, em}
     campanhas/<CODIGO>/membros/<id>      {uid, nome, papel:"jogador", entrou}  contas de jogadores (o mestre é campanhas/<CODIGO>.mestre)
     data/users/<id>/_campanhas           {list:[{id, nome, mestreNome, entrou}]}  campanhas em que a conta joga
   Campanha com v:2 já usa membros (no Firebase só membros e o mestre leem o que tem dentro); as antigas migram sozinhas.
   Uma ficha ligada a campanha guarda S.camp={id,nome,mestre}; S._ts é um relógio (max(_ts+1, agora)) para decidir a versão mais nova.
   Bloco independente: envolve (wrap) save, pushCloud, loadFrom, touchIdx, renderChars, goto, logout e renderAll. */
(function(){
const G={tab:"t"+Math.random().toString(36).slice(2,10),lastBody:null,campBody:null,seen:{},q:{},watchPath:null,unsub:null,pending:null,
  view:null,mine:null,unsubMine:null,players:null,unsubPlayers:null,prev:null,
  members:null,unsubMembers:null,joined:null,joinedBusy:false,migrated:{}};
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const bodyOf=o=>JSON.stringify(o,(k,v)=>(k==="_ts"||k==="mode")?undefined:v);
const clean=o=>JSON.parse(JSON.stringify(o));
const fichaPath=(camp,uid,cid)=>"campanhas/"+camp+"/fichas/"+uid+"~"+(cid||"ragnar");
const myPath=()=>(S&&S.camp&&AUTH.id&&UI.cid&&UI.cid!=="__gm")?fichaPath(S.camp.id,AUTH.id,UI.cid):null;
const online=()=>!!(AUTH.in&&AUTH.db&&AUTH.id);
const membroPath=(camp,uid)=>"campanhas/"+camp+"/membros/"+uid;
const MEU=()=>"data/users/"+AUTH.id+"/_campanhas";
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
  const want=UI.gm?UI.gm.path:((UI.screen==="sheet"||UI.lado)&&online()?myPath():null);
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
  },e=>{
    if(G.watchPath!==path) return; G.watchPath=null; G.unsub=null;
    // sem permissão de ler = a conta não é mais jogadora da campanha (foi tirada ou saiu em outro aparelho)
    if(e&&e.code==="invalid_argument"&&!UI.gm&&S.camp&&myPath()===path){ const n=S.camp.nome, id=S.camp.id; S.camp=null; save(); touchIdx(); dropJoined(id); renderAll(); toast(`Você não está mais na campanha ${n}`); }
  });
}
document.addEventListener("focusout",()=>setTimeout(()=>{
  const p=G.pending; if(!p||editing()) return; G.pending=null;
  if(p.path===G.watchPath&&(+p.d.ficha._ts||0)>(+S._ts||0)) applyRemote(p.d);
},0));

/* ---------- mestre abrindo a ficha de um jogador ---------- */
async function gmOpen(docId){
  const v=G.view, row=(G.players||[]).find(x=>x.id===docId); if(!v||!row||!row.d.ficha) return;
  if(AUTH.t){ clearTimeout(AUTH.t); pushCloud(); }
  if(!UI.gm) G.prev={cid:UI.cid||""};
  const path="campanhas/"+v.id+"/fichas/"+docId, d=row.d;
  UI.gm={path,camp:v.id,campNome:v.nome,dono:d.dono,donoNome:d.donoNome,cid:d.cid};
  UI.cid="__gm"; loadFrom(d.ficha); S.mode=S.mode||"use";
  G.seen[path]=+d.ficha._ts||0; G.campBody=bodyOf(S);
  UI.screen="sheet"; renderAll(); window.scrollTo(0,0);
}
async function gmExit(to){
  if(!UI.gm) return;
  if(AUTH.t){ clearTimeout(AUTH.t); AUTH.t=null; await pushGM(); }
  UI.gm=null; const c=(G.prev&&G.prev.cid)||""; G.prev=null;
  if(c){ try{ await loadChar(c); }catch(e){ UI.cid=c; } } else { UI.cid=""; loadFrom(blankChar()); }
  _goto(to||"camp");
}
const _goto=goto;
goto=function(sc){
  if(UI.gm&&sc!=="sheet"){ gmExit(sc==="chars"?"camp":sc); return; }
  return _goto.apply(this,arguments);
};
const _lo=logout;
logout=function(){
  if(UI.gm){ if(AUTH.t){ clearTimeout(AUTH.t); AUTH.t=null; pushGM(); } UI.gm=null; G.prev=null; UI.cid=""; loadFrom(blankChar()); }
  stopLists(); return _lo.apply(this,arguments);
};

/* ---------- índice de personagens: guarda a campanha de cada um ---------- */
const _ti=touchIdx;
touchIdx=function(){
  const r=_ti.apply(this,arguments); if(UI.gm||UI.cid==="__gm") return r;
  if(!UI.cid||CH.busy===UI.cid) return r; const e=readIdx().find(x=>x.id===UI.cid); if(!e) return r;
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
  if(G.unsubMembers){ try{G.unsubMembers();}catch(e){} G.unsubMembers=null; } G.members=null;
  G.joined=null; G.joinedBusy=false;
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
  if(G.unsubMembers){ try{G.unsubMembers();}catch(e){} } G.members=null;
  const id=G.view&&G.view.id; if(!id) return;
  G.unsubPlayers=AUTH.db.collection("campanhas/"+id+"/fichas").onSnapshot(s=>{
    if(!G.view||G.view.id!==id) return;
    G.players=s.docs.map(x=>({id:x.id,d:x.data()||{}})).sort((a,b)=>String(a.d.nome||"").localeCompare(String(b.d.nome||""))); migrate(); paintCamp();
  },()=>{ G.players=[]; paintCamp(); });
  G.unsubMembers=AUTH.db.collection("campanhas/"+id+"/membros").onSnapshot(s=>{
    if(!G.view||G.view.id!==id) return;
    G.members=s.docs.map(x=>({id:x.id,d:x.data()||{}})).sort((a,b)=>(a.d.entrou||0)-(b.d.entrou||0)); migrate(); paintCamp();
  },()=>{ G.members=[]; paintCamp(); });
}
/* campanha antiga (sem membros): quem já tinha ficha ligada vira jogador; depois a campanha fica marcada v:2 */
async function migrate(){
  const v=G.view; if(!v||G.players===null||G.members===null||G.migrated[v.id]) return;
  const c=(G.mine||[]).find(x=>x.id===v.id); if(!c||c.d.v>=2){ G.migrated[v.id]=true; return; }
  G.migrated[v.id]=true;
  const tem=new Set(G.members.map(m=>m.id));
  try{
    for(const p of G.players){ const u=p.d.dono; if(!u||u===AUTH.id||tem.has(u)) continue; tem.add(u);
      await AUTH.db.doc(membroPath(v.id,u)).set({uid:u,nome:String(p.d.donoNome||"Jogador").slice(0,80),papel:"jogador",entrou:+p.d.em||Date.now()}); }
    await AUTH.db.doc("campanhas/"+v.id).update({nome:c.d.nome||v.nome,v:2}); c.d.v=2;
  }catch(e){ G.migrated[v.id]=false; }
}
/* ---------- campanhas em que eu jogo (lista na conta) ---------- */
function saveJoined(){ if(!online()||!G.joined) return Promise.resolve(); return AUTH.db.doc(MEU()).set({list:clean(G.joined)}).catch(()=>{}); }
function dropJoined(id){ if(!G.joined) return; const n=G.joined.length; G.joined=G.joined.filter(x=>x.id!==id); if(G.joined.length!==n) saveJoined(); }
function addJoined(id,c){ G.joined=G.joined||[]; const o=G.joined.find(x=>x.id===id), e={id,nome:c.nome||"Campanha",mestreNome:c.mestreNome||"",entrou:o&&o.entrou||Date.now()};
  if(o) Object.assign(o,e); else G.joined.push(e); return saveJoined(); }
/* lê a lista e confere cada campanha: apagada ou sem mim = sai da lista; ficha ligada antiga entra na lista */
async function loadJoined(){
  if(G.joined!==null||G.joinedBusy||!online()) return; G.joinedBusy=true;
  let list=[]; try{ const s=await AUTH.db.doc(MEU()).get(); list=(s.exists&&(s.data()||{}).list)||[]; }catch(e){}
  const ids=[...new Set(list.map(x=>x.id).concat(readIdx().filter(c=>c.camp).map(c=>c.camp.id)))];
  const out=[]; let mudou=false, idxMudou=false, sairam=[];
  for(const id of ids){
    let c=null, eu=null;
    try{ const s=await AUTH.db.doc("campanhas/"+id).get(); c=s.exists?s.data()||{}:null; }catch(e){ const o=list.find(x=>x.id===id); if(o) out.push(o); continue; }
    if(c&&c.mestre===AUTH.id) continue;                      // campanha que eu mestro aparece na outra lista
    if(c&&c.nome){ try{ const s=await AUTH.db.doc(membroPath(id,AUTH.id)).get(); eu=s.exists?s.data():null; }catch(e){}
      if(!eu&&!(c.v>=2)&&readIdx().some(x=>x.camp&&x.camp.id===id)){
        try{ eu={uid:AUTH.id,nome:(AUTH.name||"Jogador").slice(0,80),papel:"jogador",entrou:Date.now()}; await AUTH.db.doc(membroPath(id,AUTH.id)).set(eu); }catch(e){ eu=null; } } }
    const o=list.find(x=>x.id===id);
    if(c&&c.nome&&eu){ out.push({id,nome:c.nome,mestreNome:c.mestreNome||"",entrou:(o&&o.entrou)||eu.entrou||Date.now()}); if(!o||o.nome!==c.nome) mudou=true; }
    else { mudou=mudou||!!o; if(o||c) sairam.push((c&&c.nome)||(o&&o.nome)||id);
      readIdx().forEach(x=>{ if(x.camp&&x.camp.id===id){ x.camp=null; idxMudou=true; if(x.id===UI.cid&&S.camp){ S.camp=null; save(); } } }); }
  }
  G.joined=out.sort((a,b)=>(b.entrou||0)-(a.entrou||0)); G.joinedBusy=false;
  if(idxMudou){ writeIdx(); if(typeof renderChars==="function") try{ renderChars(); }catch(e){} }
  if(mudou) saveJoined();
  if(sairam.length) toast("Você não está mais em: "+sairam.join(", "));
  paintCamp();
}
window.campMinhas=()=>G.joined;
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
  const chars=readIdx(), mine=G.mine, J=G.joined;
  loadJoined();
  const def=chars.some(c=>c.id===UI.cid)?UI.cid:(chars[0]&&chars[0].id)||"";
  return `<h1>🏰 Campanhas</h1><div class="sub">Crie uma campanha como mestre, ou entre numa com o código que o mestre passar</div>
  <div class="cp-box"><h2>Entrar numa campanha</h2>
    <div class="row"><label>Código <input id="cp_code" maxlength="6" placeholder="ex.: K7P2QX" style="width:120px;text-transform:uppercase;letter-spacing:.1em" onkeydown="if(event.key==='Enter')campJoin()"></label>
    <label>Personagem <select id="cp_char">${chars.map(c=>`<option value="${esc(c.id)}" ${c.id===def?"selected":""}>${esc(c.name)}${c.camp?" (já em "+esc(c.camp.nome)+")":""}</option>`).join("")}<option value="">Escolher depois</option></select></label>
    <button class="primary" onclick="campJoin()">Entrar na campanha</button></div>
    <p class="small">Você entra como jogador da campanha com a sua conta. O personagem pode ser escolhido agora ou depois; o mestre vê e pode alterar a ficha dele. Cada personagem fica em uma campanha por vez.</p>
  </div>
  <div class="cp-box"><h2>Campanhas em que eu jogo</h2>
    ${J===null?`<p class="small"><span class="spin"></span>Carregando…</p>`:!J.length?`<p class="small">Você ainda não joga em nenhuma campanha. Peça o código ao mestre.</p>`
     :`<div class="cp-grid">${J.map(joinedCard).join("")}</div>`}
  </div>
  <div class="cp-box"><h2>Campanhas que eu mestro</h2>
    <div class="row"><input id="cp_newname" placeholder="Nome da nova campanha" style="flex:1;min-width:200px" onkeydown="if(event.key==='Enter')campCreate()"><button class="primary" onclick="campCreate()">Criar campanha</button></div>
    ${mine===null?`<p class="small">${G.mineSlow?"Não consegui carregar as campanhas ainda. Verifique a conexão.":'<span class="spin"></span>Carregando…'}</p>`
      :mine.length?`<div class="cp-grid">${mine.map(c=>`<div class="cp-card click" onclick="campOpen('${esc(c.id)}')"><div class="t">${esc(c.d.nome||"Campanha")}</div><div class="d">Código <span class="cp-code" style="font-size:14px">${esc(c.id)}</span></div><div class="d">Criada em ${esc(hm(c.d.criada))}</div></div>`).join("")}</div>`
      :`<p class="small">Você ainda não mestra nenhuma campanha.</p>`}
  </div>`;
}
function joinedCard(j){
  const chars=readIdx(), meus=chars.filter(c=>c.camp&&c.camp.id===j.id), outros=chars.filter(c=>!(c.camp&&c.camp.id===j.id));
  return `<div class="cp-card" data-camp="${esc(j.id)}"><div class="t">${esc(j.nome)}</div><div class="d">Mestre: ${esc(j.mestreNome||"?")} · código ${esc(j.id)}</div>
    ${meus.length?meus.map(c=>`<div class="cp-pers"><a href="#" onclick="openChar('${esc(c.id)}');return false">${esc(c.name)}</a></div>`).join(""):`<div class="d"><i>Ainda sem personagem nesta campanha</i></div>`}
    ${outros.length?`<div class="row" style="margin-top:6px"><select id="cp_lk_${esc(j.id)}" aria-label="Personagem para levar">${outros.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}${c.camp?" (sai de "+esc(c.camp.nome)+")":""}</option>`).join("")}</select><button onclick="campLink('${esc(j.id)}')">Levar personagem</button></div>`
      :!chars.length?`<div class="small">Crie um personagem em Fichas para levar à campanha.</div>`:""}
    <div class="row" style="margin-top:8px">${window.mpOpen?`<button onclick="mpOpen('${esc(j.id)}')">🗺️ Mapa</button>`:""}<button onclick="campQuit('${esc(j.id)}')">Deixar a campanha</button></div></div>`;
}
function campView(){
  const v=G.view, ps=G.players, ms=G.members;
  const carregando=ps===null||ms===null;
  // jogadores = contas que entraram (membros) + donos de fichas que ainda não viraram membros
  const gente=[];
  if(!carregando){
    ms.forEach(m=>gente.push({uid:m.id,nome:m.d.nome||"Jogador",entrou:m.d.entrou,membro:true}));
    ps.forEach(p=>{ const u=p.d.dono; if(u&&!gente.some(g=>g.uid===u)) gente.push({uid:u,nome:p.d.donoNome||"Jogador",entrou:p.d.em,membro:false}); });
  }
  const ficha=p=>{ const d=p.d, st=d.ficha?stats(d.ficha):null;
    return `<div class="cp-pers"><div class="t">${esc(d.nome||"Sem nome")}</div><div class="d">${esc(d.desc||"")}</div>
     ${st?`<div class="st"><span>PV <b>${esc(st.hp)}/${esc(st.mx)}</b></span><span>CA <b>${esc(st.ac)}</b></span><span>Nível <b>${esc(st.lv)}</b></span></div>`:""}
     <div class="small">Última alteração: ${esc(d.porNome||"?")}, ${esc(hm(d.em))}</div>
     <div class="row" style="margin-top:6px"><button class="primary" onclick="gmOpen('${esc(p.id)}')">Abrir ficha</button><button onclick="campKick('${esc(p.id)}')">Tirar personagem</button></div></div>`; };
  return `<h1>🏰 ${esc(v.nome)}</h1><div class="sub">Você é o mestre desta campanha</div>
  <div class="cp-box"><div class="row"><span>Código para os jogadores:</span><span class="cp-code">${esc(v.id)}</span><button onclick="campCopy()">Copiar</button><span class="sp" style="flex:1"></span><button onclick="campRename()">Renomear</button><button class="danger" onclick="campDelete()">Apagar campanha</button></div>
  <p class="small">Cada jogador abre Campanhas, digita o código e entra com a conta dele. Ele aparece aqui como jogador e, quando escolher o personagem, a ficha aparece junto, ao vivo. O que você mudar vai direto para a ficha do jogador.</p></div>
  <div class="cp-box"><h2>Jogadores${carregando?"":` <span class="small">(${gente.length})</span>`}</h2>
  ${carregando?`<p class="small"><span class="spin"></span>Carregando…</p>`:!gente.length?`<p class="small">Nenhum jogador entrou ainda. Passe o código <b>${esc(v.id)}</b> para os jogadores.</p>`
   :`<div class="cp-grid">${gente.map(g=>{ const fs=ps.filter(p=>p.d.dono===g.uid);
     return `<div class="cp-card" data-uid="${esc(g.uid)}"><div class="t">👤 ${esc(g.nome)}</div><div class="d">${g.uid===AUTH.id?"Você (mestre)":"Jogador"}${g.entrou?" · entrou em "+esc(hm(g.entrou)):""}</div>
     ${fs.length?fs.map(ficha).join(""):`<div class="d"><i>Ainda sem personagem</i></div>`}
     ${g.membro?`<div class="row" style="margin-top:8px"><button class="danger" onclick="campRemove('${esc(g.uid)}')">Tirar jogador</button></div>`:""}</div>`; }).join("")}</div>`}
  </div>${window.hoGmBox?hoGmBox(v):""}`;
}
window.campBack=function(){ if(G.view){ G.view=null; if(G.unsubPlayers){ try{G.unsubPlayers();}catch(e){} G.unsubPlayers=null; } G.players=null;
  if(G.unsubMembers){ try{G.unsubMembers();}catch(e){} G.unsubMembers=null; } G.members=null; paintCamp(); window.scrollTo(0,0); } else goto("menu"); };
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
    await AUTH.db.doc("campanhas/"+code).set({nome:nome.slice(0,80),mestre:AUTH.id,mestreNome:AUTH.name||"Mestre",criada:Date.now(),v:2});
    e.value=""; G.migrated[code]=true; G.view={id:code,nome}; listPlayers(); paintCamp(); toast(`Campanha criada. Código ${code}`);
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
  ask(`Tirar ${p.d.nome||"este personagem"} da campanha? A ficha continua com o jogador, só deixa de aparecer aqui. O jogador continua na campanha e pode escolher outro personagem.`,"Tirar personagem",async()=>{
    try{ await AUTH.db.doc("campanhas/"+G.view.id+"/fichas/"+docId).delete(); toast("Personagem retirado"); }catch(e){ toast("Não consegui retirar"); }
  });
};
/* tira a conta do jogador: primeiro as fichas e o token dele, por último o registro de membro */
window.campRemove=function(uid){
  const v=G.view, m=(G.members||[]).find(x=>x.id===uid); if(!v||!m) return;
  ask(`Tirar ${m.d.nome||"este jogador"} da campanha ${v.nome}? Os personagens dele saem junto (as fichas continuam com ele). Ele só volta se você passar o código de novo.`,"Tirar jogador",async()=>{
    try{
      for(const p of (G.players||[]).filter(p=>p.d.dono===uid)) await AUTH.db.doc("campanhas/"+v.id+"/fichas/"+p.id).delete();
      try{ const t=await AUTH.db.collection("campanhas/"+v.id+"/tokens").get(); for(const d of t.docs) if((d.data()||{}).dono===uid) await AUTH.db.doc("campanhas/"+v.id+"/tokens/"+d.id).delete(); }catch(e){}
      await AUTH.db.doc(membroPath(v.id,uid)).delete(); toast(`${m.d.nome||"Jogador"} saiu da campanha`);
    }catch(e){ toast("Não consegui tirar o jogador"); }
  });
};
window.campDelete=function(){
  const v=G.view;
  ask(`Apagar a campanha ${v.nome}? Os personagens saem dela, mas as fichas continuam com os jogadores. Isso não pode ser desfeito.`,"Apagar campanha",async()=>{
    try{
      const s=await AUTH.db.collection("campanhas/"+v.id+"/fichas").get();
      for(const d of s.docs) await AUTH.db.doc("campanhas/"+v.id+"/fichas/"+d.id).delete();
      const m=await AUTH.db.collection("campanhas/"+v.id+"/membros").get();
      for(const d of m.docs) await AUTH.db.doc(membroPath(v.id,d.id)).delete();
      await AUTH.db.doc("campanhas/"+v.id).delete();
      campBack(); toast("Campanha apagada");
    }catch(e){ toast("Não consegui apagar a campanha"); }
  });
};
/* entra como jogador (registro de membro com a conta) */
async function becomeMember(code,c){
  const r=AUTH.db.doc(membroPath(code,AUTH.id)); let ja=null;
  try{ const s=await r.get(); ja=s.exists?s.data():null; }catch(e){}
  const nome=(AUTH.name||"Jogador").slice(0,80);
  if(!ja) await r.set({uid:AUTH.id,nome,papel:"jogador",entrou:Date.now()});
  else if(ja.nome!==nome) await r.set(Object.assign({},ja,{nome}));
  await addJoined(code,c);
  return !ja;
}
/* liga um personagem meu à campanha (sai da campanha anterior, se houver) */
async function linkChar(code,c,cid){
  if(cid!==UI.cid) await loadChar(cid);
  if(S.camp&&S.camp.id===code){ toast(`${S.name} já está nessa campanha`); return false; }
  if(S.camp&&S.camp.id!==code){ try{ await AUTH.db.doc(myPath()).delete(); }catch(e){} }
  S.camp={id:code,nome:c.nome,mestre:c.mestreNome||""}; save();
  await pushCamp(true); G.seen[myPath()]=+S._ts||0;
  touchIdx(); return true;
}
async function readCamp(code){ const s=await AUTH.db.doc("campanhas/"+code).get(); const c=s.exists?s.data():null; return c&&c.nome?c:null; }
const errMsg=(e,txt)=>e&&e.code==="invalid_argument"?"Sua conta não tem permissão para gravar nesta página":txt;
window.campJoin=async function(){
  const code=(($("cp_code")||{}).value||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,""), cid=($("cp_char")||{}).value||"";
  if(code.length!==6){ toast("O código tem 6 letras e números"); return; }
  if(!online()) return; let st="";
  try{
    st="ler"; const c=await readCamp(code);
    if(!c){ toast("Não achei campanha com esse código"); return; }
    if(c.mestre===AUTH.id){ if($("cp_code")) $("cp_code").value=""; G.view={id:code,nome:c.nome}; listPlayers(); paintCamp(); toast("Você é o mestre desta campanha"); return; }
    st="membro"; const novo=await becomeMember(code,c);
    st="ligar"; const levou=cid?await linkChar(code,c,cid):false;
    if($("cp_code")) $("cp_code").value=""; paintCamp();
    toast(levou?`${S.name||"Personagem"} entrou na campanha ${c.nome}`:novo?`Você entrou na campanha ${c.nome}. Escolha o personagem quando quiser.`:`Você já joga na campanha ${c.nome}`);
  }catch(e){ console.warn("campJoin",st,e&&e.original||e); toast(errMsg(e,"Não consegui entrar na campanha")); }
};
window.campLink=async function(code){
  const cid=(($("cp_lk_"+code)||{}).value)||""; if(!cid||!online()) return;
  try{ const c=await readCamp(code); if(!c){ toast("Essa campanha não existe mais"); return; }
    await becomeMember(code,c);
    if(await linkChar(code,c,cid)) toast(`${S.name||"Personagem"} entrou na campanha ${c.nome}`); paintCamp();
  }catch(e){ toast(errMsg(e,"Não consegui levar o personagem")); }
};
/* o jogador deixa a campanha: tira os personagens dele e depois o registro de membro */
window.campQuit=function(code){
  const j=(G.joined||[]).find(x=>x.id===code); if(!j) return;
  ask(`Deixar a campanha ${j.nome}? Seus personagens saem dela (as fichas continuam com você) e o mestre deixa de ver. Para voltar, use o código de novo.`,"Deixar a campanha",async()=>{
    try{
      for(const c of readIdx().filter(c=>c.camp&&c.camp.id===code)){
        try{ await AUTH.db.doc(fichaPath(code,AUTH.id,c.id)).delete(); }catch(e){}
        c.camp=null; if(c.id===UI.cid&&S.camp){ S.camp=null; save(); } }
      writeIdx();
      await AUTH.db.doc(membroPath(code,AUTH.id)).delete();
      dropJoined(code); paintCamp(); toast(`Você deixou a campanha ${j.nome}`);
    }catch(e){ toast("Não consegui sair da campanha"); }
  });
};
window.campLeave=function(){
  if(!S.camp) return; const n=S.camp.nome, p=myPath();
  ask(`Tirar ${S.name||"este personagem"} da campanha ${n}? O mestre deixa de ver a ficha. Você continua como jogador da campanha.`,"Tirar personagem",async()=>{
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
    bn.className="pl"; bn.innerHTML=`<span>🏰 Na campanha <b>${esc(S.camp.nome)}</b>${S.camp.mestre?` (mestre: ${esc(S.camp.mestre)})`:""}. O mestre vê e pode alterar esta ficha.</span><span class="sp"></span>${window.hoPlBtn?hoPlBtn(S.camp.id):""}<button onclick="campLeave()">Tirar personagem da campanha</button>`;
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
    ["editMode","useMode"].forEach(i=>{ const e=$(i); if(e) e.classList.add("hide"); });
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
