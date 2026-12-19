(function(){
"use strict";
/* =================== MOTOR DE CLASSES (regras 2014, dados próprios em português) ===================
   S.cls: "paladino" (padrão, usa o código original) ou uma das classes abaixo.
   Resumos escritos por nós; texto completo das características na tela Classes (SRD). */
const FULL={1:[2],2:[3],3:[4,2],4:[4,3],5:[4,3,2],6:[4,3,3],7:[4,3,3,1],8:[4,3,3,2],9:[4,3,3,3,1],10:[4,3,3,3,2],11:[4,3,3,3,2,1],12:[4,3,3,3,2,1],13:[4,3,3,3,2,1,1],14:[4,3,3,3,2,1,1],15:[4,3,3,3,2,1,1,1],16:[4,3,3,3,2,1,1,1],17:[4,3,3,3,2,1,1,1,1],18:[4,3,3,3,3,1,1,1,1],19:[4,3,3,3,3,2,1,1,1],20:[4,3,3,3,3,2,2,1,1]};
const HALF={1:[],2:[2],3:[3],4:[3],5:[4,2],6:[4,2],7:[4,3],8:[4,3],9:[4,3,2],10:[4,3,2],11:[4,3,3],12:[4,3,3],13:[4,3,3,1],14:[4,3,3,1],15:[4,3,3,2],16:[4,3,3,2],17:[4,3,3,3,1],18:[4,3,3,3,1],19:[4,3,3,3,2],20:[4,3,3,3,2]};
const PACT_N=L=>L>=17?4:L>=11?3:L>=2?2:1, PACT_L=L=>Math.min(5,Math.ceil(L/2));
const PACT={}; for(let L=1;L<=20;L++){ const a=Array(PACT_L(L)).fill(0); a[a.length-1]=PACT_N(L); PACT[L]=a; }
const T=(arr)=>L=>arr[Math.max(0,Math.min(19,L-1))];
const ALL_SK=()=>SKILLS.map(([s])=>s);
const up=(L,steps)=>{ let v=steps[0][1]; steps.forEach(([l,x])=>{ if(L>=l) v=x; }); return v; };
const CL={
 barbaro:{n:"Bárbaro",ic:"🪓",hd:12,saves:["for","con"],arm:"Armaduras leves e médias, escudos",wpn:"Simples e marciais",tools:"",sk:[2,["Adestrar Animais","Atletismo","Intimidação","Natureza","Percepção","Sobrevivência"]],
  prio:["for","con","des","sab","car","int"],asi:[4,8,12,16,19],sub:["Caminho do Furioso",3],ud:"con",xa:5,gold:"2d4 × 10",
  kit:["Machado grande","Machadinha","Machadinha","Pacote de aventureiro","Azagaia","Azagaia","Azagaia","Azagaia"],kitTxt:"Machado grande, duas machadinhas, pacote de aventureiro e quatro azagaias.",
  res:[["furia","Fúria",L=>L>=20?99:up(L,[[1,2],[3,3],[6,4],[12,5],[17,6]]),"long"]],
  f:[[1,"Fúria","Ação bônus, 1 minuto: vantagem em testes e resistências de Força, +"+"__RAGE__ de dano corpo a corpo com Força, resistência a dano contundente, cortante e perfurante. Não conjura nem mantém concentração. Usos: veja Recursos.","Ação bônus"],
   [1,"Defesa sem Armadura","Sem armadura, CA = 10 + DES + CON (pode usar escudo)."],
   [2,"Ataque Descuidado","No primeiro ataque do turno: vantagem nos ataques corpo a corpo com Força, mas ataques contra você também têm vantagem até seu próximo turno."],
   [2,"Sentido de Perigo","Vantagem em resistências de Destreza contra efeitos que você vê (se não estiver cego, surdo ou incapacitado)."],
   [5,"Ataque Extra","Ataca duas vezes quando usa a ação de Ataque."],[5,"Movimento Rápido","+3 m de deslocamento sem armadura pesada."],
   [7,"Instinto Selvagem","Vantagem na iniciativa; se surpreso, pode agir no 1º turno se entrar em fúria antes."],
   [9,"Crítico Brutal","Um dado de dano de arma extra no acerto crítico corpo a corpo (2 dados no 13º, 3 no 17º)."],
   [11,"Fúria Implacável","Em fúria, ao cair a 0 PV: resistência de CON CD 10 (+5 a cada uso) para ficar com 1 PV."],
   [15,"Fúria Persistente","A fúria só termina antes se você cair inconsciente ou escolher."],[18,"Força Indomável","Se o total de um teste de Força for menor que seu valor de Força, use o valor."],
   [20,"Campeão Primitivo","Força e Constituição +4 (máximo 24)."],
   [3,"Frenesi (Caminho do Furioso)","Ao entrar em fúria pode entrar em frenesi: um ataque corpo a corpo extra como ação bônus a cada turno; ao terminar, 1 nível de exaustão."],
   [6,"Fúria Irracional","Em fúria, não pode ser enfeitiçado nem amedrontado (efeitos suspensos)."],[10,"Presença Intimidante","Ação: amedronta uma criatura a até 9 m (resistência de SAB)."],
   [14,"Retaliação","Reação ao sofrer dano de criatura a até 1,5 m: um ataque corpo a corpo contra ela.","Reação"]]},
 bardo:{n:"Bardo",ic:"🎻",hd:8,saves:["des","car"],arm:"Armaduras leves",wpn:"Simples, bestas de mão, espadas longas, rapieiras e espadas curtas",tools:"Três instrumentos musicais",sk:[3,null],
  prio:["car","des","con","sab","int","for"],asi:[4,8,12,16,19],sub:["Colégio do Conhecimento",3],gold:"5d4 × 10",
  cast:{ab:"car",type:"full",code:"B",kind:"known",cant:T([2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4]),known:T([4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22])},
  kit:["Rapieira","Pacote de diplomata","Alaúde","Couro","Adaga"],kitTxt:"Rapieira, pacote de diplomata, alaúde, armadura de couro e adaga.",
  res:[["insp","Inspiração de Bardo",()=>Math.max(1,M("car")),L=>L>=5?"short":"long"]],
  f:[[1,"Inspiração de Bardo","Ação bônus: uma criatura a até 18 m ganha um dado __BDIE__ para somar a um teste, ataque ou resistência nos próximos 10 minutos. Usos: CAR por descanso longo (curto a partir do 5º).","Ação bônus"],
   [1,"Conjuração","Carisma. Conhece magias de bardo e troca uma a cada nível. Foco: instrumento musical."],
   [2,"Versatilidade","Soma metade da proficiência em testes de atributo sem proficiência."],[2,"Canção de Descanso","No descanso curto, quem gastar dados de vida recupera __SONG__ extra."],
   [3,"Aptidão","Dobra a proficiência em 2 perícias (mais 2 no 10º)."],[5,"Fonte de Inspiração","Inspiração de Bardo volta também no descanso curto."],
   [6,"Contraencanto","Ação: até o fim do seu próximo turno, aliados a até 9 m têm vantagem contra amedrontar e enfeitiçar.","Ação"],
   [10,"Segredos Mágicos","Aprende 2 magias de qualquer classe (mais 2 no 14º e no 18º)."],[20,"Inspiração Superior","Ao rolar iniciativa sem usos de Inspiração, recupera 1."],
   [3,"Proficiências Adicionais (Colégio do Conhecimento)","3 perícias à sua escolha."],[3,"Palavras Cortantes","Reação: gasta Inspiração para subtrair o dado do ataque, teste ou dano de uma criatura a até 18 m.","Reação"],
   [6,"Segredos Mágicos Adicionais","2 magias de qualquer classe."],[14,"Perícia Inigualável","Gasta Inspiração para somar o dado ao próprio teste de atributo."]]},
 bruxo:{n:"Bruxo",ic:"👁️",hd:8,saves:["sab","car"],arm:"Armaduras leves",wpn:"Simples",tools:"",sk:[2,["Arcanismo","Enganação","História","Intimidação","Investigação","Natureza","Religião"]],
  prio:["car","con","des","sab","int","for"],asi:[4,8,12,16,19],sub:["Patrono: o Corruptor",1],gold:"4d4 × 10",
  cast:{ab:"car",type:"pact",code:"W",kind:"known",cant:T([2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4]),known:T([2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15])},
  kit:["Besta leve","Virotes (20)","Bolsa de componentes","Pacote de estudioso","Couro","Adaga","Adaga"],kitTxt:"Besta leve e 20 virotes, bolsa de componentes, pacote de estudioso, armadura de couro, uma arma simples e duas adagas.",
  f:[[1,"Magia de Pacto","Carisma. Poucos espaços, todos do nível mais alto que você conjura, e voltam no descanso curto."],
   [1,"Bênção do Obscuro (Corruptor)","Ao reduzir um inimigo a 0 PV: ganha PV temporários = CAR + nível de bruxo."],
   [2,"Invocações Místicas","Conhece __INV__ invocações (efeitos permanentes ou magias à vontade). Anote quais em Notas."],
   [3,"Dádiva do Pacto","Escolha: Pacto da Corrente (familiar especial), da Lâmina (arma de pacto) ou do Tomo (3 truques de qualquer classe)."],
   [6,"Sorte do Próprio Obscuro","Soma 1d10 a um teste de atributo ou resistência, 1 vez por descanso curto."],
   [10,"Resistência Demoníaca","Escolhe um tipo de dano para ter resistência a cada descanso."],
   [11,"Arcana Mística","Uma magia de 6º nível 1 vez por descanso longo (7º no 13º, 8º no 15º, 9º no 17º)."],
   [14,"Lançar no Inferno","Ao acertar: o alvo some para os planos inferiores até o fim do seu próximo turno e sofre 10d10 psíquico. 1 vez por descanso longo."],
   [20,"Mestre Místico","1 minuto pedindo ao patrono: recupera todos os espaços de pacto, 1 vez por descanso longo."]]},
 clerigo:{n:"Clérigo",ic:"✝️",hd:8,saves:["sab","car"],arm:"Armaduras leves e médias, escudos (pesadas pelo Domínio da Vida)",wpn:"Simples",tools:"",sk:[2,["História","Intuição","Medicina","Persuasão","Religião"]],
  prio:["sab","con","for","des","car","int"],asi:[4,8,12,16,19],sub:["Domínio da Vida",1],gold:"5d4 × 10",
  cast:{ab:"sab",type:"full",code:"C",kind:"prepared",cant:T([3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5]),always:[[1,["Bênção","Curar Ferimentos"]],[3,["Restauração Menor","Arma Espiritual"]],[5,["Sinal de Esperança","Revivificar"]],[7,["Guardião da Fé","Proteção contra a Morte"]],[9,["Curar Ferimentos em Massa","Reviver os Mortos"]]]},
  kit:["Maça","Brunea","Besta leve","Virotes (20)","Pacote de sacerdote","Escudo","Emblema"],kitTxt:"Maça, brunea, besta leve e 20 virotes, pacote de sacerdote, escudo e símbolo sagrado.",
  res:[["cdc","Canalizar Divindade",L=>L>=18?3:L>=6?2:L>=2?1:0,"short"]],
  f:[[1,"Conjuração","Sabedoria. Prepara SAB + nível de clérigo magias por descanso longo. As do domínio já vêm preparadas. Foco: símbolo sagrado."],
   [1,"Discípulo da Vida (Domínio da Vida)","Magias de cura de 1º nível ou mais curam 2 + nível da magia a mais. Proficiência em armadura pesada."],
   [2,"Canalizar Divindade: Expulsar Mortos-Vivos","Ação: mortos-vivos a até 9 m fazem resistência de SAB ou fogem por 1 minuto.","Ação"],
   [2,"Canalizar Divindade: Preservar a Vida","Ação: distribui até 5 × nível de clérigo em PV entre criaturas a até 9 m (até metade do máximo de cada).","Ação"],
   [5,"Destruir Mortos-Vivos","Mortos-vivos que falham na expulsão e têm ND até __DUND__ são destruídos."],
   [6,"Curador Abençoado","Ao curar outra criatura com magia, você recupera 2 + nível da magia."],
   [8,"Golpe Divino","1 vez por turno, +1d8 radiante no acerto com arma (2d8 no 14º)."],
   [10,"Intervenção Divina","Ação: pede ajuda ao deus; funciona se rolar d100 ≤ nível de clérigo (automático no 20º).","Ação"],
   [17,"Cura Suprema","Magias de cura usam o valor máximo dos dados."]]},
 druida:{n:"Druida",ic:"🌿",hd:8,saves:["int","sab"],arm:"Armaduras leves e médias, escudos (não de metal)",wpn:"Clavas, adagas, dardos, azagaias, maças, bordões, cimitarras, foices, fundas e lanças",tools:"Kit de herbalismo",sk:[2,["Arcanismo","Adestrar Animais","Intuição","Medicina","Natureza","Percepção","Religião","Sobrevivência"]],
  prio:["sab","con","des","int","for","car"],asi:[4,8,12,16,19],sub:["Círculo da Terra",2],gold:"2d4 × 10",
  cast:{ab:"sab",type:"full",code:"D",kind:"prepared",cant:T([2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4])},
  kit:["Escudo","Cimitarra","Couro","Pacote de aventureiro"],kitTxt:"Escudo de madeira, cimitarra, armadura de couro, pacote de aventureiro e foco druídico.",
  res:[["wild","Forma Selvagem",L=>L>=20?99:L>=2?2:0,"short"],["natrec","Recuperação Natural",L=>L>=2?1:0,"long"]],
  f:[[1,"Druídico","Idioma secreto dos druidas."],[1,"Conjuração","Sabedoria. Prepara SAB + nível de druida magias por descanso longo. Foco: foco druídico."],
   [2,"Forma Selvagem","Ação: vira uma fera que já viu, por até metade do nível em horas. ND máximo __WS__.","Ação"],
   [2,"Recuperação Natural (Círculo da Terra)","No descanso curto recupera espaços somando até metade do nível de druida (nenhum de 6º ou mais). 1 vez por descanso longo."],
   [2,"Truque Adicional","Um truque de druida a mais."],[3,"Magias do Círculo","Magias extras sempre preparadas pelo terreno escolhido (anote em Notas)."],
   [6,"Passo da Terra","Terreno difícil não mágico não custa movimento extra; vantagem contra plantas mágicas."],
   [10,"Proteção da Natureza","Imune a veneno e doença; não pode ser enfeitiçado nem amedrontado por elementais e fadas."],
   [14,"Santuário da Natureza","Feras e plantas precisam de resistência de SAB para atacar você."],
   [18,"Corpo Atemporal","Envelhece 10 vezes mais devagar."],[18,"Magias Bestiais","Conjura na forma selvagem (componentes V e S)."],[20,"Arquidruida","Forma Selvagem ilimitada; ignora componentes sem custo."]]},
 feiticeiro:{n:"Feiticeiro",ic:"🔥",hd:6,saves:["con","car"],arm:"Nenhuma",wpn:"Adagas, dardos, fundas, bordões e bestas leves",tools:"",sk:[2,["Arcanismo","Enganação","Intuição","Intimidação","Persuasão","Religião"]],
  prio:["car","con","des","sab","int","for"],asi:[4,8,12,16,19],sub:["Linhagem Dracônica",1],ud:"drac",hpPer:1,gold:"3d4 × 10",
  cast:{ab:"car",type:"full",code:"F",kind:"known",cant:T([4,4,4,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,6]),known:T([2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15])},
  kit:["Besta leve","Virotes (20)","Bolsa de componentes","Pacote de explorador","Adaga","Adaga"],kitTxt:"Besta leve e 20 virotes, bolsa de componentes, pacote de explorador e duas adagas.",
  res:[["sorc","Pontos de Feitiçaria",L=>L>=2?L:0,"long"]],
  f:[[1,"Conjuração","Carisma. Conhece magias de feiticeiro e troca uma a cada nível."],
   [1,"Ancestral Dracônico","Escolha o tipo de dragão (anote em Notas): fala Dracônico e dobra a proficiência em testes de Carisma com dragões."],
   [1,"Resiliência Dracônica","+1 PV por nível de feiticeiro; sem armadura, CA = 13 + DES."],
   [2,"Fonte de Magia","Pontos de feitiçaria = nível. Ação bônus: troca pontos por espaços (2/3/5/6/7 pontos para 1º–5º) ou espaços por pontos.","Ação bônus"],
   [3,"Metamagia","Conhece __META__ opções para moldar magias com pontos de feitiçaria (Acelerada, Distante, Gêmea, Sutil...)."],
   [6,"Afinidade Elemental","Magias do tipo de dano do seu dragão somam CAR ao dano; 1 ponto dá resistência a esse dano por 1 hora."],
   [14,"Asas de Dragão","Ação bônus: asas com deslocamento de voo igual ao seu.","Ação bônus"],
   [18,"Presença Dracônica","Ação, 5 pontos: aura de 18 m que encanta ou amedronta por 1 minuto (resistência de SAB).","Ação"],
   [20,"Restauração Mística","Recupera 4 pontos de feitiçaria no descanso curto."]]},
 guerreiro:{n:"Guerreiro",ic:"⚔️",hd:10,saves:["for","con"],arm:"Todas as armaduras e escudos",wpn:"Simples e marciais",tools:"",sk:[2,["Acrobacia","Adestrar Animais","Atletismo","História","Intuição","Intimidação","Percepção","Sobrevivência"]],
  prio:["for","con","des","sab","car","int"],asi:[4,6,8,12,14,16,19],sub:["Campeão",3],xa:5,style:true,gold:"5d4 × 10",
  kit:["Cota de malha","Espada longa","Escudo","Besta leve","Virotes (20)","Pacote de aventureiro"],kitTxt:"Cota de malha, uma arma marcial e escudo, besta leve e 20 virotes, pacote de aventureiro.",
  res:[["fol","Retomar o Fôlego",()=>1,"short"],["surge","Surto de Ação",L=>L>=17?2:L>=2?1:0,"short"],["indom","Indomável",L=>L>=17?3:L>=13?2:L>=9?1:0,"long"]],
  f:[[1,"Estilo de Luta","__STYLE__"],[1,"Retomar o Fôlego","Ação bônus: recupera 1d10 + nível de guerreiro em PV. 1 vez por descanso curto.","Ação bônus"],
   [2,"Surto de Ação","Uma ação extra no seu turno. 1 vez por descanso curto (2 no 17º).","Automática"],
   [5,"Ataque Extra","Ataca __XA__ vezes quando usa a ação de Ataque."],[9,"Indomável","Rola de novo uma resistência que falhou. Usos: veja Recursos.","Reação"],
   [3,"Crítico Aprimorado (Campeão)","Crítico com 19 ou 20 nos ataques com arma (18–20 no 15º)."],
   [7,"Atleta Notável","Soma metade da proficiência em testes de FOR, DES e CON sem proficiência; salto com corrida maior."],
   [10,"Estilo de Luta Adicional","Um segundo estilo de luta (anote em Notas)."],[15,"Crítico Superior","Crítico com 18, 19 ou 20."],
   [18,"Sobrevivente","No início do turno, com no máximo metade dos PV, recupera 5 + CON PV."]]},
 ladino:{n:"Ladino",ic:"🗡️",hd:8,saves:["des","int"],arm:"Armaduras leves",wpn:"Simples, bestas de mão, espadas longas, rapieiras e espadas curtas",tools:"Ferramentas de ladrão",sk:[4,["Acrobacia","Atletismo","Atuação","Enganação","Furtividade","Intimidação","Intuição","Investigação","Percepção","Persuasão","Prestidigitação"]],
  prio:["des","con","int","sab","car","for"],asi:[4,8,10,12,16,19],sub:["Ladrão",3],gold:"4d4 × 10",
  kit:["Rapieira","Arco curto","Flechas (20)","Pacote de assaltante","Couro","Adaga","Adaga","Ferramentas de ladrão"],kitTxt:"Rapieira, arco curto e 20 flechas, pacote de assaltante, armadura de couro, duas adagas e ferramentas de ladrão.",
  f:[[1,"Especialização","Dobra a proficiência em 2 perícias (ou ferramentas de ladrão); mais 2 no 6º."],
   [1,"Ataque Furtivo","1 vez por turno, +__SNEAK__ no acerto com arma de acuidade ou à distância, se tiver vantagem ou um aliado ao lado do alvo."],
   [1,"Gíria de Ladrão","Linguagem secreta de sinais e códigos."],[2,"Ação Ardilosa","Ação bônus: Disparada, Desengajar ou Esconder.","Ação bônus"],
   [5,"Esquiva Sobrenatural","Reação: reduz à metade o dano de um ataque que você vê.","Reação"],[7,"Evasão","Resistência de DES contra área: nenhum dano no sucesso, metade na falha."],
   [11,"Talento Confiável","Em perícias com proficiência, resultados de 9 ou menos no d20 contam como 10."],[14,"Sentido Cego","Sabe onde estão criaturas escondidas ou invisíveis a até 3 m."],
   [15,"Mente Escorregadia","Proficiência em resistências de Sabedoria."],[18,"Elusivo","Ataques contra você nunca têm vantagem (se não estiver incapacitado)."],
   [20,"Golpe de Sorte","Transforma um erro em acerto ou uma falha de teste em 20. 1 vez por descanso curto."],
   [3,"Mãos Rápidas (Ladrão)","Ação Ardilosa também serve para Prestidigitação, ferramentas de ladrão ou Usar um Objeto."],
   [3,"Andarilho de Telhados","Escalar não custa movimento extra; salto com corrida maior."],[9,"Furtividade Suprema","Vantagem em Furtividade se mover até metade do deslocamento."],
   [13,"Usar Instrumento Mágico","Ignora exigências de classe, espécie e nível para usar itens mágicos."],[17,"Reflexos de Ladrão","Dois turnos na primeira rodada de combate."]]},
 mago:{n:"Mago",ic:"📖",hd:6,saves:["int","sab"],arm:"Nenhuma",wpn:"Adagas, dardos, fundas, bordões e bestas leves",tools:"",sk:[2,["Arcanismo","História","Intuição","Investigação","Medicina","Religião"]],
  prio:["int","con","des","sab","car","for"],asi:[4,8,12,16,19],sub:["Escola de Evocação",2],gold:"4d4 × 10",
  cast:{ab:"int",type:"full",code:"M",kind:"prepared",cant:T([3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5])},
  kit:["Bordão","Bolsa de componentes","Pacote de estudioso"],kitTxt:"Bordão, bolsa de componentes, pacote de estudioso e grimório.",
  res:[["arcrec","Recuperação Arcana",()=>1,"long"]],
  f:[[1,"Conjuração","Inteligência. Grimório com 6 magias no 1º nível (+2 por nível). Prepara INT + nível de mago magias por descanso longo."],
   [1,"Recuperação Arcana","No descanso curto recupera espaços somando até metade do nível de mago (arredondado para cima; nenhum de 6º ou mais). 1 vez por dia."],
   [2,"Evocação Instruída (Escola de Evocação)","Copiar magias de evocação custa metade do tempo e do ouro."],
   [2,"Esculpir Magias","Em magias de evocação, escolhe 1 + nível da magia criaturas que passam automaticamente e não sofrem dano."],
   [6,"Truque Potente","Truques com resistência causam metade do dano mesmo no sucesso."],[10,"Evocação Fortalecida","Soma INT ao dano das magias de evocação."],
   [14,"Sobrecarga","Magias de evocação até 5º nível causam dano máximo (repetir no mesmo dia causa dano necrótico em você)."],
   [18,"Domínio de Magia","Uma magia de 1º e uma de 2º à vontade, sem gastar espaço."],[20,"Assinatura Mágica","Duas magias de 3º sempre preparadas, 1 vez cada por descanso curto sem espaço."]]},
 monge:{n:"Monge",ic:"👊",hd:8,saves:["for","des"],arm:"Nenhuma",wpn:"Simples e espadas curtas",tools:"Uma ferramenta de artesão ou instrumento",sk:[2,["Acrobacia","Atletismo","Furtividade","História","Intuição","Religião"]],
  prio:["des","sab","con","for","int","car"],asi:[4,8,12,16,19],sub:["Caminho da Mão Aberta",3],ud:"sab",xa:5,gold:"5d4",
  kit:["Espada curta","Pacote de aventureiro","Dardo","Dardo","Dardo","Dardo","Dardo","Dardo","Dardo","Dardo","Dardo","Dardo"],kitTxt:"Espada curta, pacote de aventureiro e 10 dardos.",
  res:[["ki","Ki",L=>L>=2?L:0,"short"]],
  f:[[1,"Defesa sem Armadura","Sem armadura e sem escudo, CA = 10 + DES + SAB."],
   [1,"Artes Marciais","Golpes desarmados e armas de monge usam DES ou FOR e dano __MA__; ação bônus para um golpe desarmado depois de atacar.","Ação bônus"],
   [2,"Ki","__KI__ pontos por descanso curto. Rajada de Golpes (2 golpes extras), Defesa Paciente (Esquiva) ou Passo do Vento (Desengajar/Disparada), 1 ki cada, ação bônus. CD = 8 + prof + SAB.","Ação bônus"],
   [2,"Movimento sem Armadura","+__UM__ m de deslocamento sem armadura nem escudo."],[3,"Defletir Projéteis","Reação: reduz o dano de um projétil em 1d10 + DES + nível; se zerar, pode devolver (1 ki).","Reação"],
   [4,"Queda Lenta","Reação: reduz dano de queda em 5 × nível.","Reação"],[5,"Ataque Extra","Ataca duas vezes quando usa a ação de Ataque."],
   [5,"Golpe Atordoante","Ao acertar corpo a corpo, 1 ki: resistência de CON ou atordoado até o fim do seu próximo turno."],
   [6,"Golpes de Ki","Golpes desarmados contam como mágicos."],[7,"Evasão","Resistência de DES contra área: nenhum dano no sucesso, metade na falha."],
   [7,"Mente Tranquila","Ação: encerra enfeitiçado ou amedrontado em você.","Ação"],[10,"Pureza Corporal","Imune a doenças e venenos."],
   [13,"Idiomas do Sol e da Lua","Entende todos os idiomas falados e é entendido."],[14,"Alma de Diamante","Proficiência em todas as resistências; 1 ki para rolar de novo uma que falhou."],
   [15,"Corpo Atemporal","Não sofre envelhecimento mágico e não precisa de comida nem água."],[18,"Corpo Vazio","4 ki: invisível por 1 minuto com resistência a quase tudo; 8 ki: Projeção Astral."],
   [20,"Autoperfeição","Na iniciativa, sem ki, recupera 4."],
   [3,"Técnica da Mão Aberta","Rajada de Golpes pode derrubar, empurrar 4,5 m ou impedir reações do alvo."],[6,"Integridade Corporal","Ação: cura 3 × nível de monge PV, 1 vez por descanso longo.","Ação"],
   [11,"Tranquilidade","Ao fim do descanso longo, efeito de santuário até atacar."],[17,"Palma Vibrante","3 ki: vibrações mortais; depois pode reduzir o alvo a 0 PV (resistência de CON, 10d10 necrótico se passar)."]]},
 patrulheiro:{n:"Patrulheiro",ic:"🏹",hd:10,saves:["for","des"],arm:"Armaduras leves e médias, escudos",wpn:"Simples e marciais",tools:"",sk:[3,["Adestrar Animais","Atletismo","Furtividade","Intuição","Investigação","Natureza","Percepção","Sobrevivência"]],
  prio:["des","sab","con","for","int","car"],asi:[4,8,12,16,19],sub:["Caçador",3],xa:5,style:true,gold:"5d4 × 10",
  cast:{ab:"sab",type:"half",code:"R",kind:"known",first:2,cant:()=>0,known:T([0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11])},
  kit:["Brunea","Espada curta","Espada curta","Pacote de explorador","Arco longo","Flechas (20)"],kitTxt:"Brunea, duas espadas curtas, pacote de explorador, arco longo e aljava com 20 flechas.",
  f:[[1,"Inimigo Favorito","Um tipo de inimigo (mais um no 6º e no 14º): vantagem para rastrear e lembrar informações sobre ele."],
   [1,"Explorador Natural","Um terreno favorito (mais no 6º e no 10º): viagem e sobrevivência facilitadas nele."],
   [2,"Estilo de Luta","__STYLE__"],[2,"Conjuração","Sabedoria. Conhece magias de patrulheiro a partir do 2º nível."],
   [3,"Consciência Primitiva","Gasta um espaço para sentir certos tipos de criatura a até 1,5 km."],[5,"Ataque Extra","Ataca duas vezes quando usa a ação de Ataque."],
   [8,"Passo da Terra","Terreno difícil não mágico não custa movimento extra; vantagem contra plantas mágicas."],
   [10,"Esconder-se à Plena Vista","1 minuto de camuflagem: +10 em Furtividade parado."],[14,"Desaparecer","Esconder como ação bônus; não pode ser rastreado sem magia."],
   [18,"Sentidos Selvagens","Percebe criaturas invisíveis a até 9 m."],[20,"Matador de Inimigos","1 vez por turno, soma SAB ao ataque ou ao dano contra inimigo favorito."],
   [3,"Presa do Caçador (Caçador)","Escolha: Matador de Colossos (+1d8 em alvo ferido), Matador de Gigantes (reação contra criatura Grande) ou Destruidor de Hordas (ataque extra em vizinho)."],
   [7,"Táticas Defensivas","Escolha: Fuga da Horda, Defesa contra Ataques Múltiplos ou Vontade de Aço."],
   [11,"Ataque Múltiplo","Escolha: Saraivada (ataque à distância em todos numa área) ou Ataque Giratório (corpo a corpo em todos ao redor)."],
   [15,"Defesa Superior do Caçador","Escolha: Evasão, Resistir à Maré ou Esquiva Sobrenatural."]]}
};
/* ---------- classes nas regras 2024 (SRD 5.2.1; resumos nossos) ---------- */
const A=s=>s.split(",").map(Number);
const PREP_STD=A("4,5,6,7,9,10,11,12,14,15,16,16,17,17,18,18,19,20,21,22");
const HALF24={}; for(let L=1;L<=20;L++) HALF24[L]=L===1?[2]:HALF[L];
const WM=(s)=>`Maestria em armas: usa a propriedade de maestria de ${s} armas à sua escolha (troca 1 no descanso longo).`;
const CL24={
 barbaro:{n:"Bárbaro",ic:"🪓",hd:12,saves:["for","con"],arm:"Armaduras leves e médias, escudos",wpn:"Simples e marciais",tools:"",sk:[2,["Adestrar Animais","Atletismo","Intimidação","Natureza","Percepção","Sobrevivência"]],
  prio:["for","con","des","sab","car","int"],asi:[4,8,12,16,19],sub:["Caminho do Furioso",3],ud:"con",xa:5,wm:true,gold:"75",
  kit:["Machado grande","Machadinha","Machadinha","Machadinha","Machadinha","Pacote de explorador"],kitGp:15,kitTxt:"Machado grande, 4 machadinhas, pacote de explorador e 15 po.",
  res:[["furia","Fúria",L=>A("2,2,3,3,3,4,4,4,4,4,4,5,5,5,5,5,6,6,6,6")[L-1],L=>"long"]],
  f:[[1,"Fúria","Ação bônus, até 10 minutos (renova ao atacar, forçar resistência ou usar ação bônus): resistência a dano contundente, cortante e perfurante, +__RAGE__ de dano com Força e vantagem em testes e resistências de Força. Sem conjurar nem concentração. Recupera 1 uso no descanso curto.","Ação bônus"],
   [1,"Defesa sem Armadura","Sem armadura, CA = 10 + DES + CON (pode usar escudo)."],[1,"Maestria em Armas","__WMN__"],
   [2,"Sentido de Perigo","Vantagem em resistências de Destreza (se não estiver incapacitado)."],[2,"Ataque Descuidado","Vantagem nos ataques com Força neste turno; ataques contra você também têm vantagem até seu próximo turno."],
   [3,"Conhecimento Primitivo","Mais uma perícia da lista; em fúria, testes de Acrobacia, Furtividade, Intimidação, Percepção e Sobrevivência podem usar Força."],
   [5,"Ataque Extra","Ataca duas vezes quando usa a ação de Ataque."],[5,"Movimento Rápido","+3 m de deslocamento sem armadura pesada."],
   [7,"Instinto Feral","Vantagem na iniciativa."],[7,"Investida Instintiva","Ao entrar em fúria, move até metade do deslocamento."],
   [9,"Golpe Brutal","Ao usar Ataque Descuidado, troca a vantagem de um ataque por +1d10 de dano e um efeito (empurrar 4,5 m ou reduzir deslocamento). 2d10 no 17º."],
   [11,"Fúria Implacável","Em fúria, ao cair a 0 PV: resistência de CON CD 10 (+5 a cada uso) para ficar com PV = 2 × nível de bárbaro."],
   [13,"Golpe Brutal Aprimorado","Novos efeitos: desvantagem na próxima resistência do alvo ou +5 de CA contra o próximo ataque dele... (veja o texto completo)."],
   [15,"Fúria Persistente","Ao rolar iniciativa recupera todos os usos (1 vez por descanso longo) e a fúria dura 10 minutos sem precisar renovar."],
   [18,"Poder Indomável","Se o total de um teste ou resistência de Força for menor que o valor de Força, use o valor."],
   [20,"Campeão Primitivo","Força e Constituição +4 (máximo 25)."],
   [3,"Frenesi (Caminho do Furioso)","Em fúria, ao usar Ataque Descuidado, o primeiro alvo atingido no turno sofre dano extra: d6 × seu bônus de dano de fúria."],
   [6,"Fúria Irracional","Em fúria, imune a enfeitiçado e amedrontado (efeitos ativos acabam)."],[10,"Retaliação","Reação ao sofrer dano de criatura a até 1,5 m: um ataque corpo a corpo contra ela.","Reação"],
   [14,"Presença Intimidante","Ação bônus: criaturas à sua escolha num raio de 9 m ficam amedrontadas (resistência de SAB). 1 vez por descanso longo, ou gaste uma fúria.","Ação bônus"]]},
 bardo:{n:"Bardo",ic:"🎻",hd:8,saves:["des","car"],arm:"Armaduras leves",wpn:"Simples",tools:"Três instrumentos musicais",sk:[3,null],
  prio:["car","des","con","sab","int","for"],asi:[4,8,12,16,19],sub:["Colégio do Conhecimento",3],gold:"90",
  cast:{ab:"car",type:"full",code:"B",kind:"prepared",prep:L=>PREP_STD[L-1],cant:L=>L>=10?4:L>=4?3:2},
  kit:["Couro","Adaga","Adaga","Alaúde","Pacote de artista"],kitGp:19,kitTxt:"Armadura de couro, 2 adagas, um instrumento (alaúde), pacote de artista e 19 po.",
  res:[["insp","Inspiração de Bardo",()=>Math.max(1,M("car")),L=>L>=5?"short":"long"]],
  f:[[1,"Inspiração de Bardo","Ação bônus: uma criatura a até 18 m ganha um dado __BDIE24__ para somar a um d20 que falhar na próxima hora. Usos: CAR por descanso longo (curto a partir do 5º).","Ação bônus"],
   [1,"Conjuração","Carisma. Prepara a quantidade da tabela de magias de bardo; troca uma ao subir de nível. Foco: instrumento musical."],
   [2,"Aptidão","Dobra a proficiência em 2 perícias (mais 2 no 9º)."],[2,"Versatilidade","Soma metade da proficiência em testes de atributo sem proficiência."],
   [5,"Fonte de Inspiração","Inspiração volta no descanso curto; pode gastar um espaço de magia para recuperar 1 uso."],
   [7,"Contraencanto","Reação: quando você ou alguém a 9 m falha numa resistência contra amedrontar ou enfeitiçar, ela rola de novo com vantagem.","Reação"],
   [10,"Segredos Mágicos","Pode preparar magias das listas de bardo, clérigo, druida e mago."],[18,"Inspiração Superior","Ao rolar iniciativa, volta a ter pelo menos 2 usos."],
   [20,"Palavras de Criação","Sempre tem Palavra de Poder: Curar e Palavra de Poder: Matar preparadas e pode mirar uma segunda criatura."],
   [3,"Bônus de Proficiência (Colégio do Conhecimento)","Proficiência em 3 perícias à sua escolha."],[3,"Palavras Cortantes","Reação: gasta Inspiração para subtrair o dado do dano ou do teste de uma criatura a até 18 m.","Reação"],
   [6,"Descobertas Mágicas","Aprende 2 magias de clérigo, druida ou mago, sempre preparadas."],[14,"Perícia Inigualável","Ao falhar num teste, gasta Inspiração e soma o dado."]]},
 bruxo:{n:"Bruxo",ic:"👁️",hd:8,saves:["sab","car"],arm:"Armaduras leves",wpn:"Simples",tools:"",sk:[2,["Arcanismo","Enganação","História","Intimidação","Investigação","Natureza","Religião"]],
  prio:["car","con","des","sab","int","for"],asi:[4,8,12,16,19],sub:["Patrono Corruptor",3],gold:"100",
  cast:{ab:"car",type:"pact",code:"W",kind:"prepared",prep:L=>A("2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15")[L-1],cant:L=>L>=10?4:L>=4?3:2},
  kit:["Couro","Foice curta","Adaga","Adaga","Pacote de estudioso"],kitGp:15,kitTxt:"Armadura de couro, foice, 2 adagas, foco arcano, livro, pacote de estudioso e 15 po.",
  res:[["mcun","Astúcia Mágica",L=>L>=2?1:0,"long"],["contact","Contatar o Patrono",L=>L>=9?1:0,"long"]],
  f:[[1,"Invocações Místicas","Conhece __INV24__ invocações (ex.: Pacto da Lâmina, da Corrente ou do Tomo; Rajada Agonizante). Anote quais em Notas."],
   [1,"Magia de Pacto","Carisma. Poucos espaços, todos do nível mais alto que você conjura; voltam no descanso curto."],
   [2,"Astúcia Mágica","Ritual de 1 minuto: recupera metade dos espaços de pacto gastos, 1 vez por descanso longo."],
   [9,"Contatar o Patrono","Contato Extraplanar com o patrono sem gastar espaço, 1 vez por descanso longo, com sucesso automático."],
   [11,"Arcana Mística","Uma magia de 6º nível 1 vez por descanso longo (7º no 13º, 8º no 15º, 9º no 17º)."],
   [20,"Mestre Místico","Ao usar Astúcia Mágica, recupera todos os espaços de pacto."],
   [3,"Bênção do Obscuro (Patrono Corruptor)","Ao reduzir um inimigo a 0 PV: PV temporários = CAR + nível de bruxo."],[3,"Magias do Corruptor","Mãos Flamejantes, Comando e outras sempre preparadas por nível."],
   [6,"Sorte do Próprio Obscuro","Soma 1d10 a um teste de atributo ou resistência; usos = CAR por descanso longo."],
   [10,"Resistência Demoníaca","Escolhe um tipo de dano para ter resistência a cada descanso."],[14,"Lançar no Inferno","Ao acertar: o alvo vai aos planos inferiores até o fim do seu próximo turno e sofre 8d10 psíquico. 1 vez por descanso longo."]]},
 clerigo:{n:"Clérigo",ic:"✝️",hd:8,saves:["sab","car"],arm:"Armaduras leves e médias, escudos",wpn:"Simples",tools:"",sk:[2,["História","Intuição","Medicina","Persuasão","Religião"]],
  prio:["sab","con","for","des","car","int"],asi:[4,8,12,16,19],sub:["Domínio da Vida",3],gold:"110",
  cast:{ab:"sab",type:"full",code:"C",kind:"prepared",prep:L=>PREP_STD[L-1],cant:L=>L>=10?5:L>=4?4:3,always:[[3,["Ajuda","Bênção","Curar Ferimentos","Restauração Menor"]],[5,["Palavra Curativa em Massa","Revivificar"]],[7,["Aura de Vida","Proteção contra a Morte"]],[9,["Restauração Maior","Curar Ferimentos em Massa"]]]},
  kit:["Camisão de malha","Escudo","Maça","Emblema","Pacote de sacerdote"],kitGp:7,kitTxt:"Camisão de malha, escudo, maça, símbolo sagrado, pacote de sacerdote e 7 po.",
  res:[["cdc","Canalizar Divindade",L=>L>=18?4:L>=6?3:L>=2?2:0,"short1"]],
  f:[[1,"Conjuração","Sabedoria. Prepara a quantidade da tabela de magias de clérigo. Foco: símbolo sagrado."],
   [1,"Ordem Divina","Escolha: Protetor (armas marciais e armadura pesada) ou Taumaturgo (um truque a mais e soma SAB em Arcanismo e Religião)."],
   [2,"Canalizar Divindade","Usos por descanso longo (1 volta no curto): Centelha Divina (cura ou dano radiante 1d8 + SAB, mais dados com o nível) ou Expulsar Mortos-Vivos.","Ação"],
   [5,"Calcinar Mortos-Vivos","Mortos-vivos que falham na Expulsão sofrem dano radiante (SAB × d8)."],
   [7,"Golpes Abençoados","Escolha: Golpe Divino (+1d8 radiante ou necrótico com arma, 1 vez por turno) ou Truque Potente (soma SAB ao dano de truques)."],
   [10,"Intervenção Divina","Ação: conjura qualquer magia de clérigo de até 5º nível sem espaço nem componentes, 1 vez por descanso longo.","Ação"],
   [14,"Golpes Abençoados Aprimorados","O efeito escolhido em Golpes Abençoados fica mais forte (2d8 ou PV temporários)."],
   [20,"Intervenção Divina Maior","Intervenção Divina pode conjurar Desejo (depois 2d4 descansos longos sem usar)."],
   [3,"Discípulo da Vida (Domínio da Vida)","Magias de cura de 1º nível ou mais curam 2 + nível do espaço a mais."],[3,"Preservar a Vida","Canalizar Divindade: distribui 5 × nível de clérigo em PV entre criaturas a até 9 m (até metade do máximo de cada).","Ação"],
   [6,"Curador Abençoado","Ao curar outra criatura com magia, você recupera 2 + nível do espaço."],[17,"Cura Suprema","Magias e Canalizar Divindade de cura usam o valor máximo dos dados."]]},
 druida:{n:"Druida",ic:"🌿",hd:8,saves:["int","sab"],arm:"Armaduras leves, escudos",wpn:"Simples",tools:"Kit de herbalismo",sk:[2,["Arcanismo","Adestrar Animais","Intuição","Medicina","Natureza","Percepção","Religião","Sobrevivência"]],
  prio:["sab","con","des","int","for","car"],asi:[4,8,12,16,19],sub:["Círculo da Terra",3],gold:"50",
  cast:{ab:"sab",type:"full",code:"D",kind:"prepared",prep:L=>PREP_STD[L-1],cant:L=>L>=10?4:L>=4?3:2},
  kit:["Couro","Escudo","Foice curta","Pacote de explorador"],kitGp:9,kitTxt:"Armadura de couro, escudo, foice, foco druídico, pacote de explorador, kit de herbalismo e 9 po.",
  res:[["wild","Forma Selvagem",L=>L>=17?4:L>=6?3:L>=2?2:0,"short1"],["natrec","Recuperação Natural",L=>L>=3?1:0,"long"]],
  f:[[1,"Conjuração","Sabedoria. Prepara a quantidade da tabela de magias de druida. Foco: foco druídico."],[1,"Druídico","Idioma secreto; Falar com Animais sempre preparada."],
   [1,"Ordem Primitiva","Escolha: Mago (um truque a mais e soma SAB em Arcanismo e Natureza) ou Guardião (armas marciais e armadura média)."],
   [2,"Forma Selvagem","Ação bônus: vira uma fera conhecida (ND __WS24__) por até metade do nível em horas. Usos: veja Recursos (1 volta no descanso curto).","Ação bônus"],
   [2,"Companheiro Selvagem","Gasta Forma Selvagem ou um espaço para conjurar Encontrar Familiar sem componentes."],
   [5,"Ressurgimento Selvagem","Sem usos de Forma Selvagem, gasta um espaço para recuperar 1; ou gasta Forma Selvagem para um espaço de 1º (1 vez por descanso longo)."],
   [7,"Fúria Elemental","Escolha: Golpe Primitivo (+1d8 de dano elemental com arma ou fera) ou Conjuração Potente (soma SAB ao dano de truques)."],
   [15,"Fúria Elemental Aprimorada","O efeito escolhido fica mais forte."],[18,"Magias Bestiais","Conjura na Forma Selvagem."],[20,"Arquidruida","Recupera Forma Selvagem na iniciativa; converte Forma Selvagem em espaços; envelhece mais devagar."],
   [3,"Magias do Círculo (Círculo da Terra)","Magias extras sempre preparadas conforme o terreno (árido, polar, temperado ou tropical)."],[3,"Auxílio da Terra","Gasta Forma Selvagem: dano necrótico 2d6 numa área e cura 2d6 num aliado.","Ação"],
   [6,"Recuperação Natural","No descanso curto recupera espaços somando até metade do nível de druida. 1 vez por descanso longo."],
   [10,"Proteção da Natureza","Imune a envenenado e resistência ao dano do seu terreno."],[14,"Santuário da Natureza","Gasta Forma Selvagem: árvores espectrais dão cobertura e resistência a aliados numa área.","Ação"]]},
 feiticeiro:{n:"Feiticeiro",ic:"🔥",hd:6,saves:["con","car"],arm:"Nenhuma",wpn:"Simples",tools:"",sk:[2,["Arcanismo","Enganação","Intuição","Intimidação","Persuasão","Religião"]],
  prio:["car","con","des","sab","int","for"],asi:[4,8,12,16,19],sub:["Feitiçaria Dracônica",3],ud:"drac3",hpPer3:1,gold:"50",
  cast:{ab:"car",type:"full",code:"F",kind:"prepared",prep:L=>A("2,4,6,7,9,10,11,12,14,15,16,16,17,17,18,18,19,20,21,22")[L-1],cant:L=>L>=10?6:L>=4?5:4},
  kit:["Lança","Adaga","Adaga","Pacote de aventureiro"],kitGp:28,kitTxt:"Lança, 2 adagas, foco arcano (cristal), pacote de aventureiro e 28 po.",
  res:[["innate","Feitiçaria Inata",()=>2,"long"],["sorc","Pontos de Feitiçaria",L=>L>=2?L:0,"long"]],
  f:[[1,"Conjuração","Carisma. Prepara a quantidade da tabela de magias de feiticeiro."],
   [1,"Feitiçaria Inata","Ação bônus, 1 minuto: +1 na CD das suas magias e vantagem nos ataques com magia. 2 vezes por descanso longo.","Ação bônus"],
   [2,"Fonte de Magia","Pontos de feitiçaria = nível. Troca pontos por espaços ou espaços por pontos.","Ação bônus"],
   [2,"Metamagia","Conhece __META24__ opções (Acelerada, Distante, Gêmea, Sutil...) pagas com pontos de feitiçaria."],
   [5,"Restauração Feiticeira","No descanso curto recupera pontos = metade do nível, 1 vez por descanso longo."],
   [7,"Feitiçaria Encarnada","Sem usos de Feitiçaria Inata, ativa por 2 pontos; nela usa até duas Metamagias por magia."],
   [20,"Apoteose Arcana","Na Feitiçaria Inata, uma Metamagia por turno sem custo."],
   [3,"Resiliência Dracônica (Feitiçaria Dracônica)","+1 PV por nível de feiticeiro (contando o 3º); sem armadura, CA = 10 + DES + CAR."],[3,"Magias Dracônicas","Magias extras sempre preparadas por nível."],
   [6,"Afinidade Elemental","Resistência a um tipo de dano dracônico e soma CAR ao dano desse tipo."],[14,"Asas de Dragão","Ação bônus: voo de 18 m por 1 hora, 1 vez por descanso longo (ou 3 pontos).","Ação bônus"],
   [18,"Companheiro Dragão","Conjura Invocar Dragão sem componentes, 1 vez por descanso longo."]]},
 guerreiro:{n:"Guerreiro",ic:"⚔️",hd:10,saves:["for","con"],arm:"Todas as armaduras e escudos",wpn:"Simples e marciais",tools:"",sk:[2,["Acrobacia","Adestrar Animais","Atletismo","História","Intuição","Intimidação","Persuasão","Percepção","Sobrevivência"]],
  prio:["for","con","des","sab","car","int"],asi:[4,6,8,12,14,16,19],sub:["Campeão",3],xa:5,style:true,wm:true,gold:"155",
  kit:["Cota de malha","Espada grande","Mangual","Azagaia","Azagaia","Azagaia","Azagaia","Azagaia","Azagaia","Azagaia","Azagaia","Pacote de aventureiro"],kitGp:4,kitTxt:"Cota de malha, espada grande, mangual, 8 azagaias, pacote de aventureiro e 4 po.",
  res:[["fol","Retomar o Fôlego",L=>A("2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4")[L-1],"short1"],["surge","Surto de Ação",L=>L>=17?2:L>=2?1:0,"short"],["indom","Indomável",L=>L>=17?3:L>=13?2:L>=9?1:0,"long"]],
  f:[[1,"Estilo de Luta","__STYLE__"],[1,"Retomar o Fôlego","Ação bônus: recupera 1d10 + nível de guerreiro em PV. Usos: veja Recursos (1 volta no descanso curto).","Ação bônus"],[1,"Maestria em Armas","__WMN__"],
   [2,"Surto de Ação","Uma ação extra no seu turno (não pode ser Magia). 1 vez por descanso curto (2 no 17º).","Automática"],
   [2,"Mente Tática","Ao falhar num teste de atributo, gasta Retomar o Fôlego para somar 1d10 (se ainda falhar, não gasta)."],
   [5,"Ataque Extra","Ataca __XA__ vezes quando usa a ação de Ataque."],[5,"Mudança Tática","Ao usar Retomar o Fôlego, move até metade do deslocamento sem provocar ataques de oportunidade."],
   [9,"Indomável","Rola de novo uma resistência que falhou, somando o nível de guerreiro. Usos: veja Recursos.","Reação"],
   [9,"Mestre Tático","Ao atacar, pode trocar a maestria da arma por Empurrar, Minar ou Lentidão."],
   [13,"Ataques Estudados","Ao errar um ataque, tem vantagem no próximo contra o mesmo alvo."],
   [3,"Crítico Aprimorado (Campeão)","Crítico com 19 ou 20 nos ataques (18–20 no 15º)."],[3,"Atleta Notável","Vantagem na iniciativa e em Atletismo; salto com corrida maior após um crítico."],
   [7,"Estilo de Luta Adicional","Um segundo estilo de luta (anote em Notas)."],[10,"Guerreiro Heroico","Ganha Inspiração Heroica no início de cada turno em que não tiver."],
   [15,"Crítico Superior","Crítico com 18, 19 ou 20."],[18,"Sobrevivente","Vantagem em salvaguardas contra a morte; no início do turno, com até metade dos PV, recupera 5 + CON."]]},
 ladino:{n:"Ladino",ic:"🗡️",hd:8,saves:["des","int"],arm:"Armaduras leves",wpn:"Simples e marciais com acuidade ou leves",tools:"Ferramentas de ladrão",sk:[4,["Acrobacia","Atletismo","Enganação","Intuição","Intimidação","Investigação","Percepção","Persuasão","Prestidigitação","Furtividade"]],
  prio:["des","con","int","sab","car","for"],asi:[4,8,10,12,16,19],sub:["Ladrão",3],wm:true,gold:"100",
  kit:["Couro","Adaga","Adaga","Espada curta","Arco curto","Flechas (20)","Ferramentas de ladrão","Pacote de assaltante"],kitGp:8,kitTxt:"Armadura de couro, 2 adagas, espada curta, arco curto e 20 flechas, ferramentas de ladrão, pacote de assaltante e 8 po.",
  f:[[1,"Especialização","Dobra a proficiência em 2 perícias (mais 2 no 6º)."],[1,"Ataque Furtivo","1 vez por turno, +__SNEAK__ no acerto com arma de acuidade ou à distância, com vantagem ou com um aliado ao lado do alvo."],
   [1,"Gíria de Ladrão","Linguagem secreta e mais um idioma."],[1,"Maestria em Armas","__WMN__"],[2,"Ação Ardilosa","Ação bônus: Disparada, Desengajar ou Esconder.","Ação bônus"],
   [3,"Mira Firme","Ação bônus sem ter se movido: vantagem no próximo ataque; deslocamento 0 até o fim do turno.","Ação bônus"],
   [5,"Golpe Astuto","Troca dados do Ataque Furtivo por efeitos: Veneno, Tropeçar, Recuar (e mais no 11º e 14º)."],[5,"Esquiva Sobrenatural","Reação: reduz à metade o dano de um ataque que você vê.","Reação"],
   [7,"Evasão","Resistência de DES contra área: nenhum dano no sucesso, metade na falha."],[7,"Talento Confiável","Em perícias e ferramentas com proficiência, 9 ou menos no d20 conta como 10."],
   [11,"Golpe Astuto Aprimorado","Até dois efeitos de Golpe Astuto por Ataque Furtivo."],[14,"Golpes Ardilosos","Novos efeitos: Atordoar, Nocautear, Obscurecer."],
   [15,"Mente Escorregadia","Proficiência em resistências de Sabedoria e Carisma."],[18,"Elusivo","Ataques contra você nunca têm vantagem (se não estiver incapacitado)."],
   [20,"Golpe de Sorte","Transforma uma falha num d20 em 20. 1 vez por descanso curto."],
   [3,"Mãos Rápidas (Ladrão)","Ação Ardilosa também serve para Prestidigitação, ferramentas de ladrão ou Usar um Objeto."],[3,"Andarilho de Telhados","Deslocamento de escalada igual ao normal; salto maior."],
   [9,"Furtividade Suprema","Novo Golpe Astuto: Ataque Furtivo sem quebrar o estado de escondido."],[13,"Usar Instrumento Mágico","Até 4 itens em sintonia e usa pergaminhos de qualquer lista."],
   [17,"Reflexos de Ladrão","Dois turnos na primeira rodada de combate."]]},
 mago:{n:"Mago",ic:"📖",hd:6,saves:["int","sab"],arm:"Nenhuma",wpn:"Simples",tools:"",sk:[2,["Arcanismo","História","Intuição","Investigação","Medicina","Natureza","Religião"]],
  prio:["int","con","des","sab","car","for"],asi:[4,8,12,16,19],sub:["Evocador",3],gold:"55",
  cast:{ab:"int",type:"full",code:"M",kind:"prepared",prep:L=>A("4,5,6,7,9,10,11,12,14,15,16,16,17,18,19,21,22,23,24,25")[L-1],cant:L=>L>=10?5:L>=4?4:3},
  kit:["Adaga","Adaga","Bordão","Pacote de estudioso"],kitGp:5,kitTxt:"2 adagas, bordão (foco arcano), túnica, grimório, pacote de estudioso e 5 po.",
  res:[["arcrec","Recuperação Arcana",()=>1,"long"]],
  f:[[1,"Conjuração","Inteligência. Grimório com 6 magias no 1º nível (+2 por nível); prepara a quantidade da tabela."],[1,"Adepto de Rituais","Conjura como ritual qualquer magia de ritual do grimório, mesmo sem preparar."],
   [1,"Recuperação Arcana","No descanso curto recupera espaços somando até metade do nível de mago (nenhum de 6º ou mais). 1 vez por descanso longo."],
   [2,"Erudito","Dobra a proficiência em uma perícia: Arcanismo, História, Investigação, Medicina, Natureza ou Religião."],
   [5,"Memorizar Magia","No descanso curto troca uma magia preparada por outra do grimório."],[18,"Domínio de Magia","Uma magia de 1º e uma de 2º à vontade, sem gastar espaço."],
   [20,"Assinatura Mágica","Duas magias de 3º sempre preparadas, 1 vez cada por descanso curto sem espaço."],
   [3,"Erudito de Evocação (Evocador)","Copiar magias de evocação custa metade; aprende 2 de evocação de graça."],[3,"Truque Potente","Truques de dano causam metade do dano mesmo quando o alvo resiste ou você erra."],
   [6,"Esculpir Magias","Em magias de evocação, escolhe 1 + nível da magia criaturas que passam automaticamente e não sofrem dano."],
   [10,"Evocação Fortalecida","Soma INT ao dano de uma magia de evocação de mago."],[14,"Sobrecarga","Magias de mago de até 5º causam dano máximo (repetir no mesmo dia causa dano necrótico em você)."]]},
 monge:{n:"Monge",ic:"👊",hd:8,saves:["for","des"],arm:"Nenhuma",wpn:"Simples e marciais leves",tools:"Uma ferramenta de artesão ou instrumento",sk:[2,["Acrobacia","Atletismo","Furtividade","História","Intuição","Religião"]],
  prio:["des","sab","con","for","int","car"],asi:[4,8,12,16,19],sub:["Guerreiro da Mão Aberta",3],ud:"sab",xa:5,gold:"50",
  kit:["Lança","Adaga","Adaga","Adaga","Adaga","Adaga","Pacote de aventureiro"],kitGp:11,kitTxt:"Lança, 5 adagas, uma ferramenta ou instrumento, pacote de aventureiro e 11 po.",
  res:[["ki","Pontos de Foco",L=>L>=2?L:0,"short"],["meta","Metabolismo Sobrenatural",L=>L>=2?1:0,"long"]],
  f:[[1,"Artes Marciais","Golpes desarmados e armas de monge usam DES ou FOR e dano __MA24__; ação bônus para um golpe desarmado.","Ação bônus"],[1,"Defesa sem Armadura","Sem armadura e sem escudo, CA = 10 + DES + SAB."],
   [2,"Foco do Monge","__KI__ pontos de foco por descanso curto: Rajada de Golpes (2 golpes), Defesa Paciente (Desengajar + Esquiva) ou Passo do Vento (Disparada + salto), 1 ponto cada; versões grátis de Desengajar/Disparada. CD = 8 + prof + SAB.","Ação bônus"],
   [2,"Movimento sem Armadura","+__UM__ m de deslocamento sem armadura nem escudo."],[2,"Metabolismo Sobrenatural","Na iniciativa, recupera todos os pontos de foco e cura um dado de Artes Marciais + nível. 1 vez por descanso longo."],
   [3,"Defletir Ataques","Reação: reduz o dano de um ataque em 1d10 + DES + nível; se zerar, gasta 1 foco para redirecionar.","Reação"],
   [4,"Queda Lenta","Reação: reduz dano de queda em 5 × nível.","Reação"],[5,"Ataque Extra","Ataca duas vezes quando usa a ação de Ataque."],
   [5,"Golpe Atordoante","1 vez por turno ao acertar, 1 foco: resistência de CON ou atordoado até seu próximo turno (no sucesso, deslocamento pela metade e vantagem no próximo ataque contra ele)."],
   [6,"Golpes Fortalecidos","Golpes desarmados podem causar dano de energia."],[7,"Evasão","Resistência de DES contra área: nenhum dano no sucesso, metade na falha."],
   [9,"Movimento Acrobático","Corre por paredes verticais e líquidos no seu turno."],[10,"Foco Elevado","Rajada com 3 golpes, Defesa Paciente dá PV temporários, Passo do Vento leva um aliado."],
   [10,"Autorrestauração","Encerra enfeitiçado, amedrontado ou envenenado no fim do turno; não sofre exaustão por fome e sede."],
   [13,"Defletir Energia","Defletir Ataques funciona contra qualquer tipo de dano."],[14,"Sobrevivente Disciplinado","Proficiência em todas as resistências; 1 foco para rolar de novo uma falha."],
   [15,"Foco Perfeito","Na iniciativa, com 3 ou menos pontos de foco, volta a 4."],[18,"Defesa Superior","3 foco: resistência a todo dano exceto energia por 1 minuto."],
   [20,"Corpo e Mente","Destreza e Sabedoria +4 (máximo 25)."],
   [3,"Técnica da Mão Aberta (Guerreiro da Mão Aberta)","Cada golpe da Rajada pode Desalojar, Empurrar 4,5 m ou Derrubar."],[6,"Integridade Corporal","Ação bônus: cura um dado de Artes Marciais + SAB; usos = SAB por descanso longo.","Ação bônus"],
   [11,"Passo Ligeiro","Ao usar ação bônus que não seja Passo do Vento, também usa Passo do Vento."],[17,"Palma Trêmula","4 foco: vibrações; depois, ação para causar 10d12 de energia (metade se passar em CON)."]]},
 patrulheiro:{n:"Patrulheiro",ic:"🏹",hd:10,saves:["for","des"],arm:"Armaduras leves e médias, escudos",wpn:"Simples e marciais",tools:"",sk:[3,["Adestrar Animais","Atletismo","Furtividade","Intuição","Investigação","Natureza","Percepção","Sobrevivência"]],
  prio:["des","sab","con","for","int","car"],asi:[4,8,12,16,19],sub:["Caçador",3],xa:5,style:true,wm:true,gold:"150",
  cast:{ab:"sab",type:"half24",code:"R",kind:"prepared",first:1,prep:L=>A("2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15")[L-1],cant:()=>0},
  kit:["Couro batido","Cimitarra","Espada curta","Arco longo","Flechas (20)","Pacote de explorador"],kitGp:7,kitTxt:"Couro batido, cimitarra, espada curta, arco longo e 20 flechas, foco druídico, pacote de explorador e 7 po.",
  res:[["mark","Marca do Caçador grátis",L=>A("2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,6,6,6,6")[L-1],"long"]],
  f:[[1,"Conjuração","Sabedoria. Prepara a quantidade da tabela de magias de patrulheiro, a partir do 1º nível."],
   [1,"Inimigo Favorito","Marca do Caçador sempre preparada; conjura algumas vezes sem espaço (veja Recursos)."],[1,"Maestria em Armas","__WMN__"],
   [2,"Explorador Hábil","Especialização numa perícia e mais 2 idiomas."],[2,"Estilo de Luta","__STYLE__"],[5,"Ataque Extra","Ataca duas vezes quando usa a ação de Ataque."],
   [6,"Andarilho","+3 m de deslocamento e deslocamento de escalada e natação."],[9,"Especialização","Mais 2 perícias com especialização."],
   [10,"Incansável","Ação mágica: PV temporários 1d8 + SAB (SAB vezes por descanso longo); descanso curto reduz exaustão."],
   [13,"Caçador Implacável","Dano não quebra a concentração na Marca do Caçador."],[14,"Véu da Natureza","Ação bônus: invisível até o fim do próximo turno; SAB vezes por descanso longo.","Ação bônus"],
   [17,"Caçador Preciso","Vantagem nos ataques contra o alvo da Marca do Caçador."],[18,"Sentidos Selvagens","Visão às cegas de 9 m."],
   [20,"Matador de Inimigos","O dado da Marca do Caçador vira d10."],
   [3,"Conhecimento do Caçador (Caçador)","Ao marcar uma criatura, sabe as imunidades, resistências e vulnerabilidades dela."],[3,"Presa do Caçador","Escolha: Matador de Colossos (+1d8 em alvo ferido) ou Destruidor de Hordas (ataque extra num vizinho)."],
   [7,"Táticas Defensivas","Escolha: Fuga da Horda ou Defesa contra Ataques Múltiplos."],[11,"Presa Superior","Dano da Marca do Caçador também atinge outra criatura próxima."],
   [15,"Defesa Superior do Caçador","Reação ao sofrer dano: resistência a esse tipo até o fim do turno.","Reação"]]}
};

CL24.barbaro.wmT=A("2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4"); CL24.guerreiro.wmT=A("3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,6,6,6,6,6");
window.CE_CLASSES=CL; window.CE_CLASSES24=CL24;
const CLS=o=>{ const c=(o||S||{}).cls; return c&&CL[c]?c:"paladino"; };
const D0=o=>{ o=o||S||{}; const c=CLS(o); if(c==="paladino") return null; return (o.rules==="2024"&&CL24[c])||CL[c]; };
/* subclasses extras (resumos próprios). Fonte: Caldeirão de Tudo da Tasha (não temos o PDF; sem página) */
const PBL=L=>Math.ceil(L/4)+1;
const runesKnown=L=>L>=15?5:L>=10?4:L>=7?3:L>=3?2:0;
const RUNES=[
 {id:"colina",n:"da Colina",g:"Haug",a:"Ação bônus",t:"Passivo: vantagem em resistências contra ficar envenenado e resistência a dano de veneno. Invocar (ação bônus): resistência a dano contundente, cortante e perfurante por 1 minuto."},
 {id:"fogo",n:"do Fogo",g:"Ild",a:"Automática",t:"Passivo: proficiência dobrada em testes que usam ferramentas com que você tem proficiência. Invocar (ao acertar um ataque com arma): o alvo faz resistência de Força CD __CD__ ou fica impedido por grilhões de fogo por 1 minuto, sofrendo 2d6 de fogo no início de cada turno dele; repete a resistência no fim de cada turno."},
 {id:"gelo",n:"do Gelo",g:"Ise",a:"Ação bônus",t:"Passivo: vantagem em Adestrar Animais e Intimidação. Invocar (ação bônus): Força +2 por 10 minutos (pode passar de 20, até 30)."},
 {id:"nuvem",n:"da Nuvem",g:"Skye",a:"Reação",t:"Passivo: vantagem em Prestidigitação e Enganação. Invocar (reação, quando você ou alguém que você vê a até 9 m é atingido por um ataque): o ataque passa para outra criatura a até 9 m de você (não o atacante), com a mesma jogada."},
 {id:"pedra",n:"da Pedra",g:"Stein",a:"Reação",t:"Passivo: vantagem em Intuição e visão no escuro de 18 m (ou +9 m se já tiver). Invocar (reação, quando uma criatura que você vê termina o turno a até 9 m): resistência de Sabedoria CD __CD__ ou fica enfeitiçada por 1 minuto, com deslocamento 0 e incapacitada; acaba se ela sofrer dano ou alguém usar uma ação para despertá-la."},
 {id:"tempestade",n:"da Tempestade",g:"Uvar",a:"Ação bônus",t:"Passivo: vantagem em Arcanismo e não pode ser surpreendido enquanto não estiver incapacitado. Invocar (ação bônus): estado profético por 1 minuto; nesse tempo, quando você ou alguém que você vê a até 18 m faz ataque, resistência ou teste, você pode usar a reação para dar vantagem ou desvantagem."}];
window.CE_RUNES=RUNES;
window.ceToggleRune=function(id){ const a=S.runes=(S.runes||[]).slice(), i=a.indexOf(id), lim=runesKnown(LEVEL);
  if(i>=0) a.splice(i,1); else { if(a.length>=lim){ toast(`No nível ${LEVEL} você conhece ${lim} runas. Desmarque uma antes.`); renderAll(); return; } a.push(id); }
  save(); renderAll(); };
const SUBS={clerigo:[{id:"paz",n:"Domínio da Paz",src:"Caldeirão de Tudo da Tasha",
  drop:/Domínio da Vida|Preservar a Vida|Curador Abençoado|Cura Suprema/,
  always:[[1,["Heroísmo","Santuário"]],[3,["Ajuda","Vínculo Protetor"]],[5,["Sinal de Esperança","Enviar Mensagem"]],[7,["Aura de Pureza","Esfera Resiliente de Otiluke"]],[9,["Restauração Maior","Ligação Telepática de Rary"]]],
  res:[["bond","Elo Encorajador",L=>PBL(L),"long"]],
  f:[[1,"Instrumento da Paz (Domínio da Paz)","Proficiência em uma perícia à escolha: Intuição, Atuação ou Persuasão."],
   [1,"Elo Encorajador","Ação: liga até (bônus de proficiência) criaturas voluntárias a até 9 m, você incluso, por 10 minutos. Uma vez por turno, uma criatura ligada que esteja a até 9 m de outra ligada soma 1d4 a uma jogada de ataque, teste de atributo ou de resistência. Usos: bônus de proficiência por descanso longo.","Ação"],
   [2,"Canalizar Divindade: Bálsamo da Paz","Ação: você se move até seu deslocamento sem provocar ataques de oportunidade. Cada criatura de quem você passar a até 1,5 m pode recuperar 2d6 + SAB PV (cada uma só uma vez por uso).","Ação"],
   [6,"Elo Protetor","Quando uma criatura do Elo Encorajador vai sofrer dano, outra criatura ligada a até 9 m pode usar a reação para se teleportar para perto dela e sofrer todo o dano no lugar.","Reação"],
   [8,"Conjuração Potente","Soma SAB ao dano dos truques de clérigo."],
   [17,"Elo Expansivo","O Elo Encorajador e o Elo Protetor passam a valer a até 18 m, e quem usa o Elo Protetor tem resistência ao dano que recebe."]]}],
 /* Guerreiro Rúnico (Rune Knight): Unearthed Arcana "Fighter, Ranger, and Rogue" (2019). Resumos próprios; a versão final do Tasha é diferente. */
 guerreiro:[{id:"runico",n:"Guerreiro Rúnico",src:"Unearthed Arcana 2019",
  drop:/Campeão|Atleta Notável|Estilo de Luta Adicional|Guerreiro Heroico|Crítico Superior|Sobrevivente/,
  res:[["gmight","Poder dos Gigantes",L=>L>=3?2:0,"long"]].concat(RUNES.map(r=>["rn_"+r.id,"Runa "+r.n,L=>L>=3&&(S.runes||[]).includes(r.id)?(L>=15?2:1):0,"short"])),
  fx:L=>{ const cd=8+PROF+M("int"), mine=RUNES.filter(r=>(S.runes||[]).includes(r.id));
    return [[3,"Magia Rúnica (Guerreiro Rúnico)",`Conhece ${runesKnown(L)} runas (escolha no modo de edição, ao lado da subclasse). Ao fim de um descanso longo, grava cada runa num objeto diferente: arma, armadura ou escudo (uma runa por objeto, dura até o próximo descanso longo). Cada runa dá um efeito passivo enquanto você veste ou carrega o objeto e pode ser invocada ${L>=15?"2 vezes":"1 vez"} por descanso curto. CD das runas: ${cd} (8 + proficiência + INT). Ao subir de nível, pode trocar uma runa.`]]
     .concat(mine.map(r=>[3,`Runa ${r.n} (${r.g})`,r.t.replace("__CD__",cd),r.a])); },
  f:[[3,"Proficiências Adicionais","Proficiência com ferramentas de ferreiro; fala, lê e escreve Gigante."],
   [3,"Poder dos Gigantes","Ação bônus, 1 minuto: você fica Grande (se tiver espaço), tem vantagem em testes e resistências de Força e seus ataques com arma causam +__GM__ de dano. 2 usos por descanso longo.","Ação bônus"],
   [7,"Runas Defensivas","Reação quando outra criatura que você vê a até 18 m é atingida por um ataque: ela soma 1 + INT (mínimo +2) à CA contra esse ataque. Também aprende a 3ª runa.","Reação"],
   [10,"Grande Estatura","Você cresce 3d4 × 2,5 cm de uma vez. O dano extra do Poder dos Gigantes vira 1d8. Aprende a 4ª runa."],
   [15,"Maestria Rúnica","Cada runa pode ser invocada 2 vezes por descanso curto. Aprende a 5ª runa."],
   [18,"Bênção do Pai de Todos","Ao usar Poder dos Gigantes, uma criatura voluntária que você vê a até 18 m também recebe os benefícios."]]}]};
window.CE_SUBS=SUBS;
const SUBC={};
function mkSub(d,s){ const sl=d.sub[1], n=Object.assign({},d);
  n.sub=[s.n,sl]; n.subSrc=s.src; n.arm=(d.arm||"").replace(/ \(pesadas pelo Domínio da Vida\)/,"");
  n.f=d.f.filter(f=>!s.drop.test(f[1])).concat(s.f.map(f=>[Math.max(f[0],sl)].concat(f.slice(1))));
  if(d.cast) n.cast=Object.assign({},d.cast,{always:s.always.map(([l,a])=>[Math.max(l,sl),a])});
  n.res=(d.res||[]).concat(s.res||[]); if(s.fx) n.fx=s.fx; return n; }
const subOf=o=>{ o=o||S||{}; return o.sub?(SUBS[CLS(o)]||[]).find(x=>x.id===o.sub):null; };
const D=o=>{ o=o||S||{}; const d=D0(o); if(!d) return null; const s=subOf(o); if(!s) return d;
  const k=CLS(o)+(o.rules==="2024"?"24":"")+s.id; return SUBC[k]||(SUBC[k]=mkSub(d,s)); };
/* Dano/Curar sem valor: avisa em vez de não fazer nada */
["takeDamage","heal"].forEach(fn=>{ const f0=window[fn]; if(typeof f0!=="function") return; const w=function(){ const i=$("u_hpAmt"); if(i&&!(+i.value>0)){ toast("Digite quantos PV no campo ao lado e depois toque em "+(fn==="heal"?"Curar":"Dano")+"."); i.focus(); return; } try{ return f0.apply(this,arguments); }catch(e){ console.error(e); toast("Erro ao aplicar: "+e.message); } }; window[fn]=w; try{ if(fn==="heal") heal=w; else takeDamage=w; }catch(e){} });
window.ceSetHpTotal=function(v){ v=+v; if(!v) return; S.hpMethod="manual"; const cur=hpMax(); S.hpRolls=Math.max(0,(+S.hpRolls||0)+(v-cur)); save(); renderAll(); toast("PV máximo agora é "+hpMax()+"."); };
window.ceSetSub=function(v){ if(v) S.sub=v; else delete S.sub; save(); renderAll(); toast("Subclasse trocada."); };
window.ceCls=CLS;
/* guarda o paladino original para restaurar */
const PAL={skills:CLASS_SKILLS.slice(),asi:ASI_LEVELS.slice(),oath:OATH_TABLE.slice()};
const sw=(o,src)=>{ for(const k of Object.keys(o)) delete o[k]; Object.assign(o,src); };
function slotsOf(d,L){ const c=d.cast; if(!c) return []; return (c.type==="full"?FULL:c.type==="half"?HALF:c.type==="half24"?HALF24:PACT)[L]||[]; }
function fill(s,d,L){
  const M_=k=>M(k);
  return s.replace("__RAGE__",L>=16?4:L>=9?3:2).replace("__BDIE__","d"+up(L,[[1,6],[5,8],[10,10],[15,12]])).replace("__SONG__","1d"+up(L,[[1,6],[9,8],[13,10],[17,12]]))
   .replace("__INV__",[0,2,2,2,3,3,4,4,5,5,5,6,6,6,7,7,7,8,8,8][L-1]).replace("__DUND__",up(L,[[5,"1/2"],[8,"1"],[11,"2"],[14,"3"],[17,"4"]]))
   .replace("__WS__",up(L,[[2,"1/4, sem voar nem nadar"],[4,"1/2, sem voar"],[8,"1"]])).replace("__META__",up(L,[[3,2],[10,3],[17,4]]))
   .replace("__XA__",up(L,[[5,2],[11,3],[20,4]])).replace("__SNEAK__",Math.ceil(L/2)+"d6").replace("__MA__","1d"+up(L,[[1,4],[5,6],[11,8],[17,10]]))
   .replace("__KI__",L).replace("__BDIE24__","d"+up(L,[[1,6],[5,8],[10,10],[15,12]])).replace("__INV24__",A("1,3,3,3,5,5,6,6,7,7,7,8,8,8,9,9,9,10,10,10")[L-1])
   .replace("__WS24__",up(L,[[2,"1/4, sem voo"],[4,"1/2, sem voo"],[8,"1"]])).replace("__META24__",up(L,[[2,2],[10,4],[17,6]])).replace("__MA24__","1d"+up(L,[[1,6],[5,8],[11,10],[17,12]]))
   .replace("__GM__","1d"+(L>=10?8:6)).replace("__WMN__",WM(d.wmT?d.wmT[L-1]:2)).replace("__UM__",String(up(L,[[2,3],[6,4.5],[10,6],[14,7.5],[18,9]])).replace(".",","));
}
function feats(d,L){ return d.f.concat(d.fx?d.fx(L):[]).filter(f=>f[0]<=L).map(f=>[f[1],f[2]==="__STYLE__"?"__STYLE__":fill(f[2],d,L),f[0]]); }
/* ---------- troca de dados no syncLevel ---------- */
const _sync=syncLevel;
window.syncLevel=syncLevel=function(){
  const r=(S&&S.rules==="2024")?"2024":"2014";
  // restaura o paladino (caso a ficha anterior fosse de outra classe)
  if(RS&&RS[RULESET]){ CLASS_FEATS.splice(0,CLASS_FEATS.length,...RS[RULESET].feats); sw(PAL_SLOTS,RS[RULESET].slots); }
  CLASS_SKILLS.splice(0,CLASS_SKILLS.length,...PAL.skills); ASI_LEVELS.splice(0,ASI_LEVELS.length,...PAL.asi); OATH_TABLE.splice(0,OATH_TABLE.length,...PAL.oath);
  const res=_sync.apply(this,arguments);
  const d=S&&D(S); if(!d) return res;
  OATH_TABLE.splice(0,OATH_TABLE.length); OATH_SPELLS=[];
  CLASS_SKILLS.splice(0,CLASS_SKILLS.length,...(d.sk[1]||ALL_SK()));
  ASI_LEVELS.splice(0,ASI_LEVELS.length,...d.asi);
  const sl={}; for(let L=1;L<=20;L++) sl[L]=slotsOf(d,L); sw(PAL_SLOTS,sl);
  CLASS_FEATS.splice(0,CLASS_FEATS.length,...feats(d,LEVEL));
  d.f.concat(d.fx?d.fx(LEVEL):[]).forEach(f=>{ if(f[3]) ACTIVE[f[1]]=f[3]; });
  return res;
};
/* ---------- regras por classe ---------- */
function palRawHp(){ const b=S.hpMethod==="manual"?10+(+S.hpRolls||0):10+6*(LEVEL-1); const per=(raceObj().hpPerLevel||0)+((subObj()&&subObj().hpPerLevel)||0); return b+M("con")*LEVEL+per*LEVEL; }
const _hp=hpMax;
window.hpMax=hpMax=function(){ const d=D(); const v=_hp.apply(this,arguments); if(!d) return v;
  const avg=d.hd/2+1, per=(raceObj().hpPerLevel||0)+((subObj()&&subObj().hpPerLevel)||0)+(d.hpPer||0)+(d.hpPer3&&LEVEL>=3?1:0);
  const base=S.hpMethod==="manual"?d.hd+(+S.hpRolls||0):d.hd+avg*(LEVEL-1);
  const mine=base+M("con")*LEVEL+per*LEVEL; return v<palRawHp()?Math.floor(mine/2):mine; };
const ab=()=>{ const d=D(); return d&&d.cast?d.cast.ab:"car"; };
const _dc=spellDC; window.spellDC=spellDC=function(){ return D()?8+PROF+M(ab()):_dc.apply(this,arguments); };
const _pl=prepLimit; window.prepLimit=prepLimit=function(){ const d=D(); if(!d) return _pl.apply(this,arguments); const c=d.cast; if(!c||LEVEL<(c.first||1)) return 0;
  return c.prep?c.prep(LEVEL):c.kind==="known"?c.known(LEVEL):Math.max(1,M(c.ab)+LEVEL); };
window.ceCantrips=function(){ const d=D(); return d&&d.cast?d.cast.cant(LEVEL):0; };
const _cl=castLvl; window.castLvl=castLvl=function(){ const d=D(); if(!d) return _cl.apply(this,arguments); return d.cast?(d.cast.first||1):99; };
const _au=aura; window.aura=aura=function(){ return D()?0:_au.apply(this,arguments); };
const _cd=cdMax; window.cdMax=cdMax=function(){ return D()?0:_cd.apply(this,arguments); };
const _lm=layMax; window.layMax=layMax=function(){ return D()?0:_lm.apply(this,arguments); };
const _ac=acParts; window.acParts=acParts=function(){ const p=_ac.apply(this,arguments), d=D(); if(!d) return p;
  if(!d.style&&S.style==='defesa'&&wornArmor()){ const i=p.parts.indexOf('Defesa +1'); if(i>=0){ p.parts.splice(i,1); p.v-=1; } }
  if(!d.ud||wornArmor()) return p;
  const sh=shieldOn(); if(d.ud==="sab"&&sh) return p;
  if(d.ud==="drac3"&&LEVEL<3) return p;
  const alt=d.ud==="drac"?13+M("des"):d.ud==="drac3"?10+M("des")+M("car"):10+M("des")+M(d.ud), cur=10+M("des"); if(alt<=cur) return p;
  p.v+=alt-cur; p.parts[0]=d.ud==="drac3"?`10 + DES ${sgn(M("des"))} + CAR ${sgn(M("car"))} (Resiliência Dracônica)`:d.ud==="drac"?`13 + DES ${sgn(M("des"))} (Resiliência Dracônica)`:`10 + DES ${sgn(M("des"))} + ${ATTR_ABBR[d.ud]} ${sgn(M(d.ud))} (Defesa sem Armadura)`; return p; };
const _sp=speed; window.speed=speed=function(){ let v=_sp.apply(this,arguments); const c=CLS(), w=wornArmor();
  if(c==="barbaro"&&LEVEL>=5&&!(w&&w.a.kind==="pesada")) v+=3;
  if(c==="monge"&&LEVEL>=2&&!w&&!shieldOn()) v+=up(LEVEL,[[2,3],[6,4.5],[10,6],[14,7.5],[18,9]]);
  return v; };
const _tag=rulesTag;
window.ceClassLabel=function(o){ o=o||S; const d=D(o); if(!d) return null; const L=+o.level||1; return `${d.n} ${L}${L>=d.sub[1]?` (${d.sub[0]})`:""}${_tag(o)}`; };
const _desc=descOf; window.descOf=descOf=function(o){ const d=D(o); if(!d) return _desc.apply(this,arguments); const r=RACES[o.race]||{}, sb=r.subs&&r.subs[o.subrace]; return `${sb?sb.name:(r.name||"")} · ${ceClassLabel(o)}`; };
/* perícias de classe: número por classe */
const skN=()=>{ const d=D(); return d?d.sk[0]:2; };
const _w=warnings; window.warnings=warnings=function(){ let w=_w.apply(this,arguments); const d=D(); if(!d) return w;
  w=w.filter(x=>x!=="Escolha 2 perícias de classe."&&!/paladino/.test(x)&&!(!d.wm&&/^Maestria em armas/.test(x)));
  if((S.clsSkills||[]).length!==d.sk[0]) w.unshift(`Escolha ${d.sk[0]} perícias de classe.`);
  const lim=prepLimit(), n=ceSpells().filter(x=>{ const r=spellRow(x); return r&&r[1]>0&&!always(LEVEL).includes(x); }).length, cn=ceSpells().filter(x=>{ const r=spellRow(x); return r&&r[1]===0; }).length;
  if(d.cast&&n>lim) w.push(`Magias: ${n} de ${lim} permitidas.`); if(d.cast&&cn>ceCantrips()) w.push(`Truques: ${cn} de ${ceCantrips()} permitidos.`);
  return w; };
/* magias da classe ficam em S.clsSpells (nomes do Livro do Jogador) */
window.ceSpells=function(o){ return ((o||S).clsSpells)||[]; };
function always(L){ const d=D(); return d&&d.cast&&d.cast.always?d.cast.always.filter(([l])=>l<=L).flatMap(([,a])=>a):[]; }
function spellPickHTML(o,path){
  return calc(o,()=>{ const d=D(); if(!d||!d.cast) return `<p class="small">${d?d.n+" não conjura magias.":""}</p>`;
    if(LEVEL<(d.cast.first||1)) return `<p class="small">${d.n} começa a conjurar no ${d.cast.first}º nível.</p>`;
    const sel=ceSpells(), lim=prepLimit(), cl=ceCantrips(), mx=maxSpellLevel(), al=always(LEVEL);
    const n=sel.filter(x=>{ const r=spellRow(x); return r&&r[1]>0&&!al.includes(x); }).length, cn=sel.filter(x=>{ const r=spellRow(x); return r&&r[1]===0; }).length;
    const list=PHB_SPELLS.filter(r=>r[9].includes(d.cast.code)&&r[1]<=mx&&!al.includes(r[0]));
    let h=`<p class="small">${d.cast.kind==="known"?"Magias conhecidas":"Magias preparadas"}: <b>${n}/${lim}</b>${cl?` · Truques: <b>${cn}/${cl}</b>`:""} · ${ATTR_ABBR[d.cast.ab]} · CD ${spellDC()} · ataque ${sgn(PROF+M(d.cast.ab))}${d.cast.type==="pact"?` · espaços de pacto: ${PACT_N(LEVEL)} de ${PACT_L(LEVEL)}º nível`:""}</p>`;
    if(al.length) h+=`<p class="small">Sempre preparadas (domínio): ${al.join(", ")}.</p>`;
    const lv=[...new Set(list.map(r=>r[1]))].sort((a,b)=>a-b);
    h+=lv.map(l=>`<div class="ce-lv"><b>${l?l+"º nível":"Truques"}</b></div><div class="wz-spells">`+list.filter(r=>r[1]===l).map(r=>{ const on=sel.includes(r[0]); const lock=!on&&(l===0?cn>=cl:n>=lim);
      return `<label class="${lock?"locked":""}"><input type="checkbox" ${on?"checked":""} ${lock?"disabled":""} onchange="ceToggleSpell(${path},'${r[0].replace(/'/g,"\\'")}')"> ${r[0]} <span class="small">${l?l+"º":"truque"}${/^Concentração/.test(r[7])?" · C":""}</span></label>`; }).join("")+`</div>`).join("");
    return h; });
}
/* escolha automática de magias para a criação rápida: favoritas primeiro, depois as de nível mais alto */
const FAV=["Rajada Mística","Raio de Fogo","Chama Sagrada","Orientação","Zombaria Viciosa","Mãos Mágicas","Prestidigitação","Toque Chocante","Raio de Gelo","Bordão Místico","Criar Chamas","Druidismo","Luz","Mensagem","Taumaturgia","Ilusão Menor","Espirro Ácido",
 "Escudo Arcano","Mísseis Mágicos","Sono","Palavra Curativa","Curar Ferimentos","Bênção","Detectar Magia","Bruxaria","Fogo das Fadas","Onda Trovejante","Enfeitiçar Pessoa","Armadura de Agathys","Marca do Caçador","Constrição","Escudo da Fé","Disfarçar-Se",
 "Passo Nebuloso","Imobilizar Pessoa","Invisibilidade","Arma Espiritual","Raio Lunar","Despedaçar","Sugestão","Restauração Menor","Esfera Flamejante","Ajuda",
 "Bola de Fogo","Contramágica","Velocidade","Espíritos Guardiões","Voo","Dissipar Magia","Revivificar","Medo","Hipnose Padronizada","Convocar Relâmpagos","Fome de Hadar",
 "Porta Dimensional","Invisibilidade Maior","Polimorfia","Banimento","Muralha de Fogo","Guardião da Fé","Esfera Resiliente de Otiluke",
 "Cone de Frio","Muralha de Força","Dominar Pessoa","Restauração Maior","Coluna de Chamas","Imobilizar Monstro","Telecinesia",
 "Desintegrar","Corrente de Relâmpagos","Cura Completa","Sugestão em Massa","Teletransporte","Bola de Fogo Controlável","Regeneração","Dominar Monstro","Palavra de Poder Atordoar","Desejo","Palavra de Poder Matar","Cura Completa em Massa"];
window.ceAutoSpells=function(o){
  return calc(o,()=>{ const d=D(); if(!d||!d.cast||LEVEL<(d.cast.first||1)) return [];
    const lim=prepLimit(), cl=ceCantrips(), mx=maxSpellLevel(), al=always(LEVEL);
    const list=PHB_SPELLS.filter(r=>r[9].includes(d.cast.code)&&r[1]<=mx&&!al.includes(r[0]));
    const score=r=>{ const i=FAV.indexOf(r[0]); return i>=0?i:1000-r[1]*10; };
    const cant=list.filter(r=>r[1]===0).sort((a,b)=>score(a)-score(b)).slice(0,cl).map(r=>r[0]);
    const lv=list.filter(r=>r[1]>0).sort((a,b)=>score(a)-score(b)).slice(0,lim).map(r=>r[0]);
    return [...cant,...lv]; }); };
window.ceToggleSpell=function(o,name){ o.clsSpells=o.clsSpells||[]; const i=o.clsSpells.indexOf(name); if(i>=0) o.clsSpells.splice(i,1); else o.clsSpells.push(name);
  if(o===S){ save(); renderAll(); if(UI.spellModal) renderSpellModal(); } else wzRender(); };
/* ---------- modo de uso ---------- */
function resList(d,L){ return (d.res||[]).map(([k,n,mx,rest])=>[k,n,mx(L),typeof rest==="function"?rest(L):rest]).filter(r=>r[2]>0); }
const CE_nk=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9]+/g," ").trim();
function ceLinesOf(tc){ const out=[]; let cur="",lastY=null;
  for(const it of tc.items){ const y=it.transform?it.transform[5]:null; if(lastY!==null&&y!==null&&Math.abs(y-lastY)>2){ out.push(cur); cur=""; } cur+=it.str; if(it.hasEOL){ out.push(cur); cur=""; lastY=null; } else lastY=y; }
  if(cur) out.push(cur); return out; }
