// Contas novas começam sem personagem (o Ragnar não é mais criado para todo mundo),
// e quem já tinha o Ragnar salvo e mexido continua com ele.
// Uso: node testes/sem-padrao.js [url do site]
const { chromium } = require('playwright'); const path = require('path');
const URL = process.argv[2] || 'http://localhost:8765/';
const erros = []; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) erros.push(m); };
(async () => {
  const b = await chromium.launch(); const pgErr = [];
  const abrir = async (u, antes) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    if (u) await ctx.addInitScript({ path: path.join(__dirname, 'mock-claude.js') });
    const p = await ctx.newPage(); p.on('pageerror', e => pgErr.push(e.message));
    await p.goto(URL + (u ? '?u=' + u : '')); await p.waitForTimeout(800);
    if (antes) { await p.evaluate(antes); }
    return p;
  };
  const entrar = async (p, local) => { await p.click(local ? '#lg_local' : '#lg_go'); await p.waitForSelector('#menuScreen:not(.hide)', { timeout: 15000 }); await p.waitForTimeout(400); };
  const estado = p => p.evaluate(() => ({ cid: UI.cid, lista: readIdx().map(c => c.id + ':' + c.name), nome: S.name }));

  // 1) visitante novo, sem conta
  let p = await abrir(null); await entrar(p, true);
  let e = await estado(p);
  ok(e.cid === '' && e.lista.length === 0, 'visitante novo começa sem personagem ' + JSON.stringify(e));
  await p.evaluate(() => goto('chars')); await p.waitForTimeout(300);
  ok(/ainda não tem personagens/.test(await p.textContent('#mc_grid')), 'lista vazia convida a criar');
  await p.evaluate(() => openChar()); await p.waitForTimeout(200);
  ok(await p.evaluate(() => UI.screen) === 'chars', 'sem personagem, abrir a ficha leva para a lista');
  await p.evaluate(() => addItem(0)); await p.waitForTimeout(200);
  ok(/Crie ou abra um personagem/.test(await p.textContent('#toast')), 'adicionar item sem personagem avisa');
  ok(await p.evaluate(() => localStorage.getItem('ficha-paladino-vinganca-v2')) === null, 'nada do Ragnar gravado no navegador');
  await p.evaluate(() => { wzCreate(); WZ.d.name = 'Brunhilda'; wzFinish(); }); await p.waitForTimeout(400);
  e = await estado(p); ok(e.lista.length === 1 && e.nome === 'Brunhilda' && e.cid.startsWith('c'), 'cria o primeiro personagem ' + JSON.stringify(e));
  await p.reload(); await p.waitForTimeout(800); await entrar(p, true);
  e = await estado(p); ok(e.nome === 'Brunhilda' && e.lista.length === 1, 'depois de recarregar abre o personagem criado ' + JSON.stringify(e));
  await p.context().close();

  // 2) conta nova (banco simulado)
  p = await abrir('novo'); await entrar(p);
  e = await estado(p); ok(e.cid === '' && e.lista.length === 0, 'conta nova começa sem personagem');
  await p.evaluate(() => { S.notes = 'x'; save(); pushCloud(); }); await p.waitForTimeout(300);
  const noBanco = await p.evaluate(async () => (await (await claude.use('db')).doc('data/users/novo/ragnar').get()).exists);
  ok(!noBanco, 'conta nova não ganha Ragnar gravado no banco');
  await p.context().close();

  // 3) conta que ganhou o Ragnar-exemplo automático (bug antigo) e nunca mexeu nele
  p = await abrir('antigo', async () => { loadFrom({}); const f = JSON.parse(JSON.stringify(S)); f.mode = 'use'; f.player = 'Antigo';
    localStorage.setItem('ficha-paladino-vinganca-v2:antigo', JSON.stringify(f)); localStorage.setItem('ficha-paladino-vinganca-v2:antigo::index', JSON.stringify([{ id: 'ragnar', name: 'Ragnar', desc: 'Golias' }]));
    await (await claude.use('db')).doc('data/users/antigo/ragnar').set(f); });
  await entrar(p);
  e = await estado(p); ok(e.lista.length === 0 && e.cid === '', 'Ragnar-exemplo intocado some da lista ' + JSON.stringify(e));
  await p.context().close();

  // 4) jogador que usa o Ragnar de verdade (como o Fernando)
  p = await abrir('fernando', async () => { await (await claude.use('db')).doc('data/users/fernando/ragnar').set({ name: 'Ragnar', hp: 31, notes: 'minha campanha' }); });
  await entrar(p);
  e = await estado(p); ok(e.cid === 'ragnar' && e.lista[0] === 'ragnar:Ragnar' && await p.evaluate(() => S.hp === 31 && S.notes === 'minha campanha'), 'Ragnar salvo e mexido continua ' + JSON.stringify(e));
  await p.evaluate(() => { goto('chars'); deleteChar('ragnar'); }); await p.waitForTimeout(200); await p.click('#dlg_ok'); await p.waitForTimeout(500);
  e = await estado(p); ok(e.lista.length === 0 && e.cid === '', 'o jogador pode apagar o Ragnar se quiser');
  await p.evaluate(() => logout()); await p.waitForTimeout(200); await p.evaluate(() => localStorage.clear()); await entrar(p);
  e = await estado(p); ok(e.lista.length === 0, 'Ragnar apagado não volta ao entrar de novo');
  await p.context().close();

  ok(pgErr.length === 0, 'sem erros de página ' + pgErr.join(' | '));
  console.log(`\nERROS (${erros.length}):`, erros.join('\n')); await b.close(); process.exit(erros.length ? 1 : 0);
})();
