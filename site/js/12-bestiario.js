(function(){
"use strict";
const $$=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const nk=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const EK="mesa-encontro";
const B={data:null,loading:null,q:"",ed:"2024",type:"",ndMin:"",ndMax:"",sort:"nd",open:null,lim:60,
  enc:Object.assign({party:[],list:[],hp:{}},(()=>{ try{ return JSON.parse(localStorage.getItem(EK)||"{}"); }catch(e){ return {}; } })())};
window.BS=B;
const HK="mesa-homebrew-monstros";
const homeList=()=>{ try{ const a=JSON.parse(localStorage.getItem(HK)||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } };
function prep(m){ m.ndv=ndVal(m.nd); m.ty=tipoPT(m.t); m.k=nk(m.n+" "+m.en+" "+m.g); return m; }
function mergeHome(){ if(!B.data) return; B.data.itens=B.data.itens.filter(m=>m.ed!=="casa"&&m.ed!=="part").concat(homeList().map(m=>prep(Object.assign({},m,{ed:"casa"}))),(window.PART?PART.all("monstros"):[]).map(m=>prep(Object.assign({},m,{ed:"part"})))); }
window.bsMergeHome=()=>{ mergeHome(); if(B.data) bsPaint(); };
function saveHome(a){ try{ localStorage.setItem(HK,JSON.stringify(a)); }catch(e){ toast("Não consegui guardar neste aparelho"); }
  if(typeof AUTH!=="undefined"&&AUTH.in&&AUTH.db&&AUTH.id) AUTH.db.doc(`data/users/${AUTH.id}/homebrew_monstros`).set({list:a,em:Date.now()}).catch(()=>{});
  mergeHome(); }
function pullHome(){ if(B._pulled||typeof AUTH==="undefined"||!AUTH.in||!AUTH.db||!AUTH.id) return; B._pulled=true;
  AUTH.db.doc(`data/users/${AUTH.id}/homebrew_monstros`).get().then(s=>{ if(!s.exists) return; const r=(s.data()||{}).list||[]; const mine=homeList(); const ids=new Set(mine.map(m=>m.id));
    const all=mine.concat(r.filter(m=>m&&m.id&&!ids.has(m.id))); try{ localStorage.setItem(HK,JSON.stringify(all)); }catch(e){} mergeHome(); bsPaint(); }).catch(()=>{}); }
const saveEnc=()=>{ try{ localStorage.setItem(EK,JSON.stringify(B.enc)); }catch(e){} };
function load(){ if(B.data) return Promise.resolve(B.data);
  if(!B.loading) B.loading=fetch("regras/monstros.json").then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }).then(j=>{ j.itens.forEach(prep); B.data=j; mergeHome(); pullHome(); return j; }).catch(e=>{ B.loading=null; throw e; });
  return B.loading; }
const ndVal=nd=>nd==null?-1:nd==="1/8"?.125:nd==="1/4"?.25:nd==="1/2"?.5:+nd;
const ND_LIST=["0","1/8","1/4","1/2",...Array.from({length:30},(_,i)=>String(i+1))];
const W={tiny:"Miúdo",small:"Pequeno",medium:"Médio",large:"Grande",huge:"Enorme",gargantuan:"Imenso",or:"ou",smaller:"menor",
  aberration:"aberração",beast:"fera",celestial:"celestial",construct:"constructo",dragon:"dragão",elemental:"elemental",fey:"fada",fiend:"corruptor",giant:"gigante",humanoid:"humanoide",monstrosity:"monstruosidade",ooze:"limo",plant:"planta",undead:"morto-vivo",swarm:"enxame",
  lawful:"leal",chaotic:"caótico",neutral:"neutro",good:"bom",evil:"mau",unaligned:"sem tendência",any:"qualquer",alignment:"tendência",typically:"geralmente"};
function tipoPT(t){ return String(t||"").replace(/[A-Za-z]+/g,w=>{ const x=W[w.toLowerCase()]; return x?x:w; }).replace(/^./,c=>c.toUpperCase()); }
const TYPES=[["aberration","Aberração"],["beast","Fera"],["celestial","Celestial"],["construct","Constructo"],["dragon","Dragão"],["elemental","Elemental"],["fey","Fada"],["fiend","Corruptor"],["giant","Gigante"],["humanoid","Humanoide"],["monstrosity","Monstruosidade"],["ooze","Limo"],["plant","Planta"],["undead","Morto-vivo"]];
const XP_ND={"0":10,"1/8":25,"1/4":50,"1/2":100,"1":200,"2":450,"3":700,"4":1100,"5":1800,"6":2300,"7":2900,"8":3900,"9":5000,"10":5900,"11":7200,"12":8400,"13":10000,"14":11500,"15":13000,"16":15000,"17":18000,"18":20000,"19":22000,"20":25000,"21":33000,"22":41000,"23":50000,"24":62000,"25":75000,"26":90000,"27":105000,"28":120000,"29":135000,"30":155000};
const xpOf=m=>m.xp!=null?m.xp:(XP_ND[m.nd]||0);
const mod=v=>Math.floor((v-10)/2), sg=n=>(n>=0?"+":"−")+Math.abs(n);
const ftm=s=>String(s||"").replace(/(\d+)\s*ft\.?/g,(x,n)=>{ const v=+n*0.3; return (Number.isInteger(v)?v:v.toFixed(1).replace(".",","))+" m"; }).replace(/\bClimb\b/gi,"escalar").replace(/\bFly\b/gi,"voo").replace(/\bSwim\b/gi,"natação").replace(/\bBurrow\b/gi,"escavar").replace(/\(hover\)/gi,"(pairar)");
const avgHP=m=>{ const x=parseInt(String(m.pv),10); return x>0?x:1; };

/* ---------- rolagem pelo registro de dados (ou local, se o rolador não existir) ---------- */
function rollIt(expr,lab){
  expr=String(expr).replace(/−/g,"-").replace(/\s+/g,"");
  let r=null; if(window.rlFree) r=window.rlFree(expr,lab);
  if(!r){ let t=0; const det=[]; expr.match(/[+-]?[^+-]+/g).forEach(p=>{ const s=p[0]==="-"?-1:1, b=p.replace(/^[+-]/,""), m=b.match(/^(\d*)d(\d+)$/); if(m){ const n=+(m[1]||1), f=+m[2]; for(let i=0;i<n;i++){ const v=1+Math.floor(Math.random()*f); det.push(v); t+=s*v; } } else t+=s*(+b||0); }); r={total:t}; }
  toast(`${lab}: ${r.total}${r.d20===20?" (CRÍTICO!)":r.d20===1?" (falha crítica)":""}`);
}
window.bsRoll=(btn)=>rollIt(btn.dataset.e,btn.dataset.l);

/* ---------- texto do bloco de estatísticas com dados clicáveis ---------- */
function inl(s){ return E(s).replace(/\*\*\*(.+?)\*\*\*/g,"<b><i>$1</i></b>").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\*(.+?)\*/g,"<i>$1</i>"); }
function clickable(html,who,act){
  const lab=E(who+(act?" — "+act:""));
  html=html.replace(/([+−-]\d{1,2})(?=(?: to hit| para acertar|,\s*(?:reach|range|alcance|distância)))/g,(m,b)=>`<button class="rl" data-e="1d20${b.replace("−","-")}" data-l="${lab} (ataque)" onclick="bsRoll(this)" title="Rolar ataque">${m}</button>`);
  html=html.replace(/(\d+) \((\d+d\d+(?:\s*[+−-]\s*\d+)?)\)/g,(m,a,f)=>`<button class="rl" data-e="${f}" data-l="${lab} (dano)" onclick="bsRoll(this)" title="Rolar ${f}">${m}</button>`);
  return html; }