function ceExtract(lines,name,all){ const key=CE_nk(name); let i=lines.findIndex(l=>CE_nk(l)===key&&l===l.toUpperCase()); if(i<0) return null;
  const out=[]; for(let j=i+1;j<lines.length;j++){ const l=lines[j].trim(); const k=CE_nk(l);
    if(l&&l===l.toUpperCase()&&k.length>2&&all.has(k)) break; if(/^\d{1,3}$/.test(l)) continue; out.push(l); }
  const paras=[]; let p=""; for(const l of out){ if(!l){ if(p) paras.push(p); p=""; continue; } p=p?(p.endsWith("-")?p.slice(0,-1)+l:p+" "+l):l; } if(p) paras.push(p);
  return paras.filter(x=>!/^CAP[IÍ]TULO\s+\d+/i.test(x)); }


/* descrição da magia: texto do PDF do Livro do Jogador do próprio aparelho (nunca vai para o site); senão, o nosso resumo */
const CEB={doc:null,lines:{},txt:{},res:null};
async function cePhbDoc(){ if(CEB.doc) return CEB.doc; if(typeof BKF==="undefined"||!BKF.meta||!BKF.meta.phb14) return null;
  const rec=await bkGet("phb14"); if(!rec||!rec.blob) return null; const lib=await pvLib();
  CEB.doc=await lib.getDocument({data:new Uint8Array(await rec.blob.arrayBuffer()),isEvalSupported:false}).promise; return CEB.doc; }
