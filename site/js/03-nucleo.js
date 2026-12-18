/* =================== DADOS DE REGRAS =================== */
let LEVEL = 7, PROF = 3;
/* Progressão do paladino (Livro do Jogador 2014). Espaços por nível de personagem: [1º,2º,3º,4º,5º] */
const PAL_SLOTS = {1:[],2:[2],3:[3],4:[3],5:[4,2],6:[4,2],7:[4,3],8:[4,3],9:[4,3,2],10:[4,3,2],11:[4,3,3],12:[4,3,3],13:[4,3,3,1],14:[4,3,3,1],15:[4,3,3,2],16:[4,3,3,2],17:[4,3,3,3,1],18:[4,3,3,3,1],19:[4,3,3,3,2],20:[4,3,3,3,2]};
const ASI_LEVELS = [4,8,12,16,19];
const XP_TABLE = [0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
const OATH_TABLE = [[3,["Perdição","Marca do Caçador"]],[5,["Imobilizar Pessoa","Passo Nebuloso"]],[9,["Velocidade","Proteção contra Energia"]],[13,["Banimento","Porta Dimensional"]],[17,["Imobilizar Monstro","Vidência"]]];
/* magias de juramento que não estão na lista comum do paladino */
const NOT_PAL = OATH_TABLE.flatMap(([,a])=>a).filter(x=>x!=="Banimento");
let OATH_SPELLS = [];
function syncLevel(){ applyRuleset(S.rules); LEVEL=Math.max(1,Math.min(20,Math.round(+S.level||7))); PROF=2+Math.floor((LEVEL-1)/4); OATH_SPELLS=OATH_TABLE.filter(([l])=>l<=LEVEL).flatMap(([,a])=>a); if(S.rules==="2024"){ if(LEVEL>=2) OATH_SPELLS.push("Destruição Divina"); if(LEVEL>=5) OATH_SPELLS.push("Convocar Montaria"); } }
function slotMaxes(){ return PAL_SLOTS[LEVEL]||[]; }
function slotMax(l){ return slotMaxes()[l-1]||0; }
function maxSpellLevel(){ return slotMaxes().length; }
function asiCount(){ return ASI_LEVELS.filter(l=>l<=LEVEL).length; }
function asiPoints(){ return 2*Math.max(0,asiCount()-(S.featsTaken||[]).length); }
function layMax(){ return 5*LEVEL; }
function auraRange(){ return LEVEL>=18?"9 m":"3 m"; }
function featText(d){ return d.replace("__LAY__",layMax()).replace("__SLOTS__",slotMaxes().map((m,i)=>`${m} de ${i+1}º`).join(", ")||"nenhum").replace("__AURA_R__",auraRange()).replace("__MASTERY__",masteryText())
  .replace("__ASI__",`+2 em um atributo ou +1 em dois (máx. 20), ou um talento, nos níveis ${ASI_LEVELS.join(", ")}. Recebidos até agora: ${asiCount()}${(S.featsTaken||[]).length?` (${S.featsTaken.length} trocado por talento)`:""}.`); }
const ATTRS = [["for","Força"],["des","Destreza"],["con","Constituição"],["int","Inteligência"],["sab","Sabedoria"],["car","Carisma"]];
const ATTR_ABBR = {for:"FOR",des:"DES",con:"CON",int:"INT",sab:"SAB",car:"CAR"};
const SKILLS = [["Acrobacia","des"],["Adestrar Animais","sab"],["Arcanismo","int"],["Atletismo","for"],["Atuação","car"],["Enganação","car"],["Furtividade","des"],["História","int"],["Intimidação","car"],["Intuição","sab"],["Investigação","int"],["Medicina","sab"],["Natureza","int"],["Percepção","sab"],["Persuasão","car"],["Prestidigitação","des"],["Religião","int"],["Sobrevivência","sab"]];
const CLASS_SKILLS = ["Atletismo","Intuição","Intimidação","Medicina","Persuasão","Religião"];

/* Espécies. res = recurso rastreável; src = fonte. */
const RACES = {
  golias:{name:"Golias",src:"Guia do Volo para Monstros, p. 112",speed:9,size:"Médio",bonus:{for:2,con:1},skills:["Atletismo"],langs:["Comum","Gigante"],
    traits:[
      ["Atleta Natural","Proficiência na perícia Atletismo."],
      ["Resistência de Pedra","Quando sofre dano, pode usar a reação para rolar 1d12 + modificador de Constituição e reduzir o dano por esse total. Volta após descanso curto ou longo."],
      ["Construção Poderosa","Conta como uma categoria de tamanho maior para capacidade de carga e para o peso que pode empurrar, arrastar ou levantar."],
      ["Nascido da Montanha","Acostumado a grandes altitudes, inclusive acima de 6.000 metros, e naturalmente adaptado a climas frios (Guia do Mestre, cap. 5)."],
      ["Idiomas","Comum e Gigante."]],
    res:[{id:"stone",name:"Resistência de Pedra",max:()=>1,rest:"short"}],
    info:"Altura de 2,13 a 2,43 m, 127 a 154 kg. Vida comparável à humana. Tendência a leal e a neutro."},
  anao:{name:"Anão",src:"Livro do Jogador",speed:7.5,size:"Médio",bonus:{con:2},dark:18,langs:["Comum","Anão"],
    traits:[["Visão no Escuro","18 m."],["Resiliência Anã","Vantagem em resistência contra veneno e resistência a dano de veneno."],["Treinamento Anão em Combate","Machado de batalha, machadinha, martelo leve e martelo de guerra."],["Especialização em Rochas","Dobro da proficiência em História sobre trabalhos em pedra."],["Deslocamento","Não é reduzido por armadura pesada."]],
    subs:{colina:{name:"Anão da Colina",bonus:{sab:1},hpPerLevel:1,traits:[["Robustez Anã","+1 PV por nível."]]},montanha:{name:"Anão da Montanha",bonus:{for:2},traits:[["Treinamento Anão com Armaduras","Armaduras leves e médias."]]}}},
  elfo:{name:"Elfo",src:"Livro do Jogador",speed:9,size:"Médio",bonus:{des:2},dark:18,skills:["Percepção"],langs:["Comum","Élfico"],
    traits:[["Visão no Escuro","18 m."],["Sentidos Aguçados","Proficiência em Percepção."],["Ancestral Feérico","Vantagem contra ser enfeitiçado; magia não o põe para dormir."],["Transe","Medita 4 horas no lugar de dormir 8."]],
    subs:{alto:{name:"Alto Elfo",bonus:{int:1},traits:[["Truque","Um truque de mago (INT)."],["Idioma Extra","Um idioma à escolha."]]},floresta:{name:"Elfo da Floresta",bonus:{sab:1},speed:10.5,traits:[["Pés Ligeiros","Deslocamento 10,5 m."],["Máscara da Natureza","Pode se esconder sob fenômenos naturais leves."]]},drow:{name:"Elfo Negro (Drow)",bonus:{car:1},dark:36,traits:[["Visão no Escuro Superior","36 m."],["Sensibilidade à Luz Solar","Desvantagem em ataques e Percepção visual sob luz solar direta."],["Magia Drow","Globos de luz; fogo das fadas e escuridão em níveis maiores."]]}}},
  halfling:{name:"Halfling",src:"Livro do Jogador",speed:7.5,size:"Pequeno",bonus:{des:2},langs:["Comum","Halfling"],
    traits:[["Sortudo","Rola de novo um 1 natural em ataque, teste ou resistência."],["Bravura","Vantagem contra ser amedrontado."],["Agilidade Halfling","Atravessa o espaço de criaturas maiores."]],
    subs:{pesleves:{name:"Pés Leves",bonus:{car:1},traits:[["Furtividade Natural","Pode se esconder atrás de criatura maior."]]},robusto:{name:"Robusto",bonus:{con:1},traits:[["Resiliência dos Robustos","Vantagem e resistência contra veneno."]]}}},
  humano:{name:"Humano",src:"Livro do Jogador",speed:9,size:"Médio",bonus:{},langs:["Comum","+1 à escolha"],
    subs:{comum:{name:"Humano",bonus:{for:1,des:1,con:1,int:1,sab:1,car:1},traits:[["Versátil","+1 em todos os atributos."]]},variante:{name:"Humano Variante",bonus:{},attrChoice:2,skillChoice:1,traits:[["Variante","+1 em dois atributos, uma perícia e um talento à escolha (anote o talento)."]]}}},
  draconato:{name:"Draconato",src:"Livro do Jogador",speed:9,size:"Médio",bonus:{for:2,car:1},langs:["Comum","Dracônico"],
    traits:[["Ancestral Dracônico","Define o tipo de dano do sopro e da resistência."],["Arma de Sopro","Ação: 2d6 (3d6 no 6º nível), CD 8 + CON + prof. Volta em descanso curto ou longo."],["Resistência a Dano","Ao tipo do seu ancestral."]],
    res:[{id:"breath",name:"Arma de Sopro",max:()=>1,rest:"short"}]},
  gnomo:{name:"Gnomo",src:"Livro do Jogador",speed:7.5,size:"Pequeno",bonus:{int:2},dark:18,langs:["Comum","Gnômico"],
    traits:[["Visão no Escuro","18 m."],["Esperteza Gnômica","Vantagem em resistências de INT, SAB e CAR contra magia."]],
    subs:{floresta:{name:"Gnomo da Floresta",bonus:{des:1},traits:[["Ilusionista Nato","Truque ilusão menor."],["Falar com Bestas Pequenas","Comunicação simples."]]},rochas:{name:"Gnomo das Rochas",bonus:{con:1},traits:[["Conhecimento de Artífice","Dobro de proficiência em História sobre itens."],["Engenhoqueiro","Ferramentas de funileiro."]]}}},
  meioelfo:{name:"Meio-Elfo",src:"Livro do Jogador",speed:9,size:"Médio",bonus:{car:2},attrChoice:2,skillChoice:2,dark:18,langs:["Comum","Élfico","+1 à escolha"],
    traits:[["Visão no Escuro","18 m."],["Ancestral Feérico","Vantagem contra ser enfeitiçado; magia não o põe para dormir."],["Versatilidade em Perícia","Duas perícias à escolha."],["Atributos","+1 em dois atributos à escolha (exceto Carisma)."]]},
  meioorc:{name:"Meio-Orc",src:"Livro do Jogador",speed:9,size:"Médio",bonus:{for:2,con:1},dark:18,skills:["Intimidação"],langs:["Comum","Orc"],
    traits:[["Visão no Escuro","18 m."],["Ameaçador","Proficiência em Intimidação."],["Resistência Implacável","Ao cair a 0 PV sem morrer, fica com 1 PV. Volta em descanso longo."],["Ataques Selvagens","No crítico corpo a corpo, rola um dado de dano da arma a mais."]],
    res:[{id:"relentless",name:"Resistência Implacável",max:()=>1,rest:"long"}]},
  tiefling:{name:"Tiefling",src:"Livro do Jogador",speed:9,size:"Médio",bonus:{car:2,int:1},dark:18,langs:["Comum","Infernal"],
    traits:[["Visão no Escuro","18 m."],["Resistência Infernal","Resistência a dano de fogo."],["Legado Infernal","Taumaturgia; repreensão infernal (3º); escuridão (5º), 1x por descanso longo cada."]]},
  meiogigante:{name:"Meio-Gigante (homebrew)",src:"HOMEBREW: conversão caseira, não oficial na 5e",homebrew:true,speed:9,size:"Médio",bonus:{for:2,con:1},skills:["Atletismo"],hpPerLevel:1,langs:["Comum","Gigante"],
    traits:[["Robustez","+1 PV por nível."],["Herança dos Gigantes","Vantagem em testes de Força para agarrar e escapar de agarrão."],["Compleição Poderosa","Conta como um tamanho maior para carga."],["Passos Pesados","Desvantagem em Furtividade para se mover em silêncio."]]}
};

const BGS = {
  acolito:["Acólito",["Intuição","Religião"],"2 idiomas","Abrigo dos Fiéis"],
  artesao:["Artesão de Guilda",["Intuição","Persuasão"],"Ferramentas de artesão; 1 idioma","Membro de Guilda"],
  artista:["Artista",["Acrobacia","Atuação"],"Kit de disfarce; 1 instrumento musical","Por Demanda Popular"],
  charlatao:["Charlatão",["Enganação","Prestidigitação"],"Kit de disfarce; kit de falsificação","Falsa Identidade"],
  criminoso:["Criminoso",["Enganação","Furtividade"],"Kit de jogo; ferramentas de ladrão","Contato Criminal"],
  eremita:["Eremita",["Medicina","Religião"],"Kit de herbalismo; 1 idioma","Descoberta"],
  forasteiro:["Forasteiro",["Atletismo","Sobrevivência"],"1 instrumento musical; 1 idioma","Andarilho"],
  heroi:["Herói do Povo",["Adestrar Animais","Sobrevivência"],"Ferramentas de artesão; veículos terrestres","Hospitalidade Rústica"],
  marinheiro:["Marinheiro",["Atletismo","Percepção"],"Ferramentas de navegador; veículos aquáticos","Passagem de Navio"],
  nobre:["Nobre",["História","Persuasão"],"Kit de jogo; 1 idioma","Posição Privilegiada"],
  orfao:["Órfão",["Furtividade","Prestidigitação"],"Kit de disfarce; ferramentas de ladrão","Segredos da Cidade"],
  sabio:["Sábio",["Arcanismo","História"],"2 idiomas","Pesquisador"],
  soldado:["Soldado",["Atletismo","Intimidação"],"Kit de jogo; veículos terrestres","Patente Militar"]
};

const STYLES = {defesa:["Defesa","+1 na CA usando armadura."],duelismo:["Duelismo","+2 no dano com arma corpo a corpo em uma mão e nenhuma outra arma."],gwf:["Combate com Armas Grandes","Rola de novo 1 e 2 no dano de arma de duas mãos ou versátil usada com as duas mãos."],protecao:["Proteção","Reação para impor desvantagem num ataque contra alvo a até 1,5 m. Exige escudo."]};

const ARMORS = {
  nenhuma:["Sem armadura",10,99,0,"none"], couro:["Couro",11,99,0,"leve"], couroBatido:["Couro batido",12,99,0,"leve"],
  gibao:["Gibão de peles",12,2,0,"media"], camisao:["Camisão de malha",13,2,0,"media"], brunea:["Brunea",14,2,0,"media"], peitoral:["Peitoral",14,2,0,"media"], meia:["Meia armadura",15,2,0,"media"],
  aneis:["Cota de anéis",14,0,0,"pesada"], malha:["Cota de malha",16,0,13,"pesada"], talas:["Cota de talas",17,0,15,"pesada"], placas:["Placas",18,0,15,"pesada"]
};

/* armas: nome, dado, tipo, propriedades (2m = duas mãos, vers = dado versátil, alc = alcance) */
const WEAPONS = {
  nenhuma:{n:"—"},
  espadaLonga:{n:"Espada longa",d:"1d8",v:"1d10",t:"cortante"},
  montante:{n:"Montante",d:"2d6",two:true,t:"cortante"},
  malho:{n:"Malho",d:"2d6",two:true,t:"concussão"},
  machadoGrande:{n:"Machado grande",d:"1d12",two:true,t:"cortante"},
  glaive:{n:"Glaive",d:"1d10",two:true,reach:true,t:"cortante"},
  alabarda:{n:"Alabarda",d:"1d10",two:true,reach:true,t:"cortante"},
  marteloGuerra:{n:"Martelo de guerra",d:"1d8",v:"1d10",t:"concussão"},
  machadoBatalha:{n:"Machado de batalha",d:"1d8",v:"1d10",t:"cortante"},
  estrelaManha:{n:"Maça estrela",d:"1d8",t:"perfurante"},
  mangual:{n:"Mangual",d:"1d8",t:"concussão"},
  lanca:{n:"Lança",d:"1d6",v:"1d8",t:"perfurante",thrown:"6/18 m"},
  azagaia:{n:"Azagaia",d:"1d6",t:"perfurante",thrown:"9/36 m"},
  machadinha:{n:"Machadinha",d:"1d6",t:"cortante",thrown:"6/18 m"}
};

/* Magias: nível, concentração, resumo próprio */
/* Truques da lista do clérigo (Livro do Jogador). Paladino não tem truques próprios:
   eles vêm do estilo Guerreiro Abençoado (Caldeirão de Tasha) ou do talento Iniciado em Magia. */
const CANTRIPS = {
  "Chama Sagrada":["Ação, 18 m. O alvo faz resistência de DES (ignora cobertura) ou sofre 2d8 radiante (dano do 5º nível de personagem).","2d8","DES"],
  "Consertar":["1 minuto, toque. Repara uma quebra ou rasgo de até 30 cm num objeto.",null,null],
  "Estabilizar":["Ação, toque. Uma criatura viva com 0 PV fica estável. Não afeta mortos-vivos nem constructos.",null,null],
  "Luz":["Ação, toque. Um objeto emite luz plena em 6 m e penumbra por mais 6 m, por 1 hora.",null,null],
  "Orientação":["Ação, toque, concentração até 1 min. O alvo soma 1d4 em um teste de habilidade à escolha dele.",null,null],
  "Resistência":["Ação, toque, concentração até 1 min. O alvo soma 1d4 em um teste de resistência à escolha dele.",null,null],
  "Taumaturgia":["Ação, 9 m. Pequeno prodígio: voz trovejante, chamas que tremulam, tremores leves, sons, portas que batem ou olhos que mudam, por até 1 min.",null,null]
};
const CANTRIP_MAX = 2;
/* OATH_SPELLS agora depende do nível: veja syncLevel() */
const SPELLS = {
  "Perdição":[1,true,"Ação, 9 m. Até 3 criaturas fazem resistência de CAR; quem falhar subtrai 1d4 de ataques e resistências. +1 alvo por nível acima do 1º."],
  "Marca do Caçador":[1,true,"Ação bônus, 27 m. +1d6 de dano nos seus ataques contra o alvo e vantagem para rastreá-lo. Pode trocar de alvo quando ele cai."],
  "Imobilizar Pessoa":[2,true,"Ação, 18 m. Humanoide faz resistência de SAB ou fica paralisado; repete no fim de cada turno. Ataque corpo a corpo a até 1,5 m contra ele é crítico."],
  "Passo Nebuloso":[2,false,"Ação bônus. Teleporta até 9 m para um espaço desocupado que você veja."],
  "Auxílio Divino":[1,true,"Ação bônus. +1d4 de dano radiante nos seus ataques com arma por 1 minuto."],
  "Bênção":[1,true,"Ação, 9 m. Até 3 criaturas somam 1d4 em ataques e resistências por 1 minuto. +1 alvo por nível acima do 1º."],
  "Comando":[1,false,"Ação, 18 m. Uma palavra de ordem (fuja, largue, deite, pare, venha). Resistência de SAB."],
  "Curar Ferimentos":[1,false,"Ação, toque. Cura 1d8 + mod. de conjuração; +1d8 por nível acima do 1º."],
  "Destruição Colérica":[1,true,"Ação bônus. Próximo acerto corpo a corpo: +1d6 psíquico e o alvo pode ficar amedrontado (SAB)."],
  "Destruição Lancinante":[1,true,"Ação bônus. Próximo acerto: +1d6 de fogo e o alvo queima 1d6 por turno até apagar."],
  "Destruição Trovejante":[1,true,"Ação bônus. Próximo acerto: +2d6 trovejante, alvo empurrado 3 m e derrubado se falhar em FOR."],
  "Detectar o Bem e Mal":[1,true,"Ação. Sente aberrações, celestiais, elementais, fadas, corruptores e mortos-vivos a até 9 m por 10 min."],
  "Detectar Magia":[1,true,"Ação (ritual). Sente magia a até 9 m por 10 min."],
  "Detectar Veneno e Doença":[1,true,"Ação (ritual). Sente venenos, criaturas venenosas e doenças a até 9 m."],
  "Duelo Compelido":[1,true,"Ação bônus, 9 m. Alvo tem desvantagem em ataques contra outros e resiste a se afastar de você (SAB)."],
  "Escudo da Fé":[1,true,"Ação bônus, 18 m. +2 na CA de uma criatura por até 10 minutos."],
  "Heroísmo":[1,true,"Ação, toque. Imune a amedrontado e ganha PV temporários igual ao mod. de conjuração a cada turno."],
  "Proteção contra o Bem e Mal":[1,true,"Ação, toque. Aberrações, celestiais, elementais, fadas, corruptores e mortos-vivos têm desvantagem para atacar o alvo, que não pode ser enfeitiçado, amedrontado ou possuído por eles."],
  "Purificar Alimentos e Bebidas":[1,false,"Ação (ritual). Purifica comida e bebida numa esfera de 1,5 m."],
  "Ajuda":[2,false,"Ação, 9 m. Até 3 criaturas ganham +5 PV máximos e atuais por 8 horas. +5 por nível acima do 2º."],
  "Arma Mágica":[2,true,"Ação bônus. Arma vira mágica com +1 em ataque e dano por 1 hora."],
  "Convocar Montaria":[2,false,"10 minutos. Invoca um corcel espiritual leal. Magias de alvo pessoal podem afetá-lo também."],
  "Localizar Objeto":[2,true,"Ação. Sente a direção de um objeto conhecido a até 300 m."],
  "Marca da Punição":[2,true,"Ação bônus. Próximo acerto: +2d6 radiante e o alvo brilha, sem poder ficar invisível."],
  "Proteção contra Veneno":[2,false,"Ação, toque. Neutraliza um veneno e dá vantagem e resistência contra veneno por 1 hora."],
  "Restauração Menor":[2,false,"Ação, toque. Encerra uma doença ou a condição cego, surdo, paralisado ou envenenado."],
  "Zona da Verdade":[2,false,"Ação, 18 m. Quem estiver na zona de 4,5 m e falhar em CAR não pode mentir deliberadamente por 10 min."]
};

/* Características ativas: exigem ação, ação bônus ou reação. O resto é passivo. */
const ACTIVE = {
  "Sentido Divino":"Ação","Cura pelas Mãos":"Ação","Destruição Divina":"Ao acertar","Canalizar Divindade":"Recurso",
  "Abjurar Inimigo":"Ação","Voto de Inimizade":"Ação bônus","Vingador Implacável":"Reação","Resistência de Pedra":"Reação",
  "Arma de Sopro":"Ação","Resistência Implacável":"Automática, 1x","Legado Infernal":"Magia","Magia Drow":"Magia","Sortudo":"Reação",
  "Ameaçador":null,"Toque Purificador":"Ação","Alma da Vingança":"Reação","Anjo Vingador":"Ação"
};
const CLASS_FEATS = [
  ["Sentido Divino","Ação: até o fim do próximo turno sabe onde estão celestiais, corruptores e mortos-vivos a até 18 m (sem cobertura total) e lugares consagrados ou profanados. Usos: 1 + mod. de Carisma por descanso longo.",1],
  ["Cura pelas Mãos","Ação, toque: reserva de 5 × nível de paladino em PV (__LAY__ agora) por descanso longo. Gastar 5 pontos cura uma doença ou neutraliza um veneno. Não afeta mortos-vivos nem constructos.",1],
  ["Estilo de Luta","__STYLE__",2],
  ["Conjuração","Carisma. CD = 8 + prof + CAR. Prepara CAR + metade do nível de paladino magias por descanso longo. Espaços: __SLOTS__.",2],
  ["Destruição Divina","Ao acertar ataque corpo a corpo com arma, gasta um espaço: 2d8 radiante (+1d8 por nível acima do 1º, máx. 5d8), +1d8 contra corruptor ou morto-vivo.",2],
  ["Saúde Divina","Imune a doenças.",3],
  ["Canalizar Divindade","1 uso por descanso curto ou longo: Abjurar Inimigo ou Voto de Inimizade.",3],
  ["Abjurar Inimigo","Ação, 18 m: alvo faz resistência de SAB (desvantagem se corruptor ou morto-vivo). Falha: amedrontado e deslocamento 0 por 1 min ou até sofrer dano. Sucesso: deslocamento pela metade.",3],
  ["Voto de Inimizade","Ação bônus, 3 m: vantagem nos ataques contra uma criatura por 1 minuto ou até ela cair a 0 PV ou inconsciente.",3],
  ["Incremento no Valor de Habilidade","__ASI__",4],
  ["Ataque Extra","Dois ataques sempre que usar a ação de Ataque.",5],
  ["Aura de Proteção","Você e aliados a até __AURA_R__ somam seu mod. de Carisma (mín. +1) em todos os testes de resistência, enquanto você estiver consciente.",6],
  ["Vingador Implacável","Ao acertar um ataque de oportunidade, move até metade do deslocamento na mesma reação, sem provocar ataques de oportunidade.",7],
  ["Aura de Coragem","Você e aliados a até __AURA_R__ não podem ficar amedrontados enquanto você estiver consciente.",10],
  ["Destruição Divina Aprimorada","Todo acerto corpo a corpo com arma causa +1d8 radiante (soma com a Destruição Divina).",11],
  ["Toque Purificador","Ação: encerra uma magia em você ou numa criatura voluntária que tocar. Usos: mod. de Carisma (mín. 1) por descanso longo.",14],
  ["Alma da Vingança","Quando a criatura sob seu Voto de Inimizade ataca, você pode usar a reação para um ataque corpo a corpo com arma contra ela, se estiver ao alcance.",15],
  ["Aprimoramento de Aura","Suas auras passam a alcançar 9 m.",18],
  ["Anjo Vingador","Ação, 1 vez por descanso longo: por 1 hora ganha asas (voo 18 m) e uma aura de 9 m; inimigos que entram ou começam o turno nela fazem SAB ou ficam amedrontados por 1 minuto, e ataques contra eles têm vantagem.",20]
];


const BG_FEATURE = {
  acolito:"Você e seus companheiros recebem cura e cuidados gratuitos nos templos da sua fé, e os fiéis o apoiam com abrigo modesto.",
  artesao:"A guilda oferece hospedagem e comida se necessário, contatos e apoio em disputas legais. Mensalidade de 5 po.",
  artista:"Sempre encontra lugar para se apresentar, recebendo hospedagem e comida modestas em troca.",
  charlatao:"Tem uma segunda identidade estabelecida, com documentos e conhecidos, e falsifica documentos que já tenha visto.",
  criminoso:"Tem um contato confiável na rede criminosa, com quem troca mensagens à distância.",
  eremita:"Conhece um segredo ou verdade única descoberta durante o isolamento (combine com o Mestre).",
  forasteiro:"Memória excelente para mapas e geografia, e encontra comida e água para até cinco pessoas por dia.",
  heroi:"Gente comum o abriga e esconde, desde que você não ponha a vida deles em risco.",
  marinheiro:"Consegue passagem gratuita em navios para você e seus companheiros, ajudando a tripulação.",
  nobre:"É bem recebido na alta sociedade, consegue audiências com nobres e os plebeus tentam agradá-lo.",
  orfao:"Conhece os atalhos da cidade e viaja o dobro da velocidade normal entre dois pontos dela.",
  sabio:"Quando não sabe uma informação, sabe onde ou com quem pode obtê-la.",
  soldado:"Soldados leais à sua antiga organização reconhecem sua autoridade. Você pode requisitar equipamento simples ou cavalos por um tempo e entrar em acampamentos e fortalezas aliados."
};
/* Tabelas de personalidade do Soldado (Livro do Jogador, p. 143) */
const BG_TABLES = {
  soldado:{
    spec:["Batedor","Cavaleiro","Contramestre","Equipe de apoio","Infantaria","Médico","Oficial","Porta-estandarte"],
    traits:["Eu sou sempre polido e respeitoso.","Eu sou assombrado pelas memórias da guerra. Não consigo tirar aquelas imagens da minha cabeça.","Eu perdi muitos amigos, e sou muito devagar para fazer novos.","Eu tenho muitas histórias de inspiração e cautela da época de minha experiência militar que são relevantes em todas as situações de combate.","Eu não consigo encarar um cão infernal sem vacilar.","Eu gosto de ser forte e de quebrar coisas.","Eu tenho um senso de humor grosseiro.","Eu enfrento os problemas de frente. Uma solução direta é o melhor caminho para o sucesso."],
    ideals:["Bem Maior. Nosso destino é dar nossas vidas em defesa de terceiros. (Bom)","Responsabilidade. Eu faço o que tenho que fazer e obedeço apenas a autoridade. (Leal)","Independência. Quando pessoas seguem ordens cegas elas apoiam um tipo de tirania. (Caótico)","Força. A vida é como uma guerra, o mais forte vence. (Mau)","Viva e Deixe Viver. Ideais não valem a pena se você matar, ou for à guerra por eles. (Neutro)","Aspiração. Minha cidade, nação ou meu povo são tudo o que importa para mim. (Qualquer)"],
    bonds:["Eu ainda daria a minha vida pelas pessoas com quem servi.","Alguém salvou minha vida no campo de batalha. Desde aquele dia eu nunca deixo nenhum amigo para trás.","Minha honra é minha vida.","Eu nunca esquecerei a destruidora derrota que minha companhia sofreu ou os inimigos que a causaram.","Aqueles que lutam ao meu lado são aqueles por quem vale a pena morrer.","Eu luto por aqueles que não podem lutar por si mesmos."],
    flaws:["O inimigo monstruoso que enfrentei em uma batalha ainda me deixa tremendo de medo.","Eu tenho pouco respeito por aqueles que não se provam bons combatentes.","Eu cometi um terrível erro em batalha, o que custou muitas vidas – eu farei de tudo para manter esse erro em segredo.","Meu ódio por meus inimigos é cego e irracional.","Eu obedeço a lei, mesmo se a lei trouxer a angústia.","Eu prefiro comer minha armadura a admitir que estou errado."]
  }
};

/* =================== ITENS DO LIVRO DO JOGADOR (cap. 5) =================== */
/* Cada item: {n:nome, p:preço, w:peso, d:detalhes, s:subgrupo, note:regra resumida} */
const ITEM_CATS = [
  ["armaduras","🛡️ Armaduras"],["armas","⚔️ Armas"],["aventura","🎒 Equipamento de aventura"],["pacotes","📦 Pacotes"],
  ["ferramentas","🔧 Ferramentas"],["montarias","🐎 Montarias e animais"],["arreios","🛞 Arreios e veículos"],["aquaticos","⛵ Veículos aquáticos"],
  ["escambo","⚖️ Escambo"],["estilo","🏠 Estilo de vida"],["comida","🍖 Comida e hospedagem"],["servicos","🧾 Serviços"]
];
const ITEMS = (()=>{
  const L=[];
  const add=(c,s,arr,fn)=>arr.forEach(a=>L.push(Object.assign({c,s},fn(a))));
  // ---- Armaduras: nome, preço, CA, força, furtividade, peso
  const arm=(a)=>({n:a[0],p:a[1],w:a[5],d:`CA ${a[2]}${a[3]!=="–"?` · Força ${a[3]}`:""}${a[4]!=="–"?" · Furtividade com desvantagem":""}`});
  add("armaduras","Armadura leve (vestir 1 min, remover 1 min)",[
    ["Acolchoada","5 po","11 + Des","–","D","4 kg"],["Couro","10 po","11 + Des","–","–","5 kg"],["Couro batido","45 po","12 + Des","–","–","6,5 kg"]],arm);
  add("armaduras","Armadura média (vestir 5 min, remover 1 min)",[
    ["Gibão de peles","10 po","12 + Des (máx. +2)","–","–","6 kg"],["Camisão de malha","30 po","13 + Des (máx. +2)","–","–","10 kg"],
    ["Brunea","50 po","14 + Des (máx. +2)","–","D","22,5 kg"],["Peitoral","400 po","14 + Des (máx. +2)","–","–","10 kg"],["Meia-armadura","750 po","15 + Des (máx. +2)","–","D","20 kg"]],arm);
  add("armaduras","Armadura pesada (vestir 10 min, remover 5 min)",[
    ["Cota de anéis","30 po","14","–","D","20 kg"],["Cota de malha","75 po","16","13","D","27,5 kg"],["Cota de talas","200 po","17","15","D","30 kg"],["Placas","1.500 po","18","15","D","32,5 kg"]],arm);
  add("armaduras","Escudo (vestir e remover: 1 ação)",[["Escudo","10 po","+2","–","–","3 kg"]],arm);
  // ---- Armas: nome, preço, dano, peso, propriedades
  const wpn=a=>({n:a[0],p:a[1],w:a[3],d:`${a[2]}${a[4]!=="–"?" · "+a[4]:""}`,note:a[5]});
  add("armas","Simples corpo a corpo",[
    ["Adaga","2 po","1d4 perfurante","0,5 kg","Acuidade, leve, arremesso (6/18 m)"],["Azagaia","5 pp","1d6 perfurante","1 kg","Arremesso (9/36 m)"],
    ["Bordão","2 pp","1d6 concussão","2 kg","Versátil (1d8)"],["Clava grande","2 pp","1d8 concussão","5 kg","Pesada, duas mãos"],
    ["Foice curta","1 po","1d4 cortante","1 kg","Leve"],["Lança","1 po","1d6 perfurante","1,5 kg","Arremesso (6/18 m), versátil (1d8)"],
    ["Maça","5 po","1d6 concussão","2 kg","–"],["Machadinha","5 po","1d6 cortante","1 kg","Leve, arremesso (6/18 m)"],
    ["Martelo leve","2 po","1d4 concussão","1 kg","Leve, arremesso (6/18 m)"],["Porrete","1 pp","1d4 concussão","1 kg","Leve"]],wpn);
  add("armas","Simples à distância",[
    ["Arco curto","25 po","1d6 perfurante","1 kg","Munição (24/96 m), duas mãos"],["Besta leve","25 po","1d8 perfurante","2,5 kg","Munição (24/96 m), recarga, duas mãos"],
    ["Dardo","5 pc","1d4 perfurante","0,1 kg","Acuidade, arremesso (6/18 m)"],["Funda","1 pp","1d4 concussão","–","Munição (9/36 m)"]],wpn);
  add("armas","Marciais corpo a corpo",[
    ["Alabarda","20 po","1d10 cortante","3 kg","Pesada, alcance, duas mãos"],["Cimitarra","25 po","1d6 cortante","1,5 kg","Acuidade, leve"],
    ["Chicote","2 po","1d4 cortante","1,5 kg","Acuidade, alcance"],["Espada curta","10 po","1d6 perfurante","1 kg","Acuidade, leve"],
    ["Espada grande","50 po","2d6 cortante","3 kg","Pesada, duas mãos"],["Espada longa","15 po","1d8 cortante","1,5 kg","Versátil (1d10)"],
    ["Glaive","20 po","1d10 cortante","3 kg","Pesada, alcance, duas mãos"],
    ["Lança de montaria","10 po","1d12 perfurante","3 kg","Alcance, especial","Desvantagem para atacar alvo a até 1,5 m. Exige as duas mãos quando você não está montado."],
    ["Lança longa","5 po","1d10 perfurante","4 kg","Pesada, alcance, duas mãos"],["Maça estrela","15 po","1d8 perfurante","2 kg","–"],
    ["Machado grande","30 po","1d12 cortante","3,5 kg","Pesada, duas mãos"],["Machado de batalha","10 po","1d8 cortante","2 kg","Versátil (1d10)"],
    ["Malho","10 po","2d6 concussão","5 kg","Pesada, duas mãos"],["Mangual","10 po","1d8 concussão","1 kg","–"],
    ["Martelo de guerra","15 po","1d8 concussão","1 kg","Versátil (1d10)"],["Picareta de guerra","5 po","1d8 perfurante","1 kg","–"],
    ["Rapieira","25 po","1d8 perfurante","1 kg","Acuidade"],["Tridente","5 po","1d6 perfurante","2 kg","Arremesso (6/18 m), versátil (1d8)"]],wpn);
  add("armas","Marciais à distância",[
    ["Arco longo","50 po","1d8 perfurante","1 kg","Munição (45/180 m), pesada, duas mãos"],["Besta de mão","75 po","1d6 perfurante","1,5 kg","Munição (9/36 m), leve, recarga"],
    ["Besta pesada","50 po","1d10 perfurante","4,5 kg","Munição (30/120 m), pesada, recarga, duas mãos"],
    ["Rede","1 po","–","1,5 kg","Especial, arremesso (1,5/4,5 m)","Criatura Grande ou menor fica impedida. Escapa com teste de Força CD 10 (ação) ou com 5 de dano cortante na rede (CA 10). Só permite um ataque por ação."],
    ["Zarabatana","10 po","1 perfurante","0,5 kg","Munição (7,5/30 m), recarga"]],wpn);
  // ---- Equipamento de aventura: nome, preço, peso, nota
  const g=a=>({n:a[0],p:a[1],w:a[2]||"–",note:a[3]});
  add("aventura","",[
    ["Ábaco","2 po","1 kg"],["Ácido (vidro)","25 po","0,5 kg","Ação: ataque à distância (até 6 m) como arma improvisada. Acerto: 2d6 de dano ácido."],
    ["Água benta (frasco)","25 po","0,5 kg","Ação: ataque à distância (até 6 m). Corruptor ou morto-vivo sofre 2d6 radiante. Clérigo ou paladino pode criá-la num ritual de 1 hora com espaço de 1º nível e 25 po de prata em pó."],
    ["Algemas","2 po","2 kg","Prendem criatura Pequena ou Média. Escapar: Destreza CD 20. Quebrar: Força CD 20. Abrir sem chave: ferramentas de ladrão, CD 15. 15 PV."],
    ["Algibeira","5 po","0,5 kg","Guarda até 20 balas de funda ou 50 agulhas de zarabatana."],["Aljava","1 po","0,5 kg","Guarda até 20 flechas."],["Ampulheta","25 po","0,5 kg"],
    ["Antídoto (vidro)","50 po","–","Vantagem em resistências contra veneno por 1 hora."],["Apito de advertência","25 po","0,5 kg"],
    ["Aríete portátil","4 po","17,5 kg","+4 no teste de Força para arrombar portas; um ajudante dá vantagem."],
    ["Armadilha de caça","5 po","12,5 kg","Resistência de DES CD 13 ou 1d4 perfurante e fica presa. Força CD 13 para soltar."],
    ["Arpéu","2 po","2 kg"],["Balança de mercador","5 po","1,5 kg"],["Balde","5 pc","1 kg"],["Barril","2 po","35 kg"],["Baú","5 po","12,5 kg"],
    ["Bolsa de componentes","25 po","1 kg","Substitui componentes materiais sem custo indicado."],
    ["Caixa de fogo","5 pp","0,5 kg","Acende uma tocha com uma ação; outro fogo leva 1 minuto."],["Caneca","2 pc","0,5 kg"],["Caneta tinteiro","2 pc","–"],
    ["Cantil","2 pp","2,5 kg"],["Cesto","4 pp","1 kg"],["Cobertor de inverno","5 pp","1,5 kg"],
    ["Corda de cânhamo (15 m)","1 po","5 kg","2 PV; arrebenta com Força CD 17."],["Corda de seda (15 m)","10 po","2,5 kg","2 PV; arrebenta com Força CD 17."],
    ["Corrente (3 m)","5 po","5 kg","10 PV; arrebenta com Força CD 20."],["Equipamento de pescaria","1 po","2 kg"],["Escada (3 m)","1 pp","12,5 kg"],
    ["Esferas de metal (sacola com 1.000)","1 po","1 kg","Ação: cobrem 3 × 3 m. Quem se mover ali faz resistência de DES CD 10 ou cai (não se andar à metade do deslocamento)."],
    ["Espelho de aço","5 po","0,25 kg"],
    ["Estrepes (bolsa com 20)","1 po","1 kg","Ação: cobrem 1,5 × 1,5 m. Resistência de DES CD 15 ou para, sofre 1 perfurante e perde 3 m de deslocamento até curar."],
    ["Fechadura","10 po","0,5 kg","Abrir sem chave: ferramentas de ladrão, CD 15."],
    ["Fogo alquímico (frasco)","50 po","0,5 kg","Ação: ataque à distância (até 6 m). Acerto: 1d4 de fogo no início de cada turno do alvo, até ele apagar (ação, Destreza CD 10)."],
    ["Frasco","2 pc","1 kg"],["Garrafa de vidro","1 po","1 kg"],["Giz (1 peça)","1 pc","–"],["Grimório","50 po","1,5 kg"],["Jarra","4 pc","2 kg"],
    ["Kit de escalada","25 po","6 kg","Ação para se ancorar: não cai nem sobe mais de 7,5 m a partir do ponto."],
    ["Kit de primeiros-socorros","5 po","1,5 kg","10 usos. Ação: estabiliza criatura com 0 PV sem teste de Medicina."],
    ["Kit de refeição","–","–","Caixa de metal com copo e talheres; um lado serve de panela e o outro de prato. (Preço não consta na tabela do livro.)"],
    ["Lâmpada","5 pp","0,5 kg","Luz plena em 4,5 m e penumbra por mais 9 m; 6 horas por frasco de óleo."],
    ["Lanterna coberta","5 po","1 kg","Luz plena em 9 m e penumbra por mais 9 m; 6 horas por frasco de óleo. Pode ser baixada para penumbra em 1,5 m."],
    ["Lanterna furta-fogo","10 po","1 kg","Luz plena em cone de 18 m e penumbra por mais 18 m; 6 horas por frasco de óleo."],
    ["Lente de aumento","100 po","–","Vantagem em testes para avaliar ou inspecionar item pequeno ou detalhado. Acende fogo com luz forte como a do sol, um pavio e cerca de 5 minutos."],
    ["Livro","25 po","2,5 kg"],["Luneta","1.000 po","0,5 kg","Objetos aparecem com o dobro do tamanho."],["Manto","1 po","2 kg"],["Marreta","2 po","5 kg"],["Martelo","1 po","1,5 kg"],
    ["Mochila","2 po","2,5 kg"],
    ["Óleo (frasco)","1 pp","0,5 kg","Ação: ataque à distância (até 6 m); se o alvo sofrer dano de fogo em 1 minuto, +5 de fogo. No chão, aceso, queima 2 rodadas causando 5 de fogo."],
    ["Pá","2 po","2,5 kg"],["Panela de ferro","2 po","5 kg"],["Papel (uma folha)","2 pp","–"],["Parafina","5 pp","–"],
    ["Pé de cabra","2 po","2,5 kg","Vantagem em testes de Força em que uma alavanca ajude."],["Pedra de amolar","1 pc","–"],["Perfume (frasco)","5 po","–"],
    ["Pergaminho (uma folha)","1 pp","–"],["Picareta de minerador","2 po","5 kg"],["Píton","5 pc","–"],
    ["Poção de cura","50 po","0,25 kg","Ação para beber ou dar: recupera 2d4 + 2 PV."],
    ["Porta mapas ou pergaminhos","1 po","0,5 kg"],["Porta virotes","1 po","0,5 kg","Guarda até 20 virotes."],["Pregos de ferro (10)","1 po","2,5 kg"],
    ["Rações de viagem (1 dia)","5 pp","1 kg"],["Robes","1 po","2 kg"],["Roldana e polia","1 po","2,5 kg","Permite içar até quatro vezes o peso normal."],
    ["Roupas comuns","5 pp","1,5 kg"],["Roupas de viajante","2 po","2 kg"],["Roupas de entretenimento","5 po","2 kg"],["Roupas finas","15 po","3 kg"],
    ["Sabão","2 pc","–"],["Saco","1 pc","0,25 kg"],["Saco de dormir","1 po","3,5 kg"],["Sinete","5 po","–"],["Sino","1 po","–"],
    ["Tenda para duas pessoas","2 po","10 kg"],["Tocha","1 pc","0,5 kg","1 hora de luz plena em 6 m e penumbra por mais 6 m. Como arma: 1 de dano de fogo."],
    ["Tinta (frasco de 30 ml)","10 po","–"],["Vara (3 m)","5 pc","3,5 kg"],["Vela","1 pc","–","1 hora de luz plena em 1,5 m e penumbra por mais 1,5 m."],
    ["Veneno básico (frasco)","100 po","–","Ação: cobre uma arma cortante ou perfurante ou 3 munições por 1 minuto. Acerto: resistência de CON CD 10 ou 1d4 de veneno."]],g);
  add("aventura","Munição",[["Balas de funda (20)","4 pc","0,75 kg"],["Flechas (20)","1 po","0,5 kg"],["Virotes (20)","1 po","0,75 kg"],["Agulhas de zarabatana (50)","1 po","0,5 kg"]],g);
  add("aventura","Foco arcano",[["Bastão","10 po","1 kg"],["Cajado","5 po","2 kg"],["Cristal","10 po","0,5 kg"],["Orbe","20 po","1,5 kg"],["Varinha","10 po","0,5 kg"]],g);
  add("aventura","Foco druídico",[["Cajado de madeira","5 po","2 kg"],["Ramo de visco","1 po","–"],["Totem","1 po","–"],["Varinha de teixo","10 po","0,5 kg"]],g);
  add("aventura","Símbolo sagrado (foco do paladino: segurado, usado à vista ou no escudo)",[["Amuleto","5 po","0,5 kg"],["Emblema","5 po","–"],["Relicário","5 po","1 kg"]],g);
  // ---- Pacotes
  add("pacotes","",[
    ["Pacote de artista","40 po","–","Mochila, saco de dormir, 2 fantasias, 5 velas, 5 dias de rações, cantil e kit de disfarce."],
    ["Pacote de assaltante","16 po","–","Mochila, 1.000 esferas de metal, 3 m de linha, sino, 5 velas, pé de cabra, martelo, 10 pítons, lanterna coberta, 2 frascos de óleo, 5 dias de rações, caixa de fogo, cantil e 15 m de corda de cânhamo."],
    ["Pacote de aventureiro","12 po","–","Mochila, pé de cabra, martelo, 10 pítons, 10 tochas, caixa de fogo, 10 dias de rações, cantil e 15 m de corda de cânhamo."],
    ["Pacote de diplomata","39 po","–","Baú, 2 porta-mapas, roupas finas, tinta, caneta tinteiro, lâmpada, 2 frascos de óleo, 5 folhas de papel, perfume, parafina e sabão."],
    ["Pacote de estudioso","40 po","–","Mochila, livro de estudo, tinta, caneta tinteiro, 10 folhas de pergaminho, saquinho de areia e pequena faca."],
    ["Pacote de explorador","10 po","–","Mochila, saco de dormir, kit de refeição, caixa de fogo, 10 tochas, 10 dias de rações, cantil e 15 m de corda de cânhamo."],
    ["Pacote de sacerdote","19 po","–","Mochila, cobertor, 10 velas, caixa de fogo, caixa de esmolas, 2 blocos de incenso, incensário, vestes, 2 dias de rações e cantil."]],g);
  // ---- Ferramentas
  add("ferramentas","Ferramentas de artesão",[["Ferramentas de carpinteiro","8 po","3 kg"],["Ferramentas de cartógrafo","15 po","3 kg"],["Ferramentas de costureiro","1 po","2,5 kg"],
    ["Ferramentas de coureiro","5 po","2,5 kg"],["Ferramentas de entalhador","1 po","2,5 kg"],["Ferramentas de ferreiro","20 po","4 kg"],["Ferramentas de funileiro","50 po","5 kg"],
    ["Ferramentas de joalheiro","25 po","1 kg"],["Ferramentas de oleiro","10 po","1,5 kg"],["Ferramentas de pedreiro","10 po","4 kg"],["Ferramentas de pintor","10 po","2,5 kg"],
    ["Ferramentas de sapateiro","5 po","2,5 kg"],["Ferramentas de vidreiro","30 po","2,5 kg"],["Suprimentos de alquimista","50 po","4 kg"],["Suprimentos de cervejeiro","20 po","4,5 kg"],
    ["Suprimentos de caligrafia","10 po","2,5 kg"],["Utensílios de cozinheiro","1 po","4 kg"]],g);
  add("ferramentas","Outras ferramentas",[
    ["Ferramentas de navegação","25 po","1 kg","Traçar rotas no mar; proficiência soma em testes para não se perder no mar."],
    ["Ferramentas de ladrão","25 po","0,5 kg","Proficiência soma em testes para desarmar armadilhas e abrir fechaduras."],
    ["Kit de disfarce","25 po","1,5 kg","Proficiência soma em testes para criar disfarces."],["Kit de falsificação","15 po","2,5 kg","Proficiência soma em testes para falsificar documentos."],
    ["Kit de herbalismo","5 po","1,5 kg","Proficiência soma em testes para identificar ou aplicar ervas; necessário para criar antídotos e poções de cura."],
    ["Kit de venenos","50 po","1 kg","Proficiência soma em testes para criar ou usar venenos."]],g);
  add("ferramentas","Instrumentos musicais",[["Alaúde","35 po","1 kg"],["Flauta","2 po","0,5 kg"],["Flauta de pã","12 po","1 kg"],["Gaita de foles","30 po","3 kg"],["Lira","30 po","1 kg"],
    ["Oboé","2 po","0,5 kg"],["Tambor","6 po","1,5 kg"],["Trombeta","3 po","1 kg"],["Violino","30 po","3 kg"],["Xilofone","25 po","5 kg"]],g);
  add("ferramentas","Kits de jogo",[["Baralho de cartas","5 pp","–"],["Conjunto de dados","1 pp","–"],["Jogo dos três dragões","5 po","–"],["Xadrez do dragão","1 po","0,25 kg"]],g);
  // ---- Montarias: nome, preço, deslocamento, carga
  add("montarias","",[["Burro ou mula","8 po","12 m","210 kg"],["Camelo","50 po","15 m","240 kg"],["Cavalo de guerra","400 po","18 m","270 kg"],["Cavalo de montaria","75 po","18 m","220 kg"],
    ["Cavalo pesado","50 po","12 m","270 kg"],["Elefante","200 po","12 m","660 kg"],["Mastim","25 po","12 m","100 kg"],["Pônei","30 po","12 m","115 kg"]],
    a=>({n:a[0],p:a[1],w:"–",d:`Deslocamento ${a[2]} · Carga ${a[3]}`}));
  add("arreios","",[["Alforje","4 po","4 kg"],["Armadura de montaria","4× o preço","2× o peso","Qualquer armadura da tabela, feita para a montaria."],
    ["Biga","250 po","50 kg"],["Carroça","15 po","100 kg"],["Carruagem","100 po","300 kg"],["Estábulo (por dia)","5 pp","–"],["Freio e rédea","2 po","0,5 kg"],
    ["Ração animal (1 dia)","5 pc","5 kg"],["Trenó","20 po","150 kg"]],g);
  add("arreios","Selas",[["Sela compacta","5 po","7,5 kg"],["Sela exótica","60 po","20 kg","Necessária para montarias aquáticas ou voadoras."],
    ["Sela militar","20 po","15 kg","Vantagem em testes para se manter montado."],["Sela de viagem","10 po","12,5 kg"]],g);
  add("aquaticos","",[["Barco de quilha","3.000 po","1,5 km/h"],["Barco a remo","50 po","2 km/h"],["Dracar","10.000 po","5 km/h"],["Galera","30.000 po","6,5 km/h"],
    ["Navio de guerra","25.000 po","4 km/h"],["Veleiro","10.000 po","3 km/h"]],a=>({n:a[0],p:a[1],w:"–",d:`Velocidade ${a[2]}`}));
  add("escambo","",[["Trigo (0,5 kg)","1 pc"],["Farinha (0,5 kg) ou uma galinha","2 pc"],["Sal (0,5 kg)","5 pc"],["Ferro (0,5 kg) ou 1 m² de lona","1 pp"],
    ["Cobre (0,5 kg) ou 1 m² de algodão","5 pp"],["Gengibre (0,5 kg) ou uma cabra","1 po"],["Canela ou pimenta (0,5 kg), ou uma ovelha","2 po"],["Cravos (0,5 kg) ou um porco","3 po"],
    ["Prata (0,5 kg) ou 1 m² de linho","5 po"],["1 m² de seda ou uma vaca","10 po"],["Açafrão (0,5 kg) ou um boi","15 po"],["Ouro (0,5 kg)","50 po"],["Platina (0,5 kg)","500 po"]],a=>({n:a[0],p:a[1],w:"–",trade:true}));
  add("estilo","Preço por dia",[["Miserável","–"],["Esquálido","1 pp"],["Pobre","2 pp"],["Modesto","1 po"],["Confortável","2 po"],["Rico","4 po"],["Aristocrático","10 po no mínimo"]],a=>({n:a[0],p:a[1],w:"–",service:true}));
  add("comida","Acomodação em estalagem (por dia)",[["Esquálida","7 pc"],["Pobre","1 pp"],["Modesta","5 pp"],["Confortável","8 pp"],["Rica","2 po"],["Aristocrática","4 po"]],a=>({n:"Estalagem "+a[0].toLowerCase(),p:a[1],w:"–",service:true}));
  add("comida","Refeição (por dia)",[["Esquálida","3 pc"],["Pobre","6 pc"],["Modesta","3 pp"],["Confortável","5 pp"],["Rica","8 pp"],["Aristocrática","2 po"]],a=>({n:"Refeição "+a[0].toLowerCase(),p:a[1],w:"–",service:true}));
  add("comida","Comida e bebida",[["Banquete (por pessoa)","10 po"],["Carne (pedaço)","3 pp"],["Cerveja (galão)","2 pp"],["Cerveja (caneca)","4 pc"],["Pão (pedaço)","2 pc"],
    ["Queijo (pedaço)","1 pp"],["Vinho comum (jarra)","2 pp"],["Vinho fino (garrafa)","10 po"]],a=>({n:a[0],p:a[1],w:"–"}));
  add("servicos","",[["Condutor dentro da cidade","1 pc"],["Condutor entre cidades","2 pc por km"],["Mensageiro","1 pc por km"],["Passagem de navio","6 pc por km"],["Pedágio","1 pc"],
    ["Serviçal destreinado","2 pp por dia"],["Serviçal treinado","2 po por dia"],["Conjuração de magia de 1º ou 2º nível","10 a 50 po + componentes"]],a=>({n:a[0],p:a[1],w:"–",service:true}));
  return L;
})();

const IT={q:"",cat:"todos"};
function wnum(w){ const m=String(w||"").match(/([\d.,]+)\s*kg/); return m?parseFloat(m[1].replace(".","").replace(",",".").replace(/^(\d+)$/,"$1")):0; }
function addItem(idx,btn){
  const it=ITEMS[idx]; S.inv=S.inv||[];
  const f=S.inv.find(x=>x.i===idx); if(f) f.q++; else S.inv.push({i:idx,q:1});
  save(); toast(`${it.n} adicionado a ${S.name||"Ragnar"}`);
  if(btn){ btn.classList.add("done"); btn.textContent="✓"; setTimeout(()=>{btn.classList.remove("done");btn.textContent="+";},900); }
}
function invQty(idx,d){ const f=S.inv.find(x=>x.i===idx); if(!f) return; f.q+=d; if(f.q<=0) S.inv=S.inv.filter(x=>x.i!==idx); save(); renderAll(); }
const nrm=t=>String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/-/g," ").toLowerCase().trim();
function invItems(){ return (S.inv||[]).filter(x=>ITEMS[x.i]); }
function isArmor(it){ return it.c==="armaduras" && it.n!=="Escudo"; }
function isShield(it){ return it.c==="armaduras" && it.n==="Escudo"; }
function parseArmor(it){ const d=it.d||"", sg=it.s||"";
  return {base:+((d.match(/CA \+?(\d+)/)||[])[1]||10), kind:/leve/.test(sg)?"leve":/média/.test(sg)?"media":"pesada", str:+((d.match(/Força (\d+)/)||[])[1]||0)}; }
