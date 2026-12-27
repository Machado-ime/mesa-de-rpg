/* =================== ASSISTENTE: vários personagens, criação guiada e subida de nível =================== */
const CH={list:null,loaded:false,key:null,busy:null};   // busy: personagem que ainda está carregando (S ainda é o anterior)
const WZ={open:false};
const escH=t=>String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const ZERO_ATTRS=()=>({for:0,des:0,con:0,int:0,sab:0,car:0});
const ALIGNS=["Leal e Bom","Neutro e Bom","Caótico e Bom","Leal e Neutro","Neutro","Caótico e Neutro","Leal e Mau","Neutro e Mau","Caótico e Mau"];
const PAL_PRIORITY=["for","car","con","sab","des","int"];

/* roda fn com o rascunho d no lugar da ficha atual, sem salvar nada */
function calc(d,fn){ const old=S; S=d; syncLevel(); try{ return fn(); } finally{ S=old; syncLevel(); } }

/* ---------- lista de personagens ---------- */
const idxKey=()=>AUTH.lkey+"::index";
const IDX_DOC=()=>"data/users/"+AUTH.id+"/_index";
function descOf(o){ const r=RACES[o.race]||RACES.golias, sb=r.subs&&r.subs[o.subrace]; const L=+o.level||7; return `${sb?sb.name:r.name} · Paladino ${L}${L>=3?" (Vingança)":""}${rulesTag(o)}`; }
function readIdx(){
  if(CH.key!==AUTH.lkey){ CH.key=AUTH.lkey; CH.list=null; CH.loaded=false; }
  if(!CH.list){ try{ CH.list=JSON.parse(localStorage.getItem(idxKey())||"[]"); }catch(e){ CH.list=[]; } }
  if(!AUTH.legado) CH.list=CH.list.filter(x=>x.id!=="ragnar");
  else if(!CH.list.find(x=>x.id==="ragnar")) CH.list.unshift({id:"ragnar",name:"Ragnar",desc:"Golias · Paladino 7 (Vingança)"});
  return CH.list;
}
function writeIdx(){
  try{ localStorage.setItem(idxKey(),JSON.stringify(CH.list)); }catch(e){}
  if(AUTH.in&&AUTH.cloud&&AUTH.db) AUTH.db.doc(IDX_DOC()).set({list:JSON.parse(JSON.stringify(CH.list))}).catch(()=>{});
}
async function syncIdx(){
  if(CH.loaded||!AUTH.cloud||!AUTH.db) return; CH.loaded=true;
  try{ const s=await AUTH.db.doc(IDX_DOC()).get();
    if(s.exists){ const remote=(s.data()||{}).list||[]; if(remote.length){ CH.list=remote; readIdx(); try{ localStorage.setItem(idxKey(),JSON.stringify(CH.list)); }catch(e){} if(UI.screen==="chars") renderChars(); } }
    else if(CH.list&&CH.list.length) writeIdx();
  }catch(e){}
}
function touchIdx(){
  if(!UI.cid||CH.busy===UI.cid) return; readIdx(); const e=CH.list.find(x=>x.id===UI.cid); if(!e) return;
  const name=S.name||"Sem nome", desc=descOf(S);
  if(e.name!==name||e.desc!==desc){ e.name=name; e.desc=desc; writeIdx(); }
}
function renderChars(){
  readIdx(); touchIdx(); syncIdx();
  $("mc_grid").innerHTML=(CH.list.length?"":`<div class="wz-vazio" style="grid-column:1/-1"><b>Você ainda não tem personagens.</b> Crie o primeiro com a criação guiada, passo a passo, ou com a criação rápida.</div>`)+CH.list.map(c=>`<div class="menu-card wz-char" role="button" tabindex="0" onclick="openChar('${c.id}')" onkeydown="if(event.key==='Enter')openChar('${c.id}')">
      <div class="ic">${c.id==="ragnar"?"🛡️":"⚔️"}</div><div class="t">${escH(c.name)}</div><div class="d">${escH(c.desc||"")}</div>
      <button class="wz-del" title="Apagar personagem" onclick="event.stopPropagation();deleteChar('${c.id}')">🗑</button></div>`).join("")
    +`<button class="menu-card wz-new" onclick="wzCreate()"><div class="ic">✨</div><div class="t">Novo personagem</div><div class="d">Criação guiada, passo a passo</div></button>`;
}
async function loadChar(cid){
  touchIdx();
  if(AUTH.t){ clearTimeout(AUTH.t); pushCloud(); }
  UI.cid=cid; CH.busy=cid; let o=null;
  try{ o=JSON.parse(localStorage.getItem(charLKey())||"null"); }catch(e){}
  if(AUTH.cloud&&AUTH.db){ try{ const s=await Promise.race([AUTH.db.doc(DOC()).get(),new Promise((_,r)=>setTimeout(()=>r("t"),8000))]); if(s.exists) o=s.data(); }catch(e){} }
  if(UI.cid!==cid){ if(CH.busy===cid) CH.busy=null; return; }   // outra ficha foi aberta enquanto esta carregava
  CH.busy=null;
  if(o&&o.deleted) o=null;
  loadFrom(o||(cid==="ragnar"?{}:blankChar()));
}
async function switchChar(cid){ toast("Abrindo ficha…"); await loadChar(cid); UI.screen="sheet"; renderAll(); window.scrollTo(0,0); }
function deleteChar(id){
  const c=readIdx().find(x=>x.id===id); if(!c) return;
  ask(`Apagar ${c.name}? A ficha some deste aparelho e da sua conta. Isso não pode ser desfeito.`,"Apagar",async()=>{
    if(UI.cid===id){ clearTimeout(AUTH.t); AUTH.t=null; UI.cid=""; }   // nada pendente pode regravar a ficha apagada
    if(id==="ragnar") AUTH.legado=false;
    CH.list=CH.list.filter(x=>x.id!==id); writeIdx();
    try{ localStorage.removeItem(id==="ragnar"?AUTH.lkey:AUTH.lkey+"::"+id); }catch(e){}
    if(AUTH.cloud&&AUTH.db){ try{ const r=AUTH.db.doc("data/users/"+AUTH.id+"/"+id); if(r.delete) await r.delete(); else await r.set({deleted:true}); }catch(e){} }
    if(!UI.cid){ if(CH.list.length) await loadChar(CH.list[0].id); else loadFrom(blankChar()); }
    renderChars(); toast(`${c.name} apagado`);
  });
}

/* ---------- personagem novo ---------- */
function blankChar(){
  return Object.assign(structuredClone(DEFAULT),{
    mode:"use",rules:"2014",mastery:[],bgAbil:null,name:"",player:AUTH.name||"",align:"Leal e Bom",level:1,xp:0,featsTaken:[],
    race:"humano",subrace:"comum",raceAttrChoice:[],raceSkillChoice:[],bg:"acolito",bgSwap:{},clsSkills:[],
    method:"array",base:{for:15,des:10,con:13,int:8,sab:12,car:14},asi:ZERO_ATTRS(),
    style:"defesa",armor:"nenhuma",shield:false,w1:"",w2:"",w1m:0,inv:[],invSeeded:true,
    extraSpells:[],cantrips:[],prepared:[],hpMethod:"avg",hpRolls:0,hp:null,temp:0,hdUsed:0,
    used:{cd:0,lay:0,sense:0,cleanse:0,angel:0},raceUsed:{},vow:{active:false,target:"",round:0},conc:null,
    traits:"",ideals:"",bonds:"",flaws:"",specialty:"",gp:0,sp:0,cp:0,ep:0,pl:0,equip:"",notes:"",log:[]
  });
}
const ITEM_IDX=n=>ITEMS.findIndex(i=>nrm(i.n)===nrm(n));
const MARTIAL=()=>ITEMS.filter(i=>i.c==="armas"&&/^Marciais/.test(i.s||"")).map(i=>i.n);
const SIMPLE_MELEE=()=>ITEMS.filter(i=>i.c==="armas"&&/^Simples corpo/.test(i.s||"")).map(i=>i.n);