async function ceBookText(name){ if(CEB.txt[name]!==undefined) return CEB.txt[name];
  const r=spellRow(name); if(!r) return null; const doc=await cePhbDoc(); if(!doc) return null;
  const all=new Set(PHB_SPELLS.map(x=>CE_nk(x[0]))); let lines=[];
  for(let q=r[8]-2;q<=r[8]+2;q++){ if(q<1||q>doc.numPages) continue; if(!CEB.lines[q]){ const pg=await doc.getPage(q); CEB.lines[q]=ceLinesOf(await pg.getTextContent()); } lines=lines.concat(CEB.lines[q],[""]); }
  const t=ceExtract(lines,name,all); CEB.txt[name]=t&&t.length>=3?t:null; return CEB.txt[name]; }
async function ceResumo(name){ if(!CEB.res){ try{ const j=await (await fetch("regras/magias.json")).json(); CEB.res={}; j.itens.forEach(x=>CEB.res[x.n]=x); }catch(e){ CEB.res={}; } } return CEB.res[name]||null; }
const escT=t=>String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
async function ceFillDesc(box,name){ box.innerHTML=`<p class="small">Carregando…</p>`;
  let t=null; try{ t=await ceBookText(name); }catch(e){ t=null; }
  if(t){ const head=t.slice(0,5).filter(x=>/^(\d|Tempo|Alcance|Componentes|Dura|Truque)/.test(x)); const body=t.slice(head.length);
    box.innerHTML=`<div class="ce-sp-head">${head.map(escT).join("<br>")}</div>`+body.map(x=>`<p>${escT(x).replace(/^(Em Níveis Superiores\.)/,"<b><i>$1</i></b>")}</p>`).join("")+`<div class="small ce-src">Do seu PDF do Livro do Jogador, lido neste aparelho. Esse texto não fica salvo no site.</div>`; return; }
  const r=await ceResumo(name), row=spellRow(name);
  const pg=row?row[8]:"";
  box.innerHTML=(r?`<p>${escT(r.d||r.r)}</p>`:"")+`<div class="small ce-src">${BKF&&BKF.meta&&BKF.meta.phb14?"Não achei esta magia no PDF; acima está o nosso resumo.":`Para ver aqui o texto do livro em português, escolha o PDF do Livro do Jogador (fica só neste aparelho; faça uma vez em cada computador ou celular). <button class="primary" style="margin:4px 0" onclick="cePickPhb()">📄 Escolher o PDF do Livro do Jogador</button>`} Livro do Jogador p. ${pg}.</div>`; }