function parseWeapon(it){ const d=it.d||""; const m=d.match(/^(\d+d\d+|\d+) (\S+)/); const props=d.split(" · ")[1]||"";
  return {n:it.n,d:m?m[1]:"1",t:m?m[2]:"",v:(props.match(/Versátil \((\d+d\d+)\)/i)||[])[1],two:/duas mãos/i.test(props),fin:/Acuidade/i.test(props),
    reach:/alcance/i.test(props),thrown:(props.match(/[Aa]rremesso \(([^)]+)\)/)||[])[1],ammo:(props.match(/Munição \(([^)]+)\)/)||[])[1],ranged:/distância/.test(it.s||"")}; }
function wornArmor(){ const x=invItems().find(x=>x.e&&isArmor(ITEMS[x.i])); return x?{x,it:ITEMS[x.i],a:parseArmor(ITEMS[x.i])}:null; }
function shieldOn(){ return invItems().find(x=>x.e&&isShield(ITEMS[x.i])); }
function invWeapons(){ return invItems().filter(x=>ITEMS[x.i].c==="armas").map(x=>Object.assign(parseWeapon(ITEMS[x.i]),{idx:x.i,q:x.q,m:x.m||0})); }
function toggleEquip(idx){ const x=S.inv.find(y=>y.i===idx); if(!x) return; const it=ITEMS[idx];
  if(!x.e && isArmor(it)) S.inv.forEach(y=>{ if(ITEMS[y.i]&&isArmor(ITEMS[y.i])) y.e=false; });
  x.e=!x.e; save(); renderAll(); }
