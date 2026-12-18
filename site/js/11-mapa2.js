(function(){
"use strict";
/* Ferramentas do mapa: régua (só sua), áreas de magia (todos veem) e névoa de guerra (o mestre controla).
   Dados: campanhas/<C>/areas/<id> {tipo,x,y,ang,tam,cor,dono,donoNome,em}; campanhas/<C>/mapa/neblina {on,cols,rows,r}. */
const $$=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const CELL=48, M2=1.5; // 1 quadrado = 1,5 m
const T={tool:null,areaTipo:"circulo",areaTam:6,cor:"#e0533f",fogMode:"rev",ruler:null,draft:null,areas:{},fog:null,code:null,unA:null,unF:null};
window.MP2=T;
const MP=()=>window.MP||{};
const dims=()=>{ const m=MP().map; if(!m) return null; return {cols:clamp(+m.cols||24,4,80),rows:clamp(+m.rows||18,4,80)}; };
const online=()=>!!(AUTH.in&&AUTH.db&&AUTH.id);
const NOMES={circulo:"Círculo (raio)",cone:"Cone",linha:"Linha",cubo:"Cubo"};
const CORES=["#e0533f","#5b8fc7","#5fa35a","#d4a64a","#a06bd0"];

/* ---------- assinatura dos dados da campanha aberta ---------- */
function sync(){
  const code=MP().code&&MP().ready!==false?MP().code:null;
  if(code===T.code) return;
  if(T.unA){ try{T.unA();}catch(e){} T.unA=null; } if(T.unF){ try{T.unF();}catch(e){} T.unF=null; } if(T.unP){ try{T.unP();}catch(e){} T.unP=null; }
  T.pins={};
  T.code=code; T.areas={}; T.fog=null; T.tool=null; T.ruler=null; T.draft=null;
  if(!code||!online()) return;
  T.unA=AUTH.db.collection(`campanhas/${code}/areas`).onSnapshot(s=>{ if(T.code!==code) return; const o={}; s.docs.forEach(d=>{ o[d.id]=d.data()||{}; }); T.areas=o; draw(); bar(); },()=>{ T.unA=null; });
  T.unP=AUTH.db.collection(`campanhas/${code}/marcas`).onSnapshot(s=>{ if(T.code!==code) return; const o={}; s.docs.forEach(d=>{ o[d.id]=d.data()||{}; }); T.pins=o; drawPins(); bar(); },()=>{ T.unP=null; });
  T.unF=AUTH.db.doc(`campanhas/${code}/mapa/neblina`).onSnapshot(s=>{ if(T.code!==code) return; T.fog=s.exists?(s.data()||null):null; drawFog(); drawPins(); bar(); },()=>{ T.unF=null; });
}

/* ---------- névoa: bitset de quadrados revelados em base64 ---------- */
function fogBits(){ const d=dims(); if(!d) return null; const n=d.cols*d.rows, f=T.fog;
  const a=new Uint8Array(Math.ceil(n/8));
  if(f&&f.r&&f.cols===d.cols&&f.rows===d.rows){ try{ const b=atob(f.r); for(let i=0;i<a.length&&i<b.length;i++) a[i]=b.charCodeAt(i); }catch(e){} }
  return a; }
const bitGet=(a,i)=>(a[i>>3]>>(i&7))&1;
const bitSet=(a,i,v)=>{ if(v) a[i>>3]|=1<<(i&7); else a[i>>3]&=~(1<<(i&7)); };
function fogSave(patch){ const d=dims(); if(!d||!T.code) return;
  const cur=Object.assign({on:false,cols:d.cols,rows:d.rows,r:""},T.fog||{}, patch, {cols:d.cols,rows:d.rows,por:AUTH.name||"Mestre",em:Date.now()});
  T.fog=cur; drawFog(); bar();
  AUTH.db.doc(`campanhas/${T.code}/mapa/neblina`).set(cur).catch(()=>toast("Não consegui salvar a névoa")); }
const b64=a=>{ let s=""; for(let i=0;i<a.length;i++) s+=String.fromCharCode(a[i]); return btoa(s); };
window.mp2FogOn=v=>{ fogSave({on:!!v}); toast(v?"Névoa ligada: os jogadores só veem as áreas reveladas":"Névoa desligada"); };
window.mp2FogAll=rev=>{ const d=dims(); if(!d) return; const a=new Uint8Array(Math.ceil(d.cols*d.rows/8)); if(rev) a.fill(255); fogSave({r:b64(a),on:true}); };
function fogRect(x0,y0,x1,y1,rev){ const d=dims(), a=fogBits(); if(!d||!a) return;
  const xa=clamp(Math.floor(Math.min(x0,x1)),0,d.cols-1), xb=clamp(Math.floor(Math.max(x0,x1)),0,d.cols-1), ya=clamp(Math.floor(Math.min(y0,y1)),0,d.rows-1), yb=clamp(Math.floor(Math.max(y0,y1)),0,d.rows-1);
  for(let y=ya;y<=yb;y++) for(let x=xa;x<=xb;x++) bitSet(a,y*d.cols+x,rev);
  fogSave({r:b64(a),on:true}); }

/* ---------- desenho ---------- */
function layers(){ const st=$$("mp_stage"), d=dims(); if(!st||!d||!$$("mp_bg")) return null;
  let fx=$$("mp_fx"); if(!fx){ fx=document.createElement("canvas"); fx.id="mp_fx"; fx.className="mp-fx"; st.appendChild(fx); }
  let fog=$$("mp_fog"); if(!fog){ fog=document.createElement("canvas"); fog.id="mp_fog"; fog.className="mp-fog"; st.appendChild(fog); }
  [fx,fog].forEach(c=>{ if(c.width!==d.cols*CELL||c.height!==d.rows*CELL){ c.width=d.cols*CELL; c.height=d.rows*CELL; } });
  fog.classList.toggle("gm",!!MP().gm);
  return {fx,fog,d}; }
function shape(g,a,ghost){
  const x=a.x*CELL, y=a.y*CELL, L=(+a.tam||1.5)/M2*CELL, ang=+a.ang||0, col=a.cor||"#e0533f";
  g.save(); g.fillStyle=col+(ghost?"55":"44"); g.strokeStyle=col; g.lineWidth=3; g.setLineDash(ghost?[8,6]:[]);
  g.beginPath();
  if(a.tipo==="circulo"){ g.arc(x,y,L,0,Math.PI*2); }
  else if(a.tipo==="cubo"){ g.rect(x,y,L,L); }
  else if(a.tipo==="cone"){ const h=Math.atan(.5); g.moveTo(x,y); g.lineTo(x+Math.cos(ang-h)*L/Math.cos(h),y+Math.sin(ang-h)*L/Math.cos(h)); g.lineTo(x+Math.cos(ang+h)*L/Math.cos(h),y+Math.sin(ang+h)*L/Math.cos(h)); g.closePath(); }
  else if(a.tipo==="linha"){ const w=CELL/2, nx=-Math.sin(ang)*w, ny=Math.cos(ang)*w, ex=x+Math.cos(ang)*L, ey=y+Math.sin(ang)*L; g.moveTo(x+nx,y+ny); g.lineTo(ex+nx,ey+ny); g.lineTo(ex-nx,ey-ny); g.lineTo(x-nx,y-ny); g.closePath(); }
  g.fill(); g.stroke(); g.restore();
  if(a.donoNome&&!ghost){ g.save(); g.font="600 13px system-ui,sans-serif"; g.fillStyle="rgba(0,0,0,.7)"; const t=`${a.donoNome}: ${a.tam} m`; const w=g.measureText(t).width; g.fillRect(x-w/2-4,y-24,w+8,18); g.fillStyle="#fff"; g.fillText(t,x-w/2,y-10); g.restore(); }
}
function draw(){ const L=layers(); if(!L) return; const g=L.fx.getContext("2d"); g.clearRect(0,0,L.fx.width,L.fx.height);
  Object.values(T.areas).forEach(a=>shape(g,a,false));
  if(T.draft) shape(g,T.draft,true);
  const r=T.ruler; if(r){ const ax=r.a.x*CELL, ay=r.a.y*CELL, bx=r.b.x*CELL, by=r.b.y*CELL;
    const n=Math.max(Math.abs(Math.round(r.b.x-.5)-Math.round(r.a.x-.5)),Math.abs(Math.round(r.b.y-.5)-Math.round(r.a.y-.5)));
    g.save(); g.strokeStyle="#ffd56b"; g.lineWidth=4; g.setLineDash([10,6]); g.beginPath(); g.moveTo(ax,ay); g.lineTo(bx,by); g.stroke();
    g.setLineDash([]); g.fillStyle="#ffd56b"; [[ax,ay],[bx,by]].forEach(([px,py])=>{ g.beginPath(); g.arc(px,py,6,0,Math.PI*2); g.fill(); });
    const t=`${(n*M2).toLocaleString("pt-BR")} m · ${n} quadrado${n===1?"":"s"}`; g.font="700 16px system-ui,sans-serif"; const w=g.measureText(t).width;
    g.fillStyle="rgba(0,0,0,.8)"; g.fillRect(bx+10,by-28,w+12,24); g.fillStyle="#ffd56b"; g.fillText(t,bx+16,by-10); g.restore(); }
  drawFog(); }
function drawFog(){ const L=layers(); if(!L) return; const g=L.fog.getContext("2d"), d=L.d; g.clearRect(0,0,L.fog.width,L.fog.height);
  const f=T.fog; if(!f||!f.on) return; const a=fogBits();
  g.fillStyle=MP().gm?"#000":"#0b0907";
  for(let y=0;y<d.rows;y++) for(let x=0;x<d.cols;x++) if(!bitGet(a,y*d.cols+x)) g.fillRect(x*CELL,y*CELL,CELL+.5,CELL+.5);
  // jogadores: tokens de NPC escondidos sob a névoa
  if(!MP().gm) document.querySelectorAll("#mp_stage .mp-tok").forEach(el=>{ const t=(MP().tok||{})[el.dataset.id]; if(!t) return;
    const cx=Math.floor((+t.x||0)+.5), cy=Math.floor((+t.y||0)+.5); const hid=t.npc&&!bitGet(a,clamp(cy,0,d.rows-1)*d.cols+clamp(cx,0,d.cols-1)); el.style.visibility=hid?"hidden":""; });
}

/* ---------- interação ---------- */
function pt(ev){ const st=$$("mp_stage"), r=st.getBoundingClientRect(), d=dims(); return {x:(ev.clientX-r.left)/r.width*d.cols,y:(ev.clientY-r.top)/r.height*d.rows}; }
const snapC=p=>({x:Math.floor(p.x)+.5,y:Math.floor(p.y)+.5});
const snapH=p=>({x:Math.round(p.x*2)/2,y:Math.round(p.y*2)/2});
function catcher(){ const st=$$("mp_stage"); if(!st) return; let c=$$("mp_catch");
  if(!T.tool){ if(c) c.remove(); return; }
  if(!c){ c=document.createElement("div"); c.id="mp_catch"; c.className="mp-catch"; st.appendChild(c);
    c.addEventListener("pointerdown",ev=>{ ev.preventDefault(); c.setPointerCapture(ev.pointerId); const p=pt(ev);
      if(T.tool==="ruler"){ T.ruler={a:snapC(p),b:snapC(p)}; }
      else if(T.tool==="area"){ const o=T.areaTipo==="cubo"?{x:Math.round(p.x),y:Math.round(p.y)}:snapH(p); T.draft={tipo:T.areaTipo,x:o.x,y:o.y,ang:0,tam:T.areaTam,cor:T.cor}; }
      else if(T.tool==="fog"){ T.fogDrag={a:p,b:p}; }
      else if(T.tool==="pin"){ const q=snapC(p), txt=(T.pinTxt||"").trim().slice(0,60)||"Marcador"; const id="m"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
        const m={x:q.x,y:q.y,txt,cor:T.cor,secreto:!!(MP().gm&&T.pinSecret),dono:AUTH.id,donoNome:AUTH.name||"Jogador",em:Date.now()}; T.pins[id]=m; drawPins(); bar();
        AUTH.db.doc(`campanhas/${T.code}/marcas/${id}`).set(m).catch(()=>{ delete T.pins[id]; drawPins(); bar(); toast("Não consegui pôr o marcador"); }); return; }
      c.dataset.down="1"; draw(); });
    c.addEventListener("pointermove",ev=>{ if(!c.dataset.down) return; const p=pt(ev);
      if(T.tool==="ruler"&&T.ruler){ T.ruler.b=snapC(p); draw(); }
      else if(T.tool==="area"&&T.draft){ if(T.draft.tipo==="cone"||T.draft.tipo==="linha"){ T.draft.ang=Math.atan2(p.y-T.draft.y,p.x-T.draft.x); } else if(T.draft.tipo==="cubo"){ T.draft.x=Math.round(p.x); T.draft.y=Math.round(p.y); } else { const q=snapH(p); T.draft.x=q.x; T.draft.y=q.y; } draw(); }
      else if(T.tool==="fog"&&T.fogDrag){ T.fogDrag.b=p; const L=layers(); if(L){ drawFog(); const g=L.fog.getContext("2d"), a=T.fogDrag.a, b=T.fogDrag.b; g.save(); g.strokeStyle=T.fogMode==="rev"?"#9fd49b":"#e0533f"; g.lineWidth=3; g.setLineDash([8,5]);
        g.strokeRect(Math.floor(Math.min(a.x,b.x))*CELL,Math.floor(Math.min(a.y,b.y))*CELL,(Math.floor(Math.max(a.x,b.x))-Math.floor(Math.min(a.x,b.x))+1)*CELL,(Math.floor(Math.max(a.y,b.y))-Math.floor(Math.min(a.y,b.y))+1)*CELL); g.restore(); } } });
    const up=()=>{ if(!c.dataset.down) return; delete c.dataset.down;
      if(T.tool==="area"&&T.draft){ const a=Object.assign({},T.draft,{dono:AUTH.id,donoNome:AUTH.name||"Jogador",em:Date.now()}); T.draft=null;
        const id="a"+Date.now().toString(36)+Math.random().toString(36).slice(2,5); T.areas[id]=a; draw(); bar();
        AUTH.db.doc(`campanhas/${T.code}/areas/${id}`).set(a).catch(()=>{ delete T.areas[id]; draw(); bar(); toast("Não consegui colocar a área"); }); }
      else if(T.tool==="fog"&&T.fogDrag){ const f=T.fogDrag; T.fogDrag=null; fogRect(f.a.x,f.a.y,f.b.x,f.b.y,T.fogMode==="rev"); } };
    c.addEventListener("pointerup",up); c.addEventListener("pointercancel",up); }
}
window.mp2Tool=t=>{ T.tool=T.tool===t?null:t; if(T.tool!=="ruler") T.ruler=null; T.draft=null; catcher(); draw(); bar(); };
window.mp2Set=(k,v)=>{ T[k]=v; bar(); };
window.mp2Del=id=>{ const a=T.areas[id]; if(!a) return; if(!(MP().gm||a.dono===AUTH.id)){ toast("Só quem colocou a área ou o mestre pode tirar"); return; }
  delete T.areas[id]; draw(); bar(); AUTH.db.doc(`campanhas/${T.code}/areas/${id}`).delete().catch(()=>{}); };
window.mp2ClearAreas=()=>ask("Tirar todas as áreas de magia do mapa?","Tirar áreas",()=>{ Object.keys(T.areas).forEach(id=>AUTH.db.doc(`campanhas/${T.code}/areas/${id}`).delete().catch(()=>{})); T.areas={}; draw(); bar(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&T.tool&&UI.screen==="map"){ T.tool=null; T.ruler=null; T.draft=null; catcher(); draw(); bar(); } });

/* ---------- barra de ferramentas (acima do mapa) ---------- */
function bar(){
  const view=$$("mp_view"); if(!view||!T.code) return; const d=dims();
  let b=$$("mp2_bar"); if(!b){ b=document.createElement("div"); b.id="mp2_bar"; view.parentNode.insertBefore(b,view); }
  if(!d){ b.innerHTML=""; return; }
  const gm=!!MP().gm, fog=T.fog&&T.fog.on, A=Object.entries(T.areas), fa=document.activeElement&&document.activeElement.id==="mp2_pin";
  setTimeout(()=>{ if(fa){ const i=$$("mp2_pin"); if(i&&document.activeElement!==i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } } },0);
  b.innerHTML=`<div class="mp-tools">
    <button class="${T.tool==="ruler"?"on":""}" onclick="mp2Tool('ruler')" title="Arraste para medir (1 quadrado = 1,5 m)">📏 Régua</button>
    <span class="grp"><button class="${T.tool==="area"?"on":""}" onclick="mp2Tool('area')" title="Clique e arraste no mapa para colocar">🔥 Área de magia</button>
      <select aria-label="Forma da área" onchange="mp2Set('areaTipo',this.value)">${Object.entries(NOMES).map(([k,n])=>`<option value="${k}" ${T.areaTipo===k?"selected":""}>${n}</option>`).join("")}</select>
      <select aria-label="Tamanho em metros" onchange="mp2Set('areaTam',+this.value)">${[1.5,3,4.5,6,9,12,18,27,36].map(v=>`<option value="${v}" ${T.areaTam===v?"selected":""}>${v.toLocaleString("pt-BR")} m</option>`).join("")}</select>
      ${CORES.map(c=>`<button aria-label="Cor" style="width:22px;height:22px;padding:0;border-radius:50%;background:${c};${T.cor===c?"outline:2px solid #fff;":""}min-height:0;min-width:0" onclick="mp2Set('cor','${c}')"></button>`).join("")}</span>
    <span class="grp"><button class="${T.tool==="pin"?"on":""}" onclick="mp2Tool('pin')" title="Escreva o texto e clique no mapa">📍 Marcador</button><input id="mp2_pin" value="${E(T.pinTxt||"")}" placeholder="texto (ex.: armadilha)" maxlength="60" style="width:150px" aria-label="Texto do marcador" oninput="MP2.pinTxt=this.value">${gm?`<label class="lbl" style="display:flex;gap:3px;align-items:center"><input type="checkbox" ${T.pinSecret?"checked":""} onchange="MP2.pinSecret=this.checked"> só eu vejo</label>`:""}</span>
    ${gm?`<span class="grp"><span class="lbl">Névoa</span><button class="${fog?"on":""}" onclick="mp2FogOn(${!fog})">${fog?"Ligada":"Desligada"}</button>
      ${fog?`<button class="${T.tool==="fog"&&T.fogMode==="rev"?"on":""}" onclick="mp2Set('fogMode','rev');T_fog()" title="Arraste um retângulo para revelar">Revelar área</button><button class="${T.tool==="fog"&&T.fogMode==="hide"?"on":""}" onclick="mp2Set('fogMode','hide');T_fog()" title="Arraste um retângulo para cobrir">Cobrir área</button><button onclick="mp2FogAll(true)">Revelar tudo</button><button onclick="mp2FogAll(false)">Cobrir tudo</button>`:""}</span>`:""}
    ${T.tool?`<span class="lbl">${T.tool==="ruler"?"Arraste no mapa para medir.":T.tool==="area"?(T.areaTipo==="cone"||T.areaTipo==="linha"?"Clique na origem e arraste para a direção.":"Clique e arraste para posicionar."):T.tool==="pin"?"Clique no mapa para pôr o marcador.":"Arraste um retângulo no mapa."} Esc para sair.</span>`:""}
  ${hpCtl()}${condCtl()}${window.hoPlBtn?hoPlBtn(T.code):""}</div>${A.length?`<div class="mp-areas">${A.map(([id,a])=>`<span><i style="background:${E(a.cor)}"></i>${E(NOMES[a.tipo]||a.tipo)} ${E(a.tam)} m · ${E(a.donoNome||"")}${gm||a.dono===AUTH.id?`<button onclick="mp2Del('${E(id)}')" aria-label="Tirar área">✕</button>`:""}</span>`).join("")}${gm?`<button onclick="mp2ClearAreas()">Tirar todas</button>`:""}</div>`:""}${pinsVis().length?`<div class="mp-areas">${pinsVis().map(([id,m])=>`<span><i style="background:${E(m.cor||"#e0533f")}"></i>📍 ${m.secreto?"🔒 ":""}${E(m.txt)} · ${E(m.donoNome||"")}${gm||m.dono===AUTH.id?`<button onclick="mp2DelPin('${E(id)}')" aria-label="Tirar marcador">✕</button>`:""}</span>`).join("")}</div>`:""}`;
}
/* PV de tokens de monstro (hp/hpMax no token): barra para o mestre, controle no token selecionado */
function hpBars(){ const gm=!!MP().gm, tok=MP().tok||{};
  document.querySelectorAll("#mp_stage .mp-tok").forEach(el=>{ const t=tok[el.dataset.id]; if(!t) return; const has=t.hpMax>0;
    let b=el.querySelector(".hpb"); if(!has){ if(b) b.remove(); el.classList.remove("down"); return; }
    el.classList.toggle("down",+t.hp<=0);
    if(!gm){ if(b) b.remove(); return; }
    if(!b){ b=document.createElement("span"); b.className="hpb"; b.innerHTML="<i></i>"; el.appendChild(b); }
    const pc=clamp(+t.hp/(+t.hpMax),0,1); b.firstChild.style.width=pc*100+"%"; b.firstChild.style.background=pc>.5?"#5fa35a":pc>.25?"#d4a64a":"#c0392b"; }); }
function hpCtl(){ const sel=MP().sel, t=sel&&(MP().tok||{})[sel]; if(!MP().gm||!t||!(t.hpMax>0)) return "";
  return `<span class="grp"><span class="lbl">${E(t.nome)}${t.ca?` · CA ${E(t.ca)}`:""}</span><b>${+t.hp}/${+t.hpMax} PV</b><input id="mp2_hp" type="number" min="1" style="width:64px" placeholder="valor" aria-label="Valor de dano ou cura"><button onclick="mp2Hp(-1)">Dano</button><button onclick="mp2Hp(1)">Curar</button></span>`; }
window.mp2Hp=k=>{ const sel=MP().sel, t=sel&&(MP().tok||{})[sel]; const v=Math.abs(parseInt(($$("mp2_hp")||{}).value,10)); if(!t||!v) return;
  const hp=clamp((+t.hp||0)+k*v,0,+t.hpMax); t.hp=hp; hpBars(); bar(); if(hp===0) toast(`${t.nome} caiu`);
  AUTH.db.doc(`campanhas/${T.code}/tokens/${sel}`).update({hp,em:Date.now()}).catch(()=>toast("Não consegui salvar os PV")); };
/* Marcadores (pinos) no mapa: campanhas/<C>/marcas/<id> {x,y,txt,cor,secreto,dono}; secretos só o mestre vê */
function pinsVis(){ const gm=!!MP().gm, d=dims(), fo=!gm&&T.fog&&T.fog.on&&d, fb=fo?fogBits():null;
  return Object.entries(T.pins||{}).filter(([,m])=>gm||(!m.secreto&&(!fo||bitGet(fb,clamp(Math.floor(+m.y),0,d.rows-1)*d.cols+clamp(Math.floor(+m.x),0,d.cols-1))))); }
function drawPins(){ const st=$$("mp_stage"), d=dims(); if(!st) return; st.querySelectorAll(".mp-pin").forEach(e=>e.remove()); if(!d) return;
  pinsVis().forEach(([id,m])=>{ const e=document.createElement("div"); e.className="mp-pin"+(m.secreto?" sec":""); e.style.left=(+m.x/d.cols*100)+"%"; e.style.top=(+m.y/d.rows*100)+"%";
    e.innerHTML=`<i style="background:${E(m.cor||"#e0533f")}"></i><span>${m.secreto?"🔒 ":""}${E(m.txt)}</span>`; st.appendChild(e); }); }
window.mp2DelPin=id=>{ delete T.pins[id]; drawPins(); bar(); AUTH.db.doc(`campanhas/${T.code}/marcas/${id}`).delete().catch(()=>{}); };
/* Condições nos tokens (campo cond: lista de ids), visíveis para todos; mestre ou dono do token alteram */
const TCOND=[["agarrado","Agarrado","✊"],["amedrontado","Amedrontado","😱"],["atordoado","Atordoado","💫"],["caido","Caído","⤵"],["cego","Cego","🙈"],["enfeiticado","Enfeitiçado","💗"],["envenenado","Envenenado","🤢"],["impedido","Impedido","⛓"],["incapacitado","Incapacitado","😵"],["inconsciente","Inconsciente","💤"],["invisivel","Invisível","👻"],["paralisado","Paralisado","🧊"],["petrificado","Petrificado","🗿"],["surdo","Surdo","🔇"],["concentrando","Concentrando","🔮"],["marcado","Marcado","🎯"]];
const TC=Object.fromEntries(TCOND.map(c=>[c[0],c]));
function condBadges(){ const tok=MP().tok||{};
  document.querySelectorAll("#mp_stage .mp-tok").forEach(el=>{ const t=tok[el.dataset.id]; if(!t) return; const L=(Array.isArray(t.cond)?t.cond:[]).filter(k=>TC[k]);
    let b=el.querySelector(".tcnd"); if(!L.length){ if(b) b.remove(); return; }
    if(!b){ b=document.createElement("span"); b.className="tcnd"; el.appendChild(b); }
    const h=L.slice(0,4).map(k=>`<i title="${E(TC[k][1])}">${TC[k][2]}</i>`).join("")+(L.length>4?`<i>+${L.length-4}</i>`:"");
    if(b.innerHTML!==h) b.innerHTML=h; b.setAttribute("aria-label",L.map(k=>TC[k][1]).join(", ")); b.setAttribute("role","img"); }); }
function condCtl(){ const sel=MP().sel, t=sel&&(MP().tok||{})[sel]; if(!t) return ""; const can=!!MP().gm||t.dono===AUTH.id; const L=(Array.isArray(t.cond)?t.cond:[]).filter(k=>TC[k]);
  if(!can&&!L.length) return "";
  const ate=t.condAte||{}, rd=window.rlRound?rlRound(T.code):0;
  return `<span class="grp tcc"><span class="lbl">Condições${MP().gm&&!(t.hpMax>0)?" de "+E(t.nome||""):""}</span>${L.map(k=>`<span class="chip">${TC[k][2]} ${E(TC[k][1])}${ate[k]?` <small title="Sai no começo da rodada ${+ate[k]}">até R${+ate[k]}</small>`:""}${can?`<button onclick="mp2Cond('${k}',false)" aria-label="Tirar ${E(TC[k][1])}">✕</button>`:""}</span>`).join("")}
    ${can?`<select aria-label="Adicionar condição" onchange="if(this.value)mp2Cond(this.value,true)"><option value="">+ condição</option>${TCOND.filter(c=>!L.includes(c[0])).map(c=>`<option value="${c[0]}">${c[2]} ${c[1]}</option>`).join("")}</select>
    ${rd?`<select aria-label="Duração da condição" onchange="MP2.condDur=+this.value">${[[0,"até tirar"],[1,"1 rodada"],[2,"2 rodadas"],[3,"3 rodadas"],[10,"1 minuto (10)"]].map(([v,l])=>`<option value="${v}" ${(+T.condDur||0)===v?"selected":""}>${l}</option>`).join("")}</select>`:""}`:""}</span>`; }
window.mp2Cond=(k,on)=>{ const sel=MP().sel, t=sel&&(MP().tok||{})[sel]; if(!t||!TC[k]) return; if(!(MP().gm||t.dono===AUTH.id)) return;
  const L=(Array.isArray(t.cond)?t.cond:[]).filter(x=>x!==k); if(on) L.push(k); t.cond=L;
  const ate=Object.assign({},t.condAte||{}); delete ate[k]; const rd=window.rlRound?rlRound(T.code):0; if(on&&rd&&+T.condDur>0) ate[k]=rd+(+T.condDur); t.condAte=ate; condBadges(); bar();
  AUTH.db.doc(`campanhas/${T.code}/tokens/${sel}`).update({cond:L,condAte:ate,em:Date.now()}).catch(()=>toast("Não consegui salvar a condição")); };
/* condições com duração: saem sozinhas quando a rodada indicada começa (quem passa a vez faz a limpeza) */
window.addEventListener("mesa:rodada",ev=>{ const c=ev.detail&&ev.detail.code, rd=+(ev.detail&&ev.detail.rodada)||0; if(!c||!rd||!online()) return;
  AUTH.db.collection(`campanhas/${c}/tokens`).get().then(s=>s.docs.forEach(d=>{ const t=d.data()||{}, ate=t.condAte||{}; const fim=Object.keys(ate).filter(k=>+ate[k]<=rd); if(!fim.length) return;
    const cond=(t.cond||[]).filter(k=>!fim.includes(k)), na=Object.assign({},ate); fim.forEach(k=>delete na[k]);
    AUTH.db.doc(`campanhas/${c}/tokens/${d.id}`).update({cond,condAte:na,em:Date.now()}).catch(()=>{});
    toast(`${t.nome||"Token"}: ${fim.map(k=>TC[k]?TC[k][1].toLowerCase():k).join(", ")} terminou`); })).catch(()=>{}); });
window.T_fog=()=>{ T.tool="fog"; T.ruler=null; catcher(); draw(); bar(); };
window.mpAfterApply=function(){ sync(); draw(); catcher(); bar(); hpBars(); condBadges(); drawPins(); };
})();
