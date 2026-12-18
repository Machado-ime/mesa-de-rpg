const bkEsc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const BK={q:"",ed:"",own:"",pt:false,cat:"todos",marks:{}};
const BK_CATS=[["mine","PDFs da sua pasta","#3a4a5a"],["nucleo","Livros básicos","#7a2a1f"],["free","Gratuitos (SRD oficial)","#2a6a5a"],["supl","Suplementos","#2f4f6f"],["mon","Monstros","#4d3a6b"],["cen","Cenários","#2f5a3a"],["aven","Aventuras","#6b4a1f"],["kit","Kits iniciais","#5a5a2a"],["home","Homebrew e terceiros","#6a2a5a"]];
/* livro: id, t título PT, o título original, ed, cat, y ano/editora, pt "pt" oficial | "en", ic, d descrição, use (o que a Mesa usa), files (na pasta), free (download oficial grátis) */
const BOOKS=[
 {id:"phb14",t:"Livro do Jogador",o:"Player's Handbook",ed:"2014",cat:"nucleo",y:"2019 (Galápagos) · 2022 (Wizards)",pt:"pt",ic:"📕",
  d:"O livro base do jogador: criação de personagem, raças, classes, antecedentes, equipamento, regras e todas as magias.",
  use:"É a base da Mesa: catálogo de Itens (cap. 5), catálogo de Magias (cap. 11), classe Paladino, antecedente Soldado e condições (apêndice A).",
  files:["dd-5e-livro-do-jogador-fundo-branco-biblioteca-c3a9lfica.pdf","dd-5e-livro-do-jogador-fundo-branco-biblioteca-c3a9lfica.md"]},
 {id:"volo",t:"Guia do Volo para Monstros",o:"Volo's Guide to Monsters",ed:"2014",cat:"mon",y:"2016 (só em inglês)",pt:"en",ic:"🐉",
  d:"História e fichas de monstros clássicos e raças jogáveis extras, como Golias, Aasimar, Firbolg, Tabaxi e Kenku.",
  use:"A espécie do Ragnar vem daqui: Golias (p. 112), com Atleta Natural, Resistência de Pedra e Construção Poderosa.",
  fan:"Não existe edição oficial em português; o arquivo da sua pasta é uma tradução de fãs. As raças foram revistas em Monstros do Multiverso, que saiu em português.",
  files:["dd-5e-guia-do-volo-para-monstros-v-alta-resolucao-biblioteca-elfica.pdf","dd-5e-guia-do-volo-para-monstros-v-alta-resolucao-biblioteca-elfica.md"]},
 {id:"dmg14",t:"Livro do Mestre",o:"Dungeon Master's Guide",ed:"2014",cat:"nucleo",y:"2020 (Galápagos) · 2022 (Wizards)",pt:"pt",ic:"📘",
  d:"Ferramentas do mestre: criação de mundos e aventuras, regras opcionais, itens mágicos e tesouros.",
  use:"Traria os itens mágicos para o catálogo de Itens."},
 {id:"mm14",t:"Livro dos Monstros",o:"Monster Manual",ed:"2014",cat:"mon",y:"2020 (Galápagos) · 2022 (Wizards)",pt:"pt",ic:"👹",
  d:"Mais de 300 criaturas com fichas completas, do goblin ao dragão ancião."},
 {id:"xgte",t:"Guia de Xanathar para Todas as Coisas",o:"Xanathar's Guide to Everything",ed:"2014",cat:"supl",y:"2021 (Galápagos)",pt:"pt",ic:"👁️",
  d:"Novas subclasses (inclusive o Juramento da Conquista e o da Redenção para paladino), magias, talentos raciais e ferramentas para o mestre.",
  use:"Abriria novas magias de paladino e talentos para a ficha."},
 {id:"tcoe",t:"O Caldeirão de Todas as Coisas de Tasha",o:"Tasha's Cauldron of Everything",ed:"2014",cat:"supl",y:"2022 (Wizards)",pt:"pt",ic:"🧪",
  d:"Subclasses novas (Juramento dos Vigilantes e da Glória), opções de classe, regra de origem personalizada, magias e itens mágicos.",
  use:"Traria o Juramento da Glória/Vigilantes e as opções extras de paladino."},
 {id:"motm",t:"Mordenkainen Apresenta: Monstros do Multiverso",o:"Mordenkainen Presents: Monsters of the Multiverse",ed:"2014",cat:"mon",y:"2022 (Wizards)",pt:"pt",ic:"🌀",
  d:"Junta e revisa os monstros e as raças do Guia do Volo e do Tomo de Inimigos de Mordenkainen.",
  use:"Tem a versão revisada do Golias, em português oficial."},
 {id:"fizban",t:"Tesouro dos Dragões de Fizban",o:"Fizban's Treasury of Dragons",ed:"2014",cat:"supl",y:"2024 (Wizards)",pt:"pt",ic:"🐲",
  d:"Tudo sobre dragões: novas raças de draconato, subclasses, magias, monstros e covis."},
 {id:"scag",t:"Guia do Aventureiro para a Costa da Espada",o:"Sword Coast Adventurer's Guide",ed:"2014",cat:"cen",y:"2021 (Galápagos)",pt:"pt",ic:"🗺️",
  d:"Os Reinos Esquecidos: cidades da Costa da Espada, deuses, antecedentes e subclasses (Juramento da Coroa para paladino)."},
 {id:"eberron",t:"Eberron: Das Cinzas da Última Guerra",o:"Eberron: Rising from the Last War",ed:"2014",cat:"cen",y:"2022",pt:"pt",ic:"⚙️",
  d:"Cenário de magia e tecnologia pós-guerra, com a classe Artífice, marcas de dragão e raças como forjados e metamorfos."},
 {id:"vrgr",t:"Guia de Van Richten para Ravenloft",o:"Van Richten's Guide to Ravenloft",ed:"2014",cat:"cen",y:"2022 (Wizards)",pt:"pt",ic:"🦇",
  d:"Terror gótico nos Domínios do Pavor, com linhagens (dhampir, renascido), subclasses e regras de medo e estresse."},
 {id:"cos",t:"A Maldição de Strahd",o:"Curse of Strahd",ed:"2014",cat:"aven",y:"2021 (Galápagos)",pt:"pt",ic:"🏰",
  d:"Campanha de terror em Baróvia contra o vampiro Strahd von Zarovich, do 1º ao 10º nível."},
 {id:"bgdia",t:"Baldur's Gate: Descida ao Avernus",o:"Baldur's Gate: Descent into Avernus",ed:"2014",cat:"aven",y:"2021 (Galápagos)",pt:"pt",ic:"🔥",
  d:"Campanha que começa em Baldur's Gate e desce ao primeiro círculo dos Nove Infernos, do 1º ao 13º nível."},
 {id:"wbtw",t:"Maravilhas Além do Luz de Bruxa",o:"The Wild Beyond the Witchlight",ed:"2014",cat:"aven",y:"2023 (Wizards)",pt:"pt",ic:"🎪",
  d:"Aventura feérica num carnaval mágico e no reino de Prismeer, que pode ser resolvida sem combate."},
 {id:"jrc",t:"Jornadas pela Cidadela Radiante",o:"Journeys through the Radiant Citadel",ed:"2014",cat:"aven",y:"2023 (Wizards)",pt:"pt",ic:"💎",
  d:"Treze aventuras curtas e independentes, inspiradas em culturas do mundo todo."},
 {id:"dsotdq",t:"Dragonlance: Sombra da Rainha Dragão",o:"Dragonlance: Shadow of the Dragon Queen",ed:"2014",cat:"aven",y:"2023 (Wizards)",pt:"pt",ic:"⚔️",
  d:"Campanha de guerra em Krynn contra os exércitos dragão, com o antecedente Cavaleiro de Solamnia."},
 {id:"kit_lmop",t:"Kit Introdutório",o:"Starter Set (As Minas Perdidas de Phandelver)",ed:"2014",cat:"kit",y:"2019 (Galápagos)",pt:"pt",ic:"🎲",
  d:"Caixa para começar: regras resumidas, personagens prontos, dados e a aventura As Minas Perdidas de Phandelver."},
 {id:"kit_ess",t:"Kit Essencial",o:"Essentials Kit (O Dragão do Pico da Ponta Gélida)",ed:"2014",cat:"kit",y:"2022 (Wizards)",pt:"pt",ic:"🎲",
  d:"Regras para criar personagens, dados, mapa e a aventura O Dragão do Pico da Ponta Gélida, que dá até para jogar a dois."},
 {id:"kit_dosi",t:"Kit Introdutório: Dragões da Ilha da Tempestade",o:"Starter Set: Dragons of Stormwreck Isle",ed:"2014",cat:"kit",y:"2022 (Wizards)",pt:"pt",ic:"🎲",
  d:"Kit inicial mais novo, com personagens prontos e uma aventura curta numa ilha cheia de dragões."},
 {id:"phb24",t:"Livro do Jogador (2024)",o:"Player's Handbook (2024)",ed:"2024",cat:"nucleo",y:"2026 (Asmodee/Galápagos)",pt:"pt",ic:"📕",
  d:"Edição revisada das regras: espécies e antecedentes novos, todas as classes refeitas, maestria em armas e magias atualizadas.",
  use:"Na criação de personagem da Mesa você pode escolher entre as regras de 2014 e as de 2024 (paladino de Vingança). Em 2024, por exemplo, a Destruição Divina passa a ser uma magia."},
 {id:"dmg24",t:"Livro do Mestre (2024)",o:"Dungeon Master's Guide (2024)",ed:"2024",cat:"nucleo",y:"2026 (Asmodee/Galápagos)",pt:"pt",ic:"📘",
  d:"Novo guia do mestre, mais prático para iniciantes, com o cenário Falcão Cinzento e itens mágicos revistos."},
 {id:"mm24",t:"Livro dos Monstros (2024)",o:"Monster Manual (2024)",ed:"2024",cat:"mon",y:"2026 (Asmodee/Galápagos)",pt:"pt",ic:"👹",
  d:"Mais de 500 fichas de monstros atualizadas, com fichas mais fáceis de usar na mesa."},
 {id:"mtof",t:"Tomo de Inimigos de Mordenkainen",o:"Mordenkainen's Tome of Foes",ed:"2014",cat:"mon",y:"2018 (só em inglês)",pt:"en",ic:"😈",
  d:"Guerra Sangrenta, elfos, anões, githyanki e seus inimigos; raças como tiefling variantes e gith. Revisto em Monstros do Multiverso."},
 {id:"bigby",t:"Bigby Apresenta: Glória dos Gigantes",o:"Bigby Presents: Glory of the Giants",ed:"2014",cat:"supl",y:"2023 (só em inglês)",pt:"en",ic:"🗿",
  d:"Gigantes de todos os tipos, origens de gigante, talentos e monstros. Combina com um Golias como o Ragnar."},
 {id:"bomt",t:"O Livro das Muitas Coisas",o:"The Book of Many Things",ed:"2014",cat:"supl",y:"2023 (só em inglês)",pt:"en",ic:"🃏",
  d:"Tudo sobre o Baralho das Muitas Coisas: lugares, personagens, magias, talentos e uma espécie nova."},
 {id:"hof",t:"Heróis de Faerûn",o:"Forgotten Realms: Heroes of Faerûn",ed:"2024",cat:"cen",y:"2025 (inglês; PT previsto)",pt:"en",ic:"🛡️",
  d:"Opções de jogador para os Reinos Esquecidos nas regras de 2024: subclasses, antecedentes, talentos e magias."},
 {id:"aif",t:"Aventuras em Faerûn",o:"Forgotten Realms: Adventures in Faerûn",ed:"2024",cat:"cen",y:"2025 (inglês; PT previsto)",pt:"en",ic:"🧭",
  d:"O guia do mestre para os Reinos Esquecidos nas regras de 2024: regiões, facções e ganchos de aventura."},
 {id:"srd52",t:"SRD 5.2.1 (regras 2024, grátis)",o:"System Reference Document 5.2.1",ed:"2024",cat:"free",y:"2025 · Wizards · CC-BY-4.0",pt:"en",ic:"📗",
  d:"Documento oficial e gratuito com o núcleo das regras de 2024: classes com uma subclasse cada, espécies, magias, itens mágicos e monstros. Há versões em inglês, espanhol, francês, alemão e italiano; não há em português.",
  free:"https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf",freeEs:"https://media.dndbeyond.com/compendium-images/srd/5.2/SP_SRD_CC_v5.2.1.pdf",files:["SRD_CC_v5.2.1.pdf"]},
 {id:"srd51",t:"SRD 5.1 (regras 2014, grátis)",o:"System Reference Document 5.1",ed:"2014",cat:"free",y:"2016/2023 · Wizards · CC-BY-4.0",pt:"en",ic:"📗",
  d:"Documento oficial e gratuito com o núcleo das regras de 2014, incluindo o Paladino com o Juramento de Devoção, magias e monstros. Também em espanhol, francês, alemão e italiano.",
  use:"Bom para consultar regras de 2014 que a Mesa usa, em texto livre.",
  free:"https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf",freeEs:"https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1_ES.pdf",files:["SRD_CC_v5.1.pdf"]},
 {id:"basic14",t:"Regras Básicas (2014, grátis)",o:"D&D Basic Rules (2018)",ed:"2014",cat:"free",y:"2018 · Wizards · gratuito (só em inglês)",pt:"en",ic:"📗",
  d:"As regras básicas gratuitas da 5ª edição de 2014: criação de personagem com as quatro classes clássicas, equipamento, combate, magias e conselhos para o mestre.",
  free:"https://media.wizards.com/2018/dnd/downloads/DnD_BasicRules_2018.pdf",files:["DnD_BasicRules_2018.pdf"]},
 {id:"delves",t:"Dragon Delves",o:"Dragon Delves",ed:"2024",cat:"aven",y:"2025 (só em inglês)",pt:"en",ic:"🐉",
  d:"Aventuras curtas com dragões, uma para cada faixa de nível, nas regras de 2024."},
 {id:"forge",t:"Eberron: Forja do Artífice",o:"Eberron: Forge of the Artificer",ed:"2024",cat:"cen",y:"2025 (só em inglês)",pt:"en",ic:"⚙️",
  d:"A classe Artífice nas regras de 2024, com subclasses novas e o cenário de Eberron atualizado."},
 {id:"hotb",t:"Kit Introdutório: Heróis das Terras Fronteiriças",o:"Starter Set: Heroes of the Borderlands",ed:"2024",cat:"kit",y:"2025 (só em inglês)",pt:"en",ic:"🎲",
  d:"Kit inicial das regras de 2024, com cartas de jogo e aventuras nas Terras Fronteiriças."},
 {id:"hellfire",t:"Stranger Things: Bem-vindos ao Clube Hellfire",o:"Stranger Things: Welcome to the Hellfire Club",ed:"2024",cat:"kit",y:"2025 (só em inglês)",pt:"en",ic:"📼",
  d:"Caixa com quatro aventuras e um guia rápido nas regras de 2024, no clima da série."},
 {id:"lorwyn",t:"Lorwyn: Primeira Luz",o:"Lorwyn: First Light",ed:"2024",cat:"cen",y:"2025 (digital, só em inglês)",pt:"en",ic:"🌄",
  d:"Espécies e aventuras do plano de Lorwyn, de Magic: The Gathering. Lançado no D&D Beyond."},
 {id:"netheril",t:"A Queda de Netheril",o:"Netheril's Fall",ed:"2024",cat:"cen",y:"2025 (digital, só em inglês)",pt:"en",ic:"🏛️",
  d:"Suplemento digital dos Reinos Esquecidos sobre o império mágico de Netheril."},
 {id:"astarion",t:"Livro das Fomes de Astarion",o:"Astarion's Book of Hungers",ed:"2024",cat:"supl",y:"2025 (digital, só em inglês)",pt:"en",ic:"🧛",
  d:"Suplemento digital dos Reinos Esquecidos com opções de jogo ligadas a Astarion."},
 {id:"rvlhw",t:"Ravenloft: Os Horrores Internos",o:"Ravenloft: The Horrors Within",ed:"2024",cat:"cen",y:"2026 (só em inglês)",pt:"en",ic:"🦇",
  d:"Os Domínios do Pavor nas regras de 2024: subclasses de terror, espécies revistas e Lordes Sombrios."},
 {id:"arcana",t:"Arcana Desencadeada",o:"Arcana Unleashed",ed:"2024",cat:"supl",y:"2026 (só em inglês)",pt:"en",ic:"🔮",
  d:"Subclasses, magias, talentos e itens mágicos novos para as regras de 2024."},
 {id:"deadfall",t:"Arcana Desencadeada: Deadfall",o:"Arcana Unleashed: Deadfall",ed:"2024",cat:"aven",y:"2026 (só em inglês)",pt:"en",ic:"☠️",
  d:"Campanha do 11º ao 20º nível contra os Magos Vermelhos de Thay."},
 {id:"wow",t:"Dungeons & Dragons: World of Warcraft",o:"Dungeons & Dragons: World of Warcraft",ed:"2024",cat:"cen",y:"2026 (só em inglês)",pt:"en",ic:"🪓",
  d:"Azeroth em D&D, com espécies e subclasses do mundo de Warcraft."},
 {id:"bfrd",t:"Black Flag Roleplaying (Documento de Referência 1.2)",o:"Kobold Press",ed:"",cat:"home",y:"2026 · grátis",pt:"en",ic:"🏴",lic:"CC BY 4.0 (Kobold Press). Pode baixar, usar e compartilhar citando a Kobold Press.",
  d:"Sistema completo compatível com 5e que a Kobold Press lançou como alternativa aberta: linhagens, heranças, classes (com paladino), talentos, magias e regras. É a base do Tales of the Valiant.",
  free:"https://koboldpress.com/wp-content/uploads/2026/09/Black-Flag-Roleplaying-v1-2.pdf",files:["Black-Flag-Roleplaying-v1-2.pdf"]},
 {id:"a5e",t:"Level Up: Advanced 5th Edition (SRD)",o:"EN Publishing",ed:"",cat:"home",y:"grátis, em site",pt:"en",ic:"⬆️",lic:"CC BY 4.0 (EN Publishing). O SRD oficial é um site, sem PDF.",
  d:"Versão expandida da 5e com origem dividida em herança, cultura e antecedente, manobras de combate para classes marciais e regras de exploração e jornadas.",
  free:"https://www.levelup5e.com",freeLbl:"🌐 Abrir o SRD no site"},
 {id:"plague",t:"PlagueBabeZ's Guide to Everything (cap. 1)",o:"PlagueBabeZ (itch.io)",ed:"",cat:"home",y:"pague quanto quiser (pode ser zero)",pt:"en",ic:"🧪",lic:"Distribuído de graça pelo autor; sem licença aberta declarada, então é para uso pessoal.",
  d:"Cerca de 20 classes homebrew reformuladas para 5e, com classes de prestígio e regras de multiclasse. O autor deixou o projeto em pausa.",
  free:"https://plaguebabez.itch.io/classes-expanded",freeLbl:"⬇ Baixar na página do autor"}
];
/* ---------- PDFs no aparelho (IndexedDB "mesa-livros", store "pdfs": id -> {name,size,blob}) ---------- */
const BKF={meta:{},db:null};
try{ BKF.meta=JSON.parse(localStorage.getItem("mesa-livros-pdfs")||"{}"); }catch(e){}
function bkMetaSave(){ try{ localStorage.setItem("mesa-livros-pdfs",JSON.stringify(BKF.meta)); }catch(e){} }
function bkIdb(){ return new Promise((res,rej)=>{ if(BKF.db) return res(BKF.db);
  try{ const r=indexedDB.open("mesa-livros",1); r.onupgradeneeded=()=>r.result.createObjectStore("pdfs"); r.onsuccess=()=>{ BKF.db=r.result; res(BKF.db); }; r.onerror=()=>rej(r.error); }catch(e){ rej(e); } }); }