function setMagic(idx,v){ const x=S.inv.find(y=>y.i===idx); if(x){ x.m=Math.max(0,Math.min(3,+v||0)); save(); renderAll(); } }
function seedInv(){
  if(S.invSeeded) return; S.inv=S.inv||[];
  const find=n=>ITEMS.findIndex(i=>nrm(i.n)===nrm(n));
  const put=(n,q,e,m)=>{ const i=find(n); if(i<0) return; let x=S.inv.find(y=>y.i===i); if(!x){ x={i,q:0}; S.inv.push(x); } x.q=Math.max(x.q,q); if(e) x.e=true; if(m) x.m=m; };
  if(S.armor && S.armor!=="nenhuma" && ARMORS[S.armor]) put(ARMORS[S.armor][0],1,true);
  if(S.shield) put("Escudo",1,true);
  const wn=k=>{ const w=WEAPONS[k]; if(!w||!w.d) return null; return k==="montante"?"Espada grande":w.n; };
  if(wn(S.w1)) put(wn(S.w1),1,false,+S.w1m||0);
  if(wn(S.w2)) put(wn(S.w2),S.w2==="azagaia"?5:1,false);
  S.invSeeded=true; save();
}
function renderInv(){
  const el=$("s_inv"); if(!el) return;
  const inv=(S.inv||[]).filter(x=>ITEMS[x.i]);
  if(!inv.length){ el.innerHTML=`<div class="small">Inventário vazio. Adicione itens pelo menu Itens (botão +).</div>`; return; }
  const tot=inv.reduce((t,x)=>t+wnum(ITEMS[x.i].w)*x.q,0);
  const cp=acParts();
  const eq=(x,it)=>isArmor(it)?`<button class="${x.e?'primary':''}" onclick="toggleEquip(${x.i})">${x.e?"Vestida":"Vestir"}</button>`:isShield(it)?`<button class="${x.e?'primary':''}" onclick="toggleEquip(${x.i})">${x.e?"Empunhado":"Empunhar"}</button>`:"";
  const mg=(x,it)=>(it.c==="armas"||it.c==="armaduras")?`<label class="small" title="Bônus mágico (+1 a +3)" style="white-space:nowrap">mág. +<input type="number" min="0" max="3" value="${x.m||0}" style="width:38px;text-align:center" onchange="setMagic(${x.i},this.value)"></label>`:"";
  el.innerHTML=`<div class="small" style="margin-bottom:4px"><b>CA ${cp.v}</b> = ${cp.parts.join(" + ")}</div>`+inv.map(x=>{ const it=ITEMS[x.i]; return `<div class="ir"><span class="nm">${it.n}${it.c==="armas"?' <span class="tag">arma</span>':""}</span>${eq(x,it)}${mg(x,it)}<span class="small">${it.w&&it.w!=="–"?it.w:""}</span><button onclick="invQty(${x.i},-1)">−</button><span class="q">${x.q}</span><button onclick="invQty(${x.i},1)">+</button></div>`; }).join("")
    +`<div class="tot"><span>${inv.reduce((t,x)=>t+x.q,0)} itens</span><span>Peso: ${String(Math.round(tot*100)/100).replace(".",",")} kg</span></div>`;
}
function renderItems(){
  $("it_cats").innerHTML=[["todos","Todos"],...ITEM_CATS].map(([k,n])=>`<button class="${IT.cat===k?'on':''}" onclick="IT.cat='${k}';renderItems()" style="border-radius:14px">${n}</button>`).join("");
  const q=IT.q.trim().toLowerCase();
  const norm=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const nq=norm(q);
  const list=ITEMS.filter(i=>(IT.cat==="todos"||i.c===IT.cat)&&(!nq||norm(i.n+" "+(i.d||"")+" "+(i.note||"")+" "+(i.s||"")).includes(nq)));
  $("it_count").textContent=`${list.length} itens`;
  let h="";
  ITEM_CATS.forEach(([k,name])=>{
    const g=list.filter(i=>i.c===k); if(!g.length) return;
    h+=`<div class="itgrp"><h3>${name}</h3><div class="ithead"><span>Item</span><span>Preço</span><span>Peso</span><span>Detalhes</span><span></span></div>`;
    let last=null;
    g.forEach(i=>{
      if(i.s && i.s!==last){ h+=`<h4>${i.s}</h4>`; } last=i.s;
      h+=`<div class="itrow"><span class="n">${i.n}</span><span class="p">${i.p||"–"}</span><span class="w">${i.w||"–"}</span><span class="d">${i.d||""}${i.note?`<small>${i.note}</small>`:""}</span>${(i.service||i.trade)?"<span></span>":`<button class="addit" title="Adicionar a ${S.name||"Ragnar"}" onclick="addItem(${ITEMS.indexOf(i)},this)">+</button>`}</div>`;
    });
    h+="</div>";
  });
  $("it_list").innerHTML=h||`<p class="small">Nenhum item encontrado.</p>`;
}


/* Magias do Livro do Jogador: [nome, nível, escola, ritual, tempo, alcance, componentes, duração, página, classes]
   classes: B bardo, W bruxo, C clérigo, D druida, F feiticeiro, M mago, P paladino, R patrulheiro */
