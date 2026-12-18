// Itens mágicos: adicionar pelo menu Regras, sintonia (máx. 3) e cargas na ficha.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); await p.addInitScript({ path: require('path').join(__dirname, 'ragnar-salvo.js') });
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL); await p.waitForTimeout(1200); await p.click('#lg_local'); await p.waitForTimeout(400);
await p.evaluate(()=>goto('rmagic')); await p.waitForTimeout(1500);
const n = await p.evaluate(()=>{ const L=RG.data.itens.itens; const idx=L.map((x,i)=>[x,i]).filter(([x])=>x.at).slice(0,4).map(([,i])=>i); idx.forEach(i=>mgAdd(i)); mgAdd(L.findIndex(x=>!x.at)); return S.magic.length; });
console.log('itens na ficha:', n);
await p.evaluate(()=>{ openChar(); setMode('use'); }); await p.waitForTimeout(500);
for (let k=0;k<4;k++) await p.evaluate(k=>mgSint(k),k);
console.log('em sintonia:', await p.evaluate(()=>S.magic.filter(x=>x.s).length), await p.evaluate(()=>document.querySelector('#s_inv .mg-h').innerText));
await p.evaluate(()=>document.querySelector('#s_inv .mg-box').scrollIntoView()); await p.screenshot({path:'/tmp/magicos.png'});
console.log(`\nERROS (${errs.length}):`); errs.forEach(e=>console.log(' ',e)); await b.close(); })();
