// Livros particulares: importa um pacote de teste, vê no bestiário e na busca da Biblioteca, recarrega e tira.
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs'); const os = require('os');
const URL = process.argv[2] || 'http://localhost:8765/';
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pt-')); const f=path.join(dir,'monstros.json');
fs.copyFileSync(path.join(__dirname,'dados','particular-teste.json'), f);
await p.goto(URL); await p.waitForTimeout(1200); await p.click('#lg_local'); await p.waitForTimeout(400);
await p.click('#mc_biblio'); await p.waitForTimeout(800); await p.evaluate(()=>bbGo('particular')); await p.waitForTimeout(600);
await p.setInputFiles('#pt_files', f); await p.waitForTimeout(1200);
console.log('painel:', await p.evaluate(()=>document.querySelector('.pt-list')?.innerText.replace(/\s+/g,' ')));
console.log('lista:', await p.evaluate(()=>document.querySelectorAll('#bb_res .bb-row').length));
await p.evaluate(()=>bbBack()); await p.waitForTimeout(300); await p.fill('#bb_q','lobo de vidro'); await p.waitForTimeout(1500);
console.log('busca:', await p.evaluate(()=>[...document.querySelectorAll('#bb_res .bb-h')].map(h=>h.innerText).join(' | ')));
await p.evaluate(()=>{ goto('bestiary'); }); await p.waitForTimeout(1500);
await p.evaluate(()=>{ BS.ed='part'; BS.q=''; bsPaint(); }); await p.waitForTimeout(300);
console.log('bestiário:', await p.evaluate(()=>[...document.querySelectorAll('.bs-row .n')].map(e=>e.innerText).join(', ')));
await p.click('.bs-row .n'); await p.waitForTimeout(200);
console.log('fonte:', await p.evaluate(()=>document.querySelector('.sb .src').innerText.slice(0,60)), '| usar como base:', await p.evaluate(()=>!!document.querySelector('.sb .acts button[title^="Cria"]')));
await p.reload(); await p.waitForTimeout(1200); await p.click('#lg_local'); await p.waitForTimeout(600);
console.log('depois de recarregar:', await p.evaluate(()=>PART.all('monstros').map(m=>m.n).join(',')));
await p.evaluate(()=>{ PART.pk={}; }); // limpa memória antes de apagar
await p.evaluate(()=>indexedDB.deleteDatabase('mesa-particular'));
console.log(`\nERROS (${errs.length}):`); errs.forEach(e=>console.log(' ',e)); await b.close(); })();
