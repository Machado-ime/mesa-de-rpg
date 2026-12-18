// Roda o axe-core (WCAG 2 A/AA) em cada tela. Uso: node testes/acessibilidade.js [url] [caminho/axe.min.js]
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';
const AXE = process.argv[3] || require.resolve('axe-core/axe.min.js'); // npm i axe-core
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  await p.goto(URL); await p.waitForTimeout(1200);
  const run = async (name) => { await p.addScriptTag({ path: AXE });
    const r = await p.evaluate(async () => { const res = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] });
      return res.violations.map(v => ({ id: v.id, imp: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 3).map(x => x.target.join(' ') + (x.any[0] ? ' :: ' + x.any[0].message.slice(0, 90) : '')) })); });
    console.log(`\n== ${name}: ${r.length} regras violadas`); r.forEach(v => { console.log(` - ${v.id} (${v.imp}) ×${v.n}`); v.ex.forEach(e => console.log('     ' + e)); }); return r; };
  await run('login');
  await p.click('#lg_local'); await p.waitForTimeout(400);
  for (const s of ['menu', 'spells', 'items', 'books', 'rclasses', 'rmagic', 'bestiary', 'sheet-use', 'sheet-edit']) {
    await p.evaluate(s => { if (s.startsWith('sheet')) { openChar(); setMode(s.slice(6)); } else goto(s); }, s); await p.waitForTimeout(900); await run(s); }
  await p.evaluate(() => { goto('chars'); wzCreate(); }); await p.waitForTimeout(400);
  for (let i = 0; i < 8; i++) { await p.evaluate(i => wzGo(i), i); await p.waitForTimeout(150); await run('criação passo ' + (i + 1)); }
  await p.evaluate(() => { wzClose(); openChar(); openLevelUp(); }); await p.waitForTimeout(300); await run('subir de nível');
  await p.evaluate(() => { wzClose(); goto('bestiary'); }); await p.waitForTimeout(900); await p.evaluate(() => bsOpen(BS.data.itens[0].id)); await p.waitForTimeout(300); await run('ficha de monstro');
  await b.close();
})();
