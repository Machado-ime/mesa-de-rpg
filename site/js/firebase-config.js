/* Configuração do Firebase para a Mesa rodar como site próprio (GitHub Pages) com login pelo Google.
   Dentro do Claude este arquivo é ignorado. Se MESA_FIREBASE for null, o site abre no modo
   "Entrar neste aparelho" (ficha salva só no navegador).
   Estes valores NÃO são segredo: o Firebase foi feito para eles ficarem na página. Quem protege os
   dados são as regras do Firestore (firebase/firestore.rules), que só deixam cada um mexer no que é seu.
   Como preencher: veja firebase/LEIA-ME.md. */
window.MESA_FIREBASE = window.MESA_FIREBASE || {
  apiKey: "AIzaSyArTH-S8jkQFC_gEaP_-EOaivc8qv4aAsE",
  authDomain: "mesa-de-rpg-b23ca.firebaseapp.com",
  projectId: "mesa-de-rpg-b23ca",
  storageBucket: "mesa-de-rpg-b23ca.firebasestorage.app",
  messagingSenderId: "1019454804999",
  appId: "1:1019454804999:web:300334ea40792543fd46a2"
};
/* Exemplo (troque pelos valores do seu projeto, copiados do console do Firebase):
window.MESA_FIREBASE = {
  apiKey: "AIza...",
  authDomain: "mesa-de-rpg-xxxx.firebaseapp.com",
  projectId: "mesa-de-rpg-xxxx",
  storageBucket: "mesa-de-rpg-xxxx.firebasestorage.app",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:0000000000000000"
};
*/
