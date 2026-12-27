(function(){
const $$=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const online=()=>!!(typeof AUTH!=="undefined"&&AUTH.in&&AUTH.db&&AUTH.id);
const SK="mesa-docs-vistos";
const HO={gm:{id:null,un:null,list:null},pl:{id:null,un:null,list:[]},draft:{t:"",x:"",img:null},busy:false,first:true};
const seen=()=>{ try{ return JSON.parse(localStorage.getItem(SK)||"{}"); }catch(e){ return {}; } };
const markSeen=list=>{ const s=seen(); list.forEach(h=>s[h.id]=h.d.em||1); try{ localStorage.setItem(SK,JSON.stringify(s)); }catch(e){} };
const sorted=docs=>docs.map(x=>({id:x.id,d:x.data()||{}})).sort((a,b)=>(b.d.em||0)-(a.d.em||0));
function hm(t){ if(!t) return ""; const d=new Date(t); return d.toLocaleDateString("pt-BR")+" "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }

/* ---------- mestre ---------- */
function gmSub(id){
  if(HO.gm.id===id) return; if(HO.gm.un){ try{HO.gm.un();}catch(e){} }
  HO.gm={id,un:null,list:null};
  HO.gm.un=AUTH.db.collection("campanhas/"+id+"/documentos").onSnapshot(s=>{ if(HO.gm.id!==id) return; HO.gm.list=sorted(s.docs); if(window.paintCampPub) paintCampPub(); },()=>{ HO.gm.list=[]; });
}
window.hoGmBox=function(v){
  if(!online()) return ""; gmSub(v.id); const L=HO.gm.list, D=HO.draft;
  return `<div class="cp-box" id="ho_gm"><h2>📜 Documentos para os jogadores</h2>
  <p class="small">Cartas, mapas, pistas e retratos. Quando você mostra um documento, ele aparece para todos os jogadores da campanha, na ficha e no mapa.</p>
  <div class="ho-form">
    <input id="cp_ho_t" placeholder="Título (ex.: Carta do barão)" maxlength="80" value="${esc(D.t)}" oninput="hoDraft()" aria-label="Título do documento">
    <textarea id="cp_ho_x" placeholder="Texto que os jogadores vão ler (opcional)" maxlength="4000" oninput="hoDraft()" aria-label="Texto do documento">${esc(D.x)}</textarea>
    <div class="row"><label class="small" style="display:flex;gap:6px;align-items:center">Imagem (opcional) <input type="file" id="cp_ho_f" accept="image/*" onchange="hoPick(this)"></label>
    ${D.img?`<span class="small">Imagem pronta (${Math.round(D.img.length*0.75/1024)} KB) <button onclick="hoDraft(1)">Tirar imagem</button></span>`:""}</div>
    <div class="row"><button class="primary" onclick="hoSave(true)" ${HO.busy?"disabled":""}>Mostrar aos jogadores</button><button onclick="hoSave(false)" ${HO.busy?"disabled":""}>Guardar escondido</button></div>
  </div>
  ${L===null?`<p class="small">Carregando…</p>`:!L.length?`<p class="small">Nenhum documento ainda.</p>`:`<div class="ho-list">${L.map(h=>`<div class="ho-item"><div class="h"><b>${esc(h.d.titulo||"Sem título")}</b>
    <span class="ho-vis ${h.d.visivel?"":"off"}">${h.d.visivel?"Jogadores veem":"Escondido"}</span>
    <button onclick="hoVis('${esc(h.id)}',${!h.d.visivel})">${h.d.visivel?"Esconder":"Mostrar"}</button><button onclick="hoDel('${esc(h.id)}')">Apagar</button></div>
    ${h.d.img?`<img src="${esc(h.d.img)}" alt="${esc(h.d.titulo||"Imagem do documento")}">`:""}${h.d.texto?`<div class="tx">${esc(h.d.texto)}</div>`:""}</div>`).join("")}</div>`}
  </div>`;
};
window.hoDraft=function(clearImg){ const t=$$("cp_ho_t"), x=$$("cp_ho_x"); if(t) HO.draft.t=t.value; if(x) HO.draft.x=x.value; if(clearImg===1){ HO.draft.img=null; paintCampPub(); } };
function shrink(file){ return new Promise((ok,no)=>{ const fr=new FileReader(); fr.onerror=no; fr.onload=()=>{ const im=new Image(); im.onerror=no; im.onload=()=>{
  let w=im.width,h=im.height,max=1100; const c=document.createElement("canvas"), g=c.getContext("2d");
  for(let k=0;k<8;k++){ const s=Math.min(1,max/Math.max(w,h)); c.width=Math.round(w*s); c.height=Math.round(h*s); g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0,c.width,c.height);
    for(const q of [.8,.65,.5]){ const u=c.toDataURL("image/jpeg",q); if(u.length<230000) return ok(u); } max=Math.round(max*.75); }
  no(new Error("grande")); }; im.src=fr.result; }; fr.readAsDataURL(file); }); }
window.hoPick=async function(inp){ const f=inp.files&&inp.files[0]; if(!f) return; hoDraft();
  try{ HO.draft.img=await shrink(f); }catch(e){ toast("Não consegui usar essa imagem"); } paintCampPub(); };
window.hoSave=async function(vis){ hoDraft(); const D=HO.draft, id=HO.gm.id; if(!id) return;
  if(!D.t.trim()&&!D.x.trim()&&!D.img){ toast("Escreva um título, um texto ou escolha uma imagem"); return; }
  HO.busy=true; paintCampPub();
  try{ const did="d"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    await AUTH.db.doc("campanhas/"+id+"/documentos/"+did).set({titulo:(D.t.trim()||"Documento").slice(0,80),texto:D.x.slice(0,4000),img:D.img||"",visivel:!!vis,em:Date.now(),por:AUTH.name||"Mestre"});
    HO.draft={t:"",x:"",img:null}; toast(vis?"Documento mostrado aos jogadores":"Documento guardado");
  }catch(e){ toast("Não consegui salvar o documento"); }
  HO.busy=false; paintCampPub(); };
window.hoVis=async function(did,vis){ try{ await AUTH.db.doc("campanhas/"+HO.gm.id+"/documentos/"+did).update({visivel:vis,em:Date.now()}); }catch(e){ toast("Não consegui alterar"); } };
window.hoDel=function(did){ const h=(HO.gm.list||[]).find(x=>x.id===did);
  ask(`Apagar o documento ${h&&h.d.titulo||""}? Os jogadores deixam de ver.`,"Apagar documento",async()=>{ try{ await AUTH.db.doc("campanhas/"+HO.gm.id+"/documentos/"+did).delete(); }catch(e){ toast("Não consegui apagar"); } }); };

/* ---------- jogador ---------- */
function plSub(id){
  if(HO.pl.id===id) return; if(HO.pl.un){ try{HO.pl.un();}catch(e){} }
  HO.pl={id,un:null,list:[]}; if(!id||!online()) return; let first=true;
  HO.pl.un=AUTH.db.collection("campanhas/"+id+"/documentos").onSnapshot(s=>{
    if(HO.pl.id!==id) return; HO.pl.list=sorted(s.docs).filter(h=>h.d.visivel);
    const sn=seen(), fresh=HO.pl.list.filter(h=>(sn[h.id]||0)<(h.d.em||1));
    if(!first&&fresh.length) toast(`📜 O mestre mostrou: ${fresh[0].d.titulo||"um documento"}`);
    first=false; paintBtn(); if(window.ldPaint) ldPaint(); if($$("ho_modal")&&!$$("ho_modal").classList.contains("hide")) paintModal();
  },()=>{});
}
function unread(){ const sn=seen(); return HO.pl.list.filter(h=>(sn[h.id]||0)<(h.d.em||1)).length; }
function btnHtml(){ const n=unread(); return `📜 Documentos${n?`<span class="ho-new">${n} novo${n>1?"s":""}</span>`:""}`; }
function paintBtn(){ document.querySelectorAll(".ho-btn").forEach(b=>{ b.innerHTML=btnHtml(); b.style.display=HO.pl.list.length?"":"none"; }); }
window.hoPlBtn=function(campId){ plSub(campId); return `<button class="ho-btn" onclick="hoOpen()" style="${HO.pl.list.length?"":"display:none"}">${btnHtml()}</button>`; };
/* usado pelo bloco lado: imagens que o mestre mostrou */
window.hoImgs={sub:plSub,list:()=>HO.pl.list.filter(h=>h.d.img),novo:h=>(seen()[h.id]||0)<(h.d.em||1),visto:h=>{ markSeen([h]); paintBtn(); }};
function paintModal(){ const m=$$("ho_modal"), L=HO.pl.list, sn=seen();
  m.innerHTML=`<div class="box" role="dialog" aria-modal="true" aria-labelledby="ho_ttl"><div class="row" style="display:flex;align-items:center;gap:8px"><h2 id="ho_ttl" style="flex:1">📜 Documentos da campanha</h2><button onclick="hoClose()">Fechar</button></div>
  ${!L.length?`<p class="small">O mestre ainda não mostrou nenhum documento.</p>`:`<div class="ho-list">${L.map(h=>`<div class="ho-item"><div class="h"><b>${esc(h.d.titulo||"Documento")}</b>${(sn[h.id]||0)<(h.d.em||1)?'<span class="ho-new">novo</span>':""}<span class="small">${esc(hm(h.d.em))}</span></div>
  ${h.d.img?`<img src="${esc(h.d.img)}" alt="${esc(h.d.titulo||"Imagem do documento")}" title="Clique para ampliar" onclick="this.style.maxHeight=this.style.maxHeight==='none'?'':'none'">`:""}${h.d.texto?`<div class="tx">${esc(h.d.texto)}</div>`:""}</div>`).join("")}</div>`}</div>`;
}
window.hoOpen=function(){ let m=$$("ho_modal"); if(!m){ m=document.createElement("div"); m.id="ho_modal"; m.className="hide"; m.onclick=e=>{ if(e.target===m) hoClose(); }; document.body.appendChild(m); }
  paintModal(); m.classList.remove("hide"); markSeen(HO.pl.list); paintBtn(); const b=m.querySelector("button"); if(b) b.focus(); };
window.hoClose=function(){ const m=$$("ho_modal"); if(m) m.classList.add("hide"); };
document.addEventListener("keydown",e=>{ if(e.key==="Escape") hoClose(); });

})();