function bkPut(id,rec){ return bkIdb().then(db=>new Promise((res,rej)=>{ const t=db.transaction("pdfs","readwrite"); t.objectStore("pdfs").put(rec,id); t.oncomplete=()=>res(); t.onerror=t.onabort=()=>rej(t.error); })); }
function bkGet(id){ return bkIdb().then(db=>new Promise((res,rej)=>{ const t=db.transaction("pdfs","readonly"), r=t.objectStore("pdfs").get(id); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); })); }
function bkDel(id){ return bkIdb().then(db=>new Promise((res,rej)=>{ const t=db.transaction("pdfs","readwrite"); t.objectStore("pdfs").delete(id); t.oncomplete=()=>res(); t.onerror=t.onabort=()=>rej(t.error); })); }
const bkNorm=t=>String(t).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const BK_RX=[["bfrd",/black.?flag/],["basic14",/basic.?rules|regras.?basicas/],["srd52",/srd.*5[._ -]?2/],["srd51",/srd.*5[._ -]?1/],["volo",/volo/],["motm",/multiver/],["mtof",/tome.?of.?foes|tomo.*inimigos/],["xgte",/xanathar/],["tcoe",/tasha/],["fizban",/fizban/],["scag",/costa.?da.?espada|sword.?coast/],["forge",/forge.?of.?the.?artificer|forja.?do.?artifice/],["eberron",/eberron/],["rvlhw",/horrors.?within|horrores.?internos/],["vrgr",/ravenloft/],["cos",/strahd/],["bgdia",/avernus/],["wbtw",/witchlight|luz.?de.?bruxa/],["jrc",/radiant.?citadel|cidadela/],["dsotdq",/dragonlance/],["bigby",/bigby|glory.?of.?the.?giants|gloria.?dos.?gigantes/],["bomt",/many.?things|muitas.?coisas/],["hof",/heroes.?of.?faerun|herois.?de.?faerun/],["aif",/adventures.?in.?faerun|aventuras.?em.?faerun/],["deadfall",/deadfall/],["arcana",/arcana.?unleashed|arcana.?desencadeada/],["delves",/dragon.?delves/],["hotb",/borderlands|terras.?fronteiricas/],["hellfire",/hellfire/],["lorwyn",/lorwyn/],["netheril",/netheril/],["astarion",/astarion/],["wow",/warcraft/],["kit_dosi",/stormwreck|ilha.?da.?tempestade/],["kit_ess",/essentials.?kit|kit.?essencial|ponta.?gelida/],["kit_lmop",/phandelver|starter.?set|kit.?introdutorio/],
  ["phb",/livro.?do.?jogador|player.?s?.?handbook|\bphb\b/],["dmg",/livro.?do.?mestre|guia.?do.?mestre|dungeon.?master|\bdmg\b/],["mm",/livro.?dos.?monstros|manual.?dos.?monstros|monster.?manual/]];