window.cePickPhb=function(){ let i=document.getElementById("ce_phbIn"); if(!i){ i=document.createElement("input"); i.type="file"; i.accept=".pdf,application/pdf"; i.id="ce_phbIn"; i.style.display="none"; document.body.appendChild(i);
    i.onchange=async()=>{ const f=i.files[0]; i.value=""; if(!f) return; toast("Guardando o PDF neste aparelho…");
      try{ await bkPut("phb14",{name:f.name,size:f.size,blob:f}); BKF.meta.phb14={name:f.name,size:f.size}; if(typeof bkMetaSave==="function") bkMetaSave(); CEB.doc=null; CEB.lines={}; CEB.txt={};
        document.querySelectorAll("#u_spells details.ce-spdet[open]").forEach(d=>{ const b=d.querySelector(".ce-sp-txt"); const nm=(d.closest(".spellrow").querySelector(".h b")||{}).textContent; if(b&&nm) ceFillDesc(b,nm); });
        toast("PDF vinculado. As descrições agora vêm do livro."); }catch(e){ toast("Não consegui guardar o PDF: "+e.message); } }; }
  i.click(); };
/* magias: um botão "Usar" e, embaixo, o nível do espaço (começa no nível da magia) */
function compactSlots(){ UI.ceLv=UI.ceLv||{};
  document.querySelectorAll("#u_spells .spellrow").forEach(row=>{ const bs=[...row.querySelectorAll(".h button")].filter(b=>/^\dº$/.test(b.textContent.trim())); if(!bs.length) return;
    const nm=(row.querySelector(".h b")||{}).textContent||""; const opts=bs.map(b=>({l:parseInt(b.textContent),dis:b.disabled,fn:b.getAttribute("onclick")}));
    let cur=UI.ceLv[nm]; if(!opts.some(o=>o.l===cur)) cur=(opts.find(o=>!o.dis)||opts[0]).l;
    const i=opts.findIndex(o=>o.l===cur), o=opts[i], wrap=bs[0].parentElement; bs.forEach(b=>b.remove());
    const u=document.createElement("button"); u.className="primary"; u.textContent="Usar"; u.disabled=o.dis; u.setAttribute("onclick",o.fn); wrap.prepend(u);
    const left=Math.max(0,slotMax(cur)-(+S.used["slot"+cur]||0));
    const c=document.createElement("div"); c.className="ce-slotctl small";
    c.innerHTML=`Espaço: <button class="ce-lvb" ${i<=0?"disabled":""} data-d="-1">−</button><b>${cur}º nível</b><button class="ce-lvb" ${i>=opts.length-1?"disabled":""} data-d="1">+</button> <span class="${left?"":"ce-none"}">${left} de ${slotMax(cur)} restante${left===1?"":"s"}</span>`;
    c.dataset.n=nm; c.dataset.l=JSON.stringify(opts.map(x=>x.l)); c.dataset.c=cur;
    row.querySelector(".h").insertAdjacentElement("afterend",c); });
  /* só nome + Usar; o resto vai para a seta */
  UI.ceOpen=UI.ceOpen||{};
  document.querySelectorAll("#u_spells .spellrow").forEach(row=>{ if(row.dataset.ceCompact) return; row.dataset.ceCompact=1;
    const h=row.querySelector(".h"); const ns=h&&h.firstElementChild; const b=ns&&ns.querySelector("b"); if(!b) return; const nm=b.textContent.trim();
    const meta=[...ns.childNodes].filter(x=>x!==b); const d=row.querySelector(":scope > .d");
    const det=document.createElement("details"); det.className="ce-spdet"; if(UI.ceOpen[nm]) det.open=true;
    det.innerHTML=`<summary>Descrição</summary><div class="ce-sp-tags"></div><div class="ce-sp-meta small"></div><div class="ce-sp-txt"></div>`;
    meta.forEach(x=>det.querySelector(".ce-sp-tags").appendChild(x)); if(d){ det.querySelector(".ce-sp-meta").appendChild(d); }
    row.appendChild(det);
    const fill=()=>{ if(det.dataset.f) return; det.dataset.f=1; ceFillDesc(det.querySelector(".ce-sp-txt"),nm); };
    det.addEventListener("toggle",()=>{ UI.ceOpen[nm]=det.open; if(det.open) fill(); }); if(det.open) fill(); });
}
document.addEventListener("click",ev=>{ const b=ev.target.closest(".ce-lvb"); if(!b) return; const c=b.closest(".ce-slotctl"); const L=JSON.parse(c.dataset.l); const i=L.indexOf(+c.dataset.c)+(+b.dataset.d);
  if(i<0||i>=L.length) return; UI.ceLv[c.dataset.n]=L[i]; renderUse(); });
