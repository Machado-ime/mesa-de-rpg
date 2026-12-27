/* ===== COND/PDF/NOTAS (ext-cpn): condições, PDF da ficha oficial, diário e retrato =====
   Bloco independente: só envolve (wrap) rollD20, speed, hpMax, longRest e renderAll. */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const LV=()=>(typeof LEVEL!=="undefined"?+LEVEL:7)||7;
const PB=()=>(typeof PROF!=="undefined"?+PROF:3)||3;

/* ---------- 1. CONDIÇÕES (Livro do Jogador, apêndice A) ---------- */
const CONDS=[
 ["agarrado","Agarrado","Deslocamento 0. Termina se quem agarra ficar incapacitado ou for afastado."],
 ["amedrontado","Amedrontado","Desvantagem em testes de atributo e ataques enquanto a fonte do medo estiver à vista. Não pode se aproximar dela."],
 ["atordoado","Atordoado","Incapacitado, não se move, fala hesitante. Falha automática em resistências de FOR e DES. Ataques contra você têm vantagem."],
 ["caido","Caído","Só rasteja (custa o dobro). Desvantagem nos seus ataques. Ataques a até 1,5 m têm vantagem contra você; mais longe, desvantagem. Levantar custa metade do deslocamento."],
 ["cego","Cego","Falha automática em testes que dependem de visão. Seus ataques têm desvantagem; ataques contra você têm vantagem."],
 ["enfeiticado","Enfeitiçado","Não pode atacar quem o enfeitiçou nem mirá-lo com efeitos nocivos. Ele tem vantagem em testes sociais contra você."],
 ["envenenado","Envenenado","Desvantagem em jogadas de ataque e testes de atributo."],
 ["impedido","Impedido","Deslocamento 0. Seus ataques e resistências de DES têm desvantagem; ataques contra você têm vantagem."],
 ["incapacitado","Incapacitado","Não pode realizar ações nem reações."],
 ["inconsciente","Inconsciente","Incapacitado, não se move nem fala, larga o que segura e fica caído. Falha automática em FOR e DES. Ataques contra você têm vantagem; a até 1,5 m, todo acerto é crítico."],
 ["invisivel","Invisível","Seus ataques têm vantagem; ataques contra você têm desvantagem. Só é localizado por barulho ou rastros."],
 ["paralisado","Paralisado","Incapacitado, não se move nem fala. Falha automática em FOR e DES. Ataques contra você têm vantagem; a até 1,5 m, todo acerto é crítico."],
 ["petrificado","Petrificado","Vira pedra: incapacitado, não se move. Falha automática em FOR e DES, resistência a todo dano, imune a veneno e doença. Ataques contra você têm vantagem."],
 ["surdo","Surdo","Não ouve e falha automaticamente em testes que dependem de audição."]
];
const EXH=["","Desvantagem em testes de atributo","Deslocamento reduzido à metade","Desvantagem em ataques e resistências","PV máximos reduzidos à metade","Deslocamento 0","Morte"];
const INCAP=["incapacitado","atordoado","inconsciente","paralisado","petrificado"];
const NOMOVE=["agarrado","impedido","atordoado","inconsciente","paralisado","petrificado"];
function C(){ if(!S.conds||typeof S.conds!=="object") S.conds={}; return S.conds; }
function exh(){ return Math.max(0,Math.min(6,+(C().exh)||0)); }
function has(k){ if(k==="inconsciente"&&S.hp!==null&&S.hp<=0) return true; return !!C()[k]; }
function activeConds(){ const a=CONDS.filter(([k])=>has(k)).map(([k,n])=>n); if(exh()) a.push("Exaustão "+exh()); return a; }
window.cxActive=activeConds;

function rollKind(label,isAttack){
  if(isAttack) return {k:"atk"};
  const m=String(label).match(/^Resistência de (\S+)/); if(m) return {k:"save",a:m[1].toLowerCase()};
  if(/^Concentração/.test(label)) return {k:"save",a:"constituição"};
  if(label==="d20") return {k:"raw"};
  return {k:"check"};
}
function rollMods(kind){
  const adv=[],dis=[]; let fail="";
  const e=exh();
  if(kind.k==="atk"){
    if(has("envenenado")) dis.push("envenenado"); if(has("amedrontado")) dis.push("amedrontado");
    if(has("cego")) dis.push("cego"); if(has("caido")) dis.push("caído"); if(has("impedido")) dis.push("impedido");
    if(e>=3) dis.push("exaustão"); if(has("invisivel")) adv.push("invisível");
  } else if(kind.k==="check"){
    if(has("envenenado")) dis.push("envenenado"); if(has("amedrontado")) dis.push("amedrontado"); if(e>=1) dis.push("exaustão");
  } else if(kind.k==="save"){
    const fd=/^(força|destreza)/.test(kind.a);
    if(fd && ["atordoado","inconsciente","paralisado","petrificado"].some(has)) fail=CONDS.find(([k])=>["atordoado","inconsciente","paralisado","petrificado"].includes(k)&&has(k))[1].toLowerCase();
    if(/^destreza/.test(kind.a)&&has("impedido")) dis.push("impedido");
    if(e>=3) dis.push("exaustão");
  }
  return {adv,dis,fail};
}
if(typeof rollD20==="function"){
  const _roll=rollD20;
  rollD20=function(label,bonus,isAttack){
    const kind=rollKind(label,isAttack), m=rollMods(kind);
    if(m.fail){ addLog(`<b>${label}</b>: <span class="fumble">falha automática</span> (${esc(m.fail)})`,"✖"); return; }
    if(!m.adv.length&&!m.dis.length) return _roll.apply(this,arguments);
    const sa=UI.adv, sd=UI.dis;
    UI.adv=sa||m.adv.length>0; UI.dis=sd||m.dis.length>0;
    const why=[...m.adv.map(x=>"vant.: "+x),...m.dis.map(x=>"desv.: "+x)].join(", ");
    try{ return _roll.call(this,`${label} <span class="small">(${why})</span>`,bonus,isAttack); }
    finally{ UI.adv=sa; UI.dis=sd; }
  };
}
if(typeof speed==="function"){
  const _sp=speed;
  speed=function(){ let v=_sp.apply(this,arguments); const e=exh();
    if(NOMOVE.some(has)||e>=5) return 0; if(e>=2) v=v/2; return v; };
}
if(typeof hpMax==="function"){
  const _hm=hpMax;
  hpMax=function(){ const v=_hm.apply(this,arguments); return exh()>=4?Math.floor(v/2):v; };
}
if(typeof longRest==="function"){
  const _lr=longRest;
  longRest=function(){ const e=exh(); const r=_lr.apply(this,arguments);
    if(e>0){ C().exh=e-1; addLog(`😮‍💨 Descanso longo: exaustão ${e} → ${e-1} (se comeu e bebeu)`,"🌙"); renderAll(); }
    return r; };
}
window.cxToggle=function(k){
  const c=C(); c[k]=!c[k];
  if(c[k]&&INCAP.includes(k)&&S.conc){ toast(`${S.conc} terminou: ${CONDS.find(x=>x[0]===k)[1].toLowerCase()} quebra a concentração`); addLog(`🔵 Concentração em <b>${esc(S.conc)}</b> perdida (${k})`,"—"); S.conc=null; }
  if(k==="inconsciente"&&c[k]) c.caido=true;
  addLog(`${c[k]?"⚠️ Ficou":"✔️ Deixou de estar"} <b>${CONDS.find(x=>x[0]===k)[1].toLowerCase()}</b>`, c[k]?"⚠️":"✔️");
  save(); renderAll();
};
window.cxExh=function(n){ const c=C(), old=exh(); c.exh=(n===old)?n-1:n; c.exh=Math.max(0,c.exh);
  addLog(`Exaustão: <b>${c.exh}</b>${c.exh?" ("+EXH[c.exh].toLowerCase()+")":""}`, "E"+c.exh); save(); renderAll(); };
