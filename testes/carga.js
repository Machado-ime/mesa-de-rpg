const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8765/'); await p.waitForTimeout(1200); await p.click('#lg_local'); await p.waitForTimeout(400);
await p.evaluate(()=>{ openChar(); setMode('use'); }); await p.waitForTimeout(500);
console.log(await p.evaluate(()=>{ const c=document.querySelector('#s_inv .carga'); return c&&c.innerText; }), await p.evaluate(()=>JSON.stringify(cargaInfo())));
await p.evaluate(()=>{ document.querySelector('#s_inv').scrollIntoView(); }); await p.waitForTimeout(200);
await p.screenshot({path:'/tmp/carga.png'});
console.log('errs',errs); await b.close(); })();