function body(m){
  const paras=[]; String(m.tx||"").replace(/<!--[\s\S]*?-->/g,"").split(/\n{2,}/).map(p=>p.trim()).filter(Boolean).forEach(p=>{
    const h=p.match(/^(Legendary Actions|Bonus Actions|Reactions|Lair Actions|Mythic Actions|Actions|Traits)\s+(?=[A-Z*])(.+)$/s); if(h){ paras.push(h[1]); paras.push(h[2]); } else paras.push(p); });
  return paras.map(p=>{
    if(/^(Ações|Ações bônus|Reações|Ações lendárias|Traços)$/i.test(p)) return `<h5>${E(p)}</h5>`;
    if(/^(Actions|Bonus Actions|Reactions|Legendary Actions|Traits|Lair Actions|Mythic Actions)$/i.test(p)) return `<h5>${({actions:"Ações","bonus actions":"Ações bônus",reactions:"Reações","legendary actions":"Ações lendárias",traits:"Traços","lair actions":"Ações de covil","mythic actions":"Ações míticas"})[p.toLowerCase()]} <span class="small">(${E(p)})</span></h5>`;
    if(/^(MOD SAVE|STR\s*DEX|STRDEX)/.test(p)) return "";
    if(/^(AC|Armor Class|Hit Points|Speed)\b/.test(p)&&p.length<220) return "";
    if(/^\d+ \([+−-]\d+\) \d+/.test(p)) return "";
    const act=(p.match(/^\*\*\*(.+?)\.?\*\*\*/)||[])[1]||"";
    return `<p>${clickable(inl(p).replace(/\n/g," "),m.n,act)}</p>`; }).join(""); }
