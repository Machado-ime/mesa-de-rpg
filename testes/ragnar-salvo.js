// Simula um jogador que já tinha o Ragnar salvo (a vaga antiga "ragnar", de antes de as contas novas
// começarem sem personagem). Injetado com addInitScript({ path }) pelos testes que usam a ficha dele.
(function () {
  const KEY = 'ficha-paladino-vinganca-v2', u = new URLSearchParams(location.search).get('u') || 'mestre';
  const ficha = JSON.stringify({ name: 'Ragnar', notes: 'Ficha salva pelo jogador (teste).' });
  try { for (const k of [KEY, KEY + ':' + u]) if (!localStorage.getItem(k)) localStorage.setItem(k, ficha); } catch (e) {}
})();
