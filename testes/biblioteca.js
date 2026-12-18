// Biblioteca: busca geral, seções próprias (antecedentes, Black Flag) e atalhos para as outras telas.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL); await p.waitForTimeout(1200); await p.click('#lg_local'); await p.waitForTimeout(400);
await p.click('#mc_biblio'); await p.waitForTimeout(1500);
console.log('contagens:', await p.evaluate(()=>[...document.querySelectorAll('#bbScreen .bb-card')].map(c=>c.querySelector('.t').innerText.replace(/^\S+\s/,'')+'='+c.querySelector('.c').innerText).join(', ')));
await p.screenshot({path:'/tmp/bib1.png'});
for (const q of ['dragão','fireball','acolyte','bag of']) { await p.fill('#bb_q', q); await p.waitForTimeout(1500);
  console.log(q, '→', await p.evaluate(()=>[...document.querySelectorAll('#bb_res .bb-h')].map(h=>h.innerText).join(' | '))); }
await p.fill('#bb_q','dragão vermelho'); await p.waitForTimeout(1200); await p.screenshot({path:'/tmp/bib2.png'});
await p.click('#bb_res .bb-row summary >> nth=0'); await p.click('#bb_res .bb-row button >> nth=0'); await p.waitForTimeout(1500);
console.log('abriu:', await p.evaluate(()=>UI.screen+' '+(window.BS?BS.q:'')), await p.evaluate(()=>document.querySelectorAll('#bs_body .bs-row').length));
await p.click('#mc_biblio').catch(async()=>{ await p.evaluate(()=>goto('menu')); await p.click('#mc_biblio'); }); await p.waitForTimeout(800);
await p.evaluate(()=>bbGo('antecedentes')); await p.waitForTimeout(1000);
console.log('antecedentes:', await p.evaluate(()=>document.querySelectorAll('#bb_res .bb-row').length));
await p.evaluate(()=>bbGo('blackflag')); await p.waitForTimeout(1000);
console.log('black flag:', await p.evaluate(()=>document.querySelectorAll('#bb_res .bb-row').length)); await p.click('#bb_res .bb-row summary >> nth=0'); await p.screenshot({path:'/tmp/bib3.png'});
await p.evaluate(()=>{ goto('menu'); }); await p.waitForTimeout(300); await p.click('#mc_biblio'); await p.waitForTimeout(500);
await p.fill('#bb_q','fireball'); await p.waitForTimeout(1200); const btn = await p.$$('#bb_res .bb-row button'); await p.click('#bb_res .bb-row summary >> nth=0'); await btn[0].click(); await p.waitForTimeout(1000);
console.log('magia:', await p.evaluate(()=>UI.screen+' '+document.getElementById('sp_count').innerText));
console.log(`\nERROS (${errs.length}):`); errs.forEach(e=>console.log(' ',e)); await b.close(); })();