window.cxClear=function(){ S.conds={}; addLog("✔️ Todas as condições removidas","✔️"); save(); renderAll(); };
window.cxConcCheck=function(){ const d=+S.lastDmg||0; const cd=Math.max(10,Math.floor(d/2)); rollD20(`Concentração (CON) CD ${cd}`, M("con")+aura()); };

function cxEffects(){
  const out=[], e=exh();
  CONDS.forEach(([k,n,d])=>{ if(has(k)) out.push(`<p><b>${n}${k==="inconsciente"&&S.hp<=0&&!C().inconsciente?" (0 PV)":""}:</b> ${d}</p>`); });
  if(e) out.push(`<p><b>Exaustão ${e}:</b> ${EXH.slice(1,e+1).join("; ")}.</p>`);
  return out.join("");
}
function renderConds(){
  const mesa=document.querySelector("#useMode .mesa"); if(!mesa) return;
  let card=$("cx_card");
  if(!card){ card=document.createElement("div"); card.className="paper"; card.id="cx_card"; mesa.insertBefore(card,mesa.firstChild); }
  const e=exh(), any=activeConds().length;
  card.innerHTML=`<h2>Condições ${any?`<span class="small">(${any} ativa${any>1?"s":""})</span>`:""}</h2>
   <div class="cx-grid">${CONDS.map(([k,n])=>`<button class="${C()[k]?"on":""}" aria-pressed="${!!C()[k]}" onclick="cxToggle('${k}')">${n}</button>`).join("")}</div>
   <div class="cx-exh"><span class="small" style="margin-right:4px">Exaustão</span>${[1,2,3,4,5,6].map(i=>`<button class="${i<=e?"on":""}" title="${EXH[i]}" onclick="cxExh(${i})">${i}</button>`).join("")}</div>
   ${S.conc?`<div class="cx-conc">🔵 Concentrando em <b>${esc(S.conc)}</b>. Ao sofrer dano: resistência de CON CD ${Math.max(10,Math.floor((+S.lastDmg||0)/2))}. <button onclick="cxConcCheck()">Testar</button> <button onclick="S.conc=null;save();renderAll()">Encerrar</button></div>`:`<div class="small" style="margin-top:8px">Concentração: nenhuma magia ativa.</div>`}
   <div class="cx-desc">${any?cxEffects():"Nenhuma condição. Toque numa condição para ativá-la: desvantagens, falhas automáticas e deslocamento já entram nas rolagens e na ficha."}</div>
   ${any?`<button class="small" style="margin-top:6px" onclick="cxClear()">Limpar todas</button>`:""}`;
  // faixa de alerta no topo da ficha
  const sheet=$("sheet"); if(!sheet) return;
  let bar=$("cx_bar");
  if(!bar){ bar=document.createElement("div"); bar.id="cx_bar"; bar.className="cx-bar"; sheet.parentNode.insertBefore(bar,sheet); }
  bar.classList.toggle("hide",!any);
  if(any){
    const sum=[]; const ka=rollMods({k:"atk"}), kc=rollMods({k:"check"});
    if(ka.dis.length) sum.push("ataques com desvantagem"); if(ka.adv.length&&!ka.dis.length) sum.push("ataques com vantagem");
    if(kc.dis.length) sum.push("testes de atributo com desvantagem");
    if(rollMods({k:"save",a:"força"}).fail) sum.push("falha automática em FOR e DES");
    if(INCAP.some(has)) sum.push("sem ações nem reações");
    if(speed()===0) sum.push("deslocamento 0");
    if(e>=4) sum.push("PV máximos pela metade"); if(e>=6) sum.push("MORTE por exaustão");
    bar.innerHTML=`<b>Condições:</b> ${activeConds().map(n=>`<span class="cx-chip">${esc(n)}</span>`).join("")}<span class="cx-eff">${sum.join(" · ")||"Veja os efeitos no quadro Condições."}</span>`;
  }
}