const _ru0=renderUse;
const _ru=function(){ const r=_ru0.apply(this,arguments); return r; };
window.renderUse=renderUse=function(){ try{ return _ru2.apply(this,arguments); } finally{ try{ compactSlots(); }catch(e){ console.error("slots",e); } } };
const _ru2=function(){ const r=_ru.apply(this,arguments); const d=D(); document.body.classList.toggle("ce-npal",!!d);
  if(!d){ const vw=document.querySelector(".paper.vow"); if(vw) vw.classList.remove("hide"); const sm=$("u_smiteLvl"); if(sm){ const row=sm.closest(".row")||sm.parentElement; if(row) row.classList.remove("hide"); } return r; }
  try{
    const b=BGS[S.bg];
    $("s_class").textContent=ceClassLabel();
    $("s_saves").innerHTML=ATTRS.map(([k,n])=>{ const p=d.saves.includes(k)||(CLS()==="monge"&&LEVEL>=14)||(CLS()==="ladino"&&LEVEL>=15&&k==="sab"); const v=M(k)+(p?PROF:0);
      return `<button class="srow" onclick="rollD20('Resistência de ${n}',${v})"><i class="o ${p?'on':''}"></i><span class="v">${sgn(v)}</span><span>${n}</span></button>`; }).join("");
    $("s_auraNote").textContent="";
    const ps=$("s_profs").querySelectorAll("p"); if(ps[0]) ps[0].innerHTML=`<b>Armaduras:</b> ${d.arm}`; if(ps[1]) ps[1].innerHTML=`<b>Armas:</b> ${d.wpn}`; if(ps[2]) ps[2].innerHTML=`<b>Ferramentas e outras:</b> ${[d.tools,b[2]].filter(Boolean).join("; ")}`;
    $("s_hdTotal").textContent=LEVEL+"d"+d.hd;
    [...$("s_atk").querySelectorAll("tr")].forEach(tr=>{ if(/^Destruição Divina/.test(tr.textContent)) tr.remove(); });
    const c=CLS(), notes=[];
    if(d.xa&&LEVEL>=d.xa) notes.push(`Ataque Extra: ${c==="guerreiro"?up(LEVEL,[[5,2],[11,3],[20,4]]):2} ataques por ação de Ataque.`);
    if(c==="barbaro") notes.push(`Fúria: +${LEVEL>=16?4:LEVEL>=9?3:2} de dano corpo a corpo com Força.`);
    if(c==="ladino") notes.push(`Ataque Furtivo: +${Math.ceil(LEVEL/2)}d6 (1 vez por turno).`);
    if(c==="monge") notes.push(`Artes Marciais: dano 1d${S.rules==="2024"?up(LEVEL,[[1,6],[5,8],[11,10],[17,12]]):up(LEVEL,[[1,4],[5,6],[11,8],[17,10]])}.`);
    if(c==="guerreiro"&&LEVEL>=3&&!S.sub) notes.push(`Crítico com ${LEVEL>=15?"18–20":"19–20"}.`);
    if(d.cast) notes.push(`Magias: CD ${spellDC()}, ataque ${sgn(PROF+M(d.cast.ab))}.`);
    $("s_atkNotes").innerHTML=notes.join(" ");
    const sm=$("u_smiteLvl"); if(sm){ const row=sm.closest(".row")||sm.parentElement; if(row) row.classList.add("hide"); }
    const vw=document.querySelector(".paper.vow"); if(vw) vw.classList.add("hide");
    $("u_spellHdr").textContent=d.cast?`CD ${spellDC()} · ataque ${sgn(PROF+M(d.cast.ab))}`:"";
    // magias da classe
    const slots=slotMaxes().map((m,i)=>[i+1,m,"slot"+(i+1)]);
    const own=[...new Set([...always(LEVEL),...ceSpells()])].map(n=>spellRow(n)).filter(Boolean).sort((a,b2)=>a[1]-b2[1]||a[0].localeCompare(b2[0]));
    const sh=own.map(r=>{ const btns=r[1]===0?`<button onclick="addLog('✨ Usou <b>${r[0]}</b>','✨')">Usar</button>`:slots.filter(([l,m])=>l>=r[1]&&m>0).map(([l,m,key])=>`<button ${S.used[key]>=m?"disabled":""} onclick="castExtra('${r[0].replace(/'/g,"\\'")}',${l})">${l}º</button>`).join("");
      const al=always(LEVEL).includes(r[0]);
      return `<div class="spellrow"><div class="h"><span><b>${r[0]}</b> <span class="small">${r[1]?r[1]+"º":"truque"}</span>${al?' <span class="tag cls">domínio</span>':""}${/^Concentração/.test(r[7])?' <span class="conc">C</span>':''}</span><span class="row">${btns}</span></div><div class="d">${r[4]} · ${r[5]} · ${r[7]} · ${r[6]} · Livro do Jogador p. ${r[8]}</div></div>`; }).join("");
    const us=$("u_spells"); if(us) us.innerHTML=(d.cast?(sh||`<p class="small">Nenhuma magia escolhida. Use o botão acima.</p>`):`<p class="small">${d.n} não conjura magias (pode ganhar por talento ou item).</p>`)+us.innerHTML;
    // recursos
    const ur=$("u_res"); if(ur){ [...ur.querySelectorAll(".res")].forEach(x=>{ const t=x.textContent; if(/Cura pelas Mãos|Canalizar Divindade|Destruição Divina|Montaria Fiel|Sentido Divino/.test(t)) x.remove(); else if(/^Espaços de/.test(t.trim())&&!x.querySelector(".pip")) x.remove(); });
      const h=resList(d,LEVEL).map(([k,n,mx,rest])=>{ const used=+S.used["ce_"+k]||0; if(mx>=99) return `<div class="res"><span>${n} <span class="small">(ilimitado)</span></span></div>`;
        return `<div class="res"><span>${n} <span class="small">(${rest==="short"?"descanso curto":rest==="short1"?"descanso longo; 1 volta no curto":"descanso longo"})</span></span><span class="pips">${Array.from({length:mx},(_,i)=>`<button class="pip ${i<used?'used':''}" onclick="pip('ce_${k}',${i},${mx})"></button>`).join("")}</span></div>`; }).join("");
      ur.insertAdjacentHTML("afterbegin",h+(d.cast&&d.cast.type==="pact"?`<div class="small" style="margin:2px 0 6px">Espaços de pacto voltam no descanso curto.</div>`:"")); }
  }catch(e){ console.error("classes",e); }
  return r; };
