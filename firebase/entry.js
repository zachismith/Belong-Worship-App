// The parts of the Firebase SDK the app uses. `npm run build` in this folder bundles them into js/firebase.js
// (a plain script that sets window.FB), so sign-in and sync load from the app's own files and work offline.
export { initializeApp } from 'firebase/app';
export {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut, onAuthStateChanged, connectAuthEmulator,
  sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink
} from 'firebase/auth';
export {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  collection, doc, onSnapshot, writeBatch, setDoc, deleteDoc, connectFirestoreEmulator
} from 'firebase/firestore';