const PHB_SPELLS = [["Acalmar Emoções",2,"encantamento",0,"1 ação","18 metros","V, S","Concentração, até 1 minuto",214,"BC"],["Adivinhação",4,"adivinhação",1,"1 ação","Pessoal","V, S, M (incenso e uma oferenda apropriada para sacrifício à sua religião, juntos valendo, no mínimo, 25 po, consumidos pela magia)","Instantânea",214,"C"],["Ajuda",2,"abjuração",0,"1 ação","9 metros","V, S, M (uma pequena fita de tecido branco)","8 horas",214,"CP"],["Alarme",1,"abjuração",1,"1 minuto","9 metros","V, S, M (um pequeno sino e um pequeno fio de prata)","8 horas",215,"MR"],["Aliado Planar",6,"conjuração",0,"10 minutos","18 metros","V, S","Instantânea",215,"C"],["Aljava Veloz",5,"transmutação",0,"1 ação bônus","Toque","V, S, M (uma aljava contendo, pelo menos, uma munição)","Concentração, até 1 minuto",215,"R"],["Alterar Forma",9,"transmutação",0,"1 ação","Pessoal","V, S, M (uma argola de jade valendo, no mínimo, 1.500 po, que você deve colocar na sua cabeça antes de conjurar a magia)","Concentração, até 1 hora",215,"DM"],["Alterar-Se",2,"transmutação",0,"1 ação","Pessoal","V, S","Concentração, até 1 hora",216,"FM"],["Amizade",0,"encantamento",0,"1 ação","Pessoal","S, M (uma pequena quantidade de maquiagem aplicada ao rosto durante a conjuração da magia)","Concentração, até 1 minuto",216,"BWFM"],["Amizade Animal",1,"encantamento",0,"1 ação","9 metros","V, S, M (um punhado de comida)","24 horas",216,"BDR"],["Ampliar Plantas",3,"transmutação",0,"1 ação ou 8 horas","45 metros","V, S","Instantânea",216,"BDR"],["Âncora Planar",5,"abjuração",0,"1 hora","18 metros","V, S, M (uma joia valendo, no mínimo, 1.000 po, consumida pela magia)","24 horas",216,"BCDM"],["Andar na Água",3,"transmutação",1,"1 ação","9 metros","V, S, M (uma rolha)","1 hora",217,"CDFR"],["Animar Mortos",3,"necromancia",0,"1 minuto","3 metros","V, S, M (uma gota de sangue, um pedaço de carne e uma punhado de pó de osso)","Instantânea",217,"CM"],["Animar Objetos",5,"transmutação",0,"1 ação","36 metros","V, S","Concentração, até 1 minuto",217,"BFM"],["Antipatia/Simpatia",8,"encantamento",0,"1 hora","18 metros","V, S, M (ou um pedaço de alume embebido em vinagre para o efeito de antipatia, ou uma gota de mel para o efeito de simpatia)","10 dias",218,"DM"],["Aprimorar Habilidade",2,"transmutação",0,"1 ação","Toque","V, S, M (pelo ou penas de uma besta)","Concentração, até 1 hora",218,"BCDF"],["Aprisionamento",9,"abjuração",0,"1 minuto","9 metros","V, S, M (um pergaminho de representação ou uma estatueta esculpida para se parecer com o alvo e um componente especial, que varia de acordo com a versão da magia que você escolher, valendo, no mínimo, 500 po por Dado de Vida)","Até ser dissipada",218,"WM"],["Arca Secreta de Leomund",4,"conjuração",0,"1 ação","Toque","V, S, M (um baú requintado, de 90 cm por 60 cm por 60 cm, construído com materiais raros valendo, no mínimo, 5.000 po e uma réplica Miúda feita do mesmo material valendo, no mínimo, 50 po)","Instantânea",219,"M"],["Área Escorregadia",1,"conjuração",0,"1 ação","18 metros","V, S, M (um pouco de pele de porco ou manteiga)","1 minuto",219,"M"],["Arma Elemental",3,"transmutação",0,"1 ação","Toque","V, S","Concentração, até 1 hora",219,"P"],["Arma Espiritual",2,"evocação",0,"1 ação bônus","18 metros","V, S","1 minuto",219,"C"],["Arma Mágica",2,"transmutação",0,"1 ação bônus","Toque","V, S","Concentração, até 1 hora",219,"MP"],["Armadura Arcana",1,"abjuração",0,"1 ação","Toque","V, S, M (um pedaço de couro curado)","8 horas",220,"FM"],["Armadura de Agathys",1,"abjuração",0,"1 ação","Pessoal","V, S, M (um copo de água)","1 hora",220,"W"],["Arrombar",2,"transmutação",0,"1 ação","18 metros","V","Instantânea",220,"BFM"],["Assassino Fantasmagórico",4,"ilusão",0,"1 ação","36 metros","V, S","Concentração, até 1 minuto",220,"M"],["Ataque Certeiro",0,"adivinhação",0,"1 ação","9 metros","S","Concentração, até 1 rodada",220,"BWFM"],["Ataque Visual",6,"necromancia",0,"1 ação","Pessoal","V, S","Concentração, até 1 minuto",220,"BWFM"],["Augúrio",2,"adivinhação",1,"1 minuto","Pessoal","V, S, M (varetas, ossos ou objetos similarmente marcados valendo, no mínimo, 25 po)","Instantânea",220,"C"],["Aumentar/Reduzir",2,"transmutação",0,"1 ação","9 metros","V, S, M (um pouco de pó de ferro)","Concentração, até 1 minuto",221,"FM"],["Aura de Pureza",4,"abjuração",0,"1 ação","Pessoal (9 metros de raio)","V","Concentração, até 10 minutos",221,"P"],["Aura de Vida",4,"abjuração",0,"1 ação","Pessoal (9 metros de raio)","V","Concentração, até 10 minutos",221,"P"],["Aura de Vitalidade",3,"evocação",0,"1 ação","Pessoal (9 metros de raio)","V","Concentração, até 1 minuto",221,"P"],["Aura Mágica de Nystul",2,"ilusão",0,"1 ação","Toque","V, S, M (um pequeno quadrado de seda)","24 horas",221,"M"],["Aura Sagrada",8,"abjuração",0,"1 ação","Pessoal","V, S, M (um minúsculo relicário valendo, no mínimo, 1.000 po, contendo uma relíquia sagrada, como um pedaço de tecido do robe de um santo ou um pedaço de pergaminho de um texto religioso)","Concentração, até 1 minuto",222,"C"],["Auxílio Divino",1,"evocação",0,"1 ação bônus","Pessoal","V, S","Concentração, até 1 minuto",222,"P"],["Banimento",4,"abjuração",0,"1 ação","9 metros","V, S, M (um item desagradável ao alvo)","Concentração, até 1 minuto",222,"WCFMP"],["Banquete de Heróis",6,"conjuração",0,"10 minutos","9 metros","V, S, M (uma tigela encrustada de gemas valendo, no mínimo, 1.000 po, que é consumida pela magia)","Instantânea",222,"CD"],["Barreira de Lâminas",6,"evocação",0,"1 ação","24 metros","V, S","Concentração, até 10 minutos",222,"C"],["Bênção",1,"encantamento",0,"1 ação","9 metros","V, S, M (um borrifo de água benta)","Concentração, até 1 minuto",222,"CP"],["Boca Encantada",2,"ilusão",1,"1 minuto","9 metros","V, S, M (um pedaço de favo de mel e pó de jade valendo, no mínimo, 10 po, consumidos pela magia)","Até ser dissipada",222,"BM"],["Bola de Fogo",3,"evocação",0,"1 ação","45 metros","V, S, M (uma minúscula bola de guano de morcego e enxofre)","Instantânea",223,"FM"],["Bola de Fogo Controlável",7,"evocação",0,"1 ação","45 metros","V, S, M (uma minúscula bola de guano de morcego e enxofre)","Concentração, até 1 minuto",223,"FM"],["Bom Fruto",1,"transmutação",0,"1 ação","Toque","V, S, M (um raminho de visco)","Instantânea",223,"DR"],["Bordão Místico",0,"transmutação",0,"1 ação bônus","Toque","V, S, M (visco, uma folha de trevo e uma clava ou bordão)","1 minuto",223,"D"],["Braços de Hadar",1,"conjuração",0,"1 ação","Pessoal (3 metros de raio)","V, S","Instantânea",223,"W"],["Bruxaria",1,"encantamento",0,"1 ação bônus","18 metros","V, S, M (o olho petrificado de um tritão)","Concentração, até 1 hora",224,"W"],["Caminhar em Árvores",5,"conjuração",0,"1 ação","Pessoal","V, S","Concentração, até 1 minuto",224,"DR"],["Caminhar no Vento",6,"transmutação",0,"1 minuto","9 metros","V, S, M (fogo e água benta)","8 horas",224,"D"],["Campo Antimagia",8,"abjuração",0,"1 ação","Pessoal (3 metros de raio)","V, S, M (um punhado de pó de ferro ou limalhas de ferro)","Concentração, até 1 hora",225,"CM"],["Cão Fiel de Mordenkainen",4,"conjuração",0,"1 ação","9 metros","V, S, M (um minúsculo apito de prata, um pedaço de osso e um fio)","8 horas",225,"M"],["Carne para Pedra",6,"transmutação",0,"1 ação","18 metros","V, S, M (uma pitada de cal, água e terra)","Concentração, até 1 minuto",225,"WM"],["Cativar",2,"encantamento",0,"1 ação","18 metros","V, S","1 minuto",225,"BW"],["Cegueira/Surdez",2,"necromancia",0,"1 ação","9 metros","V","1 minuto",226,"BCFM"],["Chama Contínua",2,"evocação",0,"1 ação","Toque","V, S, M (pó de rubi no valor de 50 po, consumido pela magia)","Até ser dissipada",226,"CM"],["Chama Sagrada",0,"evocação",0,"1 ação","18 metros","V, S","Instantânea",226,"C"],["Chicote de Espinhos",0,"transmutação",0,"1 ação","9 metros","V, S, M (um muda de uma planta com espinhos)","Instantânea",226,"D"],["Chuva de Meteoros",9,"evocação",0,"1 ação","1,5 quilômetro","V, S","Instantânea",226,"FM"],["Círculo da Morte",6,"necromancia",0,"1 ação","45 metros","V, S, M (o pó de uma pérola negra esmagada valendo, no mínimo, 500 po)","Instantânea",226,"WFM"],["Círculo de Poder",5,"abjuração",0,"1 ação","Pessoal (9 metros de raio)","V","Concentração, até 10 minutos",226,"P"],["Círculo de Teletransporte",5,"conjuração",0,"1 minuto","3 metros","V, M (giz e tintas raros infundidos com pedras preciosas no valor de 50 po, consumidos pela magia)","1 rodada",226,"BFM"],["Círculo Mágico",3,"abjuração",0,"1 minuto","3 metros","V, S, M (água benta ou pó de prata e ferro valendo, no mínimo, 100 po, consumidos pela magia)","1 hora",227,"WCMP"],["Clarividência",3,"adivinhação",0,"10 minutos","1,5 quilômetro","V, S, M (um foco valendo, no mínimo, 100 po, também um chifre cravejado de joias para ouvir ou um olho de vidro para ver)","Concentração, até 10 minutos",227,"BCFM"],["Clone",8,"necromancia",0,"1 hora","Toque","V, S, M (um diamante valendo, no mínimo, 1.000 po e, no mínimo 3 centímetros cúbicos de carne da criatura que será clonada, consumida pela magia, e um receptáculo valendo, no mínimo, 2.000 po que tenha uma tampa selada e seja grande o suficiente para comportar uma criatura Média, como uma urna enorme, um caixão, um cisto cheio de lama no solo ou um recipiente de cristal cheio de água salgada)","Instantânea",227,"M"],["Coluna de Chamas",5,"evocação",0,"1 ação","18 metros","V, S, M (uma pitada de enxofre)","Instantânea",227,"C"],["Comando",1,"encantamento",0,"1 ação","18 metros","V","1 rodada",228,"CP"],["Compreender Idiomas",1,"adivinhação",1,"1 ação","Pessoal","V, S, M (um pitada de fuligem e sal)","1 hora",228,"BWFM"],["Compulsão",4,"encantamento",0,"1 ação","9 metros","V, S","Concentração, até 1 minuto",228,"B"],["Comunhão",5,"adivinhação",1,"1 minuto","Pessoal","V, S, M (incenso e um frasco de água benta ou profana)","1 minuto",228,"C"],["Comunhão com a Natureza",5,"adivinhação",1,"1 minuto","Pessoal","V, S","Instantânea",228,"DR"],["Cone de Frio",5,"evocação",0,"1 ação","Pessoal (cone de 18 metros)","V, S, M (um pequeno cristal ou cone de vidro)","Instantânea",228,"FM"],["Confusão",4,"encantamento",0,"1 ação","27 metros","V, S, M (três cascas de noz)","Concentração, até 1 minuto",229,"BDFM"],["Conhecimento Lendário",5,"adivinhação",0,"10 minutos","Pessoal","V, S, M (incenso valendo, no mínimo, 250 po, consumido pela magia e quatro tiras de marfim valendo, no mínimo, 50 po cada)","Instantânea",229,"BCM"],["Conjurar Animais",3,"conjuração",0,"1 ação","18 metros","V, S","Concentração, até 1 hora",229,"DR"],["Conjurar Celestial",7,"conjuração",0,"1 minuto","27 metros","V, S","Concentração, até 1 hora",229,"C"],["Conjurar Elementais Menores",4,"conjuração",0,"1 minuto","27 metros","V, S","Concentração, até 1 hora",230,"DM"],["Conjurar Elemental",5,"conjuração",0,"1 minuto","27 metros","V, S, M (incenso aceso para ar, argila mole para terra, enxofre e fósforo para fogo ou água e areia para água)","Concentração, até 1 hora",230,"DM"],["Conjurar Fada",6,"conjuração",0,"1 minuto","27 metros","V, S","Concentração, até 1 hora",230,"WD"],["Conjurar Rajada",3,"conjuração",0,"1 ação","Pessoal (cone de 18 metros)","V, S, M (uma munição ou arma de arremesso)","Instantânea",230,"R"],["Conjurar Saraivada",5,"conjuração",0,"1 ação","45 metros","V, S, M (uma munição ou arma de arremesso)","Instantânea",230,"R"],["Conjurar Seres da Floresta",4,"conjuração",0,"1 ação","18 metros","V, S, M (um fruto sagrado por criatura invocada)","Concentração, até 1 hora",230,"DR"],["Consagrar",5,"evocação",0,"24 horas","Toque","V, S, M (ervas, óleos e incenso valendo, no mínimo, 1.000 po, consumidos pela magia)","Até ser dissipada",231,"C"],["Consertar",0,"transmutação",0,"1 minuto","Toque","V, S, M (dois ímãs)","Instantânea",231,"BCDFM"],["Constrição",1,"conjuração",0,"1 ação","27 metros","V, S","Concentração, até 1 minuto",231,"D"],["Contato Extraplanar",5,"adivinhação",1,"1 minuto","Pessoal","V","1 minuto",231,"WM"],["Contingência",6,"evocação",0,"10 minutos","Pessoal","V, S, M (uma estátua sua esculpida em marfim e decorada com gemas valendo, no mínimo, 1.500 po)","10 dias",232,"M"],["Contramágica",3,"abjuração",0,"1 reação, que você realiza quando vê uma criatura a até 18 metros conjurando uma magia","18 metros","S","Instantânea",232,"WFM"],["Controlar a Água",4,"transmutação",0,"1 ação","90 metros","V, S, M (uma gota de água e uma pitada de poeira)","Concentração, até 10 minutos",232,"CDM"],["Controlar o Clima",8,"transmutação",0,"10 minutos","Pessoal (7,5 quilômetros de raio)","V, S, M (incenso aceso e pedaços de terra e madeira misturados em água)","Concentração, até 8 horas",233,"CDM"],["Convocar Familiar",1,"conjuração",1,"1 hora","3 metros","V, S, M (carvão, incenso e ervas no valor de 10 po, que devem ser consumidos pelo fogo em um braseiro de bronze)","Instantânea",233,"M"],["Convocar Montaria",2,"conjuração",0,"10 minutos","9 metros","V, S","Instantânea",233,"P"],["Convocar Relâmpagos",3,"conjuração",0,"1 ação","36 metros","V, S","Concentração, até 10 minutos",234,"D"],["Cordão de Flechas",2,"transmutação",0,"1 ação","1,5 metro","V, S, M (quatro ou mais flechas ou virotes)","8 horas",234,"R"],["Coroa da Loucura",2,"encantamento",0,"1 ação","36 metros","V, S","Concentração, até 1 minuto",234,"BWFM"],["Corrente de Relâmpagos",6,"evocação",0,"1 ação","45 metros","V, S, M (um pouco de pelo; um pedaço de âmbar, vidro ou um bastão de cristal; e três pinos de prata)","Instantânea",234,"FM"],["Crescer Espinhos",2,"transmutação",0,"1 ação","45 metros","V, S, M (sete espinhos afiados ou sete gravetos, todos com uma ponta afiada)","Concentração, até 10 minutos",234,"DR"],["Criação",5,"ilusão",0,"1 minuto","9 metros","V, S, M (um pequeno pedaço de material do mesmo tipo do item que você planeja criar)","Especial",234,"FM"],["Criar Alimentos",3,"conjuração",0,"1 ação","9 metros","V, S","Instantânea",235,"CP"],["Criar Chamas",0,"conjuração",0,"1 ação","Pessoal","V, S","10 minutos",235,"D"],["Criar Mortos-Vivos",6,"necromancia",0,"1 minuto","3 metros","V, S, M (um pote de barro cheio de terra de sepultura, um pote de barro cheio de água salobra, e uma ônix negra no valor de 150 po, para cada corpo)","Instantânea",235,"WCM"],["Criar ou Destruir Água",1,"transmutação",0,"1 ação","9 metros","V, S, M (uma gota de água se estiver criando ou alguns grãos de areia se estiver destruindo)","Instantânea",235,"CD"],["Criar Passagem",5,"transmutação",0,"1 ação","9 metros","V, S, M (algumas sementes de gergelim)","1 hora",235,"M"],["Cúpula Antivida",5,"abjuração",0,"1 ação","Pessoal (3 metros de raio)","V, S","Concentração, até 1 hora",236,"D"],["Cura Completa",6,"evocação",0,"1 ação","18 metros","V, S","Instantânea",236,"CD"],["Cura Completa em Massa",9,"evocação",0,"1 ação","18 metros","V, S","Instantânea",236,"C"],["Curar Ferimentos",1,"evocação",0,"1 ação","Toque","V, S","Instantânea",236,"BCDPR"],["Curar Ferimentos em Massa",5,"evocação",0,"1 ação","18 metros","V, S","Instantânea",236,"BCD"],["Dança Irresistível de Otto",6,"encantamento",0,"1 ação","9 metros","V","Concentração, até 1 minuto",236,"BM"],["Dedo da Morte",7,"necromancia",0,"1 ação","18 metros","V, S","Instantânea",237,"WFM"],["Desejo",9,"conjuração",0,"1 ação","Pessoal","V","Instantânea",237,"FM"],["Desintegrar",6,"transmutação",0,"1 ação","18 metros","V, S, M (um ímã e uma pitada de poeira)","Instantânea",237,"FM"],["Despedaçar",2,"evocação",0,"1 ação","18 metros","V, S, M (uma lasca de mica)","Instantânea",237,"BWFM"],["Despertar",5,"transmutação",0,"8 horas","Toque","V, S, M (uma ágata valendo, no mínimo, 1.000 po que será consumida pela magia)","Instantânea",238,"BD"],["Despistar",5,"ilusão",0,"1 ação","Pessoal","S","Concentração, até 1 hora",238,"BM"],["Destruição Banidora",5,"abjuração",0,"1 ação bônus","Pessoal","V","Concentração, até 1 minuto",238,"P"],["Destruição Cegante",3,"evocação",0,"1 ação bônus","Pessoal","V","Concentração, até 1 minuto",238,"P"],["Destruição Colérica",1,"evocação",0,"1 ação bônus","Pessoal","V","Concentração, até 1 minuto",238,"P"],["Destruição Estonteante",4,"evocação",0,"1 ação bônus","Pessoal","V","Concentração, até 1 minuto",238,"P"],["Destruição Lancinante",1,"evocação",0,"1 ação bônus","Pessoal","V","Concentração, até 1 minuto",238,"P"],["Destruição Trovejante",1,"evocação",0,"1 ação bônus","Pessoal","V","Concentração, até 1 minuto",239,"P"],["Detectar Magia",1,"adivinhação",1,"1 ação","Pessoal","V, S","Concentração, até 10 minutos",239,"BCDFMPR"],["Detectar o Bem e Mal",1,"adivinhação",0,"1 ação","Pessoal","V, S","Concentração, até 10 minutos",239,"CP"],["Detectar Pensamentos",2,"adivinhação",0,"1 ação","Pessoal","V, S, M (um pedaço de cobre)","Concentração, até 1 minuto",239,"BFM"],["Detectar Veneno e Doença",1,"adivinhação",1,"1 ação","Pessoal","V, S, M (uma folha de teixo)","Concentração, até 10 minutos",239,"CDPR"],["Dificultar Detecção",3,"abjuração",0,"1 ação","Toque","V, S, M (um pouco de pó de diamante valendo 25 po polvilhado sobre o alvo, consumido pela magia)","8 horas",239,"BMR"],["Disco Flutuante de Tenser",1,"conjuração",1,"1 ação","9 metros","V, S, M (uma gota de mercúrio)","1 hora",240,"M"],["Disfarçar-Se",1,"ilusão",0,"1 ação","Pessoal","V, S","1 hora",240,"BFM"],["Dissipar Magia",3,"abjuração",0,"1 ação","36 metros","V, S","Instantânea",240,"BWCDFMP"],["Dissipar o Bem e Mal",5,"abjuração",0,"1 ação","Pessoal","V, S, M (água benta ou pó de prata e ferro)","Concentração, até 1 minuto",240,"CP"],["Doença Plena",6,"necromancia",0,"1 ação","18 metros","V, S","Instantânea",240,"C"],["Dominar Besta",4,"encantamento",0,"1 ação","18 metros","V, S","Concentração, até 1 minuto",240,"DF"],["Dominar Monstro",8,"encantamento",0,"1 ação","18 metros","V, S","Concentração, até 1 hora",241,"BWFM"],["Dominar Pessoa",5,"encantamento",0,"1 ação","18 metros","V, S","Concentração, até 1 minuto",241,"BFM"],["Druidismo",0,"transmutação",0,"1 ação","9 metros","V, S","Instantânea",241,"D"],["Duelo Compelido",1,"encantamento",0,"1 ação bônus","9 metros","V","Concentração, até 1 minuto",241,"P"],["Encarnação Fantasmagórica",9,"ilusão",0,"1 ação","36 metros","V, S","Concentração, até 1 minuto",242,"M"],["Encontrar Armadilhas",2,"adivinhação",0,"1 ação","36 metros","V, S","Instantânea",242,"CDR"],["Encontrar o Caminho",6,"adivinhação",0,"1 minuto","Pessoal","V, S, M (um conjunto de ferramentas de adivinhação – como ossos, bastões de marfim, dentes ou runas esculpidas – no valor de 100 po e um objeto do lugar que você deseja encontrar)","Concentração, até 1 dia",242,"BCD"],["Enfeitiçar Pessoa",1,"encantamento",0,"1 ação","9 metros","V, S","1 hora",242,"BWDFM"],["Enfraquecer Intelecto",8,"encantamento",0,"1 ação","45 metros","V, S, M (um punhado de barro, cristal, vidro ou esferas minerais)","Instantânea",242,"BWDM"],["Enviar Mensagem",3,"evocação",0,"1 ação","Ilimitado","V, S, M (um pequeno e fino pedaço de fio de cobre)","1 rodada",243,"BCM"],["Escrita Ilusória",1,"ilusão",1,"1 minuto","Toque","S, M (uma tinta à base de chumbo valendo, no mínimo, 10 po, que é consumida pela magia)","10 dias",243,"BWM"],["Escudo Arcano",1,"abjuração",0,"1 reação, que você faz quando é atingido por um ataque ou alvo da magia mísseis mágicos","Pessoal","V, S","1 rodada",243,"FM"],["Escudo da Fé",1,"abjuração",0,"1 ação bônus","18 metros","V, S, M (um pequeno pergaminho com alguns textos sagrados escritos nele)","Concentração, até 10 minutos",243,"CP"],["Escudo de Fogo",4,"evocação",0,"1 ação","Pessoal","V, S, M (um pouco de fósforo ou um vagalume)","10 minutos",243,"M"],["Escuridão",2,"evocação",0,"1 ação","18 metros","V, M (pelo de morcego e uma gota de piche ou pedaço de carvão)","Concentração, até 10 minutos",243,"WFM"],["Esfera Congelante de Otiluke",6,"evocação",0,"1 ação","90 metros","V, S, M (uma pequena esfera de cristal)","Instantânea",243,"M"],["Esfera Flamejante",2,"conjuração",0,"1 ação","18 metros","V, S, M (um pouco de seco, uma pitada de enxofre e uma camada de pó de ferro)","Concentração, até 1 minuto",244,"DM"],["Esfera Resiliente de Otiluke",4,"evocação",0,"1 ação","9 metros","V, S, M (uma peça hemisférica de cristal transparente e uma peça hemisférica que combine de goma arábica)","Concentração, até 1 minuto",244,"M"],["Espada de Mordenkainen",7,"evocação",0,"1 ação","18 metros","V, S, M (espada de platina em miniatura com cabo e pomo de cobre e zinco valendo, no mínimo, 250 po)","Concentração, até 1 minuto",245,"BM"],["Espíritos Guardiões",3,"conjuração",0,"1 ação","Pessoal (4,5 metros de raio)","V, S, M (um símbolo sagrado)","Concentração, até 10 minutos",245,"C"],["Espirro Ácido",0,"conjuração",0,"1 ação","18 metros","V, S","Instantânea",245,"FM"],["Esquentar Metal",2,"transmutação",0,"1 ação","18 metros","V, S, M (um pedaço de ferro e uma chama)","Concentração, até 1 minuto",245,"BD"],["Estabilizar",0,"necromancia",0,"1 ação","Toque","V, S","Instantânea",245,"C"],["Explosão Solar",8,"evocação",0,"1 ação","45 metros","V, S, M (fogo e um pedaço de pedra do sol)","Instantânea",245,"DFM"],["Fabricar",4,"transmutação",0,"10 minutos","36 metros","V, S","Instantânea",245,"M"],["Falar com Animais",1,"adivinhação",1,"1 ação","Pessoal","V, S","10 minutos",246,"BDR"],["Falar com os Mortos",3,"necromancia",0,"1 ação","3 metros","V, S, M (incenso aceso)","10 minutos",246,"BC"],["Falar com Plantas",1,"adivinhação",1,"1 ação","Pessoal (9 metros de raio)","V, S","10 minutos",246,"BDR"],["Flecha Ácida de Melf",2,"evocação",0,"1 ação","36 metros","V, S, M (folha de ruibarbo em pó e o estômago de uma víbora)","Instantânea",246,"M"],["Flecha Relampejante",3,"transmutação",0,"1 ação bônus","Pessoal","V, S","Concentração, até 1 minuto",246,"R"],["Fogo das Fadas",1,"evocação",0,"1 ação","18 metros","V","Concentração, até 1 minuto",247,"BD"],["Fome de Hadar",3,"conjuração",0,"1 ação","45 metros","V, S, M (um tentáculo de polvo em conserva)","Concentração, até 1 minuto",247,"W"],["Força Fantasmagórica",2,"ilusão",0,"1 ação","18 metros","V, S, M (um pouco de lã)","Concentração, até 1 minuto",247,"BFM"],["Forjar Morte",3,"necromancia",1,"1 ação","Toque","V, S, M (uma pitada de terra de cemitério)","1 hora",247,"BCDM"],["Forma Etérea",7,"transmutação",0,"1 ação","Pessoal","V, S","até 8 horas",247,"BWCFM"],["Forma Gasosa",3,"transmutação",0,"1 ação","Toque","V, S, M (um pouco de gaze e um pouco de fumaça)","Concentração, até 1 hora",248,"WFM"],["Formas Animais",8,"transmutação",0,"1 ação","9 metros","V, S","Concentração, até 24 horas",248,"D"],["Glifo de Vigilância",3,"abjuração",0,"1 hora","Toque","V, S, M (incenso e pó de diamante valendo, no mínimo, 200 po, consumidos pela magia)","Até ser dissipada ou ativada",248,"BCM"],["Globo de Invulnerabilidade",6,"abjuração",0,"1 ação","Pessoal (3 metros de raio)","V, S, M (uma perola de vidro ou cristal que se despedaça quando a magia termina)","Concentração, até 1 minuto",249,"FM"],["Globos de Luz",0,"evocação",0,"1 ação","36 metros","V, S, M (um pouco de fósforo ou wychwood ou um inseto luminoso)","Concentração, até 1 minuto",249,"BFM"],["Golpe Constritor",1,"conjuração",0,"1 ação bônus","Pessoal","V","Concentração, até 1 minuto",249,"R"],["Guardião da Fé",4,"conjuração",0,"1 ação","9 metros","V","8 horas",249,"C"],["Heroísmo",1,"encantamento",0,"1 ação","Toque","V, S","Concentração, até 1 minuto",249,"BP"],["Identificação",1,"adivinhação",1,"1 minuto","Toque","V, S, M (uma perola valendo, no mínimo, 100 po e uma pena de coruja)","Instantânea",249,"BM"],["Idiomas",3,"adivinhação",0,"1 ação","Toque","V, M (uma pequena estátua de argila de um zigurate)","1 hora",249,"BWCFM"],["Ilusão Menor",0,"ilusão",0,"1 ação","9 metros","V, M (um pouco de lã)","1 minuto",250,"BWFM"],["Ilusão Programada",6,"ilusão",0,"1 ação","36 metros","V, S, M (um pouco de lã e pó de jade valendo, no mínimo, 25 po)","Até ser dissipada",250,"BM"],["Imagem Maior",3,"ilusão",0,"1 ação","36 metros","V, S, M (um pedaço de lã)","Concentração, até 10 minutos",251,"BWFM"],["Imagem Silenciosa",1,"ilusão",0,"1 ação","18 metros","V, S, M (um pouco de lã)","Concentração, até 10 minutos",251,"BFM"],["Imobilizar Monstro",5,"encantamento",0,"1 ação","27 metros","V, S, M (uma pequena peça de ferro reta)","Concentração, até 1 minuto",252,"BWFM"],["Imobilizar Pessoa",2,"encantamento",0,"1 ação","18 metros","V, S, M (uma pequena peça de ferro reta)","Concentração, até 1 minuto",252,"BWCDFM"],["Infligir Ferimentos",1,"necromancia",0,"1 ação","Toque","V, S","Instantânea",252,"C"],["Inseto Gigante",4,"transmutação",0,"1 ação","9 metros","V, S","Concentração, até 10 minutos",252,"D"],["Inverter a Gravidade",7,"transmutação",0,"1 ação","30 metros","V, S, M (um ímã e limalhas de ferro)","Concentração, até 1 minuto",252,"DFM"],["Invisibilidade",2,"ilusão",0,"1 ação","Toque","V, S, M (uma pestana envolta em gomaarábica)","Concentração, até 1 hora",252,"BWFM"],["Invisibilidade Maior",4,"ilusão",0,"1 ação","Toque","V, S","Concentração, até 1 minuto",252,"BFM"],["Invocação Instantânea de Drawmij",6,"conjuração",1,"1 minuto","Toque","V, S, M (uma safira no valor de 1.000 po)","Até ser dissipada",252,"M"],["Isolamento",7,"transmutação",0,"1 ação","Toque","V, S, M (um composto de pós de diamante, esmeralda, rubi e safira valendo, no mínimo, 5.000 po, consumidos pela magia)","Até ser dissipada",253,"M"],["Labirinto",8,"conjuração",0,"1 ação","18 metros","V, S","Concentração, até 10 minutos",253,"M"],["Lâmina Flamejante",2,"evocação",0,"1 ação bônus","Pessoal","V, S, M (folha de sumagre)","Concentração, até 10 minutos",253,"D"],["Lentidão",3,"transmutação",0,"1 ação","36 metros","V, S, M (uma gota de melaço)","Concentração, até 1 minuto",253,"FM"],["Leque Cromático",1,"ilusão",0,"1 ação","Pessoal (cone de 4,5 metros)","V, S, M (um punhado de pó ou areia nas cores vermelha, amarela e azul)","1 rodada",253,"FM"],["Levitação",2,"transmutação",0,"1 ação","18 metros","V, S, M (uma pequena presilha de couro ou um pedaço de fio dourado dobrado em forma de copo com uma haste longa em uma extremidade)","Concentração, até 10 minutos",254,"FM"],["Ligação Telepática de Rary",5,"adivinhação",1,"1 ação","9 metros","V, S, M (pedaços de cascas de ovos de dois tipos diferentes de criatura)","1 hora",254,"M"],["Limpar a Mente",8,"abjuração",0,"1 ação","Toque","V, S","24 horas",254,"BM"],["Localizar Animais ou Plantas",2,"adivinhação",1,"1 ação","Pessoal","V, S, M (um pouco de pelo de um cão de caça)","Instantânea",254,"BDR"],["Localizar Criatura",4,"adivinhação",0,"1 ação","Pessoal","V, S, M (um pouco de pelo de um cão de caça)","Concentração, até 1 hora",254,"BCDMPR"],["Localizar Objeto",2,"adivinhação",0,"1 ação","Pessoal","V, S, M (um galho bifurcado)","Concentração, até 10 minutos",254,"BCDMPR"],["Loquacidade",8,"transmutação",0,"1 ação","Pessoal","V","1 hora",254,"BW"],["Lufada de Vento",2,"evocação",0,"1 ação","Pessoal (linha de 18 metros)","V, S, M (uma semente de legume)","Concentração, até 1 minuto",254,"DFM"],["Luz",0,"evocação",0,"1 ação","Toque","V, M (um vaga-lume ou musgo fosforescente)","1 hora",255,"BCFM"],["Luz do Dia",3,"evocação",0,"1 ação","18 metros","V, S","1 hora",255,"CDFPR"],["Malogro",4,"necromancia",0,"1 ação","9 metros","V, S","Instantânea",255,"WDFM"],["Mansão Magnífica de Mordenkainen",7,"conjuração",0,"1 minuto","90 metros","V, S, M (um portal em miniatura esculpido em marfim, um pedaço de mármore polido e uma pequena colher de prata, cada item valendo, no mínimo, 5 po)","24 horas",255,"BM"],["Manto do Cruzado",3,"evocação",0,"1 ação","Pessoal","V","Concentração, até 1 minuto",255,"P"],["Mão de Bigby",5,"evocação",0,"1 ação","36 metros","V, S, M (uma casca de ovo e uma luva de couro de cobra)","Concentração, até 1 minuto",256,"M"],["Mãos Flamejantes",1,"evocação",0,"1 ação","Pessoal (cone de 4,5 metros)","V, S","Instantânea",256,"FM"],["Mãos Mágicas",0,"conjuração",0,"1 ação","9 metros","V, S","1 minuto",257,"BWFM"],["Marca da Punição",2,"evocação",0,"1 ação bônus","Pessoal","V","Concentração, até 1 minuto",257,"P"],["Marca do Caçador",1,"adivinhação",0,"1 ação bônus","27 metros","V","Concentração, até 1 hora",257,"R"],["Medo",3,"ilusão",0,"1 ação","Pessoal (cone de 9 metros)","V, S, M (uma pena branca ou o coração de uma galinha)","Concentração, até 1 minuto",257,"BWFM"],["Mensageiro Animal",2,"encantamento",1,"1 ação","9 metros","V, S, M (um punhado de comida)","24 horas",257,"BDR"],["Mensagem",0,"transmutação",0,"1 ação","36 metros","V, S, M (um pedaço curto de fio de cobre)","1 rodada",257,"BFM"],["Mesclar-Se Às Rochas",3,"transmutação",1,"1 ação","Toque","V, S","8 horas",258,"CD"],["Metamorfose",4,"transmutação",0,"1 ação","18 metros","V, S, M (um casulo de lagarta)","Concentração, até 1 hora",258,"BDFM"],["Metamorfose Verdadeira",9,"transmutação",0,"1 ação","9 metros","V, S, M (uma gota de mercúrio, uma porção de goma arábica e um pouco de fumaça)","Concentração, até 1 hora",258,"BWM"],["Miragem",7,"ilusão",0,"10 minutos","Visão","V, S","10 dias",258,"BDM"],["Missão",5,"encantamento",0,"1 minuto","18 metros","V","30 dias",259,"BCDMP"],["Mísseis Mágicos",1,"evocação",0,"1 ação","36 metros","V, S","Instantânea",259,"FM"],["Modificar Memória",5,"encantamento",0,"1 ação","9 metros","V, S","Concentração, até 1 minuto",259,"BM"],["Moldar Rochas",4,"transmutação",0,"1 ação","Toque","V, S, M (barro mole, que deve ser trabalhado aproximadamente com a forma desejada para o objeto de pedra)","Instantânea",259,"CDM"],["Montaria Fantasmagórica",3,"ilusão",1,"1 minuto","9 metros","V, S","1 hora",260,"M"],["Mover Terra",6,"transmutação",0,"1 ação","36 metros","V, S, M (uma lâmina de ferro e uma pequena sacola contendo uma mistura de solos – argila, barro e areia)","Concentração, até 2 horas",260,"DFM"],["Movimentação Livre",4,"abjuração",0,"1 ação","Toque","V, S, M (uma fita de couro, enrolada no braço ou apêndice similar)","1 hora",260,"BCDR"],["Muralha de Energia",5,"evocação",0,"1 ação","36 metros","V, S, M (um pouco de pó feito de uma gema transparente esmagada)","Concentração, até 10 minutos",260,"M"],["Muralha de Espinhos",6,"conjuração",0,"1 ação","36 metros","V, S, M (um punhado de espinhos)","Concentração, até 10 minutos",260,"D"],["Muralha de Fogo",4,"evocação",0,"1 ação","36 metros","V, S, M (um pequeno pedaço de fósforo)","Concentração, até 1 minuto",261,"DFM"],["Muralha de Gelo",6,"evocação",0,"1 ação","36 metros","V, S, M (um pequeno pedaço de quartzo)","Concentração, até 10 minutos",261,"M"],["Muralha de Pedra",5,"conjuração",0,"1 ação","36 metros","V, S, M (um pequeno bloco de granito)","Concentração, até 10 minutos",262,"DFM"],["Muralha de Vento",3,"evocação",0,"1 ação","36 metros","V, S, M (um leque minúsculo e uma pena de origem exótica)","Concentração, até 1 minuto",262,"DR"],["Muralha Prismática",9,"abjuração",0,"1 ação","18 metros","V, S","10 minutos",263,"M"],["Nevasca",3,"conjuração",0,"1 ação","45 metros","V, S, M (um punhado de poeira e algumas gotas de água)","Concentração, até 1 minuto",263,"DFM"],["Névoa Fétida",3,"conjuração",0,"1 ação","27 metros","V, S, M (um ovo podre ou várias folhas de repolho)","Concentração, até 1 minuto",263,"BFM"],["Névoa Mortal",5,"conjuração",0,"1 ação","36 metros","V, S","Concentração, até 10 minutos",264,"FM"],["Névoa Obscurecente",1,"conjuração",0,"1 ação","36 metros","V, S","Concentração, até 1 hora",264,"DFMR"],["Nublar",2,"ilusão",0,"1 ação","Pessoal","V","Concentração, até 1 minuto",264,"FM"],["Nuvem de Adagas",2,"conjuração",0,"1 ação","18 metros","V, S, M (uma lasca de vidro)","Concentração, até 1 minuto",264,"BWFM"],["Nuvem Incendiária",8,"conjuração",0,"1 ação","45 metros","V, S","Concentração, até 1 minuto",264,"FM"],["Olho Arcano",4,"adivinhação",0,"1 ação","9 metros","V, S, M (um punhado de pelo de morcego)","Concentração, até 1 hora",264,"M"],["Onda Destrutiva",5,"evocação",0,"1 ação","Pessoal (9 metros de raio)","V","Instantânea",265,"P"],["Onda Trovejante",1,"evocação",0,"1 ação","Pessoal (cubo de 4,5 metros)","V, S","Instantânea",265,"BDFM"],["Oração Curativa",2,"evocação",0,"10 minutos","9 metros","V","Instantânea",265,"C"],["Orbe Cromática",1,"evocação",0,"1 ação","27 metros","V, S, M (um diamante valendo, no mínimo, 50 po)","Instantânea",265,"FM"],["Orientação",0,"adivinhação",0,"1 ação","Toque","V, S","Concentração, até 1 minuto",266,"CD"],["Padrão Hipnótico",3,"ilusão",0,"1 ação","36 metros","S, M (uma vareta brilhante de incenso ou um frasco de cristal cheio de material fosforescente)","Concentração, até 1 minuto",266,"BWFM"],["Palavra Curativa",1,"evocação",0,"1 ação bônus","18 metros","V","Instantânea",266,"BCD"],["Palavra Curativa em Massa",3,"evocação",0,"1 ação bônus","18 metros","V","Instantânea",266,"C"],["Palavra de Poder Atordoar",8,"encantamento",0,"1 ação","18 metros","V","Instantânea",266,"BWFM"],["Palavra de Poder Curar",9,"evocação",0,"1 ação","Toque","V, S","Instantânea",266,"B"],["Palavra de Poder Matar",9,"encantamento",0,"1 ação","18 metros","V","Instantânea",266,"BWFM"],["Palavra de Recordação",6,"conjuração",0,"1 ação","1,5 metro","V","Instantânea",266,"C"],["Palavra Divina",7,"evocação",0,"1 ação bônus","9 metros","V","Instantânea",266,"C"],["Parar o Tempo",9,"transmutação",0,"1 ação","Pessoal","V","Instantânea",267,"FM"],["Passo Nebuloso",2,"conjuração",0,"1 ação bônus","Pessoal","V","Instantânea",267,"WFM"],["Passos Longos",1,"transmutação",0,"1 ação","Toque","V, S, M (um pouco de barro)","1 hora",267,"BDMR"],["Passos Sem Pegadas",2,"abjuração",0,"1 ação","Pessoal","V, S, M (cinzas de uma folha de visco queimada e um ramo de pinheiro)","Concentração, até 1 hora",267,"DR"],["Patas de Aranha",2,"transmutação",0,"1 ação","Toque","V, S, M (uma gota de betume e uma aranha)","Concentração, até 1 hora",267,"WFM"],["Pele de Árvore",2,"transmutação",0,"1 ação","Toque","V, S, M (um pedaço de casca de carvalho)","Concentração, até 1 hora",267,"DR"],["Pele de Pedra",4,"abjuração",0,"1 ação","Toque","V, S, M (pó de diamante no valor de 100 po, consumido pela magia)","Concentração, até 1 hora",267,"DFMR"],["Pequena Cabana de Leomund",3,"evocação",1,"1 minuto","Pessoal (hemisfério de 3 metros de raio)","V, S, M (uma pequena conta de cristal)","8 horas",267,"BM"],["Perdição",1,"encantamento",0,"1 ação","9 metros","V, S, M (uma gota de sangue)","Concentração, até 1 minuto",268,"BC"],["Piscar",3,"transmutação",0,"1 ação","Pessoal","V, S","1 minuto",268,"FM"],["Porta Dimensional",4,"conjuração",0,"1 ação","150 metros","V","Instantânea",268,"BWFM"],["Portal",9,"conjuração",0,"1 ação","18 metros","V, S, M (um diamante valendo, no mínimo, 5.000 po)","Concentração, até 1 minuto",269,"CFM"],["Portal Arcano",6,"conjuração",0,"1 ação","150 metros","V, S","Concentração, até 10 minutos",269,"WFM"],["Praga",5,"necromancia",0,"1 ação","Toque","V, S","7 dias",269,"CD"],["Praga de Insetos",5,"conjuração",0,"1 ação","90 metros","V, S, M (alguns grãos de açúcar, alguns miolos de grão e uma mancha de gordura)","Concentração, até 10 minutos",269,"CDF"],["Prestidigitação",0,"transmutação",0,"1 ação","3 metros","V, S","Até 1 hora",270,"BWFM"],["Prisão de Energia",7,"evocação",0,"1 ação","30 metros","V, S, M (pó de rubi no valor de 1.500 po)","1 hora",270,"BWM"],["Proibição",6,"abjuração",1,"10 minutos","Toque","V, S, M (uma borrifada de água benta, incensos raros e pó de rubi valendo, no mínimo, 1.000 po)","1 dia",271,"C"],["Projeção Astral",9,"necromancia",0,"1 hora","3 metros","V, S, M (para cada criatura que você afetar com essa magia, você deve fornecer um jacinto valendo, no mínimo, 1.000 po e uma barra de prata com ornamentos esculpidos valendo, no mínimo, 100 po, todos consumidos pela magia)","Especial",271,"WCM"],["Projetar Imagem",7,"ilusão",0,"1 ação","750 quilômetros","V, S, M (uma pequena réplica sua feita com materiais valendo, no mínimo, 5 po)","Concentração, até 1 dia",271,"BM"],["Proteção contra a Morte",4,"abjuração",0,"1 ação","Toque","V, S","8 horas",271,"CP"],["Proteção contra Energia",3,"abjuração",0,"1 ação","Toque","V, S","Concentração, até 1 hora",272,"CDFMR"],["Proteção contra Lâminas",0,"abjuração",0,"1 ação","Pessoal","V, S","1 rodada",272,"BWFM"],["Proteção contra o Bem e Mal",1,"abjuração",0,"1 ação","Toque","V, S, M (água benta ou pó de prata e ferro, consumidos pela magia)","Concentração, até 10 minutos",272,"WCMP"],["Proteção contra Veneno",2,"abjuração",0,"1 ação","Toque","V, S","1 hora",272,"CDPR"],["Proteger Fortaleza",6,"abjuração",0,"10 minutos","Toque","V, S, M (incenso aceso, uma porção de enxofre e óleo, uma corda amarrada, uma porção de sangue de tribulo brutal e um pequeno bastão de prata valendo, no mínimo, 10 po)","24 horas",272,"BM"],["Purificar Alimentos",1,"transmutação",1,"1 ação","3 metros","V, S","Instantânea",273,"CDP"],["Queda Suave",1,"transmutação",0,"1 reação, que você realiza quando você ou uma criatura a até 18 metros cair","18 metros","V, M (uma pequena pena ou penugem similar)","1 minuto",273,"BFM"],["Raio Adoecente",1,"necromancia",0,"1 ação","18 metros","V, S","Instantânea",273,"FM"],["Raio Ardente",2,"evocação",0,"1 ação","36 metros","V, S","Instantânea",273,"FM"],["Raio de Bruxa",1,"evocação",0,"1 ação","9 metros","V, S, M (um galho de uma árvore que tenha sido atingida por um relâmpago)","Concentração, até 1 minuto",273,"WFM"],["Raio de Fogo",0,"evocação",0,"1 ação","36 metros","V, S","Instantânea",273,"FM"],["Raio de Gelo",0,"evocação",0,"1 ação","18 metros","V, S","Instantânea",273,"FM"],["Raio do Enfraquecimento",2,"necromancia",0,"1 ação","18 metros","V, S","Concentração, até 1 minuto",273,"WM"],["Raio Guiador",1,"evocação",0,"1 ação","36 metros","V, S","1 rodada",273,"C"],["Raio Lunar",2,"evocação",0,"1 ação","36 metros","V, S, M (várias sementes de qualquer planta lunar e um pedaço de feldspato opalescente)","Concentração, até 1 minuto",274,"D"],["Raio Solar",6,"evocação",0,"1 ação","Pessoal (linha de 18 metros)","V, S, M (uma lente de aumento)","Concentração, até 1 minuto",274,"DFM"],["Rajada de Veneno",0,"conjuração",0,"1 ação","3 metros","V, S","Instantânea",274,"WDFM"],["Rajada Mística",0,"evocação",0,"1 ação","36 metros","V, S","Instantânea",275,"W"],["Rajada Prismática",7,"evocação",0,"1 ação","Pessoal (cone de 18 metros)","V, S","Instantânea",275,"FM"],["Recipiente Arcano",6,"necromancia",0,"1 minuto","Pessoal","V, S, M (uma gema, cristal, relicário ou algum outro tipo de recipiente ornamental valendo, no mínimo, 500 po)","Até ser dissipada",276,"M"],["Recuo Acelerado",1,"transmutação",0,"1 ação bônus","Pessoal","V, S","Concentração, até 10 minutos",276,"WFM"],["Reencarnação",5,"transmutação",0,"1 hora","Toque","V, S, M (óleos e unguentos raros valendo, no mínimo, 1.000 po, consumidos pela magia)","Instantânea",277,"D"],["Reflexos",2,"ilusão",0,"1 ação","Pessoal","V, S","1 minuto",277,"WFM"],["Regeneração",7,"transmutação",0,"1 minuto","Toque","V, S, M (uma conta de oração e água benta)","1 hora",277,"BCD"],["Relâmpago",3,"evocação",0,"1 ação","Pessoal (linha de 30 metros)","V, S, M (um pouco de pelo e uma haste de âmbar, cristal ou vidro)","Instantânea",277,"FM"],["Remover Maldição",3,"abjuração",0,"1 ação","Toque","V, S","Instantânea",277,"WCMP"],["Repouso Tranquilo",2,"necromancia",1,"1 ação","Toque","V, S, M (uma pitada de sal e uma peça de cobre colocada em cada um dos olhos do corpo, que devem permanecer ai pela duração)","10 dias",277,"CM"],["Repreensão Infernal",1,"evocação",0,"1 reação, que você faz em resposta ao sofre dano de uma criatura a até 18 metros de você e que você possa ver","18 metros","V, S","Instantânea",278,"W"],["Resistência",0,"abjuração",0,"1 ação","Toque","V, S, M (um manto em miniatura)","Concentração, até 1 minuto",278,"CD"],["Respirar na Água",3,"transmutação",1,"1 ação","9 metros","V, S, M (um pedaço de cana ou palha)","24 horas",278,"DFMR"],["Ressurreição",7,"necromancia",0,"1 hora","Toque","V, S, M (um diamante valendo, no mínimo, 1.000 po, consumido pela magia)","Instantânea",278,"BC"],["Ressurreição Verdadeira",9,"necromancia",0,"1 hora","Toque","V, S, M (um borrifo de água benta e diamantes valendo, no mínimo, 25.000 po, consumidos pela magia)","Instantânea",278,"CD"],["Restauração Maior",5,"abjuração",0,"1 ação","Toque","V, S, M (pó de diamante valendo, no mínimo, 100 po, consumido pela magia)","Instantânea",278,"BCD"],["Restauração Menor",2,"abjuração",0,"1 ação","Toque","V, S","Instantânea",278,"BCDPR"],["Reviver os Mortos",5,"necromancia",0,"1 hora","Toque","V, S, M (um diamante valendo, no mínimo, 500 po, consumido pela magia)","Instantânea",278,"BCP"],["Revivificar",3,"necromancia",0,"1 ação","Toque","V, S, M (um diamante no valor de 300 po, consumido pela magia)","Instantânea",279,"CP"],["Riso Histérico de Tasha",1,"encantamento",0,"1 ação","9 metros","V, S, M (pequenas tortas e uma pena que é balançada no ar)","Concentração, até 1 minuto",279,"BM"],["Rogar Maldição",3,"necromancia",0,"1 ação","Toque","V, S","Concentração, até 1 minuto",279,"BCM"],["Salto",1,"transmutação",0,"1 ação","Toque","V, S, M (uma perna de gafanhoto)","1 minuto",279,"DFMR"],["Santuário",1,"abjuração",0,"1 ação bônus","9 metros","V, S, M (um pequeno espelho de prata)","1 minuto",279,"C"],["Santuário Particular de Mordenkainen",4,"abjuração",0,"10 minutos","36 metros","V, S, M (uma folha de chumbo, um pedaço de vidro opaco, um chumaço de algodão ou pano e pó de crisólita)","24 horas",279,"M"],["Saraivada de Espinhos",1,"conjuração",0,"1 ação bônus","Pessoal","V","Concentração, até 1 minuto",280,"R"],["Semiplano",8,"conjuração",0,"1 ação","18 metros","V","1 hora",280,"WM"],["Sentido Bestial",2,"adivinhação",1,"1 ação","Toque","S","Concentração, até 1 hora",280,"DR"],["Servo Invisível",1,"conjuração",1,"1 ação","18 metros","V, S, M (um pedaço de barbante e um pouco de madeira)","1 hora",280,"BWM"],["Sexto Sentido",9,"adivinhação",0,"1 minuto","Toque","V, S, M (uma pena de colibri)","8 horas",280,"BWDM"],["Silêncio",2,"ilusão",1,"1 ação","36 metros","V, S","Concentração, até 10 minutos",281,"BCR"],["Símbolo",7,"abjuração",0,"1 minuto","Toque","V, S, M (mercúrio, fósforo e pó de diamante e opala, com um valor total de, no mínimo, 1.000 po, consumidos pela magia)","Até ser dissipada ou ativada",281,"BCM"],["Similaridade",5,"ilusão",0,"1 ação","9 metros","V, S","8 horas",281,"BFM"],["Simulacro",7,"ilusão",0,"12 horas","Toque","V, S, M (neve ou gelo em quantidade suficiente para fazer uma cópia em tamanho real da criatura duplicada; algum cabelo, recortes de unha ou outro pedaço do corpo da criatura, colocado dentro da neve ou gelo; e pó de rubi no valor de 1.500 po, polvilhado sobre a duplicata e consumido pela magia)","Até ser dissipada",282,"M"],["Sinal de Esperança",3,"abjuração",0,"1 ação","9 metros","V, S","Concentração, até 1 minuto",282,"C"],["Sonho",5,"ilusão",0,"1 minuto","Especial","V, S, M (um punhado de areia, um pouco de tinta e uma pena de escrita arrancada de um pássaro adormecido)","8 horas",282,"BWM"],["Sono",1,"encantamento",0,"1 ação","36 metros","V, S, M (um punhado de areia fina, pétalas de rosas ou um grilo)","1 minuto",282,"BFM"],["Sugestão",2,"encantamento",0,"1 ação","9 metros","V, M (uma língua de cobra e, ou um pedaço de favo de mel ou uma gota de azeite doce)","Concentração, até 8 horas",282,"BWFM"],["Sugestão em Massa",6,"encantamento",0,"1 ação","18 metros","V, M (uma língua de cobra e, ou um pedaço de favo de mel ou uma gota de azeite doce)","24 horas",283,"BWFM"],["Sussurros Dissonantes",1,"encantamento",0,"1 ação","18 metros","V","Instantânea",283,"B"],["Taumaturgia",0,"transmutação",0,"1 ação","9 metros","V","Até 1 minuto",283,"C"],["Teia",2,"conjuração",0,"1 ação","18 metros","V, S, M (um pedaço de teia de aranha)","Concentração, até 1 hora",283,"FM"],["Telecinésia",5,"transmutação",0,"1 ação","18 metros","V, S","Concentração, até 10 minutos",284,"FM"],["Telepatia",8,"adivinhação",0,"1 ação","Ilimitado","V, S, M (um par de anéis de prata unidos)","24 horas",284,"M"],["Teletransporte",7,"conjuração",0,"1 ação","3 metros","V","Instantânea",285,"BFM"],["Teletransporte Por Árvores",6,"conjuração",0,"1 ação","3 metros","V, S","1 rodada",286,"D"],["Tempestade da Vingança",9,"conjuração",0,"1 ação","Visão","V, S","Concentração, até 1 minuto",286,"D"],["Tempestade de Fogo",7,"evocação",0,"1 ação","45 metros","V, S","Instantânea",286,"CDF"],["Tempestade de Gelo",4,"evocação",0,"1 ação","90 metros","V, S, M (um pouco de poeira e algumas gotas de água)","Instantânea",286,"DFM"],["Tentáculos Negros de Evard",4,"conjuração",0,"1 ação","27 metros","V, S, M (um pedaço de tentáculo de um polvo gigante ou lula gigante)","Concentração, até 1 minuto",286,"M"],["Terremoto",8,"evocação",0,"1 ação","150 metros","V, S, M (um pouco de poeira, uma pedra e um pedaço de barro)","Concentração, até 1 minuto",286,"CDF"],["Terreno Alucinógeno",4,"ilusão",0,"10 minutos","90 metros","V, S, M (uma pedra, um galho e um pouco de planta verde)","24 horas",287,"BWDM"],["Toque Arrepiante",0,"necromancia",0,"1 ação","36 metros","V, S","1 rodada",287,"WFM"],["Toque Chocante",0,"evocação",0,"1 ação","Toque","V, S","Instantânea",287,"FM"],["Toque Vampírico",3,"necromancia",0,"1 ação","Pessoal","V, S","Concentração, até 1 minuto",287,"WM"],["Tranca Arcana",2,"abjuração",0,"1 ação","Toque","V, S, M (pó de ouro valendo, no mínimo, 25 po, consumido pela magia)","Até ser dissipada",287,"M"],["Truque de Corda",2,"transmutação",0,"1 ação","Toque","V, S, M (pó de extrato de milho e um laço de pergaminho trançado)","1 hora",288,"M"],["Tsunami",8,"conjuração",0,"1 minuto","Visão","V, S","Concentração, até 6 rodadas",288,"D"],["Velocidade",3,"transmutação",0,"1 ação","18 metros","V, S, M (uma raspa de raiz de alcaçuz)","Concentração, até 1 minuto",288,"FM"],["Ver o Invisível",2,"adivinhação",0,"1 ação","Pessoal","V, S, M (um pouco de talco e um pó de prata polvilhado)","1 hora",288,"BFM"],["Viagem Planar",7,"conjuração",0,"1 ação","Toque","V, S, M (uma haste metálica bifurcada valendo, no mínimo, 250 po, sintonizada com um plano de existência em particular)","Instantânea",288,"WCDFM"],["Vidência",5,"adivinhação",0,"10 minutos","Pessoal","V, S, M (um foco valendo, no mínimo, 1.000 po, como uma bola de cristal, espelho de prata ou fonte cheia de água benta)","Concentração, até 10 minutos",289,"BWCDM"],["Vínculo Protetor",2,"abjuração",0,"1 ação","Toque","V, S, M (um par de anéis de platina valendo, no mínimo, 50 po cada, que você e o alvo devem usar pela duração)","1 hora",289,"C"],["Vinha Esmagadora",4,"conjuração",0,"1 ação bônus","9 metros","V, S","Concentração, até 1 minuto",289,"DR"],["Visão da Verdade",6,"adivinhação",0,"1 ação","Toque","V, S, M (unguento para os olhos no valor de 25 po; ele é feito de pó de cogumelo, açafrão e gordura; e é consumido pela magia)","1 hora",289,"BWCFM"],["Visão no Escuro",2,"transmutação",0,"1 ação","Toque","V, S, M (ou um pedaço de cenoura seca ou uma ágata)","8 horas",289,"DFMR"],["Vitalidade Falsa",1,"necromancia",0,"1 ação","Pessoal","V, S, M (uma pequena quantidade de álcool ou bebidas destiladas)","1 hora",289,"FM"],["Voo",3,"transmutação",0,"1 ação","Toque","V, S, M (uma pena da asa de qualquer pássaro)","Concentração, até 10 minutos",290,"WFM"],["Zombaria Viciosa",0,"encantamento",0,"1 ação","18 metros","V","Instantânea",290,"B"],["Zona da Verdade",2,"encantamento",0,"1 ação","18 metros","V, S","10 minutos",290,"BCP"]];
const CLS_NAME={B:"Bardo",W:"Bruxo",C:"Clérigo",D:"Druida",F:"Feiticeiro",M:"Mago",P:"Paladino",R:"Patrulheiro"};
const SP={q:"",lv:"all",cls:"",conc:false,rit:false};
(()=>{ const add={
  "Arma Elemental":"Arma não mágica vira +1 e causa +1d4 de ácido, frio, fogo, elétrico ou trovejante (à escolha).",
  "Aura de Vitalidade":"Aura de 9 m: com ação bônus, cura 2d6 de uma criatura dentro dela.",
  "Círculo Mágico":"Cilindro de 3 m de raio contra um tipo de criatura (celestial, elemental, fada, corruptor ou morto-vivo): elas não entram e têm desvantagem para atacar quem está dentro.",
  "Criar Alimentos":"Cria comida e água para 15 humanoides ou 5 montarias por um dia.",
  "Destruição Cegante":"Próximo acerto corpo a corpo: +3d8 radiante e o alvo fica cego até passar em CON.",
  "Dissipar Magia":"Encerra magias de 3º nível ou menos no alvo; acima disso, teste de Carisma CD 10 + nível da magia.",
  "Luz do Dia":"Esfera de luz plena de 18 m por 1 hora; dissipa escuridão mágica de 3º nível ou menos.",
  "Manto do Cruzado":"Aura de 9 m: você e aliados causam +1d4 radiante nos ataques com arma.",
  "Remover Maldição":"Encerra todas as maldições de uma criatura ou objeto.",
  "Revivificar":"Traz de volta com 1 PV quem morreu há até 1 minuto. Diamantes de 300 po, consumidos.",
  "Velocidade":"Alvo dobra o deslocamento, ganha +2 na CA, vantagem em resistências de DES e uma ação extra limitada. Quando acaba, fica um turno sem agir.",
  "Proteção contra Energia":"Resistência a um tipo de dano: ácido, frio, fogo, elétrico ou trovejante.",
  "Aura de Pureza":"Aura de 9 m: aliados não pegam doenças, resistem a veneno e têm vantagem contra várias condições.",
  "Aura de Vida":"Aura de 9 m: aliados resistem a necrótico, não perdem PV máximo, e quem está a 0 PV volta com 1 PV no início do turno.",
  "Banimento":"Alvo faz resistência de CAR ou é mandado para outro plano enquanto durar. +1 alvo por nível acima do 4º.",
  "Destruição Estonteante":"Próximo acerto corpo a corpo: +4d6 psíquico; se falhar em SAB, tem desvantagem e não usa reações até o fim do próximo turno.",
  "Localizar Criatura":"Sente a direção de uma criatura conhecida a até 300 m.",
  "Proteção contra a Morte":"A primeira vez que o alvo cairia a 0 PV, fica com 1 PV. Dura 8 horas.",
  "Porta Dimensional":"Teleporta você, e uma criatura voluntária ao lado, até 150 m.",
  "Círculo de Poder":"Aura de 9 m: aliados têm vantagem em resistências contra magia e, se passarem numa de meio dano, não sofrem dano.",
  "Destruição Banidora":"Próximo acerto: +5d10 de energia; se o alvo ficar com 50 PV ou menos, é banido.",
  "Dissipar o Bem e Mal":"Celestiais, corruptores, fadas, elementais e mortos-vivos têm desvantagem para atacar você; pode encerrar para quebrar um encantamento ou expulsar uma dessas criaturas.",
  "Missão":"Dá uma ordem a quem falhar em SAB; cada dia que desobedecer sofre 5d10 psíquico.",
  "Onda Destrutiva":"Inimigos a até 9 m fazem CON: 5d6 trovejante + 5d6 radiante ou necrótico e caem. Sucesso: metade.",
  "Reviver os Mortos":"Traz de volta quem morreu há até 10 dias, com 1 PV e -4 que some a cada descanso longo. Diamante de 500 po.",
  "Imobilizar Monstro":"Como Imobilizar Pessoa, mas vale para qualquer criatura que não seja morta-viva.",
  "Vidência":"Observa uma criatura ou lugar à distância por um sensor invisível (resistência de SAB)."};
  for(const [n,e] of Object.entries(add)){ const r=PHB_SPELLS.find(x=>x[0]===n); if(r&&!SPELLS[n]) SPELLS[n]=[r[1],/^Concentração/.test(r[7]),`${r[4]}, ${r[5]}. ${e}`]; }
})();
function spellRow(name){ const k=nrm(name); return PHB_SPELLS.find(r=>nrm(r[0])===k); }
function mySpellKey(name){ const k=nrm(name); return Object.keys(SPELLS).find(x=>nrm(x)===k); }
function hasSpell(name){ const k=nrm(name); return OATH_SPELLS.some(x=>nrm(x)===k)||(S.prepared||[]).some(x=>nrm(x)===k)||(S.cantrips||[]).some(x=>nrm(x)===k)||(S.extraSpells||[]).some(x=>nrm(x)===k); }
function addSpell(i,btn){
  const r=PHB_SPELLS[i]; const name=r[0]; const who=S.name||"Ragnar"; let msg;
  const mk=mySpellKey(name);
  if(OATH_SPELLS.some(x=>nrm(x)===nrm(name))) msg=`${name} já é magia de juramento (sempre preparada).`;
  else if(hasSpell(name)) msg=`${name} já está na ficha de ${who}.`;
  else if(mk && r[9].includes("P")){
    if((S.prepared||[]).length>=prepLimit()) msg=`Limite de magias preparadas atingido (${prepLimit()}). Desmarque uma em "Escolher magias".`;
    else { S.prepared.push(mk); msg=`${name} preparada na ficha de ${who}.`; }
  } else { S.extraSpells=S.extraSpells||[]; S.extraSpells.push(name); msg=`${name} adicionada a ${who} como magia adicional.`; }
  save(); toast(msg);
  if(btn){ btn.classList.add("done"); btn.textContent="✓"; setTimeout(()=>{btn.classList.remove("done");btn.textContent="+";},900); }
}
function removeExtra(name){ S.extraSpells=(S.extraSpells||[]).filter(x=>x!==name); save(); renderAll(); }
function renderSpellsScreen(){
  $("sp_lv").innerHTML=[["all","Todos"],["0","Truques"],...[1,2,3,4,5,6,7,8,9].map(n=>[String(n),n+"º nível"])].map(([k,n])=>`<button class="${SP.lv===k?'on':''}" onclick="SP.lv='${k}';renderSpellsScreen()" style="border-radius:14px">${n}</button>`).join("");
  const q=nrm(SP.q);
  const list=PHB_SPELLS.map((r,i)=>[r,i]).filter(([r])=>(SP.lv==="all"||r[1]===+SP.lv)&&(!SP.cls||r[9].includes(SP.cls))&&(!SP.conc||/^Concentração/.test(r[7]))&&(!SP.rit||r[3])&&(!q||nrm(r[0]+" "+r[2]).includes(q)));
  $("sp_count").textContent=`${list.length} magias`;
  if(!PHB_SPELLS.length){ $("sp_list").innerHTML=`<p class="small">Lista de magias não carregada.</p>`; return; }
  let h=`<div class="sphead"><span>Magia</span><span>Nível</span><span>Tempo</span><span>Alcance</span><span>Duração · Componentes · Classes</span><span></span></div>`;
  h+=list.map(([r,i])=>{ const conc=/^Concentração/.test(r[7]); const mk=mySpellKey(r[0]);
    return `<div class="sprow"><span><span class="n">${r[0]}</span>${conc?' <span class="conc">C</span>':''}${r[3]?' <span class="tag">ritual</span>':''}<div class="sm">p. ${r[8]}</div>${mk?`<div class="sm">${SPELLS[mk][2]}</div>`:""}</span>
      <span>${r[1]?r[1]+"º nível":"Truque"}<div class="sm">${r[2]}</div></span><span>${r[4]}</span><span>${r[5]}</span>
      <span>${r[7]}<div class="sm">${r[6]}</div><div>${r[9].split("").map(c=>`<span class="ctag ${c}">${CLS_NAME[c]}</span>`).join("")}</div></span>
      <button class="addit" title="Adicionar à ficha de ${S.name||"Ragnar"}" onclick="addSpell(${i},this)">+</button></div>`; }).join("");
  $("sp_list").innerHTML=h;
}