function bkMatch(name){ const ex=BOOKS.find(b=>(b.files||[]).includes(name)); if(ex) return ex.id;
  const n=bkNorm(name); if(/srd/.test(n)&&/(^|[_ -])(sp|es|de|fr|it)([_ .-]|$)/.test(n)) return null; for(const [id,rx] of BK_RX) if(rx.test(n)) return ["phb","dmg","mm"].includes(id)?id+(/2024|5[._ -]?5/.test(n)?"24":"14"):id;
  return null; }
const bkTitleOf=name=>name.replace(/\.pdf$/i,"").replace(/[-_]+/g," ").replace(/\s+/g," ").trim();
async function bkLinkFiles(list){
  const pdfs=[...(list||[])].filter(f=>/\.pdf$/i.test(f.name)); if(!pdfs.length){ toast("Nenhum PDF encontrado aí."); return; }
  let ok=0, fail=0;
  for(const f of pdfs){ $("bk_linkst").textContent=`Guardando ${ok+fail+1} de ${pdfs.length}: ${f.name}…`;
    let id=bkMatch(f.name); if(!id) id="x:"+f.name; if(BKF.pending){ id=BKF.pending; BKF.pending=null; }
    try{ await bkPut(id,{name:f.name,size:f.size,blob:f}); BKF.meta[id]={name:f.name,size:f.size,t:id.startsWith("x:")?bkTitleOf(f.name):undefined}; ok++; }catch(e){ fail++; } }
  bkMetaSave(); renderBooks();
  toast(fail?`${ok} PDFs vinculados, ${fail} não couberam no navegador.`:`${ok} PDF${ok>1?"s":""} vinculado${ok>1?"s":""} neste aparelho.`);
}
function bkPick(id){ BKF.pending=id; $("bk_one").click(); }
function bkLinkOne(f){ if(!f){ BKF.pending=null; return; } bkLinkFiles([f]); }
async function bkUnlink(id){ try{ await bkDel(id); }catch(e){} delete BKF.meta[id]; bkMetaSave(); pvClose(); bkCloseInfo(); renderBooks(); toast("PDF desvinculado deste aparelho."); }
const bkFmtMB=n=>(n/1048576).toFixed(n>1e8?0:1).replace(".",",")+" MB";
/* ---------- marcas Tenho/Quero (conta) ---------- */
const BK_DOC=()=>"data/users/"+AUTH.id+"/_livros";
function bkKey(){ return "mesa-livros-v1:"+(AUTH.id||"local"); }
function bkLoad(){ try{ BK.marks=JSON.parse(localStorage.getItem(bkKey())||"{}"); }catch(e){ BK.marks={}; }
  if(AUTH.cloud&&AUTH.db&&!BK._cloud){ BK._cloud=true; AUTH.db.doc(BK_DOC()).get().then(s=>{ if(s&&s.exists){ BK.marks=Object.assign({},s.data().marks||{},BK.marks); try{localStorage.setItem(bkKey(),JSON.stringify(BK.marks));}catch(e){} if(UI.screen==="books") renderBooks(); } }).catch(()=>{}); } }
