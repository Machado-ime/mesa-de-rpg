/* ===== Backend da conta (camada de adaptação) =====
   O resto do site fala sempre com window.claude.use("user"|"db"|"downloads"), a API dos artifacts do Claude.
   - Dentro do Claude: window.claude já existe e este arquivo não faz nada.
   - No GitHub Pages (ou outro site): se js/firebase-config.js tiver a configuração do projeto Firebase,
     este arquivo cria um window.claude equivalente usando Firebase Auth (login com Google) + Firestore.
   - Sem configuração: nada é criado e a página continua no modo "Entrar neste aparelho".
   window.MESA_BACKEND descreve o backend ativo: {tipo:"claude"|"firebase"|"local", ...}. */
(function(){
  if(window.claude&&window.claude.use){ window.MESA_BACKEND={tipo:"claude"}; return; }
  const cfg=window.MESA_FIREBASE;
  // no próprio computador (localhost ou arquivo aberto direto) fica no modo local, para os testes não mexerem no banco
  // de verdade; ?firebase=1 na URL liga o Firebase mesmo assim (localhost é domínio autorizado)
  const casa=!location.hostname||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const forca=/[?&]firebase=1\b/.test(location.search)||!!window.MESA_FIREBASE_EMULADOR;
  if(!cfg||!cfg.apiKey||!cfg.projectId||(casa&&!forca)){ window.MESA_BACKEND={tipo:"local"}; return; }

  /* ---- carrega o SDK empacotado (site/vendor/firebase-mesa.js) ---- */
  const base=(document.currentScript&&document.currentScript.src)||location.href;
  let F=null, app=null, auth=null, fs=null;
  const sdk=import(new URL("../vendor/firebase-mesa.js",base).href).then(m=>{
    F=m; app=F.initializeApp(cfg);
    auth=F.getAuth(app);
    const emu=window.MESA_FIREBASE_EMULADOR; // só nos testes: {auth:"http://127.0.0.1:9099", firestore:["127.0.0.1",8080]}
    let cache;
    try{ cache=emu?F.memoryLocalCache():F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()}); }catch(e){ cache=F.memoryLocalCache(); }
    fs=F.initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:cache});
    if(emu){ F.connectAuthEmulator(auth,emu.auth,{disableWarnings:true}); F.connectFirestoreEmulator(fs,emu.firestore[0],emu.firestore[1]); }
    return F;
  });
  // estado do login: resolve na primeira resposta do Firebase (já logado ou não)
  let curUser=null, firstState=null;
  const ready=sdk.then(()=>new Promise(res=>{ firstState=res; F.onAuthStateChanged(auth,u=>{ curUser=u; if(firstState){ const f=firstState; firstState=null; f(u); } }); }));
  ready.then(()=>F.getRedirectResult(auth)).catch(()=>{});

  /* ---- o Firestore não aceita lista dentro de lista: guardamos como {__a:[...]} e desfazemos na leitura ---- */
  const enc=v=>{ if(Array.isArray(v)) return v.map(x=>Array.isArray(x)?{__a:enc(x)}:enc(x));
    if(v&&typeof v==="object"){ const o={}; for(const k in v){ if(v[k]!==undefined) o[k===""?"__vazio":k]=enc(v[k]); } return o; } return v; };
  const dec=v=>{ if(Array.isArray(v)) return v.map(dec);
    if(v&&typeof v==="object"){ const ks=Object.keys(v); if(ks.length===1&&ks[0]==="__a"&&Array.isArray(v.__a)) return dec(v.__a);
      const o={}; for(const k of ks) o[k==="__vazio"?"":k]=dec(v[k]); return o; } return v; };
  // mesmos códigos de erro que o resto da página já trata
  const err=e=>{ const n=new Error(e&&e.message||String(e)); n.code=e&&e.code==="permission-denied"?"invalid_argument":(e&&e.code||"unknown"); n.original=e; return n; };
  const wrapP=p=>p.then(x=>x,e=>{ throw err(e); });
  const snapDoc=s=>{ const ex=s.exists(); return { id:s.id, exists:ex, data:()=>ex?dec(s.data()):undefined, metadata:{fromCache:!!(s.metadata&&s.metadata.fromCache)}, ref:{path:s.ref.path} }; };
  const snapCol=s=>{ const docs=s.docs.map(snapDoc);
    return { docs, empty:!docs.length, size:docs.length, forEach:f=>docs.forEach(f), metadata:{fromCache:!!s.metadata.fromCache},
      docChanges:()=>s.docChanges().map(c=>({type:c.type,doc:snapDoc(c.doc)})) }; };
  const clean=p=>String(p).replace(/^\/+|\/+$/g,"");

  function doc(path){ path=clean(path); const ref=()=>F.doc(fs,path); return {
    id:path.split("/").pop(), path,
    get:()=>wrapP(sdk.then(()=>F.getDoc(ref())).then(snapDoc)),
    set:(d,o)=>wrapP(sdk.then(()=>F.setDoc(ref(),enc(d),o&&o.merge?{merge:true}:{}))),
    update:d=>wrapP(sdk.then(()=>F.updateDoc(ref(),enc(d)))),
    delete:()=>wrapP(sdk.then(()=>F.deleteDoc(ref()))),
    // trava curta dos artifacts: no Firestore a criação é protegida pelas regras (só cria se não existe)
    acquire:()=>Promise.resolve({acquired:true}), release:()=>Promise.resolve(),
    onSnapshot:(cb,onErr)=>{ let un=null, off=false;
      sdk.then(()=>{ if(off) return; un=F.onSnapshot(ref(),s=>cb(snapDoc(s)),e=>{ if(onErr) onErr(err(e)); }); });
      return ()=>{ off=true; if(un) un(); }; },
  }; }
  function col(path,conds){ path=clean(path); conds=conds||[];
    const q=()=>{ const c=F.collection(fs,path); return conds.length?F.query(c,...conds.map(([f,op,v])=>F.where(f,op,v))):c; };
    return {
      path,
      get:()=>wrapP(sdk.then(()=>F.getDocs(q())).then(snapCol)),
      where:(f,op,v)=>col(path,conds.concat([[f,op,v]])),
      doc:id=>doc(path+"/"+id),
      onSnapshot:(cb,onErr)=>{ let un=null, off=false;
        sdk.then(()=>{ if(off) return; un=F.onSnapshot(q(),s=>cb(snapCol(s)),e=>{ if(onErr) onErr(err(e)); }); });
        return ()=>{ off=true; if(un) un(); }; },
    }; }
  const db={doc,collection:col};
  const user={ id:()=>ready.then(()=>curUser?curUser.uid:null), me:()=>ready.then(()=>curUser?{name:curUser.displayName||(curUser.email||"").split("@")[0]||"",email:curUser.email||""}:null) };

  window.claude={ use:cap=>ready.then(u=>{
    if(cap==="user") return u||curUser?user:null;
    if(cap==="db") return curUser?db:null;
    return null; // downloads: a página usa o download normal do navegador
  }) };

  window.MESA_BACKEND={ tipo:"firebase",
    pronto:()=>ready.then(()=>curUser),
    entrar:async()=>{ await ready; const p=new F.GoogleAuthProvider(); p.setCustomParameters({prompt:"select_account"});
      // só nos testes automáticos, com o emulador: entra com uma conta Google falsa sem abrir a janela do Google
      if(window.MESA_FIREBASE_EMULADOR&&window.MESA_TESTE_LOGIN){ const r=await F.signInWithCredential(auth,F.GoogleAuthProvider.credential(JSON.stringify(window.MESA_TESTE_LOGIN))); curUser=r.user; return r.user; }
      try{ const r=await F.signInWithPopup(auth,p); curUser=r.user; return r.user; }
      catch(e){ if(e&&(e.code==="auth/popup-blocked"||e.code==="auth/operation-not-supported-in-this-environment")){ await F.signInWithRedirect(auth,p); return null; } throw e; } },
    sair:async()=>{ await ready; await F.signOut(auth); curUser=null; },
    usuario:()=>curUser,
  };
})();
