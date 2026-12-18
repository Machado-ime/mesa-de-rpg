// Documentos (handouts): mestre cria, mostra e esconde; jogador recebe na ficha e no mapa.
// Uso: node testes/documentos.js [url] [imagem]
const { chromium } = require('playwright');
const path = require('path');
const URL = process.argv[2] || 'http://localhost:8765/';
const IMG = process.argv[3];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript({ path: path.join(__dirname, 'mock-claude.js') });
  await ctx.addInitScript({ path: path.join(__dirname, 'ragnar-salvo.js') });
  const errs = []; const watch = (p, who) => { p.on('pageerror', e => errs.push(`[${who}] ${e.message}`)); p.on('console', m => { if (m.type() === 'error') errs.push(`[${who}] console: ${m.text()}`); }); };
  const login = async (who) => { const p = await ctx.newPage(); watch(p, who); await p.goto(URL + '?u=' + who); await p.waitForSelector('#lg_go:visible', { timeout: 15000 }); await p.click('#lg_go'); await p.waitForTimeout(600); return p; };
  const gm = await login('mestre');
  await gm.evaluate(() => goto('camp')); await gm.waitForTimeout(400);
  await gm.fill('#cp_newname', 'Docs'); await gm.click('text=Criar campanha'); await gm.waitForTimeout(800);
  const code = await gm.evaluate(() => [...window.__mockStore.keys()].find(k => /^campanhas\/[A-Z0-9]{6}$/.test(k)).split('/')[1]);
  const pl = await login('jogador');
  await pl.evaluate(() => goto('camp')); await pl.waitForTimeout(400);
  await pl.fill('#cp_code', code); await pl.evaluate(() => campJoin()); await pl.waitForTimeout(900);
  await pl.evaluate(() => { openChar(); setMode('use'); }); await pl.waitForTimeout(500);
  await gm.fill('#cp_ho_t', 'Carta do barão'); await gm.fill('#cp_ho_x', 'Venham ao castelo antes da lua cheia.');
  if (IMG) { await gm.setInputFiles('#cp_ho_f', IMG); await gm.waitForTimeout(800); }
  await gm.click('text=Mostrar aos jogadores'); await gm.waitForTimeout(800);
  await gm.fill('#cp_ho_t', 'Pista secreta'); await gm.click('text=Guardar escondido'); await gm.waitForTimeout(800);
  console.log('docs no banco:', await gm.evaluate(c => [...window.__mockStore.entries()].filter(([k]) => k.startsWith(`campanhas/${c}/documentos/`)).map(([, v]) => v.titulo + (v.visivel ? '+' : '-') + (v.img ? ' img ' + v.img.length : '')), code));
  console.log('botão do jogador:', await pl.evaluate(() => { const b = document.querySelector('#campBanner .ho-btn'); return b && b.style.display !== 'none' && b.innerText; }));
  await pl.click('#campBanner .ho-btn'); await pl.waitForTimeout(300);
  console.log('jogador vê:', await pl.evaluate(() => [...document.querySelectorAll('#ho_modal .ho-item b')].map(e => e.textContent)));
  await pl.screenshot({ path: '/tmp/docs_pl.png' }); await pl.evaluate(() => hoClose());
  await gm.evaluate(() => { const b = [...document.querySelectorAll('#ho_gm button')].find(x => x.textContent === 'Mostrar'); b.click(); }); await gm.waitForTimeout(800);
  console.log('depois de mostrar a pista:', await pl.evaluate(() => document.querySelector('#campBanner .ho-btn').innerText));
  await gm.evaluate(() => document.getElementById('ho_gm').scrollIntoView()); await gm.screenshot({ path: '/tmp/docs_gm.png' });
  await gm.evaluate(c => mpOpen(c), code); await gm.waitForTimeout(800);
  const pre = await gm.$$('[onclick^="mpPreset"]'); if (pre.length) { await pre[0].click(); await gm.waitForTimeout(800); }
  await pl.evaluate(c => mpOpen(c), code); await pl.waitForTimeout(1200);
  console.log("botão no mapa:", await pl.evaluate(() => !!document.querySelector("#mp2_bar .ho-btn") || document.getElementById("mp2_bar").innerHTML.slice(0,200)));
  console.log(`\nERROS (${errs.length}):`); errs.forEach(e => console.log(' ', e));
  await b.close();
})();
