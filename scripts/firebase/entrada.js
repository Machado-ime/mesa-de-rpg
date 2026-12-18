// Pedaços do Firebase que a Mesa usa no GitHub Pages. Gerado por gerar-sdk.sh em site/vendor/firebase-mesa.js.
export { initializeApp } from "firebase/app";
export { getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged, connectAuthEmulator, browserLocalPersistence, setPersistence } from "firebase/auth";
export { initializeFirestore, connectFirestoreEmulator, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  doc, collection, query, where, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot } from "firebase/firestore";
