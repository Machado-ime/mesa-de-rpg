// Modo sessão com banco simulado (testes/mock-claude.js): o mestre inicia a sessão, o jogador recebe o aviso,
// entra, a tela vira 3 colunas para o mestre, as notas salvam e o aviso some quando a sessão acaba.
// Uso: node testes/sessao.js [url]
const { chromium } = require('playwright');
const path = require('path');
const URL = process.argv[2] || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1500, height: 950 } });
  await ctx.addInitScript({ path: path.join(__dirname, 'mock-claude.js') });
  const errs = [], falhas = [];
  const watch = (p, who) => { p.on('pageerror', e => errs.push(`[${who}] ${e.message}`)); p.on('console', m => { if (m.type() === 'error') errs.push(`[${who}] console: ${m.text()}`); }); };
  const login = async (who) => { const p = await ctx.newPage(); watch(p, who); await p.goto(URL + '?u=' + who); await p.waitForSelector('#lg_go:visible', { timeout: 15000 }); await p.click('#lg_go'); await p.waitForTimeout(600); return p; };
  const ver = (nome, v, ok) => { console.log(nome + ':', v); if (!ok) falhas.push(nome + ' = ' + v); };
  const gm = await login('mestre');
  await gm.evaluate(() => goto('camp')); await gm.waitForTimeout(400);
  await gm.fill('#cp_newname', 'Sessão de teste'); await gm.click('text=Criar campanha'); await gm.waitForTimeout(800);
  const code = await gm.evaluate(() => [...window.__mockStore.keys()].find(k => /^campanhas\/[A-Z0-9]{6}$/.test(k)).split('/')[1]);
  ver('botão Iniciar sessão na campanha', await gm.evaluate(() => !!document.getElementById('ss_cpbtn')), true);
  const pl = await login('jogador');
  await pl.evaluate(() => { wzCreate(); WZ.d.name = 'Tormund'; wzFinish(); goto('camp'); }); await pl.waitForTimeout(500);
  await pl.fill('#cp_code', code); await pl.evaluate(() => campJoin()); await pl.waitForTimeout(900);
  await pl.evaluate(() => goto('menu')); await pl.waitForTimeout(400);
  ver('aviso antes da sessão (esperado: não)', await pl.evaluate(() => !document.getElementById('ss_bar').classList.contains('hide')), !(await pl.evaluate(() => !document.getElementById('ss_bar').classList.contains('hide'))));
  // mestre inicia pela tela da campanha
  await gm.click('#ss_cpbtn'); await gm.waitForTimeout(1500);
  ver('mestre na tela da sessão', await gm.evaluate(() => UI.screen + ' / ' + document.getElementById('mapScreen').classList.contains('ss-on')), await gm.evaluate(() => UI.screen === 'map' && document.getElementById('mapScreen').classList.contains('ss-on')));
  ver('mestre tem a coluna da esquerda', await gm.evaluate(() => !!document.getElementById('ss_left')), await gm.evaluate(() => !!document.getElementById('ss_left')));
  await gm.waitForTimeout(500);
  ver('grupo mostra o personagem', await gm.evaluate(() => document.querySelector('#ss_left .ss-pc .t')?.textContent || ''), (await gm.evaluate(() => document.querySelector('#ss_left .ss-pc .t')?.textContent || '')) === 'Tormund');
  // jogador recebe o aviso e entra
  await pl.waitForTimeout(800);
  const aviso = await pl.evaluate(() => document.getElementById('ss_bar').textContent);
  ver('aviso para o jogador', aviso.trim().slice(0, 60), /Sessão em andamento/.test(aviso));
  await pl.click('#ss_bar button.primary'); await pl.waitForTimeout(1500);
  ver('jogador na sessão sem coluna do mestre', await pl.evaluate(() => UI.screen + ' / ss-on ' + document.getElementById('mapScreen').classList.contains('ss-on') + ' / esquerda ' + !!document.getElementById('ss_left')),
    await pl.evaluate(() => UI.screen === 'map' && document.getElementById('mapScreen').classList.contains('ss-on') && !document.getElementById('ss_left')));
  ver('jogador não pode encerrar', await pl.evaluate(() => !document.querySelector('#ss_top .danger')), true);
  // notas do mestre
  await gm.click('#ss_left .ss-tabs button:nth-child(2)'); await gm.waitForTimeout(400);
  await gm.fill('#ss_notes', 'O barão mente.'); await gm.waitForTimeout(1200);
  const notas = await gm.evaluate(c => { const k = [...window.__mockStore.keys()].find(k => k.endsWith('/_notas_' + c)); return k ? window.__mockStore.get(k).txt : null; }, code);
  ver('notas salvas na conta do mestre', notas, notas === 'O barão mente.');
  await gm.screenshot({ path: '/tmp/ss_mestre.png' }); await pl.screenshot({ path: '/tmp/ss_jogador.png' });
  // encerrar
  await pl.evaluate(() => goto('menu')); await pl.waitForTimeout(300);
  await gm.evaluate(() => ssEnd()); await gm.waitForTimeout(200); await gm.click('#dlg_ok'); await gm.waitForTimeout(1200);
  ver('mestre fora do modo sessão', await gm.evaluate(() => document.getElementById('mapScreen').classList.contains('ss-on')), !(await gm.evaluate(() => document.getElementById('mapScreen').classList.contains('ss-on'))));
  ver('aviso some para o jogador', await pl.evaluate(() => document.getElementById('ss_bar').classList.contains('hide')), await pl.evaluate(() => document.getElementById('ss_bar').classList.contains('hide')));
  await b.close();
  const tudo = errs.concat(falhas);
  console.log(`ERROS (${tudo.length})`); tudo.forEach(e => console.log(' - ' + e));
  process.exit(tudo.length ? 1 : 0);
})().catch(e => { console.error(e); console.log('ERROS (1)'); process.exit(1); });