const _sr=shortRest; window.shortRest=shortRest=function(){ const d=D(); const r=_sr.apply(this,arguments); if(d){ resList(d,LEVEL).forEach(([k,,,rest])=>{ if(rest==="short") S.used["ce_"+k]=0; else if(rest==="short1") S.used["ce_"+k]=Math.max(0,(+S.used["ce_"+k]||0)-1); });
  if(d.cast&&d.cast.type==="pact") for(let l=1;l<=9;l++) S.used["slot"+l]=0; save(); renderAll(); } return r; };
/* ---------- janela de magias ---------- */
const _rsm=renderSpellModal; window.renderSpellModal=renderSpellModal=function(){ const d=D(); if(!d) return _rsm.apply(this,arguments);
  const box=$("spellModal"); if(!UI.spellModal){ box.innerHTML=""; return; }
  const st=box.firstChild?box.firstChild.scrollTop:0;
  box.innerHTML=`<div class="modal-bg" onclick="if(event.target===this){UI.spellModal=false;renderAll();renderSpellModal()}"><div class="paper modal"><div class="modal-head"><h2 style="margin:0">Magias de ${d.n.toLowerCase()}</h2><button class="primary" onclick="UI.spellModal=false;renderAll();renderSpellModal()">Concluir</button></div>${spellPickHTML(S,"S")}</div></div>`;
  if(box.firstChild) box.firstChild.scrollTop=st; };
