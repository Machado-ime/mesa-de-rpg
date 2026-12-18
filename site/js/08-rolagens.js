/* ===== ROLAGENS (rolagens): rolador de dados, registro ao vivo da campanha e iniciativa =====
   Dados compartilhados (ligados às campanhas do bloco mestre):
     campanhas/<CODIGO>/rolagens/<uid>_<n>  {em, uid, quem, pers, txt, total, tipo, oculto}
        cada pessoa tem 40 vagas que ela reescreve em rodízio (n = 0..39), então o registro não cresce sem limite.
     campanhas/<CODIGO>/iniciativa/<id>     {nome, ini, des, dono, donoNome, npc, em}  (id = <uid>~<cid> do personagem, ou o id do token do mapa, ou ini-<aleatório>)
     campanhas/<CODIGO>/combate/atual       {ativo, rodada, vez:<id>, por, em}
   Rolagem secreta do mestre: a campanha só recebe o aviso "o mestre rolou em segredo"; o resultado fica neste aparelho (localStorage).
   Sem campanha, o histórico fica só neste aparelho (localStorage mesa-rl-local:<uid>).
   Bloco independente: envolve (wrap) addLog, rollD20, renderAll, logout e window.mpOpen/mpBack; injeta o botão 🎲 e encaixa o painel ao lado do mapa. */
