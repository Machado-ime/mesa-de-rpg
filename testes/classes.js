// Cria um personagem de cada classe (regras 2014 e 2024), sobe do 1º ao 20º nível
// e procura erros de JavaScript e textos quebrados (NaN, undefined, [object Object]).
// Uso: node testes/classes.js [url]
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; let ctx = '';
  p.on('pageerror', e => errs.push(`[${ctx}] ${e.message}`));
  p.on('dialog', d => d.dismiss());
  await p.goto(URL); await p.waitForTimeout(1200); await p.click('#lg_local'); await p.waitForTimeout(400);
  const classes = await p.evaluate(() => ['paladino', ...Object.keys(window.CE_CLASSES || {})]);
  const bad = () => p.evaluate(() => { const t = document.querySelector('main').innerText + (document.querySelector('#wzModal')?.innerText || '');
    const m = t.match(/.{0,40}(NaN|undefined|\[object Object\]|null PV|Infinity).{0,40}/g); return m ? [...new Set(m)].slice(0, 4) : null; });
  for (const rules of ['2014', '2024']) for (const k of [...new Set(classes)]) {
    ctx = `${k} ${rules} criar`;
    await p.evaluate(([k, r]) => { goto('chars'); wzCreate(); wzRules(r); if (window.ceWzClass) ceWzClass(k); WZ.d.name = 'Teste ' + k; }, [k, rules]);
    for (let s = 0; s < 8; s++) { ctx = `${k} ${rules} passo ${s}`; await p.evaluate(s => wzGo(s), s); const x = await bad(); if (x) errs.push(`[${ctx}] texto: ${x.join(' | ')}`); }
    await p.evaluate(() => wzFinish()); await p.waitForTimeout(100);
    const info = await p.evaluate(() => ({ cls: S.cls || 'paladino', rules: S.rules }));
    if (info.cls !== k) errs.push(`[${k} ${rules}] classe salva como ${info.cls}`);
    for (let L = 2; L <= 20; L++) {
      ctx = `${k} ${rules} nível ${L}`;
      const r = await p.evaluate(() => { openLevelUp(); let bl = (window.lvBlocking ? lvBlocking() : []);
        if (bl.length && WZ.asiL) { WZ.asiL = { mode: 'feat', feat: 'Talento teste', a: 'for', b: 'con', note: '' }; wzRender(); bl = lvBlocking(); }
        const txt = document.querySelector('#wzModal')?.innerText || ''; const m = txt.match(/.{0,40}(NaN|undefined|\[object Object\]).{0,40}/);
        lvConfirm(); return { lvl: LEVEL, bl, m: m && m[0] }; });
      if (r.m) errs.push(`[${ctx}] modal: ${r.m}`);
      if (r.lvl !== L) { errs.push(`[${ctx}] não subiu (nível ${r.lvl}); bloqueios: ${r.bl.join('; ')}`); break; }
    }
    for (const mode of ['use', 'edit']) { ctx = `${k} ${rules} ficha ${mode} 20`; await p.evaluate(m => setMode(m), mode); const x = await bad(); if (x) errs.push(`[${ctx}] texto: ${x.join(' | ')}`); }
    const hp = await p.evaluate(() => hpMax()); if (!(hp > 0)) errs.push(`[${k} ${rules}] PV máx ${hp}`);
    console.log(`${k} ${rules}: ok até ${await p.evaluate(() => LEVEL)}, PV ${hp}`);
  }
  console.log('\nERROS (' + errs.length + '):'); [...new Set(errs)].slice(0, 80).forEach(e => console.log(' - ' + e));
  await b.close();
})();
