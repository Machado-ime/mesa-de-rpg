// Livros particulares (depois do importador local de PDF): a importação de pacotes .json foi desligada;
// a Biblioteca mostra o botão do importador e oferece apagar pacotes antigos que ainda estejam no aparelho.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs=[]; const ok=(c,m)=>{ console.log((c?'✔ ':'✘ ')+m); if(!c) errs.push(m); };
p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(URL); await p.waitForTimeout(800);
// cria um pacote "antigo" no IndexedDB, como a versão anterior fazia (dados inventados)
await p.evaluate(()=>new Promise(r=>{ const q=indexedDB.open('mesa-particular',1); q.onupgradeneeded=()=>q.result.createObjectStore('pacotes');
  q.onsuccess=()=>{ const t=q.result.transaction('pacotes','readwrite'); t.objectStore('pacotes').put({meta:{sigla:'tst',fonte:'Livro de Teste'},kinds:{monstros:[{n:'Lobo de Vidro'}]}},'tst'); t.oncomplete=()=>{ q.result.close(); r(); }; }; }));
await p.reload(); await p.waitForTimeout(1200); await p.click('#lg_local'); await p.waitForTimeout(400);
await p.click('#mc_biblio'); await p.waitForTimeout(800); await p.evaluate(()=>bbGo('particular')); await p.waitForTimeout(800);
const txt=await p.evaluate(()=>document.getElementById('bb_body').innerText);
ok(/Importar texto de um PDF/.test(txt),'Biblioteca mostra o importador de PDF');
ok(!(await p.$('#pt_files')),'não há mais botão para importar .json');
ok(/1 pacote\(s\) antigo/.test(txt),'avisa do pacote antigo no aparelho');
ok((await p.evaluate(()=>PART.all('monstros').length))===0,'bestiário não recebe monstros de pacote antigo');
await p.click('text=Apagar pacotes antigos'); await p.waitForTimeout(200); await p.click('#dlg_ok'); await p.waitForTimeout(800);
ok((await p.evaluate(()=>indexedDB.databases().then(l=>l.some(d=>d.name==='mesa-particular'))))===false,'apagou o banco antigo');
console.log(`\nERROS (${errs.length}):`); errs.forEach(e=>console.log(' ',e)); await b.close(); })();
