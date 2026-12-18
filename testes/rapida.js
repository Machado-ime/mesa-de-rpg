// Criação rápida: as 12 classes nas regras 2014 e 2024, níveis 1, 5 e 12, sem pendências na ficha.
// Uso: node testes/rapida.js [url]
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto((process.argv[2] || 'http://localhost:8765/')); await p.waitForTimeout(1200); await p.click('#lg_local'); await p.waitForTimeout(400);
await p.evaluate(()=>goto('chars')); await p.waitForTimeout(300); await p.click('#qb_card'); await p.waitForTimeout(300); 
const cls = await p.evaluate(()=>[...document.querySelectorAll('.qb .cls button')].length); console.log('classes no seletor', cls);
for (const rules of ['2014','2024']) for (const k of ['paladino','barbaro','bardo','bruxo','clerigo','druida','feiticeiro','guerreiro','ladino','mago','monge','patrulheiro']) for (const L of [1,5,12]) {
  await p.evaluate(([k,r,L])=>{ goto('chars'); qbOpen(); QB.cls=k; QB.rules=r; QB.level=L; qbCreate(); },[k,rules,L]); await p.waitForTimeout(150);
  const r = await p.evaluate(()=>{ setMode('edit'); const w=(typeof warnings==='function'?warnings():[]); return {n:S.name, cls:S.cls||'paladino', L:LEVEL, hp:hpMax(), sk:(S.clsSkills||[]).length, sp:(S.clsSpells||[]).length+'/'+(S.prepared||[]).length, w:w.slice(0,4)}; });
  if (r.w.length || r.L !== L || !(r.hp > 0)) errs.push(rules + ' ' + k + ' ' + L + ': ' + JSON.stringify(r));
}
console.log('\nERROS (' + errs.length + '):'); errs.forEach(e => console.log(' - ' + e)); await b.close(); })();