/* =================== REGRAS 2024 (Livro do Jogador revisado) =================== */
/* Resumos próprios, sem o texto do livro. Os nomes podem diferir da edição em português. */
const RACES24 = {
  aasimar:{name:"Aasimar",src:"Livro do Jogador 2024",speed:9,size:"Médio ou Pequeno",bonus:{},dark:18,langs:["Comum","+2 à escolha"],
    traits:[["Resistência Celestial","Resistência a dano necrótico e radiante."],["Visão no Escuro","18 m."],["Mãos Curativas","Ação: toca uma criatura e cura um número de d4 igual ao seu bônus de proficiência. 1 vez por descanso longo."],["Portador da Luz","Conhece o truque Luz (Carisma)."],["Revelação Celestial","A partir do 3º nível, ação bônus: transforma-se por 1 minuto (Asas Celestiais, Radiância Interior ou Mortalha Necrótica) e causa dano extra igual à proficiência uma vez por turno. 1 vez por descanso longo."]],
    res:[{id:"healhands",name:"Mãos Curativas",max:()=>1,rest:"long"},{id:"revel",name:"Revelação Celestial",max:()=>1,rest:"long"}]},
  draconato:{name:"Draconato",src:"Livro do Jogador 2024",speed:9,size:"Médio",bonus:{},dark:18,langs:["Comum","+2 à escolha"],
    traits:[["Arma de Sopro","Substitui um ataque: cone de 4,5 m ou linha de 9 m, 1d10 (2d10 no 5º, 3d10 no 11º, 4d10 no 17º), resistência de DES CD 8 + CON + prof. Usos: bônus de proficiência por descanso longo."],["Resistência a Dano","Ao tipo do seu ancestral."],["Visão no Escuro","18 m."],["Voo Dracônico","A partir do 5º nível, ação bônus: asas por 10 minutos, voo igual ao deslocamento. 1 vez por descanso longo."]],
    res:[{id:"breath",name:"Arma de Sopro",max:()=>PROF,rest:"long"},{id:"dflight",name:"Voo Dracônico",max:()=>LEVEL>=5?1:0,rest:"long"}],
    subs:{negro:{name:"Ancestral Negro (ácido)",bonus:{}},azul:{name:"Ancestral Azul (elétrico)",bonus:{}},latao:{name:"Ancestral de Latão (fogo)",bonus:{}},bronze:{name:"Ancestral de Bronze (elétrico)",bonus:{}},cobre:{name:"Ancestral de Cobre (ácido)",bonus:{}},ouro:{name:"Ancestral de Ouro (fogo)",bonus:{}},verde:{name:"Ancestral Verde (veneno)",bonus:{}},vermelho:{name:"Ancestral Vermelho (fogo)",bonus:{}},prata:{name:"Ancestral de Prata (frio)",bonus:{}},branco:{name:"Ancestral Branco (frio)",bonus:{}}}},
  anao:{name:"Anão",src:"Livro do Jogador 2024",speed:9,size:"Médio",bonus:{},dark:36,hpPerLevel:1,langs:["Comum","+2 à escolha"],
    traits:[["Visão no Escuro","36 m."],["Resiliência Anã","Resistência a veneno e vantagem para evitar ou encerrar a condição envenenado."],["Robustez Anã","+1 PV por nível."],["Conhecimento de Pedras","Ação bônus: sentido sísmico de 18 m por 10 minutos, sobre pedra. Usos: proficiência por descanso longo."]],
    res:[{id:"stonecun",name:"Conhecimento de Pedras",max:()=>PROF,rest:"long"}]},
  elfo:{name:"Elfo",src:"Livro do Jogador 2024",speed:9,size:"Médio",bonus:{},dark:18,skillChoice:1,langs:["Comum","+2 à escolha"],
    traits:[["Visão no Escuro","18 m."],["Ancestral Feérico","Vantagem para evitar ou encerrar a condição enfeitiçado."],["Sentidos Aguçados","Proficiência em Intuição, Percepção ou Sobrevivência."],["Transe","Descanso longo em 4 horas de meditação."]],
    subs:{alto:{name:"Linhagem do Alto Elfo",bonus:{},traits:[["Linhagem Élfica","Truque Prestidigitação (troca a cada descanso longo); Detectar Magia no 3º e Passo Nebuloso no 5º, 1 vez cada por descanso longo."]]},
          floresta:{name:"Linhagem do Elfo da Floresta",bonus:{},speed:10.5,traits:[["Linhagem Élfica","Deslocamento 10,5 m; truque Arte Druídica; Passos Longos no 3º e Passos sem Pegadas no 5º."]]},
          drow:{name:"Linhagem Drow",bonus:{},dark:36,traits:[["Linhagem Élfica","Visão no escuro de 36 m; truque Luzes Dançantes; Fogo das Fadas no 3º e Escuridão no 5º."]]}}},
  gnomo:{name:"Gnomo",src:"Livro do Jogador 2024",speed:9,size:"Pequeno",bonus:{},dark:18,langs:["Comum","+2 à escolha"],
    traits:[["Visão no Escuro","18 m."],["Esperteza Gnômica","Vantagem em resistências de INT, SAB e CAR."]],
    subs:{floresta:{name:"Gnomo da Floresta",bonus:{},traits:[["Linhagem Gnômica","Truque Ilusão Menor e Falar com Animais sempre preparada (usos grátis = proficiência)."]]},rochas:{name:"Gnomo das Rochas",bonus:{},traits:[["Linhagem Gnômica","Truques Consertar e Prestidigitação; constrói pequenos mecanismos."]]}}},
  golias:{name:"Golias",src:"Livro do Jogador 2024",speed:10.5,size:"Médio",bonus:{},langs:["Comum","+2 à escolha"],
    traits:[["Construção Poderosa","Vantagem para encerrar a condição agarrado e conta como um tamanho maior para carga."],["Forma Grande","A partir do 5º nível, ação bônus: fica Grande por 10 minutos, com vantagem em testes de Força e +3 m de deslocamento. 1 vez por descanso longo."]],
    res:[{id:"stone",name:"Ancestral Gigante",max:()=>PROF,rest:"long"},{id:"large",name:"Forma Grande",max:()=>LEVEL>=5?1:0,rest:"long"}],
    subs:{pedra:{name:"Ancestral Gigante: Pedra",bonus:{},traits:[["Resistência da Pedra","Reação ao sofrer dano: reduz em 1d12 + CON. Usos: proficiência por descanso longo."]]},
          nuvem:{name:"Ancestral Gigante: Nuvem",bonus:{},traits:[["Salto das Nuvens","Ação bônus: teleporta até 9 m. Usos: proficiência por descanso longo."]]},
          fogo:{name:"Ancestral Gigante: Fogo",bonus:{},traits:[["Queimadura do Fogo","Ao acertar um ataque: +1d10 de fogo. Usos: proficiência por descanso longo."]]},
          gelo:{name:"Ancestral Gigante: Gelo",bonus:{},traits:[["Frio do Gelo","Ao acertar: +1d6 de frio e -3 m de deslocamento do alvo. Usos: proficiência por descanso longo."]]},
          colina:{name:"Ancestral Gigante: Colina",bonus:{},traits:[["Tombo da Colina","Ao acertar uma criatura Grande ou menor: ela cai derrubada. Usos: proficiência por descanso longo."]]},
          tempestade:{name:"Ancestral Gigante: Tempestade",bonus:{},traits:[["Trovão da Tempestade","Reação ao sofrer dano de alguém a até 18 m: 1d8 trovejante nele. Usos: proficiência por descanso longo."]]}}},
  halfling:{name:"Halfling",src:"Livro do Jogador 2024",speed:9,size:"Pequeno",bonus:{},langs:["Comum","+2 à escolha"],
    traits:[["Bravura","Vantagem para evitar ou encerrar a condição amedrontado."],["Agilidade Halfling","Atravessa o espaço de criaturas maiores."],["Sortudo","Rola de novo um 1 natural no d20."],["Furtividade Natural","Pode se esconder atrás de criatura maior."]]},
  humano:{name:"Humano",src:"Livro do Jogador 2024",speed:9,size:"Médio ou Pequeno",bonus:{},skillChoice:1,langs:["Comum","+2 à escolha"],
    traits:[["Engenhoso","Ganha Inspiração Heroica ao terminar um descanso longo."],["Habilidoso","Proficiência em uma perícia à escolha."],["Versátil","Um talento de origem a mais, à escolha (anote o talento)."]]},
  orc:{name:"Orc",src:"Livro do Jogador 2024",speed:9,size:"Médio",bonus:{},dark:36,langs:["Comum","+2 à escolha"],
    traits:[["Surto de Adrenalina","Ação bônus: Disparada e PV temporários iguais à proficiência. Usos: proficiência por descanso curto ou longo."],["Visão no Escuro","36 m."],["Resistência Implacável","Ao cair a 0 PV sem morrer, fica com 1 PV. 1 vez por descanso longo."]],
    res:[{id:"adren",name:"Surto de Adrenalina",max:()=>PROF,rest:"short"},{id:"relentless",name:"Resistência Implacável",max:()=>1,rest:"long"}]},
  tiefling:{name:"Tiefling",src:"Livro do Jogador 2024",speed:9,size:"Médio ou Pequeno",bonus:{},dark:18,langs:["Comum","+2 à escolha"],
    traits:[["Visão no Escuro","18 m."],["Presença de Outro Mundo","Conhece o truque Taumaturgia."]],
    subs:{infernal:{name:"Legado Infernal",bonus:{},traits:[["Legado Ínfero","Resistência a fogo; truque Raio de Fogo; Repreensão Infernal no 3º e Escuridão no 5º."]]},
          abissal:{name:"Legado Abissal",bonus:{},traits:[["Legado Ínfero","Resistência a veneno; truque Rajada de Veneno; Raio Nauseante no 3º e Imobilizar Pessoa no 5º."]]},
          ctonico:{name:"Legado Ctônico",bonus:{},traits:[["Legado Ínfero","Resistência a necrótico; truque Toque Arrepiante; Vitalidade Falsa no 3º e Raio do Enfraquecimento no 5º."]]}}}
};
/* antecedentes 2024: [nome, perícias, ferramenta, talento de origem, atributos que pode aumentar] */
const BGS24 = {
  acolito:["Acólito",["Intuição","Religião"],"Suprimentos de caligrafia","Talento de origem: Iniciado em Magia (Clérigo)",["int","sab","car"]],
  artesao:["Artesão",["Investigação","Persuasão"],"Uma ferramenta de artesão","Talento de origem: Artífice",["for","des","int"]],
  charlatao:["Charlatão",["Enganação","Prestidigitação"],"Kit de falsificação","Talento de origem: Habilidoso",["des","con","car"]],
  criminoso:["Criminoso",["Prestidigitação","Furtividade"],"Ferramentas de ladrão","Talento de origem: Alerta",["des","con","int"]],
  artista:["Artista",["Acrobacia","Atuação"],"Um instrumento musical","Talento de origem: Músico",["for","des","car"]],
  fazendeiro:["Fazendeiro",["Adestrar Animais","Natureza"],"Ferramentas de carpinteiro","Talento de origem: Vigoroso",["for","con","sab"]],
  guarda:["Guarda",["Atletismo","Percepção"],"Um kit de jogo","Talento de origem: Alerta",["for","int","sab"]],
  guia:["Guia",["Furtividade","Sobrevivência"],"Ferramentas de cartógrafo","Talento de origem: Iniciado em Magia (Druida)",["des","con","sab"]],
  eremita:["Eremita",["Medicina","Religião"],"Kit de herbalismo","Talento de origem: Curandeiro",["con","sab","car"]],
  mercador:["Mercador",["Adestrar Animais","Persuasão"],"Ferramentas de navegador","Talento de origem: Sortudo",["con","int","car"]],
  nobre:["Nobre",["História","Persuasão"],"Um kit de jogo","Talento de origem: Habilidoso",["for","int","car"]],
  sabio:["Sábio",["Arcanismo","História"],"Suprimentos de caligrafia","Talento de origem: Iniciado em Magia (Mago)",["con","int","sab"]],
  marinheiro:["Marinheiro",["Acrobacia","Percepção"],"Ferramentas de navegador","Talento de origem: Brigão de Taverna",["for","des","sab"]],
  escriba:["Escriba",["Investigação","Percepção"],"Suprimentos de caligrafia","Talento de origem: Habilidoso",["des","int","sab"]],
  soldado:["Soldado",["Atletismo","Intimidação"],"Um kit de jogo","Talento de origem: Atacante Selvagem",["for","des","con"]],
  andarilho:["Andarilho",["Intuição","Furtividade"],"Ferramentas de ladrão","Talento de origem: Sortudo",["des","sab","car"]]
};
const ORIGIN_FEATS = {
  "Alerta":"Soma a proficiência à iniciativa e pode trocar de iniciativa com um aliado voluntário.",
  "Artífice":"Proficiência em 3 ferramentas de artesão, 20% de desconto em itens não mágicos e fabricação rápida de itens simples num descanso longo.",
  "Habilidoso":"Proficiência em 3 perícias ou ferramentas à escolha.",
  "Músico":"Proficiência em 3 instrumentos; ao fim de um descanso, dá Inspiração Heroica a aliados que ouviram sua música (quantidade = proficiência).",
  "Vigoroso":"+2 PV máximos por nível de personagem.",
  "Iniciado em Magia (Clérigo)":"2 truques e 1 magia de 1º nível da lista do clérigo; conjura essa magia 1 vez por descanso longo sem espaço.",
  "Iniciado em Magia (Druida)":"2 truques e 1 magia de 1º nível da lista do druida; conjura essa magia 1 vez por descanso longo sem espaço.",
  "Iniciado em Magia (Mago)":"2 truques e 1 magia de 1º nível da lista do mago; conjura essa magia 1 vez por descanso longo sem espaço.",
  "Curandeiro":"Gasta um uso de kit de primeiros socorros para curar com um dado de vida + proficiência; rola de novo 1 nos dados de cura.",
  "Sortudo":"Pontos de sorte iguais à proficiência por descanso longo: dá vantagem a si ou desvantagem a quem ataca você.",
  "Brigão de Taverna":"Ataque desarmado de 1d4 + FOR, rola de novo 1 no dano, empurra 1,5 m uma vez por turno e usa móveis como arma.",
  "Atacante Selvagem":"Uma vez por turno, ao acertar com arma, rola os dados de dano duas vezes e usa o melhor."
};
const BG_FEATURE24 = Object.fromEntries(Object.entries(BGS24).map(([k,b])=>[k,ORIGIN_FEATS[b[3].replace("Talento de origem: ","")]||""]));
const STYLES24 = {
  defesa:["Defesa","+1 na CA usando armadura média ou pesada."],
  duelismo:["Duelismo","+2 no dano com arma corpo a corpo em uma mão, sem outra arma."],
  gwf:["Combate com Armas Grandes","Com arma de duas mãos ou versátil usada com as duas mãos, 1 e 2 nos dados de dano contam como 3."],
  protecao:["Proteção","Reação com escudo: impõe desvantagem a ataques contra um aliado a até 1,5 m até o início do seu turno."],
  interceptacao:["Interceptação","Reação, com escudo ou arma: reduz o dano de um aliado a até 1,5 m em 1d10 + proficiência."],
  arqueria:["Arquearia","+2 nos ataques com armas à distância."],
  cegas:["Combate às Cegas","Percepção às cegas de 3 m."],
  arremesso:["Combate com Arremesso","+2 no dano com armas de arremesso e saca a arma como parte do ataque."],
  duasarmas:["Combate com Duas Armas","Soma o modificador de atributo no dano do ataque extra da arma leve."],
  desarmado:["Combate Desarmado","Golpe desarmado de 1d6 + FOR (1d8 sem nada nas mãos) e 1d4 por turno a quem você agarra."],
  abencoado:["Guerreiro Abençoado","No lugar de um estilo: 2 truques de clérigo, com Carisma."]
};
const PAL_SLOTS24 = Object.assign({}, PAL_SLOTS, {1:[2]});
const PREP24 = [0,2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15];
const CLASS_FEATS24 = [
  ["Conjuração","Carisma. CD = 8 + prof + CAR. Magias preparadas pela tabela 2024 (troca uma a cada descanso longo). Espaços: __SLOTS__.",1],
  ["Cura pelas Mãos","Ação bônus, toque: reserva de 5 × nível de paladino em PV (__LAY__ agora) por descanso longo. Gastar 5 pontos remove a condição envenenado.",1],
  ["Maestria em Armas","Usa a propriedade de maestria de 2 tipos de arma (troca num descanso longo): __MASTERY__",1],
  ["Estilo de Luta","__STYLE__",2],
  ["Destruição do Paladino","Destruição Divina fica sempre preparada e pode ser conjurada 1 vez por descanso longo sem gastar espaço.",2],
  ["Destruição Divina","Magia, ação bônus logo após acertar com arma corpo a corpo ou desarmado: 2d8 radiante (+1d8 por nível acima do 1º), +1d8 contra corruptor ou morto-vivo.",2],
  ["Canalizar Divindade","2 usos (3 no 11º); recupera 1 no descanso curto e todos no longo. Opções: Sentido Divino, Voto de Inimizade e, no 9º, Abjurar Inimigos.",3],
  ["Sentido Divino","Ação bônus, gasta Canalizar Divindade: por 10 minutos sabe onde há celestiais, corruptores e mortos-vivos a até 18 m, e lugares consagrados ou profanados.",3],
  ["Voto de Inimizade","Ao usar a ação de Ataque, gasta Canalizar Divindade: vantagem nos ataques contra uma criatura a até 9 m por 1 minuto. Se ela cair a 0 PV, pode passar o voto para outra.",3],
  ["Incremento no Valor de Habilidade","__ASI__",4],
  ["Ataque Extra","Dois ataques sempre que usar a ação de Ataque.",5],
  ["Montaria Fiel","Convocar Montaria fica sempre preparada e pode ser conjurada 1 vez por descanso longo sem gastar espaço.",5],
  ["Aura de Proteção","Você e aliados a até __AURA_R__ somam seu mod. de Carisma (mín. +1) nos testes de resistência, enquanto você não estiver incapacitado.",6],
  ["Vingador Implacável","Ao acertar um ataque de oportunidade, o deslocamento do alvo vira 0 e você move até metade do seu, na mesma reação, sem provocar ataques de oportunidade.",7],
  ["Abjurar Inimigos","Ação, gasta Canalizar Divindade: até CAR criaturas a até 18 m fazem SAB ou ficam amedrontadas por 1 minuto, podendo só se mover, agir ou usar ação bônus por turno.",9],
  ["Aura de Coragem","Você e aliados a até __AURA_R__ têm imunidade à condição amedrontado enquanto você não estiver incapacitado.",10],
  ["Golpes Radiantes","Todo acerto com arma corpo a corpo ou ataque desarmado causa +1d8 radiante.",11],
  ["Toque Restaurador","Ao usar Cura pelas Mãos, gaste 5 pontos para remover uma destas condições: cego, enfeitiçado, surdo, amedrontado, paralisado ou atordoado.",14],
  ["Alma da Vingança","Quando a criatura sob seu Voto de Inimizade ataca, você pode usar a reação para um ataque corpo a corpo com arma contra ela, se estiver ao alcance.",15],
  ["Expansão de Aura","Suas auras passam a alcançar 9 m.",18],
  ["Anjo Vingador","Ação bônus, 1 vez por descanso longo (ou gastando um espaço de 5º): por 10 minutos tem asas (voo 18 m) e uma aura de ameaça de 9 m que amedronta inimigos (SAB) e dá vantagem nos ataques contra eles.",20]
];
/* maestria em armas (2024): propriedade por arma e resumo */
const MASTERY = {"Adaga":"Ágil","Azagaia":"Lentidão","Bordão":"Derrubar","Clava grande":"Empurrar","Foice curta":"Ágil","Lança":"Debilitar","Maça":"Debilitar","Machadinha":"Irritar","Martelo leve":"Ágil","Porrete":"Lentidão",
  "Arco curto":"Irritar","Besta leve":"Lentidão","Dardo":"Irritar","Funda":"Lentidão","Alabarda":"Trespassar","Cimitarra":"Ágil","Chicote":"Lentidão","Espada curta":"Irritar","Espada grande":"Raspão","Espada longa":"Debilitar",
  "Glaive":"Raspão","Lança de montaria":"Derrubar","Lança longa":"Empurrar","Maça estrela":"Debilitar","Machado grande":"Trespassar","Machado de batalha":"Derrubar","Malho":"Derrubar","Mangual":"Debilitar","Martelo de guerra":"Empurrar",
  "Picareta de guerra":"Debilitar","Rapieira":"Irritar","Tridente":"Derrubar","Arco longo":"Lentidão","Besta de mão":"Irritar","Besta pesada":"Empurrar","Mosquete":"Lentidão","Pistola":"Irritar","Zarabatana":"Irritar","Rede":null};