/* ---------- modo de edição ---------- */
window.ceSetClass=function(v){ if(v===CLS()) return;
  const go=()=>{ S.cls=v==="paladino"?undefined:v; if(v==="paladino") delete S.cls; S.clsSkills=[]; S.clsSpells=[]; S.used={cd:0,lay:0,sense:0,cleanse:0,angel:0}; save(); renderAll(); toast("Classe trocada. Revise perícias e magias."); };
  if(typeof ask==="function") ask(`Trocar a classe para ${v==="paladino"?"Paladino":CL[v].n}? As perícias e magias de classe escolhidas são apagadas.`,"Trocar",go); else go(); };
function classSelect(cur,fn){ return `<select onchange="${fn}(this.value)"><option value="paladino" ${cur==="paladino"?"selected":""}>🛡️ Paladino</option>${Object.entries(CL).map(([k,c])=>`<option value="${k}" ${cur===k?"selected":""}>${c.ic} ${c.n}</option>`).join("")}</select>`; }
const _re=renderEdit;
window.renderEdit=renderEdit=function(){ const r=_re.apply(this,arguments); const d=D();
  try{
    let box=$("ce_clsSel"); if(!box){ const n=$("e_clsNote"); if(n){ box=document.createElement("label"); box.id="ce_clsSel"; box.className="small"; box.style.display="block"; n.parentNode.insertBefore(box,n); } }
    if(box) box.innerHTML=`Classe ${classSelect(CLS(),"ceSetClass")}`;
    if(box&&SUBS[CLS()]){ const d0=D0(), cs=S.sub||""; box.innerHTML+=` &nbsp; Subclasse <select onchange="ceSetSub(this.value)"><option value="" ${cs?"":"selected"}>${d0.sub[0]}</option>${SUBS[CLS()].map(x=>`<option value="${x.id}" ${cs===x.id?"selected":""}>${x.n} (${x.src})</option>`).join("")}</select>`; }
    if(box&&CLS()==="guerreiro"&&S.sub==="runico"&&LEVEL>=3){ const mine=S.runes||[], lim=runesKnown(LEVEL);
      box.innerHTML+=`<div class="small" style="margin-top:6px">Runas (${mine.length}/${lim}): ${RUNES.map(r=>`<label style="white-space:nowrap;margin-right:8px"><input type="checkbox" ${mine.includes(r.id)?"checked":""} onchange="ceToggleRune('${r.id}')"> ${r.n.replace(/^d[aeo] /,"")} (${r.g})</label>`).join("")}</div>`; }
    try{ const hr=$("e_hpRolls"); if(hr){ let tb=$("ce_hpTotBox"); if(!tb){ tb=document.createElement("div"); tb.id="ce_hpTotBox"; tb.className="small"; tb.style.margin="6px 0"; hr.insertAdjacentElement("afterend",tb); }
        const hd=d?d.hd:10; const ml=document.querySelector('input[name=hpm][value=manual]'); if(ml&&ml.parentElement) ml.parentElement.lastChild.textContent=` Rolados: soma dos d${hd} dos níveis acima do 1º (sem CON)`;
        if(document.activeElement&&document.activeElement.id==="ce_hpTotal"){} else tb.innerHTML=`Ou digite o PV máximo total que quer na ficha: <input type="number" id="ce_hpTotal" style="width:80px" value="${hpMax()}" onchange="ceSetHpTotal(this.value)"> <span class="small">(a ficha ajusta a soma dos dados sozinha)</span>`; } }catch(e){ console.error(e); }
    if(!d) { const st=$("e_style"); if(st){ const c=st.closest("label"); if(c) c.classList.remove("hide"); } return r; }
    $("e_clsNote").textContent=`${ceClassLabel()}. Bônus de proficiência ${sgn(PROF)}. Dado de vida d${d.hd}.`;
    const src=skillSources(), N=d.sk[0], list=d.sk[1]||ALL_SK(), mine=S.clsSkills||[];
    $("e_clsSkills").innerHTML=`<div class="small">Escolha ${N}${d.sk[1]?"":" (qualquer perícia)"}</div>`+list.map(s=>{ const on=mine.includes(s); const other=(src[s]||[]).filter(t=>t!=="cls"); const lock=!on&&(other.length>0||mine.length>=N);
      return `<label class="${lock?'locked':''}"><input type="checkbox" ${on?"checked":""} ${lock?"disabled":""} onchange="toggleArr('clsSkills','${s}',${N},this)"> ${s}${other.length?` <span class="tag ${other[0]}">${srcName(other[0])}</span>`:""}</label>`; }).join("");
    const st=$("e_style"); if(st){ const c=st.closest("label"); if(c) c.classList.toggle("hide",!d.style); }
    $("e_prepCount").textContent=d.cast?`(${ceSpells().filter(x=>{const q=spellRow(x);return q&&q[1]>0&&!always(LEVEL).includes(x);}).length} de ${prepLimit()})`:"";
    $("e_oathNote").textContent=""; $("e_spells").innerHTML=spellPickHTML(S,"S");
  }catch(e){ console.error("classes",e); }
  return r; };
const _rh=renderHeader; window.renderHeader=renderHeader=function(){ const r=_rh.apply(this,arguments); const d=D(); if(!d) return r;
  const rc=raceObj(), s=subObj(); $("hdrName").textContent=S.name||`${d.n} sem nome`; $("hdrSub").textContent=`${s?s.name:rc.name} · ${ceClassLabel()} · ${BGS[S.bg][0]} · ${S.align}`; return r; };
/* ---------- assistente de criação ---------- */
window.ceWzClass=function(v){ WZ.d.cls=v==="paladino"?undefined:v; if(v==="paladino") delete WZ.d.cls; WZ.d.clsSkills=[]; WZ.d.clsSpells=[]; WZ.prep=[]; wzRender(); };
const _stc=stConcept; window.stConcept=function(){ let h=_stc.apply(this,arguments); const cur=CLS(WZ.d);
  const cards=`<div class="wz-cards"><button class="wz-opt ${cur==="paladino"?"on":""}" onclick="ceWzClass('paladino')"><b>🛡️ Paladino</b><span>Guerreiro sagrado: armadura pesada, Destruição Divina, Cura pelas Mãos e auras. Juramento de Vingança.</span></button>`+
    Object.entries(CL).map(([k,c])=>`<button class="wz-opt ${cur===k?"on":""}" onclick="ceWzClass('${k}')"><b>${c.ic} ${c.n}</b><span>d${c.hd} · ${c.cast?"conjura ("+ATTR_ABBR[c.cast.ab]+")":"sem magia"} · ${c.sub[0]} no ${c.sub[1]}º</span></button>`).join("")+`</div>`;
  h=h.replace(/<h3>Classe<\/h3>[\s\S]*?<\/div><\/div>/,`<h3>Classe</h3>${cards}`);
  const d=D(WZ.d); if(d) h=h.replace(/<div class="note">Dica de paladino:[\s\S]*?<\/div>/,`<div class="note">${d.ic} <b>${d.n}</b>: atributos mais importantes ${d.prio.slice(0,3).map(k=>ATTR_ABBR[k]).join(", ")}. Dado de vida d${d.hd}; resistências de ${d.saves.map(k=>ATTR_ABBR[k]).join(" e ")}; ${d.arm.toLowerCase()}. ${WZ.d.rules==="2024"?"Classe nas regras de 2024 (SRD 5.2.1).":"Classe nas regras de 2014."} Texto completo na tela Classes do menu.</div>`);
  return h; };
const _sta=stAttrs; window.stAttrs=function(){ let h=_sta.apply(this,arguments); const d=D(WZ.d); if(!d) return h;
  h=h.replace(/Sugestão para paladino/,`Sugestão para ${d.n.toLowerCase()}`).replace(/pela prioridade do paladino/,`pela prioridade do ${d.n.toLowerCase()}`).replace(/ <span class="tag cls">chave<\/span>/g,"");
  d.prio.slice(0,2).forEach(k=>{ const n=ATTRS.find(a=>a[0]===k)[1]; h=h.replace(`<tr><td>${n}</td>`,`<tr><td>${n} <span class="tag cls">chave</span></td>`); }); return h; };
const _waa=wzAutoAssign; window.wzAutoAssign=wzAutoAssign=function(vals){ const d=D(WZ.d); if(!d) return _waa.apply(this,arguments); const v=[...vals].sort((a,b)=>b-a); d.prio.forEach((k,i)=>WZ.d.base[k]=v[i]); wzRender(); };
const _stb=stBg; window.stBg=function(){ let h=_stb.apply(this,arguments); const d=D(WZ.d); if(!d) return h;
  const chips=calc(WZ.d,()=>{ const src=skillSources(), N=d.sk[0], mine=WZ.d.clsSkills||[];
    return `<h3>Perícias de ${d.n.toLowerCase()} (escolha ${N})</h3><div class="chips">`+(d.sk[1]||ALL_SK()).map(s=>{ const on=mine.includes(s); const other=(src[s]||[]).filter(t=>t!=="cls"); const lock=!on&&(other.length>0||mine.length>=N);
      return `<label class="${lock?"locked":""}"><input type="checkbox" ${on?"checked":""} ${lock?"disabled":""} onchange="wzToggle('clsSkills','${s}',${N})"> ${s}${other.length?` <span class="tag ${other[0]}">${srcName(other[0])}</span>`:""}</label>`; }).join("")+`</div>`; });
  return h.replace(/<h3>Perícias de paladino \(escolha 2\)<\/h3><div class="chips">[\s\S]*?<\/div>(?=<p class="small">Perícias que você terá)/,chips); };