function bkSave(){ try{ localStorage.setItem(bkKey(),JSON.stringify(BK.marks)); }catch(e){}
  if(AUTH.cloud&&AUTH.db) AUTH.db.doc(BK_DOC()).set({marks:JSON.parse(JSON.stringify(BK.marks))}).catch(()=>{}); }
function bkHas(b){ return !!BKF.meta[b.id]||BK.marks[b.id]==="tenho"||(!!b.files&&BK.marks[b.id]!=="nao"); }
function bkMark(id,v){ const b=bkAll().find(x=>x.id===id); const cur=bkHas(b)?"tenho":(BK.marks[id]||"");
  if(v==="tenho") BK.marks[id]=cur==="tenho"?(b.files?"nao":""):"tenho";
  else BK.marks[id]=BK.marks[id]==="quero"?"":"quero";
  if(!BK.marks[id]) delete BK.marks[id];
  bkSave(); renderBooks(); }
function bkAll(){ return BOOKS.concat(Object.keys(BKF.meta).filter(k=>k.startsWith("x:")).map(k=>({id:k,t:BKF.meta[k].t||bkTitleOf(BKF.meta[k].name),o:BKF.meta[k].name,ed:"",cat:"mine",y:bkFmtMB(BKF.meta[k].size),pt:"",ic:"📄",d:"PDF da sua pasta que não está no catálogo.",custom:true}))); }
const bkBuy=b=>`https://www.amazon.com.br/s?k=${encodeURIComponent("D&D "+(b.pt==="pt"?b.t:b.o))}`;
function bkClick(ev,id){ if(ev.target.closest("button,a,label,input")) return; bkOpen(id); }
function bkOpen(id){ if(BKF.meta[id]) pvOpen(id); else bkInfo(id); }
function bkInfo(id){ const b=bkAll().find(x=>x.id===id); if(!b) return; const has=bkHas(b);
  let h=`<h2>${b.ic} ${bkEsc(b.t)}</h2><div class="small">${bkEsc(b.o)} · ${bkEsc(b.y)}</div><p style="font-size:14px">${bkEsc(b.d)}</p>`;
  if(b.files) h+=`<div class="note">Este livro está na sua pasta <b>Livros</b>, mas este aparelho ainda não tem o PDF guardado. Vincule a pasta inteira (os livros são reconhecidos pelo nome do arquivo) ou escolha só este PDF.</div><div class="row"><label class="bk-btn">📁 Vincular a pasta Livros<input type="file" webkitdirectory directory multiple hidden onchange="bkCloseInfo();bkLinkFiles(this.files)"></label><button onclick="bkCloseInfo();bkPick('${b.id}')">📄 Escolher o PDF deste livro</button></div>`;
  else if(b.free) h+=`<div class="note">${b.lic?bkEsc(b.lic):"É gratuito e oficial (licença Creative Commons)."} Baixe pelo link abaixo, salve o PDF na sua pasta Livros e depois escolha o arquivo aqui para abrir na Mesa.</div><div class="row"><a class="lnk" href="${b.free}" target="_blank" rel="noopener">${b.freeLbl||"⬇ Baixar grátis (inglês)"}</a>${b.freeEs?`<a class="lnk" href="${b.freeEs}" target="_blank" rel="noopener">⬇ Baixar grátis (espanhol)</a>`:""}<button onclick="bkCloseInfo();bkPick('${b.id}')">📄 Já baixei: escolher o PDF</button></div>`;
  else h+=`<div class="note">${has?"Você marcou que tem este livro. Se tiver o PDF, escolha o arquivo para abrir aqui.":`Você ainda não tem este livro.${b.pt==="pt"?" Ele tem edição oficial em português.":" Ele só saiu em inglês."}`}</div><div class="row"><a class="lnk" href="${bkBuy(b)}" target="_blank" rel="noopener">🛒 Procurar à venda</a><button onclick="bkCloseInfo();bkPick('${b.id}')">📄 Tenho o PDF: escolher</button>${has?"":`<button onclick="bkMark('${b.id}','quero');bkCloseInfo()">${BK.marks[b.id]==="quero"?"★ Na lista de desejos":"☆ Quero"}</button>`}</div>`;
  h+=`<div class="row" style="justify-content:flex-end"><button onclick="bkCloseInfo()">Fechar</button></div>`;
  $("bk_modal").innerHTML=`<div class="bk-info">${h}</div>`; $("bk_modal").classList.remove("hide"); }