/* ---------- 5. DIÁRIO E RETRATO ---------- */
function J(){ if(!Array.isArray(S.journal)) S.journal=[]; return S.journal; }
function L(){ if(!S.look||typeof S.look!=="object") S.look={}; return S.look; }
const today=()=>{ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const fmtD=s=>{ const m=String(s||"").match(/^(\d{4})-(\d\d)-(\d\d)$/); return m?`${m[3]}/${m[2]}/${m[1]}`:esc(s); };
const JUI={edit:null};
window.jrSave=function(){
  const d=$("jr_d").value||today(), t=$("jr_t").value.trim(), x=$("jr_x").value.trim();
  if(!t&&!x){ toast("Escreva um título ou o texto da entrada"); return; }
  if(JUI.edit){ const e=J().find(y=>y.id===JUI.edit); if(e){ e.d=d; e.t=t; e.x=x; } JUI.edit=null; toast("Entrada atualizada"); }
  else { J().unshift({id:Date.now().toString(36),d,t,x}); toast("Entrada salva no diário"); }
  J().sort((a,b)=>String(b.d).localeCompare(String(a.d)));
  save(); renderJournal();
};
window.jrEdit=function(id){ JUI.edit=id; renderJournal(); const f=$("jr_t"); if(f) f.focus(); };
window.jrCancel=function(){ JUI.edit=null; renderJournal(); };
window.jrDel=function(id){ const e=J().find(y=>y.id===id); ask(`Apagar a entrada "${(e&&e.t)||"sem título"}" do diário?`,"Apagar",()=>{ S.journal=J().filter(y=>y.id!==id); save(); renderJournal(); }); };
window.jrFromNotes=function(){ const n=(S.notes||"").trim(); if(!n){ toast("As anotações da sessão estão vazias"); return; }
  J().unshift({id:Date.now().toString(36),d:today(),t:"Sessão de "+fmtD(today()),x:n}); S.notes=""; const u=$("u_notes"); if(u) u.value="";
  save(); renderJournal(); toast("Anotações movidas para o diário"); };
function renderJournal(){
  const mesa=document.querySelector("#useMode .mesa"); if(!mesa) return;
  let card=$("jr_card");
  if(!card){ card=document.createElement("div"); card.className="paper"; card.id="jr_card"; mesa.appendChild(card); }
  const e=JUI.edit?J().find(y=>y.id===JUI.edit):null;
  card.innerHTML=`<h2>Diário de campanha <span class="small">(${J().length} entrada${J().length===1?"":"s"})</span></h2>
   <div class="jr-form">
    <div class="row"><input type="date" id="jr_d" aria-label="Data da sessão" style="width:150px" value="${esc(e?e.d:today())}"><input id="jr_t" placeholder="Título (ex.: Sessão 4, a cripta)" style="flex:1" value="${esc(e?e.t:"")}"></div>
    <textarea id="jr_x" placeholder="O que aconteceu, NPCs, pistas, saques, pendências…" style="min-height:90px">${esc(e?e.x:"")}</textarea>
    <div class="row"><button class="primary" onclick="jrSave()">${e?"Salvar alteração":"Adicionar ao diário"}</button>${e?`<button onclick="jrCancel()">Cancelar</button>`:`<button onclick="jrFromNotes()" title="Cria uma entrada com o texto de Anotações da sessão">Arquivar anotações da sessão</button>`}</div>
   </div>
   <div style="margin-top:6px">${J().map(y=>`<div class="jr-entry"><div class="h"><span><b>${esc(y.t||"Sem título")}</b> <span class="small">${fmtD(y.d)}</span></span><span class="row"><button class="small" onclick="jrEdit('${y.id}')">Editar</button><button class="small" onclick="jrDel('${y.id}')" title="Apagar">×</button></span></div>${y.x?`<div class="x">${esc(y.x)}</div>`:""}</div>`).join("")||`<p class="small">Nenhuma entrada ainda. Ao fim de cada sessão, registre o que aconteceu: o diário vai junto no PDF.</p>`}</div>`;
}
const LOOK=[["idade","Idade"],["altura","Altura"],["peso","Peso"],["olhos","Olhos"],["pele","Pele"],["cabelo","Cabelo"]];
window.ptLook=function(k,v){ L()[k]=v; save(); };
window.ptText=function(k,v){ S[k]=v; save(); };
window.ptPick=function(inp){
  const f=inp.files&&inp.files[0]; if(!f) return;
  if(!/^image\//.test(f.type)){ toast("Escolha uma imagem (JPG, PNG, WEBP)"); return; }
  const url=URL.createObjectURL(f), img=new Image();
  img.onload=()=>{ const mx=360, sc=Math.min(1,mx/Math.max(img.width,img.height)); const w=Math.round(img.width*sc), h=Math.round(img.height*sc);
    const cv=document.createElement("canvas"); cv.width=w; cv.height=h; const g=cv.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,w,h); g.drawImage(img,0,0,w,h);
    S.portrait=cv.toDataURL("image/jpeg",0.82); S.portraitWH=[w,h]; URL.revokeObjectURL(url); inp.value=""; save(); renderPortrait(); toast("Retrato salvo"); };
  img.onerror=()=>{ toast("Não consegui abrir essa imagem"); URL.revokeObjectURL(url); };
  img.src=url;
};
window.ptDel=function(){ ask("Remover o retrato do personagem?","Remover",()=>{ S.portrait=""; S.portraitWH=null; save(); renderPortrait(); }); };
function renderPortrait(){
  const mesa=document.querySelector("#useMode .mesa"); if(!mesa) return;
  let card=$("pt_card");
  if(!card){ card=document.createElement("div"); card.className="paper"; card.id="pt_card"; mesa.appendChild(card); }
  const has=!!S.portrait;
  card.innerHTML=`<h2>Retrato e aparência</h2>
   <div class="pt-wrap">
    <div><div class="pt-img" id="pt_img" style="${has?`background-image:url('${S.portrait}')`:""}">${has?"":"Sem retrato"}</div>
     <div class="row" style="margin-top:6px"><button onclick="$('pt_file').click()">${has?"Trocar":"🖼️ Enviar imagem"}</button>${has?`<button onclick="ptDel()" title="Remover retrato">×</button>`:""}</div>
     <input type="file" id="pt_file" accept="image/*" class="hide" onchange="ptPick(this)"></div>
    <div class="pt-look">${LOOK.map(([k,n])=>`<label>${n}<input value="${esc(L()[k]||"")}" oninput="ptLook('${k}',this.value)"></label>`).join("")}</div>
   </div>
   <label style="display:block;margin-top:8px">História do personagem<textarea oninput="ptText('backstory',this.value)" style="min-height:80px">${esc(S.backstory||"")}</textarea></label>
   <label style="display:block">Aliados e organizações<textarea oninput="ptText('allies',this.value)" style="min-height:50px">${esc(S.allies||"")}</textarea></label>
   <label style="display:block">Tesouro<textarea oninput="ptText('treasure',this.value)" style="min-height:40px">${esc(S.treasure||"")}</textarea></label>`;
}

/* ---------- 2. PDF NO FORMATO DA FICHA OFICIAL ---------- */
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const WIN={"€":128,"‚":130,"„":132,"…":133,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"™":153};
function enc(s){ let o=""; for(const ch of String(s==null?"":s)){ const c=ch.codePointAt(0);
  if(c===10||c===13||c===9){ o+=" "; continue; }
  if(c>=32&&c<127){ o+=(ch==="("||ch===")"||ch==="\\")?"\\"+ch:ch; continue; }
  let b=WIN[ch]||(c>=160&&c<=255?c:0); if(ch==="→") { o+="->"; continue; } if(ch==="×"){ b=215; }
  if(b) o+="\\"+b.toString(8).padStart(3,"0"); }
  return o; }
function tw(s,size,bold){ let w=0; for(const ch of String(s)){ const c=ch.codePointAt(0); w+=(c>=32&&c<127?HW[c-32]:c>=192&&c<=221?700:556); } return w*size/1000*(bold?1.06:1); }
function pdfDoc(){
  const pages=[], images=[];
  const H=842;
  function page(){
    const ops=[]; const p={ops};
    const Y=y=>(H-y).toFixed(2), N=v=>(+v).toFixed(2);
    p.rect=(x,y,w,h,o={})=>{ const r=o.r||0, lw=o.lw==null?1:o.lw;
      ops.push(`${N(lw)} w`); if(o.fill!=null) ops.push(`${o.fill} g`); if(o.stroke!=null) ops.push(`${o.stroke} G`);
      if(!r) ops.push(`${N(x)} ${Y(y+h)} ${N(w)} ${N(h)} re`);
      else { const k=0.5523*r, x2=x+w, y2=y+h;
        ops.push(`${N(x+r)} ${Y(y)} m ${N(x2-r)} ${Y(y)} l ${N(x2-r+k)} ${Y(y)} ${N(x2)} ${Y(y+r-k)} ${N(x2)} ${Y(y+r)} c ${N(x2)} ${Y(y2-r)} l ${N(x2)} ${Y(y2-r+k)} ${N(x2-r+k)} ${Y(y2)} ${N(x2-r)} ${Y(y2)} c ${N(x+r)} ${Y(y2)} l ${N(x+r-k)} ${Y(y2)} ${N(x)} ${Y(y2-r+k)} ${N(x)} ${Y(y2-r)} c ${N(x)} ${Y(y+r)} l ${N(x)} ${Y(y+r-k)} ${N(x+r-k)} ${Y(y)} ${N(x+r)} ${Y(y)} c h`); }
      ops.push(o.fill!=null?(o.noStroke?"f":"B"):"S"); ops.push("0 g 0 G"); };
    p.circle=(cx,cy,r,o={})=>{ p.rect(cx-r,cy-r,2*r,2*r,Object.assign({r},o)); };
    p.line=(x1,y1,x2,y2,lw=0.5,gray=0)=>ops.push(`${N(lw)} w ${gray} G ${N(x1)} ${Y(y1)} m ${N(x2)} ${Y(y2)} l S 0 G`);
    p.text=(x,y,s,o={})=>{ const size=o.size||8, f=o.font||"R"; s=String(s==null?"":s);
      if(o.max){ while(s.length>1&&tw(s,size,f!=="R")>o.max) s=s.slice(0,-2)+"…"; }
      const w=tw(s,size,f!=="R"); const xx=o.align==="c"?x-w/2:o.align==="r"?x-w:x;
      ops.push(`BT /${f} ${N(size)} Tf ${o.gray!=null?o.gray+" g ":""}${N(xx)} ${Y(y)} Td (${enc(s)}) Tj ET 0 g`); return w; };
    p.wrapLines=(s,w,size,bold)=>{ const out=[]; String(s||"").split(/\n/).forEach(par=>{ let line=""; par.split(/\s+/).filter(Boolean).forEach(word=>{ const t=line?line+" "+word:word; if(tw(t,size,bold)>w&&line){ out.push(line); line=word; } else line=t; }); out.push(line); }); return out; };
    p.wrap=(x,y,w,s,o={})=>{ const size=o.size||7.5, lh=o.lh||size*1.25; const lines=p.wrapLines(s,w,size,o.font&&o.font!=="R");
      let i=0; for(;i<lines.length;i++){ if(o.maxY&&y+lh>o.maxY) break; p.text(x,y+size,lines[i],{size,font:o.font}); y+=lh; }
      return {y,rest:lines.slice(i)}; };
    p.image=(id,x,y,w,h)=>ops.push(`q ${N(w)} 0 0 ${N(h)} ${N(x)} ${Y(y+h)} cm /${id} Do Q`);
    pages.push(p); return p;
  }
  function addImage(dataUrl,w,h){ const b64=dataUrl.split(",")[1]; const bin=atob(b64); const id="Im"+(images.length+1); images.push({id,bin,w,h}); return id; }
  function build(){
    const objs=[]; const add=s=>{ objs.push(s); return objs.length; };
    const fR=add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    const fB=add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    const fT=add("<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>");
    const imgRefs=images.map(im=>`/${im.id} ${add(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bin.length} >>\nstream\n${im.bin}\nendstream`)} 0 R`).join(" ");
    const pagesId=objs.length+1+pages.length*2+0; // calculado abaixo
    const kids=[];
    const pagesObjIndex=objs.length+1; add("PAGES");
    pages.forEach(p=>{ const content=p.ops.join("\n"); const cid=add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      kids.push(add(`<< /Type /Page /Parent ${pagesObjIndex} 0 R /MediaBox [0 0 595 842] /Contents ${cid} 0 R /Resources << /Font << /R ${fR} 0 R /B ${fB} 0 R /T ${fT} 0 R >> /XObject << ${imgRefs} >> >> >>`)); });
    objs[pagesObjIndex-1]=`<< /Type /Pages /Kids [${kids.map(k=>k+" 0 R").join(" ")}] /Count ${kids.length} >>`;
    const info=add(`<< /Title (${enc("Ficha de "+(S.name||"personagem"))}) /Producer (Mesa de RPG) >>`);
    const cat=add(`<< /Type /Catalog /Pages ${pagesObjIndex} 0 R >>`);
    let out="%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"; const offs=[];
    objs.forEach((o,i)=>{ offs.push(out.length); out+=`${i+1} 0 obj\n${o}\nendobj\n`; });
    const xref=out.length;
    out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offs.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("");
    out+=`trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const u=new Uint8Array(out.length); for(let i=0;i<out.length;i++) u[i]=out.charCodeAt(i)&255; return u;
  }
  return {page,addImage,build};
}
const txt=id=>{ const e=$(id); return e?(e.value!==undefined&&e.tagName!=="DIV"&&e.tagName!=="TD"?e.value:e.textContent).trim():""; };
function sheetData(){
  // garante que a ficha de uso está calculada (sem trocar de tela)
  try{ renderUse(); }catch(e){}
  const rows=sel=>[...document.querySelectorAll(sel)].map(b=>({on:!!b.querySelector("i.o.on"),v:(b.querySelector(".v")||{}).textContent||"",n:(b.querySelector("span:last-child")||{}).textContent||""}));
  const atk=[...document.querySelectorAll("#s_atk tr")].map(tr=>{ const td=tr.querySelectorAll("td"); if(td.length<3) return null;
    const name=[...td[0].childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim(); return [name,td[1].textContent.trim(),td[2].textContent.trim().replace(/\s+/g," ")]; }).filter(Boolean);
  const feats=[...document.querySelectorAll("#s_feats details.feat")].map(d=>{ const s=d.querySelector("summary"); const n=[...s.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join("").trim(); return [n,(d.querySelector("p")||{}).textContent||""]; });
  const inv=(typeof ITEMS!=="undefined"?(S.inv||[]).filter(x=>ITEMS[x.i]).map(x=>`${x.q>1?x.q+"× ":""}${ITEMS[x.i].n}${x.m?" +"+x.m:""}${x.e?" (em uso)":""}`):[]);
  return {saves:rows("#s_saves .srow"),skills:rows("#s_skills .srow"),atk,feats,inv,
    cls:txt("s_class"),bg:txt("s_bg"),race:txt("s_race"),align:txt("s_align"),
    ac:txt("s_ac"),acNote:txt("s_acNote"),init:txt("s_init"),speed:txt("s_speed"),passive:txt("s_passive"),
    profs:[...document.querySelectorAll("#s_profs p")].map(e=>e.textContent).join("\n"),atkNotes:txt("s_atkNotes"),aura:txt("s_auraNote")};
}
const PAL_SLOTS={1:[],2:[2],3:[3],4:[3],5:[4,2],6:[4,2],7:[4,3],8:[4,3],9:[4,3,2],10:[4,3,2],11:[4,3,3],12:[4,3,3],13:[4,3,3,1],14:[4,3,3,1],15:[4,3,3,2],16:[4,3,3,2],17:[4,3,3,3,1],18:[4,3,3,3,1],19:[4,3,3,3,2],20:[4,3,3,3,2]};
function spellLevel(n){ if(typeof SPELLS!=="undefined"&&SPELLS[n]) return SPELLS[n][0]; if(typeof spellRow==="function"){ const r=spellRow(n); if(r) return r[1]; } return 1; }
function label(p,x,y,w,s){ p.text(x+w/2,y,s.toUpperCase(),{size:5.6,font:"B",align:"c",max:w-4}); }
function box(p,x,y,w,h,lbl,o={}){ p.rect(x,y,w,h,{r:o.r==null?6:o.r,lw:o.lw||1.1,fill:o.fill}); if(lbl) label(p,x,y+h-3,w,lbl); }

function buildPDF(){
  const D=sheetData(), doc=pdfDoc();
  const M0=24, W=547;
  /* ---- página 1 ---- */
  let p=doc.page();
  const head=(p,fields,title)=>{
    p.text(M0,30,"DUNGEONS & DRAGONS",{size:7,font:"B",gray:0.35});
    box(p,M0,36,200,46,"",{r:6}); p.text(M0+8,64,S.name||"",{size:15,font:"T",max:184}); p.line(M0+8,68,M0+192,68,0.5,0.4); p.text(M0+8,77,title,{size:5.6,font:"B"});
    box(p,232,30,339,58,"",{r:6});
    fields.forEach(([v,l],i)=>{ const cx=240+(i%3)*110, cy=36+Math.floor(i/3)*26; p.text(cx,cy+11,v,{size:8.5,max:104}); p.line(cx,cy+14,cx+104,cy+14,0.5,0.4); p.text(cx,cy+21,l.toUpperCase(),{size:5.2,font:"B",gray:0.3}); });
  };
  head(p,[[D.cls,"Classe e nível"],[D.bg,"Antecedente"],[S.player||"","Nome do jogador"],[D.race,"Raça"],[D.align,"Tendência"],[String(S.xp||0),"Pontos de experiência"]],"NOME DO PERSONAGEM");
  const top=98;
  // coluna 1: atributos
  const ATT=(typeof ATTRS!=="undefined"?ATTRS:[]);
  ATT.forEach(([k,n],i)=>{ const y=top+i*76; box(p,M0,y,58,70,"",{r:6}); p.text(M0+29,y+10,n.toUpperCase(),{size:5.8,font:"B",align:"c",max:54});
    p.text(M0+29,y+38,sgn(M(k)),{size:20,font:"B",align:"c"}); p.rect(M0+14,y+50,30,15,{r:7,fill:1,lw:0.9}); p.text(M0+29,y+61,String(score(k)),{size:9,align:"c"}); });
  const c1x=M0+64, c1w=218-6-(M0+64);
  p.circle(c1x+10,top+10,9,{fill:1,lw:1}); if(S.insp) p.text(c1x+10,top+14,"X",{size:10,font:"B",align:"c"}); p.rect(c1x+20,top+2,c1w-20,16,{r:4,lw:0.8}); p.text(c1x+26,top+13,"INSPIRAÇÃO",{size:6.5,font:"B"});
  p.circle(c1x+10,top+34,9,{fill:1,lw:1}); p.text(c1x+10,top+37.5,sgn(PB()),{size:9,font:"B",align:"c"}); p.rect(c1x+20,top+26,c1w-20,16,{r:4,lw:0.8}); p.text(c1x+26,top+37,"BÔNUS DE PROFICIÊNCIA",{size:6.5,font:"B"});
  let y=top+50; const lineRow=(r,yy)=>{ p.circle(c1x+8,yy-2.5,2.6,{fill:r.on?0:1,lw:0.6}); p.text(c1x+15,yy,r.v,{size:7,font:"B"}); p.line(c1x+14,yy+1.5,c1x+28,yy+1.5,0.4,0.5); p.text(c1x+31,yy,r.n,{size:7,max:c1w-36}); };
  const svH=D.saves.length*10.5+22; box(p,c1x,y,c1w,svH,"Testes de resistência"); D.saves.forEach((r,i)=>lineRow(r,y+11+i*10.5)); y+=svH+6;
  const skH=D.skills.length*10.4+18; box(p,c1x,y,c1w,skH,"Perícias"); D.skills.forEach((r,i)=>lineRow(r,y+11+i*10.4)); y+=skH+6;
  const yA=Math.max(y,top+6*76);
  p.circle(M0+11,yA+10,10,{fill:1,lw:1}); p.text(M0+11,yA+13.5,D.passive,{size:9,font:"B",align:"c"}); p.rect(M0+22,yA+2,c1x+c1w-M0-22,16,{r:4,lw:0.8}); p.text(M0+28,yA+13,"SABEDORIA PASSIVA (PERCEPÇÃO)",{size:6.5,font:"B"});
  box(p,M0,yA+26,c1x+c1w-M0,818-yA-26,"Outras proficiências e idiomas"); p.wrap(M0+6,yA+32,c1x+c1w-M0-12,D.profs,{size:7.2,maxY:818-12});
  // coluna 2
  const c2x=218, c2w=172;
  box(p,c2x,top,c2w,250,"",{fill:0.9,r:6});
  const trio=[[D.ac,"Classe de armadura"],[D.init,"Iniciativa"],[D.speed,"Deslocamento"]];
  trio.forEach(([v,l],i)=>{ const x=c2x+6+i*55; p.rect(x,top+6,50,46,{r:i===0?14:6,fill:1,lw:1}); p.text(x+25,top+30,v,{size:i===2?11:16,font:"B",align:"c"}); p.text(x+25,top+40,l.toUpperCase(),{size:4.6,font:"B",align:"c",max:46}); });
  if(D.acNote) p.text(c2x+31,top+50,D.acNote,{size:4.6,align:"c"});
  p.rect(c2x+6,top+58,c2w-12,62,{r:6,fill:1,lw:1}); p.text(c2x+12,top+67,"Pontos de vida máximos",{size:6,gray:0.35}); p.text(c2x+c2w-12,top+67,String(hpMax()),{size:8,font:"B",align:"r"});
  p.line(c2x+12,top+69,c2x+c2w-12,top+69,0.4,0.5); p.text(c2x+c2w/2,top+98,String(S.hp==null?hpMax():S.hp),{size:22,font:"B",align:"c"}); label(p,c2x+6,top+116,c2w-12,"Pontos de vida atuais");
  p.rect(c2x+6,top+124,c2w-12,40,{r:6,fill:1,lw:1}); p.text(c2x+c2w/2,top+149,String(S.temp||0),{size:15,font:"B",align:"c"}); label(p,c2x+6,top+160,c2w-12,"Pontos de vida temporários");
  const hw=(c2w-18)/2;
  p.rect(c2x+6,top+170,hw,58,{r:6,fill:1,lw:1}); p.text(c2x+12,top+180,`Total  ${LV()}d10`,{size:6.5,gray:0.3}); p.text(c2x+6+hw/2,top+206,`${LV()-(+S.hdUsed||0)}/${LV()}`,{size:13,font:"B",align:"c"}); label(p,c2x+6,top+224,hw,"Dados de vida");
  const dx=c2x+12+hw; p.rect(dx,top+170,hw,58,{r:6,fill:1,lw:1});
  [["SUCESSOS",(S.death||{}).s||0],["FALHAS",(S.death||{}).f||0]].forEach(([l,n],j)=>{ const yy=top+186+j*16; p.text(dx+5,yy,l,{size:5.6,font:"B"}); for(let i=0;i<3;i++) p.circle(dx+hw-34+i*11,yy-2.3,3.6,{fill:i<n?0:1,lw:0.7}); });
  label(p,dx,top+224,hw,"Testes contra a morte");
  const ac2=activeConds(); if(ac2.length) p.text(c2x+c2w/2,top+243,"Condições: "+ac2.join(", "),{size:6,font:"B",align:"c",max:c2w-10});
  // ataques
  y=top+258; const atkH=178; box(p,c2x,y,c2w,atkH,"Ataques e magias");
  p.text(c2x+6,y+10,"NOME",{size:5.5,font:"B",gray:0.35}); p.text(c2x+84,y+10,"BÔNUS",{size:5.5,font:"B",gray:0.35}); p.text(c2x+110,y+10,"DANO/TIPO",{size:5.5,font:"B",gray:0.35});
  let ay=y+14; D.atk.slice(0,8).forEach(([n,b,d])=>{ p.rect(c2x+5,ay,76,11,{r:1.5,fill:0.93,noStroke:true,lw:0}); p.rect(c2x+83,ay,24,11,{r:1.5,fill:0.93,noStroke:true,lw:0}); p.rect(c2x+109,ay,c2w-114,11,{r:1.5,fill:0.93,noStroke:true,lw:0});
    p.text(c2x+7,ay+8,n,{size:6.6,max:72}); p.text(c2x+95,ay+8,b,{size:6.6,align:"c"}); p.text(c2x+111,ay+8,d,{size:6.2,max:c2w-118}); ay+=13; });
  p.wrap(c2x+6,ay+2,c2w-12,D.atkNotes,{size:6.4,maxY:y+atkH-10});
  // equipamento
  y+=atkH+6; const eqH=818-y; box(p,c2x,y,c2w,eqH,"Equipamento");
  [["PC",S.cp],["PP",S.sp],["PE",S.ep],["PO",S.gp],["PL",S.pl]].forEach(([l,v],i)=>{ const yy=y+8+i*26; p.rect(c2x+6,yy,36,22,{r:5,lw:0.9}); p.text(c2x+24,yy+10,String(v||0),{size:8,font:"B",align:"c"}); p.text(c2x+24,yy+18,l,{size:5.4,font:"B",align:"c",gray:0.35}); });
  let ey=y+8; const eqText=[...D.inv.map(s=>"• "+s), S.equip?"":""].filter(Boolean).join("\n");
  ey=p.wrap(c2x+48,ey,c2w-54,eqText,{size:6.6,maxY:y+eqH-40}).y+3;
  if(S.equip) p.wrap(c2x+48,ey,c2w-54,S.equip,{size:6.6,maxY:y+eqH-10});
  // coluna 3
  const c3x=396, c3w=175;
  box(p,c3x,top,c3w,236,"",{fill:0.9});
  const pers=[[S.traits,"Traços de personalidade",64],[S.ideals,"Ideais",50],[S.bonds,"Vínculos",50],[S.flaws,"Defeitos",50]];
  let py=top+5; pers.forEach(([v,l,h])=>{ p.rect(c3x+5,py,c3w-10,h,{r:5,fill:1,lw:0.9}); p.wrap(c3x+10,py+3,c3w-20,v||"",{size:6.6,maxY:py+h-10}); label(p,c3x+5,py+h-3,c3w-10,l); py+=h+4; });
  y=top+242; const ftH=818-y; box(p,c3x,y,c3w,ftH,"Características e habilidades");
  let fy=y+6; const overflow=[];
  D.feats.forEach(([n,d])=>{ if(overflow.length){ overflow.push([n,d]); return; }
    const lines=p.wrapLines(d,c3w-14,6.4); const need=9+lines.length*7.8;
    if(fy+need>y+ftH-12){ overflow.push([n,d]); return; }
    p.text(c3x+7,fy+7,n,{size:7,font:"B",max:c3w-14}); fy+=9; lines.forEach(l=>{ p.text(c3x+7,fy+6.4,l,{size:6.4}); fy+=7.8; }); fy+=2; });
  if(overflow.length) p.text(c3x+c3w-8,y+ftH-12,"continua na página 2 →",{size:5.6,align:"r",gray:0.35});

  /* ---- página 2: aparência e história ---- */
  p=doc.page(); const LK=L();
  head(p,[[LK.idade||"","Idade"],[LK.altura||"","Altura"],[LK.peso||"","Peso"],[LK.olhos||"","Olhos"],[LK.pele||"","Pele"],[LK.cabelo||"","Cabelo"]],"NOME DO PERSONAGEM");
  const lw2=262, rx=M0+lw2+10, rw=W-lw2-10;
  box(p,M0,top,lw2,270,"Aparência do personagem");
  if(S.portrait&&S.portraitWH){ const [iw,ih]=S.portraitWH; const sc=Math.min((lw2-16)/iw,(270-24)/ih); const w=iw*sc, h=ih*sc; const id=doc.addImage(S.portrait,iw,ih); p.image(id,M0+(lw2-w)/2,top+6+(270-24-h)/2,w,h); }
  box(p,rx,top,rw,270,"História do personagem"); p.wrap(rx+7,top+6,rw-14,S.backstory||"",{size:7.4,maxY:top+258});
  y=top+278; box(p,M0,y,lw2,250,"Aliados e organizações"); p.wrap(M0+7,y+6,lw2-14,S.allies||"",{size:7.4,maxY:y+238});
  box(p,rx,y,rw,250,"Características e talentos adicionais");
  let ox=y+6; const bottom2=y+238;
  if(ac2.length){ p.text(rx+7,ox+7,"Condições atuais",{size:7,font:"B"}); ox+=9; ox=p.wrap(rx+7,ox,rw-14,ac2.join(", "),{size:6.6,maxY:bottom2}).y+3; }
  overflow.forEach(([n,d])=>{ if(ox+16>bottom2) return; p.text(rx+7,ox+7,n,{size:7,font:"B",max:rw-14}); ox+=9; ox=p.wrap(rx+7,ox,rw-14,d,{size:6.6,maxY:bottom2}).y+2; });
  y+=258; box(p,M0,y,W,818-y,"Tesouro"); p.wrap(M0+7,y+6,W-14,S.treasure||"",{size:7.4,maxY:818-12});

  /* ---- página 3: magias ---- */
  p=doc.page();
  p.text(M0,30,"DUNGEONS & DRAGONS",{size:7,font:"B",gray:0.35});
  box(p,M0,36,200,46,""); p.text(M0+8,64,"Paladino",{size:15,font:"T"}); p.line(M0+8,68,M0+192,68,0.5,0.4); p.text(M0+8,77,"CLASSE CONJURADORA",{size:5.6,font:"B"});
  box(p,232,30,339,58,"");
  const dc=(typeof spellDC==="function")?spellDC():8+PB()+M("car");
  [["Carisma","Atributo de conjuração"],[String(dc),"CD de resistência"],[sgn(PB()+M("car")),"Bônus de ataque mágico"]].forEach(([v,l],i)=>{ const cx=240+i*110; p.text(cx+52,58,v,{size:14,font:"B",align:"c"}); p.text(cx+52,78,l.toUpperCase(),{size:5.2,font:"B",align:"c",gray:0.3}); });
  const slots=PAL_SLOTS[LV()]||[];
  const oath=(typeof OATH_SPELLS!=="undefined"?OATH_SPELLS:[]);
  const known=[...oath.map(n=>[n,"juramento"]),...(S.prepared||[]).map(n=>[n,"preparada"]),...(S.extraSpells||[]).map(n=>[n,"adicional"])];
  const byLv={0:(S.cantrips||[]).map(n=>[n,"truque"])}; known.forEach(([n,t])=>{ const l=spellLevel(n); (byLv[l]=byLv[l]||[]).push([n,t]); });
  const levels=[0,...slots.map((_,i)=>i+1)]; Object.keys(byLv).forEach(l=>{ if(!levels.includes(+l)) levels.push(+l); });
  const colW=(W-12)/3; let col=0, cy=top;
  const colY=[top,top,top];
  levels.sort((a,b)=>a-b).forEach(l=>{ const list=byLv[l]||[]; const rowsN=Math.max(l===0?6:8,list.length); const h=30+rowsN*12;
    col=colY.indexOf(Math.min(...colY)); const x=M0+col*(colW+6); cy=colY[col]; if(cy+h>818){ return; }
    p.rect(x,cy,colW,h,{r:6,lw:1.1}); p.rect(x,cy,26,22,{r:6,fill:0.15,lw:1}); p.text(x+13,cy+15,String(l),{size:12,font:"B",align:"c",gray:1});
    p.text(x+32,cy+10,l===0?"TRUQUES":"ESPAÇOS",{size:5.6,font:"B",gray:0.35});
    if(l){ const tot=slots[l-1]||0, used=+((S.used||{})["slot"+l])||0; p.text(x+32,cy+19,`total ${tot} · gastos ${Math.min(used,tot)}`,{size:7}); }
    list.forEach(([n,t],i)=>{ const yy=cy+34+i*12; if(l) p.circle(x+8,yy-2.6,3,{fill:t==="juramento"||t==="preparada"?0:1,lw:0.7}); p.text(x+(l?15:7),yy,n,{size:7,max:colW-60}); p.text(x+colW-6,yy,t,{size:5.6,align:"r",gray:0.4}); p.line(x+(l?15:7),yy+2,x+colW-6,yy+2,0.3,0.7); });
    for(let i=list.length;i<rowsN;i++){ const yy=cy+34+i*12; p.line(x+(l?15:7),yy+2,x+colW-6,yy+2,0.3,0.7); }
    colY[col]=cy+h+6; });
  p.text(M0,830,"• preparada ou de juramento (sempre preparada). Truques e magias adicionais vêm de talentos ou do Mestre.",{size:5.8,gray:0.35});

  /* ---- página 4+: diário ---- */
  const entries=J().slice().sort((a,b)=>String(a.d).localeCompare(String(b.d)));
  if(entries.length||(S.notes||"").trim()){
    const newPage=()=>{ const q=doc.page(); q.text(M0,40,"Diário de campanha",{size:16,font:"T"}); q.text(M0+W,40,S.name||"",{size:9,align:"r",gray:0.35}); q.line(M0,46,M0+W,46,0.8); return q; };
    p=newPage(); let jy=60;
    const all=[...entries]; if((S.notes||"").trim()) all.push({d:"",t:"Anotações em aberto",x:S.notes});
    all.forEach(e=>{ if(jy>790){ p=newPage(); jy=60; }
      p.text(M0,jy+9,`${e.d?fmtD(e.d)+"  ·  ":""}${e.t||"Sem título"}`,{size:9.5,font:"B",max:W}); jy+=14;
      let lines=p.wrapLines(e.x||"",W,8);
      while(lines.length){ const room=Math.max(0,Math.floor((812-jy)/10.4)); lines.slice(0,room).forEach(l=>{ p.text(M0,jy+8,l,{size:8}); jy+=10.4; }); lines=lines.slice(room); if(lines.length){ p=newPage(); jy=60; } }
      jy+=10; });
  }
  return doc.build();
}
window.exportPDF=async function(){
  let bytes; try{ bytes=buildPDF(); }catch(e){ console.error(e); toast("Não consegui gerar o PDF"); return; }
  const name=(S.name||"personagem").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\W+/g,"_")+"_ficha.pdf";
  if(AUTH.dl){ try{ await AUTH.dl.save({filename:name,data:bytes}); toast("PDF salvo"); }catch(e){ toast(e&&e.code==="declined"?"Download cancelado":"Não consegui salvar o PDF aqui"); } return; }
  if(window.claude){ toast("Download indisponível nesta visualização"); return; }
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
};
window.cxBuildPDF=buildPDF;

/* ---------- integração com a ficha ---------- */
function ensureHeaderBtn(){
  if($("btnPDF")) return; const bar=$("modesBar"); if(!bar) return;
  const b=document.createElement("button"); b.id="btnPDF"; b.textContent="📄 PDF"; b.title="Baixar a ficha em PDF no formato da ficha oficial"; b.onclick=()=>exportPDF();
  bar.parentNode.insertBefore(b,bar.nextSibling);
}
function renderExt(){
  ensureHeaderBtn();
  const sheet=UI.screen==="sheet"; const b=$("btnPDF"); if(b) b.classList.toggle("hide",!sheet);
  if(!UI.lado&&(!sheet||S.mode!=="use")) return;
  renderConds(); renderPortrait(); renderJournal();
}
if(typeof renderAll==="function"){
  const _ra=renderAll;
  renderAll=function(){ const r=_ra.apply(this,arguments); try{ renderExt(); }catch(e){ console.error("ext-cpn",e); } return r; };
}
// rolagens mudam o log sem renderAll; deslocamento muda ao alternar condições (já chama renderAll)
try{ renderAll(); }catch(e){}
})();