function wzCreate(){
  WZ.open=true; WZ.kind="create"; WZ.step=0; WZ.d=blankChar();
  WZ.asi={}; WZ.hpMode="avg"; WZ.hpRolls=[]; WZ.rolls=[]; WZ.prep=[];
  WZ.eq={mode:"kit",a:"shield",w1:"Espada longa",w2:"Martelo de guerra",b:"jav",simple:"Maça",pack:"Pacote de sacerdote",symbol:"Emblema",gold:0,goldDet:""};
  wzRender();
}
function wzClose(){ WZ.open=false; wzRender(); }
const CSTEPS=[["Conceito","stConcept"],["Espécie","stRace"],["Antecedente e perícias","stBg"],["Atributos","stAttrs"],["Personalidade","stPers"],["Equipamento","stEquip"],["Evolução","stLevels"],["Revisão","stReview"]];
function wzGo(i){ WZ.step=Math.max(0,Math.min(CSTEPS.length-1,i)); wzRender(); const m=document.querySelector("#wzModal .modal-bg"); if(m) m.scrollTop=0; }
function wzSet(k,v,rr){ WZ.d[k]=v; if(rr!==false) wzRender(); }
function wzToggle(key,val,max){ const a=WZ.d[key]=WZ.d[key]||[]; const i=a.indexOf(val); if(i>=0) a.splice(i,1); else if(a.length<max) a.push(val); wzRender(); }

/* aplica as escolhas do assistente num clone (ASI, PV, equipamento, magias) */
function wzBuild(){
  const d=structuredClone(WZ.d); const L=+d.level||1;
  d.asi=ZERO_ATTRS(); d.featsTaken=[];
  ASI_LEVELS.filter(l=>l<=L).forEach(l=>applyAsi(d,l,WZ.asi[l]));
  if(WZ.hpMode==="roll"&&WZ.hpRolls.length===L-1&&L>1){ d.hpMethod="manual"; d.hpRolls=WZ.hpRolls.reduce((a,b)=>a+b,0); } else { d.hpMethod="avg"; d.hpRolls=0; }
  d.inv=[]; const put=(n,q,e)=>{ const i=ITEM_IDX(n); if(i<0) return; const x=d.inv.find(y=>y.i===i); if(x) x.q+=q; else d.inv.push(Object.assign({i,q},e?{e:true}:{})); };
  const E=WZ.eq;
  if(d.rules==="2024"){ if(E.mode==="kit"){ ["Cota de malha","Escudo"].forEach(n=>put(n,1,true)); put("Espada longa",1); put("Azagaia",6); put("Pacote de sacerdote",1); put(E.symbol,1); d.gp=9; } else d.gp=150; }
  else if(E.mode==="kit"){
    put("Cota de malha",1,true); put(E.w1,1);
    if(E.a==="shield") put("Escudo",1,true); else put(E.w2,1);
    if(E.b==="jav") put("Azagaia",5); else put(E.simple,1);
    put(E.pack,1); put(E.symbol,1);
  } else d.gp=E.gold||0;
  d.prepared=(WZ.prep||[]).slice(0,calc(d,prepLimit));
  d.hp=null; d.name=(d.name||"").trim()||"Novo herói";
  return d;
}
function defAsi(l){ return {mode:"2",a:"car",b:"for",feat:"",note:""}; }
function applyAsi(d,l,c){ c=c||defAsi(l);
  if(c.mode==="feat") d.featsTaken.push({lvl:l,name:(c.feat||"").trim()||"Talento",note:(c.note||"").trim()});
  else if(c.mode==="2") d.asi[c.a]=(d.asi[c.a]||0)+2;
  else { d.asi[c.a]=(d.asi[c.a]||0)+1; d.asi[c.b]=(d.asi[c.b]||0)+1; }
}
function wzFinish(){
  const d=wzBuild(); const cid="c"+Date.now().toString(36);
  readIdx(); touchIdx();
  if(AUTH.t){ clearTimeout(AUTH.t); pushCloud(); }
  UI.cid=cid; S=d; syncLevel(); S.hp=hpMax();
  if(WZ.eq.mode==="kit"&&WZ.d.bg) S.equip="Equipamento do antecedente: confira no Livro do Jogador, capítulo 4, e anote aqui.";
  S.log=[{h:`✨ <b>${escH(S.name)}</b> criado no ${LEVEL}º nível`,t:new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}];
  CH.list.push({id:cid,name:S.name,desc:descOf(S)}); writeIdx();
  save(); WZ.open=false; wzRender(); UI.screen="sheet"; renderAll(); window.scrollTo(0,0);
  toast(`${S.name} está pronto para a mesa`);
}

