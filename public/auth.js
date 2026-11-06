// Teanbris Studio — Authentication & Session Helpers
// Uses Modular Firebase SDK via window._firebaseReady

function waitForFirebase() {
  if (window._auth && window._authModule && window._db && window._firestoreModule && window._storage && window._storageModule) {
    return Promise.resolve();
  }
  if (window._firebaseReady) {
    return window._firebaseReady;
  }
  return new Promise(function (resolve) {
    var check = setInterval(function () {
      if (window._auth && window._authModule && window._db && window._firestoreModule && window._storage && window._storageModule) {
        clearInterval(check);
        resolve();
      }
    }, 50);
  });
}

function getAuth() { return window._auth; }
function getDb() { return window._db; }
function getAuthModule() { return window._authModule; }
function getFirestoreModule() { return window._firestoreModule; }
function getStorageModule() { return window._storageModule; }
function getStorage() { return window._storage; }

const SUPER_ADMIN_EMAILS = [
  "official@teanbrisstudio.in",
  "arfatansari039@gmail.com",
  "teanbrisstudio@gmail.com",
  "contact@teanbrisstudio.in"
];

function isSuperAdminEmail(email) {
  if (!email) return false;
  var e = String(email).toLowerCase();
  return SUPER_ADMIN_EMAILS.some(function (a) { return a.toLowerCase() === e; });
}

function isAdminEmail(email) {
  return isSuperAdminEmail(email);
}

function authError(code) {
  const map = {
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Password is too weak. Use at least 8 characters.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/user-not-found": "Incorrect email or password.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/popup-closed-by-user": "Sign-in popup was closed.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network error. Check your connection.",
  };
  return map[code] || ("Something went wrong: " + String(code));
}

async function getUserProfile(uid) {
  await waitForFirebase();
  const fs = getFirestoreModule();
  const snap = await fs.getDoc(fs.doc(getDb(), "users", uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// Page Guard
async function guardPage(requiredRole, onAllowed) {
  await waitForFirebase();
  const authMod = getAuthModule();
  
  authMod.onAuthStateChanged(getAuth(), async function (user) {
    if (!user) {
      window.location.href = "/auth.html?redirect=" + encodeURIComponent(window.location.pathname);
      return;
    }

    try {
      let profile = await getUserProfile(user.uid);
      const isSuper = isSuperAdminEmail(user.email);

      if (!profile) {
        profile = {
          name: user.displayName || user.email.split("@")[0],
          email: user.email,
          role: isSuper ? "superadmin" : "contributor",
          accountType: "individual",
          createdAt: new Date()
        };
        const fs = getFirestoreModule();
        await fs.setDoc(fs.doc(getDb(), "users", user.uid), profile, { merge: true });
      }

      if (isSuper) {
        profile.role = "superadmin";
      }

      if (requiredRole === "admin" && profile.role !== "admin" && profile.role !== "superadmin") {
        window.location.href = "/portal.html";
        return;
      }

      if (typeof onAllowed === "function") {
        onAllowed(user, profile);
      }
    } catch (err) {
      console.error("[auth] Guard check error:", err);
      // Fail closed for admin pages — never grant elevated access on error.
      if (requiredRole === "admin") {
        window.location.href = "/portal.html";
        return;
      }
      if (typeof onAllowed === "function") {
        onAllowed(user, { name: user.displayName || "User", email: user.email, role: "contributor" });
      }
    }
  });
}

// Sign Out
async function signOutUser() {
  await waitForFirebase();
  const authMod = getAuthModule();
  await authMod.signOut(getAuth());
  window.location.href = "/auth.html";
}

window.guardPage = guardPage;
window.signOutUser = signOutUser;
window.getUserProfile = getUserProfile;
window.isSuperAdminEmail = isSuperAdminEmail;