function bkCloseInfo(){ $("bk_modal").classList.add("hide"); }
/* ---------- leitor de PDF (pdf.js 3.11.174, no próprio navegador) ---------- */
const PDFJS_CDN="vendor/pdfjs/"; /* pdf.js fica junto do site: ler PDF não depende de servidor de terceiros */
const PV={id:null,doc:null,page:1,zoom:1,tok:0,sid:0};
function bkScript(src){ return new Promise((res,rej)=>{ const s=document.createElement("script"); s.src=src; s.onload=res; s.onerror=()=>rej(new Error("script")); document.head.appendChild(s); }); }
async function pvLib(){ if(!window.pdfjsLib) await bkScript(PDFJS_CDN+"pdf.min.js"); if(!window.pdfjsWorker) await bkScript(PDFJS_CDN+"pdf.worker.min.js"); return window.pdfjsLib; }
async function pvOpen(id){ const b=bkAll().find(x=>x.id===id); PV.id=id; PV.doc=null; PV.sid++;
  $("pv").classList.remove("hide"); $("pv_tt").textContent=b?b.t:id; $("pv_res").classList.add("hide"); $("pv_q").value=""; $("pv_n").textContent=""; $("pv_canvas").width=0; $("pv_canvas").height=0;
  const msg=t=>{ $("pv_msg").innerHTML=t; $("pv_msg").classList.toggle("hide",!t); };
  msg("Abrindo o PDF guardado neste aparelho…");
  try{ const rec=await bkGet(id); if(!rec||!rec.blob) throw new Error("sem arquivo");
    const lib=await pvLib(); msg(`Carregando ${bkEsc(rec.name)} (${bkFmtMB(rec.size)})…`);
    const data=new Uint8Array(await rec.blob.arrayBuffer());
    const doc=await lib.getDocument({data,isEvalSupported:false}).promise; if(PV.id!==id) return;
    PV.doc=doc; let last=1; try{ last=+localStorage.getItem("mesa-livros-pg:"+id)||1; }catch(e){}
    msg(""); $("pv_n").textContent="de "+doc.numPages; pvGo(Math.min(last,doc.numPages));
  }catch(e){ msg(`Não consegui abrir este PDF neste aparelho. ${e&&e.message==="sem arquivo"?"O arquivo não está mais guardado no navegador.":"O leitor de PDF não carregou ou o arquivo está danificado."}<br><br><button onclick="bkPick('${id}');pvClose()">📄 Escolher o PDF de novo</button> <button onclick="bkUnlink('${id}')">Desvincular</button>`); }
}
function pvClose(){ $("pv").classList.add("hide"); PV.id=null; PV.sid++; if(PV.doc){ try{ PV.doc.destroy(); }catch(e){} PV.doc=null; } }
function pvGo(n){ if(!PV.doc) return; n=Math.max(1,Math.min(PV.doc.numPages,n|0||1)); PV.page=n; $("pv_pg").value=n; try{ localStorage.setItem("mesa-livros-pg:"+PV.id,n); }catch(e){} pvRender(); }
function pvZoom(d){ PV.zoom=Math.max(.5,Math.min(3,Math.round((PV.zoom+d*.25)*100)/100)); pvRender(); }
async function pvRender(){ const tok=++PV.tok, doc=PV.doc; if(!doc) return;
  $("pv_z").textContent=Math.round(PV.zoom*100)+"%";
  const page=await doc.getPage(PV.page); if(tok!==PV.tok) return;
  const body=$("pv_body"), base=page.getViewport({scale:1});
  const fit=Math.min((body.clientWidth-28)/base.width,1.6), dpr=window.devicePixelRatio||1, vp=page.getViewport({scale:fit*PV.zoom*dpr});
  const c=document.createElement("canvas"); c.width=vp.width; c.height=vp.height;
  try{ await page.render({canvasContext:c.getContext("2d"),viewport:vp}).promise; }catch(e){ return; }
  if(tok!==PV.tok) return; const old=$("pv_canvas"); c.id="pv_canvas"; c.style.width=(vp.width/dpr)+"px"; c.style.height=(vp.height/dpr)+"px"; old.replaceWith(c); body.scrollTop=0;
}
async function pvSearch(q){ const doc=PV.doc; q=bkNorm(q||"").trim(); const box=$("pv_res"); if(!doc||!q){ box.classList.add("hide"); return; }
  const sid=++PV.sid; box.classList.remove("hide"); const hits=[];
  const draw=(p,done)=>{ box.innerHTML=`<div class="row" style="justify-content:space-between;display:flex;margin-bottom:6px"><b>${hits.length}${hits.length>=80?"+":""} resultado${hits.length===1?"":"s"}</b><button style="width:auto;margin:0" onclick="$('pv_res').classList.add('hide');PV.sid++">✕</button></div>${done?"":`<div class="small">Procurando… página ${p} de ${doc.numPages}</div>`}`+hits.map(h=>`<button onclick="pvGo(${h.p})"><b class="pg">p. ${h.p}</b> ${h.s}</button>`).join("")+(done&&!hits.length?`<div class="small">Nada encontrado. PDFs escaneados como imagem não têm texto para buscar.</div>`:""); };
  for(let p=1;p<=doc.numPages&&hits.length<80;p++){ if(sid!==PV.sid) return;
    try{ const tc=await (await doc.getPage(p)).getTextContent(); const raw=tc.items.map(i=>i.str).join(" ").replace(/\s+/g," "); const n=bkNorm(raw); let k=n.indexOf(q);
      if(k>=0){ const a=Math.max(0,k-50), e=Math.min(raw.length,k+q.length+70); hits.push({p,s:(a?"…":"")+bkEsc(raw.slice(a,k))+"<mark>"+bkEsc(raw.slice(k,k+q.length))+"</mark>"+bkEsc(raw.slice(k+q.length,e))+"…"}); } }catch(e){}
    if(p%10===0) draw(p,false); }
  if(sid===PV.sid) draw(doc.numPages,true);
}
document.addEventListener("keydown",e=>{ if($("pv").classList.contains("hide")){ if(e.key==="Escape"&&!$("bk_modal").classList.contains("hide")) bkCloseInfo(); return; }
  if(e.target.tagName==="INPUT") return; if(e.key==="Escape") pvClose(); else if(e.key==="ArrowRight"||e.key==="PageDown") pvGo(PV.page+1); else if(e.key==="ArrowLeft"||e.key==="PageUp") pvGo(PV.page-1); });