function statBlock(m){
  const ab=["FOR","DES","CON","INT","SAB","CAR"];
  const ini=mod(m.a[1]);
  return `<div class="sb" id="sb_${E(m.id)}"><h2>${E(m.n)}</h2><div class="ty">${E(m.en)} · ${E(m.ty)}</div><div class="rule"></div>
   <div class="kv"><b>Classe de Armadura</b> ${E(m.ca)} &nbsp; <b>Iniciativa</b> <button class="rl" data-e="1d20${ini>=0?"+":"-"}${Math.abs(ini)}" data-l="${E(m.n)} (iniciativa)" onclick="bsRoll(this)">${sg(ini)}</button></div>
   <div class="kv"><b>Pontos de Vida</b> ${clickable(E(m.pv),m.n,"PV")}</div>
   <div class="kv"><b>Deslocamento</b> ${E(ftm(m.ds))}</div><div class="rule"></div>
   <div class="ab">${m.a.map((v,i)=>`<button data-e="1d20${mod(v)>=0?"+":"-"}${Math.abs(mod(v))}" data-l="${E(m.n)} (${ab[i]})" onclick="bsRoll(this)" title="Rolar teste de ${ab[i]}"><b>${ab[i]}</b>${v} (${sg(mod(v))})</button>`).join("")}</div><div class="rule"></div>
   <div class="kv"><b>Nível de desafio</b> ${m.nd==null?"—":E(m.nd)} (${xpOf(m).toLocaleString("pt-BR")} XP)${m.g?` · <b>Grupo</b> ${E(m.g)}`:""}</div>
   <div class="tx">${body(m)}</div>
   <div class="acts"><button class="primary" onclick="bsAdd('${E(m.id)}')">+ Adicionar ao encontro</button>${m.ed==="part"?"":m.ed==="casa"?`<button onclick="bsEdit('${E(m.id)}')">✏️ Editar</button><button class="danger" onclick="bsDelHome('${E(m.id)}')">Apagar</button>`:`<button onclick="bsCopy('${E(m.id)}')" title="Cria uma cópia sua para alterar">📋 Usar como base</button>`}<button onclick="BS.open=null;bsPaint()">Fechar</button></div>
   <div class="src">${m.ed==="part"?`🔒 Do livro particular ${E(window.PART?PART.titulo(m.src):m.src)}${m.p?", p. "+E(m.p):""}. Texto em inglês importado por você; fica só neste aparelho e não vai para a Mesa pública.`:m.ed==="casa"?"Criado por você (homebrew). Fica guardado neste aparelho"+(typeof AUTH!=="undefined"&&AUTH.cloud?" e na sua conta":"")+".":`Texto oficial em inglês do ${m.ed==="2024"?"SRD 5.2.1 (regras 2024)":"SRD 5.1 (regras 2014)"}, Wizards of the Coast, licença CC BY 4.0. Nome em português traduzido por nós.`} Clique nos números destacados para rolar.</div></div>`; }

/* ---------- encontro ---------- */
const BUD24=[[50,75,100],[100,150,200],[150,225,400],[250,375,500],[500,750,1100],[600,1000,1400],[750,1300,1700],[1000,1700,2100],[1300,2000,2600],[1600,2300,3100],[1900,2900,4100],[2200,3700,4700],[2600,4200,5400],[2900,4900,6200],[3300,5400,7800],[3800,6100,9800],[4500,7200,11700],[5000,8700,14200],[5500,10700,17200],[6400,13200,22000]];
const BUD14=[[25,50,75,100],[50,100,150,200],[75,150,225,400],[125,250,375,500],[250,500,750,1100],[300,600,900,1400],[350,750,1100,1700],[450,900,1400,2100],[550,1100,1600,2400],[600,1200,1900,2800],[800,1600,2400,3600],[1000,2000,3000,4500],[1100,2200,3400,5100],[1250,2500,3800,5700],[1400,2800,4300,6400],[1600,3200,4800,7200],[2000,3900,5900,8800],[2100,4200,6300,9500],[2400,4900,7300,10900],[2800,5700,8500,12700]];
const mult14=n=>n<=1?1:n===2?1.5:n<=6?2:n<=10?2.5:n<=14?3:4;
function party(){ if(!B.enc.party.length){ const L=typeof LEVEL!=="undefined"?LEVEL:1; B.enc.party=[L,L,L,L]; } return B.enc.party; }
function encMons(){ const by={}; (B.data?B.data.itens:[]).forEach(m=>by[m.id]=m); return B.enc.list.map(x=>({m:by[x.id],q:x.q,id:x.id})).filter(x=>x.m); }
function difficulty(){
  const P=party(), ms=encMons(), xp=ms.reduce((s,x)=>s+xpOf(x.m)*x.q,0), n=ms.reduce((s,x)=>s+x.q,0);
  const rules=(B.ed==="2014"||(B.ed===""&&typeof S!=="undefined"&&S&&S.rules!=="2024"))?"2014":"2024";
  if(rules==="2024"){ const b=[0,1,2].map(i=>P.reduce((s,l)=>s+BUD24[Math.min(19,Math.max(0,l-1))][i],0));
    const lab=xp===0?"—":xp<=b[0]?"Baixa":xp<=b[1]?"Moderada":xp<=b[2]?"Alta":"Acima de Alta (muito perigosa)";
    return {rules,xp,adj:xp,b,labels:["Baixa","Moderada","Alta"],lab,max:b[2]}; }
  const b=[0,1,2,3].map(i=>P.reduce((s,l)=>s+BUD14[Math.min(19,Math.max(0,l-1))][i],0)); const adj=Math.round(xp*mult14(n));
  const lab=adj===0?"—":adj<b[0]?"Trivial":adj<b[1]?"Fácil":adj<b[2]?"Média":adj<b[3]?"Difícil":"Mortal";
  return {rules,xp,adj,b,labels:["Fácil","Média","Difícil","Mortal"],lab,max:b[3],mult:mult14(n)}; }