/* ---------- passos da criação ---------- */
function stConcept(){
  const d=WZ.d;
  return `<p class="wz-lead">Vamos montar o personagem em ${CSTEPS.length} passos. Você pode voltar a qualquer passo pela barra acima, e tudo pode ser ajustado depois no Modo de edição.</p>
  <div class="wz-grid2">
    <label>Nome do personagem<input value="${escH(d.name)}" placeholder="ex.: Brunhilda" oninput="wzSet('name',this.value,false)"></label>
    <label>Jogador<input value="${escH(d.player)}" oninput="wzSet('player',this.value,false)"></label>
    <label>Tendência<select onchange="wzSet('align',this.value)">${ALIGNS.map(a=>`<option ${a===d.align?"selected":""}>${a}</option>`).join("")}</select></label>
    <label>Nível inicial<select onchange="WZ.d.level=+this.value;WZ.d.xp=XP_TABLE[this.value-1];WZ.hpRolls=[];wzRender()">${Array.from({length:20},(_,i)=>`<option value="${i+1}" ${i+1===+d.level?"selected":""}>${i+1}º nível (${XP_TABLE[i].toLocaleString("pt-BR")} XP)</option>`).join("")}</select></label>
  </div>
  <h3>Regras</h3><div class="wz-cards"><button class="wz-opt ${d.rules!=="2024"?"on":""}" onclick="wzRules('2014')"><b>D&amp;D 5e (2014)</b><span>Livro do Jogador original: bônus de atributo pela espécie, antecedente com característica, paladino conjura a partir do 2º nível.</span></button><button class="wz-opt ${d.rules==="2024"?"on":""}" onclick="wzRules('2024')"><b>D&amp;D 2024 (revisado)</b><span>Livro do Jogador 2024: atributos e talento de origem pelo antecedente, maestria em armas, Destruição Divina vira magia e o paladino conjura desde o 1º nível.</span></button></div>
  <h3>Classe</h3>
  <div class="wz-cards"><div class="wz-opt on"><b>🛡️ Paladino</b><span>Guerreiro sagrado: armadura pesada, Destruição Divina, Cura pelas Mãos e auras. Juramento de Vingança no 3º nível.</span></div>
  <div class="wz-opt off"><b>Outras classes</b><span>Ainda não. O assistente já está organizado para receber outras classes depois.</span></div></div>
  <div class="note">Dica de paladino: os atributos mais importantes são <b>Força</b> (ataques com armas pesadas) e <b>Carisma</b> (magias, aura e Sentido Divino), seguidos de <b>Constituição</b> (PV). Dado de vida d10; proficiência em todas as armaduras, escudos e armas; resistências de Sabedoria e Carisma.</div>
  ${+d.level>1?`<div class="note">Começando no ${d.level}º nível: no passo <b>Evolução</b> você escolhe estilo de luta, incrementos de atributo, PV e magias desse nível.</div>`:""}`;
}
function stRace(){
  const d=WZ.d, r=RACES[d.race];
  return calc(d,()=>{
    let h=`<p class="wz-lead">A espécie dá bônus de atributo, deslocamento, idiomas e habilidades especiais.</p><div class="wz-cards">`;
    h+=Object.entries(RACES).map(([k,x])=>{ const b=Object.entries(x.bonus||{}).map(([a,v])=>ATTR_ABBR[a]+" "+sgn(v)).join(", ");
      return `<button class="wz-opt ${k===d.race?"on":""}" onclick="WZ.d.race='${k}';WZ.d.subrace=calc(WZ.d,()=>firstSub('${k}'));WZ.d.raceAttrChoice=[];WZ.d.raceSkillChoice=[];WZ.d.bgSwap={};wzRender()"><b>${x.name}</b><span>${d.rules==="2024"?"atributos vêm do antecedente":(b||(x.subs?"varia pela sub-espécie":"—"))+(x.attrChoice?` + ${x.attrChoice} à escolha`:"")} · ${String(x.speed).replace(".",",")} m</span></button>`; }).join("")+`</div>`;
    if(r.subs){ h+=`<h3>Sub-espécie</h3><div class="wz-cards">`+Object.entries(r.subs).map(([k,s])=>`<button class="wz-opt ${k===d.subrace?"on":""}" onclick="WZ.d.subrace='${k}';WZ.d.raceAttrChoice=[];WZ.d.raceSkillChoice=[];wzRender()"><b>${s.name}</b><span>${Object.entries(s.bonus||{}).map(([a,v])=>ATTR_ABBR[a]+" "+sgn(v)).join(", ")||"—"}</span></button>`).join("")+`</div>`; }
    if(r.homebrew) h+=`<div class="warn">⚠️ ${r.src}. Leve ao Mestre antes de usar.</div>`; else h+=`<div class="small">Fonte: ${r.src}</div>`;
    if(attrChoiceN()){ h+=`<h3>+1 em ${attrChoiceN()} atributos</h3><div class="chips">`+ATTRS.filter(([k])=>!(d.race==="meioelfo"&&k==="car")).map(([k,n])=>`<label><input type="checkbox" ${d.raceAttrChoice.includes(k)?"checked":""} onchange="wzToggle('raceAttrChoice','${k}',${attrChoiceN()})"> ${n}</label>`).join("")+`</div>`; }
    if(skillChoiceN()){ h+=`<h3>${skillChoiceN()} perícia(s) da espécie</h3><div class="chips">`+SKILLS.map(([s])=>`<label><input type="checkbox" ${d.raceSkillChoice.includes(s)?"checked":""} onchange="wzToggle('raceSkillChoice','${s}',${skillChoiceN()})"> ${s}</label>`).join("")+`</div>`; }
    h+=`<ul class="traits small">`+raceTraits().map(([n,t])=>`<li><b>${n}.</b> ${t}</li>`).join("")+(r.info?`<li>${r.info}</li>`:"")+`</ul>`;
    return h;
  });
}
function wzRoll4d6(){ WZ.rolls=Array.from({length:6},()=>{ const dd=[rnd(6),rnd(6),rnd(6),rnd(6)]; const s=[...dd].sort((a,b)=>a-b); return {dd,t:s[1]+s[2]+s[3]}; }); wzRender(); }
function wzAutoAssign(vals){ const v=[...vals].sort((a,b)=>b-a); PAL_PRIORITY.forEach((k,i)=>WZ.d.base[k]=v[i]); wzRender(); }
function wzPB(k,dv){ const b=WZ.d.base; const nv=b[k]+dv; if(nv<8||nv>15) return; const c={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9}; const cost=ATTRS.reduce((t,[x])=>t+c[x===k?nv:b[x]],0); if(cost>27) return; b[k]=nv; wzRender(); }
function stAttrs(){
  const d=WZ.d, m=d.method;
  return calc(d,()=>{
    const rb=raceBonus();
    let h=`<p class="wz-lead">Escolha como gerar os atributos. ${d.rules==="2024"?"Nas regras de 2024 o bônus vem do antecedente (passo anterior).":"O bônus da espécie entra sozinho."}</p>
    <div class="chips"><button class="${m==="array"?"on":""}" onclick="WZ.d.method='array';WZ.d.base={for:15,des:10,con:13,int:8,sab:12,car:14};wzRender()">Matriz padrão</button>
    <button class="${m==="pointbuy"?"on":""}" onclick="WZ.d.method='pointbuy';WZ.d.base={for:8,des:8,con:8,int:8,sab:8,car:8};wzRender()">Compra de pontos</button>
    <button class="${m==="free"?"on":""}" onclick="WZ.d.method='free';wzRender()">Rolar 4d6</button></div>`;
    if(m==="array"){ const used=ATTRS.map(([k])=>d.base[k]); const dup=used.length!==new Set(used).size;
      h+=`<p class="small">Distribua 15, 14, 13, 12, 10 e 8, cada valor uma vez. <button onclick="wzAutoAssign([15,14,13,12,10,8])">Sugestão para paladino</button></p>${dup?`<div class="warn">Algum valor está repetido.</div>`:""}`; }
    if(m==="pointbuy"){ const p=pointCost(); h+=`<p class="small">Todos começam em 8 e você tem 27 pontos (máximo 15 antes da espécie). Custos: 9=1, 10=2, 11=3, 12=4, 13=5, 14=7, 15=9. <b class="wz-pts">Restam ${27-p.t}</b></p>`; }
    if(m==="free"){ h+=`<p class="small">Role 4d6 seis vezes, descarte o menor dado de cada e distribua. Se o Mestre rolou na mesa, digite os valores direto na tabela.</p>
      <div class="row"><button class="primary" onclick="wzRoll4d6()">🎲 Rolar 6 vezes</button>${WZ.rolls.length?`<span>${WZ.rolls.map(r=>`<span class="wz-roll" title="${r.dd.join(", ")}"><b>${r.t}</b></span>`).join(" ")}</span><button onclick="wzAutoAssign(WZ.rolls.map(r=>r.t))">Distribuir pela prioridade do paladino</button>`:""}</div>`; }
    h+=`<table class="attr-table wz-at"><thead><tr><th>Atributo</th><th>Base</th><th>${d.rules==="2024"?"Antecedente":"Espécie"}</th><th>Total</th><th>Mod</th></tr></thead><tbody>`+ATTRS.map(([k,n])=>{
      let inp;
      if(m==="array") inp=`<select onchange="WZ.d.base.${k}=+this.value;wzRender()">${[15,14,13,12,10,8].map(v=>`<option ${v===d.base[k]?"selected":""}>${v}</option>`).join("")}</select>`;
      else if(m==="pointbuy") inp=`<span class="row" style="flex-wrap:nowrap"><button onclick="wzPB('${k}',-1)">−</button><b style="width:22px;text-align:center">${d.base[k]}</b><button onclick="wzPB('${k}',1)">+</button></span>`;
      else inp=`<input type="number" min="3" max="18" value="${d.base[k]}" onchange="WZ.d.base.${k}=Math.max(3,Math.min(18,+this.value||10));wzRender()">`;
      const tot=(+d.base[k]||0)+rb[k];
      return `<tr><td>${n}${["for","car"].includes(k)?' <span class="tag cls">chave</span>':""}</td><td>${inp}</td><td>${rb[k]?sgn(rb[k]):"—"}</td><td><b>${tot}</b></td><td><b style="color:var(--gold)">${sgn(mod(tot))}</b></td></tr>`; }).join("")+`</tbody></table>`;
    if(attrChoiceN()&&(d.raceAttrChoice||[]).length!==attrChoiceN()) h+=`<div class="warn">Volte ao passo Espécie e escolha os ${attrChoiceN()} atributos do +1.</div>`;
    if(+d.level>=4) h+=`<p class="small">Os incrementos dos níveis ${ASI_LEVELS.filter(l=>l<=d.level).join(", ")} entram no passo Evolução.</p>`;
    return h;
  });
}
function stBg(){
  const d=WZ.d;
  return calc(d,()=>{
    const b=BGS[d.bg], r=raceObj();
    let h=`<p class="wz-lead">Escolha o antecedente: ele conta de onde o personagem veio e dá 2 perícias, ferramentas ou idiomas e ${d.rules==="2024"?"um talento de origem e os atributos que você pode aumentar":"uma característica"}. Clique em um cartão para trocar.</p>
    <div class="wz-cards wz-bgs" role="radiogroup" aria-label="Antecedente">${Object.entries(BGS).map(([k,x])=>`<button class="wz-opt ${k===d.bg?"on":""}" role="radio" aria-checked="${k===d.bg}" data-bg="${k}" onclick="wzSetBg('${k}')"><b>${x[0]}</b><span>${x[1].join(", ")}</span></button>`).join("")}</div>
    <h3>${b[0]}</h3>
    <div class="small" style="margin:6px 0"><b>Perícias:</b> ${b[1].join(", ")} · <b>Outras:</b> ${b[2]} · <b>Característica:</b> ${b[3]}</div>
    <div class="small">${BG_FEATURE[d.bg]||""}</div>`;
    if(d.rules==="2024") h+=bgAbilUI(d,"WZ.d")+`<p class="small">Equipamento do antecedente: o pacote do livro ou 50 po (anote na ficha).</p>`;
    const raceSk=[...(r.skills||[]),...(skillChoiceN()?d.raceSkillChoice:[])];
    b[1].forEach(s=>{ if(raceSk.includes(s)){ const cur=(d.bgSwap||{})[s]||""; const taken=new Set([...raceSk,...b[1],...(d.clsSkills||[])]);
      h+=`<div class="note">Você já tem <b>${s}</b> pela espécie. Escolha outra perícia no lugar: <select onchange="WZ.d.bgSwap['${s}']=this.value;wzRender()"><option value="">— escolha —</option>${SKILLS.map(([x])=>x).filter(x=>x===cur||!taken.has(x)).map(x=>`<option ${x===cur?"selected":""}>${x}</option>`).join("")}</select></div>`; } });
    const src=skillSources();
    h+=`<h3>Perícias de paladino (escolha 2)</h3><div class="chips">`+CLASS_SKILLS.map(s=>{ const mine=(d.clsSkills||[]).includes(s); const other=(src[s]||[]).filter(t=>t!=="cls"); const lock=!mine&&(other.length>0||(d.clsSkills||[]).length>=2);
      return `<label class="${lock?"locked":""}"><input type="checkbox" ${mine?"checked":""} ${lock?"disabled":""} onchange="wzToggle('clsSkills','${s}',2)"> ${s}${other.length?` <span class="tag ${other[0]}">${srcName(other[0])}</span>`:""}</label>`; }).join("")+`</div>`;
    h+=`<p class="small">Perícias que você terá: ${profSkills().sort().join(", ")||"—"}</p>`;
    return h;
  });
}
function wzSetBg(k){ if(!BGS[k]) return; WZ.d.bg=k; WZ.d.bgSwap={}; WZ.d.bgAbil=null;
  if(WZ.d.rules==='2024'){ WZ.d.bgAbil=defaultBgAbil(k); /* outras classes: +2/+1 pela prioridade da classe, não a do paladino */
    const c=WZ.d.cls?((window.CE_CLASSES24||{})[WZ.d.cls]||(window.CE_CLASSES||{})[WZ.d.cls]):null, ab=(BGS24[k]||[])[4]||[]; if(c&&c.prio){ const o=c.prio.filter(x=>ab.includes(x)); if(o.length>=2) WZ.d.bgAbil={[o[0]]:2,[o[1]]:1}; } }
  wzRender(); }