window.addEventListener("resize",()=>{ if(PV.doc&&!$("pv").classList.contains("hide")) pvRender(); });
/* ---------- tela ---------- */
function renderBooks(){
  bkLoad();
  const all=bkAll(), cats=BK_CATS.filter(([k])=>k!=="mine"||all.some(b=>b.cat==="mine"));
  $("bk_cats").innerHTML=[["todos","Todos"],...cats].map(([k,n])=>`<button class="${BK.cat===k?'on':''}" onclick="BK.cat='${k}';renderBooks()" style="border-radius:14px">${n}</button>`).join("");
  const nq=bkNorm(BK.q.trim());
  const list=all.filter(b=>(BK.cat==="todos"||b.cat===BK.cat)&&(!BK.ed||b.ed===BK.ed||b.custom||b.cat==="home")&&(!BK.pt||b.pt==="pt")
    &&(!BK.own||(BK.own==="pdf"?!!BKF.meta[b.id]:BK.own==="tenho"?bkHas(b):BK.own==="quero"?BK.marks[b.id]==="quero":!bkHas(b)))
    &&(!nq||bkNorm(b.t+" "+b.o+" "+b.d+" "+(b.use||"")).includes(nq)));
  const linked=Object.keys(BKF.meta).length, mine=all.filter(bkHas).length, want=all.filter(b=>BK.marks[b.id]==="quero").length;
  $("bk_sum").innerHTML=[["Na sua coleção",mine],["PDFs neste aparelho",linked],["Lista de desejos",want],["No catálogo",BOOKS.length]].map(([l,v])=>`<div class="stat"><div class="small">${l}</div><div style="font:700 22px Georgia,serif;color:var(--gold)">${v}</div></div>`).join("");
  $("bk_linkst").innerHTML=linked?`<b>${linked} PDF${linked>1?"s":""} guardado${linked>1?"s":""} neste aparelho.</b> Clique num livro para ler. Vincule de novo se colocar livros novos na pasta.`:`Escolha a sua pasta <b>Livros</b> (Documentos › RPG › Armaduras do babaca › Livros). Os PDFs são reconhecidos pelo nome e guardados só neste navegador, sem enviar nada para a internet.`;
  $("bk_count").textContent=`${list.length} livros`;
  const order=b=>(BKF.meta[b.id]?0:bkHas(b)?1:BK.marks[b.id]==="quero"?2:3);
  const card=b=>{ const c=BK_CATS.find(x=>x[0]===b.cat), has=bkHas(b), want=BK.marks[b.id]==="quero", pdf=BKF.meta[b.id];
    return `<div class="bk${has?" own":""}" onclick="bkClick(event,'${bkEsc(b.id)}')" title="${pdf?"Abrir o PDF":"Ver detalhes"}"><div class="spine" style="background:${c[2]}">${b.ic}<small>${b.custom?"PDF":b.cat==="home"?"homebrew":b.ed==="2024"?"5e · 2024":"5e · 2014"}</small></div><div class="body">
      <div class="tt">${bkEsc(b.t)}</div><div class="og">${bkEsc(b.o)} · ${bkEsc(b.y)}</div>
      <div>${pdf?'<span class="tag pdf" style="margin:0 4px 0 0">📄 PDF neste aparelho</span>':""}${has&&!b.custom?'<span class="tag mine" style="margin:0 4px 0 0">✔ Na sua coleção</span>':""}${b.custom?"":b.pt==="pt"?'<span class="tag pt" style="margin-left:0">Português oficial</span>':'<span class="tag en" style="margin-left:0">Só em inglês</span>'}${b.fan?'<span class="tag fan">PT de fãs</span>':""}</div>
      <div class="bk-ds">${bkEsc(b.d)}</div>
      ${b.use?`<div class="use"><b>Na Mesa:</b> ${bkEsc(b.use)}</div>`:""}
      ${b.lic?`<div class="small" style="margin:4px 0">⚖️ Licença: ${bkEsc(b.lic)}</div>`:""}
      ${b.fan?`<div class="small" style="color:#e0a08f;margin:4px 0">${bkEsc(b.fan)}</div>`:""}
      ${pdf?`<div class="files">📁 ${bkEsc(pdf.name)} · ${bkFmtMB(pdf.size)}</div>`:b.files&&has?`<div class="files">📁 Na pasta Livros (ainda não vinculado neste aparelho)</div>`:""}
      <div class="acts">${pdf?`<button class="on" onclick="pvOpen('${bkEsc(b.id)}')">📖 Abrir PDF</button>`:b.free?`<a href="${b.free}" target="_blank" rel="noopener">${b.freeLbl||"⬇ Baixar grátis"}</a>`:""}
      ${b.custom?`<button onclick="bkUnlink('${bkEsc(b.id)}')">Desvincular</button>`:`<button class="${has?'on':''}" onclick="bkMark('${b.id}','tenho')">${has?"✔ Tenho":"Tenho"}</button>${has?"":`<button class="${want?'on':''}" onclick="bkMark('${b.id}','quero')">${want?"★ Quero":"☆ Quero"}</button>`}
      ${pdf?"":`<button onclick="bkPick('${b.id}')">📄 Escolher PDF</button>`}${b.free?"":`<a href="${bkBuy(b)}" target="_blank" rel="noopener">🛒 Comprar</a>`}`}</div>
    </div></div>`; };
  const grp=(arr)=>cats.map(([k,n])=>{ const g=arr.filter(b=>b.cat===k).sort((a,b)=>order(a)-order(b)); return g.length?`<div class="itgrp"><h3>${n}</h3><div class="bk-grid">${g.map(card).join("")}</div></div>`:""; }).join("");
  const cu=list.filter(b=>b.custom), e24=list.filter(b=>b.ed==="2024"), e14=list.filter(b=>b.ed==="2014"), hb=list.filter(b=>b.cat==="home");
  let h=(cu.length?grp(cu):"")
    +(e24.length?`<div class="bk-ed">Edição 2024 (5.5)<small>regras revisadas; em português: Livro do Jogador, Livro do Mestre e Livro dos Monstros (Asmodee, 2026)</small></div>`+grp(e24):"")
    +(e14.length?`<div class="bk-ed">Edição 2014<small>as regras que a ficha do Ragnar usa</small></div>`+grp(e14):"")
    +(hb.length?`<div class="bk-ed">Homebrew e terceiros<small>material gratuito distribuído pelos próprios autores, com a licença de cada um</small></div>`+grp(hb):"");
  $("bk_list").innerHTML=h||`<p class="small">Nenhum livro encontrado.</p>`;
}
