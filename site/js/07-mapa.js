/* ===== MAPA DE BATALHA (mapa): grid, mapas padrão próprios, imagem do mestre e tokens ao vivo =====
   Dados compartilhados (ligados às campanhas do bloco mestre):
     campanhas/<CODIGO>/mapa/atual          {fundo:{tipo:"preset",id}|{tipo:"img",ver,n,w,h}, cols, rows, grade, por, em}
     campanhas/<CODIGO>/mapa/img_<ver>_<i>  {d: pedaço do dataURL JPEG} (imagem enviada, dividida em pedaços de até 240 mil caracteres)
     campanhas/<CODIGO>/tokens/<id>         {dono, donoNome, nome, img, cor, x, y, tam, por, em}
   id do token de personagem = <uid>~<cid> (mesmo id da ficha na campanha); NPC do mestre = npc-<aleatório>.
   Quem move o quê (jogador só os seus, mestre todos) é checado aqui na página, não no servidor.
   Bloco independente: envolve (wrap) renderAll e logout; injeta o card do menu, a tela #mapScreen e botões de "Mapa". */
(function(){
const CELL=48, CHUNK=240000;
const M={code:null,nome:"",gm:false,mestre:null,map:null,tok:{},unMap:null,unTok:null,z:null,sel:null,drag:null,q:{},imgVer:null,imgSrc:null,
  list:null,loading:false,slow:false,fichas:null,timer:null,pickPre:false};
window.MP=M; /* lido pelo bloco mapa2 (régua, áreas, névoa) */
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const online=()=>!!(AUTH.in&&AUTH.db&&AUTH.id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const okImg=s=>typeof s==="string"&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const okCor=s=>typeof s==="string"&&/^#[0-9a-fA-F]{6}$/.test(s)?s:"#7a3b2e";
const initials=n=>String(n||"?").trim().split(/\s+/).slice(0,2).map(w=>w.charAt(0).toUpperCase()).join("")||"?";

/* ---------- mapas padrão desenhados aqui (arte própria, procedural) ---------- */
function rng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; }
function shade(hex,d){ const n=parseInt(hex.slice(1),16); const f=v=>clamp(Math.round(v+d),0,255); return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`; }
const PRESETS=[
 {id:"masmorra",nome:"Masmorra",cols:24,rows:18,draw:drawDungeon},
 {id:"floresta",nome:"Floresta",cols:26,rows:18,draw:drawForest},
 {id:"taverna",nome:"Taverna",cols:22,rows:16,draw:drawTavern},
 {id:"caverna",nome:"Caverna",cols:24,rows:18,draw:drawCave},
 {id:"estrada",nome:"Estrada e acampamento",cols:26,rows:16,draw:drawRoad},
 {id:"branco",nome:"Pergaminho em branco",cols:24,rows:18,draw:drawBlank}
];
const preCache={};
function presetSrc(id,cols,rows,thumb){
  const p=PRESETS.find(x=>x.id===id)||PRESETS[0]; cols=cols||p.cols; rows=rows||p.rows;
  const k=id+":"+cols+"x"+rows+(thumb?":t":""); if(preCache[k]) return preCache[k];
  const C=thumb?12:CELL, cv=document.createElement("canvas"); cv.width=cols*C; cv.height=rows*C;
  const g=cv.getContext("2d"); p.draw(g,cols,rows,C,rng(id.length*7919+cols*31+rows));
  return preCache[k]=cv.toDataURL("image/jpeg",thumb?0.7:0.86);
}
function tileFloor(g,x,y,C,r,base){ g.fillStyle=shade(base,(r()-.5)*22); g.fillRect(x*C,y*C,C,C); g.strokeStyle="rgba(0,0,0,.35)"; g.lineWidth=Math.max(1,C/24); g.strokeRect(x*C+.5,y*C+.5,C-1,C-1);
  if(r()<.25){ g.strokeStyle="rgba(0,0,0,.25)"; g.beginPath(); const a=x*C+r()*C,b=y*C+r()*C; g.moveTo(a,b); g.lineTo(a+(r()-.5)*C*.6,b+(r()-.5)*C*.6); g.stroke(); } }
function wallsAround(g,isF,cols,rows,C,col,hi){
  g.lineCap="square";
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){ if(!isF(x,y)) continue;
    const s=[[0,-1,x*C,y*C,x*C+C,y*C],[0,1,x*C,y*C+C,x*C+C,y*C+C],[-1,0,x*C,y*C,x*C,y*C+C],[1,0,x*C+C,y*C,x*C+C,y*C+C]];
    for(const [dx,dy,a,b,c,d] of s){ if(isF(x+dx,y+dy)) continue; g.strokeStyle=col; g.lineWidth=C/5; g.beginPath(); g.moveTo(a,b); g.lineTo(c,d); g.stroke();
      if(hi){ g.strokeStyle=hi; g.lineWidth=Math.max(1,C/16); g.beginPath(); g.moveTo(a-dx*C/8,b-dy*C/8); g.lineTo(c-dx*C/8,d-dy*C/8); g.stroke(); } } }
}
function drawDungeon(g,cols,rows,C,r){
  g.fillStyle="#17130f"; g.fillRect(0,0,cols*C,rows*C);
  for(let i=0;i<cols*rows/3;i++){ g.fillStyle=`rgba(255,255,255,${r()*.04})`; g.fillRect(r()*cols*C,r()*rows*C,C/6,C/6); }
  const R=[[1,1,7,5],[11,1,9,6],[1,9,6,7],[9,10,7,6],[18,9,5,8],[8,3,3,1],[3,6,1,3],[14,7,1,3],[16,12,2,1],[7,12,2,1],[20,7,1,2]];
  const F=new Set(); R.forEach(([x,y,w,h])=>{ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(i<cols&&j<rows) F.add(i+","+j); });
  const isF=(x,y)=>F.has(x+","+y);
  F.forEach(k=>{ const [x,y]=k.split(",").map(Number); tileFloor(g,x,y,C,r,"#6e655a"); });
  wallsAround(g,isF,cols,rows,C,"#0b0908","rgba(160,150,135,.35)");
  const door=(x,y,v)=>{ g.fillStyle="#6b4423"; g.strokeStyle="#2b1a0c"; g.lineWidth=C/16; const w=v?C*.3:C*.9,h=v?C*.9:C*.3; const px=x*C+(C-w)/2,py=y*C+(C-h)/2; g.fillRect(px,py,w,h); g.strokeRect(px,py,w,h); };
  door(8,3,false); door(10,3,false); door(3,8,true); door(14,9,true); door(7,12,false); door(17,12,false);
  [[13,3],[17,3],[13,5],[17,5]].forEach(([x,y])=>{ g.fillStyle="rgba(0,0,0,.35)"; g.beginPath(); g.arc(x*C+C/2+C/10,y*C+C/2+C/10,C*.36,0,7); g.fill(); g.fillStyle="#8a8174"; g.beginPath(); g.arc(x*C+C/2,y*C+C/2,C*.36,0,7); g.fill(); g.strokeStyle="#3b352e"; g.lineWidth=C/14; g.stroke(); });
  for(let i=0;i<5;i++){ g.fillStyle=i%2?"#4d463e":"#5e564c"; g.fillRect(19*C,(14+i*.5)*C,3*C,C*.5); g.strokeStyle="#211d19"; g.lineWidth=C/24; g.strokeRect(19*C,(14+i*.5)*C,3*C,C*.5); }
  g.fillStyle="#5a3a1c"; g.fillRect(2.2*C,2.3*C,C*1.4,C*.9); g.strokeStyle="#c9a24a"; g.lineWidth=C/14; g.strokeRect(2.2*C,2.3*C,C*1.4,C*.9); g.beginPath(); g.moveTo(2.2*C,2.6*C); g.lineTo(3.6*C,2.6*C); g.stroke();
  g.fillStyle="#3c5f86"; g.beginPath(); g.ellipse(4*C,12.5*C,C*1.3,C*.9,0,0,7); g.fill(); g.fillStyle="rgba(255,255,255,.18)"; g.beginPath(); g.ellipse(3.7*C,12.2*C,C*.5,C*.25,0,0,7); g.fill();
  for(let i=0;i<40;i++){ const k=[...F][Math.floor(r()*F.size)].split(",").map(Number); g.fillStyle=`rgba(40,34,28,${.4+r()*.4})`; g.beginPath(); g.arc(k[0]*C+r()*C,k[1]*C+r()*C,C*(.04+r()*.08),0,7); g.fill(); }
  g.fillStyle="#d9d0bf"; g.beginPath(); g.arc(12*C,13*C,C*.18,0,7); g.fill(); g.fillRect(12.15*C,12.95*C,C*.5,C*.1);
}
function drawForest(g,cols,rows,C,r){
  const W=cols*C,H=rows*C; g.fillStyle="#4b7536"; g.fillRect(0,0,W,H);
  for(let i=0;i<cols*rows*1.2;i++){ g.fillStyle=r()<.5?"rgba(30,60,20,.22)":"rgba(140,180,80,.16)"; g.beginPath(); g.ellipse(r()*W,r()*H,C*(.3+r()*.9),C*(.2+r()*.5),r()*3,0,7); g.fill(); }
  const pathY=x=>H*.55+Math.sin(x/W*Math.PI*2.2)*H*.16;
  g.lineCap="round"; g.strokeStyle="#7d6440"; g.lineWidth=C*1.9; g.beginPath(); for(let x=-C;x<=W+C;x+=C/2) x<0?g.moveTo(x,pathY(x)):g.lineTo(x,pathY(x)); g.stroke();
  g.strokeStyle="#a88b5e"; g.lineWidth=C*1.3; g.stroke(); g.strokeStyle="rgba(255,240,200,.12)"; g.lineWidth=C*.4; g.stroke();
  const riverX=y=>W*.78+Math.sin(y/H*Math.PI*1.6)*C*2.2;
  g.strokeStyle="#2c4f6e"; g.lineWidth=C*1.8; g.beginPath(); for(let y=-C;y<=H+C;y+=C/2) y<0?g.moveTo(riverX(y),y):g.lineTo(riverX(y),y); g.stroke();
  g.strokeStyle="#3f74a0"; g.lineWidth=C*1.2; g.stroke(); g.strokeStyle="rgba(220,240,255,.25)"; g.lineWidth=C*.12; g.setLineDash([C*.4,C*.6]); g.stroke(); g.setLineDash([]);
  const by=pathY(W*.78); g.fillStyle="#7a5530"; g.fillRect(riverX(by)-C*1.4,by-C*.6,C*2.8,C*1.2); g.strokeStyle="#3d2914"; g.lineWidth=C/20;
  for(let i=0;i<7;i++){ const x=riverX(by)-C*1.4+i*C*.4; g.beginPath(); g.moveTo(x,by-C*.6); g.lineTo(x,by+C*.6); g.stroke(); }
  const free=(x,y)=>Math.abs(y-pathY(x))>C*1.4&&Math.abs(x-riverX(y))>C*1.5;
  for(let i=0;i<cols*rows/14;i++){ const x=r()*W,y=r()*H; if(!free(x,y)) continue; g.fillStyle="#7d7d78"; g.beginPath(); g.ellipse(x,y,C*(.2+r()*.3),C*(.15+r()*.2),r()*3,0,7); g.fill(); g.fillStyle="rgba(255,255,255,.18)"; g.beginPath(); g.ellipse(x-C*.06,y-C*.06,C*.1,C*.06,0,0,7); g.fill(); }
  const trees=[]; for(let i=0;i<cols*rows/4.5;i++){ const x=r()*W,y=r()*H; if(free(x,y)) trees.push([x,y,C*(.6+r()*.75)]); }
  trees.sort((a,b)=>a[1]-b[1]).forEach(([x,y,s])=>{ g.fillStyle="rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(x+s*.25,y+s*.3,s,s*.85,0,0,7); g.fill();
    [["#1f3d1a",1],["#2d5a24",.78],["#3f7a30",.52],["#5c9a42",.24]].forEach(([c,k])=>{ g.fillStyle=c; g.beginPath(); g.arc(x-s*(1-k)*.25,y-s*(1-k)*.25,s*k,0,7); g.fill(); }); });
}
function drawTavern(g,cols,rows,C,r){
  const W=cols*C,H=rows*C; g.fillStyle="#2a2621"; g.fillRect(0,0,W,H);
  for(let y=1;y<rows-1;y++) for(let s=0;s<2;s++){ let x=C; const yy=y*C+s*C/2; while(x<W-C){ const L=C*(1.5+r()*2.5), w=Math.min(L,W-C-x); g.fillStyle=shade("#7a5434",(r()-.5)*26); g.fillRect(x,yy,w,C/2); g.strokeStyle="rgba(30,18,8,.6)"; g.lineWidth=Math.max(1,C/30); g.strokeRect(x+.5,yy+.5,w-1,C/2-1); x+=L; } }
  const stone=(x,y,w,h)=>{ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){ g.fillStyle=shade("#6d655c",(r()-.5)*30); g.fillRect(i*C,j*C,C,C); g.strokeStyle="#2c2824"; g.lineWidth=C/14; g.strokeRect(i*C+C*.04,j*C+C*.04,C*.92,C*.92); } };
  stone(0,0,cols,1); stone(0,rows-1,cols,1); stone(0,0,1,rows); stone(cols-1,0,1,rows);
  g.fillStyle="#5a3a1f"; g.fillRect(9*C,(rows-1)*C,2*C,C); g.strokeStyle="#2b1a0c"; g.lineWidth=C/12; g.strokeRect(9*C,(rows-1)*C,2*C,C); g.beginPath(); g.moveTo(10*C,(rows-1)*C); g.lineTo(10*C,rows*C); g.stroke();
  stone(1,5,1,4); g.fillStyle="#1a1210"; g.fillRect(1*C,5.6*C,C*.95,C*2.8); const fg=g.createRadialGradient(1.6*C,7*C,0,1.6*C,7*C,C*3); fg.addColorStop(0,"rgba(255,170,60,.85)"); fg.addColorStop(.25,"rgba(255,120,30,.45)"); fg.addColorStop(1,"rgba(255,120,30,0)"); g.fillStyle=fg; g.fillRect(1*C,4*C,C*4,C*6);
  g.fillStyle="#ffb347"; for(let i=0;i<6;i++){ g.beginPath(); g.arc(1.5*C+r()*C*.3,6.3*C+r()*C*1.4,C*(.08+r()*.1),0,7); g.fill(); }
  const counter=(x,y,w,h)=>{ g.fillStyle="#3d2512"; g.fillRect(x*C,y*C,w*C,h*C); g.fillStyle="#6b4424"; g.fillRect(x*C+C*.1,y*C+C*.1,w*C-C*.2,h*C-C*.2); g.strokeStyle="#21130a"; g.lineWidth=C/14; g.strokeRect(x*C,y*C,w*C,h*C); };
  counter(13,3,7,1); counter(13,1,1,2);
  for(let i=0;i<10;i++){ g.fillStyle=["#2f6b3a","#7a2f2f","#c9a44a","#3b5c8a"][i%4]; g.beginPath(); g.arc((14.3+i*.55)*C,3.5*C,C*.1,0,7); g.fill(); }
  for(let i=0;i<4;i++){ const x=(14.6+i*1.5)*C,y=1.6*C; g.fillStyle="#6a4222"; g.beginPath(); g.arc(x,y,C*.42,0,7); g.fill(); g.strokeStyle="#2b1a0c"; g.lineWidth=C/16; g.stroke(); g.beginPath(); g.arc(x,y,C*.28,0,7); g.stroke(); }
  for(let i=0;i<6;i++){ g.fillStyle="#4a2f18"; g.beginPath(); g.arc((14+i*1.1)*C,4.5*C,C*.22,0,7); g.fill(); }
  g.fillStyle="#7a2626"; g.fillRect(7*C,7*C,6*C,4*C); g.strokeStyle="#c9a44a"; g.lineWidth=C/10; g.strokeRect(7.25*C,7.25*C,5.5*C,3.5*C); g.strokeStyle="rgba(201,164,74,.5)"; g.lineWidth=C/20; g.strokeRect(7.6*C,7.6*C,4.8*C,2.8*C);
  const table=(x,y)=>{ g.fillStyle="rgba(0,0,0,.35)"; g.beginPath(); g.arc(x*C+C*.12,y*C+C*.12,C*.75,0,7); g.fill(); g.fillStyle="#8a5c33"; g.beginPath(); g.arc(x*C,y*C,C*.75,0,7); g.fill(); g.strokeStyle="#3b2410"; g.lineWidth=C/14; g.stroke(); g.strokeStyle="rgba(0,0,0,.2)"; g.beginPath(); g.arc(x*C,y*C,C*.45,0,7); g.stroke();
    [[-1.15,0],[1.15,0],[0,-1.15],[0,1.15]].forEach(([dx,dy])=>{ g.fillStyle="#5a3a1f"; g.beginPath(); g.arc((x+dx)*C,(y+dy)*C,C*.26,0,7); g.fill(); g.strokeStyle="#2b1a0c"; g.stroke(); });
    g.fillStyle="#d8c9a5"; g.beginPath(); g.arc(x*C-C*.2,y*C-C*.1,C*.1,0,7); g.fill(); };
  table(4,3); table(4,12); table(16,8); table(16,12); table(9.5,13.2);
  g.fillStyle="#6e4626"; g.fillRect(3*C,8.4*C,C*.9,C*2.4); g.strokeStyle="#2b1a0c"; g.lineWidth=C/14; g.strokeRect(3*C,8.4*C,C*.9,C*2.4);
  for(let i=0;i<5;i++){ g.fillStyle=i%2?"#4d3a28":"#5c4630"; g.fillRect((cols-4)*C,(rows-1.8-i*.5)*C,C*2.6,C*.5); g.strokeStyle="#1d150c"; g.lineWidth=C/24; g.strokeRect((cols-4)*C,(rows-1.8-i*.5)*C,C*2.6,C*.5); }
}
function drawCave(g,cols,rows,C,r){
  let A=[]; for(let y=0;y<rows;y++){ A[y]=[]; for(let x=0;x<cols;x++) A[y][x]=(x===0||y===0||x===cols-1||y===rows-1)?1:(r()<.44?1:0); }
  const n8=(B,x,y)=>{ let c=0; for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++){ if(!i&&!j) continue; const yy=y+j,xx=x+i; c+=(yy<0||xx<0||yy>=rows||xx>=cols)?1:B[yy][xx]; } return c; };
  for(let k=0;k<5;k++) A=A.map((row,y)=>row.map((v,x)=>{ const c=n8(A,x,y); return (x===0||y===0||x===cols-1||y===rows-1)?1:(c>4?1:c<4?0:v); }));
  const isF=(x,y)=>x>=0&&y>=0&&x<cols&&y<rows&&!A[y][x];
  g.fillStyle="#191512"; g.fillRect(0,0,cols*C,rows*C);
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) if(isF(x,y)){ g.fillStyle=shade("#6a5c4c",(r()-.5)*24); g.fillRect(x*C,y*C,C,C);
    for(let i=0;i<3;i++){ g.fillStyle=`rgba(0,0,0,${r()*.18})`; g.beginPath(); g.ellipse(x*C+r()*C,y*C+r()*C,C*(.1+r()*.3),C*(.08+r()*.2),r()*3,0,7); g.fill(); } }
  wallsAround(g,isF,cols,rows,C,"#0e0b09","rgba(150,130,105,.4)");
  const fl=[]; for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) if(isF(x,y)&&isF(x+1,y)&&isF(x,y+1)&&isF(x-1,y)&&isF(x,y-1)) fl.push([x,y]);
  if(fl.length){ const [px,py]=fl[Math.floor(fl.length*.62)]; g.fillStyle="#29506e"; g.beginPath(); g.ellipse(px*C+C/2,py*C+C/2,C*1.5,C*1.05,.4,0,7); g.fill(); g.fillStyle="#3d7099"; g.beginPath(); g.ellipse(px*C+C/2,py*C+C/2,C*1.1,C*.7,.4,0,7); g.fill(); g.fillStyle="rgba(230,245,255,.25)"; g.beginPath(); g.ellipse(px*C+C*.2,py*C+C*.3,C*.4,C*.12,.4,0,7); g.fill(); }
  for(let i=0;i<fl.length/7;i++){ const [x,y]=fl[Math.floor(r()*fl.length)]; const cx=x*C+r()*C,cy=y*C+r()*C;
    if(r()<.6){ g.fillStyle="#4a4038"; g.beginPath(); g.arc(cx,cy,C*.2,0,7); g.fill(); g.fillStyle="#8b7c6a"; g.beginPath(); g.arc(cx-C*.05,cy-C*.05,C*.09,0,7); g.fill(); }
    else { const gl=g.createRadialGradient(cx,cy,0,cx,cy,C*.6); gl.addColorStop(0,"rgba(120,230,200,.5)"); gl.addColorStop(1,"rgba(120,230,200,0)"); g.fillStyle=gl; g.fillRect(cx-C*.6,cy-C*.6,C*1.2,C*1.2); g.fillStyle="#7fe0c4"; g.beginPath(); g.arc(cx,cy,C*.08,0,7); g.fill(); } }
}
function drawRoad(g,cols,rows,C,r){
  const W=cols*C,H=rows*C; g.fillStyle="#6b8a44"; g.fillRect(0,0,W,H);
  for(let i=0;i<cols*rows;i++){ g.fillStyle=r()<.5?"rgba(60,80,30,.2)":"rgba(200,200,110,.13)"; g.beginPath(); g.ellipse(r()*W,r()*H,C*(.3+r()*.8),C*(.2+r()*.4),r()*3,0,7); g.fill(); }
  const y0=H*.38; g.fillStyle="#9a7f55"; g.fillRect(0,y0,W,C*2.4); g.fillStyle="rgba(70,50,30,.35)"; g.fillRect(0,y0+C*.55,W,C*.22); g.fillRect(0,y0+C*1.6,W,C*.22);
  for(let i=0;i<cols*2;i++){ g.fillStyle="rgba(60,45,25,.5)"; g.beginPath(); g.arc(r()*W,y0+r()*C*2.4,C*.06,0,7); g.fill(); }
  const cx=W*.5,cy=H*.74; g.fillStyle="rgba(140,110,70,.6)"; g.beginPath(); g.ellipse(cx,cy,C*4.2,C*2.4,0,0,7); g.fill();
  for(let i=0;i<9;i++){ const a=i/9*Math.PI*2; g.fillStyle="#7a7a74"; g.beginPath(); g.arc(cx+Math.cos(a)*C*.6,cy+Math.sin(a)*C*.6,C*.2,0,7); g.fill(); }
  const fg=g.createRadialGradient(cx,cy,0,cx,cy,C*1.8); fg.addColorStop(0,"rgba(255,170,60,.9)"); fg.addColorStop(.3,"rgba(255,110,30,.4)"); fg.addColorStop(1,"rgba(255,110,30,0)"); g.fillStyle=fg; g.fillRect(cx-C*2,cy-C*2,C*4,C*4);
  const tent=(x,y,c)=>{ g.fillStyle="rgba(0,0,0,.3)"; g.beginPath(); g.moveTo(x-C*.9+C*.15,y+C*.9+C*.15); g.lineTo(x+C*.9+C*.15,y+C*.9+C*.15); g.lineTo(x+C*.15,y-C*.9+C*.15); g.fill();
    g.fillStyle=c; g.beginPath(); g.moveTo(x-C*.9,y+C*.9); g.lineTo(x+C*.9,y+C*.9); g.lineTo(x,y-C*.9); g.closePath(); g.fill(); g.fillStyle="rgba(0,0,0,.25)"; g.beginPath(); g.moveTo(x,y-C*.9); g.lineTo(x+C*.9,y+C*.9); g.lineTo(x,y+C*.9); g.fill(); };
  tent(cx-C*2.8,cy-C*.3,"#b89a62"); tent(cx+C*2.8,cy-C*.2,"#8a6a4a"); tent(cx,cy+C*1.6,"#a7865a");
  g.fillStyle="#6a4626"; g.fillRect(W*.2,y0+C*.3,C*3,C*1.6); g.strokeStyle="#2e1d0d"; g.lineWidth=C/14; g.strokeRect(W*.2,y0+C*.3,C*3,C*1.6);
  [[W*.2+C*.5,y0+C*.2],[W*.2+C*2.5,y0+C*.2],[W*.2+C*.5,y0+C*2],[W*.2+C*2.5,y0+C*2]].forEach(([x,y])=>{ g.fillStyle="#3a2612"; g.fillRect(x-C*.35,y-C*.1,C*.7,C*.2); });
  const free=(x,y)=>(y<y0-C*.8||y>y0+C*3.2)&&Math.hypot((x-cx)/C/5,(y-cy)/C/3)>1;
  const tr=[]; for(let i=0;i<cols*rows/10;i++){ const x=r()*W,y=r()*H; if(free(x,y)) tr.push([x,y,C*(.5+r()*.6)]); }
  tr.sort((a,b)=>a[1]-b[1]).forEach(([x,y,s])=>{ g.fillStyle="rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(x+s*.25,y+s*.3,s,s*.8,0,0,7); g.fill(); [["#2a4a1e",1],["#3b6a2a",.7],["#5a8f3c",.35]].forEach(([c,k])=>{ g.fillStyle=c; g.beginPath(); g.arc(x-s*(1-k)*.25,y-s*(1-k)*.25,s*k,0,7); g.fill(); }); });
}
function drawBlank(g,cols,rows,C,r){ g.fillStyle="#e6dbc0"; g.fillRect(0,0,cols*C,rows*C); for(let i=0;i<cols*rows;i++){ g.fillStyle=`rgba(120,90,40,${r()*.06})`; g.beginPath(); g.arc(r()*cols*C,r()*rows*C,C*(.2+r()*1.2),0,7); g.fill(); } }

/* ---------- telas ---------- */
function ensureDom(){
  if(!$("mapScreen")){
    const sec=document.createElement("section"); sec.id="mapScreen"; sec.className="hide";
    sec.innerHTML=`<div class="menu-wrap"><button class="back" onclick="mpBack()">← Voltar</button><div id="mp_body"></div></div>`;
    const ref=$("editMode"); ref.parentNode.insertBefore(sec,ref);
  }
  const grid=document.querySelector("#menuScreen .menu-grid");
  if(grid&&!$("mc_map")){ const b=document.createElement("button"); b.id="mc_map"; b.className="menu-card"; b.onclick=()=>{ M.code=null; goto("map"); };
    b.innerHTML=`<div class="ic">🗺️</div><div class="t">Mapa de batalha</div><div class="d">Mapa com grid da campanha. O mestre escolhe o mapa e cada jogador move o token do seu personagem, ao vivo.</div>`;
    grid.appendChild(b); }
}
function mapLinks(){
  const cp=$("cp_body"); if(cp&&!cp.querySelector("#mp_cpbtn")){ const code=cp.querySelector(".cp-box .row .cp-code"); const row=code&&code.closest(".row");
    if(row){ const b=document.createElement("button"); b.id="mp_cpbtn"; b.className="primary"; b.textContent="🗺️ Abrir mapa"; const c=code.textContent.trim(); b.onclick=()=>mpOpen(c); row.insertBefore(b,row.querySelector(".sp")||null); } }
  const bn=$("campBanner"); if(bn&&!bn.classList.contains("hide")&&!bn.querySelector("#mp_bnbtn")){
    const c=UI.gm?UI.gm.camp:(S.camp&&S.camp.id); if(c){ const b=document.createElement("button"); b.id="mp_bnbtn"; b.textContent="🗺️ Mapa"; b.onclick=()=>mpOpen(c); bn.insertBefore(b,bn.querySelector(".sp")?bn.querySelector(".sp").nextSibling:null); } }
}
function stopMap(){
  if(M.unMap){ try{M.unMap();}catch(e){} M.unMap=null; }
  if(M.unTok){ try{M.unTok();}catch(e){} M.unTok=null; }
  clearTimeout(M.timer); M.map=null; M.tok={}; M.sel=null; M.drag=null; M.fichas=null; M.subCode=null;
}
async function loadList(){
  if(M.loading||!online()) return; M.loading=true; M.slow=false;
  const t=setTimeout(()=>{ if(M.list===null){ M.slow=true; paint(); } },10000);
  const out=[];
  try{ const s=await AUTH.db.collection("campanhas").where("mestre","==",AUTH.id).get(); s.docs.forEach(d=>{ const v=d.data()||{}; out.push({id:d.id,nome:v.nome||"Campanha",gm:true}); }); }catch(e){}
  readIdx().forEach(c=>{ if(c.camp&&!out.some(o=>o.id===c.camp.id)) out.push({id:c.camp.id,nome:c.camp.nome||"Campanha",gm:false,ch:c.name}); else if(c.camp){ const o=out.find(o=>o.id===c.camp.id); if(o&&!o.gm) o.ch=(o.ch?o.ch+", ":"")+c.name; } });
  // campanhas em que a conta joga mesmo sem personagem ligado (lista da tela Campanhas)
  try{ const J=(window.campMinhas&&campMinhas())||((await AUTH.db.doc("data/users/"+AUTH.id+"/_campanhas").get()).data()||{}).list||[];
    J.forEach(c=>{ if(c&&c.id&&!out.some(o=>o.id===c.id)) out.push({id:c.id,nome:c.nome||"Campanha",gm:false,ch:""}); }); }catch(e){}
  clearTimeout(t); M.list=out; M.loading=false; paint();
}
function home(){
  if(!online()) return `<h1>🗺️ Mapa de batalha</h1><div class="note">O mapa fica na campanha, na conta. Entre com a sua conta do Claude (não no modo "neste aparelho") para abrir o mapa.</div>`;
  const L=M.list;
  return `<h1>🗺️ Mapa de batalha</h1><div class="sub">Escolha a campanha. O mestre monta o mapa e cada jogador move o seu personagem.</div>
  <div class="cp-box">${L===null?`<p class="small">${M.slow?"Não consegui carregar as campanhas ainda. Verifique a conexão.":'<span class="spin"></span>Carregando…'}</p>`
   :!L.length?`<p class="small">Você ainda não está em nenhuma campanha. Crie uma ou entre com o código do mestre em <a href="#" onclick="goto('camp');return false" style="color:var(--gold)">Campanhas</a>.</p>`
   :`<div class="cp-grid">${L.map(c=>`<div class="cp-card click" onclick="mpOpen('${esc(c.id)}')"><div class="t">${esc(c.nome)}</div><div class="d">${c.gm?"Você é o mestre":c.ch?"Personagem: "+esc(c.ch):"Ainda sem personagem"}</div><span class="cp-badge">${c.gm?"🎲 Mestre":"🏰 Jogador"}</span></div>`).join("")}</div>`}</div>`;
}
async function openCode(code){
  stopMap(); M.code=code; M.nome=""; M.gm=false; M.ready=false; M.subCode=code; paint();
  try{ const s=await AUTH.db.doc("campanhas/"+code).get(); const c=s.exists?s.data()||{}:null;
    if(M.code!==code) return;
    if(!c||!c.nome){ toast("Não achei essa campanha"); M.code=null; stopMap(); paint(); return; }
    M.nome=c.nome; M.mestre=c.mestre; M.gm=c.mestre===AUTH.id; M.mestreNome=c.mestreNome||"Mestre";
  }catch(e){ toast("Não consegui abrir a campanha"); }
  M.ready=true; M.fichas=null; subscribe(code); paint();
}
function subscribe(code){
  M.timer=setTimeout(()=>{ if(M.code===code&&!M.mapOk){ const n=$("mp_note"); if(n){ n.className="note"; n.textContent="O mapa ainda não chegou. Verifique a conexão; ele aparece sozinho quando carregar."; } } },10000);
  M.mapOk=false;
  M.unMap=AUTH.db.doc("campanhas/"+code+"/mapa/atual").onSnapshot(s=>{
    if(M.code!==code) return;
    if(!s.exists&&s.metadata&&s.metadata.fromCache) return;
    M.mapOk=true; clearTimeout(M.timer); const n=$("mp_note"); if(n) n.className="hide";
    M.map=s.exists?(s.data()||null):null; applyMap();
  },()=>{ M.unMap=null; });
  M.unTok=AUTH.db.collection("campanhas/"+code+"/tokens").onSnapshot(s=>{
    if(M.code!==code) return;
    s.docChanges().forEach(ch=>{ const id=ch.doc.id;
      if(ch.type==="removed"){ delete M.tok[id]; if(M.sel===id) M.sel=null; const el=tokEl(id); if(el) el.remove(); return; }
      const d=ch.doc.data()||{}; const old=M.tok[id];
      if(M.drag&&M.drag.id===id&&old){ M.tok[id]=Object.assign({},d,{x:old.x,y:old.y}); }
      else M.tok[id]=Object.assign({},d);
      drawTok(id); });
    side();
    if(window.mpAfterApply) try{ window.mpAfterApply(); }catch(e){ console.error("mapa2",e); }
  },()=>{ M.unTok=null; });
}
function dims(){ const m=M.map; if(!m) return null; const cols=clamp(+m.cols||24,4,80), rows=clamp(+m.rows||18,4,80); return {cols,rows}; }
function zoom(){ if(M.z==null){ try{ M.z=+localStorage.getItem("mesa-mapa-zoom")||1; }catch(e){ M.z=1; } } return clamp(M.z,.3,3); }
function applyMap(){
  const st=$("mp_stage"); if(!st) return; const d=dims();
  if(!d){ st.style.width="0"; st.innerHTML=""; const v=$("mp_empty"); if(v) v.classList.remove("hide"); side(); return; }
  const v=$("mp_empty"); if(v) v.classList.add("hide");
  const z=zoom(); st.style.width=d.cols*CELL*z+"px"; st.style.height=d.rows*CELL*z+"px";
  let bg=$("mp_bg"); if(!bg){ st.innerHTML=`<img id="mp_bg" class="mp-bg" alt=""><div id="mp_gridl" class="mp-grid"></div>`; bg=$("mp_bg"); }
  const f=M.map.fundo||{tipo:"preset",id:"branco"};
  if(f.tipo==="img") loadImg(f).then(src=>{ if(src&&$("mp_bg")) $("mp_bg").src=src; });
  else { const id=String(f.id||"branco"), p=PRESETS.find(x=>x.id===id); bg.src=(p&&id!=="branco")?presetSrc(id,p.cols,p.rows,false):presetSrc("branco",d.cols,d.rows,false); }
  const gl=$("mp_gridl"); const on=M.map.grade!==false; const op=on?(+M.map.gradeOp||.35):0;
  gl.style.backgroundImage=on?`linear-gradient(to right,rgba(0,0,0,${op}) 1px,transparent 1px),linear-gradient(to bottom,rgba(0,0,0,${op}) 1px,transparent 1px)`:"none";
  gl.style.backgroundSize=`${100/d.cols}% ${100/d.rows}%`;
  for(const id in M.tok) drawTok(id);
  side();
  if(window.mpAfterApply) try{ window.mpAfterApply(); }catch(e){ console.error("mapa2",e); }
}
async function loadImg(f){
  const ver=String(f.ver||""); if(M.imgVer===ver&&M.imgSrc) return M.imgSrc;
  const n=clamp(+f.n||0,0,8); if(!ver||!n) return null;
  try{ const parts=await Promise.all([...Array(n)].map((_,i)=>AUTH.db.doc(`campanhas/${M.code}/mapa/img_${ver}_${i}`).get()));
    const src=parts.map(p=>(p.exists&&(p.data()||{}).d)||"").join("");
    if(!okImg(src)){ toast("A imagem do mapa não carregou inteira"); return null; }
    M.imgVer=ver; M.imgSrc=src; return src;
  }catch(e){ toast("Não consegui carregar a imagem do mapa"); return null; }
}
const tokEl=id=>document.querySelector(`.mp-tok[data-id="${CSS.escape(id)}"]`);
const canMove=t=>!!t&&(M.gm||t.dono===AUTH.id);
function drawTok(id){
  const st=$("mp_stage"), t=M.tok[id], d=dims(); if(!st||!t||!d||!$("mp_bg")) return;
  let el=tokEl(id);
  if(!el){ el=document.createElement("div"); el.className="mp-tok"; el.dataset.id=id; el.innerHTML=`<span class="ini"></span><span class="nm"></span>`; el.addEventListener("pointerdown",down); st.appendChild(el); }
  const tam=clamp(+t.tam||1,1,4), x=clamp(+t.x||0,0,d.cols-tam), y=clamp(+t.y||0,0,d.rows-tam);
  el.style.left=x/d.cols*100+"%"; el.style.top=y/d.rows*100+"%";
  el.style.width=`calc(${tam/d.cols*100}% - 6px)`; el.style.height=`calc(${tam/d.rows*100}% - 6px)`; el.style.margin="3px";
  el.style.backgroundImage=okImg(t.img)?`url("${t.img}")`:"none"; el.style.backgroundColor=okCor(t.cor);
  el.querySelector(".ini").textContent=okImg(t.img)?"":initials(t.nome);
  el.querySelector(".nm").textContent=t.nome||"";
  el.title=(t.nome||"")+(t.donoNome?" · "+t.donoNome:"");
  el.classList.toggle("mine",t.dono===AUTH.id); el.classList.toggle("can",canMove(t)); el.classList.toggle("sel",M.sel===id);
}
/* ---------- arrastar ---------- */
function cellAt(ev,grab){ const st=$("mp_stage"), r=st.getBoundingClientRect(), d=dims();
  return {x:(ev.clientX-r.left)/r.width*d.cols-grab.x, y:(ev.clientY-r.top)/r.height*d.rows-grab.y}; }
function down(ev){
  const el=ev.currentTarget, id=el.dataset.id, t=M.tok[id]; if(!t) return;
  select(id);
  if(!canMove(t)){ return; }
  ev.preventDefault(); el.setPointerCapture(ev.pointerId);
  const p=cellAt(ev,{x:0,y:0}); M.drag={id,el,grab:{x:p.x-(+t.x||0),y:p.y-(+t.y||0)},moved:false,last:0};
  el.classList.add("drag");
  el.onpointermove=e=>{ const g=M.drag; if(!g) return; const d=dims(), tam=clamp(+t.tam||1,1,4), q=cellAt(e,g.grab);
    const x=clamp(q.x,0,d.cols-tam), y=clamp(q.y,0,d.rows-tam); M.tok[id].x=x; M.tok[id].y=y; g.moved=true;
    el.style.left=x/d.cols*100+"%"; el.style.top=y/d.rows*100+"%";
    const now=Date.now(); if(now-g.last>220){ g.last=now; pushPos(id,x,y); } };
  el.onpointerup=el.onpointercancel=()=>{ const g=M.drag; el.onpointermove=el.onpointerup=el.onpointercancel=null; el.classList.remove("drag"); M.drag=null; if(!g||!g.moved) return;
    const tk=M.tok[id]; if(!tk) return; tk.x=Math.round(tk.x); tk.y=Math.round(tk.y); drawTok(id); pushPos(id,tk.x,tk.y); };
}
function pushPos(id,x,y){ const q=M.q[id]||(M.q[id]={busy:false,next:null}); q.next={x:Math.round(x*100)/100,y:Math.round(y*100)/100,por:AUTH.name||"Jogador",em:Date.now()};
  if(q.busy) return; q.busy=true;
  (async()=>{ while(q.next){ const d=q.next; q.next=null; try{ await AUTH.db.doc(`campanhas/${M.code}/tokens/${id}`).update(d); }catch(e){ if(e&&e.code==="invalid_argument") toast("Não consegui mover (sem permissão para gravar ou token removido)"); break; } } q.busy=false; })();
}
document.addEventListener("keydown",e=>{
  if(UI.screen!=="map"||!M.sel) return; const a=document.activeElement; if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  const t=M.tok[M.sel]; if(!canMove(t)) return; const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]; if(!k) return;
  e.preventDefault(); const d=dims(), tam=clamp(+t.tam||1,1,4); t.x=clamp(Math.round(+t.x||0)+k[0],0,d.cols-tam); t.y=clamp(Math.round(+t.y||0)+k[1],0,d.rows-tam); drawTok(M.sel); pushPos(M.sel,t.x,t.y);
});
function select(id){ const prev=M.sel; M.sel=id; if(prev&&prev!==id) drawTok(prev); if(id) drawTok(id); side(); if(window.mpAfterApply) try{ window.mpAfterApply(); }catch(e){} }

/* ---------- imagens ---------- */
function readImage(file){ return new Promise((res,rej)=>{ const u=URL.createObjectURL(file), im=new Image(); im.onload=()=>{ URL.revokeObjectURL(u); res(im); }; im.onerror=()=>{ URL.revokeObjectURL(u); rej(); }; im.src=u; }); }
function toJpeg(im,max,q){ const s=Math.min(1,max/Math.max(im.naturalWidth||im.width,im.naturalHeight||im.height)); const w=Math.max(1,Math.round((im.naturalWidth||im.width)*s)), h=Math.max(1,Math.round((im.naturalHeight||im.height)*s));
  const cv=document.createElement("canvas"); cv.width=w; cv.height=h; const g=cv.getContext("2d"); g.fillStyle="#000"; g.fillRect(0,0,w,h); g.drawImage(im,0,0,w,h); return {src:cv.toDataURL("image/jpeg",q),w,h}; }
function tokenFrom(src){ return new Promise(res=>{ if(!okImg(src)) return res(""); const im=new Image(); im.onload=()=>{ const S2=96, cv=document.createElement("canvas"); cv.width=cv.height=S2; const g=cv.getContext("2d"); const w=im.naturalWidth,h=im.naturalHeight,m=Math.min(w,h);
  g.drawImage(im,(w-m)/2,Math.max(0,(h-m)*.25),m,m,0,0,S2,S2); res(cv.toDataURL("image/jpeg",.82)); }; im.onerror=()=>res(""); im.src=src; }); }

/* ---------- ações do mestre ---------- */
async function setMap(o){
  if(!M.gm) return; const base=M.map?Object.assign({},M.map):{};
  const doc=Object.assign(base,o,{por:AUTH.name||"Mestre",em:Date.now()});
  try{ await AUTH.db.doc(`campanhas/${M.code}/mapa/atual`).set(JSON.parse(JSON.stringify(doc))); }catch(e){ toast(e&&e.code==="invalid_argument"?"Sua conta não tem permissão para gravar nesta página":"Não consegui salvar o mapa"); }
}
window.mpPreset=async function(id){ const p=PRESETS.find(x=>x.id===id); if(!p) return; const old=M.map&&M.map.fundo;
  await setMap({fundo:{tipo:"preset",id},cols:p.cols,rows:p.rows,grade:M.map?M.map.grade!==false:true}); M.pickPre=false; paint(); dropOldImg(old); toast(`Mapa: ${p.nome}`); };
window.mpUpload=async function(inp){
  const f=inp.files&&inp.files[0]; inp.value=""; if(!f||!M.gm) return;
  const nt=$("mp_up_st"); if(nt) nt.textContent="Preparando a imagem…";
  try{ const im=await readImage(f); let max=2400,q=.84,r=toJpeg(im,max,q);
    while(r.src.length>CHUNK*6&&(q>.5||max>900)){ if(q>.6) q-=.08; else max=Math.round(max*.82); r=toJpeg(im,max,q); }
    const ver=Date.now().toString(36), n=Math.ceil(r.src.length/CHUNK), old=M.map&&M.map.fundo;
    for(let i=0;i<n;i++){ if(nt) nt.textContent=`Enviando ${i+1} de ${n}…`; await AUTH.db.doc(`campanhas/${M.code}/mapa/img_${ver}_${i}`).set({d:r.src.slice(i*CHUNK,(i+1)*CHUNK)}); }
    M.imgVer=ver; M.imgSrc=r.src;
    const cols=clamp(+($("mp_upcols")||{}).value||Math.round(r.w/70)||24,4,80), rows=clamp(Math.round(cols*r.h/r.w),4,80);
    await setMap({fundo:{tipo:"img",ver,n,w:r.w,h:r.h},cols,rows,grade:true}); M.pickPre=false;
    if(nt) nt.textContent=""; dropOldImg(old); paint(); toast("Imagem enviada. Ajuste as colunas para alinhar o grid.");
  }catch(e){ if(nt) nt.textContent=""; toast(e&&e.code==="invalid_argument"?"Sua conta não tem permissão para gravar nesta página":"Não consegui usar essa imagem"); }
};
async function dropOldImg(old){ if(!old||old.tipo!=="img"||!old.ver) return; const n=clamp(+old.n||0,0,8); for(let i=0;i<n;i++){ try{ await AUTH.db.doc(`campanhas/${M.code}/mapa/img_${old.ver}_${i}`).delete(); }catch(e){} } }
window.mpGrid=function(){ if(!M.map) return; const cols=clamp(Math.round(+$("mp_cols").value||0),4,80); let rows=clamp(Math.round(+$("mp_rows").value||0),4,80);
  const f=M.map.fundo||{}; if(f.tipo==="img"&&$("mp_keep")&&$("mp_keep").checked&&f.w&&f.h) rows=clamp(Math.round(cols*f.h/f.w),4,80);
  setMap({cols,rows}); };
window.mpGridToggle=function(){ if(M.map) setMap({grade:M.map.grade===false}); };
window.mpGridOp=function(v){ if(M.map) setMap({gradeOp:clamp(+v||.35,.1,.9)}); };
window.mpNpc=async function(){
  if(!M.gm) return; const nome=($("mp_npcn").value||"").trim().slice(0,40)||"NPC", cor=okCor($("mp_npcc").value), tam=clamp(+$("mp_npct").value||1,1,4), qt=clamp(+$("mp_npcq").value||1,1,12);
  let img=""; const f=$("mp_npci").files&&$("mp_npci").files[0];
  if(f){ try{ const im=await readImage(f); img=await tokenFrom(toJpeg(im,400,.9).src); }catch(e){} }
  const d=dims()||{cols:24,rows:18}, c=center();
  try{ for(let i=0;i<qt;i++){ const id="npc-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      await AUTH.db.doc(`campanhas/${M.code}/tokens/${id}`).set({dono:AUTH.id,donoNome:(AUTH.name||"Mestre")+" (mestre)",nome:qt>1?`${nome} ${i+1}`:nome,img,cor,tam,x:clamp(c.x+i%4,0,d.cols-tam),y:clamp(c.y+Math.floor(i/4),0,d.rows-tam),npc:true,por:AUTH.name||"Mestre",em:Date.now()}); }
    $("mp_npcn").value=""; $("mp_npci").value=""; toast(qt>1?`${qt} tokens criados`:"Token criado");
  }catch(e){ toast(e&&e.code==="quota_exceeded"?"O banco de dados está cheio":"Não consegui criar o token"); }
};
window.mpClearNpc=function(){ ask("Tirar do mapa todos os tokens de NPC e monstros?","Tirar NPCs",async()=>{ for(const id in M.tok) if(M.tok[id].npc){ try{ await AUTH.db.doc(`campanhas/${M.code}/tokens/${id}`).delete(); }catch(e){} } }); };
function center(){ const v=$("mp_view"), st=$("mp_stage"), d=dims(); if(!v||!st||!d||!st.offsetWidth) return {x:0,y:0};
  const cx=(v.scrollLeft+v.clientWidth/2-st.offsetLeft)/st.offsetWidth*d.cols, cy=(v.scrollTop+v.clientHeight/2-st.offsetTop)/st.offsetHeight*d.rows;
  return {x:clamp(Math.floor(cx),0,d.cols-1),y:clamp(Math.floor(cy),0,d.rows-1)}; }

/* ---------- tokens de personagem ---------- */
async function loadFichas(){
  if(M.fichas||!M.code||!M.ready||M.fLoading) return; const code=M.code; M.fLoading=true;
  try{ const s=await AUTH.db.collection(`campanhas/${code}/fichas`).get(); if(M.code!==code) return;
    M.fichas=s.docs.map(x=>{ const d=x.data()||{}; return {id:x.id,dono:d.dono,donoNome:d.donoNome,nome:d.nome||"Sem nome",portrait:d.ficha&&d.ficha.portrait}; }).filter(f=>M.gm||f.dono===AUTH.id);
  }catch(e){ M.fichas=[]; }
  M.fLoading=false; side();
}
window.mpPlace=async function(fid){
  const f=(M.fichas||[]).find(x=>x.id===fid); if(!f) return; if(!M.gm&&f.dono!==AUTH.id) return;
  let portrait=f.portrait; if(f.dono===AUTH.id&&S&&S.camp&&S.camp.id===M.code&&fid===AUTH.id+"~"+(UI.cid||"ragnar")&&S.portrait) portrait=S.portrait;
  const img=await tokenFrom(portrait), old=M.tok[fid], c=center(), d=dims()||{cols:24,rows:18};
  const doc={dono:f.dono,donoNome:f.donoNome||"Jogador",nome:f.nome,img,cor:"#3b5c8a",tam:old?clamp(+old.tam||1,1,4):1,x:old?+old.x||0:clamp(c.x,0,d.cols-1),y:old?+old.y||0:clamp(c.y,0,d.rows-1),por:AUTH.name||"Jogador",em:Date.now()};
  try{ await AUTH.db.doc(`campanhas/${M.code}/tokens/${fid}`).set(doc); select(fid); toast(old?"Token atualizado":`${f.nome} está no mapa`); if(!img) toast("Sem retrato: o token mostra as iniciais. Ponha um retrato na ficha."); }
  catch(e){ toast(e&&e.code==="invalid_argument"?"Sua conta não tem permissão para gravar nesta página":"Não consegui colocar o token"); }
};
window.mpRemove=function(id){ const t=M.tok[id]; if(!canMove(t)) return;
  ask(`Tirar ${t.nome||"este token"} do mapa?`,"Tirar do mapa",async()=>{ try{ await AUTH.db.doc(`campanhas/${M.code}/tokens/${id}`).delete(); }catch(e){ toast("Não consegui tirar"); } }); };
window.mpSize=function(id,v){ const t=M.tok[id]; if(!canMove(t)) return; AUTH.db.doc(`campanhas/${M.code}/tokens/${id}`).update({tam:clamp(+v||1,1,4)}).catch(()=>toast("Não consegui mudar o tamanho")); };
window.mpRename=function(id){ const t=M.tok[id]; if(!M.gm||!t||!t.npc) return; const e=$("mp_rn"); const nome=(e&&e.value||"").trim().slice(0,40); if(!nome) return; AUTH.db.doc(`campanhas/${M.code}/tokens/${id}`).update({nome}).catch(()=>toast("Não consegui renomear")); };
window.mpZoom=function(k){ M.z=k===0?fitZoom():clamp(zoom()*k,.3,3); try{ localStorage.setItem("mesa-mapa-zoom",String(M.z)); }catch(e){} applyMap(); };
function fitZoom(){ const v=$("mp_view"), d=dims(); if(!v||!d) return 1; return clamp(Math.min((v.clientWidth-8)/(d.cols*CELL),(v.clientHeight-8)/(d.rows*CELL)),.3,3); }

/* ---------- painel lateral ---------- */
function side(){
  const box=$("mp_side"); if(!box) return;
  const ae=document.activeElement, keep=ae&&ae.id&&ae.id.startsWith("mp_")&&box.contains(ae)?ae.id:null; if(keep&&ae.type!=="button") return;
  let h="";
  const t=M.sel&&M.tok[M.sel];
  if(t){ const can=canMove(t);
    h+=`<div class="cp-box"><h2>${esc(t.nome||"Token")}</h2><div class="small">${t.npc?"NPC do mestre":"Jogador: "+esc(t.donoNome||"?")}</div>
    ${can?`<div class="row"><label>Tamanho <select onchange="mpSize('${esc(M.sel)}',this.value)">${[[1,"Médio ou menor (1×1)"],[2,"Grande (2×2)"],[3,"Enorme (3×3)"],[4,"Imenso (4×4)"]].map(([v,n])=>`<option value="${v}"${(+t.tam||1)===v?" selected":""}>${n}</option>`).join("")}</select></label></div>
    ${M.gm&&t.npc?`<div class="row"><input id="mp_rn" value="${esc(t.nome||"")}" maxlength="40" style="flex:1"><button onclick="mpRename('${esc(M.sel)}')">Renomear</button></div>`:""}
    <div class="row"><button class="danger" onclick="mpRemove('${esc(M.sel)}')">Tirar do mapa</button><button onclick="mpSel(null)">Fechar</button></div><p class="small">Arraste no mapa, ou use as setas do teclado.</p>`
    :`<p class="small">Só o dono deste token ou o mestre pode movê-lo.</p><button onclick="mpSel(null)">Fechar</button>`}</div>`;
  }
  const F=M.fichas;
  h+=`<div class="cp-box"><h2>${M.gm?"Personagens da campanha":"Seus personagens"} <button onclick="mpRefresh()" title="Recarregar a lista" aria-label="Recarregar a lista" style="float:right;padding:1px 8px">↻</button></h2>`;
  if(F===null) h+=`<p class="small"><span class="spin"></span>Carregando…</p>`;
  else if(!F.length) h+=`<p class="small">${M.gm?"Nenhum personagem entrou na campanha ainda.":"Nenhum personagem seu está nesta campanha. Entre nela em Campanhas."}</p>`;
  else h+=F.map(f=>{ const on=!!M.tok[f.id]; return `<div class="mp-ch"><div class="av" style="${okImg(f.portrait)?`background-image:url('${f.portrait}')`:""}">${okImg(f.portrait)?"":esc(initials(f.nome))}</div><div class="n">${esc(f.nome)}${M.gm?`<div class="small">${esc(f.donoNome||"")}</div>`:""}</div><button ${on?"":'class="primary"'} onclick="mpPlace('${esc(f.id)}')">${on?"Atualizar":"Colocar"}</button></div>`; }).join("");
  h+=`<p class="small">O token usa o retrato da ficha. ${M.gm?"Você move todos os tokens.":"Você só move os seus."}</p></div>`;
  if(M.gm) h+=`<div class="cp-box"><h2>NPCs e monstros</h2>
    <div class="row"><input id="mp_npcn" placeholder="Nome (ex.: Goblin)" maxlength="40" style="flex:1;min-width:120px"><input id="mp_npcc" type="color" value="#7a3b2e" title="Cor" style="width:42px;padding:1px"></div>
    <div class="row"><label>Tamanho <select id="mp_npct"><option value="1">1×1</option><option value="2">2×2</option><option value="3">3×3</option><option value="4">4×4</option></select></label><label>Qtd. <input id="mp_npcq" type="number" min="1" max="12" value="1" style="width:56px"></label></div>
    <div class="row"><label class="small">Imagem (opcional) <input id="mp_npci" type="file" accept="image/*" style="max-width:100%"></label></div>
    <div class="row"><button class="primary" onclick="mpNpc()">Criar token</button><button onclick="mpClearNpc()">Tirar todos os NPCs</button></div></div>`;
  box.innerHTML=h;
}
window.mpSel=id=>select(id);
window.mpRefresh=()=>{ M.fichas=null; side(); loadFichas(); };

function mapView(){
  const d=dims(), f=M.map&&M.map.fundo;
  const pre=M.gm&&(M.pickPre||!M.map)?`<div class="cp-box"><h2>Escolha o mapa</h2><div class="mp-presets">${PRESETS.map(p=>`<button class="mp-pre${f&&f.tipo==="preset"&&f.id===p.id?" on":""}" onclick="mpPreset('${p.id}')"><img alt="" src="${presetSrc(p.id,p.cols,p.rows,true)}"><span>${esc(p.nome)} · ${p.cols}×${p.rows}</span></button>`).join("")}</div>
    <div class="row" style="margin-top:8px"><label style="display:inline-flex;gap:6px;align-items:center;cursor:pointer;border:1px solid var(--gold);border-radius:6px;padding:5px 10px;color:#1a120a;background:var(--gold);font-weight:600">🖼️ Enviar imagem de mapa<input type="file" accept="image/*" hidden onchange="mpUpload(this)"></label>
    <label class="small">Colunas do grid na imagem <input id="mp_upcols" type="number" min="4" max="80" placeholder="auto"></label><span class="small" id="mp_up_st"></span>${M.map?`<button onclick="M_pick(false)">Fechar</button>`:""}</div>
    <p class="small">A imagem é comprimida (JPEG) e guardada na campanha. Depois ajuste as colunas para o grid bater com o desenho.</p></div>`:"";
  const fixed=f&&f.tipo==="preset"&&f.id!=="branco";
  const tools=M.gm&&d?`<span class="sp"></span><button onclick="M_pick(true)">🗺️ Trocar mapa</button>
    ${fixed?"":`<label>Colunas <input id="mp_cols" type="number" min="4" max="80" value="${d.cols}" onchange="mpGrid()"></label>
    <label>Linhas <input id="mp_rows" type="number" min="4" max="80" value="${d.rows}" onchange="mpGrid()"></label>`}
    ${f&&f.tipo==="img"?`<label class="small"><input type="checkbox" id="mp_keep" checked> manter proporção</label>`:""}
    <button onclick="mpGridToggle()">${M.map.grade===false?"Mostrar grid":"Esconder grid"}</button>
    <label class="small">Linhas do grid <input type="range" min=".1" max=".9" step=".05" value="${+M.map.gradeOp||.35}" onchange="mpGridOp(this.value)" style="width:80px"></label>`:"";
  return `<div class="mp-bar"><b style="font:700 18px Georgia,serif;color:var(--gold)">🗺️ ${esc(M.nome||M.code)}</b><span class="mp-role ${M.gm?"gm":"pl"}">${M.gm?"Mestre":"Jogador · mestre: "+esc(M.mestreNome||"")}</span>${tools}</div>
  ${pre}
  <div id="mp_note" class="hide"></div>
  <div id="ld_box"></div>
  <div class="mp-wrap"><div><div class="mp-bar" style="margin-bottom:6px"><button onclick="mpZoom(1/1.25)" aria-label="Diminuir zoom">−</button><button onclick="mpZoom(1.25)" aria-label="Aumentar zoom">+</button><button onclick="mpZoom(0)">Ajustar à tela</button><span class="small">Arraste os tokens. Role a área para ver o resto do mapa.</span></div>
    <div class="mp-view" id="mp_view"><div id="mp_empty" class="${d?"hide":""}" style="padding:40px;text-align:center;color:var(--muted)">${M.gm?"Escolha um mapa padrão ou envie uma imagem acima.":"O mestre ainda não escolheu o mapa."}</div><div class="mp-stage" id="mp_stage"></div></div></div>
    <div class="mp-side" id="mp_side"></div></div>`;
}
window.M_pick=v=>{ M.pickPre=v; paint(); };
function paint(){
  if(UI.screen!=="map") return; const box=$("mp_body"); if(!box) return;
  if(!M.code){ box.innerHTML=home(); if(M.list===null) loadList(); if(window.ldPaint) ldPaint(); return; }
  const v=$("mp_view"), sx=v?v.scrollLeft:0, sy=v?v.scrollTop:0;
  box.innerHTML=mapView(); const nv=$("mp_view"); if(nv){ nv.scrollLeft=sx; nv.scrollTop=sy; }
  applyMap(); for(const id in M.tok) drawTok(id); side(); loadFichas();
  if(window.ldPaint) ldPaint();
}
window.mpOpen=function(code){ code=String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,""); if(code.length!==6) return; M.pendingCode=code; goto("map"); };
window.mpBack=function(){ if(M.code){ stopMap(); M.code=null; M.list=null; paint(); window.scrollTo(0,0); } else goto("menu"); };

const _lo=logout;
logout=function(){ stopMap(); M.code=null; M.list=null; return _lo.apply(this,arguments); };
const _ra=renderAll;
renderAll=function(){
  ensureDom(); let r;
  if(UI.screen==="map"){
    if(!AUTH.in){ UI.screen="login"; r=_ra.apply(this,arguments); $("mapScreen").classList.add("hide"); return r; }
    UI.screen="chars"; try{ r=_ra.apply(this,arguments); } finally{ UI.screen="map"; }
    $("charsScreen").classList.add("hide"); const cs=$("campScreen"); if(cs) cs.classList.add("hide"); $("mapScreen").classList.remove("hide");
    $("hdrName").textContent="Mapa de batalha"; $("hdrSub").textContent=M.nome||"Grid e tokens da campanha"; $("btnMenu").textContent="☰ Menu";
    if(M.pendingCode){ const c=M.pendingCode; M.pendingCode=null; if(online()) openCode(c); else { M.code=null; paint(); } }
    else if(M.code&&M.subCode!==M.code&&online()) openCode(M.code);
    else paint();
  } else {
    r=_ra.apply(this,arguments); $("mapScreen").classList.add("hide");
    if(M.code){ stopMap(); M.code=null; }
    M.list=null;
  }
  try{ mapLinks(); }catch(e){}
  return r;
};
new MutationObserver(()=>{ try{ mapLinks(); }catch(e){} }).observe(document.body,{childList:true,subtree:true});
ensureDom();
})();