function wzPick(field,arr){ WZ.d[field]=arr[Math.floor(Math.random()*arr.length)]; wzRender(); }
function stPers(){
  const d=WZ.d, T=BG_TABLES[d.bg], b=BGS[d.bg];
  let h=`<p class="wz-lead">Opcional, mas ajuda a interpretar. Pode pular e preencher depois.</p>`;
  if(T){ const sel=(field,arr,label)=>`<label>${label} <span class="row" style="flex-wrap:nowrap"><select style="flex:1;max-width:100%" onchange="if(this.value!=='')WZ.d.${field}=BG_TABLES[WZ.d.bg].${field==="specialty"?"spec":field}[+this.value];wzRender()"><option value="">— escolher —</option>${arr.map((x,i)=>`<option value="${i}" ${x===d[field]?"selected":""}>${i+1}. ${escH(x)}</option>`).join("")}</select><button title="Sortear" onclick="wzPick('${field}',BG_TABLES[WZ.d.bg].${field==="specialty"?"spec":field})">🎲</button></span></label>`;
    h+=`<p class="small">Tabelas do ${b[0]} (Livro do Jogador).</p><div class="wz-grid2">${sel("specialty",T.spec,"Especialidade")}${sel("traits",T.traits,"Traço")}${sel("ideals",T.ideals,"Ideal")}${sel("bonds",T.bonds,"Vínculo")}${sel("flaws",T.flaws,"Defeito")}</div>`; }
  else h+=`<p class="small">Use as tabelas do ${b[0]} no Livro do Jogador (capítulo 4) ou escreva do seu jeito.</p>`;
  h+=`<div class="wz-grid2"><label>Traços de personalidade<textarea oninput="WZ.d.traits=this.value">${escH(d.traits)}</textarea></label><label>Ideais<textarea oninput="WZ.d.ideals=this.value">${escH(d.ideals)}</textarea></label>
  <label>Vínculos<textarea oninput="WZ.d.bonds=this.value">${escH(d.bonds)}</textarea></label><label>Defeitos<textarea oninput="WZ.d.flaws=this.value">${escH(d.flaws)}</textarea></label></div>`;
  return h;
}
function wzGold(){ const r=[rnd(4),rnd(4),rnd(4),rnd(4)]; WZ.eq.gold=r.reduce((a,b)=>a+b,0)*10; WZ.eq.goldDet=`5d4 [${r.join(", ")}] × 10`; wzRender(); }
function stEquip(){
  const E=WZ.eq, opt=(arr,cur)=>arr.map(n=>`<option ${n===cur?"selected":""}>${n}</option>`).join("");
  const rad=(k,v,label)=>`<label class="wz-radio"><input type="radio" name="eq_${k}" ${E[k]===v?"checked":""} onchange="WZ.eq.${k}='${v}';wzRender()"> ${label}</label>`;
  let h=`<p class="wz-lead">Equipamento inicial do paladino. Os itens vão direto para o inventário, já vestidos e empunhados.</p>
  <div class="chips"><button class="${E.mode==="kit"?"on":""}" onclick="WZ.eq.mode='kit';wzRender()">Pacote inicial da classe</button><button class="${E.mode==="gold"?"on":""}" onclick="WZ.eq.mode='gold';wzRender()">${WZ.d.rules==="2024"?"Começar com 150 po":"Começar com ouro"}</button></div>`;
  if(WZ.d.rules==="2024"){
    h+=E.mode==="kit"?`<div class="wz-eq"><div>Cota de malha, escudo, espada longa, 6 azagaias, símbolo sagrado <select onchange="WZ.eq.symbol=this.value">${opt(["Amuleto","Emblema","Relicário"],E.symbol)}</select>, pacote de sacerdote e 9 po.</div></div>`:`<p><b>150 po</b> para comprar o que quiser pelo menu Itens (botão +).</p>`;
    h+=`<p class="small">Opções do paladino nas regras de 2024. O equipamento do antecedente não entra automaticamente: anote-o no quadro Equipamento da ficha.</p>`;
    return h;
  }
  if(E.mode==="kit"){
    h+=`<div class="wz-eq"><div><b>1.</b> ${rad("a","shield","Uma arma marcial e um escudo")} ${rad("a","two","Duas armas marciais")}
      <div class="row"><select onchange="WZ.eq.w1=this.value">${opt(MARTIAL(),E.w1)}</select>${E.a==="two"?`<select onchange="WZ.eq.w2=this.value">${opt(MARTIAL(),E.w2)}</select>`:""}</div></div>
    <div><b>2.</b> ${rad("b","jav","Cinco azagaias")} ${rad("b","simple","Uma arma simples corpo a corpo")}${E.b==="simple"?`<div class="row"><select onchange="WZ.eq.simple=this.value">${opt(SIMPLE_MELEE(),E.simple)}</select></div>`:""}</div>
    <div><b>3.</b> ${rad("pack","Pacote de sacerdote","Pacote de sacerdote")} ${rad("pack","Pacote de aventureiro","Pacote de aventureiro")}</div>
    <div><b>4.</b> Cota de malha e um símbolo sagrado: <select onchange="WZ.eq.symbol=this.value">${opt(["Amuleto","Emblema","Relicário"],E.symbol)}</select></div></div>`;
    const str=calc(WZ.d,()=>score("for"));
    if(str<13) h+=`<div class="warn">A cota de malha pede Força 13 e seu personagem tem ${str}: deslocamento cai 3 m enquanto a usar.</div>`;
    h+=`<p class="small">O equipamento do antecedente não entra automaticamente: anote-o no quadro Equipamento da ficha.</p>`;
  } else h+=`<div class="row"><button class="primary" onclick="wzGold()">🎲 Rolar 5d4 × 10 po</button>${E.gold?`<span>${E.goldDet} = <b>${E.gold} po</b></span>`:""}</div><p class="small">Depois compre o que quiser pelo menu Itens (botão +).</p>`;
  return h;
}
/* widget de incremento: usado na criação e na subida */
function asiWidget(l,c,path){
  const sel=(f)=>`<select onchange="${path}.${f}=this.value;wzRender()">${ATTRS.map(([k,n])=>`<option value="${k}" ${c[f]===k?"selected":""}>${n}</option>`).join("")}</select>`;
  return `<div class="wz-asi"><b>${l}º nível${l===19&&S.rules==="2024"?" (Dádiva Épica)":""}</b>
    <select onchange="${path}.mode=this.value;wzRender()"><option value="2" ${c.mode==="2"?"selected":""}>+2 em um atributo</option><option value="11" ${c.mode==="11"?"selected":""}>+1 em dois atributos</option><option value="feat" ${c.mode==="feat"?"selected":""}>Talento (no lugar do incremento)</option></select>
    ${c.mode==="2"?sel("a"):c.mode==="11"?sel("a")+sel("b"):`<input placeholder="Nome do talento" value="${escH(c.feat)}" oninput="${path}.feat=this.value"><input placeholder="O que ele faz (resumo)" style="flex:1;min-width:180px" value="${escH(c.note)}" oninput="${path}.note=this.value">`}
    ${c.mode==="11"&&c.a===c.b?`<span class="warn" style="margin:0">Escolha dois atributos diferentes</span>`:""}</div>`;
}
function spellPicker(d,lim){
  return calc(d,()=>{
    if(LEVEL<castLvl()) return "";
    const sel=WZ.prep;
    let h=`<h3>Magias preparadas <span class="small">${sel.length} de ${lim} (${S.rules==="2024"?"tabela 2024":`CAR ${sgn(M("car"))} + ${Math.floor(LEVEL/2)}`})</span></h3>`;
    if(OATH_SPELLS.length) h+=`<p class="small">De juramento, sempre preparadas: ${OATH_SPELLS.join(", ")}.</p>`;
    h+=`<div class="wz-spells">`+Object.entries(SPELLS).filter(([s,x])=>x[0]<=maxSpellLevel()&&!NOT_PAL.includes(s)&&!OATH_SPELLS.includes(s)).sort((a,b)=>a[1][0]-b[1][0]||a[0].localeCompare(b[0])).map(([s,x])=>{
      const on=sel.includes(s), lock=!on&&sel.length>=lim;
      return `<label class="${lock?"locked":""}" title="${escH(x[2])}"><input type="checkbox" ${on?"checked":""} ${lock?"disabled":""} onchange="wzPrep('${s}',${lim})"> ${s} <span class="small">${x[0]}º${x[1]?" · C":""}</span></label>`; }).join("")+`</div>`;
    return h;
  });
}
function wzPrep(s,lim){ const a=WZ.prep, i=a.indexOf(s); if(i>=0) a.splice(i,1); else if(a.length<lim) a.push(s); wzRender(); }
function wzRollHP(n){ WZ.hpRolls=Array.from({length:n},()=>rnd(10)); WZ.hpMode="roll"; wzRender(); }
function stLevels(){
  const d=WZ.d, L=+d.level, is24=d.rules==="2024";
  const fin=wzBuild();
  const con=calc(fin,()=>M("con"));
  if(L===1&&!is24) return `<p class="wz-lead">No 1º nível não há escolhas extras.</p><div class="note">PV máximos: 10 + CON ${sgn(con)} = <b>${calc(fin,hpMax)}</b>. Você ganha Sentido Divino e Cura pelas Mãos. Estilo de luta e magias chegam no 2º nível; o Juramento de Vingança, no 3º.</div>`;
  let h=`<p class="wz-lead">${L===1?"Escolhas do 1º nível.":`Escolhas dos níveis 1 a ${L}.`}</p>`;
  if(is24) h+=`<h3>Maestria em armas (escolha 2)</h3>`+masteryUI(d,"WZ.d");
  if(L>=2) h+=`<h3>Estilo de luta</h3><div class="wz-cards">`+Object.entries(STYLES).map(([k,s])=>`<button class="wz-opt ${d.style===k?"on":""}" onclick="wzSet('style','${k}')"><b>${s[0]}</b><span>${s[1]}</span></button>`).join("")+`</div>`;
  const al=ASI_LEVELS.filter(l=>l<=L);
  if(al.length){ h+=`<h3>Incrementos no Valor de Habilidade${is24?" (ou talentos)":""}</h3>`+al.map(l=>{ WZ.asi[l]=WZ.asi[l]||defAsi(l); return asiWidget(l,WZ.asi[l],`WZ.asi[${l}]`); }).join("");
    h+=`<p class="small">Atributos finais: ${calc(fin,()=>ATTRS.map(([k])=>`${ATTR_ABBR[k]} ${score(k)}`).join(" · "))}</p>`; }
  if(L===1) h+=`<h3>Pontos de vida</h3><p>10 + CON ${sgn(con)} = <b>${calc(fin,hpMax)}</b></p>`;
  else { const avg=calc(Object.assign(structuredClone(fin),{hpMethod:"avg"}),hpMax);
    h+=`<h3>Pontos de vida</h3><label class="wz-radio"><input type="radio" name="wzhp" ${WZ.hpMode!=="roll"?"checked":""} onchange="WZ.hpMode='avg';wzRender()"> Média: 10 + 6 por nível acima do 1º, mais CON por nível = <b>${avg}</b></label>
    <label class="wz-radio"><input type="radio" name="wzhp" ${WZ.hpMode==="roll"?"checked":""} onchange="WZ.hpMode='roll';wzRender()"> Rolar ${L-1}d10</label>
    ${WZ.hpMode==="roll"?`<div class="row"><button class="primary" onclick="wzRollHP(${L-1})">🎲 Rolar ${L-1}d10</button>${WZ.hpRolls.length===L-1?`<span>[${WZ.hpRolls.join(", ")}] → PV máximos <b>${calc(fin,hpMax)}</b></span>`:"<span class='small'>Ainda não rolado: vale a média.</span>"}</div>`:""}`; }
  h+=spellPicker(fin,calc(fin,prepLimit));
  return h;
}
function stReview(){
  const fin=wzBuild();
  return calc(fin,()=>{
    const r=raceObj(), sb=subObj();
    const kv=[["Nome",escH(fin.name)],["Espécie",sb?sb.name:r.name],["Classe",`Paladino ${LEVEL}${LEVEL>=3?" (Vingança)":""}${rulesTag()}`],["Antecedente",BGS[fin.bg][0]],
      ["Atributos",ATTRS.map(([k])=>`${ATTR_ABBR[k]} ${score(k)} (${sgn(M(k))})`).join(" · ")],["PV máximos",hpMax()],["CA",ac()],["Deslocamento",String(speed()).replace(".",",")+" m"],
      ["Perícias",profSkills().sort().join(", ")],["Proficiência",sgn(PROF)]];
    kv.unshift(["Regras",fin.rules==="2024"?"D&amp;D 2024":"D&amp;D 5e (2014)"]); if(fin.rules==="2024") kv.push(["Maestria em armas",(fin.mastery||[]).join(", ")||"nenhuma"]);
    if(LEVEL>=2) kv.push(["Estilo de luta",STYLES[fin.style][0]],["Magias preparadas",(fin.prepared.join(", ")||"nenhuma")+(OATH_SPELLS.length?` + juramento: ${OATH_SPELLS.join(", ")}`:"")]);
    if(fin.featsTaken.length) kv.push(["Talentos",fin.featsTaken.map(f=>escH(f.name)).join(", ")]);
    kv.push(["Inventário",fin.inv.map(x=>ITEMS[x.i].n+(x.q>1?` ×${x.q}`:"")).join(", ")||(fin.gp?`${fin.gp} po`:"vazio")]);
    const w=warnings().filter(x=>!/Magias preparadas/.test(x)||true);
    return `<p class="wz-lead">Confira e crie. Tudo pode ser ajustado depois no Modo de edição.</p>`+kv.map(([a,b])=>`<div class="kv"><span>${a}</span><b>${b}</b></div>`).join("")
      +(w.length?`<h3>Pendências</h3>`+w.map(x=>`<div class="warn">${x}</div>`).join("")+`<p class="small">Você pode criar mesmo assim e resolver no Modo de edição.</p>`:`<div class="note">✔ Tudo de acordo com as regras.</div>`);
  });
}

