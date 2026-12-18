// Importador local de PDF: gera um "livro" FALSO (texto inventado aqui, nada de livro real) em duas colunas,
// com cabeçalho repetido, caixa lateral e tabela; importa na Mesa e confere:
// ordem das colunas, recorte da seção, mapa de seções, texto na ficha, notas, separação por pessoa,
// guarda do banco, nenhuma requisição para fora do site, política de segurança e o botão de apagar.
// Uso: node testes/importador.js [url]
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs'); const os = require('os'); const { execFileSync } = require('child_process');
const URL = process.argv[2] || 'http://localhost:8765/';
const errs = []; const falhas = [];
const ok = (cond, msg) => { console.log((cond ? '✔ ' : '✘ ') + msg); if (!cond) falhas.push(msg); };

// texto inventado para o teste (homebrew)
const P1 = 'Uma vez por turno você sente a presença de lanternas acesas, sinos de bronze e criaturas feitas de neblina num raio de doze passos.';
const P2 = 'O efeito dura até o fim do seu próximo turno e pode ser usado um número de vezes igual a três mais o seu bônus de humor fictício.';
const P3 = 'Quando a coluna da direita começa, este parágrafo deve aparecer depois de todo o texto da coluna da esquerda.';
const P4 = 'Você guarda uma reserva de faíscas de cura igual a cinco vezes o seu nível. Gastar uma faísca acende uma vela que nunca apaga.';
const livroHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
 @page{size:A4;margin:18mm 14mm}
 body{font:11pt Georgia,serif}
 .hdr{font-size:8pt;text-align:center;color:#555}
 .cols{column-count:2;column-gap:12mm}
 h1{font-size:22pt;column-span:all;margin:4mm 0}
 h2{font-size:15pt;margin:3mm 0 1mm}
 .box{border:1px solid #333;padding:2mm;background:#eee;font-size:9pt}
 table{border-collapse:collapse;font-size:9pt} td,th{border:1px solid #999;padding:1mm 2mm}
 .pg{page-break-after:always}
</style></head><body>
<div class="pg"><div class="hdr">LIVRO DE TESTE DA MESA</div><h1>Capítulo de Teste</h1><div class="cols">
 <h2>Sentido Divino</h2><p>${P1}</p><p>${P2}</p>
 <div class="box"><b>Nota lateral.</b> Esta caixa lateral é uma dica de mesa e fica no meio da coluna.</div>
 <p style="break-before:column">${P3}</p>
 <h2>Cura pelas Mãos</h2><p>${P4}</p>
 <table><tr><th>Nível</th><th>Faíscas</th></tr><tr><td>1</td><td>5</td></tr><tr><td>2</td><td>10</td></tr></table>
</div><div class="hdr">1</div></div>
<div class="pg"><div class="hdr">LIVRO DE TESTE DA MESA</div><h1>Outro Capítulo</h1><div class="cols"><h2>Lanterna Teimosa</h2><p>Uma lanterna que só apaga quando alguém conta uma piada ruim em voz alta.</p></div><div class="hdr">2</div></div>
<div class="pg"><div class="hdr">LIVRO DE TESTE DA MESA</div><h1>Terceiro Capítulo</h1><p>Página extra para o cabeçalho repetir em mais de três páginas.</p><div class="hdr">3</div></div>
<div><div class="hdr">LIVRO DE TESTE DA MESA</div><h1>Quarto Capítulo</h1><p>Mais uma página de teste.</p><div class="hdr">4</div></div>
</body></html>`;
const mapaTeste = { formato: 1, livro: 'x:livro-de-teste', titulo: 'Livro de Teste', deslocamento: 0, paginasNoPdf: 4,
  secoes: [ { id: 'car:lanterna', tipo: 'caracteristica', titulo: 'Lanterna Teimosa', pIni: 2, pFim: 2, nivel: 3 },
            { id: 'car:inexistente', tipo: 'caracteristica', titulo: 'Título Que Não Existe', pIni: 3, pFim: 3 } ] };

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'imp-'));
  const pdf = path.join(dir, 'livro-de-teste.pdf');
  const b = await chromium.launch();
  { const g = await b.newPage(); await g.setContent(livroHtml); await g.pdf({ path: pdf, format: 'A4' }); await g.close(); }
  let pdfSenha = null;
  try { pdfSenha = path.join(dir, 'com-senha.pdf');
    execFileSync('python3', ['-I', '-c', 'import sys,pypdf;r=pypdf.PdfReader(sys.argv[1]);w=pypdf.PdfWriter();[w.add_page(p) for p in r.pages];w.encrypt("dado20");w.write(sys.argv[2])', pdf, pdfSenha]);
  } catch (e) { pdfSenha = null; }

  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript({ path: path.join(__dirname, 'ragnar-salvo.js') });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Content Security Policy|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const fora = []; const base = new globalThis.URL(URL);
  p.on('request', r => { const u = new globalThis.URL(r.url()); if (u.host !== base.host && u.protocol.startsWith('http')) fora.push(r.url()); });
  await p.route('**/mapas/indice.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ formato: 1, mapas: [{ livro: 'x:livro-de-teste', arquivo: 'teste.json' }] }) }));
  await p.route('**/mapas/teste.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(mapaTeste) }));

  await p.goto(URL); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => !!window.MESA_CSP), 'política de segurança ligada no site próprio');
  await p.click('#lg_local'); await p.waitForTimeout(500);

  // importar
  await p.evaluate(() => MESA_PDF.abrir('outro')); await p.fill('#imp_outro', 'Livro de Teste');
  ok(await p.evaluate(() => document.getElementById('imp_file').disabled), 'só importa depois de declarar que o PDF é seu');
  await p.check('#imp_decl');
  await p.setInputFiles('#imp_file', pdf);
  await p.waitForFunction(() => /páginas lidas|Não consegui/.test(document.getElementById('imp_msg').textContent), null, { timeout: 30000 });
  const msg = await p.textContent('#imp_msg'); console.log('   ', msg);
  ok(/4 páginas lidas/.test(msg), 'importou as 4 páginas');
  ok(/1 de 2 seções do mapa/.test(msg), 'mapa: achou a seção que existe e não inventou a outra');
  ok(/duas colunas/.test(msg), 'percebeu as páginas em duas colunas');

  const t = await p.evaluate(() => MESA_PDF.texto('Sentido Divino'));
  const corpo = t ? t.paras.map(x => x[1]).join(' \n') : '';
  ok(!!t && corpo.includes('lanternas acesas') && corpo.includes('bônus de humor'), 'recortou a seção pelo título');
  ok(corpo.indexOf('bônus de humor') < corpo.indexOf('coluna da direita'), 'leu a coluna da esquerda antes da direita');
  ok(!/LIVRO DE TESTE DA MESA/.test(corpo), 'tirou o cabeçalho repetido');
  ok(!corpo.includes('faíscas de cura'), 'parou no título seguinte (Cura pelas Mãos)');
  const lan = await p.evaluate(() => MESA_PDF.texto('Lanterna Teimosa'));
  ok(lan && lan.de === 'mapa' && lan.pagina === 2, 'seção do mapa com livro e página');

  // gerar mapa: só títulos e páginas
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button[data-mapa]')]);
  const mp = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  ok(mp.secoes.some(x => x.titulo === 'Sentido Divino' && x.pIni === 1) && !JSON.stringify(mp).includes('lanternas acesas') && mp.secoes.every(x => x.titulo.length <= 80), 'mapa gerado tem títulos e páginas, sem texto');
  // ficha: tocar numa característica abre o texto do PDF local
  await p.evaluate(() => { MESA_PDF.fechar(); openChar(); setMode('use'); }); await p.waitForTimeout(800);
  const abriu = await p.evaluate(async () => { const d = [...document.querySelectorAll('#s_feats details.feat')].find(x => /^Sentido Divino/.test(x.querySelector('summary').textContent)); if (!d) return 'sem feat'; d.open = true;
    for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 100)); const tx = d.querySelector('.imp-feat')?.innerText || ''; if (/lanternas acesas/.test(tx)) return tx; } return d.querySelector('.imp-feat')?.innerText || 'vazio'; });
  ok(/lanternas acesas/.test(abriu) && /lido neste aparelho/.test(abriu), 'ficha mostra o texto do PDF local na característica');
  ok(!(await p.evaluate(() => JSON.stringify(S))).includes('lanternas acesas'), 'texto importado não entra no estado da ficha');

  // notas pessoais
  await p.evaluate(() => { const d = [...document.querySelectorAll('#s_feats details.feat')].find(x => /^Sentido Divino/.test(x.querySelector('summary').textContent)); const ta = d.querySelector('.imp-nota textarea'); ta.value = 'usar no chefe'; ta.dispatchEvent(new Event('input')); });
  await p.waitForTimeout(700);
  ok(await p.evaluate(() => MESA_PDF.nota('Sentido Divino')) === 'usar no chefe', 'nota pessoal salva no aparelho');

  // guarda do banco: um campo com trecho do livro é trocado antes de gravar
  const gravado = await p.evaluate(async (frase) => { let cap = null; const fake = { doc: () => ({ set: async d => { cap = d; }, update: async d => { cap = d; } }), collection: () => ({ doc: () => ({ set: async d => { cap = d; } }) }) };
    const db = MESA_PDF._embrulharDb(fake); await db.doc('data/users/x/ragnar').set({ notas: 'Minha anotação: ' + frase, nome: 'Ragnar', lista: [frase] }); return cap; }, P1);
  ok(gravado && !JSON.stringify(gravado).includes('lanternas acesas') && gravado.nome === 'Ragnar', 'guarda troca o trecho do livro antes de gravar no banco');
  const livre = await p.evaluate(async () => { let cap = null; const db = MESA_PDF._embrulharDb({ doc: () => ({ set: async d => { cap = d; } }) }); await db.doc('a').set({ t: 'Um texto qualquer escrito pelo jogador, sem nada copiado do livro importado aqui.' }); return cap.t; });
  ok(/escrito pelo jogador/.test(livre), 'guarda não mexe em texto do próprio jogador');

  // separação por pessoa no mesmo aparelho
  const outro = await p.evaluate(async () => { const id = AUTH.id; AUTH.id = 'outra-pessoa'; const r = await MESA_PDF.texto('Sentido Divino'); const n = await MESA_PDF.nota('Sentido Divino'); AUTH.id = id; return { r, n }; });
  ok(outro.r === null && outro.n === '', 'outra pessoa no mesmo aparelho não vê o texto nem as notas');

  // CSP: a página não consegue mandar nada para outro site
  const bloq = await p.evaluate(async () => { try { await fetch('https://example.com/coleta', { method: 'POST', body: 'x' }); return 'passou'; } catch (e) { return 'bloqueado'; } });
  ok(bloq === 'bloqueado', 'envio para outro site é bloqueado pela política de segurança');

  // PDF com senha
  if (pdfSenha) {
    await p.evaluate(() => MESA_PDF.abrir('outro')); await p.fill('#imp_outro', 'Livro com Senha');
    await p.setInputFiles('#imp_file', pdfSenha); await p.waitForSelector('#imp_senha_w:not(.hide)', { timeout: 15000 });
    await p.fill('#imp_senha', 'dado20'); await p.click('#imp_senha_ok');
    await p.waitForFunction(() => /páginas lidas|Não consegui/.test(document.getElementById('imp_msg').textContent), null, { timeout: 30000 });
    ok(/4 páginas lidas/.test(await p.textContent('#imp_msg')), 'PDF com senha abre depois de digitar a senha');
  } else console.log('   (pypdf ausente: pulei o PDF com senha)');

  // recarregar mantém; apagar tudo limpa
  await p.reload(); await p.waitForTimeout(1200); await p.click('#lg_local'); await p.waitForTimeout(500);
  ok(!!(await p.evaluate(() => MESA_PDF.texto('Sentido Divino'))), 'texto continua no aparelho depois de recarregar');
  await p.evaluate(() => MESA_PDF.abrir()); await p.click('#imp_apagar'); await p.waitForTimeout(200); await p.click('#dlg_ok'); await p.waitForTimeout(800);
  ok((await p.evaluate(() => MESA_PDF.livros())).length === 0 && (await p.evaluate(() => MESA_PDF.nota('Sentido Divino'))) === '', 'botão apaga todo o texto importado e as notas');

  ok(fora.length === 0, 'nenhuma requisição saiu do site durante o teste' + (fora.length ? ': ' + fora.join(', ') : ''));
  console.log(`\nERROS (${errs.length + falhas.length}):`); errs.forEach(e => console.log('  js:', e)); falhas.forEach(e => console.log('  falhou:', e));
  await b.close(); fs.rmSync(dir, { recursive: true, force: true });
})();