window.ceWzGold=function(){ const d=D(WZ.d); if(/^\d+$/.test(d.gold)){ WZ.eq.gold=+d.gold; WZ.eq.goldDet="Valor fixo"; wzRender(); return; } const m=/^(\d)d4( × 10)?/.exec(d.gold); const r=Array.from({length:+m[1]},()=>rnd(4)); WZ.eq.gold=r.reduce((a,b)=>a+b,0)*(m[2]?10:1); WZ.eq.goldDet=`${d.gold} [${r.join(", ")}]`; wzRender(); };
const _ste=stEquip; window.stEquip=function(){ const d=D(WZ.d); if(!d) return _ste.apply(this,arguments); const E=WZ.eq;
  return `<p class="wz-lead">Equipamento inicial de ${d.n.toLowerCase()}. Os itens vão para o inventário; vista a armadura e empunhe as armas na ficha.</p>
  <div class="chips"><button class="${E.mode==="kit"?"on":""}" onclick="WZ.eq.mode='kit';wzRender()">Pacote sugerido</button><button class="${E.mode==="gold"?"on":""}" onclick="WZ.eq.mode='gold';wzRender()">Começar com ouro (${d.gold} po)</button></div>`+
  (E.mode==="kit"?`<div class="wz-eq"><div>${d.kitTxt}</div></div><p class="small">É uma das combinações do Livro do Jogador; troque itens depois pelo menu Itens. O equipamento do antecedente não entra automaticamente.</p>`
   :`<div class="row"><button class="primary" onclick="ceWzGold()">${/^\d+$/.test(d.gold)?`Começar com ${d.gold} po`:`🎲 Rolar ${d.gold} po`}</button>${E.gold?`<span>${E.goldDet} = <b>${E.gold} po</b></span>`:""}</div>`); };
const _wb=wzBuild; window.wzBuild=wzBuild=function(){ const d=D(WZ.d); const o=_wb.apply(this,arguments); if(!d) return o;
  o.prepared=[]; o.inv=[]; o.gp=0;
  if(WZ.eq.mode==="kit"){ const put=(n)=>{ const i=ITEM_IDX(n); if(i<0) return; const x=o.inv.find(y=>y.i===i); if(x) x.q++; else o.inv.push({i,q:1}); }; d.kit.forEach(put);
    const firstArmor=o.inv.find(x=>ITEMS[x.i].c==="armaduras"&&ITEMS[x.i].n!=="Escudo"); if(firstArmor) firstArmor.e=true; const shd=o.inv.find(x=>ITEMS[x.i].n==="Escudo"); if(shd) shd.e=true; }
  else o.gp=WZ.eq.gold||0;
  if(WZ.eq.mode==="kit"&&d.kitGp) o.gp=d.kitGp;
  if(WZ.hpMode==="roll"&&WZ.hpRolls.length===(+o.level||1)-1&&o.level>1){ o.hpMethod="manual"; o.hpRolls=WZ.hpRolls.reduce((a,b)=>a+b,0); }
  if(!d.style) o.style="";
  return o; };
window.ceWzRollHP=function(n){ const d=D(WZ.d); WZ.hpRolls=Array.from({length:n},()=>rnd(d.hd)); WZ.hpMode="roll"; wzRender(); };
const _stl=stLevels; window.stLevels=function(){ const d=D(WZ.d); if(!d) return _stl.apply(this,arguments);
  const L=+WZ.d.level, fin=wzBuild(); const con=calc(fin,()=>M("con"));
  let h=`<p class="wz-lead">${L===1?"Escolhas do 1º nível.":`Escolhas dos níveis 1 a ${L}.`}</p>`;
  h+=`<h3>O que ${d.n.toLowerCase()} tem até o ${L}º nível</h3><ul class="wz-gain">`+calc(fin,()=>CLASS_FEATS.map(([n,t])=>`<li><b>${n}.</b> ${t==="__STYLE__"?"Escolha abaixo.":t}</li>`).join(""))+`</ul>`;
  if(WZ.d.rules==="2024"&&d.wm&&typeof masteryUI==="function") h+=`<h3>Maestria em armas</h3>`+masteryUI(WZ.d,"WZ.d");
  if(d.style&&L>=(CLS(WZ.d)==="guerreiro"?1:2)) h+=`<h3>Estilo de luta</h3><div class="wz-cards">`+Object.entries(STYLES).map(([k,s])=>`<button class="wz-opt ${WZ.d.style===k?"on":""}" onclick="wzSet('style','${k}')"><b>${s[0]}</b><span>${s[1]}</span></button>`).join("")+`</div>`;
  const al=d.asi.filter(l=>l<=L);
  if(al.length){ h+=`<h3>Incrementos no Valor de Habilidade</h3>`+al.map(l=>{ WZ.asi[l]=WZ.asi[l]||{mode:"2",a:d.prio[0],b:d.prio[1],feat:"",note:""}; return asiWidget(l,WZ.asi[l],`WZ.asi[${l}]`); }).join("");
    h+=`<p class="small">Atributos finais: ${calc(fin,()=>ATTRS.map(([k])=>`${ATTR_ABBR[k]} ${score(k)}`).join(" · "))}</p>`; }
  const avg=calc(Object.assign(structuredClone(fin),{hpMethod:"avg"}),hpMax);
  h+=`<h3>Pontos de vida</h3>`+(L===1?`<p>${d.hd} + CON ${sgn(con)}${d.hpPer?" + 1":""} = <b>${calc(fin,hpMax)}</b></p>`:
    `<label class="wz-radio"><input type="radio" name="wzhp" ${WZ.hpMode!=="roll"?"checked":""} onchange="WZ.hpMode='avg';wzRender()"> Média: ${d.hd} + ${d.hd/2+1} por nível acima do 1º, mais CON por nível = <b>${avg}</b></label>
    <label class="wz-radio"><input type="radio" name="wzhp" ${WZ.hpMode==="roll"?"checked":""} onchange="WZ.hpMode='roll';wzRender()"> Rolar ${L-1}d${d.hd}</label>
    ${WZ.hpMode==="roll"?`<div class="row"><button class="primary" onclick="ceWzRollHP(${L-1})">🎲 Rolar ${L-1}d${d.hd}</button>${WZ.hpRolls.length===L-1?`<span>[${WZ.hpRolls.join(", ")}] → PV máximos <b>${calc(fin,hpMax)}</b></span>`:"<span class='small'>Ainda não rolado: vale a média.</span>"}</div>`:""}`);
  if(d.cast) h+=`<h3>Magias</h3>`+spellPickHTML(WZ.d,"WZ.d");
  return h; };
const _str=stReview; window.stReview=function(){ let h=_str.apply(this,arguments); const d=D(WZ.d); if(!d) return h; const fin=wzBuild();
  h=h.replace(/(<span>Classe<\/span><b>)[^<]*(<\/b>)/,`$1${ceClassLabel(fin)}$2`).replace(/<div class="kv"><span>Estilo de luta<\/span><b>[^<]*<\/b><\/div>/,d.style&&fin.style&&STYLES[fin.style]?`<div class="kv"><span>Estilo de luta</span><b>${STYLES[fin.style][0]}</b></div>`:"")
   .replace(/<div class="kv"><span>Magias preparadas<\/span><b>[\s\S]*?<\/b><\/div>/,"");
  if(d.cast) h=h.replace(/(<div class="kv"><span>Inventário)/,`<div class="kv"><span>Magias</span><b>${(fin.clsSpells||[]).join(", ")||"nenhuma"}</b></div>$1`);
  return h; };
/* ---------- subida de nível ---------- */
const _olu=openLevelUp; window.openLevelUp=openLevelUp=function(){ const r=_olu.apply(this,arguments); const d=D(); if(d&&WZ.open&&WZ.kind==="level"){ WZ.asiL={mode:"2",a:d.prio[0],b:d.prio[1],feat:"",note:""}; wzRender(); } return r; };
const _lb=lvBuild; window.lvBuild=lvBuild=function(){ const d=D(WZ.base); if(!d) return _lb.apply(this,arguments);
  const n=structuredClone(WZ.base), L=WZ.L, oldL=L-1, avg=d.hd/2+1; n.level=L; if(d.style) n.style=WZ.style;
  if(d.asi.includes(L)) applyAsi(n,L,WZ.asiL);
  if(WZ.hpMode==="roll"&&WZ.hpRoll){ if(n.hpMethod!=="manual"){ n.hpRolls=avg*(oldL-1); n.hpMethod="manual"; } n.hpRolls=(+n.hpRolls||0)+WZ.hpRoll; }
  else if(n.hpMethod==="manual") n.hpRolls=(+n.hpRolls||0)+avg;
  if(WZ.xpFix) n.xp=Math.max(+n.xp||0,XP_TABLE[L-1]);
  if(WZ.lvSpells) n.clsSpells=WZ.lvSpells.clsSpells;
  return n; };
const _lv=lvView; window.lvView=lvView=function(){ const d=D(WZ.base); if(!d) return _lv.apply(this,arguments);
  const L=WZ.L; if(!WZ.lvSpells) WZ.lvSpells={clsSpells:[...(WZ.base.clsSpells||[])],cls:WZ.base.cls,level:L};
  const n=lvBuild(); Object.assign(WZ.lvSpells,structuredClone(n),{clsSpells:WZ.lvSpells.clsSpells});
  const before=calc(WZ.base,()=>({prof:PROF,slots:slotMaxes(),hp:hpMax(),lim:prepLimit(),cl:ceCantrips()})), after=calc(n,()=>({prof:PROF,slots:slotMaxes(),hp:hpMax(),lim:prepLimit(),cl:ceCantrips(),
    feats:CLASS_FEATS.filter(f=>f[2]===L).map(([nm,t])=>[nm,t==="__STYLE__"?"Escolha abaixo.":t]),res:resList(d,L)}));
  const con=calc(n,()=>M("con")), li=after.feats.map(([nm,t])=>`<b>${nm}.</b> ${t}`);
  if(d.asi.includes(L)) li.push("<b>Incremento no Valor de Habilidade.</b> +2 em um atributo, +1 em dois ou um talento: escolha abaixo.");
  if(after.prof!==before.prof) li.push(`<b>Bônus de proficiência</b> ${sgn(before.prof)} → ${sgn(after.prof)}.`);
  const fmt=s=>s.map((m,i)=>m?`${m}×${i+1}º`:"").filter(Boolean).join(" ")||"nenhum"; if(fmt(after.slots)!==fmt(before.slots)) li.push(`<b>Espaços de magia:</b> ${fmt(before.slots)} → ${fmt(after.slots)}.`);
  if(d.cast&&after.lim!==before.lim) li.push(`<b>${d.cast.kind==="known"?"Magias conhecidas":"Magias preparadas"}:</b> ${before.lim} → ${after.lim}.`);
  if(d.cast&&after.cl!==before.cl) li.push(`<b>Truques:</b> ${before.cl} → ${after.cl}.`);
  li.push(`<b>Dados de vida:</b> ${L}d${d.hd}.`);
  let h=`<p class="wz-lead">${escH(WZ.base.name||"Seu personagem")} sobe do ${L-1}º para o <b>${L}º nível</b> de ${d.n.toLowerCase()}.</p><h3>O que você ganha</h3><ul class="wz-gain">${li.map(x=>`<li>${x}</li>`).join("")}</ul>`;
  h+=`<h3>Pontos de vida</h3><label class="wz-radio"><input type="radio" name="lvhp" ${WZ.hpMode!=="roll"?"checked":""} onchange="WZ.hpMode='avg';wzRender()"> Média: ${d.hd/2+1} + CON ${sgn(con)} = <b>+${Math.max(1,d.hd/2+1+con)}</b></label>
    <label class="wz-radio"><input type="radio" name="lvhp" ${WZ.hpMode==="roll"?"checked":""} onchange="WZ.hpMode='roll';wzRender()"> Rolar 1d${d.hd} + CON</label>
    ${WZ.hpMode==="roll"?`<div class="row"><button class="primary" onclick="WZ.hpRoll=rnd(${d.hd});WZ.hpMode='roll';wzRender()" ${WZ.hpRoll?"disabled":""}>🎲 Rolar 1d${d.hd}</button>${WZ.hpRoll?`<span>1d${d.hd} [${WZ.hpRoll}] ${sgn(con)} = <b>+${Math.max(1,WZ.hpRoll+con)}</b></span>`:""}</div>`:""}
    <p class="small">PV máximos: ${before.hp} → <b>${after.hp}</b>.</p>`;
  if(d.style&&L===(CLS(WZ.base)==="guerreiro"?1:2)) h+=`<h3>Estilo de luta</h3><div class="wz-cards">`+Object.entries(STYLES).map(([k,s])=>`<button class="wz-opt ${WZ.style===k?"on":""}" onclick="WZ.style='${k}';wzRender()"><b>${s[0]}</b><span>${s[1]}</span></button>`).join("")+`</div>`;
  if(d.asi.includes(L)){ h+=`<h3>Incremento no Valor de Habilidade</h3>`+asiWidget(L,WZ.asiL,"WZ.asiL"); h+=`<p class="small">Atributos: ${calc(n,()=>ATTRS.map(([k])=>`${ATTR_ABBR[k]} ${score(k)}`).join(" · "))}</p>`; }
  if(d.cast&&L>=(d.cast.first||1)) h+=`<details class="wz-det" open><summary>Magias (troque ou adicione)</summary>${spellPickHTML(WZ.lvSpells,"WZ.lvSpells")}</details>`;
  if((+WZ.base.xp||0)<XP_TABLE[L-1]) h+=`<label class="wz-radio"><input type="checkbox" ${WZ.xpFix?"checked":""} onchange="WZ.xpFix=this.checked"> Ajustar XP para ${XP_TABLE[L-1].toLocaleString("pt-BR")} (o mínimo do ${L}º nível).</label>`;
  return h; };
const _lbk=lvBlocking; window.lvBlocking=lvBlocking=function(){ const d=D(WZ.base); if(!d) return _lbk.apply(this,arguments); const p=[], L=WZ.L, n=lvBuild();
  if(WZ.hpMode==="roll"&&!WZ.hpRoll) p.push("Role o dado de PV ou escolha a média.");
  if(d.asi.includes(L)){ const c=WZ.asiL; if(c.mode==="11"&&c.a===c.b) p.push("Escolha dois atributos diferentes."); if(c.mode==="feat"&&!(c.feat||"").trim()) p.push("Dê um nome ao talento."); if(calc(n,()=>ATTRS.some(([k])=>score(k)>20))) p.push("Nenhum atributo pode passar de 20."); }
  return p; };
const _lc=lvConfirm; window.lvConfirm=lvConfirm=function(){ const r=_lc.apply(this,arguments); WZ.lvSpells=null; return r; };
const _wc=wzClose; window.wzClose=wzClose=function(){ WZ.lvSpells=null; return _wc.apply(this,arguments); };
const st=document.createElement("style"); st.textContent=".ce-lv{margin:8px 0 2px;color:var(--gold);font-size:13px}.ce-slotctl{display:flex;align-items:center;gap:6px;margin:3px 0 2px;flex-wrap:wrap}.ce-slotctl .ce-lvb{padding:0 8px;min-width:26px}.ce-slotctl .ce-none{color:#c0392b}.ce-spdet>summary{cursor:pointer;font-size:12px;color:var(--muted);list-style:none}.ce-spdet>summary::before{content:\"▾ \"}.ce-spdet:not([open])>summary::before{content:\"▸ \"}.ce-sp-txt p{margin:4px 0;font-size:13px;line-height:1.45}.ce-sp-head{font-size:12px;margin:4px 0;color:var(--muted)}.ce-src{margin-top:4px;opacity:.8}.ce-sp-tags{margin:3px 0}.ce-sp-meta .d{margin:0}";
document.head.appendChild(st);
try{ if(typeof S!=="undefined"&&S) { syncLevel(); renderAll(); } }catch(e){ console.error("classes",e); }
})();