/* ---------- subida de nível ---------- */
function openLevelUp(){
  if(LEVEL>=20){ toast("Já está no nível máximo"); return; }
  const base=structuredClone(S); delete base._undo;
  WZ.open=true; WZ.kind="level"; WZ.base=base; WZ.L=LEVEL+1;
  WZ.hpMode="avg"; WZ.hpRoll=0; WZ.style=S.style; WZ.asiL=defAsi(WZ.L); WZ.prep=[...(S.prepared||[])];
  WZ.xpFix=(+S.xp||0)<XP_TABLE[WZ.L-1];
  wzRender();
}
function lvBuild(){
  const d=structuredClone(WZ.base), L=WZ.L, oldL=L-1;
  d.level=L; d.style=WZ.style;
  if(ASI_LEVELS.includes(L)) applyAsi(d,L,WZ.asiL);
  const gain=WZ.hpMode==="roll"&&WZ.hpRoll?WZ.hpRoll:6;
  if(WZ.hpMode==="roll"&&WZ.hpRoll){ if(d.hpMethod!=="manual"){ d.hpRolls=6*(oldL-1); d.hpMethod="manual"; } d.hpRolls=(+d.hpRolls||0)+gain; }
  else if(d.hpMethod==="manual") d.hpRolls=(+d.hpRolls||0)+6;
  d.prepared=WZ.prep.slice(0,calc(d,prepLimit));
  if(WZ.xpFix) d.xp=Math.max(+d.xp||0,XP_TABLE[L-1]);
  return d;
}
function lvGains(){
  const L=WZ.L, b=WZ.base, n=lvBuild();
  const before=calc(b,()=>({prof:PROF,slots:slotMaxes(),oath:[...OATH_SPELLS],prep:prepLimit(),hp:hpMax(),lay:layMax()}));
  const after=calc(n,()=>({prof:PROF,slots:slotMaxes(),oath:[...OATH_SPELLS],prep:prepLimit(),hp:hpMax(),lay:layMax(),
    feats:CLASS_FEATS.filter(f=>f[2]===L).map(([nm,d])=>[nm,d==="__STYLE__"?"Escolha abaixo.":featText(d)])}));
  const li=[];
  after.feats.forEach(([nm,d])=>li.push(`<b>${nm}.</b> ${d}`));
  if(ASI_LEVELS.includes(L)&&L!==4) li.push("<b>Incremento no Valor de Habilidade.</b> +2 em um atributo, +1 em dois ou um talento: escolha abaixo.");
  if(L===3) li.push("<b>Juramento de Vingança.</b> Você faz o juramento sagrado e ganha as características e magias dele.");
  if(after.prof!==before.prof) li.push(`<b>Bônus de proficiência</b> ${sgn(before.prof)} → ${sgn(after.prof)}.`);
  const fmt=s=>s.map((m,i)=>`${m}×${i+1}º`).join(" ")||"nenhum";
  if(fmt(after.slots)!==fmt(before.slots)) li.push(`<b>Espaços de magia:</b> ${fmt(before.slots)} → ${fmt(after.slots)}${after.slots.length>before.slots.length?` (agora conjura magias de ${after.slots.length}º nível)`:""}.`);
  const newOath=after.oath.filter(x=>!before.oath.includes(x)); if(newOath.length) li.push(`<b>Magias de juramento novas:</b> ${newOath.join(", ")} (sempre preparadas).`);
  if(after.prep!==before.prep) li.push(`<b>Magias preparadas:</b> ${before.prep} → ${after.prep}.`);
  li.push(`<b>Cura pelas Mãos:</b> ${before.lay} → ${after.lay} PV.`);
  li.push(`<b>Dados de vida:</b> ${L}d10.`);
  return {li,before,after,n};
}
function lvRollHP(){ WZ.hpRoll=rnd(10); WZ.hpMode="roll"; wzRender(); }
function lvView(){
  const L=WZ.L, g=lvGains(), n=g.n, con=calc(n,()=>M("con"));
  let h=`<p class="wz-lead">${escH(WZ.base.name||"Seu personagem")} sobe do ${L-1}º para o <b>${L}º nível</b>.</p><h3>O que você ganha</h3><ul class="wz-gain">${g.li.map(x=>`<li>${x}</li>`).join("")}</ul>`;
  h+=`<h3>Pontos de vida</h3>
    <label class="wz-radio"><input type="radio" name="lvhp" ${WZ.hpMode!=="roll"?"checked":""} onchange="WZ.hpMode='avg';wzRender()"> Média: 6 + CON ${sgn(con)} = <b>+${Math.max(1,6+con)}</b></label>
    <label class="wz-radio"><input type="radio" name="lvhp" ${WZ.hpMode==="roll"?"checked":""} onchange="WZ.hpMode='roll';wzRender()"> Rolar 1d10 + CON</label>
    ${WZ.hpMode==="roll"?`<div class="row"><button class="primary" onclick="lvRollHP()" ${WZ.hpRoll?"disabled":""}>🎲 Rolar 1d10</button>${WZ.hpRoll?`<span>1d10 [${WZ.hpRoll}] ${sgn(con)} = <b>+${Math.max(1,WZ.hpRoll+con)}</b></span>`:"<span class='small'>Role antes de confirmar.</span>"}</div>`:""}
    <p class="small">PV máximos: ${g.before.hp} → <b>${g.after.hp}</b>${ASI_LEVELS.includes(L)?" (um aumento de Constituição também soma nos níveis anteriores)":""}.</p>`;
  if(L===2) h+=`<h3>Estilo de luta</h3><div class="wz-cards">`+Object.entries(STYLES).map(([k,s])=>`<button class="wz-opt ${WZ.style===k?"on":""}" onclick="WZ.style='${k}';wzRender()"><b>${s[0]}</b><span>${s[1]}</span></button>`).join("")+`</div>`;
  if(ASI_LEVELS.includes(L)){ h+=`<h3>Incremento no Valor de Habilidade</h3>`+asiWidget(L,WZ.asiL,"WZ.asiL");
    const over=calc(n,()=>ATTRS.filter(([k])=>score(k)>20).map(([,nm])=>nm)); if(over.length) h+=`<div class="warn">${over.join(", ")} passaria de 20. Escolha outro atributo.</div>`;
    h+=`<p class="small">Atributos: ${calc(n,()=>ATTRS.map(([k])=>`${ATTR_ABBR[k]} ${score(k)}`).join(" · "))}</p>`; }
  if(L>=2){ const lim=calc(n,prepLimit); const changed=g.after.prep!==g.before.prep||g.after.slots.length!==g.before.slots.length;
    h+=`<details class="wz-det" ${changed?"open":""}><summary>Revisar magias preparadas${changed?" (o limite ou as magias disponíveis mudaram)":""}</summary>${spellPicker(n,lim)}</details>`; }
  if((+WZ.base.xp||0)<XP_TABLE[L-1]) h+=`<label class="wz-radio"><input type="checkbox" ${WZ.xpFix?"checked":""} onchange="WZ.xpFix=this.checked"> Ajustar XP para ${XP_TABLE[L-1].toLocaleString("pt-BR")} (o mínimo do ${L}º nível). Desmarque se a mesa sobe por marco.</label>`;
  return h;
}
function lvBlocking(){
  const n=lvBuild(), L=WZ.L, p=[];
  if(WZ.hpMode==="roll"&&!WZ.hpRoll) p.push("Role o d10 de PV ou escolha a média.");
  if(ASI_LEVELS.includes(L)){ const c=WZ.asiL; if(c.mode==="11"&&c.a===c.b) p.push("Escolha dois atributos diferentes."); if(c.mode==="feat"&&!(c.feat||"").trim()) p.push("Dê um nome ao talento.");
    if(calc(n,()=>ATTRS.some(([k])=>score(k)>20))) p.push("Nenhum atributo pode passar de 20."); }
  return p;
}
function lvConfirm(){
  if(lvBlocking().length) return;
  const n=lvBuild(); const oldMax=hpMax();
  n._undo=JSON.stringify(WZ.base);
  S=n; syncLevel(); const newMax=hpMax();
  S.hp=Math.min(newMax,(+S.hp||0)+Math.max(0,newMax-oldMax));
  addLog(`⬆️ Subiu para o <b>${LEVEL}º nível</b> (PV máximos ${oldMax} → ${newMax})`,"⬆️");
  WZ.open=false; wzRender(); renderAll(); touchIdx(); toast(`${S.name||"Personagem"} agora é nível ${LEVEL}!`);
}
function undoLevel(){
  if(!S._undo) return;
  ask(`Desfazer a última subida de nível e voltar ao nível ${LEVEL-1}? Rolagens e anotações feitas depois dela também voltam.`,"Desfazer",()=>{
    try{ S=Object.assign(structuredClone(DEFAULT),JSON.parse(S._undo)); delete S._undo; syncLevel(); save(); renderAll(); touchIdx(); toast(`De volta ao nível ${LEVEL}`); }catch(e){ toast("Não consegui desfazer"); }
  });
}
function wzEditButtons(){
  const el=$("e_lvlBtns"); if(!el) return;
  el.innerHTML=(LEVEL<20?`<button class="primary" onclick="openLevelUp()">⬆️ Subir para o ${LEVEL+1}º nível (guiado)</button>`:"")+(S._undo?`<button onclick="undoLevel()">↩️ Desfazer última subida</button>`:"")
    +`<label class="small wz-rules">Regras <select onchange="setRules(this.value);this.value=S.rules==='2024'?'2024':'2014'"><option value="2014" ${S.rules!=="2024"?"selected":""}>D&amp;D 5e (2014)</option><option value="2024" ${S.rules==="2024"?"selected":""}>D&amp;D 2024</option></select></label>`;
  const th=$("e_bonTh"); if(th) th.textContent=S.rules==="2024"?"Antecedente":"Espécie";
  const sw=$("e_bgSwap"); if(sw){ let x=$("e_bg24"); if(!x){ x=document.createElement("div"); x.id="e_bg24"; sw.after(x); } x.innerHTML=S.rules==="2024"?bgAbilUI(S,"S"):""; }
  const cw=$("e_combatWarn"); if(cw){ let x=$("e_mast"); if(!x){ x=document.createElement("div"); x.id="e_mast"; cw.after(x); } x.innerHTML=S.rules==="2024"?`<h3 style="margin-top:8px">Maestria em armas <span class="small">(2 armas, troca num descanso longo)</span></h3>`+masteryUI(S,"S"):""; }
}
function setRules(v){
  v=v==="2024"?"2024":"2014"; if((S.rules==="2024"?"2024":"2014")===v) return;
  ask(`Mudar ${S.name||"este personagem"} para as regras ${v==="2024"?"de 2024":"de 2014"}? Espécie, antecedente e estilo de luta que não existem nessa versão serão trocados, e os bônus de atributo passam a vir ${v==="2024"?"do antecedente":"da espécie"}.`,"Mudar regras",()=>{
    S.rules=v; S.bgAbil=v==="2024"?defaultBgAbil(S.bg):null; S.raceAttrChoice=[]; S.raceSkillChoice=[]; S.bgSwap={};
    syncLevel(); if(v==="2024") S.bgAbil=defaultBgAbil(S.bg); save(); renderAll(); touchIdx(); toast(`Regras ${v} aplicadas`);
  });
}

