// Conformidade (sem navegador): mapas de seções só com títulos e páginas, e nenhum trecho
// longo de livro licenciado nos dados de magias do Livro do Jogador.
// Uso: node testes/conformidade.js
const fs = require('fs'); const path = require('path');
const raiz = path.join(__dirname, '..'); const erros = [];
const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) erros.push(m); };
// 1) mapas
const CAMPOS = new Set(['id','tipo','titulo','pIni','pFim','classe','nivel','pai','aliases']);
const dirM = path.join(raiz, 'site', 'mapas');
const idx = JSON.parse(fs.readFileSync(path.join(dirM, 'indice.json'), 'utf8'));
for (const e of idx.mapas) {
  const m = JSON.parse(fs.readFileSync(path.join(dirM, e.arquivo), 'utf8')); const prob = [];
  if (!Array.isArray(m.secoes)) prob.push('sem secoes');
  for (const s of m.secoes || []) {
    for (const k of Object.keys(s)) if (!CAMPOS.has(k)) prob.push(`${s.id}: campo ${k}`);
    for (const t of [s.id, s.tipo, s.titulo, s.classe, s.pai, ...(s.aliases || [])]) if (t != null && (typeof t !== 'string' || t.length > 80)) prob.push(`${s.id}: texto longo`);
    if (!(s.pIni > 0) || !(s.pFim >= s.pIni)) prob.push(`${s.id}: páginas`);
  }
  for (const k of ['aviso','titulo']) if (typeof m[k] === 'string' && m[k].length > 120) prob.push('cabeçalho longo');
  ok(!prob.length, `mapa ${e.arquivo}: só títulos e páginas${prob.length ? ' → ' + prob.slice(0, 5).join('; ') : ''}`);
}
// 2) componentes materiais e tempos de reação sem texto do livro
const nucleo = fs.readFileSync(path.join(raiz, 'site', 'js', '03-nucleo.js'), 'utf8');
const longos = (nucleo.match(/"(?:V, )?(?:S, )?M \(([^"]*)\)"/g) || []).filter(x => !/^"(?:V, )?(?:S, )?M \([\d.]+ po(?: por Dado de Vida| cada)?(?:, consumido)?\)"$/.test(x));
ok(longos.length === 0, `componentes materiais só com custo${longos.length ? ' → ' + longos.slice(0, 3).join(' | ') : ''}`);
ok(!/"1 reação, /.test(nucleo), 'tempo de reação sem o gatilho do livro');
const resumos = JSON.parse(fs.readFileSync(path.join(raiz, 'regras', 'resumos-pt', 'phb', 'json', 'magias.json'), 'utf8'));
ok(resumos.itens.every(x => !/M \((?![\d.]+ po)/.test(x.componentes || '')), 'resumos-pt/phb sem descrição de componente');
console.log(`\nERROS (${erros.length}):`); erros.forEach(e => console.log('  ' + e));
process.exitCode = erros.length ? 1 : 0;
