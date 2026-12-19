(function(){
"use strict";
const $$=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const pick=a=>a[Math.floor(Math.random()*a.length)];
/* espécie e antecedente que combinam com cada classe (regras 2014 / 2024) */
const DEF={
 barbaro:{r14:["meioorc",""],b14:"forasteiro",r24:["golias","pedra"],b24:"soldado",d:"Fúria e machado grande"},
 bardo:{r14:["meioelfo",""],b14:"artista",r24:["humano",""],b24:"artista",d:"Magia, inspiração e perícias"},
 bruxo:{r14:["tiefling",""],b14:"charlatao",r24:["tiefling","infernal"],b24:"charlatao",d:"Rajada mística e pacto"},
 clerigo:{r14:["anao","colina"],b14:"acolito",r24:["anao",""],b24:"acolito",d:"Cura, armadura e magia divina"},
 druida:{r14:["elfo","floresta"],b14:"eremita",r24:["elfo","floresta"],b24:"eremita",d:"Natureza e forma selvagem"},
 feiticeiro:{r14:["draconato",""],b14:"nobre",r24:["draconato","vermelho"],b24:"charlatao",d:"Magia inata e metamagia"},
 guerreiro:{r14:["humano","comum"],b14:"soldado",r24:["humano",""],b24:"soldado",d:"Armas, armadura e ataques extras"},
 ladino:{r14:["halfling","pesleves"],b14:"criminoso",r24:["halfling",""],b24:"criminoso",d:"Furtividade e ataque furtivo"},
 mago:{r14:["elfo","alto"],b14:"sabio",r24:["elfo","alto"],b24:"sabio",d:"Grimório e a maior lista de magias"},
 monge:{r14:["elfo","floresta"],b14:"eremita",r24:["elfo","floresta"],b24:"guia",d:"Artes marciais e chi"},
 paladino:{r14:["humano","comum"],b14:"soldado",r24:["aasimar",""],b24:"nobre",d:"Destruição divina e auras"},
 patrulheiro:{r14:["elfo","floresta"],b14:"forasteiro",r24:["elfo","floresta"],b24:"guia",d:"Arco, rastreio e magia da natureza"}};
const NOMES=["Aelar","Brunhilda","Caeldrin","Dagna","Eldon","Fenna","Garrick","Helja","Ivellios","Jorunn","Kethra","Lorien","Mirabel","Nym","Orsik","Perrin","Quelenna","Rurik","Sariel","Thorin","Ulla","Vesper","Wren","Ysolde","Zook","Tamsin","Bryn","Corrin","Elowen","Halvar"];
const Q={open:false,cls:"guerreiro",rules:"2024",level:1,name:"",bg:""};
/* antecedentes do conjunto de regras escolhido; Q.bg vazio = o sugerido para a classe */
const bgSet=()=>(Q.rules==="2024"&&typeof BGS24!=="undefined")?BGS24:(typeof RS!=="undefined"&&RS["2014"]?RS["2014"].bgs:BGS);
const bgSug=()=>{ const df=DEF[Q.cls]||DEF.guerreiro; return Q.rules==="2024"?df.b24:df.b14; };
const bgCur=()=>(Q.bg&&bgSet()[Q.bg])?Q.bg:bgSug();
window.QB=Q;
const ICQ={barbaro:"battle-axe",bardo:"lyre",bruxo:"warlock-eye",clerigo:"holy-symbol",druida:"oak-leaf",feiticeiro:"fire-ray",guerreiro:"crossed-swords",ladino:"hood",mago:"pointy-hat",monge:"fist",paladino:"checked-shield",patrulheiro:"pocket-bow"};
const icq=k=>document.getElementById("ic-"+ICQ[k])?`<svg aria-hidden="true"><use href="#ic-${ICQ[k]}"/></svg>`:"";
const clsList=()=>{ const C=window.CE_CLASSES||{}; return ["paladino",...Object.keys(C)].filter((k,i,a)=>a.indexOf(k)===i); };
const cdata=k=>k==="paladino"?{n:"Paladino",ic:"🛡️",prio:["for","car","con","sab","des","int"],sk:[2,["Atletismo","Intuição","Intimidação","Medicina","Persuasão","Religião"]]}:((Q.rules==="2024"&&window.CE_CLASSES24&&window.CE_CLASSES24[k])||(window.CE_CLASSES||{})[k]);
function view(){
  const L=clsList();
  return `<div class="qb" role="dialog" aria-modal="true" aria-label="Criação rápida"><h2>⚡ Criação rápida</h2>
  <p class="lead">Escolha a classe (e, se quiser, o antecedente) e pronto: espécie, atributos, perícias, equipamento e magias vêm preenchidos com escolhas sensatas. Tudo pode ser trocado depois no Modo de edição.</p>
  <div class="grid2"><label>Nome<div style="display:flex;gap:6px"><input id="qb_name" value="${E(Q.name)}" placeholder="ex.: Brunhilda" oninput="QB.name=this.value" style="flex:1"><button onclick="QB.name=QBnome();qbPaint()" title="Sortear nome" aria-label="Sortear nome">🎲</button></div></label>
   <label>Nível<select onchange="QB.level=+this.value">${Array.from({length:20},(_,i)=>`<option value="${i+1}" ${Q.level===i+1?"selected":""}>${i+1}º nível</option>`).join("")}</select></label>
   <label>Regras<div class="seg"><button class="${Q.rules==="2014"?"on":""}" onclick="QB.rules='2014';qbPaint()">2014</button><button class="${Q.rules==="2024"?"on":""}" onclick="QB.rules='2024';qbPaint()">2024</button></div></label>
   <label>Antecedente<select id="qb_bg" onchange="QB.bg=this.value;qbPaint()">${Object.entries(bgSet()).map(([k,x])=>`<option value="${k}" ${k===bgCur()?"selected":""}>${E(x[0])}${k===bgSug()?" (sugerido)":""}</option>`).join("")}</select></label></div>
  <div class="cls">${L.map(k=>{ const d=cdata(k)||{n:k}; return `<button class="${Q.cls===k?"on":""}" onclick="QB.cls='${k}';qbPaint()"><b>${icq(k)||E(d.ic||"")} ${E(d.n)}</b><span>${E((DEF[k]||{}).d||"")}</span></button>`; }).join("")}</div>
  <div class="sum">${summary()}</div>
  <div class="acts"><button onclick="qbClose()">Cancelar</button><button onclick="qbRandom()">🎲 Sortear tudo</button><button class="primary" onclick="qbCreate()">Criar personagem</button></div></div>`; }
function summary(){ const k=Q.cls, df=DEF[k]||{}, r=Q.rules==="2024"?df.r24:df.r14, b=bgCur();
  const RR=(Q.rules==="2024"&&typeof RACES24!=="undefined")?RACES24:RACES, BB=bgSet();
  const rc=RR[r&&r[0]]||{}, sb=rc.subs&&rc.subs[r[1]], bg=BB[b]; const d=cdata(k)||{};
  return `<b>${E(sb?sb.name:(rc.name||""))}</b> · <b>${E(d.n||"")}</b> ${Q.level}º nível · antecedente <b>${E(bg?(bg.name||bg[0]):"")}</b> · atributos pela matriz padrão, priorizando ${(d.prio||[]).slice(0,2).map(x=>ATTR_ABBR[x]).join(" e ")}.`; }
window.QBnome=()=>pick(NOMES);
window.qbPaint=()=>{ let m=$$("qb_modal"); if(!Q.open){ if(m) m.remove(); return; }
  if(!m){ m=document.createElement("div"); m.id="qb_modal"; m.className="qb-bg"; m.onclick=e=>{ if(e.target===m) qbClose(); }; document.body.appendChild(m); }
  m.innerHTML=view(); };
window.qbOpen=()=>{ Q.open=true; Q.name=""; Q.bg=""; Q.rules=(typeof S!=="undefined"&&S&&S.rules)||"2024"; qbPaint(); const i=$$("qb_name"); if(i) i.focus(); };
window.qbClose=()=>{ Q.open=false; qbPaint(); };
window.qbRandom=()=>{ Q.cls=pick(clsList()); Q.name=pick(NOMES); Q.bg=pick(Object.keys(bgSet())); qbPaint(); };
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&Q.open) qbClose(); });
function bestSkills(d,taken,n){ const list=(d.sk&&d.sk[1])||SKILLS.map(([s])=>s); const attr=Object.fromEntries(SKILLS);
  return list.filter(s=>!taken.includes(s)).map((s,i)=>[s,(d.prio||[]).indexOf(attr[s]),i]).sort((a,b)=>(a[1]<0?9:a[1])-(b[1]<0?9:b[1])||a[2]-b[2]).slice(0,n).map(x=>x[0]); }