/* ---------- regras 2014/2024 no assistente e na edição ---------- */
function wzRules(r){ WZ.d.rules=r; WZ.d.raceAttrChoice=[]; WZ.d.raceSkillChoice=[]; WZ.d.bgSwap={}; WZ.prep=[];
  calc(WZ.d,()=>{ S.bgAbil=r==="2024"?defaultBgAbil(S.bg):null; }); WZ.eq.mode="kit"; wzRender(); }
const nsObj=ns=>ns==="S"?S:WZ.d;
function nsRedraw(ns){ if(ns==="S"){ save(); renderAll(); } else wzRender(); }
function bgAbilUI(d,ns){
  const ab=(BGS24[d.bg]||[])[4]||[], cur=d.bgAbil||{}, keys=Object.keys(cur).filter(k=>ab.includes(k)&&+cur[k]>0);
  const mode=keys.length===3?"111":"21";
  const nm=k=>ATTRS.find(x=>x[0]===k)[1];
  let h=`<div class="note" style="margin-top:8px"><b>Atributos do antecedente (2024):</b> ${ab.map(nm).join(", ")}<div class="row" style="margin-top:6px">
    <button class="${mode==="21"?"primary":""}" onclick="bgMode('${ns}','21')">+2 e +1</button><button class="${mode==="111"?"primary":""}" onclick="bgMode('${ns}','111')">+1 em cada um</button>`;
  if(mode==="21"){ const k2=keys.find(k=>+cur[k]===2)||ab[0], k1=keys.find(k=>+cur[k]===1)||ab[1];
    const sel=(v,which)=>`<select onchange="bg21('${ns}','${which}',this.value)">${ab.map(k=>`<option value="${k}" ${k===v?"selected":""}>${nm(k)}</option>`).join("")}</select>`;
    h+=` <span>+2 em ${sel(k2,"a")} e +1 em ${sel(k1,"b")}</span>${k2===k1?`<span class="warn" style="margin:0">escolha dois diferentes</span>`:""}`; }
  return h+`</div></div>`;
}
function bgMode(ns,m){ const d=nsObj(ns), ab=(BGS24[d.bg]||[])[4]||[]; d.bgAbil=m==="111"?Object.fromEntries(ab.map(k=>[k,1])):defaultBgAbil(d.bg); nsRedraw(ns); }
function bg21(ns,which,k){ const d=nsObj(ns), ab=(BGS24[d.bg]||[])[4]||[], cur=d.bgAbil||{};
  let k2=Object.keys(cur).find(x=>+cur[x]===2&&ab.includes(x))||ab[0], k1=Object.keys(cur).find(x=>+cur[x]===1&&ab.includes(x))||ab[1];
  if(which==="a") k2=k; else k1=k; d.bgAbil=k2===k1?{[k2]:2}:{[k2]:2,[k1]:1}; nsRedraw(ns); }