const MASTERY_DESC = {"Ágil":"o ataque extra da arma leve entra na ação de Ataque, sem gastar ação bônus","Lentidão":"ao acertar e causar dano, o alvo perde 3 m de deslocamento até o seu próximo turno",
  "Derrubar":"ao acertar, o alvo faz CON (CD 8 + mod. + prof) ou cai derrubado","Empurrar":"ao acertar, empurra o alvo Grande ou menor 3 m para longe","Debilitar":"ao acertar, o alvo tem desvantagem no próximo ataque antes do seu turno",
  "Irritar":"ao acertar e causar dano, você tem vantagem no próximo ataque contra ele","Trespassar":"ao acertar, faz um ataque contra outra criatura a até 1,5 m dela (1 vez por turno)","Raspão":"ao errar, causa dano igual ao modificador de atributo"};
function masteryText(){ const m=(S.mastery||[]).filter(n=>MASTERY[n]); return m.length?m.map(n=>`${n} (${MASTERY[n]}: ${MASTERY_DESC[MASTERY[n]]})`).join("; ")+".":"escolha 2 armas no Modo de edição."; }
function mTag(n){ return S.rules==="2024"&&(S.mastery||[]).includes(n)&&MASTERY[n]?` <span class="tag cls" title="${MASTERY_DESC[MASTERY[n]]}">${MASTERY[n]}</span>`:""; }
SPELLS["Destruição Divina"]=[1,false,"Ação bônus, logo após acertar com arma corpo a corpo. 2d8 radiante, +1d8 por nível acima do 1º, +1d8 contra corruptor ou morto-vivo."];
NOT_PAL.push("Destruição Divina");
const RS = {
  "2014":{races:Object.assign({},RACES),bgs:Object.assign({},BGS),bgf:Object.assign({},BG_FEATURE),styles:Object.assign({},STYLES),slots:Object.assign({},PAL_SLOTS),feats:CLASS_FEATS.slice()},
  "2024":{races:RACES24,bgs:BGS24,bgf:BG_FEATURE24,styles:STYLES24,slots:PAL_SLOTS24,feats:CLASS_FEATS24}
};
let RULESET="2014";
function applyRuleset(r){
  r=r==="2024"?"2024":"2014";
  if(RULESET!==r){ const sw=(o,src)=>{ for(const k of Object.keys(o)) delete o[k]; Object.assign(o,src); }; const R=RS[r];
    sw(RACES,R.races); sw(BGS,R.bgs); sw(BG_FEATURE,R.bgf); sw(STYLES,R.styles); sw(PAL_SLOTS,R.slots); CLASS_FEATS.splice(0,CLASS_FEATS.length,...R.feats);
    ACTIVE["Voto de Inimizade"]=r==="2024"?"Com a ação de Ataque":"Ação bônus"; ACTIVE["Cura pelas Mãos"]=r==="2024"?"Ação bônus":"Ação"; ACTIVE["Sentido Divino"]=r==="2024"?"Ação bônus":"Ação";
    ACTIVE["Abjurar Inimigos"]="Ação"; ACTIVE["Destruição do Paladino"]=null; RULESET=r; }
  if(!S) return;
  if(!RACES[S.race]){ S.race=Object.keys(RACES)[0]; S.subrace=firstSub(S.race); }
  else if(RACES[S.race].subs&&!RACES[S.race].subs[S.subrace]) S.subrace=firstSub(S.race);
  if(!BGS[S.bg]) S.bg=Object.keys(BGS)[0];
  if(!STYLES[S.style]) S.style="defesa";
  if(r==="2024"&&!S.bgAbil) S.bgAbil=defaultBgAbil(S.bg);
}
function defaultBgAbil(bg){ const ab=(BGS24[bg]||[])[4]||[]; const o=PAL_PRIORITY_ALL.filter(k=>ab.includes(k)); return o.length>=2?{[o[0]]:2,[o[1]]:1}:{}; }
const PAL_PRIORITY_ALL=["for","car","con","sab","des","int"];
function cdMax(){ return S.rules==="2024"?(LEVEL>=11?3:LEVEL>=3?2:0):(LEVEL>=3?1:0); }
function castLvl(){ return S.rules==="2024"?1:2; }
function rulesTag(o){ return (o||S).rules==="2024"?" · 2024":""; }
function goliathStone(){ return S.race==="golias"&&(S.rules!=="2024"||S.subrace==="pedra"); }
function stoneMax(){ return S.rules==="2024"?PROF:1; }
function stoneLeftN(){ return stoneMax()-(+((S.raceUsed||{}).stone)||0); }
function cdText(){ const m=cdMax(), u=+S.used.cd||0; return u<m?`Usa o Canalizar Divindade (${m-u} de ${m} restante${m-u>1?"s":""}).`:`Canalizar Divindade esgotado. ${S.rules==="2024"?"Volta 1 uso no descanso curto.":"Volta no descanso curto."}`; }

/* =================== ESTADO =================== */
const KEY = "ficha-paladino-vinganca-v2";
const DEFAULT = {
  mode:"edit", rules:"2014", mastery:[], level:7, featsTaken:[], name:"Ragnar", player:"", align:"Leal e Neutro",
  race:"golias", subrace:"", raceAttrChoice:[], raceSkillChoice:[],
  bg:"soldado", bgSwap:{"Atletismo":"Percepção"}, clsSkills:["Persuasão","Intuição"],
  method:"pointbuy", base:{for:15,des:8,con:14,int:8,sab:10,car:15}, asi:{for:1,des:0,con:0,int:0,sab:0,car:1},
  style:"defesa", armor:"placas", shield:true, acMagic:0, w1:"espadaLonga", w1m:0, w2:"azagaia",
  inv:[], extraSpells:[], cantrips:[], prepared:["Bênção","Escudo da Fé","Comando","Proteção contra o Bem e Mal","Restauração Menor","Ajuda"],
  hpMethod:"avg", hpRolls:36,
  hp:null, temp:0, hdUsed:0, death:{s:0,f:0},
  used:{slot1:0,slot2:0,cd:0,lay:0,sense:0}, raceUsed:{},
  vow:{active:false,target:"",round:0}, conc:null, lastDmg:0, grip2:false,
  xp:23000, insp:false, traits:"", ideals:"", bonds:"", flaws:"", specialty:"",
  gp:0,sp:0,cp:0,ep:0,pl:0,equip:"Placas, escudo, espada longa, 5 azagaias, símbolo sagrado, pacote de aventureiro, insígnia de patente, kit de jogo.",notes:"",
  log:[]
};
/* conta: declarada antes do primeiro save() */
const AUTH={in:false,user:null,db:null,dl:null,id:null,name:"",cloud:false,lkey:KEY,t:null};
let S;
try{ S = Object.assign(structuredClone(DEFAULT), JSON.parse(localStorage.getItem(KEY)||"{}")); }catch(e){ S = structuredClone(DEFAULT); }
const UI = {adv:false,dis:false,crit:false,screen:"login",cid:"ragnar"};
if(!S.name) S.name="Ragnar";
seedInv();
/* ===== conta e salvamento ===== */
const DOC=()=>"data/users/"+AUTH.id+"/"+(UI.cid||"ragnar");
const charLKey=()=>(!UI.cid||UI.cid==="ragnar")?AUTH.lkey:AUTH.lkey+"::"+UI.cid;
function save(){
  try{localStorage.setItem(charLKey(), JSON.stringify(S));}catch(e){}
  if(AUTH.in&&AUTH.cloud){ clearTimeout(AUTH.t); AUTH.t=setTimeout(pushCloud,700); }
}
function pushCloud(){ AUTH.t=null; if(!AUTH.cloud) return; AUTH.db.doc(DOC()).set(JSON.parse(JSON.stringify(S))).catch(()=>{ AUTH.cloud=false; toast("Não consegui salvar na conta. Salvando só neste aparelho."); paintUser(); }); }
const initial=n=>(n||"?").trim().charAt(0).toUpperCase()||"?";
function paintUser(){
  $("ub_name").textContent=AUTH.name||"Jogador"; $("ub_av").textContent=initial(AUTH.name);
  const sy=$("ub_sync"); sy.className="sync "+(AUTH.cloud?"ok":"off"); sy.textContent=AUTH.cloud?"Salvo na sua conta":"Salvo só neste aparelho";
}
function showLocal(why){ $("lg_wait").classList.add("hide"); $("lg_local").classList.remove("hide"); if(why) $("lg_note").textContent=why; }
async function initAuth(){
  const c=window.claude, BE=window.MESA_BACKEND||{};
  if(BE.tipo==="firebase") return initAuthGoogle();
  if(!c||!c.use){ showLocal("Abrindo fora do Claude: a ficha fica salva só neste navegador."); return; }
  const slow=setTimeout(()=>showLocal(""),9000);
  try{
    const u=await c.use("user"); clearTimeout(slow);
    if(!u){ showLocal("Não consegui identificar sua conta. A ficha fica salva só neste navegador."); return; }
    AUTH.user=u; const me=await u.me(); AUTH.name=(me&&me.name)||"";
    $("lg_name").textContent=AUTH.name||"Jogador"; $("lg_av").textContent=initial(AUTH.name);
    $("lg_wait").classList.add("hide"); $("lg_local").classList.add("hide"); $("lg_acc").classList.remove("hide"); $("lg_go").focus();
  }catch(e){ clearTimeout(slow); showLocal("Não consegui identificar sua conta. A ficha fica salva só neste navegador."); }
}
/* login com Google (site próprio no GitHub Pages; ver js/00-backend.js) */
async function initAuthGoogle(){
  const BE=window.MESA_BACKEND, slow=setTimeout(()=>showLocal("O login está demorando. Você pode entrar só neste aparelho."),12000);
  let u=null; try{ u=await BE.pronto(); }catch(e){}
  clearTimeout(slow); paintGoogle(u);
}
function paintGoogle(u){
  $("lg_wait").classList.add("hide");
  if(u){
    AUTH.name=u.displayName||(u.email||"").split("@")[0]||"";
    $("lg_name").textContent=AUTH.name||"Jogador"; $("lg_av").textContent=initial(AUTH.name);
    $("lg_google").classList.add("hide"); $("lg_local").classList.add("hide");
    $("lg_acc").classList.remove("hide"); $("lg_trocar").classList.remove("hide");
    $("lg_note").textContent="Sua ficha fica salva na sua conta Google: cada jogador vê só as próprias fichas, em qualquer aparelho.";
    claude.use("user").then(x=>{ AUTH.user=x; }); $("lg_go").focus();
  } else {
    AUTH.user=null; $("lg_acc").classList.add("hide"); $("lg_trocar").classList.add("hide");
    $("lg_google").classList.remove("hide"); $("lg_local").classList.remove("hide");
    $("lg_note").textContent="Entre com sua conta Google (Gmail) para guardar as fichas na nuvem e jogar em campanha. Sem conta, a ficha fica só neste navegador.";
    $("lg_google").focus();
  }
}
async function loginGoogle(){
  const b=$("lg_google"); b.disabled=true;
  try{ const u=await window.MESA_BACKEND.entrar(); if(u){ paintGoogle(u); AUTH.user=await claude.use("user"); doLogin(); } }
  catch(e){ const c=e&&e.code||""; toast(c==="auth/popup-closed-by-user"||c==="auth/cancelled-popup-request"?"Login cancelado":c==="auth/unauthorized-domain"?"Este endereço ainda não foi autorizado no Firebase":"Não consegui entrar com o Google"); }
  b.disabled=false;
}
async function trocarConta(){ try{ await window.MESA_BACKEND.sair(); }catch(e){} AUTH.id=null; AUTH.db=null; AUTH.cloud=false; paintGoogle(null); }
function loadFrom(o){ try{ o=structuredClone(o); }catch(e){ o=JSON.parse(JSON.stringify(o)); } S=Object.assign(structuredClone(DEFAULT),o); if(!S.name) S.name="Ragnar"; syncLevel(); seedInv(); }
async function doLogin(local){
  const b=$("lg_go"); b.disabled=true; b.innerHTML='<span class="spin"></span>Entrando…';
  AUTH.cloud=false; UI.cid="ragnar";
  if(!local&&AUTH.user){
    try{
      AUTH.id=await AUTH.user.id(); AUTH.lkey=KEY+":"+AUTH.id;
      const mine=localStorage.getItem(AUTH.lkey); if(mine) loadFrom(JSON.parse(mine));
    }catch(e){}
    try{
      const db=await claude.use("db");
      if(db&&AUTH.id){
        AUTH.db=db;
        const snap=await Promise.race([db.doc(DOC()).get(), new Promise((_,r)=>setTimeout(()=>r("t"),10000))]);
        if(snap.exists){ loadFrom(snap.data()); AUTH.cloud=true; }
        else if(!(snap.metadata&&snap.metadata.fromCache)){ AUTH.cloud=true; pushCloud(); }
      }
    }catch(e){}
    if(!AUTH.cloud) toast("Sem conexão com a conta: salvando só neste aparelho");
  }
  try{ AUTH.dl=window.claude&&await claude.use("downloads"); }catch(e){ AUTH.dl=null; }
  AUTH.in=true; b.disabled=false; b.textContent="Entrar";
  try{localStorage.setItem(AUTH.lkey, JSON.stringify(S));}catch(e){}
  paintUser(); goto("menu");
}
function logout(){
  if(AUTH.t){ clearTimeout(AUTH.t); pushCloud(); }
  AUTH.in=false; UI.screen="login"; renderAll(); window.scrollTo(0,0);
  toast("Você saiu. Clique em Entrar para voltar.");
}
let dlgCb=null;
function ask(text,okLabel,cb){ $("dlg_t").textContent=text; $("dlg_ok").textContent=okLabel; dlgCb=cb; $("dlg").classList.remove("hide"); $("dlg_ok").focus(); }
function dlgClose(ok){ $("dlg").classList.add("hide"); const f=dlgCb; dlgCb=null; if(ok&&f) f(); }

