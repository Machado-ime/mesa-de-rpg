(function(){
var T={"Biblioteca":"book-cover","Bestiário":"dragon-head","Magias":"spell-book","Livros":"bookshelf","Itens":"knapsack","Fichas de personagem":"scroll-unfurled","Campanhas":"castle","Mapa de batalha":"treasure-map","Classes":"visored-helm","Espécies e raças":"elf-helmet","Itens mágicos":"gem-pendant","Talentos":"laurels","Novo personagem":"quill-ink"};
var E={"⚡":"lightning-branches","🐉":"dragon-head","🪓":"battle-axe","🎻":"lyre","👁":"warlock-eye","✝":"holy-symbol","🌿":"oak-leaf","🔥":"fire-ray","⚔":"crossed-swords","🗡":"hood","📖":"pointy-hat","👊":"fist","🛡":"checked-shield","🏹":"pocket-bow","🏰":"castle","🗺":"treasure-map","🎲":"dice-twenty-faces-twenty","✨":"spell-book","📚":"bookshelf","🎒":"knapsack","📜":"scroll-unfurled","🧝":"elf-helmet","💎":"gem-pendant","🎖":"laurels"};
var RE=/^\s*(\p{Extended_Pictographic})[\uFE0F\u200D\p{Extended_Pictographic}]*\s*/u;
function svg(id,cls){return '<svg class="'+(cls||"vz-ic")+'" aria-hidden="true" focusable="false"><use href="#ic-'+id+'"/></svg>';}
function emo(s){var m=RE.exec(s||"");return m?{e:m[1],rest:s.slice(m[0].length)}:null;}
function run(){
  var q=function(s){return document.querySelectorAll(s);};
  q(".login-card .crest:not(.vz)").forEach(function(el){el.classList.add("vz");el.innerHTML=svg("crest","vz-crest");});
  q(".menu-card .ic:not(.vz)").forEach(function(el){var c=el.closest(".menu-card"),t=c.querySelector(".t"),m=emo(el.textContent),id=(t&&T[t.textContent.trim()])||(m&&E[m.e]);
    if(id){el.classList.add("vz");el.innerHTML=svg(id);}});
  q(".rg-ic:not(.vz)").forEach(function(el){var m=emo(el.textContent),id=m&&E[m.e];if(id){el.classList.add("vz");el.innerHTML=svg(id);}});
  q(".menu-wrap h1").forEach(function(el){
    if(el.querySelector("svg")||el.childNodes.length!==1||el.firstChild.nodeType!==3) return;
    var s=el.textContent,m=emo(s),rest=m?m.rest:s.trim();
    if(el.closest("#menuScreen")&&m&&m.e==="⚔"){el.textContent=rest;el.insertAdjacentHTML("beforebegin",svg("crest","vz-crest"));return;}
    var id=(m&&E[m.e])||T[rest];
    if(id){el.textContent=rest;el.insertAdjacentHTML("afterbegin",svg(id));}});
  var f=document.getElementById("rl_fab");
  if(f&&f.firstChild&&f.firstChild.nodeType===3&&emo(f.firstChild.nodeValue)){f.removeChild(f.firstChild);f.insertAdjacentHTML("afterbegin",svg("dice-twenty-faces-twenty"));}
  var mw=document.querySelector("#menuScreen .menu-wrap");
  if(mw&&!document.getElementById("vz_credit")){var d=document.createElement("div");d.id="vz_credit";d.className="vz-credit";
    d.innerHTML='Ícones de <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a> (Lorc, Delapouite, Kier Heyl), licença <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. Fonte Cinzel (Natanael Gama), SIL Open Font License. Brasão e fundo: arte própria.';
    mw.appendChild(d);}
}
var pend=false;function sched(){if(pend)return;pend=true;requestAnimationFrame(function(){pend=false;try{run();}catch(e){}});}
function start(){try{run();}catch(e){} new MutationObserver(sched).observe(document.body,{childList:true,subtree:true});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
