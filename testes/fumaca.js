// Teste de fumaça: abre a Mesa, entra no modo local, visita cada tela e clica nos botões visíveis,
// registrando erros de JavaScript. Uso: node testes/fumaca.js [url]  (sirva site/ por HTTP antes)
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';
const SKIP = /limpar|sair|excluir|apagar|remover|deletar|resetar|zerar|limpar|importar|vincular|adicionar pdf|baixar|pdf|exportar|backup|descanso longo|novo personagem|desfazer/i;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; let ctx = 'carregar';
  p.on('pageerror', e => errs.push(`[${ctx}] ${e.message}`));
  p.on('console', m => { if (m.type() === 'error') errs.push(`[${ctx}] console: ${m.text()}`); });
  p.on('dialog', d => d.dismiss());
  await p.goto(URL); await p.waitForTimeout(1500);
  ctx = 'login'; await p.click('#lg_local').catch(()=>{}); await p.waitForTimeout(500);
  const screens = await p.evaluate(() => [...new Set([...document.querySelectorAll('[onclick*="goto("]')].map(e => (e.getAttribute('onclick').match(/goto\('(\w+)'\)/)||[])[1]).filter(Boolean))]);
  ['camp','map','rclasses','rraces','rmagic','rfeats','bestiary'].forEach(x=>{ if(!screens.includes(x)) screens.push(x); });
  screens.push('sheet');
  for (const sc of screens) {
    ctx = sc;
    await p.evaluate(s => s === 'sheet' ? openChar() : goto(s), sc); await p.waitForTimeout(700);
    for (const mode of (sc === 'sheet' ? ['edit', 'use'] : [null])) {
      if (mode) { await p.evaluate(m => setMode(m), mode); ctx = sc + '/' + mode; }
      const n = await p.evaluate(() => [...document.querySelectorAll('main button')].filter(b => b.offsetParent).length);
      let clicked = 0;
      for (let i = 0; i < Math.min(n, 250); i++) {
        const info = await p.evaluate(i => { const el = [...document.querySelectorAll('main button')].filter(b => b.offsetParent)[i]; if (!el) return null; const r = el.getBoundingClientRect(); return { t: (el.innerText || el.title || '').trim().slice(0, 40), vis: r.width > 0 && r.height > 0 && !el.disabled, oc: el.getAttribute('onclick') || '' }; }, i);
        if (!info || !info.vis || SKIP.test(info.t) || /goto|logout|openChar|switchChar/.test(info.oc)) continue;
        const before = errs.length; ctx = `${sc}${mode ? '/' + mode : ''} btn "${info.t}"`;
        await p.evaluate(i => [...document.querySelectorAll('main button')].filter(b => b.offsetParent)[i].click(), i).catch(e => errs.push(`[${ctx}] click: ${e.message}`));
        clicked++; await p.waitForTimeout(60);
        // fecha modais abertos
        await p.keyboard.press('Escape');
        const scr = await p.evaluate(() => UI.screen);
        if (scr !== sc) { await p.evaluate(s => s === 'sheet' ? openChar() : goto(s), sc); if (mode) await p.evaluate(m => setMode(m), mode); }
      }
      console.log(`${sc}${mode ? '/' + mode : ''}: ${clicked} botões clicados`); if (!clicked) console.log('  telas visíveis:', await p.evaluate(() => UI.screen + ' ' + [...document.querySelectorAll('main > section')].filter(e => !e.classList.contains('hide')).map(e => e.id).join(',') + ' botoes=' + [...document.querySelectorAll('main button')].filter(b => b.offsetParent).length));
    }
  }
  // celular
  await p.setViewportSize({ width: 390, height: 844 });
  for (const sc of screens) { ctx = 'mobile ' + sc; await p.evaluate(s => s === 'sheet' ? openChar() : goto(s), sc); await p.waitForTimeout(300);
    const ov = await p.evaluate(() => document.documentElement.scrollWidth); if (ov > 400) errs.push(`[${ctx}] rolagem horizontal: largura ${ov}px`); }
  console.log('\nERROS (' + errs.length + '):'); [...new Set(errs)].forEach(e => console.log(' - ' + e));
  await b.close();
})();
