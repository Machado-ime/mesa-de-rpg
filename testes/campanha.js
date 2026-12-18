// Mestre e jogador numa campanha com banco simulado (testes/mock-claude.js):
// cria campanha, jogador entra, mapa com preset, tokens, NPC, rolagens e iniciativa.
// Uso: node testes/campanha.js [url]
const { chromium } = require('playwright');
const path = require('path');
const URL = process.argv[2] || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript({ path: path.join(__dirname, 'mock-claude.js') });
  await ctx.addInitScript({ path: path.join(__dirname, 'ragnar-salvo.js') });
  const errs = []; const watch = (p, who) => { p.on('pageerror', e => errs.push(`[${who}] ${e.message}`)); p.on('console', m => { if (m.type() === 'error') errs.push(`[${who}] console: ${m.text()}`); }); };
  const login = async (who) => { const p = await ctx.newPage(); watch(p, who); await p.goto(URL + '?u=' + who); await p.waitForSelector('#lg_go:visible', { timeout: 15000 }); await p.click('#lg_go'); await p.waitForTimeout(600); return p; };
  const gm = await login('mestre');
  await gm.evaluate(() => goto('camp')); await gm.waitForTimeout(400);
  await gm.fill('#cp_newname', 'Teste da Mesa'); await gm.click('text=Criar campanha'); await gm.waitForTimeout(800);
  const code = await gm.evaluate(() => [...window.__mockStore.keys()].find(k => /^campanhas\/[A-Z0-9]{6}$/.test(k)).split('/')[1]);
  console.log('código', code);
  const pl = await login('jogador');
  await pl.evaluate(() => goto('camp')); await pl.waitForTimeout(400);
  await pl.fill('#cp_code', code); await pl.evaluate(() => campJoin()); await pl.waitForTimeout(900);
  console.log('jogador na campanha:', await pl.evaluate(() => S.camp && S.camp.id));
  await gm.waitForTimeout(500);
  console.log('mestre vê fichas:', await gm.evaluate(() => [...window.__mockStore.keys()].filter(k => k.includes('/fichas/')).length));
  // mapa
  await gm.evaluate(c => mpOpen(c), code); await gm.waitForTimeout(800);
  const pre = await gm.$$('[onclick^="mpPreset"]'); if (pre.length) { await pre[0].click(); await gm.waitForTimeout(800); }
  console.log('mapa:', await gm.evaluate(c => JSON.stringify(window.__mockStore.get(`campanhas/${c}/mapa/atual`) || null).slice(0, 120), code));
  await pl.evaluate(c => mpOpen(c), code); await pl.waitForTimeout(1000);
  const place = await pl.$$('[onclick^="mpPlace"]'); if (place.length) { await place[0].click(); await pl.waitForTimeout(800); }
  console.log('tokens:', await gm.evaluate(c => [...window.__mockStore.keys()].filter(k => k.startsWith(`campanhas/${c}/tokens/`)).length, code));
  // ferramentas do mapa: névoa, área de magia e régua
  await gm.evaluate(() => mpZoom(0)); await gm.waitForTimeout(300);
  await gm.evaluate(() => mp2FogOn(true)); await gm.waitForTimeout(300);
  const box = await gm.$eval('#mp_stage', e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const at = (cx, cy, d) => ({ x: box.x + (cx + .5) * box.w / d.cols, y: box.y + (cy + .5) * box.h / d.rows });
  const d = await gm.evaluate(() => ({ cols: MP.map.cols, rows: MP.map.rows })); await gm.evaluate(() => document.getElementById('mp_view').scrollIntoView());
  await gm.evaluate(() => T_fog()); let a = at(1, 1, d), z = at(8, 6, d);
  await gm.mouse.move(a.x, a.y); await gm.mouse.down(); await gm.mouse.move(z.x, z.y, { steps: 5 }); await gm.mouse.up(); await gm.waitForTimeout(300);
  await gm.evaluate(() => mp2Tool('area')); a = at(4, 3, d); await gm.mouse.move(a.x, a.y); await gm.mouse.down(); await gm.mouse.up(); await gm.waitForTimeout(300);
  await gm.evaluate(() => { mp2Set('areaTipo', 'cone'); mp2Tool('area'); mp2Tool('area'); }); a = at(10, 10, d); z = at(14, 10, d);
  await gm.mouse.move(a.x, a.y); await gm.mouse.down(); await gm.mouse.move(z.x, z.y, { steps: 4 }); await gm.mouse.up(); await gm.waitForTimeout(300);
  // marcadores: um público e um secreto do mestre
  await gm.evaluate(() => { MP2.pinTxt = 'Armadilha'; MP2.pinSecret = true; mp2Tool('pin'); }); a = at(5, 5, d); await gm.mouse.click(a.x, a.y); await gm.waitForTimeout(300);
  await gm.evaluate(() => { MP2.pinTxt = 'Porta'; MP2.pinSecret = false; }); a = at(4, 4, d); await gm.mouse.click(a.x, a.y); await gm.waitForTimeout(300); a = at(15, 12, d); await gm.evaluate(() => { MP2.pinTxt = 'Escondido'; }); await gm.mouse.click(a.x, a.y); await gm.waitForTimeout(300); await gm.evaluate(() => mp2Tool('pin'));
  await gm.evaluate(() => mp2Tool('ruler')); a = at(2, 2, d); z = at(7, 4, d);
  await gm.mouse.move(a.x, a.y); await gm.mouse.down(); await gm.mouse.move(z.x, z.y, { steps: 4 }); await gm.mouse.up(); await gm.waitForTimeout(300);
  console.log('névoa/áreas:', await gm.evaluate(c => { const f = window.__mockStore.get(`campanhas/${c}/mapa/neblina`); return JSON.stringify({ on: f && f.on, areas: [...window.__mockStore.keys()].filter(k => k.includes('/areas/')).length }); }, code));
  await pl.waitForTimeout(600);
  await pl.evaluate(() => { mpZoom(0); document.getElementById('mp_view').scrollIntoView(); }); await pl.waitForTimeout(400); await pl.screenshot({ path: '/tmp/camp_pl_fog.png' });
  console.log('marcadores mestre/jogador:', await gm.evaluate(() => document.querySelectorAll('#mp_stage .mp-pin').length), await pl.evaluate(() => [...document.querySelectorAll('#mp_stage .mp-pin')].map(e => e.innerText).join(',')));
  console.log('jogador vê névoa:', await pl.evaluate(() => !!(MP2.fog && MP2.fog.on) + ' áreas ' + Object.keys(MP2.areas).length));
  await gm.screenshot({ path: '/tmp/camp_gm_map.png' }); await pl.screenshot({ path: '/tmp/camp_pl_map.png' });
  // rolagem do jogador aparece para o mestre
  await pl.evaluate(() => { openChar(); setMode('use'); }); await pl.waitForTimeout(400);
  await pl.evaluate(() => window.rlFree && rlFree('1d20+5', 'Teste do jogador')); await pl.waitForTimeout(800);
  console.log('registro:', await gm.evaluate(c => [...window.__mockStore.keys()].filter(k => k.includes(c) && /rol|log|feed/i.test(k)).length, code));
  // bestiário → mapa e iniciativa da campanha
  await gm.evaluate(() => { localStorage.setItem('mesa-encontro', JSON.stringify({ party: [3, 3, 3, 3], list: [{ id: '2024-goblin-warrior', q: 3 }], hp: {} })); BS.enc = JSON.parse(localStorage.getItem('mesa-encontro')); goto('bestiary'); });
  await gm.waitForTimeout(1500); await gm.evaluate(() => bsToMap()); await gm.waitForTimeout(800); await gm.evaluate(() => bsToIni()); await gm.waitForTimeout(600);
  console.log('monstros no mapa:', await gm.evaluate(c => [...window.__mockStore.entries()].filter(([k, v]) => k.startsWith(`campanhas/${c}/tokens/`) && v.hpMax).length, code),
    'iniciativa:', await gm.evaluate(c => [...window.__mockStore.keys()].filter(k => k.startsWith(`campanhas/${c}/iniciativa/`)).length, code));
  // XP do encontro: mestre dá, jogador soma na ficha
  await pl.evaluate(() => { openChar(); setMode('use'); }); await pl.waitForTimeout(300);
  const xp0 = await pl.evaluate(() => +S.xp || 0);
  await gm.evaluate(() => bsXP()); await gm.waitForTimeout(200); await gm.click('#dlg_ok'); await gm.waitForTimeout(800);
  console.log('aviso de XP:', await pl.evaluate(() => { const e = document.getElementById('xp_offer'); return e && e.innerText.split('\n')[0]; }));
  await pl.click('#xp_offer button.primary'); await pl.waitForTimeout(300);
  console.log('XP do jogador:', xp0, '→', await pl.evaluate(() => +S.xp), 'aviso some:', await pl.evaluate(() => !document.getElementById('xp_offer')));
  await gm.evaluate(c => mpOpen(c), code); await gm.waitForTimeout(900);
  await gm.evaluate(() => { const id = Object.keys(MP.tok).find(k => MP.tok[k].hpMax); mpSel(id); }); await gm.waitForTimeout(200);
  await gm.fill('#mp2_hp', '4'); await gm.click('text=Dano'); await gm.waitForTimeout(300);
  console.log('PV depois do dano:', await gm.evaluate(() => { const t = MP.tok[MP.sel]; return t.hp + '/' + t.hpMax; }));
  // condição marcada na ficha do jogador vai para o token dele
  await pl.evaluate(() => { openChar(); setMode('use'); }); await pl.waitForTimeout(300);
  await pl.evaluate(() => { cxToggle('envenenado'); S.conc = 'Bênção'; save(); }); await pl.waitForTimeout(1200);
  console.log('token do jogador:', await gm.evaluate(c => { const e = [...window.__mockStore.entries()].find(([k]) => k.startsWith(`campanhas/${c}/tokens/`) && k.includes('~')); return e ? JSON.stringify(e[1].cond || []) : 'sem token'; }, code));
  await pl.evaluate(() => { cxToggle('envenenado'); S.conc = null; save(); }); await pl.waitForTimeout(1200);
  console.log('depois de tirar:', await gm.evaluate(c => { const e = [...window.__mockStore.entries()].find(([k]) => k.startsWith(`campanhas/${c}/tokens/`) && k.includes('~')); return e ? JSON.stringify(e[1].cond || []) : 'sem token'; }, code));
  // condições no token: mestre marca, jogador vê
  await gm.selectOption('select[aria-label="Adicionar condição"]', 'caido'); await gm.waitForTimeout(300);
  await gm.selectOption('select[aria-label="Adicionar condição"]', 'envenenado'); await gm.waitForTimeout(500);
  await pl.evaluate(c => mpOpen(c), code); await pl.waitForTimeout(1000);
  console.log('condições no token:', await pl.evaluate(() => { const t = Object.values(MP.tok).find(x => x.cond && x.cond.length); const el = t && document.querySelector('#mp_stage .tcnd'); return t ? t.cond.join(',') + ' badge ' + !!el : 'nenhuma'; }));
  // condição com duração: some quando a rodada indicada começa
  await gm.evaluate(() => rlStart()); await gm.waitForTimeout(500);
  await gm.evaluate(() => { MP2.condDur = 1; }); await gm.evaluate(() => mpAfterApply()); await gm.waitForTimeout(200);
  await gm.evaluate(() => mp2Cond('atordoado', true)); await gm.waitForTimeout(400);
  const ate = await gm.evaluate(() => JSON.stringify(MP.tok[MP.sel].condAte || {}));
  for (let k = 0; k < 6; k++) { await gm.evaluate(() => rlNext()); await gm.waitForTimeout(300); }
  await gm.waitForTimeout(600);
  console.log('condição com duração:', ate, '→ depois da rodada:', await gm.evaluate(() => (MP.tok[MP.sel].cond || []).join(',')));
  { const el = await gm.$('#mp_stage .tcnd'); if (el) { const tk = await el.evaluateHandle(e => e.parentElement); await tk.scrollIntoViewIfNeeded(); await gm.evaluate(() => window.scrollBy(0, -120)); const bb = await tk.boundingBox(); await gm.screenshot({ path: '/tmp/camp_cond.png', clip: { x: bb.x - 60, y: bb.y - 30, width: bb.width + 220, height: bb.height + 70 } }); } }
  await gm.evaluate(() => { mpZoom(0); document.getElementById('mp_view').scrollIntoView(); }); await gm.waitForTimeout(300); await gm.screenshot({ path: '/tmp/camp_gm_hp.png' });
  console.log('\nERROS (' + errs.length + '):'); [...new Set(errs)].forEach(e => console.log(' - ' + e));
  await b.close();
})();
