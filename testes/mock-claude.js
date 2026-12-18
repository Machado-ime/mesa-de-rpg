// Simula window.claude (user + db) para testar campanhas, mapa e rolagens fora do Claude.
// Injetado com page.addInitScript({ path }). O usuário vem de ?u=<id> (padrão "mestre").
// Páginas do mesmo contexto do navegador compartilham o banco por BroadcastChannel.
(function () {
  const uid = new URLSearchParams(location.search).get('u') || 'mestre';
  const store = new Map(); // caminho -> dados
  const subs = new Set();  // {kind:'doc'|'col', path, filter, cb, last}
  const bc = new BroadcastChannel('mock-db');
  const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
  const parent = p => p.split('/').slice(0, -1).join('/');
  const docSnap = (path) => { const d = store.get(path); return { id: path.split('/').pop(), exists: d !== undefined, data: () => clone(d), metadata: { fromCache: false }, ref: { path } }; };
  const colDocs = (path, filter) => [...store.keys()].filter(k => parent(k) === path).sort()
    .map(k => docSnap(k)).filter(s => !filter || filter(s.data()));
  function notify() {
    for (const s of subs) {
      if (s.kind === 'doc') { const j = JSON.stringify(store.get(s.path)); if (j !== s.last) { s.last = j; s.cb(docSnap(s.path)); } }
      else {
        const docs = colDocs(s.path, s.filter), now = new Map(docs.map(d => [d.id, JSON.stringify(d.data())]));
        const ch = [];
        for (const [id, j] of now) { if (!s.last.has(id)) ch.push({ type: 'added', id }); else if (s.last.get(id) !== j) ch.push({ type: 'modified', id }); }
        for (const id of s.last.keys()) if (!now.has(id)) ch.push({ type: 'removed', id });
        if (ch.length || s.first) { s.first = false; s.last = now; const snap = { docs, empty: !docs.length, size: docs.length,
          docChanges: () => ch.map(c => ({ type: c.type, doc: c.type === 'removed' ? { id: c.id, data: () => null } : docs.find(d => d.id === c.id) })) };
          s.cb(snap); }
      }
    }
  }
  function write(path, val, from) { if (val === undefined) store.delete(path); else store.set(path, clone(val)); if (!from) bc.postMessage({ path, val }); setTimeout(notify, 0); }
  bc.onmessage = e => { if (e.data.hello) { if (store.size) bc.postMessage({ dump: [...store] }); return; } if (e.data.dump) { e.data.dump.forEach(([k, v]) => store.set(k, v)); setTimeout(notify, 0); return; } write(e.data.path, e.data.val, true); };
  bc.postMessage({ hello: 1 });
  const ok = v => Promise.resolve(v);
  // como no Firestore: o listener local dispara antes de a gravação "confirmar"
  const later = v => new Promise(r => setTimeout(() => r(v), 5));
  function doc(path) { return {
    id: path.split('/').pop(), path,
    get: () => ok(docSnap(path)),
    set: (d, o) => { write(path, o && o.merge ? Object.assign({}, store.get(path) || {}, d) : d); return later(); },
    update: d => { if (!store.has(path)) return Promise.reject(new Error('not-found')); write(path, Object.assign({}, store.get(path), d)); return later(); },
    delete: () => { write(path, undefined); return later(); },
    acquire: () => ok({ acquired: true }), release: () => ok(),
    onSnapshot: (cb) => { const s = { kind: 'doc', path, cb, last: '__' }; subs.add(s); setTimeout(notify, 0); return () => subs.delete(s); },
  }; }
  function col(path, filter) { return {
    get: () => { const docs = colDocs(path, filter); return ok({ docs, empty: !docs.length, size: docs.length, forEach: f => docs.forEach(f) }); },
    where: (f, op, v) => col(path, d => d && (op === '==' ? d[f] === v : op === 'array-contains' ? (d[f] || []).includes(v) : true)),
    onSnapshot: (cb) => { const s = { kind: 'col', path, filter, cb, last: new Map(), first: true }; subs.add(s); setTimeout(notify, 0); return () => subs.delete(s); },
    doc: id => doc(path + '/' + id),
  }; }
  const db = { doc, collection: col };
  const user = { id: () => ok(uid), me: () => ok({ name: uid.charAt(0).toUpperCase() + uid.slice(1) }) };
  window.claude = { use: (cap) => ok(cap === 'user' ? user : cap === 'db' ? db : null) };
  window.__mockStore = store;
})();
