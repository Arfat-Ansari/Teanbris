// Firebase web configuration — MODULAR SDK for Teanbris Studio
// Exposes modular handles on window so non-module scripts can use them after window._firebaseReady.

let _resolveReady;
window._firebaseReady = new Promise(function (resolve) { _resolveReady = resolve; });

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyA2GOIRMMAl47GGax13SY-nt4s3SeqZ8Q4",
  authDomain: "teanbris-studio.firebaseapp.com",
  projectId: "teanbris-studio",
  storageBucket: "teanbris-studio.firebasestorage.app",
  messagingSenderId: "767155722425",
  appId: "1:767155722425:web:86ef1fef9887e878f9e891",
  measurementId: "G-RTW93ZC0S1"
};

// Import modular SDK from CDN
const { initializeApp, getApps } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
const _authModule = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
const _firestoreModule = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
const _storageModule = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js");

// Initialize
const apps = getApps();
const _app = apps.length > 0 ? apps[0] : initializeApp(FIREBASE_CONFIG);
const _auth = _authModule.getAuth(_app);
const _db = _firestoreModule.getFirestore(_app);
const _storage = _storageModule.getStorage(_app);

// Expose on window
window._authModule = _authModule;
window._firestoreModule = _firestoreModule;
window._storageModule = _storageModule;
window._auth = _auth;
window._db = _db;
window._storage = _storage;
window._app = _app;

// Signal ready
_resolveReady();

export { _authModule, _firestoreModule, _storageModule, _auth, _db, _storage, _app };