/* =================== CÁLCULOS =================== */
const $ = id => document.getElementById(id);
const sgn = n => (n>=0?"+":"")+n;
const mod = v => Math.floor((v-10)/2);
function raceObj(){ return RACES[S.race]; }
function subObj(){ const r=raceObj(); return r.subs ? r.subs[S.subrace] : null; }
function firstSub(k){ const r=RACES[k]; return r.subs ? Object.keys(r.subs)[0] : ""; }
function raceBonus(){
  const b={for:0,des:0,con:0,int:0,sab:0,car:0}, r=raceObj(), s=subObj();
  if(S.rules==="2024"){ const ab=(BGS[S.bg]||[])[4]||[]; for(const k in (S.bgAbil||{})) if(ab.includes(k)) b[k]+=Math.max(0,Math.min(2,+S.bgAbil[k]||0)); return b; }
  for(const src of [r.bonus||{}, s?s.bonus:{}]) for(const k in src) b[k]+=src[k];
  if(attrChoiceN()) (S.raceAttrChoice||[]).forEach(k=>b[k]+=1);
  return b;
}
function attrChoiceN(){ const r=raceObj(), s=subObj(); return (s&&s.attrChoice)||r.attrChoice||0; }
function skillChoiceN(){ const r=raceObj(), s=subObj(); return (s&&s.skillChoice)||r.skillChoice||0; }
function score(k){ return (+S.base[k]||0) + raceBonus()[k] + (+S.asi[k]||0); }
function M(k){ return mod(score(k)); }
function speed(){ const r=raceObj(), s=subObj(); let sp=(s&&s.speed)||r.speed; const w=wornArmor(); if(w && w.a.kind==="pesada" && w.a.str && score("for")<w.a.str && S.race!=="anao") sp-=3; return sp; }
function raceTraits(){ const r=raceObj(), s=subObj(); return [...(r.traits||[]), ...(s&&s.traits||[])]; }
function raceRes(){ return raceObj().res||[]; }

/* fontes de perícias: mapa perícia -> [fontes] */
function skillSources(){
  const src = {}; const add=(sk,t)=>{ if(!sk) return; (src[sk]=src[sk]||[]).push(t); };
  (raceObj().skills||[]).forEach(s=>add(s,"race"));
  if(skillChoiceN()) (S.raceSkillChoice||[]).forEach(s=>add(s,"race"));
  BGS[S.bg][1].forEach(s=>{
    if(src[s] && S.bgSwap && S.bgSwap[s]) add(S.bgSwap[s],"bg"); else add(s,"bg");
  });
  (S.clsSkills||[]).forEach(s=>add(s,"cls"));
  return src;
}
function profSkills(){ return Object.keys(skillSources()); }
function acParts(){
  const w=wornArmor(), sh=shieldOn(), parts=[]; let v;
  if(!w){ v=10+M("des"); parts.push(`10 + DES ${sgn(M("des"))} (sem armadura)`); }
  else { const a=w.a, dx=a.kind==="pesada"?0:a.kind==="media"?Math.min(M("des"),2):M("des");
    v=a.base+dx+(w.x.m||0); parts.push(`${w.it.n} ${a.base}${a.kind!=="pesada"?` + DES ${sgn(dx)}`:""}${w.x.m?` + ${w.x.m} mágico`:""}`); }
  if(sh){ v+=2+(sh.m||0); parts.push(`escudo +${2+(sh.m||0)}`); }
  if(S.style==="defesa"&&w){ v+=1; parts.push("Defesa +1"); }
  if(+S.acMagic){ v+=+S.acMagic; parts.push(`outros ${sgn(+S.acMagic)}`); }
  if(S.conc==="Escudo da Fé"){ v+=2; parts.push("Escudo da Fé +2"); }
  return {v,parts};
}
function ac(){ return acParts().v; }
function hpMax(){
  const con=M("con"); const per=(raceObj().hpPerLevel||0)+((subObj()&&subObj().hpPerLevel)||0);
  const base = S.hpMethod==="manual" ? 10 + (+S.hpRolls||0) : 10 + 6*(LEVEL-1);
  return base + con*LEVEL + per*LEVEL;
}
function spellDC(){ return 8+PROF+M("car"); }
function prepLimit(){ return S.rules==="2024"?PREP24[LEVEL]:LEVEL<2?0:Math.max(1, M("car") + Math.floor(LEVEL/2)); }
function aura(){ return LEVEL>=6?Math.max(1, M("car")):0; }
function senseMax(){ return 1+Math.max(0,M("car")); }
function pointCost(){ const c={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9}; let t=0, bad=false; ATTRS.forEach(([k])=>{ const v=+S.base[k]; if(c[v]===undefined) bad=true; else t+=c[v]; }); return {t,bad}; }

/* =================== VALIDAÇÕES =================== */
function warnings(){
  const w=[];
  if(S.method==="pointbuy"){ const p=pointCost(); if(p.bad) w.push("Na compra de pontos cada atributo base fica entre 8 e 15."); else if(p.t>27) w.push(`Compra de pontos: ${p.t} de 27 pontos gastos.`); }
  if(S.method==="array"){ const a=ATTRS.map(([k])=>+S.base[k]).sort((x,y)=>y-x).join(","); if(a!=="15,14,13,12,10,8") w.push("Matriz padrão: use exatamente 15, 14, 13, 12, 10 e 8."); }
  const asiSum=ATTRS.reduce((t,[k])=>t+(+S.asi[k]||0),0); if(asiSum!==asiPoints()) w.push(`Incrementos de atributo: ${asiSum} de ${asiPoints()} pontos distribuídos.`);
  if(S.rules==="2024"){ const ab=(BGS[S.bg]||[])[4]||[]; const v=Object.entries(S.bgAbil||{}).filter(([k,x])=>ab.includes(k)&&+x>0).map(([,x])=>+x).sort().join(","); if(v!=="1,2"&&v!=="1,1,1") w.push("Antecedente (2024): distribua +2 e +1, ou +1 em três, entre os atributos do antecedente."); if((S.mastery||[]).length!==2) w.push("Maestria em armas (2024): escolha 2 armas no passo Combate."); }
  if(LEVEL<castLvl()&&(S.prepared||[]).length) w.push("No 1º nível o paladino ainda não conjura magias.");
  ATTRS.forEach(([k,n])=>{ if((+S.asi[k]||0)>0 && score(k)>20) w.push(`${n} passou de 20 com o incremento.`); });
  if(attrChoiceN() && (S.raceAttrChoice||[]).length!==attrChoiceN()) w.push(`Escolha ${attrChoiceN()} atributos para o +1 da espécie.`);
  if(skillChoiceN() && (S.raceSkillChoice||[]).length!==skillChoiceN()) w.push(`Escolha ${skillChoiceN()} perícia(s) da espécie.`);
  if((S.clsSkills||[]).length!==2) w.push("Escolha 2 perícias de classe.");
  const src=skillSources(); for(const k in src) if(src[k].length>1) w.push(`${k} vem de duas fontes (${src[k].map(srcName).join(" e ")}). Pela regra do Livro do Jogador, troque uma delas por outra perícia.`);
  const prepN=(S.prepared||[]).length; if(prepN>prepLimit()) w.push(`Magias preparadas: ${prepN} de ${prepLimit()}.`);
  const wa=wornArmor(); if(wa && wa.a.str && score("for")<wa.a.str) w.push(`${wa.it.n} pede Força ${wa.a.str}: deslocamento cai 3 m.`);
  if(S.style==="protecao" && !shieldOn()) w.push("O estilo Proteção exige escudo empunhado.");
  if(raceObj().homebrew) w.push("Meio-Gigante é homebrew: peça aprovação ao Mestre.");
  return w;
}
function srcName(t){ return {race:"espécie",bg:"antecedente",cls:"classe"}[t]; }

/* =================== RENDER: EDIÇÃO =================== */
function renderEdit(){
  $("e_name").value=S.name; $("e_player").value=S.player; $("e_align").value=S.align;
  $("e_race").innerHTML=Object.entries(RACES).map(([k,r])=>`<option value="${k}">${r.name}</option>`).join("");
  $("e_race").value=S.race;
  const r=raceObj();
  if(r.subs){ $("e_sub").classList.remove("hide"); $("e_sub").innerHTML=Object.entries(r.subs).map(([k,s])=>`<option value="${k}">${s.name}</option>`).join(""); if(!r.subs[S.subrace]) S.subrace=firstSub(S.race); $("e_sub").value=S.subrace; } else $("e_sub").classList.add("hide");
  $("e_raceSrc").innerHTML = r.homebrew ? `<div class="warn">⚠️ ${r.src}. Leve ao Mestre antes de usar.</div>` : `<div class="small">Fonte: ${r.src}</div>`;
  // escolhas da espécie
  let ch="";
  if(attrChoiceN()){ ch+=`<div class="small" style="margin-top:6px">+1 em ${attrChoiceN()} atributos:</div><div class="chips">`+ATTRS.filter(([k])=>!(S.race==="meioelfo"&&k==="car")).map(([k,n])=>`<label><input type="checkbox" ${S.raceAttrChoice.includes(k)?"checked":""} onchange="toggleArr('raceAttrChoice','${k}',${attrChoiceN()},this)"> ${n}</label>`).join("")+`</div>`; }
  if(skillChoiceN()){ const owned=profSkills(); ch+=`<div class="small" style="margin-top:6px">${skillChoiceN()} perícia(s) da espécie:</div><div class="chips">`+SKILLS.map(([s])=>{const mine=S.raceSkillChoice.includes(s); const lock=!mine&&owned.includes(s); return `<label class="${lock?'locked':''}"><input type="checkbox" ${mine?"checked":""} ${lock?"disabled":""} onchange="toggleArr('raceSkillChoice','${s}',${skillChoiceN()},this)"> ${s}</label>`}).join("")+`</div>`; }
  $("e_raceChoices").innerHTML=ch;
  const rb=raceBonus();
  $("e_raceTraits").innerHTML = `<li><b>Atributos:</b> ${ATTRS.filter(([k])=>rb[k]).map(([k])=>ATTR_ABBR[k]+" "+sgn(rb[k])).join(", ")||"—"} · <b>Tamanho:</b> ${r.size} · <b>Deslocamento:</b> ${String((subObj()&&subObj().speed)||r.speed).replace(".",",")} m</li>` + raceTraits().map(([n,d])=>`<li><b>${n}.</b> ${d}</li>`).join("") + (r.info?`<li>${r.info}</li>`:"");

  // antecedente
  $("e_bg").innerHTML=Object.entries(BGS).map(([k,b])=>`<option value="${k}">${b[0]}</option>`).join(""); $("e_bg").value=S.bg;
  const b=BGS[S.bg]; $("e_bgInfo").innerHTML=`<b>Perícias:</b> ${b[1].join(", ")} · <b>Outras:</b> ${b[2]} · <b>Característica:</b> ${b[3]}`;
  // sobreposição espécie x antecedente: escolher substituta
  const raceSk=[...(r.skills||[]),...(skillChoiceN()?S.raceSkillChoice:[])];
  let sw="";
  b[1].forEach(s=>{ if(raceSk.includes(s)){
    S.bgSwap=S.bgSwap||{}; const cur=S.bgSwap[s]||"";
    const taken=new Set([...raceSk,...b[1],...(S.clsSkills||[])]);
    sw+=`<div class="note">Você já tem <b>${s}</b> pela espécie. O Livro do Jogador manda escolher outra perícia no lugar: <select onchange="S.bgSwap['${s}']=this.value;save();renderAll()"><option value="">— escolha —</option>${SKILLS.map(([x])=>x).filter(x=>x===cur||!taken.has(x)).map(x=>`<option ${x===cur?"selected":""}>${x}</option>`).join("")}</select></div>`;
  }});
  $("e_bgSwap").innerHTML=sw;

  // personalidade
  $("e_xp").value=S.xp;
  const T=BG_TABLES[S.bg];
  const opt=(arr,cur)=>`<option value="">— escolher —</option>`+arr.map((x,i)=>`<option value="${i}" ${x===cur?"selected":""}>${i+1}. ${x}</option>`).join("");
  if(T){
    const tl=(S.traits||"").split("\n");
    $("e_persTables").innerHTML=`<p class="small">Tabelas do ${b[0]} (Livro do Jogador). Escolha ou escreva o seu nas caixas abaixo.</p>
      <div class="grid" style="gap:4px">
      <label>Especialidade <select onchange="S.specialty=this.value;save();renderAll()"><option value="">—</option>${T.spec.map(x=>`<option ${x===S.specialty?"selected":""}>${x}</option>`).join("")}</select></label>
      <label>Traço 1 <select style="max-width:100%" onchange="setTrait(0,this.value)">${opt(T.traits,tl[0])}</select></label>
      <label>Traço 2 <select style="max-width:100%" onchange="setTrait(1,this.value)">${opt(T.traits,tl[1])}</select></label>
      <label>Ideal <select style="max-width:100%" onchange="if(this.value!=='')S.ideals=BG_TABLES[S.bg].ideals[+this.value];save();renderAll()">${opt(T.ideals,S.ideals)}</select></label>
      <label>Vínculo <select style="max-width:100%" onchange="if(this.value!=='')S.bonds=BG_TABLES[S.bg].bonds[+this.value];save();renderAll()">${opt(T.bonds,S.bonds)}</select></label>
      <label>Defeito <select style="max-width:100%" onchange="if(this.value!=='')S.flaws=BG_TABLES[S.bg].flaws[+this.value];save();renderAll()">${opt(T.flaws,S.flaws)}</select></label>
      </div>`;
  } else $("e_persTables").innerHTML=`<p class="small">Escreva a personalidade usando as tabelas do ${b[0]} no Livro do Jogador.</p>`;
  $("e_traits").value=S.traits||""; $("e_ideals").value=S.ideals||""; $("e_bonds").value=S.bonds||""; $("e_flaws").value=S.flaws||"";

  // perícias de classe
  const src=skillSources();
  $("e_clsSkills").innerHTML=CLASS_SKILLS.map(s=>{ const mine=(S.clsSkills||[]).includes(s); const other=(src[s]||[]).filter(t=>t!=="cls"); const lock=!mine&&(other.length>0||(S.clsSkills||[]).length>=2);
    return `<label class="${lock?'locked':''}"><input type="checkbox" ${mine?"checked":""} ${lock?"disabled":""} onchange="toggleArr('clsSkills','${s}',2,this)"> ${s}${other.length?` <span class="tag ${other[0]}">${srcName(other[0])}</span>`:""}</label>`; }).join("");

  // atributos
  document.querySelectorAll("input[name=meth]").forEach(i=>i.checked=i.value===S.method);
  $("e_attrs").innerHTML=ATTRS.map(([k,n])=>`<tr><td>${n}</td>
    <td><input type="number" min="${S.method==='free'?1:8}" max="${S.method==='free'?20:15}" value="${S.base[k]}" onchange="S.base.${k}=+this.value;save();renderAll()"></td>
    <td>${rb[k]?sgn(rb[k]):"—"}</td>
    <td><input type="number" min="0" max="${asiPoints()}" ${asiPoints()?"":"disabled"} value="${S.asi[k]||0}" onchange="S.asi.${k}=Math.max(0,Math.min(asiPoints(),+this.value));save();renderAll()"></td>
    <td><b>${score(k)}</b></td><td><b style="color:var(--accent)">${sgn(M(k))}</b></td></tr>`).join("");
  let am="";
  if(S.method==="pointbuy"){ const p=pointCost(); am=`Pontos gastos: <b class="${p.t<=27&&!p.bad?'ok':''}">${p.bad?"?":p.t}</b> / 27 (custos: 8=0, 9=1, 10=2, 11=3, 12=4, 13=5, 14=7, 15=9)`; }
  else if(S.method==="array") am="Distribua 15, 14, 13, 12, 10 e 8.";
  else am="Digite os valores que você rolou (4d6, descarta o menor).";
  $("e_attrMsg").innerHTML=am;

  // combate
  $("e_style").innerHTML=Object.entries(STYLES).map(([k,s])=>`<option value="${k}">${s[0]}</option>`).join(""); $("e_style").value=S.style;
  $("e_acMagic").value=S.acMagic;
  $("e_combatWarn").innerHTML=`<p class="small">${STYLES[S.style][1]}</p>`;

  // magias
  const lim=prepLimit(), n=(S.prepared||[]).length;
  $("e_prepCount").innerHTML=LEVEL<castLvl()?"(a partir do 2º nível)":S.rules==="2024"?`(${n} de ${lim}, tabela 2024)`:`(${n} de ${lim}: CAR ${sgn(M("car"))} + ${Math.floor(LEVEL/2)})`;
  $("e_oathNote").textContent=OATH_SPELLS.length?`Sempre preparadas, não contam no limite: ${OATH_SPELLS.join(", ")}.`:(LEVEL<castLvl()?"O paladino começa a conjurar no 2º nível.":"As magias do Juramento de Vingança chegam no 3º nível.");
  $("e_clsNote").textContent=`Paladino nível ${LEVEL}${LEVEL>=3?", Juramento de Vingança":" (o juramento vem no 3º nível)"}. Bônus de proficiência ${sgn(PROF)}.`;
  $("e_asiTh").textContent=`Incrementos (+${asiPoints()} pts)`;
  $("e_asiNote").textContent=asiCount()?`Incrementos no Valor de Habilidade nos níveis ${ASI_LEVELS.filter(l=>l<=LEVEL).join(", ")}: +2 em um atributo ou +1 em dois (máximo 20)${(S.featsTaken||[]).length?`, ${S.featsTaken.length} trocado(s) por talento`:""}. Use "Subir de nível" para ser guiado.`:"O primeiro Incremento no Valor de Habilidade vem no 4º nível.";
  if(typeof wzEditButtons==="function") wzEditButtons();
  $("e_spells").innerHTML=Object.entries(SPELLS).filter(([s,d])=>!OATH_SPELLS.includes(s)&&!NOT_PAL.includes(s)&&d[0]<=maxSpellLevel()).sort((a,b)=>a[1][0]-b[1][0]||a[0].localeCompare(b[0])).map(([s,d])=>{
    const on=S.prepared.includes(s); const lock=!on&&n>=lim;
    return `<label class="${lock?'locked':''}" title="${d[2]}"><input type="checkbox" ${on?"checked":""} ${lock?"disabled":""} onchange="toggleArr('prepared','${s}',${lim},this)"><span>${s} <span class="small">${d[0]}º${d[1]?" · C":""}</span></span></label>`; }).join("");

  // PV
  document.querySelectorAll("input[name=hpm]").forEach(i=>i.checked=i.value===S.hpMethod);
  $("e_hpRolls").value=S.hpRolls; $("e_hpRolls").disabled=S.hpMethod!=="manual";
  $("e_hpInfo").innerHTML=`PV máximos: <b>${hpMax()}</b> (CON ${sgn(M("con"))} × ${LEVEL} níveis já somada)`;

  // resumo
  const sk=profSkills();
  $("e_summary").innerHTML=[
    ["Espécie", (subObj()?subObj().name:r.name)],["Antecedente",BGS[S.bg][0]],["CA",ac()],["PV máximos",hpMax()],["Iniciativa",sgn(M("des"))],
    ["Deslocamento",String(speed()).replace(".",",")+" m"],["CD de magia",spellDC()],["Ataque mágico",sgn(PROF+M("car"))],["Aura de Proteção",sgn(aura())],
    ["Sentido Divino",senseMax()+" usos"],["Magias preparadas",`${n}/${lim}`],["Perícias",sk.length]
  ].map(([a,b])=>`<div class="kv"><span>${a}</span><b>${b}</b></div>`).join("") + `<p class="small">${sk.sort().join(", ")}</p>`;
  const w=warnings();
  $("e_allWarn").innerHTML = w.length ? w.map(x=>`<div class="warn">${x}</div>`).join("") : `<div class="note">✔ Ficha consistente com as regras.</div>`;
}
function setTrait(i,v){ if(v==="") return; const t=(S.traits||"").split("\n"); while(t.length<2) t.push(""); t[i]=BG_TABLES[S.bg].traits[+v]; S.traits=t.join("\n").replace(/\n$/,""); save(); renderAll(); }
function renderSpellModal(){
  const box=$("spellModal"); if(!UI.spellModal){ box.innerHTML=""; return; }
  const lim=prepLimit(), n=(S.prepared||[]).length, cn=(S.cantrips||[]).length;
  const row=(name,desc,meta,checked,locked,fn)=>`<label class="pick ${locked?'locked':''}"><input type="checkbox" ${checked?"checked":""} ${locked?"disabled":""} onchange="${fn}"><div><b>${name}</b> ${meta}<div class="d">${desc}</div></div></label>`;
  let h=`<div class="modal-bg" onclick="if(event.target===this){UI.spellModal=false;renderAll();renderSpellModal()}"><div class="paper modal">
    <div class="modal-head"><h2 style="margin:0">Magias do paladino</h2><span class="small">Preparadas: <b>${n}/${lim}</b> · Truques: <b>${cn}/${CANTRIP_MAX}</b></span>
    <button class="primary" onclick="UI.spellModal=false;renderAll();renderSpellModal()">Concluir</button></div>
    <p class="small">${LEVEL<castLvl()?"No 1º nível o paladino ainda não conjura magias.":`No ${LEVEL}º nível você conjura magias até o ${maxSpellLevel()}º nível. As de juramento já vêm preparadas e não contam no limite (${S.rules==="2024"?"tabela 2024":`CAR ${sgn(M("car"))} + ${Math.floor(LEVEL/2)}`} = ${lim}). Você pode trocar a lista ao fim de cada descanso longo.`}</p>
    <h3>Truques</h3>
    <div class="note">O paladino do Livro do Jogador não tem truques. Eles só entram por outra fonte, que precisa de aprovação do Mestre: o estilo de luta <b>Guerreiro Abençoado</b> (Caldeirão de Tasha) dá 2 truques de clérigo, e o talento <b>Iniciado em Magia</b> dá 2 truques de uma classe. A lista abaixo é a de truques do clérigo.</div>`;
  h+=Object.entries(CANTRIPS).map(([x,c])=>{ const on=S.cantrips.includes(x); return row(x,c[0],'<span class="tag">truque</span>',on,!on&&cn>=CANTRIP_MAX,`toggleArr('cantrips','${x}',${CANTRIP_MAX},this);renderSpellModal()`); }).join("");
  Array.from({length:maxSpellLevel()},(_,i)=>i+1).forEach(l=>{
    h+=`<h3>${l}º nível</h3>`;
    h+=Object.entries(SPELLS).filter(([x,d])=>d[0]===l&&(OATH_SPELLS.includes(x)||!NOT_PAL.includes(x))).sort((a,b)=>a[0].localeCompare(b[0])).map(([x,d])=>{
      const oath=OATH_SPELLS.includes(x); const on=oath||S.prepared.includes(x);
      return row(x,d[2],`${oath?'<span class="tag cls">juramento, sempre preparada</span>':''}${d[1]?' <span class="conc">C</span>':''}`,on,oath||(!on&&n>=lim),`toggleArr('prepared','${x}',${lim},this);renderSpellModal()`);
    }).join("");
  });
  h+=`</div></div>`;
  const st=box.firstChild?box.firstChild.scrollTop:0;
  box.innerHTML=h; if(box.firstChild) box.firstChild.scrollTop=st;
}
function toggleArr(key,val,max,el){
  S[key]=S[key]||[]; const i=S[key].indexOf(val);
  if(el.checked){ if(i<0 && S[key].length<max) S[key].push(val); } else if(i>=0) S[key].splice(i,1);
  save(); renderAll();
}