function masteryUI(d,ns){
  const sel=d.mastery||[], list=ITEMS.filter(i=>i.c==="armas"&&MASTERY[i.n]).map(i=>i.n);
  return `<div class="wz-mast">`+list.map(n=>{ const on=sel.includes(n), lock=!on&&sel.length>=2;
    return `<label class="${lock?"locked":""}" title="${MASTERY[n]}: ${MASTERY_DESC[MASTERY[n]]}"><input type="checkbox" ${on?"checked":""} ${lock?"disabled":""} onchange="mToggle('${ns}','${n}')"> ${n} <span class="small">${MASTERY[n]}</span></label>`; }).join("")+`</div>`;
}
function mToggle(ns,n){ const d=nsObj(ns); d.mastery=d.mastery||[]; const i=d.mastery.indexOf(n); if(i>=0) d.mastery.splice(i,1); else if(d.mastery.length<2) d.mastery.push(n); nsRedraw(ns); }

/* ---------- moldura do assistente ---------- */
function wzRender(){
  let box=$("wzModal"); if(!box){ box=document.createElement("div"); box.id="wzModal"; document.body.appendChild(box); }
  if(!WZ.open){ box.innerHTML=""; document.body.classList.remove("wz-lock"); return; }
  document.body.classList.add("wz-lock");
  const keep=box.querySelector(".modal-bg"), st=keep?keep.scrollTop:0;
  let head, body, foot;
  if(WZ.kind==="create"){
    const i=WZ.step;
    head=`<h2>✨ Novo personagem</h2><div class="wz-steps">${CSTEPS.map(([n],k)=>`<button class="${k===i?"on":k<i?"done":""}" onclick="wzGo(${k})"><span>${k+1}</span>${n}</button>`).join("")}</div>`;
    body=calc(WZ.d,()=>`<h3 class="wz-title">${i+1}. ${CSTEPS[i][0]}</h3>`+window[CSTEPS[i][1]]());
    foot=`<button onclick="wzClose()">Cancelar</button><span style="flex:1"></span>${i>0?`<button onclick="wzGo(${i-1})">← Voltar</button>`:""}${i<CSTEPS.length-1?`<button class="primary" onclick="wzGo(${i+1})">Próximo →</button>`:`<button class="primary" onclick="wzFinish()">Criar personagem ✔</button>`}`;
  } else {
    head=`<h2>⬆️ Subir de nível</h2>`;
    body=lvView(); const p=lvBlocking();
    foot=`<button onclick="wzClose()">Cancelar</button><span style="flex:1"></span>${p.length?`<span class="small wz-block">${p[0]}</span>`:""}<button class="primary" ${p.length?"disabled":""} onclick="lvConfirm()">Subir para o ${WZ.L}º nível ✔</button>`;
  }
  box.innerHTML=`<div class="modal-bg wz-bg"><div class="wz" role="dialog" aria-modal="true"><div class="wz-head">${head}</div><div class="wz-body">${body}</div><div class="wz-foot">${foot}</div></div></div>`;
  const nb=box.querySelector(".modal-bg"); if(nb) nb.scrollTop=st;
}
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&WZ.open&&$("dlg").classList.contains("hide")) wzClose(); });
/* botão de nível no cabeçalho da ficha */
(()=>{ const mb=$("modesBar"); if(mb&&!$("btnLvl")){ const b=document.createElement("button"); b.id="btnLvl"; b.title="Subir de nível (guiado)"; b.textContent="⬆️ Nível"; b.onclick=()=>openLevelUp(); mb.appendChild(b); } })();
if(UI.screen==="chars") renderChars();
