// A Mesa como site próprio (GitHub Pages) com login Google + Firestore, usando o emulador do Firebase.
// Dois jogadores de verdade (contextos separados): login, ficha salva na conta, campanha, mapa, rolagens,
// iniciativa e XP, sem nenhum "sem permissão" das regras (firebase/firestore.rules).
// Precisa: cd scripts/firebase && npm install && npm run emulador   (em outro terminal)
// Uso: node testes/firebase-site.js [url do site]
// Obs.: a janela de login do Google não abre aqui (o emulador usa uma conta falsa); ela é testada no site real.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';
const FS = 'http://127.0.0.1:8080/v1/projects/demo-mesa/databases/(default)/documents/';
const rest = async (p) => { const r = await fetch(FS + p, { headers: { Authorization: 'Bearer owner' } }); return r.ok ? r.json() : null; };
const listar = async (p) => ((await rest(p)) || {}).documents || [];
const zerar = (u) => fetch(u, { method: 'DELETE' });
(async () => {
  await zerar('http://127.0.0.1:8080/emulator/v1/projects/demo-mesa/databases/(default)/documents');
  await zerar('http://127.0.0.1:9099/emulator/v1/projects/demo-mesa/accounts');
  const b = await chromium.launch(); const errs = [], toasts = [];
  const novo = async (quem) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript((quem) => {
      window.MESA_FIREBASE = { apiKey: 'demo-key', authDomain: 'demo-mesa.firebaseapp.com', projectId: 'demo-mesa', appId: '1:1:web:1' };
      window.MESA_FIREBASE_EMULADOR = { auth: 'http://127.0.0.1:9099', firestore: ['127.0.0.1', 8080] };
      window.MESA_TESTE_LOGIN = { sub: 'g-' + quem, email: quem + '@gmail.com', name: quem.charAt(0).toUpperCase() + quem.slice(1), email_verified: true };
    }, quem);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(`[${quem}] ${e.message}`));
    p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/favicon|ERR_TUNNEL|apis\.google/.test(t)) errs.push(`[${quem}] console: ${t.slice(0, 200)}`); });
    await p.exposeFunction('__toast', t => toasts.push(`[${quem}] ${t}`));
    await p.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const o = new MutationObserver(() => { const e = document.getElementById('toast'); if (e && e.textContent && e.dataset.v !== e.textContent) { e.dataset.v = e.textContent; window.__toast(e.textContent); } }); o.observe(document.body, { subtree: true, childList: true, characterData: true }); }); });
    await p.goto(URL); return p;
  };
  const entrar = async (p) => { await p.waitForSelector('#lg_google:visible', { timeout: 20000 }); await p.click('#lg_google'); await p.waitForSelector('#menuScreen:not(.hide)', { timeout: 20000 }); await p.waitForTimeout(500); };
  const ver = (nome, v) => console.log(nome + ':', v);

  // 1) login e ficha salva na conta
  const gm = await novo('ana'); await entrar(gm);
  const uidA = await gm.evaluate(() => AUTH.id);
  ver('ana entrou', await gm.evaluate(() => [AUTH.name, AUTH.cloud, MESA_BACKEND.tipo].join(' / ')));
  ver('conta nova sem personagem (esperado: 0 / nada no banco)', (await gm.evaluate(() => readIdx().length)) + ' / ' + (await rest(`data/users/${uidA}/ragnar`) ? 'TEM RAGNAR' : 'nada'));
  const cidA = await gm.evaluate(() => { wzCreate(); WZ.d.name = 'Brienne'; wzFinish(); S.hp = 9; save(); return UI.cid; }); await gm.waitForTimeout(1500);
  const fichaA = await rest(`data/users/${uidA}/${cidA}`);
  ver('ficha da ana no banco', fichaA ? fichaA.fields.name.stringValue : 'NÃO SALVOU');
  await gm.evaluate(() => localStorage.clear());
  await gm.reload(); await gm.waitForSelector('#lg_go:visible', { timeout: 20000 });
  ver('depois de recarregar (sem cópia local), continua logada como', await gm.textContent('#lg_name'));
  await gm.click('#lg_go'); await gm.waitForTimeout(2000); await gm.evaluate(() => openChar());
  ver('ficha voltou da conta', await gm.evaluate(() => S.name + ' PV ' + S.hp));

  // 2) campanha
  await gm.evaluate(() => goto('camp')); await gm.waitForTimeout(400);
  await gm.fill('#cp_newname', 'Mesa no Firebase'); await gm.click('text=Criar campanha'); await gm.waitForTimeout(1500);
  const camps = await listar('campanhas'); const code = camps.length ? camps[0].name.split('/').pop() : null;
  ver('campanha criada', code);
  const pl = await novo('beto'); await entrar(pl);
  const uidB = await pl.evaluate(() => AUTH.id);
  const cidB = await pl.evaluate(() => { wzCreate(); WZ.d.name = 'Tormund'; wzFinish(); goto('camp'); return UI.cid; }); await pl.waitForTimeout(600);
  await pl.fill('#cp_code', code); await pl.evaluate(() => campJoin()); await pl.waitForTimeout(1500);
  ver('beto na campanha', await pl.evaluate(() => S.camp && S.camp.id));
  ver('fichas ligadas', (await listar(`campanhas/${code}/fichas`)).map(d => d.name.split('/').pop().replace(uidB, 'beto')).join(','));
  ver('beto é jogador (membro)', !!(await rest(`campanhas/${code}/membros/${uidB}`)));
  // carla entra só com a conta, sem personagem; aparece para o mestre; o mestre tira e ela perde o acesso
  const cl = await novo('carla'); await entrar(cl); const uidC = await cl.evaluate(() => AUTH.id);
  await cl.evaluate(() => goto('camp')); await cl.waitForTimeout(600);
  await cl.fill('#cp_code', code); await cl.evaluate(() => campJoin()); await cl.waitForTimeout(1500);
  ver('carla na lista "em que eu jogo"', await cl.evaluate(() => (campMinhas() || []).map(c => c.id).join(',')));
  await gm.evaluate(() => goto('camp')); await gm.waitForTimeout(800);
  await gm.evaluate(c => campOpen(c), code); await gm.waitForTimeout(1500);
  ver('mestre vê jogadores', await gm.evaluate(() => [...document.querySelectorAll('#campScreen [data-uid] > .t')].map(e => e.textContent.replace('👤 ', '')).join(',')));
  await gm.screenshot({ path: '/tmp/cp_mestre.png', fullPage: true }); await cl.screenshot({ path: '/tmp/cp_carla.png', fullPage: true });
  await gm.evaluate(u => campRemove(u), uidC); await gm.waitForTimeout(200); await gm.click('#dlg_ok'); await gm.waitForTimeout(1500);
  ver('carla saiu do banco', !(await rest(`campanhas/${code}/membros/${uidC}`)));
  const lido = await cl.evaluate(async c => { try { await AUTH.db.collection(`campanhas/${c}/fichas`).get(); return 'LEU'; } catch (e) { return e.code; } }, code);
  ver('carla tirada tenta ler as fichas (esperado: invalid_argument)', lido);
  await cl.close();
  // o mestre abre a ficha do jogador, muda os PV, e o jogador recebe ao vivo
  await gm.evaluate(() => goto('camp')); await gm.waitForTimeout(1500);
  const fid = uidB + '~' + cidB;
  const abriu = await gm.evaluate((fid) => { const b = [...document.querySelectorAll('#campScreen button, #campScreen [onclick]')].find(e => (e.getAttribute('onclick') || '').includes(fid)); if (b) { b.click(); return b.getAttribute('onclick'); } return null; }, fid);
  ver('mestre abre a ficha do beto', abriu);
  if (abriu) { await gm.waitForTimeout(1500); await gm.evaluate(() => { S.hp = 7; save(); }); await gm.waitForTimeout(2500);
    await pl.evaluate(() => openChar()); await pl.waitForTimeout(1000); ver('PV do beto depois do mestre mexer', await pl.evaluate(() => S.hp)); await gm.evaluate(() => goto('menu')); await gm.waitForTimeout(500); }

  // 3) mapa, tokens, névoa
  await gm.evaluate(c => mpOpen(c), code); await gm.waitForTimeout(1500);
  const pre = await gm.$$('[onclick^="mpPreset"]'); if (pre.length) { await pre[0].click(); await gm.waitForTimeout(1200); }
  ver('mapa no banco', !!(await rest(`campanhas/${code}/mapa/atual`)));
  await pl.evaluate(c => mpOpen(c), code); await pl.waitForTimeout(1500);
  const place = await pl.$$('[onclick^="mpPlace"]'); if (place.length) { await place[0].click(); await pl.waitForTimeout(1200); }
  ver('tokens', (await listar(`campanhas/${code}/tokens`)).length);
  await gm.evaluate(() => mp2FogOn(true)); await gm.waitForTimeout(800);
  ver('névoa', !!(await rest(`campanhas/${code}/mapa/neblina`)));
  // o beto tenta, pelo console, trocar o mapa, renomear a campanha e se dar XP: o servidor tem de recusar
  const hack = await pl.evaluate(async (c) => { const r = []; for (const f of [
      () => AUTH.db.doc(`campanhas/${c}/mapa/atual`).set({ fundo: 'hack' }),
      () => AUTH.db.doc(`campanhas/${c}`).update({ nome: 'hack' }),
      () => AUTH.db.doc(`campanhas/${c}/premios/x`).set({ xp: 99999 }) ]) { try { await f(); r.push('PASSOU'); } catch (e) { r.push(e.code); } } return r.join(','); }, code);
  ver('tentativas do beto pelo console (esperado: recusadas)', hack);

  // 4) rolagens, bestiário e iniciativa
  await pl.evaluate(() => { openChar(); setMode('use'); }); await pl.waitForTimeout(500);
  await pl.evaluate(() => window.rlFree && rlFree('1d20+5', 'Teste do beto')); await pl.waitForTimeout(1500);
  ver('rolagens no registro', (await listar(`campanhas/${code}/rolagens`)).length);
  await gm.evaluate(() => { localStorage.setItem('mesa-encontro', JSON.stringify({ party: [3, 3, 3, 3], list: [{ id: '2024-goblin-warrior', q: 2 }], hp: {} })); BS.enc = JSON.parse(localStorage.getItem('mesa-encontro')); goto('bestiary'); });
  await gm.waitForTimeout(2500); await gm.evaluate(() => bsToMap()); await gm.waitForTimeout(1500); await gm.evaluate(() => bsToIni()); await gm.waitForTimeout(1200);
  ver('tokens depois do bestiário', (await listar(`campanhas/${code}/tokens`)).length);
  ver('iniciativa', (await listar(`campanhas/${code}/iniciativa`)).length);
  // 5) XP do mestre chega ao jogador
  await gm.evaluate(() => bsXP()); await gm.waitForTimeout(300); await gm.click('#dlg_ok'); await gm.waitForTimeout(1500);
  ver('prêmios', (await listar(`campanhas/${code}/premios`)).length);
  await pl.waitForTimeout(800); ver('aviso de XP para o beto', await pl.evaluate(() => !!document.getElementById('xp_offer')));

  // 6) sair e trocar de conta
  await pl.evaluate(() => logout()); await pl.waitForTimeout(500); await pl.click('#lg_trocar'); await pl.waitForTimeout(800);
  ver('depois de trocar de conta aparece', await pl.evaluate(() => !document.getElementById('lg_google').classList.contains('hide') ? 'Entrar com Google' : 'outra coisa'));
  await gm.screenshot({ path: '/tmp/fb_gm.png' });

  await b.close();
  const ruins = toasts.filter(t => /permiss|Não consegui|Sem conexão/i.test(t));
  console.log('avisos na tela:', toasts.length, ruins.length ? '\n  ' + ruins.join('\n  ') : '');
  const tudo = errs.concat(ruins);
  console.log(`ERROS (${tudo.length})`); tudo.forEach(e => console.log(' - ' + e));
  process.exit(tudo.length ? 1 : 0);
})().catch(e => { console.error(e); console.log('ERROS (1)'); process.exit(1); });