window.qbCreate=()=>{ try{
  const k=Q.cls, df=DEF[k]||DEF.guerreiro, r24=Q.rules==="2024";
  wzCreate(); wzRules(Q.rules); if(window.ceWzClass) ceWzClass(k);
  const D=WZ.d; D.name=(Q.name||"").trim()||pick(NOMES); D.level=Q.level; D.xp=XP_TABLE[Q.level-1]||0;
  const r=r24?df.r24:df.r14; D.race=r[0]; if(r[1]) D.subrace=r[1]; else delete D.subrace; D.bg=bgCur();
  const d=cdata(k)||{}; const prio=d.prio||["for","con","des","sab","car","int"];
  D.method="array"; const v=[15,14,13,12,10,8]; prio.forEach((a,i)=>D.base[a]=v[i]);
  if(r24&&typeof BGS24!=="undefined"){ const ab=(BGS24[D.bg]||[])[4]||[]; const o=prio.filter(a=>ab.includes(a)); if(o.length>=2) D.bgAbil={[o[0]]:2,[o[1]]:1}; }
  // ASI: +2 no atributo principal enquanto não passar de 20, depois no segundo
  WZ.asi={}; let main=prio[0], sec=prio[1], sc={...D.base}; const asiL=(d.asi||ASI_LEVELS||[4,8,12,16,19]).filter(l=>l<=Q.level);
  asiL.forEach(l=>{ WZ.asi[l]={mode:"feat",a:main,b:sec,feat:"(provisório)",note:""}; });
  asiL.forEach(l=>{ const sc2=k2=>{ try{ return calc(wzBuild(),()=>score(k2)); }catch(e){ return 10; } };
    const a=prio.find(k2=>sc2(k2)<=18); if(a){ WZ.asi[l]={mode:"2",a,b:a===main?sec:main,feat:"",note:""}; return; }
    const two=prio.filter(k2=>sc2(k2)<=19).slice(0,2); WZ.asi[l]=two.length===2?{mode:"11",a:two[0],b:two[1],feat:"",note:""}:{mode:"feat",a:main,b:sec,feat:"Talento à escolha",note:"Escolha um talento"}; });
  // perícias de classe sem repetir as do antecedente
  const BB=bgSet(); const bgSk=((BB[D.bg]||[])[1])||[];
  D.clsSkills=bestSkills(d,bgSk,(d.sk&&d.sk[0])||2);
  if(D.race==="meioelfo") D.raceAttrChoice=prio.filter(a=>a!=="car").slice(0,2);
  try{ const n=calc(wzBuild(),skillChoiceN)||0; if(n) D.raceSkillChoice=bestSkills({prio,sk:[n,null]},[...bgSk,...D.clsSkills],n); }catch(e){}
  if(r24&&typeof MASTERY!=="undefined"){ const kit=(d.kit||[]).filter((n,i,a)=>MASTERY[n]&&a.indexOf(n)===i);
    const dex=prio.indexOf("des")<prio.indexOf("for"); const extra=dex?["Rapieira","Arco curto","Arco longo","Adaga"]:["Espada longa","Machado grande","Lança","Martelo de guerra"];
    D.mastery=[...kit,...extra.filter(n=>MASTERY[n])].filter((n,i,a)=>a.indexOf(n)===i).slice(0,2); }
  if(k==="paladino"){ const mx=calc(wzBuild(),maxSpellLevel), lim=calc(wzBuild(),prepLimit);
    const fav=["Bênção","Escudo da Fé","Comando","Curar Ferimentos","Heroísmo","Proteção contra o Bem e Mal","Auxílio Divino","Restauração Menor","Ajuda","Arma Mágica","Localizar Objeto","Revivificar","Dissipar Magia","Manto do Cruzado","Aura de Vitalidade","Banimento","Aura de Vida","Destruição Banidora","Círculo de Poder","Dissipar o Bem e Mal"];
    WZ.prep=fav.filter(n=>{ const sp=spellRow(n); return sp&&sp[9].includes("P")&&sp[1]>0&&sp[1]<=mx; }).slice(0,lim); }
  else if(window.ceAutoSpells){ D.clsSpells=ceAutoSpells(wzBuild()); }
  Q.open=false; qbPaint(); wzFinish();
  setTimeout(()=>toast(`${S.name} está pronto. Confira os avisos no Modo de edição.`),1200);
 }catch(e){ console.error("rapida",e); toast("Não consegui criar o personagem rápido"); } };
const _rc=renderChars; window.renderChars=renderChars=function(){ const r=_rc.apply(this,arguments); try{ const g=$$("mc_grid"); if(g&&!$$("qb_card")){ const b=document.createElement("button"); b.id="qb_card"; b.className="menu-card wz-new"; b.onclick=qbOpen; b.innerHTML=`<div class="ic">⚡</div><div class="t">Criação rápida</div><div class="d">Personagem pronto em um clique, com escolhas sensatas</div>`; g.appendChild(b); } }catch(e){} return r; };
try{ if(typeof UI!=="undefined"&&UI.screen==="chars") renderChars(); }catch(e){}
})();
