/* Configuração do Firebase para a Mesa rodar como site próprio (GitHub Pages) com login pelo Google.
   Dentro do Claude este arquivo é ignorado. Enquanto MESA_FIREBASE for null, o site abre no modo
   "Entrar neste aparelho" (ficha salva só no navegador).
   Estes valores NÃO são segredo: o Firebase foi feito para eles ficarem na página. Quem protege os
   dados são as regras do Firestore (firebase/firestore.rules), que só deixam cada um mexer no que é seu.
   Como preencher: veja firebase/LEIA-ME.md. */
window.MESA_FIREBASE = window.MESA_FIREBASE || null;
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