function encView(){
  const P=party(), ms=encMons(), d=difficulty();
  const pct=Math.min(100,Math.round(100*d.adj/Math.max(1,d.max)));
  let h=`<div class="enc"><h3>⚔ Encontro</h3>
   <div class="pt">Grupo: <input type="number" min="1" max="10" value="${P.length}" aria-label="Número de personagens" onchange="bsParty(+this.value,null)"> personagens de nível <input type="number" min="1" max="20" value="${P[0]}" aria-label="Nível do grupo" onchange="bsParty(null,+this.value)"></div>
   <div class="bar" title="${pct}% do limite mais alto"><i style="width:${pct}%"></i></div>
   <div><span class="dif">${d.lab}</span> <span class="small">· ${d.xp.toLocaleString("pt-BR")} XP${d.rules==="2014"&&d.mult?` × ${d.mult} = ${d.adj.toLocaleString("pt-BR")} XP ajustado`:""}</span></div>
   <div class="small">${d.labels.map((l,i)=>`${l} ${d.b[i].toLocaleString("pt-BR")}`).join(" · ")} (regras ${d.rules}${d.rules==="2024"?", SRD 5.2.1":", Livro do Mestre 2014"})</div>`;
  if(!ms.length) h+=`<p class="bs-empty">Adicione monstros pelo botão + da lista. A dificuldade e os PV de cada criatura aparecem aqui.</p>`;
  ms.forEach(x=>{ const m=x.m, max=avgHP(m), hp=B.enc.hp[x.id]||[];
    h+=`<div class="mon"><div class="top"><span class="nm" onclick="bsOpen('${E(m.id)}')">${E(m.n)}</span><span class="small">ND ${m.nd==null?"—":E(m.nd)}</span>
     <button onclick="bsQty('${E(m.id)}',-1)" aria-label="Menos um">−</button><b>${x.q}</b><button onclick="bsQty('${E(m.id)}',1)" aria-label="Mais um">+</button></div>
     <div class="hp">${Array.from({length:x.q},(_,i)=>{ const cur=hp[i]==null?max:hp[i]; if(B.edit===m.id+":"+i) return `<input id="bs_hpin" type="text" inputmode="numeric" style="width:120px" placeholder="dano ou +cura" aria-label="Dano (ex.: 7) ou cura (ex.: +5)" onkeydown="if(event.key==='Enter')bsHPApply('${E(m.id)}',${i},this.value);if(event.key==='Escape'){BS.edit=null;bsPaint()}" onblur="bsHPApply('${E(m.id)}',${i},this.value)">`;
      return `<span class="${cur<=0?"dead":cur<max?"hurt":""}" title="Clique e digite o dano (7) ou a cura (+5)" onclick="bsHP('${E(m.id)}',${i})">#${i+1} ${cur}/${max}</span>`; }).join("")}</div></div>`; });
  if(ms.length&&online()) h+=camps();
  if(ms.length) h+=`<div class="row2"><button onclick="bsIni()">🎲 Rolar iniciativa</button><button onclick="bsHealAll()">Restaurar PV</button><button class="danger" onclick="bsClear()">Limpar</button></div>`;
  return h+`</div>`; }
const online=()=>!!(typeof AUTH!=="undefined"&&AUTH.in&&AUTH.db&&AUTH.id);
function camps(){
  if(B.camps===undefined){ B.camps=null; AUTH.db.collection("campanhas").where("mestre","==",AUTH.id).get().then(s=>{ B.camps=s.docs.map(d=>({id:d.id,nome:(d.data()||{}).nome||d.id})); if(!B.camp&&B.camps[0]) B.camp=B.camps[0].id; bsPaint(); }).catch(()=>{ B.camps=[]; bsPaint(); }); }
  if(!B.camps) return `<p class="small">Procurando suas campanhas…</p>`;
  if(!B.camps.length) return `<p class="small">Crie uma campanha (como mestre) para levar o encontro ao mapa e à iniciativa.</p>`;
  return `<div class="row2" style="align-items:center"><select aria-label="Campanha" onchange="BS.camp=this.value">${B.camps.map(c=>`<option value="${E(c.id)}" ${B.camp===c.id?"selected":""}>${E(c.nome)}</option>`).join("")}</select>
    <button onclick="bsToMap()" title="Cria um token para cada criatura, com os PV">🗺️ Pôr no mapa</button><button onclick="bsToIni()" title="Rola e coloca cada grupo na iniciativa da campanha">⚔ Pôr na iniciativa</button><button onclick="bsXP()" title="Divide o XP dos monstros entre os personagens; cada jogador recebe um aviso para somar na ficha">🏆 Dar XP</button></div>`; }
window.bsXP=()=>{ const c=B.camp; if(!c) return; const d=difficulty(), P=party(), ms=encMons(); if(!d.xp) { toast("Os monstros deste encontro não têm XP"); return; }
  const each=Math.floor(d.xp/Math.max(1,P.length)), nome=ms.map(x=>(x.q>1?x.q+"× ":"")+x.m.n).join(", ").slice(0,140);
  ask(`Dar ${each.toLocaleString("pt-BR")} XP para cada um dos ${P.length} personagens (${d.xp.toLocaleString("pt-BR")} XP do encontro)? Cada jogador recebe um aviso na ficha para somar.`,"Dar XP",async()=>{
    try{ const id="x"+Date.now().toString(36); await AUTH.db.doc(`campanhas/${c}/premios/${id}`).set({xp:each,total:d.xp,n:P.length,nome,em:Date.now(),por:AUTH.name||"Mestre"});
      toast("XP enviado aos jogadores"); }catch(e){ toast("Não consegui enviar o XP"); } }); };
const TAM={tiny:1,small:1,medium:1,large:2,huge:3,gargantuan:4};
const tamOf=m=>{ const w=(String(m.t).match(/^(\w+)/)||[])[1]; return TAM[String(w).toLowerCase()]||1; };
window.bsToMap=async()=>{ const c=B.camp; if(!c) return; let n=0, i=0;
  try{ const ms=encMons();
    for(const x of ms){ const m=x.m, tam=tamOf(m), max=avgHP(m), hp=B.enc.hp[x.id]||[];
      for(let k=0;k<x.q;k++,i++){ const id="npc-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
        await AUTH.db.doc(`campanhas/${c}/tokens/${id}`).set({dono:AUTH.id,donoNome:(AUTH.name||"Mestre")+" (mestre)",nome:x.q>1?`${m.n} ${k+1}`:m.n,img:"",cor:"#7a1d12",tam,
          x:1+(i%6)*(tam+1),y:1+Math.floor(i/6)*(tam+1),npc:true,hp:hp[k]==null?max:hp[k],hpMax:max,mon:m.id,ca:m.ca,por:AUTH.name||"Mestre",em:Date.now()}); n++; } }
    toast(`${n} token${n===1?"":"s"} no mapa. Abra o Mapa de batalha da campanha para posicionar.`);
  }catch(e){ toast("Não consegui pôr os monstros no mapa"); } };
window.bsToIni=async()=>{ const c=B.camp; if(!c) return; let n=0;
  try{ for(const x of encMons()){ const m=x.m, b=mod(m.a[1]); const r=1+Math.floor(Math.random()*20), v=r+b;
      await AUTH.db.doc(`campanhas/${c}/iniciativa/mon-${m.id.replace(/[^A-Za-z0-9_-]/g,"_")}`).set({nome:(x.q>1?`${m.n} ×${x.q}`:m.n).slice(0,40),ini:v,des:m.a[1],dono:AUTH.id,donoNome:(AUTH.name||"Mestre")+" (mestre)",npc:true,em:Date.now()});
      if(window.rlFree) rlFree(`${r}${b>=0?"+":"-"}${Math.abs(b)}`,`${m.n} — iniciativa`); n++; }
    toast(`${n} grupo${n===1?"":"s"} na iniciativa da campanha`);
  }catch(e){ toast("Não consegui pôr na iniciativa"); } };
window.bsParty=(n,l)=>{ const P=party(); if(n){ n=Math.max(1,Math.min(10,n)); while(P.length<n) P.push(P[0]||1); P.length=n; } if(l){ l=Math.max(1,Math.min(20,l)); P.fill(l); } saveEnc(); bsPaint(); };
window.bsAdd=id=>{ const x=B.enc.list.find(y=>y.id===id); if(x) x.q++; else B.enc.list.push({id,q:1}); saveEnc(); bsPaint(); const m=B.data.itens.find(y=>y.id===id); toast(`${m?m.n:"Monstro"} no encontro`); };
window.bsQty=(id,d)=>{ const x=B.enc.list.find(y=>y.id===id); if(!x) return; x.q+=d; if(x.q<=0){ B.enc.list=B.enc.list.filter(y=>y!==x); delete B.enc.hp[id]; } else if(B.enc.hp[id]) B.enc.hp[id].length=Math.min(B.enc.hp[id].length,x.q); saveEnc(); bsPaint(); };
window.bsHP=(id,i)=>{ B.edit=id+":"+i; bsPaint(); const e=$$("bs_hpin"); if(e) e.focus(); };
window.bsHPApply=(id,i,v)=>{ if(B.edit!==id+":"+i) return; B.edit=null; const m=B.data.itens.find(y=>y.id===id); const s=String(v||"").trim(); if(!m||!s){ bsPaint(); return; }
  const max=avgHP(m), a=B.enc.hp[id]=B.enc.hp[id]||[]; const cur=a[i]==null?max:a[i]; const n=parseInt(s.replace("+",""),10); if(isNaN(n)){ bsPaint(); return; }
  a[i]=Math.max(0,Math.min(max,s.startsWith("+")?cur+n:cur-Math.abs(n))); saveEnc(); bsPaint(); if(a[i]===0) toast(`${m.n} #${i+1} caiu`); };
window.bsHealAll=()=>{ B.enc.hp={}; saveEnc(); bsPaint(); };
window.bsClear=()=>ask("Tirar todos os monstros do encontro?","Limpar",()=>{ B.enc.list=[]; B.enc.hp={}; saveEnc(); bsPaint(); });
window.bsIni=()=>{ encMons().forEach(x=>{ const b=mod(x.m.a[1]); rollIt(`1d20${b>=0?"+":"-"}${Math.abs(b)}`,`${x.m.n}${x.q>1?` (×${x.q})`:""} — iniciativa`); }); };
window.bsOpen=id=>{ B.open=id; const m=B.data.itens.find(y=>y.id===id); if(m&&B.ed&&m.ed!==B.ed) B.ed=""; bsPaint(); setTimeout(()=>{ const e=$$("sb_"+id); if(e) e.scrollIntoView({behavior:"smooth",block:"start"}); },30); };

/* ---------- lista ---------- */
function filtered(){ const q=nk(B.q).trim(), lo=B.ndMin===""?-2:ndVal(B.ndMin), hi=B.ndMax===""?99:ndVal(B.ndMax);
  let L=B.data.itens.filter(m=>(!B.ed||m.ed===B.ed)&&(!q||m.k.includes(q))&&(!B.type||new RegExp("\\b"+B.type+"\\b","i").test(m.t))&&m.ndv>=lo&&m.ndv<=hi);
  L.sort(B.sort==="nd"?(a,b)=>a.ndv-b.ndv||a.n.localeCompare(b.n,"pt"):(a,b)=>a.n.localeCompare(b.n,"pt")); return L; }
function view(){
  const L=filtered(), shown=L.slice(0,B.lim);
  const nd=sel=>`<option value="">${sel}</option>`+ND_LIST.map(v=>`<option ${v===(sel==="ND mín."?B.ndMin:B.ndMax)?"selected":""}>${v}</option>`).join("");
  return `<h1 style="text-align:center">Bestiário</h1><div class="sub" style="text-align:center">${B.data.itens.filter(m=>!B.ed||m.ed===B.ed).length} criaturas do SRD com ficha completa. Clique no nome para abrir; os números destacados rolam no registro de dados.</div>
  <div class="bs-top"><input type="search" id="bs_q" placeholder="🔎 Buscar (português ou inglês)…" value="${E(B.q)}" oninput="BS.q=this.value;BS.lim=60;bsPaint(true)">
   <select aria-label="Regras" onchange="BS.ed=this.value;bsPaint()"><option value="2024" ${B.ed==="2024"?"selected":""}>Regras 2024 (SRD 5.2.1)</option><option value="2014" ${B.ed==="2014"?"selected":""}>Regras 2014 (SRD 5.1)</option><option value="" ${B.ed===""?"selected":""}>As duas</option>${window.PART&&PART.all("monstros").length?`<option value="part" ${B.ed==="part"?"selected":""}>🔒 Livros particulares</option>`:""}<option value="casa" ${B.ed==="casa"?"selected":""}>Criados por mim (${homeList().length})</option></select>
   <select aria-label="Tipo" onchange="BS.type=this.value;bsPaint()"><option value="">Todos os tipos</option>${TYPES.map(([k,t])=>`<option value="${k}" ${B.type===k?"selected":""}>${t}</option>`).join("")}</select>
   <select aria-label="ND mínimo" onchange="BS.ndMin=this.value;bsPaint()">${nd("ND mín.")}</select><select aria-label="ND máximo" onchange="BS.ndMax=this.value;bsPaint()">${nd("ND máx.")}</select>
   <select aria-label="Ordem" onchange="BS.sort=this.value;bsPaint()"><option value="nd" ${B.sort==="nd"?"selected":""}>Ordenar por ND</option><option value="n" ${B.sort==="n"?"selected":""}>Ordenar por nome</option></select>
   <span class="small">${L.length} criaturas</span><button class="primary" onclick="bsNew()">+ Criar monstro</button></div>${B.form?formView():""}
  <div class="bs-lay"><div>${shown.map(m=>`${B.open===m.id?statBlock(m):`<div class="bs-row"><div><span class="n" onclick="bsOpen('${E(m.id)}')">${E(m.n)}</span>${B.ed?"":`<span class="ed">${m.ed}</span>`}<div class="sm">${E(m.en)} · ${E(m.ty)}</div><div class="sm">CA ${E(m.ca)} · PV ${E(String(m.pv).split(" (")[0])} · ${E(ftm(m.ds).slice(0,48))}</div></div>
    <div class="nd">${m.ed==="casa"?`<span class="ed" style="margin:0 0 2px;display:inline-block">meu</span><br>`:""}ND ${m.nd==null?"—":E(m.nd)}<small>${xpOf(m).toLocaleString("pt-BR")} XP</small></div><button title="Adicionar ao encontro" aria-label="Adicionar ${E(m.n)} ao encontro" onclick="bsAdd('${E(m.id)}')">+</button></div>`}`).join("")||`<p class="bs-empty">Nenhuma criatura com esses filtros.</p>`}
   ${L.length>B.lim?`<div class="bs-more"><button onclick="BS.lim+=80;bsPaint()">Mostrar mais (${L.length-B.lim} restantes)</button></div>`:""}</div>
   <div>${encView()}</div></div>
  <div class="rg-note" style="margin-top:12px">Fichas de monstro: System Reference Document 5.1 e 5.2.1, Wizards of the Coast LLC, licença CC BY 4.0 (texto em inglês). Tabelas de dificuldade: SRD 5.2.1 (2024) e Livro do Mestre 2014.</div>`; }
const TPL="Traços\n\n***Faro Aguçado.*** Vantagem em testes de Sabedoria (Percepção) que usam o olfato.\n\nAções\n\n***Mordida.*** Ataque corpo a corpo: +4 para acertar, alcance 1,5 m. Acerto: 7 (2d4 + 2) de dano perfurante.";
const SIZES=[["Tiny","Miúdo"],["Small","Pequeno"],["Medium","Médio"],["Large","Grande"],["Huge","Enorme"],["Gargantuan","Imenso"]];
function formView(){ const f=B.form; const ab=["FOR","DES","CON","INT","SAB","CAR"];
  return `<div class="sb" style="border-top-color:var(--gold2);border-bottom-color:var(--gold2)"><h2>${f.id?"Editar monstro":"Novo monstro"}</h2><p class="small">Crie suas próprias criaturas. No texto, escreva ataques como “+4 para acertar” e dano como “7 (2d4 + 2)” para virarem rolagens clicáveis.</p>
   <div class="bs-top" style="margin:6px 0"><input id="hf_n" aria-label="Nome" placeholder="Nome (ex.: Lobo das Cinzas)" value="${E(f.n)}" style="flex:2;min-width:200px">
    <select id="hf_sz" aria-label="Tamanho">${SIZES.map(([k,t])=>`<option value="${k}" ${f.sz===k?"selected":""}>${t}</option>`).join("")}</select>
    <select id="hf_ty" aria-label="Tipo">${TYPES.map(([k,t])=>`<option value="${k}" ${f.ty===k?"selected":""}>${t}</option>`).join("")}</select>
    <select id="hf_nd" aria-label="Nível de desafio">${ND_LIST.map(v=>`<option ${f.nd===v?"selected":""}>${v}</option>`).join("")}</select></div>
   <div class="bs-top" style="margin:6px 0"><label class="small">CA <input id="hf_ca" type="number" min="1" max="30" value="${E(f.ca)}" style="width:60px"></label>
    <label class="small">PV <input id="hf_pv" value="${E(f.pv)}" placeholder="ex.: 22 (4d8 + 4)" style="width:150px"></label>
    <label class="small">Deslocamento <input id="hf_ds" value="${E(f.ds)}" placeholder="ex.: 12 m" style="width:160px"></label></div>
   <div class="bs-top" style="margin:6px 0">${ab.map((a,i)=>`<label class="small">${a} <input id="hf_a${i}" type="number" min="1" max="30" value="${+f.a[i]||10}" style="width:56px"></label>`).join("")}</div>
   <textarea id="hf_tx" aria-label="Traços e ações" style="min-height:170px">${E(f.tx)}</textarea>
   <div class="acts"><button class="primary" onclick="bsSaveHome()">Salvar monstro</button><button onclick="BS.form=null;bsPaint()">Cancelar</button></div></div>`; }
window.bsNew=()=>{ B.form={id:null,n:"",sz:"Medium",ty:"beast",nd:"1",ca:12,pv:"",ds:"9 m",a:[12,12,12,6,10,6],tx:TPL}; B.open=null; bsPaint(); setTimeout(()=>{ const e=$$("hf_n"); if(e){ e.scrollIntoView({block:"center"}); e.focus(); } },30); };
function formFrom(m,keepId){ const sz=(String(m.t).match(/^(\w+)/)||[])[1]||"Medium"; const ty=(TYPES.find(([k])=>new RegExp("\\b"+k+"\\b","i").test(m.t))||["beast"])[0];
  return {id:keepId?m.id:null,n:keepId?m.n:m.n+" (cópia)",sz:SIZES.some(([k])=>k.toLowerCase()===sz.toLowerCase())?SIZES.find(([k])=>k.toLowerCase()===sz.toLowerCase())[0]:"Medium",ty,nd:m.nd||"1",ca:parseInt(m.ca,10)||10,pv:m.pv,ds:ftm(m.ds),a:[...m.a],tx:m.tx}; }
window.bsEdit=id=>{ const m=homeList().find(x=>x.id===id); if(!m) return; B.form=formFrom(m,true); B.open=null; bsPaint(); };
window.bsCopy=id=>{ const m=B.data.itens.find(x=>x.id===id); if(!m) return; B.form=formFrom(m,false); B.open=null; bsPaint(); setTimeout(()=>{ const e=$$("hf_n"); if(e) e.scrollIntoView({block:"center"}); },30); };
window.bsSaveHome=()=>{ const v=id=>($$(id)||{}).value||""; const n=v("hf_n").trim(); if(!n){ toast("Dê um nome ao monstro"); $$("hf_n").focus(); return; }
  const nd=v("hf_nd"), id=B.form.id||("casa-"+Date.now().toString(36));
  const m={id,n,en:"homebrew",t:`${v("hf_sz")} ${v("hf_ty")}`,ca:String(parseInt(v("hf_ca"),10)||10),pv:v("hf_pv").trim()||"10",ds:v("hf_ds").trim()||"9 m",
    a:[0,1,2,3,4,5].map(i=>Math.max(1,Math.min(30,parseInt(v("hf_a"+i),10)||10))),nd,xp:XP_ND[nd]||0,g:"",tx:v("hf_tx").slice(0,8000)};
  const a=homeList(); const i=a.findIndex(x=>x.id===id); if(i>=0) a[i]=m; else a.push(m); saveHome(a);
  B.form=null; B.ed="casa"; B.open=id; bsPaint(); toast(`${n} salvo`); };
window.bsDelHome=id=>{ const m=homeList().find(x=>x.id===id); if(!m) return; ask(`Apagar o monstro ${m.n}?`,"Apagar",()=>{ saveHome(homeList().filter(x=>x.id!==id)); B.enc.list=B.enc.list.filter(x=>x.id!==id); saveEnc(); B.open=null; bsPaint(); }); };
window.bsPaint=function(keepFocus){ const b=$$("bs_body"); if(!b||UI.screen!=="bestiary") return;
  if(!B.data){ b.innerHTML=`<p class="small">Carregando o bestiário…</p>`; load().then(()=>bsPaint()).catch(()=>{ b.innerHTML=`<p class="small">Não consegui carregar o bestiário agora. Verifique a conexão.</p><button onclick="bsPaint()">Tentar de novo</button>`; }); return; }
  b.innerHTML=view(); if(keepFocus){ const i=$$("bs_q"); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } } };

function ensureDom(){
  if(!$$("bsScreen")){ const sec=document.createElement("section"); sec.id="bsScreen"; sec.className="hide";
    sec.innerHTML=`<div class="menu-wrap" style="max-width:1250px;text-align:left"><button class="back" onclick="goto('menu')">← Voltar ao menu</button><div id="bs_body"></div></div>`;
    const ref=$$("editMode"); if(ref) ref.parentNode.insertBefore(sec,ref); else document.querySelector("main").appendChild(sec); }
  const grid=document.querySelector("#menuScreen .menu-grid");
  if(grid&&!$$("mc_bestiary")){ const b=document.createElement("button"); b.id="mc_bestiary"; b.className="menu-card"; b.onclick=()=>goto("bestiary");
    b.innerHTML=`<div class="ic">🐉</div><div class="t">Bestiário</div><div class="d">Monstros do SRD com ficha completa, rolagem por clique e montagem de encontros com dificuldade e PV</div>`; grid.appendChild(b); }
}
const _ra=renderAll;
window.renderAll=renderAll=function(){
  ensureDom(); let r;
  if(UI.screen==="bestiary"){
    if(typeof AUTH!=="undefined"&&!AUTH.in){ UI.screen="login"; r=_ra.apply(this,arguments); $$("bsScreen").classList.add("hide"); return r; }
    UI.screen="chars"; try{ r=_ra.apply(this,arguments); } finally{ UI.screen="bestiary"; }
    ["charsScreen","campScreen","mapScreen","rgScreen"].forEach(id=>{ const e=$$(id); if(e) e.classList.add("hide"); });
    $$("bsScreen").classList.remove("hide");
    $$("hdrName").textContent="Bestiário"; $$("hdrSub").textContent="SRD 5.1 e 5.2.1 · encontros"; $$("btnMenu").textContent="☰ Menu";
    bsPaint();
  } else { r=_ra.apply(this,arguments); const e=$$("bsScreen"); if(e) e.classList.add("hide"); }
  return r; };
ensureDom();
})();