(function(){
const RING=40, FEED_MAX=80, LOCAL_MAX=60;
const R={code:null,info:{},unFeed:null,unIni:null,unCmb:null,feed:[],ini:{},cmb:null,open:false,tab:"log",mode:"n",secret:false,unread:0,seenTs:0,fresh:true,mapCode:null,iniPending:null,panel:null,raf:0};
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const online=()=>!!(AUTH.in&&AUTH.db&&AUTH.id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sg=n=>(n>=0?"+":"−")+Math.abs(n);
const hm=t=>{ try{ return new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }catch(e){ return ""; } };
const q=id=>R.panel?R.panel.querySelector("#"+id):null;
const safeId=s=>String(s||"").replace(/[^A-Za-z0-9_~-]/g,"_").slice(0,80);
const rid=()=>Math.random().toString(36).slice(2,10);
function rint(n){
  if(window.crypto&&crypto.getRandomValues){ const a=new Uint32Array(1), lim=Math.floor(4294967296/n)*n; let x; do{ crypto.getRandomValues(a); x=a[0]; }while(x>=lim); return 1+x%n; }
  return 1+Math.floor(Math.random()*n);
}

/* ---------- expressões de dados: 2d6+3, 1d20+5, 4d6kh3, 2d20kl1, d%, 3d8-1 ---------- */
function roll(expr,mode){
  const e=String(expr||"").toLowerCase().replace(/\s+/g,"").replace(/d%/g,"d100");
  if(!e||e.length>60) return null;
  const parts=e.match(/[+-]?[^+-]+/g); if(!parts||parts.join("")!==e) return null;
  let total=0, dice=0, d20=null, advUsed=false, hasD20=false; const out=[];
  for(const p of parts){
    const sign=p[0]==="-"?-1:1, body=p.replace(/^[+-]/,"");
    const m=body.match(/^(\d*)d(\d+)(?:(kh|kl|dh|dl|k)(\d+))?$/);
    if(m){
      let n=m[1]===""?1:+m[1], f=+m[2], k=m[3]||"", kn=m[4]?+m[4]:0;
      if(n<1||n>100||f<2||f>1000) return null;
      if(f===20) hasD20=true;
      if(f===20&&n===1&&!k&&mode!=="n"&&!advUsed){ n=2; k=mode==="v"?"kh":"kl"; kn=1; advUsed=true; }
      dice+=n; if(dice>200) return null;
      if(k==="k") k="kh";
      const rs=[]; for(let i=0;i<n;i++) rs.push(rint(f));
      const keep=rs.map(()=>true);
      if(k){ const idx=rs.map((v,i)=>i).sort((a,b)=>rs[a]-rs[b]||a-b); let drop=[];
        if(k==="kh") drop=idx.slice(0,Math.max(0,n-kn)); else if(k==="kl") drop=idx.slice(Math.min(n,kn));
        else if(k==="dl") drop=idx.slice(0,Math.min(n,kn)); else if(k==="dh") drop=idx.slice(Math.max(0,n-kn));
        drop.forEach(i=>keep[i]=false); }
      const kept=rs.filter((v,i)=>keep[i]); const sum=kept.reduce((s,v)=>s+v,0); total+=sign*sum;
      if(f===20&&kept.length===1&&d20===null) d20=kept[0];
      out.push(`${sign<0?"− ":out.length?"+ ":""}${n}d${f}${k?k+kn:""}[${rs.map((v,i)=>keep[i]?v:`<s>${v}</s>`).join(", ")}]`);
    } else if(/^\d{1,4}$/.test(body)){ total+=sign*+body; out.push(`${sign<0?"−":"+"} ${body}`); }
    else return null;
  }
  return {total,det:out.join(" "),d20,advUsed,hasD20};
}

/* ---------- texto vindo de outras pessoas: só b, i, s e span com classes conhecidas ---------- */
const OKC=new Set(["crit","fumble","small","conc","tag"]);
function safeFrag(html){
  const out=document.createDocumentFragment();
  let doc; try{ doc=new DOMParser().parseFromString("<div>"+String(html==null?"":html).slice(0,1500)+"</div>","text/html"); }catch(e){ out.appendChild(document.createTextNode(String(html||""))); return out; }
  (function walk(src,dst){ src.childNodes.forEach(n=>{
    if(n.nodeType===3){ dst.appendChild(document.createTextNode(n.nodeValue)); return; }
    if(n.nodeType!==1) return;
    const tg=n.tagName.toLowerCase(); if(/^(script|style|template|iframe|object|svg|math)$/.test(tg)) return;
    let el=null;
    if(tg==="b"||tg==="strong") el=document.createElement("b"); else if(tg==="s") el=document.createElement("s"); else if(tg==="i"||tg==="em") el=document.createElement("i");
    else if(tg==="span"){ el=document.createElement("span"); const cl=[...n.classList].filter(c=>OKC.has(c)); if(cl.length) el.className=cl.join(" "); }
    if(el){ walk(n,el); dst.appendChild(el); } else walk(n,dst);
  }); })(doc.body.firstChild||doc.body,out);
  return out;
}

/* ---------- contexto: qual campanha está em jogo agora ---------- */
const sheetCode=()=>UI.gm?UI.gm.camp:(S&&S.camp&&S.camp.id)||null;
function screenCode(){
  if(!AUTH.in||!online()) return null;
  const s=UI.screen;
  if(s==="map") return ($("mp_stage")&&R.mapCode)||R.code;
  if(s==="sheet") return sheetCode();
  if(s==="camp"){ const e=document.querySelector("#cp_body .cp-box .row .cp-code"); return e?e.textContent.trim():R.code; }
  return R.code;   // menu, listas, livros: continua na última campanha
}
function info(c){
  if(R.info[c]) return R.info[c];
  R.info[c]={loading:true};
  AUTH.db.doc("campanhas/"+c).get().then(s=>{ const d=s.exists?s.data()||{}:{}; R.info[c]={nome:d.nome||c,mestre:d.mestre||null,mestreNome:d.mestreNome||""}; paintAll(); })
    .catch(()=>{ delete R.info[c]; });
  return R.info[c];
}
const isGM=c=>{ const i=c&&R.info[c]; return !!(i&&i.mestre&&i.mestre===AUTH.id); };
const mestreId=c=>{ const i=c&&R.info[c]; return i&&i.mestre; };

/* ---------- histórico local ---------- */
const lkey=()=>"mesa-rl-local:"+(AUTH.id||"local");
function readLocal(){ try{ const a=JSON.parse(localStorage.getItem(lkey())||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function addLocal(ent){ const a=readLocal(); a.unshift(ent); try{ localStorage.setItem(lkey(),JSON.stringify(a.slice(0,LOCAL_MAX))); }catch(e){} }

/* ---------- envio ---------- */
function nextSlot(c){
  const k="mesa-rl-n:"+c+":"+AUTH.id; let n=parseInt(localStorage.getItem(k),10);
  if(isNaN(n)) n=Math.floor(Math.random()*RING);
  n=(n+1)%RING; try{ localStorage.setItem(k,String(n)); }catch(e){}
  return safeId(AUTH.id)+"_"+n;
}
function write(c,ent){
  return AUTH.db.doc(`campanhas/${c}/rolagens/${nextSlot(c)}`).set(ent).catch(()=>toast("Não consegui enviar a rolagem para a campanha"));
}
function post(c,e,pub){
  const ent=Object.assign({em:Date.now(),uid:AUTH.id||"local",quem:AUTH.name||"Jogador",pers:"",txt:"",total:"",tipo:"livre",oculto:false},e);
  if(ent.expr==null) delete ent.expr; if(ent.lab==null) delete ent.lab;
  ent.txt=String(ent.txt).slice(0,1200); ent.total=String(ent.total==null?"":ent.total).slice(0,12); ent.pers=String(ent.pers||"").slice(0,60);
  if(!c||!online()){ ent.camp=null; addLocal(ent); paintFeed(); return; }
  if(!pub&&R.secret&&isGM(c)){
    addLocal(Object.assign({},ent,{camp:c,oculto:true}));
    write(c,{em:ent.em,uid:ent.uid,quem:ent.quem,pers:"",txt:"🔒 O mestre fez uma rolagem secreta",total:"?",tipo:"secreta",oculto:true});
  } else write(c,ent);
  paintFeed();
}

/* ---------- rolador livre ---------- */
function persFor(c){
  if(UI.screen==="sheet"||(c&&S&&S.camp&&S.camp.id===c&&UI.cid!=="__gm")) return S&&S.name||"";
  return "";
}
function freeRoll(expr){
  expr=String(expr||"").trim(); if(!expr){ toast("Digite uma expressão, como 2d6+3"); return; }
  const r=roll(expr,R.mode); if(!r){ toast("Expressão inválida. Exemplos: 2d6+3, 1d20+5, 4d6kh3"); return; }
  const labEl=q("rl_lab"), lab=(labEl&&labEl.value||"").trim().slice(0,60);
  let tag=""; if(r.d20===20) tag=' <span class="crit">CRÍTICO!</span>'; else if(r.d20===1) tag=' <span class="fumble">falha crítica</span>';
  const md=r.advUsed?` <span class="small">(${R.mode==="v"?"vantagem":"desvantagem"})</span>`:(R.mode!=="n"&&!r.hasD20?` <span class="small">(vantagem só vale para d20)</span>`:"");
  const c=R.code;
  post(c,{txt:`<b>${esc(lab||expr)}</b>${md}: ${r.det} = <b>${r.total}</b>${tag}`,total:r.total,tipo:"livre",pers:persFor(c),expr:expr.slice(0,60),lab:lab});
  if(labEl) labEl.value="";
  if(R.tab!=="log") setTab("log");
}
window.rlRoll=function(){ const e=q("rl_expr"); freeRoll(e&&e.value); };
window.rlQuick=function(f){ freeRoll("1d"+f); };
/* rolagem vinda de outras telas (ex.: bestiário): rola, registra e devolve o resultado */
window.rlFree=function(expr,lab){ const r=roll(expr,R.mode); if(!r) return null;
  let tag=""; if(r.d20===20) tag=' <span class="crit">CRÍTICO!</span>'; else if(r.d20===1) tag=' <span class="fumble">falha crítica</span>';
  const c=R.code; post(c,{txt:`<b>${esc(String(lab||expr).slice(0,80))}</b>: ${r.det} = <b>${r.total}</b>${tag}`,total:r.total,tipo:"livre",pers:persFor(c),expr:String(expr).slice(0,60),lab:String(lab||"").slice(0,60)}); return r; };
window.rlMode=function(m){ R.mode=m; paintModes(); };
window.rlSecret=function(v){ R.secret=!!v; paintModes(); };
window.rlToggle=function(v){ R.open=v==null?!R.open:!!v; if(R.open) R.unread=0; place(); if(R.open){ const e=q("rl_expr"); if(e&&window.innerWidth>600) e.focus(); } };
window.rlTab=t=>setTab(t);
function setTab(t){ R.tab=t; paintTabs(); }
window.rlClearLog=function(){
  const c=R.code;
  if(!c){ ask("Apagar o histórico de rolagens deste aparelho?","Apagar",()=>{ try{ localStorage.setItem(lkey(),JSON.stringify(readLocal().filter(x=>x.camp))); }catch(e){} paintFeed(); }); return; }
  if(!isGM(c)) return;
  ask("Apagar o registro de rolagens da campanha para todos?","Apagar registro",async()=>{
    try{ const s=await AUTH.db.collection(`campanhas/${c}/rolagens`).get(); for(const d of s.docs) await AUTH.db.doc(`campanhas/${c}/rolagens/${d.id}`).delete(); }catch(e){ toast("Não consegui apagar tudo"); }
    try{ localStorage.setItem(lkey(),JSON.stringify(readLocal().filter(x=>x.camp!==c))); }catch(e){}
    paintFeed(); toast("Registro apagado");
  });
};

/* ---------- rolagens da ficha vão para o registro ---------- */
const _al=addLog;
addLog=function(html,total){
  const r=_al.apply(this,arguments);
  try{
    const t=String(total==null?"":total);
    const p=R.iniPending; R.iniPending=null;
    if(p){ const v=parseInt(t,10); if(!isNaN(v)&&String(v)===t.trim()) regIni(p,v); }
    post(sheetCode(),{txt:String(html),total:t,tipo:"ficha",pers:S&&S.name||""});
  }catch(e){ console.error("rolagens",e); }
  return r;
};
if(typeof rollD20==="function"){
  const _r=rollD20;
  rollD20=function(label,bonus){
    const c=sheetCode();
    if(/^Iniciativa\b/.test(String(label))&&c&&online())
      R.iniPending={c,id:UI.gm?UI.gm.path.split("/").pop():AUTH.id+"~"+(UI.cid||"ragnar"),dono:UI.gm?UI.gm.dono:AUTH.id,donoNome:UI.gm?(UI.gm.donoNome||""):(AUTH.name||""),nome:S.name||"Personagem",des:+bonus||0};
    try{ return _r.apply(this,arguments); } finally{ R.iniPending=null; }
  };
}

/* ---------- iniciativa ---------- */
function regIni(p,v){
  AUTH.db.doc(`campanhas/${p.c}/iniciativa/${safeId(p.id)}`).set({nome:String(p.nome).slice(0,40),ini:v,des:p.des,dono:p.dono,donoNome:p.donoNome,npc:false,em:Date.now()})
    .catch(()=>toast("Não consegui pôr na iniciativa"));
}
function order(){
  return Object.entries(R.ini).filter(([,x])=>x&&x.nome!=null).sort((a,b)=>(+b[1].ini||0)-(+a[1].ini||0)||(+b[1].des||0)-(+a[1].des||0)||String(a[1].nome).localeCompare(String(b[1].nome))||a[0].localeCompare(b[0]));
}
function myIniTarget(c){
  if(UI.gm&&UI.gm.camp===c) return {nome:S.name||"Personagem"};
  if(S&&S.camp&&S.camp.id===c&&UI.cid!=="__gm") return {nome:S.name||"Personagem"};
  return null;
}
const cmbOn=()=>R.cmb&&R.cmb.ativo?R.cmb:null;
const canTurn=c=>{ const cm=cmbOn(); if(!cm) return false; if(isGM(c)) return true; const x=R.ini[cm.vez]; return !!(x&&x.dono===AUTH.id); };
window.rlIniMine=function(){ if(!myIniTarget(R.code)) return; rollD20("Iniciativa",M("des")); };
window.rlNpcAdd=function(){
  const c=R.code; if(!isGM(c)) return;
  const nome=((q("rl_nn")||{}).value||"").trim().slice(0,36)||"NPC";
  const b=clamp(parseInt((q("rl_nb")||{}).value,10)||0,-10,20), qty=clamp(parseInt((q("rl_nq")||{}).value,10)||1,1,12);
  for(let i=0;i<qty;i++){ const n=qty>1?`${nome} ${i+1}`:nome, d=rint(20), t=d+b;
    AUTH.db.doc(`campanhas/${c}/iniciativa/ini-${rid()}`).set({nome:n,ini:t,des:b,dono:AUTH.id,donoNome:AUTH.name||"",npc:true,em:Date.now()}).catch(()=>toast("Não consegui adicionar"));
    post(c,{txt:`<b>Iniciativa</b> de ${esc(n)}: 1d20[${d}] ${sg(b)} = <b>${t}</b>`,total:t,tipo:"ini",pers:n});
  }
  const e=q("rl_nn"); if(e) e.value="";
};
window.rlFromMap=async function(){
  const c=R.code; if(!isGM(c)) return;
  try{
    const s=await AUTH.db.collection(`campanhas/${c}/tokens`).get(); let k=0;
    for(const d of s.docs){ const t=d.data()||{}; if(!t.npc||R.ini[d.id]) continue; const r=rint(20);
      await AUTH.db.doc(`campanhas/${c}/iniciativa/${d.id}`).set({nome:String(t.nome||"NPC").slice(0,40),ini:r,des:0,dono:AUTH.id,donoNome:AUTH.name||"",npc:true,em:Date.now()}); k++; }
    toast(k?`${k} NPC(s) do mapa na iniciativa (1d20 sem bônus; ajuste o número se precisar)`:"Nenhum NPC novo no mapa");
  }catch(e){ toast("Não consegui ler os tokens do mapa"); }
};
window.rlIniSet=function(id,v){
  const c=R.code, x=R.ini[id]; if(!x||!(isGM(c)||x.dono===AUTH.id)) return;
  const n=clamp(parseInt(v,10)||0,-20,99);
  AUTH.db.doc(`campanhas/${c}/iniciativa/${id}`).update({ini:n}).catch(()=>toast("Não consegui mudar"));
};
window.rlIniDel=async function(id){
  const c=R.code, x=R.ini[id]; if(!x||!(isGM(c)||x.dono===AUTH.id)) return;
  const cm=cmbOn();
  if(cm&&cm.vez===id){ const L=order().filter(([k])=>k!==id); if(L.length){ const i=order().findIndex(([k])=>k===id); const nx=L[i%L.length]||L[0]; await setCmb(c,{ativo:true,rodada:cm.rodada||1,vez:nx[0]}); } }
  AUTH.db.doc(`campanhas/${c}/iniciativa/${id}`).delete().catch(()=>toast("Não consegui tirar"));
};
function setCmb(c,o){ return AUTH.db.doc(`campanhas/${c}/combate/atual`).set(Object.assign({por:AUTH.name||"",em:Date.now()},o)).catch(()=>toast("Não consegui atualizar o combate")); }
window.rlStart=async function(){
  const c=R.code; if(!isGM(c)) return; const L=order(); if(!L.length){ toast("Ninguém na iniciativa ainda"); return; }
  await setCmb(c,{ativo:true,rodada:1,vez:L[0][0]});
  post(c,{txt:`⚔️ <b>Combate começou</b> · rodada 1 · vez de <b>${esc(L[0][1].nome)}</b>`,total:"⚔️",tipo:"turno"},true);
};
window.rlRound=function(c){ const cm=cmbOn(); return cm&&(!c||R.code===c)?(+cm.rodada||1):0; };
window.rlNext=async function(){
  const c=R.code, cm=cmbOn(); if(!cm||!canTurn(c)) return; const L=order(); if(!L.length) return;
  const i=L.findIndex(([k])=>k===cm.vez); let j=i+1, rd=+cm.rodada||1;
  if(i<0) j=0; else if(j>=L.length){ j=0; rd++; }
  await setCmb(c,{ativo:true,rodada:rd,vez:L[j][0]});
  if(j===0&&i>=0) try{ window.dispatchEvent(new CustomEvent("mesa:rodada",{detail:{code:c,rodada:rd}})); }catch(e){}
  post(c,{txt:`${j===0&&i>=0?`🔁 <b>Rodada ${rd}</b> · `:""}vez de <b>${esc(L[j][1].nome)}</b>`,total:"▶",tipo:"turno"},true);
};
window.rlEnd=function(){
  const c=R.code; if(!isGM(c)) return; const was=!!cmbOn();
  ask(was?"Encerrar o combate e limpar a lista de iniciativa?":"Limpar a lista de iniciativa?",was?"Encerrar combate":"Limpar lista",async()=>{
    for(const id of Object.keys(R.ini)){ try{ await AUTH.db.doc(`campanhas/${c}/iniciativa/${id}`).delete(); }catch(e){} }
    await setCmb(c,{ativo:false,rodada:0,vez:null});
    if(was) post(c,{txt:"🏳️ <b>Combate encerrado</b>",total:"",tipo:"turno"},true);
  });
};

/* ---------- escuta ao vivo ---------- */
function stopSubs(){
  ["unFeed","unIni","unCmb"].forEach(k=>{ if(R[k]){ try{ R[k](); }catch(e){} R[k]=null; } });
}
function subs(c){
  R.fresh=true;
  R.unFeed=AUTH.db.collection(`campanhas/${c}/rolagens`).onSnapshot(s=>{
    if(R.code!==c) return;
    const list=s.docs.map(d=>Object.assign({},d.data()||{},{id:d.id})).filter(x=>typeof x.em==="number").sort((a,b)=>b.em-a.em).slice(0,FEED_MAX);
    if(!R.fresh&&!visible()) R.unread+=list.filter(x=>x.em>R.seenTs&&x.uid!==AUTH.id).length;
    R.fresh=false; list.forEach(x=>{ if(x.em>R.seenTs) R.seenTs=x.em; });
    R.feed=list; paintFeed(); paintFab();
  },()=>{ R.unFeed=null; });
  R.unIni=AUTH.db.collection(`campanhas/${c}/iniciativa`).onSnapshot(s=>{
    if(R.code!==c) return; const o={}; s.docs.forEach(d=>{ o[d.id]=d.data()||{}; }); R.ini=o; paintIni(); markTurn();
  },()=>{ R.unIni=null; });
  R.unCmb=AUTH.db.doc(`campanhas/${c}/combate/atual`).onSnapshot(s=>{
    if(R.code!==c) return; R.cmb=s.exists?(s.data()||null):null; paintIni(); markTurn();
  },()=>{ R.unCmb=null; });
}
const visible=()=>!!(R.panel&&(R.panel.classList.contains("docked")||R.open)&&R.panel.isConnected);

/* ---------- desenho ---------- */
function ensureDom(){
  if(R.panel) return;
  const p=document.createElement("div"); p.id="rl_panel"; p.className="rl-panel";
  p.innerHTML=`<div class="rl-hd"><b>🎲 Rolagens</b><span class="rl-ctx" id="rl_ctx"></span><span class="sp"></span><button class="rl-x cl" onclick="rlToggle(false)" aria-label="Fechar">×</button></div>
  <div class="rl-dice">${[4,6,8,10,12,20,100].map(f=>`<button onclick="rlQuick(${f})" title="Rolar 1d${f}">d${f}</button>`).join("")}</div>
  <div class="rl-row"><input id="rl_expr" placeholder="2d6+3, 1d20+5, 4d6kh3" autocomplete="off" aria-label="Expressão de dados" onkeydown="if(event.key==='Enter')rlRoll()"><button class="primary" onclick="rlRoll()">Rolar</button></div>
  <div class="rl-row"><input id="rl_lab" placeholder="Para quê? (opcional, ex.: Percepção)" maxlength="60" autocomplete="off" aria-label="Motivo da rolagem" onkeydown="if(event.key==='Enter')rlRoll()"></div>
  <div class="rl-row rl-modes" id="rl_modes"><button data-m="n" onclick="rlMode('n')">Normal</button><button data-m="v" onclick="rlMode('v')">Vantagem</button><button data-m="d" onclick="rlMode('d')">Desvantagem</button>
    <label id="rl_secw" class="hide" title="Os jogadores só veem que o mestre rolou, sem o resultado"><input type="checkbox" id="rl_sec" onchange="rlSecret(this.checked)"> 🔒 Secreta</label></div>
  <div class="rl-tabs"><button data-t="log" onclick="rlTab('log')">Registro</button><button data-t="ini" onclick="rlTab('ini')">Iniciativa <span id="rl_turn"></span></button></div>
  <div class="rl-feed" id="rl_feed" aria-live="polite"></div>
  <div class="rl-ini hide" id="rl_ini"></div>`;
  const dr=document.createElement("div"); dr.id="rl_drawer"; dr.className="rl-drawer hide"; dr.appendChild(p);
  const fab=document.createElement("button"); fab.id="rl_fab"; fab.className="rl-fab hide"; fab.title="Rolagens e iniciativa"; fab.setAttribute("aria-label","Rolagens e iniciativa");
  fab.onclick=()=>rlToggle(); fab.innerHTML=`🎲<span class="bd hide" id="rl_badge"></span>`;
  document.body.appendChild(dr); document.body.appendChild(fab);
  R.panel=p;
  q("rl_ini").addEventListener("focusout",()=>setTimeout(()=>{ const a=document.activeElement; if(!q("rl_ini").contains(a)) paintIni(); },0));
  paintAll();
}
function paintAll(){ paintCtx(); paintModes(); paintTabs(); paintFeed(); paintIni(); paintFab(); }
function paintCtx(){
  const e=q("rl_ctx"); if(!e) return; const c=R.code;
  e.textContent=c?"· "+((R.info[c]&&R.info[c].nome)||c)+(isGM(c)?" (mestre)":""):"· só neste aparelho";
  e.title=c?"As rolagens aparecem para todos da campanha":"Sem campanha aberta: o histórico fica só neste aparelho";
}
function paintModes(){
  const b=q("rl_modes"); if(!b) return;
  b.querySelectorAll("button[data-m]").forEach(x=>x.classList.toggle("on",x.dataset.m===R.mode));
  const gm=isGM(R.code); q("rl_secw").classList.toggle("hide",!gm); if(!gm) R.secret=false; q("rl_sec").checked=R.secret;
}
function paintTabs(){
  if(!R.panel) return;
  R.panel.querySelectorAll(".rl-tabs button").forEach(x=>x.classList.toggle("on",x.dataset.t===R.tab));
  q("rl_feed").classList.toggle("hide",R.tab!=="log"); q("rl_ini").classList.toggle("hide",R.tab!=="ini");
}
function paintFab(){
  const b=$("rl_badge"); if(!b) return; if(visible()) R.unread=0;
  b.classList.toggle("hide",!R.unread); b.textContent=R.unread>99?"99+":String(R.unread);
}
function feedItems(){
  const c=R.code, loc=readLocal();
  if(!c) return loc.filter(x=>!x.camp).slice(0,FEED_MAX);
  const rem=R.feed.filter(x=>!(x.oculto&&x.uid===AUTH.id));
  return rem.concat(loc.filter(x=>x.camp===c&&x.oculto)).sort((a,b)=>b.em-a.em).slice(0,FEED_MAX);
}
function paintFeed(){
  const box=q("rl_feed"); if(!box) return;
  const items=feedItems(), c=R.code, gmId=mestreId(c);
  box.textContent="";
  if(!items.length){ const p=document.createElement("p"); p.className="small";
    p.textContent=c?"Nenhuma rolagem ainda nesta campanha. O que for rolado aqui e nas fichas da campanha aparece para todos, ao vivo.":"Rolagens deste aparelho. Abra o mapa ou uma ficha que está numa campanha para rolar para a mesa.";
    box.appendChild(p); }
  for(const x of items){
    const row=document.createElement("div"); row.className="rl-it"+(x.uid===AUTH.id?" me":"")+(x.oculto?" sec":"")+(x.tipo==="turno"?" turn":"");
    const top=document.createElement("div"); top.className="rl-who";
    const w=document.createElement("b"); w.textContent=x.pers||x.quem||"?"; top.appendChild(w);
    if(x.pers&&x.quem&&x.pers!==x.quem){ const q=document.createElement("span"); q.className="small"; q.textContent="("+x.quem+")"; top.appendChild(q); }
    if(gmId&&x.uid===gmId){ const g=document.createElement("span"); g.className="gmt"; g.textContent="mestre"; top.appendChild(g); }
    if(x.oculto&&x.camp){ const g=document.createElement("span"); g.className="sct"; g.textContent="🔒 só você vê"; top.appendChild(g); }
    const t=document.createElement("span"); t.className="rl-t"; t.textContent=hm(x.em); top.appendChild(t);
    const tx=document.createElement("div"); tx.className="rl-tx"; tx.appendChild(safeFrag(x.txt));
    const tot=document.createElement("div"); tot.className="rl-tot"+(/class="crit"/.test(x.txt||"")?" is-crit":/class="fumble"/.test(x.txt||"")?" is-fumble":""); tot.textContent=String(x.total==null?"":x.total).slice(0,12);
    if(x.expr&&x.uid===(AUTH.id||"local")&&typeof x.expr==="string"){ const rb=document.createElement("button"); rb.className="rl-again"; rb.textContent="↻"; rb.title="Rolar de novo"; rb.setAttribute("aria-label","Rolar de novo: "+(x.lab||x.expr)); rb.onclick=()=>window.rlFree(x.expr,x.lab||x.expr); top.appendChild(rb); }
    row.appendChild(top); row.appendChild(tot); row.appendChild(tx); box.appendChild(row);
  }
  if(!c||isGM(c)){ if(items.length){ const b=document.createElement("button"); b.className="small"; b.style.marginTop="6px"; b.textContent=c?"Apagar registro da campanha":"Limpar histórico deste aparelho"; b.onclick=()=>rlClearLog(); box.appendChild(b); } }
}
function paintIni(){
  const box=q("rl_ini"); if(!box) return; const tl=q("rl_turn"), c=R.code;
  let lb=q("rl_inil"), fm=q("rl_inif");
  if(!lb){ box.innerHTML=`<div id="rl_inil"></div><div id="rl_inif"></div>`; lb=q("rl_inil"); fm=q("rl_inif"); }
  const cm=cmbOn(); tl.textContent=c&&cm?"· R"+(cm.rodada||1):"";
  const gm=isGM(c), fkey=c&&gm?c:"";
  if(fm.dataset.k!==fkey){ fm.dataset.k=fkey;
    fm.innerHTML=fkey?`<div class="rl-box"><h3>NPCs e monstros</h3>
    <div class="rl-row"><input id="rl_nn" placeholder="Nome (ex.: Goblin)" maxlength="36" style="flex:1;min-width:110px" onkeydown="if(event.key==='Enter')rlNpcAdd()"><label class="small">Bônus <input id="rl_nb" type="number" value="0" style="width:52px"></label><label class="small">Qtd. <input id="rl_nq" type="number" min="1" max="12" value="1" style="width:48px"></label></div>
    <div class="rl-row"><button onclick="rlNpcAdd()">+ Rolar e adicionar</button><button onclick="rlFromMap()" title="Põe na iniciativa os NPCs que estão no mapa">Puxar NPCs do mapa</button></div>
    <p class="small">Você pode corrigir qualquer número da lista. Empates ficam com quem tem maior bônus.</p></div>`:""; }
  if(!c){ lb.innerHTML=`<p class="small">A iniciativa fica na campanha. Abra o mapa ou uma ficha que está numa campanha.</p>`; return; }
  const a=document.activeElement; if(a&&lb.contains(a)&&a.tagName==="INPUT") return;
  const L=order(), mine=myIniTarget(c);
  let h="";
  if(cm){ const cur=R.ini[cm.vez]; h+=`<div class="rl-round">⚔️ Rodada <b>${esc(cm.rodada||1)}</b> · vez de <b>${esc(cur?cur.nome:"?")}</b></div>`; }
  h+=L.length?`<ol class="rl-ord">${L.map(([id,x])=>{ const can=gm||x.dono===AUTH.id;
      return `<li class="${cm&&cm.vez===id?"on":""}${x.npc?" npc":""}"><span class="v">${can?`<input type="number" value="${esc(+x.ini||0)}" onchange="rlIniSet('${esc(id)}',this.value)" aria-label="Iniciativa de ${esc(x.nome)}">`:`<b>${esc(+x.ini||0)}</b>`}</span><span class="n" title="${esc(x.nome)}">${esc(x.nome)}${x.npc?' <span class="small">NPC</span>':""}</span>${can?`<button class="rl-x" title="Tirar da iniciativa" aria-label="Tirar ${esc(x.nome)} da iniciativa" onclick="rlIniDel('${esc(id)}')">×</button>`:""}</li>`; }).join("")}</ol>`
    :`<p class="small">Ninguém rolou iniciativa ainda.${gm?" Peça aos jogadores para clicar em Iniciativa na ficha, e adicione os NPCs abaixo.":""}</p>`;
  h+=`<div class="rl-row">`;
  if(mine) h+=`<button class="primary" onclick="rlIniMine()">🎲 Iniciativa de ${esc(mine.nome)}</button>`;
  if(cm&&canTurn(c)) h+=`<button class="primary" onclick="rlNext()">${gm?"Próximo turno ▶":"Terminei meu turno ▶"}</button>`;
  if(gm&&!cm&&L.length) h+=`<button class="primary" onclick="rlStart()">⚔️ Começar combate</button>`;
  if(gm&&(cm||L.length)) h+=`<button class="${cm?"danger":""}" onclick="rlEnd()">${cm?"Encerrar combate":"Limpar lista"}</button>`;
  h+=`</div>`;
  if(!mine&&!gm) h+=`<p class="small">Para entrar na ordem, abra a ficha do seu personagem desta campanha e clique em Iniciativa.</p>`;
  lb.innerHTML=h;
}
function markTurn(){
  const cm=cmbOn(), v=cm&&R.code&&UI.screen==="map"?cm.vez:null;
  document.querySelectorAll(".mp-tok").forEach(el=>el.classList.toggle("rl-turn",!!v&&el.dataset.id===v));
}
function place(){
  if(!R.panel) return;
  const side=$("mp_side"), onMap=UI.screen==="map"&&side&&$("mp_stage")&&R.code;
  const dr=$("rl_drawer"), fab=$("rl_fab");
  if(onMap){
    let col=side.parentNode&&side.parentNode.classList.contains("rl-col")?side.parentNode:null;
    if(!col){ col=document.createElement("div"); col.className="rl-col"; side.parentNode.insertBefore(col,side); col.appendChild(side); }
    if(R.panel.parentNode!==col) col.insertBefore(R.panel,side);
    R.panel.classList.add("docked"); fab.classList.add("hide"); dr.classList.add("hide");
  } else {
    if(R.panel.parentNode!==dr) dr.appendChild(R.panel);
    R.panel.classList.remove("docked");
    const show=AUTH.in&&UI.screen!=="login"; fab.classList.toggle("hide",!show); dr.classList.toggle("hide",!(show&&R.open));
  }
  paintFab(); markTurn();
}
function sync(){
  ensureDom();
  const c=AUTH.in?screenCode():null;
  if(c!==R.code){
    stopSubs(); R.code=c; R.feed=[]; R.ini={}; R.cmb=null; R.unread=0; R.seenTs=0; R.secret=false;
    if(c){ info(c); subs(c); }
    paintAll();
  }
  place();
}

/* ---------- ganchos ---------- */
if(typeof window.mpOpen==="function"){ const _o=window.mpOpen; window.mpOpen=function(code){ R.mapCode=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"")||null; return _o.apply(this,arguments); }; }
if(typeof window.mpBack==="function"){ const _b=window.mpBack; window.mpBack=function(){ R.mapCode=null; const r=_b.apply(this,arguments); setTimeout(sync,0); return r; }; }
const _ra=renderAll;
renderAll=function(){ const r=_ra.apply(this,arguments); try{ sync(); }catch(e){ console.error("rolagens",e); } return r; };
const _lo=logout;
logout=function(){ stopSubs(); R.code=null; R.open=false; R.mapCode=null; R.feed=[]; R.ini={}; R.cmb=null; const r=_lo.apply(this,arguments); try{ sync(); }catch(e){} return r; };
new MutationObserver(()=>{ if(R.raf) return; R.raf=requestAnimationFrame(()=>{ R.raf=0; try{ if(UI.screen==="map") sync(); }catch(e){} }); }).observe(document.body,{childList:true,subtree:true});
document.addEventListener("keydown",ev=>{ if(ev.key==="Escape"&&R.open&&R.panel&&!R.panel.classList.contains("docked")&&!document.querySelector(".modal-bg:not(.hide)")) rlToggle(false); });
ensureDom(); try{ sync(); }catch(e){}
})();