/* =================== RENDER: USO =================== */
function renderHeader(){
  const r=raceObj(), s=subObj();
  $("hdrName").textContent = S.name || "Paladino sem nome";
  $("hdrSub").textContent = `${s?s.name:r.name} · Paladino ${LEVEL}${LEVEL>=3?" (Juramento de Vingança)":""}${S.rules==="2024"?" · regras 2024":""} · ${BGS[S.bg][0]} · ${S.align}`;
}
function grow(id){ const e=typeof id==="string"?$(id):id; if(!e) return; e.style.height="auto"; e.style.height=Math.max(e.scrollHeight+2, id==="s_equip"?170:64)+"px"; }
document.addEventListener("input",ev=>{ if(ev.target.closest&&ev.target.closest(".pers")) grow(ev.target); });
function renderXP(){
  const xp=+S.xp||0, el=$("s_xpNote"); if(!el) return;
  const next=XP_TABLE[LEVEL], cur=XP_TABLE[LEVEL-1];
  el.innerHTML = LEVEL>=20 ? "· nível máximo" : xp>=next ? `· já pode subir ao ${LEVEL+1}º! <button class="primary" style="font-size:11px;padding:0 6px" onclick="openLevelUp()">Subir</button>` : xp<cur ? `· abaixo do ${LEVEL}º (${cur.toLocaleString("pt-BR")})` : `· faltam ${(next-xp).toLocaleString("pt-BR")} p/ ${LEVEL+1}º`;
}
function renderUse(){
  if(S.hp===null||S.hp>hpMax()) S.hp=hpMax();
  const r=raceObj(), s=subObj(), b=BGS[S.bg], src=skillSources();
  // cabeçalho
  $("s_name").value=S.name; $("s_player").value=S.player; $("s_xp").value=S.xp;
  $("s_class").textContent=`Paladino ${LEVEL}${LEVEL>=3?" (Vingança)":""}${rulesTag()}`;
  $("s_bg").textContent=b[0]+(S.specialty?` (${S.specialty})`:"");
  $("s_race").textContent=s?s.name:r.name; $("s_align").textContent=S.align; renderXP();
  // atributos
  $("s_attrs").innerHTML=ATTRS.map(([k,n])=>`<div class="s-attr" title="Rolar teste de ${n}" onclick="rollD20('Teste de ${n}',${M(k)})"><div class="an">${n}</div><div class="am">${sgn(M(k))}</div><div class="as">${score(k)}</div></div>`).join("");
  $("s_insp").textContent=S.insp?"★":""; $("s_insp").classList.toggle("on",!!S.insp);
  // resistências
  const saves=["sab","car"];
  $("s_saves").innerHTML=ATTRS.map(([k,n])=>{ const p=saves.includes(k); const v=M(k)+(p?PROF:0)+aura();
    return `<button class="srow" onclick="rollD20('Resistência de ${n}',${v})"><i class="o ${p?'on':''}"></i><span class="v">${sgn(v)}</span><span>${n}</span></button>`; }).join("");
  $("s_auraNote").textContent=LEVEL>=6?`Inclui Aura de Proteção ${sgn(aura())}.`:"";
  // perícias
  $("s_skills").innerHTML=SKILLS.map(([sk,k])=>{ const v=skillMod(sk); const t=src[sk]||[];
    return `<button class="srow" onclick="rollD20('${sk}',${v})" title="${t.map(srcName).join(', ')}"><i class="o ${t.length?'on':''}"></i><span class="v">${sgn(v)}</span><span>${sk} <span class="k">(${ATTR_ABBR[k][0]+ATTR_ABBR[k].slice(1).toLowerCase()})</span></span></button>`; }).join("");
  $("s_passive").textContent=10+skillMod("Percepção");
  $("s_profs").innerHTML=`<p style="margin:2px 0"><b>Armaduras:</b> todas, escudos</p><p style="margin:2px 0"><b>Armas:</b> simples e marciais</p><p style="margin:2px 0"><b>Ferramentas e outras:</b> ${b[2]}</p><p style="margin:2px 0"><b>Idiomas:</b> ${(r.langs||["Comum"]).join(", ")}</p>`;
  // CA, iniciativa, deslocamento
  $("s_ac").textContent=ac(); $("s_acNote").textContent=S.conc==="Escudo da Fé"?"com Escudo da Fé":"";
  $("s_init").textContent=sgn(M("des")); $("s_speed").textContent=String(speed()).replace(".",",")+" m";
  // PV
  const mx=hpMax();
  $("s_hpMax").textContent=mx; $("s_hpCur").textContent=S.hp; $("s_temp").textContent=S.temp||"0";
  $("s_hpBar").style.width=Math.max(0,Math.min(100,S.hp/mx*100))+"%";
  const stoneLeft=goliathStone() && stoneLeftN()>0;
  $("s_stone").innerHTML = goliathStone() ? `<div class="res small"><span>🪨 Resistência de Pedra (1d12 ${sgn(M("con"))})</span>${stoneLeft?`<button onclick="stoneEndurance()" ${S.lastDmg>0?"":"disabled"}>Reduzir último dano${S.lastDmg?` (${S.lastDmg})`:""}</button>`:`<span>usada</span>`}</div>` : "";
  $("s_conc").innerHTML = S.conc ? `<div class="res small"><span>🔵 Concentrando em <b>${S.conc}</b></span><button onclick="S.conc=null;save();renderAll()">Encerrar</button></div>` : "";
  $("s_hd").textContent=`${LEVEL-S.hdUsed}/${LEVEL}`; $("s_hdTotal").textContent=LEVEL+"d10";
  const ds=(key,n)=>Array.from({length:3},(_,i)=>`<button class="${i<S.death[key]?'on':''}" onclick="S.death.${key}=${i}<S.death.${key}?${i}:${i+1};save();renderUse()"></button>`).join("");
  $("s_dsS").innerHTML=ds("s"); $("s_dsF").innerHTML=ds("f");
  // ataques
  const shOn=!!shieldOn(), wl=invWeapons();
  const rows=wl.map(w=>{
    const mod=w.ranged?M("des"):w.fin?Math.max(M("for"),M("des")):M("for"); const atk=PROF+mod+w.m;
    const two=w.two||(w.v&&!shOn&&S.grip2); const die=(w.v&&two)?w.v:w.d;
    const duel=S.style==="duelismo"&&!w.ranged&&!two?2:0; const dmgB=mod+w.m+duel;
    const gwf=S.style==="gwf"&&!w.ranged&&two;
    const note=w.two&&shOn&&!w.ranged?' <span class="small" style="color:#c0392b">(duas mãos: guarde o escudo)</span>':"";
    return `<tr><td>${w.n}${mTag(w.n)}${w.q>1?` ×${w.q}`:""}${w.m?` +${w.m}`:""}${w.v&&!shOn?` <label class="small"><input type="checkbox" ${S.grip2?"checked":""} onchange="S.grip2=this.checked;save();renderAll()">2 mãos</label>`:""}${note}</td>
      <td><button onclick="rollD20('Ataque: ${w.n}',${atk},true)">${sgn(atk)}</button></td>
      <td><button onclick="rollDamage('${w.n}','${die}',${dmgB},${gwf?'true':'false'})">${die}${sgn(dmgB)}</button> ${w.t}</td></tr>`; });
  if(!wl.length) rows.push(`<tr><td colspan="3" class="small">Nenhuma arma no inventário. Adicione pelo menu Itens (botão +).</td></tr>`);
  if(LEVEL>=2) rows.push(`<tr><td>Destruição Divina</td><td>—</td><td>+2d8 radiante (espaço 1º)</td></tr>`);
  $("s_atk").innerHTML=rows.join("");
  { const sl=$("u_smiteLvl"), sv=sl.value; sl.innerHTML=slotMaxes().map((m,i)=>`<option value="${i+1}">${i+1}º (${Math.min(5,2+i)}d8)</option>`).join(""); if([...sl.options].some(o=>o.value===sv)) sl.value=sv; sl.closest(".row").classList.toggle("hide",LEVEL<2); }
  $("u_adv").checked=UI.adv; $("u_dis").checked=UI.dis; $("u_crit").checked=UI.crit;
  $("s_atkNotes").innerHTML=`${LEVEL>=5?"Ataque Extra: 2 ataques por ação de Ataque. ":""}${LEVEL>=11?"Destruição Divina Aprimorada: +1d8 radiante em todo acerto corpo a corpo com arma. ":""}Magias: CD ${spellDC()}, ataque ${sgn(PROF+M("car"))}.${wl.filter(w=>w.thrown||w.ammo).map(w=>` ${w.n}: ${w.thrown?"arremesso "+w.thrown:"munição "+w.ammo}.`).join("")}${wl.filter(w=>w.reach).map(w=>` ${w.n}: alcance 3 m.`).join("")}${S.vow.active?` <b style="color:#c0392b">Voto ativo contra ${S.vow.target||"o alvo"}: vantagem.</b>`:""}`;
  // equipamento
  renderInv();
  $("c_cp").value=S.cp; $("c_sp").value=S.sp; $("c_ep").value=S.ep||0; $("c_gp").value=S.gp; $("c_pl").value=S.pl||0; $("s_equip").value=S.equip;
  // personalidade
  $("s_traits").value=S.traits||""; $("s_ideals").value=S.ideals||""; $("s_bonds").value=S.bonds||""; $("s_flaws").value=S.flaws||"";
  requestAnimationFrame(()=>["s_traits","s_ideals","s_bonds","s_flaws","s_equip"].forEach(grow));
  // quadros de personalidade vazios não aparecem no modo de uso (preencha no modo de edição)
  const pf=[["s_traits",S.traits],["s_ideals",S.ideals],["s_bonds",S.bonds],["s_flaws",S.flaws]];
  pf.forEach(([id,v])=>$(id).closest(".bx").classList.toggle("hide",!(v||"").trim()));
  document.querySelector(".pers").classList.toggle("hide",pf.every(([,v])=>!(v||"").trim()));
  // características
  const st=STYLES[S.style];
  const feats=[
    ...CLASS_FEATS.filter(f=>(f[2]||1)<=LEVEL).map(([n,d])=>[n==="Estilo de Luta"?`Estilo de Luta: ${st[0]}`:n, d==="__STYLE__"?st[1]:featText(d.replace("1 + mod. de Carisma",`1 + mod. de Carisma = ${senseMax()}`)),"cls"]),
    ...(S.featsTaken||[]).map(f=>[`Talento: ${f.name}`, f.note||`Escolhido no ${f.lvl}º nível no lugar do incremento de atributo.`,"cls"]),
    ...raceTraits().filter(([n])=>n!=="Idiomas").map(([n,d])=>[n,d,"race"]),
    [b[3], (BG_FEATURE[S.bg]||`Característica do antecedente ${b[0]}.`)+(S.specialty?` Especialidade: ${S.specialty}.`:""),"bg"]
  ];
  if(S.style==="protecao") ACTIVE["Estilo de Luta: Proteção"]="Reação";
  const isAct=n=>ACTIVE[n]!=null;
  const item=([n,d,t])=>`<details class="feat"><summary>${n}${isAct(n)?`<span class="how">${ACTIVE[n]}</span>`:""} <span class="tag ${t}">${t==="race"?r.name.split(" ")[0]:srcName(t)}</span></summary><p>${d}</p></details>`;
  const act=feats.filter(f=>isAct(f[0])), pas=feats.filter(f=>!isAct(f[0]));
  const hide=!!S.hidePassive;
  $("s_feats").innerHTML=
    `<div class="fgroup act"><span>⚡ Ativas (${act.length})</span></div>`+act.map(item).join("")+
    `<div class="fgroup pas"><span>🛡 Passivas (${pas.length})</span><button onclick="S.hidePassive=!S.hidePassive;save();renderUse()">${hide?"Mostrar":"Ocultar"}</button></div>`+
    (hide?`<div class="small" style="padding:4px 6px">Passivas ocultas.</div>`:pas.map(item).join(""));
  // painel de mesa
  const v=S.vow, cdLeft=(+S.used.cd||0)<cdMax();
  $("u_vow").innerHTML = LEVEL<3 ? `<p class="small">Canalizar Divindade (Voto de Inimizade e Abjurar Inimigo) chega no 3º nível, com o Juramento de Vingança.</p>` : v.active
    ? `<div>⚔️ Jurado contra <b>${v.target||"alvo"}</b> · rodada <b>${v.round}</b>/10</div>
       <div class="row" style="margin-top:6px"><button onclick="vowRound()">+1 rodada</button><button class="danger" onclick="endVow('encerrado')">Alvo caiu / encerrar</button></div>
       <p class="small">Vantagem nos ataques contra ${v.target||"o alvo"} já está ligada.</p>`
    : `<div class="row"><input id="u_vowTarget" placeholder="Alvo do voto" style="flex:1" value="${v.target||""}"></div>
       <div class="row" style="margin-top:6px"><button class="primary" ${cdLeft?"":"disabled"} onclick="swearVow()">Jurar (${S.rules==="2024"?"com a ação de Ataque":"ação bônus"})</button>
       ${S.rules==="2024"&&LEVEL<9?"":`<button ${cdLeft?"":"disabled"} onclick="abjure()">${S.rules==="2024"?"Abjurar Inimigos":"Abjurar Inimigo"} (ação)</button>`}</div>
       <p class="small">${cdText()} CD ${spellDC()}.</p>`;
  document.body.classList.toggle("vow-on", v.active);
  const slots=slotMaxes().map((m,i)=>[i+1,m,"slot"+(i+1)]);
  $("u_spellHdr").textContent=`CD ${spellDC()} · ataque ${sgn(PROF+M("car"))}`;
  const list=[...OATH_SPELLS.map(x=>[x,true]),...S.prepared.filter(x=>SPELLS[x]).map(x=>[x,false])].sort((a,c)=>SPELLS[a[0]][0]-SPELLS[c[0]][0]);
  const ct=(S.cantrips||[]).filter(x=>CANTRIPS[x]).map(x=>{ const c=CANTRIPS[x];
    const btn=c[1]?`<button onclick="rollExpr('${c[1]}','${x} (resistência de ${c[2]} CD ${spellDC()})')">${c[1]}</button>`:`<button onclick="addLog('✨ Usou <b>${x}</b>','✨')">Usar</button>`;
    return `<div class="spellrow"><div class="h"><span><b>${x}</b> <span class="tag">truque</span></span><span class="row">${btn}</span></div><div class="d">${c[0]}</div></div>`; }).join("");
  const ex=(S.extraSpells||[]).map(n=>{ const r=spellRow(n); if(!r) return "";
    const btns=r[1]===0?`<button onclick="addLog('✨ Usou <b>${r[0]}</b>','✨')">Usar</button>`:r[1]<=maxSpellLevel()?slots.filter(([l])=>l>=r[1]).map(([l,m,key])=>`<button ${S.used[key]>=m?"disabled":""} onclick="castExtra('${r[0]}',${l})">${l}º</button>`).join(""):`<span class="small">${r[1]}º nível</span>`;
    return `<div class="spellrow"><div class="h"><span><b>${r[0]}</b> <span class="small">${r[1]?r[1]+"º":"truque"}</span> <span class="tag">adicional</span>${/^Concentração/.test(r[7])?' <span class="conc">C</span>':''}</span><span class="row">${btns}<button title="Remover da ficha" onclick="removeExtra('${r[0]}')">×</button></span></div><div class="d">${r[4]} · ${r[5]} · ${r[7]} · ${r[6]} · Livro do Jogador p. ${r[8]}</div></div>`; }).join("");
  $("u_spells").innerHTML=ct+ex+list.map(([x,oath])=>{ const d=SPELLS[x];
    const btns=slots.filter(([l])=>l>=d[0]).map(([l,m,key])=>`<button ${S.used[key]>=m?"disabled":""} onclick="cast('${x}',${l})">${l}º</button>`).join("");
    return `<div class="spellrow"><div class="h"><span><b>${x}</b> <span class="small">${d[0]}º</span>${oath?'<span class="tag cls">juramento</span>':''}${d[1]?' <span class="conc">C</span>':''}</span><span class="row">${btns}</span></div><div class="d">${d[2]}</div></div>`; }).join("");
  const res=[...slots.map(([l,m,k])=>[`Espaços de ${l}º nível`,m,k]),...(LEVEL>=3?[["Canalizar Divindade",cdMax(),"cd"]]:[]),...(S.rules==="2024"?[...(LEVEL>=2?[["Destruição Divina sem espaço",1,"smiteFree"]]:[]),...(LEVEL>=5?[["Montaria Fiel sem espaço",1,"steedFree"]]:[])]:[["Sentido Divino",senseMax(),"sense"]]),...(LEVEL>=14&&S.rules!=="2024"?[["Toque Purificador",Math.max(1,M("car")),"cleanse"]]:[]),...(LEVEL>=20?[["Anjo Vingador",1,"angel"]]:[])];
  let h=res.map(([n,m,key])=>`<div class="res"><span>${n}</span><span class="pips">${Array.from({length:m},(_,i)=>`<button class="pip ${i<S.used[key]?'used':''}" onclick="pip('${key}',${i},${m})"></button>`).join("")}</span></div>`).join("");
  raceRes().forEach(rr=>{ const mx=rr.max?rr.max():1; if(mx<=0) return; const used=+((S.raceUsed||{})[rr.id])||0; h+=`<div class="res"><span>${rr.name} <span class="small">(${rr.rest==="short"?"descanso curto":"descanso longo"})</span></span><span class="pips">${Array.from({length:mx},(_,i)=>`<button class="pip ${i<used?'used':''}" onclick="S.raceUsed['${rr.id}']=${i}<(+S.raceUsed['${rr.id}']||0)?${i}:${i+1};save();renderAll()"></button>`).join("")}</span></div>`; });
  const layLeft=layMax()-S.used.lay;
  h+=`<div class="res"><span>Cura pelas Mãos <b>${layLeft}</b>/${layMax()}</span><span class="row"><input type="number" id="u_lay" min="1" max="${layLeft}" placeholder="PV" style="width:50px"><button onclick="layOnHands(true)">Em mim</button><button onclick="layOnHands(false)">Aliado</button><button title="Curar doença ou veneno" onclick="layCure()">5: veneno</button></span></div>`;
  $("u_res").innerHTML=h;
  $("u_notes").value=S.notes;
  renderLog();
}
function skillMod(s){ const k=SKILLS.find(x=>x[0]===s)[1]; return M(k)+(profSkills().includes(s)?PROF:0); }

/* =================== AÇÕES DE MESA =================== */
const rnd = n => 1+Math.floor(Math.random()*n);
function toast(t){ const e=$("toast"); e.textContent=t; e.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>e.classList.remove("show"),1800); }
function addLog(html,total){ S.log.unshift({h:html,t:new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}); S.log=S.log.slice(0,60); $("u_last").innerHTML=total; save(); renderLog(); }
function renderLog(){ $("u_log").innerHTML=S.log.map(l=>`<div><span class="small">${l.t}</span> ${l.h}</div>`).join(""); }
function rollD20(label,bonus,isAttack){
  const vowAdv=isAttack&&S.vow.active; const adv=(UI.adv||vowAdv)&&!UI.dis, dis=UI.dis&&!(UI.adv||vowAdv);
  const a=rnd(20), b=rnd(20); const pick= adv?Math.max(a,b):dis?Math.min(a,b):a;
  const tot=pick+bonus; let tag="";
  if(pick===20){ tag=' <span class="crit">CRÍTICO!</span>'; if(isAttack){ UI.crit=true; $("u_crit").checked=true; } }
  if(pick===1) tag=' <span class="fumble">falha crítica</span>';
  addLog(`<b>${label}</b>: ${adv||dis?`[${a}, ${b}] ${adv?"vant.":"desv."} → `:""}${pick} ${sgn(bonus)} = <b>${tot}</b>${tag}`, tot);
}
function parseRoll(expr,opts={}){
  expr=String(expr).replace(/\s/g,"").toLowerCase(); if(!expr) return null;
  const parts=expr.match(/[+-]?[^+-]+/g); if(!parts) return null;
  let total=0, det=[];
  for(const p of parts){
    const sign=p[0]==="-"?-1:1, body=p.replace(/^[+-]/,"");
    const m=body.match(/^(\d*)d(\d+)$/);
    if(m){ let n=+(m[1]||1), f=+m[2]; if(opts.crit) n*=2; const rs=[];
      for(let i=0;i<n;i++){ let r=rnd(f); if(opts.gwf&&r<=2){ const r2=S.rules==="2024"?3:rnd(f); rs.push(`${r}→${r2}`); r=r2; } else rs.push(r); total+=sign*r; }
      det.push(`${sign<0?"-":""}${n}d${f}[${rs.join(",")}]`);
    } else if(/^\d+$/.test(body)){ total+=sign*+body; det.push((sign<0?"-":"+")+body); } else return null;
  }
  return {total,det:det.join(" ")};
}
function rollExpr(e,label){ const r=parseRoll(e); if(!r){ toast("Expressão inválida. Use algo como 2d6+3"); return; } addLog(`<b>${label||e}</b>: ${r.det} = <b>${r.total}</b>`, r.total); return r.total; }
function rollDamage(name,die,bonus,gwf){
  const crit=UI.crit; const r=parseRoll(die,{crit,gwf}); const tot=Math.max(0,r.total+bonus);
  addLog(`<b>Dano ${name}</b>${crit?' <span class="crit">(crítico)</span>':''}: ${r.det} ${sgn(bonus)} = <b>${tot}</b>`, tot);
  UI.crit=false; $("u_crit").checked=false;
}
function smite(){
  const l=+$("u_smiteLvl").value, key="slot"+l, mx=slotMax(l);
  if(S.used[key]>=mx){ toast(`Sem espaços de ${l}º nível`); return; }
  let n=Math.min(5,1+l); if($("u_smiteFiend").checked) n++;
  const crit=UI.crit; const r=parseRoll(n+"d8",{crit});
  S.used[key]=(S.used[key]||0)+1; addLog(`<b>Destruição Divina</b> (espaço ${l}º)${crit?' <span class="crit">crítico</span>':''}: ${r.det} = <b>${r.total}</b> radiante`, r.total);
  renderAll();
}
function castExtra(n,l){ const key="slot"+l, mx=slotMax(l); if(S.used[key]>=mx) return; S.used[key]=(S.used[key]||0)+1; const r=spellRow(n);
  if(r && /^Concentração/.test(r[7])){ if(S.conc && S.conc!==n) toast(`${S.conc} terminou (concentração)`); S.conc=n; }
  addLog(`✨ Conjurou <b>${n}</b> com espaço de ${l}º nível`, "✨"); renderAll(); }
function cast(s,l){
  const key="slot"+l, mx=slotMax(l); if(S.used[key]>=mx) return;
  S.used[key]=(S.used[key]||0)+1; const d=SPELLS[s];
  if(d[1]){ if(S.conc && S.conc!==s) toast(`${S.conc} terminou (concentração)`); S.conc=s; }
  addLog(`✨ Conjurou <b>${s}</b> com espaço de ${l}º nível${d[1]?" (concentração)":""}`, "✨");
  if(s==="Escudo da Fé") toast("CA +2 aplicada enquanto durar a concentração");
  renderAll();
}
function pip(key,i,mx){ S.used[key] = (i<S.used[key]) ? i : i+1; save(); renderAll(); }
function amt(){ const v=+$("u_hpAmt").value; return v>0?v:0; }
function takeDamage(){
  let d=amt(); if(!d) return; const orig=d;
  if(S.temp){ const t=Math.min(S.temp,d); S.temp-=t; d-=t; }
  S.hp=Math.max(0,S.hp-d); S.lastDmg=orig;
  let msg=`💥 Sofreu <b>${orig}</b> de dano`;
  if(S.conc){ msg+=` · concentração: resistência de CON CD ${Math.max(10,Math.floor(orig/2))}`; }
  addLog(msg, "-"+orig); $("u_hpAmt").value=""; renderAll();
  if(S.conc) rollD20(`Concentração (CON) CD ${Math.max(10,Math.floor(orig/2))}`, M("con")+aura());
}
function stoneEndurance(){
  if(!S.lastDmg || stoneLeftN()<=0) return;
  const r=rnd(12), red=Math.max(0,r+M("con")); const back=Math.min(red,S.lastDmg);
  S.hp=Math.min(hpMax(),S.hp+back); S.raceUsed.stone=(+S.raceUsed.stone||0)+1;
  addLog(`🪨 <b>Resistência de Pedra</b>: 1d12[${r}] ${sgn(M("con"))} = ${red} → dano reduzido em <b>${back}</b>`, red); S.lastDmg=0; renderAll();
}
function heal(){ const h=amt(); if(!h) return; if(S.hp<=0) S.death={s:0,f:0}; S.hp=Math.min(hpMax(),S.hp+h); addLog(`💚 Curou <b>${h}</b>`, "+"+h); $("u_hpAmt").value=""; renderAll(); }
function setTemp(){ const t=amt(); S.temp=Math.max(S.temp,t); addLog(`PV temporários: <b>${S.temp}</b>`, S.temp); $("u_hpAmt").value=""; renderAll(); }
function deathSave(){ const r=rnd(20); if(r===20){ S.hp=1; S.death={s:0,f:0}; } else if(r===1) S.death.f+=2; else if(r>=10) S.death.s++; else S.death.f++;
  addLog(`☠️ Teste contra a morte: <b>${r}</b>${r===20?" (volta com 1 PV)":""}`, r);
  if(S.death.s>=3){ toast("Estabilizado"); S.death={s:0,f:0}; } if(S.death.f>=3) toast("Morto…"); renderAll(); }
function spendHD(){ if(S.hdUsed>=LEVEL) return; S.hdUsed++; const r=rnd(10), h=Math.max(0,r+M("con")); S.hp=Math.min(hpMax(),S.hp+h); addLog(`Dado de vida: 1d10[${r}] ${sgn(M("con"))} = <b>${h}</b>`, "+"+h); renderAll(); }
function layOnHands(self){ const left=layMax()-S.used.lay; const n=Math.min(left,+$("u_lay").value||0); if(!n) return; S.used.lay+=n; if(self) S.hp=Math.min(hpMax(),S.hp+n); addLog(`🙌 Cura pelas Mãos: <b>${n}</b> PV ${self?"em si":"em aliado"} (restam ${layMax()-S.used.lay})`, "+"+n); renderAll(); }
function layCure(){ if(layMax()-S.used.lay<5) return; S.used.lay+=5; addLog(`🙌 Cura pelas Mãos: neutralizou doença ou veneno (restam ${layMax()-S.used.lay})`, "✔"); renderAll(); }
function swearVow(){ if((+S.used.cd||0)>=cdMax()) return; S.used.cd=(+S.used.cd||0)+1; S.vow={active:true,target:($("u_vowTarget").value||"").trim(),round:1}; addLog(`⚔️ <b>Voto de Inimizade</b> contra ${S.vow.target||"o alvo"}`, "⚔️"); renderAll(); }
function vowRound(){ S.vow.round++; if(S.vow.round>10){ endVow("1 minuto passou"); return; } save(); renderAll(); }
function endVow(why){ S.vow.active=false; S.vow.round=0; addLog(`Voto de Inimizade ${why}`, "—"); renderAll(); }
function abjure(){ if((+S.used.cd||0)>=cdMax()) return; S.used.cd=(+S.used.cd||0)+1; addLog(`🛐 <b>Abjurar Inimigo</b>: alvo faz resistência de SAB CD <b>${spellDC()}</b> (desvantagem se corruptor ou morto-vivo)`, spellDC()); renderAll(); }
function shortRest(){ S.used.cd=S.rules==="2024"?Math.max(0,(+S.used.cd||0)-1):0; raceRes().forEach(r=>{ if(r.rest==="short") S.raceUsed[r.id]=false; }); if(S.vow.active) endVow("terminou no descanso"); addLog("☕ Descanso curto: Canalizar Divindade e recursos de descanso curto voltaram", "☕"); renderAll(); }
function longRest(){ S.used={cd:0,lay:0,sense:0,cleanse:0,angel:0}; S.raceUsed={}; S.hp=hpMax(); S.temp=0; S.hdUsed=Math.max(0,S.hdUsed-Math.max(1,Math.floor(LEVEL/2))); S.conc=null; S.death={s:0,f:0}; if(S.vow.active) S.vow.active=false; addLog("🌙 Descanso longo: tudo restaurado", "🌙"); renderAll(); }

/* =================== MODO, BACKUP =================== */
function setMode(m){ S.mode=m; save(); renderAll(); window.scrollTo(0,0); }
async function exportJSON(){
  const name=(S.name||"paladino").replace(/\W+/g,"_")+".json", data=JSON.stringify(S,null,2);
  if(AUTH.dl){ try{ await AUTH.dl.save({filename:name,data}); toast("Arquivo salvo"); }catch(e){ toast("Download cancelado"); } return; }
  if(window.claude){ try{ await navigator.clipboard.writeText(data); toast("Download indisponível aqui: ficha copiada como texto"); }catch(e){ toast("Download indisponível aqui"); } return; }
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([data],{type:"application/json"})); a.download=name; a.click();
}
function importJSON(inp){ const f=inp.files[0]; if(!f) return; f.text().then(t=>{ try{ S=Object.assign(structuredClone(DEFAULT),JSON.parse(t)); save(); renderAll(); toast("Ficha importada"); }catch(e){ toast("Arquivo inválido"); } }); }
function resetAll(){ ask("Apagar a ficha e voltar ao padrão? Isso não pode ser desfeito.","Apagar ficha",()=>{ S=structuredClone(DEFAULT); seedInv(); save(); renderAll(); }); }

function goto(sc){ if(!AUTH.in) sc="login"; UI.screen=sc; renderAll(); window.scrollTo(0,0); }
function openChar(cid){ if(cid&&cid!==UI.cid){ switchChar(cid); return; } UI.screen="sheet"; renderAll(); window.scrollTo(0,0); }
function renderAll(){
  syncLevel();
  const sc=UI.screen, sheet=sc==="sheet";
  $("loginScreen").classList.toggle("hide",sc!=="login");
  $("menuScreen").classList.toggle("hide",sc!=="menu"); $("itemsScreen").classList.toggle("hide",sc!=="items"); $("spellsScreen").classList.toggle("hide",sc!=="spells"); $("charsScreen").classList.toggle("hide",sc!=="chars"); $("booksScreen").classList.toggle("hide",sc!=="books");
  $("btnMenu").classList.toggle("hide",sc==="menu"); $("btnMenu").textContent=sheet?"← Fichas":"☰ Menu"; $("modesBar").classList.toggle("hide",!sheet);
  document.querySelector("header").classList.toggle("hide",sc==="menu"||sc==="login");
  if(sc==="login"){ document.body.classList.remove("vow-on"); return; }
  if(sc==="menu"){ document.body.classList.remove("vow-on"); $("hdrName").textContent="Mesa de RPG"; return; }
  if(sc==="spells"){ document.body.classList.remove("vow-on"); $("hdrName").textContent="Magias"; $("hdrSub").textContent="Livro do Jogador, capítulo 11"; renderSpellsScreen(); return; }
  if(sc==="books"){ document.body.classList.remove("vow-on"); $("hdrName").textContent="Livros"; $("hdrSub").textContent="Sua coleção de D&D 5e"; renderBooks(); return; }
  if(sc==="items"){ document.body.classList.remove("vow-on"); $("hdrName").textContent="Itens"; $("hdrSub").textContent="Livro do Jogador, capítulo 5"; renderItems(); return; }
  if(sc==="chars"){ document.body.classList.remove("vow-on"); $("hdrName").textContent="Fichas de personagem"; $("hdrSub").textContent="";
    renderChars(); return; }
  $("editMode").classList.toggle("hide",S.mode!=="edit"); $("useMode").classList.toggle("hide",S.mode!=="use");
  $("btnEdit").classList.toggle("on",S.mode==="edit"); $("btnUse").classList.toggle("on",S.mode==="use");
  renderHeader();
  if(S.mode==="edit") renderEdit(); else renderUse();
  save();
}
renderAll();
initAuth();
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&!$("dlg").classList.contains("hide")) dlgClose(false); });
