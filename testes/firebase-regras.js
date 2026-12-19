// Testa as regras do Firestore (firebase/firestore.rules) no emulador.
// Precisa: cd scripts/firebase && npm install; e o emulador ligado (npm run emulador, na mesma pasta).
// Uso: node testes/firebase-regras.js
const path = require('path'), fs = require('fs');
const req = m => require(path.join(__dirname, '../scripts/firebase/node_modules', m));
const { initializeTestEnvironment, assertSucceeds, assertFails } = req('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, updateDoc, deleteDoc, collection, getDocs, query, where, setLogLevel } = req('firebase/firestore');
setLogLevel('silent');

(async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-mesa',
    firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync(path.join(__dirname, '../firebase/firestore.rules'), 'utf8') } });
  await env.clearFirestore();
  const M = env.authenticatedContext('mestre').firestore(), A = env.authenticatedContext('ana').firestore(),
        B = env.authenticatedContext('beto').firestore(), X = env.unauthenticatedContext().firestore();
  const erros = []; let n = 0;
  const ok = async (nome, p) => { n++; try { await assertSucceeds(p); } catch (e) { erros.push('deveria PODER: ' + nome + ' (' + e.message.split('\n')[0] + ')'); } };
  const nao = async (nome, p) => { n++; try { await assertFails(p); } catch (e) { erros.push('deveria BLOQUEAR: ' + nome); } };
  const C = 'ABC234';

  // dados pessoais
  await ok('ana grava a própria ficha', setDoc(doc(A, 'data/users/ana/ragnar'), { name: 'Ragnar', inv: [{ __a: [1, 2] }] }));
  await ok('ana lê a própria ficha', getDoc(doc(A, 'data/users/ana/ragnar')));
  await nao('beto lê a ficha da ana', getDoc(doc(B, 'data/users/ana/ragnar')));
  await nao('beto grava na ficha da ana', setDoc(doc(B, 'data/users/ana/ragnar'), { name: 'x' }));
  await nao('visitante sem login lê', getDoc(doc(X, 'data/users/ana/ragnar')));

  // campanha
  await nao('criar campanha em nome de outro', setDoc(doc(A, 'campanhas/' + C), { nome: 'Mesa', mestre: 'mestre' }));
  await ok('mestre cria campanha', setDoc(doc(M, 'campanhas/' + C), { nome: 'Mesa', mestre: 'mestre', mestreNome: 'M', criada: 1 }));
  await nao('ana sobrescreve a campanha (tomar o código)', setDoc(doc(A, 'campanhas/' + C), { nome: 'Minha', mestre: 'ana' }));
  await ok('ana abre a campanha pelo código', getDoc(doc(A, 'campanhas/' + C)));
  await nao('visitante sem login abre a campanha', getDoc(doc(X, 'campanhas/' + C)));
  await ok('mestre lista as campanhas dele', getDocs(query(collection(M, 'campanhas'), where('mestre', '==', 'mestre'))));
  await nao('ana lista todas as campanhas', getDocs(collection(A, 'campanhas')));
  await nao('ana renomeia a campanha', updateDoc(doc(A, 'campanhas/' + C), { nome: 'x' }));
  await ok('mestre renomeia', updateDoc(doc(M, 'campanhas/' + C), { nome: 'Mesa 2' }));
  await nao('mestre passa a campanha para outro', updateDoc(doc(M, 'campanhas/' + C), { mestre: 'ana' }));
  await nao('código fora do padrão', setDoc(doc(A, 'campanhas/abc'), { nome: 'x', mestre: 'ana' }));

  // membros (contas dos jogadores)
  const mb = u => `campanhas/${C}/membros/${u}`;
  await nao('ana lê as fichas antes de entrar', getDocs(collection(A, `campanhas/${C}/fichas`)));
  await nao('ana liga ficha antes de entrar', setDoc(doc(A, `campanhas/${C}/fichas/ana~ragnar`), { dono: 'ana', nome: 'Ragnar' }));
  await nao('ana registra o beto como jogador', setDoc(doc(A, mb('beto')), { uid: 'beto', nome: 'Beto', papel: 'jogador' }));
  await nao('ana entra como mestre', setDoc(doc(A, mb('ana')), { uid: 'ana', nome: 'Ana', papel: 'mestre' }));
  await nao('mestre entra como jogador da própria campanha', setDoc(doc(M, mb('mestre')), { uid: 'mestre', nome: 'M', papel: 'jogador' }));
  await nao('entrar em campanha que não existe', setDoc(doc(A, 'campanhas/ZZZ999/membros/ana'), { uid: 'ana', nome: 'Ana', papel: 'jogador' }));
  await ok('ana entra com o código', setDoc(doc(A, mb('ana')), { uid: 'ana', nome: 'Ana', papel: 'jogador', entrou: 1 }));
  await ok('ana vê o próprio registro', getDoc(doc(A, mb('ana'))));
  await nao('beto (fora) vê os membros', getDocs(collection(B, `campanhas/${C}/membros`)));
  await nao('ana vira mestre mudando o papel', updateDoc(doc(A, mb('ana')), { papel: 'mestre' }));
  await ok('ana muda o nome dela', updateDoc(doc(A, mb('ana')), { nome: 'Ana Souza' }));
  await ok('mestre lista os jogadores', getDocs(collection(M, `campanhas/${C}/membros`)));
  await ok('mestre registra o beto (campanha antiga)', setDoc(doc(M, mb('beto')), { uid: 'beto', nome: 'Beto', papel: 'jogador' }));
  await nao('ana tira o beto', deleteDoc(doc(A, mb('beto'))));
  await ok('ana lista os jogadores (é membro)', getDocs(collection(A, `campanhas/${C}/membros`)));

  // fichas ligadas
  const fa = `campanhas/${C}/fichas/ana~ragnar`;
  await ok('ana liga a ficha dela', setDoc(doc(A, fa), { dono: 'ana', nome: 'Ragnar', ficha: { hp: 10 } }));
  await nao('beto liga ficha com id da ana', setDoc(doc(B, `campanhas/${C}/fichas/ana~outro`), { dono: 'ana', nome: 'x' }));
  await nao('beto liga ficha dizendo ser da ana', setDoc(doc(B, `campanhas/${C}/fichas/beto~x`), { dono: 'ana', nome: 'x' }));
  await nao('beto edita a ficha da ana', setDoc(doc(B, fa), { dono: 'ana', nome: 'Hack' }));
  await ok('mestre edita a ficha da ana', setDoc(doc(M, fa), { dono: 'ana', nome: 'Ragnar', ficha: { hp: 5 } }));
  await nao('mestre troca o dono da ficha', setDoc(doc(M, fa), { dono: 'mestre', nome: 'x' }));
  await ok('beto lê as fichas da campanha (é jogador)', getDocs(collection(B, `campanhas/${C}/fichas`)));
  await nao('ficha em campanha que não existe', setDoc(doc(A, 'campanhas/ZZZ999/fichas/ana~r'), { dono: 'ana' }));

  // tokens
  const ta = `campanhas/${C}/tokens/ana~ragnar`;
  await nao('ana cria token para o beto', setDoc(doc(A, `campanhas/${C}/tokens/beto~x`), { dono: 'beto', x: 1, y: 1 }));
  await nao('ana cria token de monstro', setDoc(doc(A, `campanhas/${C}/tokens/npc9`), { dono: 'ana', x: 1, y: 1 }));
  await ok('ana põe o próprio token', setDoc(doc(A, ta), { dono: 'ana', x: 1, y: 1 }));
  await ok('mestre cria token da ana', setDoc(doc(M, ta), { dono: 'ana', nome: 'Ragnar', x: 1, y: 1 }));
  await ok('mestre cria token de monstro', setDoc(doc(M, `campanhas/${C}/tokens/npc1`), { dono: 'mestre', nome: 'Orc', npc: true, x: 2, y: 2 }));
  await ok('ana move o próprio token', updateDoc(doc(A, ta), { x: 3, y: 4, em: 2 }));
  await nao('ana move o orc', updateDoc(doc(A, `campanhas/${C}/tokens/npc1`), { x: 9 }));
  await nao('ana se apropria do orc', updateDoc(doc(A, `campanhas/${C}/tokens/npc1`), { dono: 'ana' }));
  await ok('beto limpa condição vencida do orc', updateDoc(doc(B, `campanhas/${C}/tokens/npc1`), { cond: [], condAte: {}, em: 3 }));
  await nao('beto tira o token da ana', deleteDoc(doc(B, ta)));
  await nao('ana tira o orc do mapa', deleteDoc(doc(A, `campanhas/${C}/tokens/npc1`)));

  // mapa
  await nao('ana troca o mapa', setDoc(doc(A, `campanhas/${C}/mapa/atual`), { fundo: 'x' }));
  await ok('mestre troca o mapa', setDoc(doc(M, `campanhas/${C}/mapa/atual`), { fundo: 'x' }));
  await nao('ana tira a névoa', setDoc(doc(A, `campanhas/${C}/mapa/neblina`), { on: false }));

  // marcadores e áreas
  await ok('ana põe marcador', setDoc(doc(A, `campanhas/${C}/marcas/m1`), { dono: 'ana', txt: 'aqui', secreto: false }));
  await nao('ana põe marcador secreto', setDoc(doc(A, `campanhas/${C}/marcas/m2`), { dono: 'ana', txt: 'x', secreto: true }));
  await ok('mestre põe marcador secreto', setDoc(doc(M, `campanhas/${C}/marcas/m3`), { dono: 'mestre', txt: 'armadilha', secreto: true }));
  await nao('beto apaga marcador da ana', deleteDoc(doc(B, `campanhas/${C}/marcas/m1`)));
  await ok('mestre apaga marcador da ana', deleteDoc(doc(M, `campanhas/${C}/marcas/m1`)));
  await ok('beto põe área', setDoc(doc(B, `campanhas/${C}/areas/a1`), { dono: 'beto', tipo: 'cone' }));
  await nao('ana apaga área do beto', deleteDoc(doc(A, `campanhas/${C}/areas/a1`)));

  // rolagens
  await ok('ana registra rolagem', setDoc(doc(A, `campanhas/${C}/rolagens/ana_3`), { uid: 'ana', txt: 'd20', total: '15' }));
  await nao('beto registra rolagem em nome da ana', setDoc(doc(B, `campanhas/${C}/rolagens/ana_4`), { uid: 'ana', total: '20' }));
  await nao('beto sobrescreve a rolagem da ana', setDoc(doc(B, `campanhas/${C}/rolagens/ana_3`), { uid: 'beto', total: '1' }));
  await nao('beto apaga o registro', deleteDoc(doc(B, `campanhas/${C}/rolagens/ana_3`)));
  await ok('mestre limpa o registro', deleteDoc(doc(M, `campanhas/${C}/rolagens/ana_3`)));

  // iniciativa e combate
  await ok('ana entra na iniciativa', setDoc(doc(A, `campanhas/${C}/iniciativa/ana~ragnar`), { dono: 'ana', ini: 12 }));
  await nao('beto muda a iniciativa da ana', updateDoc(doc(B, `campanhas/${C}/iniciativa/ana~ragnar`), { ini: 1 }));
  await ok('mestre muda a iniciativa da ana', updateDoc(doc(M, `campanhas/${C}/iniciativa/ana~ragnar`), { ini: 20 }));
  await ok('mestre põe monstro na iniciativa', setDoc(doc(M, `campanhas/${C}/iniciativa/mon-orc`), { dono: 'mestre', ini: 8, npc: true }));
  await nao('ana tira o monstro', deleteDoc(doc(A, `campanhas/${C}/iniciativa/mon-orc`)));
  await ok('ana passa a vez', setDoc(doc(A, `campanhas/${C}/combate/atual`), { ativo: true, rodada: 1, vez: 'mon-orc' }));

  // documentos e XP
  await nao('ana cria documento', setDoc(doc(A, `campanhas/${C}/documentos/d1`), { titulo: 'x' }));
  await ok('mestre cria documento', setDoc(doc(M, `campanhas/${C}/documentos/d1`), { titulo: 'Carta', visivel: true }));
  await nao('ana dá XP', setDoc(doc(A, `campanhas/${C}/premios/p1`), { xp: 9999 }));
  await ok('mestre dá XP', setDoc(doc(M, `campanhas/${C}/premios/p1`), { xp: 300 }));
  await nao('coleção desconhecida', setDoc(doc(A, `campanhas/${C}/outra/x`), { a: 1 }));

  // sessão
  await nao('ana liga a sessão', setDoc(doc(A, `campanhas/${C}/sessao/atual`), { ativa: true }));
  await ok('mestre liga a sessão', setDoc(doc(M, `campanhas/${C}/sessao/atual`), { ativa: true, inicio: 1 }));
  await ok('ana vê a sessão', getDoc(doc(A, `campanhas/${C}/sessao/atual`)));

  // jogador tirado perde o acesso
  const Z = env.authenticatedContext('zeca').firestore();
  await ok('zeca entra', setDoc(doc(Z, mb('zeca')), { uid: 'zeca', nome: 'Zeca', papel: 'jogador' }));
  await ok('zeca põe marcador', setDoc(doc(Z, `campanhas/${C}/marcas/z1`), { dono: 'zeca', txt: 'oi' }));
  await ok('mestre tira o zeca', deleteDoc(doc(M, mb('zeca'))));
  await nao('zeca tirado lê o mapa', getDoc(doc(Z, `campanhas/${C}/mapa/atual`)));
  await nao('zeca tirado rola dados', setDoc(doc(Z, `campanhas/${C}/rolagens/zeca_1`), { uid: 'zeca', total: '3' }));
  await nao('zeca tirado passa a vez', setDoc(doc(Z, `campanhas/${C}/combate/atual`), { ativo: false }));
  await ok('zeca ainda abre a campanha pelo código (para voltar)', getDoc(doc(Z, 'campanhas/' + C)));

  // apagar campanha
  await nao('ana apaga a campanha', deleteDoc(doc(A, 'campanhas/' + C)));
  await ok('ana tira a própria ficha ligada', deleteDoc(doc(A, fa)));
  await ok('ana deixa a campanha', deleteDoc(doc(A, mb('ana'))));
  await nao('ana lê depois de sair', getDocs(collection(A, `campanhas/${C}/fichas`)));
  await ok('mestre apaga a campanha', deleteDoc(doc(M, 'campanhas/' + C)));

  await env.cleanup();
  console.log(`regras do Firestore: ${n} verificações`);
  erros.forEach(e => console.log(' - ' + e));
  console.log(`ERROS (${erros.length})`);
  process.exit(erros.length ? 1 : 0);
})().catch(e => { console.error(e); console.log('ERROS (1)'); process.exit(1); });
