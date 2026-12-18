(function(){
/* Capacidade de carga (Livro do Jogador: FOR × 7,5 kg; Grande ×2, Miúdo ×½; Construção Poderosa conta um tamanho acima) */
function cargaInfo(){
  const r=raceObj()||{}, sb=(r.subs&&r.subs[S.subrace])||{};
  const tr=[...(r.traits||[]),...(sb.traits||[])].map(t=>(t[0]||"")+" "+(t[1]||"")).join(" ");
  const pod=/tamanho maior[^.]*carga|carga[^.]*tamanho maior/i.test(tr);
  const sz=String(sb.size||r.size||"Médio"); let mult=/Miúdo/.test(sz)?0.5:/Grande/.test(sz)?2:1; if(pod) mult*=2;
  const coins=["gp","sp","cp","ep","pl"].reduce((t,k)=>t+(+S[k]||0),0);
  return {cap:score("for")*7.5*mult,pod,coins,cw:coins/100};
}
window.cargaInfo=cargaInfo;
const _ri=renderInv;
renderInv=function(){ const r=_ri.apply(this,arguments);
  try{ const el=document.getElementById("s_inv"); if(!el) return r;
    const inv=(S.inv||[]).filter(x=>ITEMS[x.i]); const it=inv.reduce((t,x)=>t+wnum(ITEMS[x.i].w)*x.q,0);
    const c=cargaInfo(), tot=it+c.cw, pct=Math.min(100,Math.round(tot/c.cap*100)), over=tot>c.cap;
    const f=v=>String(Math.round(v*10)/10).replace(".",",");
    const d=document.createElement("div"); d.className="carga"+(over?" over":"");
    d.innerHTML=`<div class="small"><b>Carga:</b> ${f(tot)} de ${f(c.cap)} kg${c.cw>=0.1?` (inclui ${c.coins} moedas, ${f(c.cw)} kg)`:""}${c.pod?" · Construção Poderosa dobra a capacidade":""}</div>
      <div class="cbar" role="progressbar" aria-label="Carga" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      ${over?`<div class="small warn">Acima da capacidade. Até ${f(c.cap*2)} kg você só empurra, arrasta ou levanta, e o deslocamento cai para 1,5 m.</div>`:""}`;
    el.appendChild(d);
  }catch(e){ console.error("carga",e); }
  return r; };
/* Condições da ficha vão sozinhas para o token do personagem no mapa da campanha */
const SHEETC=["agarrado","amedrontado","atordoado","caido","cego","enfeiticado","envenenado","impedido","incapacitado","inconsciente","invisivel","paralisado","petrificado","surdo","concentrando"];
let lastC=null, cT=null;
function sheetConds(){ const c=(S.conds&&typeof S.conds==="object")?S.conds:{}; const L=SHEETC.filter(k=>k!=="concentrando"&&(!!c[k]||(k==="inconsciente"&&S.hp!=null&&S.hp<=0))); if(S.conc) L.push("concentrando"); return L; }
function pushConds(){ try{
  if(!S||!S.camp||!S.camp.id||!(AUTH.in&&AUTH.db&&AUTH.id)||UI.gm) return;
  const L=sheetConds(), key=S.camp.id+"|"+(UI.cid||"ragnar")+"|"+L.join(","); if(key===lastC) return; lastC=key;
  const ref=AUTH.db.doc(`campanhas/${S.camp.id}/tokens/${AUTH.id}~${UI.cid||"ragnar"}`);
  ref.get().then(d=>{ if(!d.exists) return; const cur=(d.data()||{}).cond||[]; const keep=(Array.isArray(cur)?cur:[]).filter(k=>!SHEETC.includes(k));
    const nv=keep.concat(L); if(JSON.stringify(nv)!==JSON.stringify(cur)) return ref.update({cond:nv,em:Date.now()}); }).catch(()=>{ lastC=null; });
}catch(e){} }
const _sv=save;
save=function(){ const r=_sv.apply(this,arguments); clearTimeout(cT); cT=setTimeout(pushConds,400); return r; };
window.save=save;
/* XP dado pelo mestre (campanhas/<C>/premios): o jogador vê um aviso na ficha e soma com um toque */
const XPW={id:null,un:null,list:[]};
function xpSub(code){ if(XPW.id===code) return; if(XPW.un){ try{XPW.un();}catch(e){} } XPW.id=code; XPW.list=[]; XPW.un=null;
  if(!code||!(AUTH.in&&AUTH.db&&AUTH.id)) { xpPaint(); return; }
  XPW.un=AUTH.db.collection(`campanhas/${code}/premios`).onSnapshot(s=>{ if(XPW.id!==code) return; XPW.list=s.docs.map(d=>({id:d.id,d:d.data()||{}})).sort((a,b)=>(a.d.em||0)-(b.d.em||0)); xpPaint(); },()=>{}); }
function xpPend(){ const got=(S&&S.xpGot)||[], since=Date.now()-36*3600e3; return UI.gm?[]:XPW.list.filter(x=>!got.includes(x.id)&&(x.d.em||0)>since&&+x.d.xp>0); }
function xpPaint(){ let el=document.getElementById("xp_offer"); const L=(UI.screen==="sheet"&&S&&S.camp&&S.camp.id===XPW.id)?xpPend():[];
  if(!L.length){ if(el) el.remove(); return; }
  if(!el){ el=document.createElement("div"); el.id="xp_offer"; el.setAttribute("role","status"); document.body.appendChild(el); }
  const x=L[0]; el.innerHTML=`<span>🏆 O mestre deu <b>${(+x.d.xp).toLocaleString("pt-BR")} XP</b>${x.d.nome?` <span class="small">(${escH(x.d.nome)})</span>`:""}${L.length>1?` <span class="small">+${L.length-1} outro${L.length>2?"s":""}</span>`:""}</span>
    <button class="primary" onclick="xpTake('${x.id}',true)">Somar na ficha</button><button onclick="xpTake('${x.id}',false)">Ignorar</button>`; }
window.xpTake=function(id,add){ const x=XPW.list.find(y=>y.id===id); if(!x) return; S.xpGot=(S.xpGot||[]).concat(id).slice(-60);
  if(add){ const old=+S.xp||0; S.xp=old+(+x.d.xp||0); if(typeof addLog==="function") addLog(`🏆 +${x.d.xp} XP (${escH(x.d.nome||"encontro")})`,"XP");
    const L=S.level||1; const nx=(typeof XP_TABLE!=="undefined")?XP_TABLE[L]:null; toast(`+${x.d.xp} XP${nx&&S.xp>=nx&&L<20?". Dá para subir de nível!":""}`); }
  save(); renderAll(); xpPaint(); };
const _raX=renderAll;
renderAll=function(){ const r=_raX.apply(this,arguments); try{ if(UI.screen==="sheet"&&S&&S.camp&&S.camp.id) xpSub(S.camp.id); xpPaint(); }catch(e){ console.error("xp",e); } return r; };
window.renderAll=renderAll;
/* Itens mágicos na ficha (S.magic: [{n,at,s,c,ob}]), com limite de 3 em sintonia */
window.mgAdd=function(i){ const d=RG&&RG.data&&RG.data.itens; const x=d&&d.itens[i]; if(!x) return; S.magic=S.magic||[];
  S.magic.push({n:x.n,at:!!x.at,s:false,c:"",ob:"",tr:String(x.tr||"").slice(0,90)}); save(); toast(`${x.n} na ficha de ${S.name||"personagem"}`); };
const mgMax=()=>3;
window.mgSint=function(k){ const m=(S.magic||[])[k]; if(!m) return; if(!m.s&&(S.magic.filter(x=>x.s).length>=mgMax())){ toast(`Já são ${mgMax()} itens em sintonia. Desfaça a sintonia de um antes.`); return; }
  m.s=!m.s; if(typeof addLog==="function") addLog(`${m.s?"✨ Em sintonia com":"Desfez a sintonia com"} <b>${escH(m.n)}</b>`,"✨"); save(); renderAll(); };
window.mgDel=function(k){ const m=(S.magic||[])[k]; if(!m) return; ask(`Tirar ${m.n} da ficha?`,"Tirar",()=>{ S.magic.splice(k,1); save(); renderAll(); }); };
window.mgSet=function(k,f,v){ const m=(S.magic||[])[k]; if(!m) return; m[f]=String(v).slice(0,80); save(); };
const _riM=renderInv;
renderInv=function(){ const r=_riM.apply(this,arguments);
  try{ const el=document.getElementById("s_inv"); const L=S.magic||[]; if(!el||!L.length) return r;
    const n=L.filter(x=>x.s).length; const d=document.createElement("div"); d.className="mg-box";
    d.innerHTML=`<div class="mg-h"><b>Itens mágicos</b> <span class="small">Sintonia ${n}/${mgMax()}</span></div>`+L.map((m,k)=>`<div class="mg-it"><span class="nm">${escH(m.n)}</span>
      ${m.at?`<button class="${m.s?"primary":""}" onclick="mgSint(${k})" aria-pressed="${m.s}">${m.s?"Em sintonia":"Sintonizar"}</button>`:"<span></span>"}
      <input value="${escH(m.c||"")}" placeholder="cargas/notas" aria-label="Cargas ou notas de ${escH(m.n)}" onchange="mgSet(${k},'c',this.value)">
      <button onclick="mgDel(${k})" aria-label="Tirar ${escH(m.n)}">✕</button></div>`).join("")+`<div class="small">Itens do SRD 5.2.1 (menu Regras, Itens mágicos). Um item que pede sintonia só funciona em sintonia.</div>`;
    el.appendChild(d);
  }catch(e){ console.error("magicos",e); }
  return r; };
/* Duplicar personagem: copia a ficha inteira para um novo personagem (sem a campanha) */
const _rc=renderChars;
renderChars=function(){ const r=_rc.apply(this,arguments);
  try{ const cards=document.querySelectorAll("#mc_grid .wz-char");
    CH.list.forEach((c,i)=>{ const el=cards[i]; if(!el||el.querySelector(".wz-dup")) return;
      el.removeAttribute("role"); el.removeAttribute("tabindex"); el.onkeydown=null; el.removeAttribute("onkeydown");
      const o=document.createElement("button"); o.className="wz-open"; o.setAttribute("aria-label","Abrir "+(c.name||"personagem")); o.onclick=e=>{ e.stopPropagation(); openChar(c.id); }; el.insertBefore(o,el.firstChild);
      const b=document.createElement("button"); b.className="wz-dup"; b.textContent="⧉"; b.title="Duplicar personagem"; b.setAttribute("aria-label","Duplicar "+(c.name||"personagem"));
      b.onclick=e=>{ e.stopPropagation(); dupChar(c.id); }; el.appendChild(b); }); }catch(e){ console.error("extras",e); }
  return r; };
window.renderChars=renderChars;
window.dupChar=async function(id){
  const src=readIdx().find(x=>x.id===id); if(!src) return;
  try{
    await loadChar(id);
    const d=structuredClone(S); delete d.camp; delete d._undo; delete d._ts;
    d.name=((S.name||src.name||"Personagem")+" (cópia)").slice(0,60);
    d.log=[{h:`⧉ Cópia de <b>${escH(S.name||src.name||"")}</b>`,t:new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}];
    if(AUTH.t){ clearTimeout(AUTH.t); pushCloud(); }
    const cid="c"+Date.now().toString(36); UI.cid=cid; S=d; syncLevel();
    CH.list.push({id:cid,name:S.name,desc:descOf(S)}); writeIdx(); save();
    UI.screen="chars"; renderAll(); toast(`${S.name} criado. Toque nele para abrir e renomear.`);
  }catch(e){ console.error("extras",e); toast("Não consegui duplicar"); }
};
})();
