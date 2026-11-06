/* ============================================
   TEANBRIS STUDIO - Vendor Portal Core
   Firebase Integration Module
   ============================================ */

// Firebase config
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyA2GOIRMMAl47GGax13SY-nt4s3SeqZ8Q4",
    authDomain: "teanbris-studio.firebaseapp.com",
    projectId: "teanbris-studio",
    storageBucket: "teanbris-studio.firebasestorage.app",
    messagingSenderId: "767155722425",
    appId: "1:767155722425:web:30b4173fd549c3c0326368",
    measurementId: "G-RTW93ZC0S1"
};

const LANGUAGES_LIST = [
    'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Bengali',
    'Odia', 'Assamese', 'Gujarati', 'Marathi', 'Punjabi',
    'Bhojpuri', 'Haryanvi', 'Chhattisgarhi', 'Hindi', 'English'
];

let _app, _auth, _db, _authModule, _firestoreModule;

// ============================================
// Initialize Firebase
// ============================================
async function initVendorFirebase() {
    const { initializeApp, getApps } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
    _authModule = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js');
    _firestoreModule = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');

    const apps = getApps();
    _app = apps.length > 0 ? apps[0] : initializeApp(FIREBASE_CONFIG);
    _auth = _authModule.getAuth(_app);
    _db = _firestoreModule.getFirestore(_app);

    return { auth: _auth, db: _db };
}

// ============================================
// Auth helpers
// ============================================
function onAuthChange(callback) {
    _authModule.onAuthStateChanged(_auth, callback);
}

// Log sign-in to Firestore for admin tracking
async function logSignInToFirestore(email, method, uid) {
    try {
        await _firestoreModule.addDoc(
            _firestoreModule.collection(_db, 'signin-logs'),
            {
                email: email || 'unknown',
                userId: uid || '',
                method: method || 'unknown',
                page: window.location.pathname,
                timestamp: _firestoreModule.serverTimestamp(),
                userAgent: navigator.userAgent.slice(0, 200)
            }
        );
    } catch (e) {
        console.warn('Failed to log sign-in:', e.message);
    }
}

async function vendorSignIn(email, password) {
    const result = await _authModule.signInWithEmailAndPassword(_auth, email, password);
    logSignInToFirestore(result.user.email, 'email-password', result.user.uid);
    return result;
}

async function vendorSignUp(email, password) {
    return _authModule.createUserWithEmailAndPassword(_auth, email, password);
}

// ============================================
// Google Sign-In — POPUP approach
// Restored popup method since COOP/COEP headers
// have been relaxed in Netlify and server.js
// ============================================
async function vendorGoogleSignIn() {
    const provider = new _authModule.GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');

    const result = await _authModule.signInWithPopup(_auth, provider);
    if (result && result.user) {
        logSignInToFirestore(result.user.email, 'google', result.user.uid);
        return result;
    }
    return null;
}

// Keep a stub for handleGoogleRedirectResult so auth.html doesn't break
async function handleGoogleRedirectResult() {
    return null;
}

async function vendorSignOut() {
    return _authModule.signOut(_auth);
}

async function vendorUpdateProfile(user, data) {
    return _authModule.updateProfile(user, data);
}

function getCurrentUser() {
    return _auth?.currentUser || null;
}

// ============================================
// Firestore User profile
// ============================================
async function createUserProfile(uid, data) {
    const createdAt = _firestoreModule.serverTimestamp();
    return Promise.all([
        _firestoreModule.setDoc(
            _firestoreModule.doc(_db, 'users', uid),
            {
                ...data,
                userId: uid,
                createdAt,
                updatedAt: createdAt
            },
            { merge: true }
        ),
        _firestoreModule.setDoc(
            _firestoreModule.doc(_db, 'registrations', uid),
            {
                userId: uid,
                name: data.name || '',
                email: data.email || '',
                phone: data.phone || '',
                companyName: data.company || data.companyName || '',
                type: data.type || 'individual',
                role: data.role || 'vendor',
                status: 'active',
                source: 'account-registration',
                registeredAt: createdAt,
                updatedAt: createdAt
            },
            { merge: true }
        )
    ]);
}

async function getUserProfile(uid) {
    const snap = await _firestoreModule.getDoc(_firestoreModule.doc(_db, 'users', uid));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

async function updateUserProfile(uid, data) {
    return _firestoreModule.updateDoc(
        _firestoreModule.doc(_db, 'users', uid),
        { ...data, updatedAt: _firestoreModule.serverTimestamp() }
    );
}

// ============================================
// Projects - FIXED: resilient query
// ============================================
async function getProjects() {
    try {
        // Try ordered query first
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'projects'),
            _firestoreModule.orderBy('createdAt', 'desc')
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        console.warn('Ordered query failed, falling back to unordered:', err.message);
        // Fallback: fetch without orderBy (no index needed)
        const snap = await _firestoreModule.getDocs(
            _firestoreModule.collection(_db, 'projects')
        );
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Sort client-side
        docs.sort((a, b) => {
            const aTime = a.createdAt?.toMillis?.() || 0;
            const bTime = b.createdAt?.toMillis?.() || 0;
            return bTime - aTime;
        });
        return docs;
    }
}

async function getActiveProjects() {
    try {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'projects'),
            _firestoreModule.where('status', '==', 'active')
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        console.warn('Active query failed, falling back:', err.message);
        const all = await getProjects();
        return all.filter(p => p.status === 'active');
    }
}

async function getProject(projectId) {
    const snap = await _firestoreModule.getDoc(_firestoreModule.doc(_db, 'projects', projectId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// ============================================
// Project Participants
// ============================================
async function joinProject(projectId, userId, formData) {
    // Check if already joined
    const existing = await getMyParticipation(projectId, userId);
    if (existing) throw new Error('You have already joined this project.');

    return _firestoreModule.addDoc(
        _firestoreModule.collection(_db, 'project-participants'),
        {
            projectId,
            userId,
            ...formData,
            status: 'pending',
            joinedAt: _firestoreModule.serverTimestamp()
        }
    );
}

async function getMyParticipation(projectId, userId) {
    const q = _firestoreModule.query(
        _firestoreModule.collection(_db, 'project-participants'),
        _firestoreModule.where('projectId', '==', projectId),
        _firestoreModule.where('userId', '==', userId)
    );
    const snap = await _firestoreModule.getDocs(q);
    return snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() };
}

async function getMyParticipations(userId) {
    try {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'project-participants'),
            _firestoreModule.where('userId', '==', userId),
            _firestoreModule.orderBy('joinedAt', 'desc')
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        console.warn('Participations query fallback:', err.message);
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'project-participants'),
            _firestoreModule.where('userId', '==', userId)
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
}

async function getAllParticipants() {
    try {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'project-participants'),
            _firestoreModule.orderBy('joinedAt', 'desc')
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        const snap = await _firestoreModule.getDocs(
            _firestoreModule.collection(_db, 'project-participants')
        );
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
}

// ============================================
// Work Submissions
// ============================================
async function submitWork(data) {
    return _firestoreModule.addDoc(
        _firestoreModule.collection(_db, 'work-submissions'),
        {
            ...data,
            submittedAt: _firestoreModule.serverTimestamp(),
            status: 'pending'
        }
    );
}

async function getMySubmissions(userId) {
    try {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'work-submissions'),
            _firestoreModule.where('userId', '==', userId),
            _firestoreModule.orderBy('submittedAt', 'desc')
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'work-submissions'),
            _firestoreModule.where('userId', '==', userId)
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
}

async function getAllSubmissions() {
    try {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'work-submissions'),
            _firestoreModule.orderBy('submittedAt', 'desc')
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        const snap = await _firestoreModule.getDocs(
            _firestoreModule.collection(_db, 'work-submissions')
        );
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
}

async function updateSubmissionStatus(docId, status) {
    return _firestoreModule.updateDoc(
        _firestoreModule.doc(_db, 'work-submissions', docId),
        { status, reviewedAt: _firestoreModule.serverTimestamp() }
    );
}

// ============================================
// Admin: Create / Update Project
// ============================================
async function createProject(data) {
    return _firestoreModule.addDoc(
        _firestoreModule.collection(_db, 'projects'),
        {
            ...data,
            createdAt: _firestoreModule.serverTimestamp(),
            updatedAt: _firestoreModule.serverTimestamp()
        }
    );
}

async function updateProject(projectId, data) {
    return _firestoreModule.updateDoc(
        _firestoreModule.doc(_db, 'projects', projectId),
        { ...data, updatedAt: _firestoreModule.serverTimestamp() }
    );
}

// Admin: Update participant status
async function updateParticipantStatus(docId, status) {
    return _firestoreModule.updateDoc(
        _firestoreModule.doc(_db, 'project-participants', docId),
        { status, updatedAt: _firestoreModule.serverTimestamp() }
    );
}

// ============================================
// Messaging System
// ============================================
async function sendMessage(data) {
    const msg = {
        ...data,
        sentAt: _firestoreModule.serverTimestamp(),
        status: 'unread',
        adminReply: null,
        autoResponse: 'We will respond to you as soon as possible.'
    };
    return _firestoreModule.addDoc(
        _firestoreModule.collection(_db, 'messages'),
        msg
    );
}

async function getMyMessages(userId) {
    try {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'messages'),
            _firestoreModule.where('userId', '==', userId),
            _firestoreModule.orderBy('sentAt', 'desc')
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'messages'),
            _firestoreModule.where('userId', '==', userId)
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
}

async function getAllMessages() {
    try {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'messages'),
            _firestoreModule.orderBy('sentAt', 'desc')
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        const snap = await _firestoreModule.getDocs(
            _firestoreModule.collection(_db, 'messages')
        );
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
}

async function replyToMessage(docId, reply) {
    return _firestoreModule.updateDoc(
        _firestoreModule.doc(_db, 'messages', docId),
        {
            adminReply: reply,
            repliedAt: _firestoreModule.serverTimestamp(),
            status: 'replied'
        }
    );
}

// ============================================
// Notification System
// ============================================
async function createNotification(data) {
    return _firestoreModule.addDoc(
        _firestoreModule.collection(_db, 'notifications'),
        {
            ...data,
            createdAt: _firestoreModule.serverTimestamp(),
            read: false
        }
    );
}

async function getMyNotifications(userId) {
    try {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'notifications'),
            _firestoreModule.where('targetUserId', '==', userId),
            _firestoreModule.orderBy('createdAt', 'desc'),
            _firestoreModule.limit(20)
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'notifications'),
            _firestoreModule.where('targetUserId', '==', userId)
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
}

async function getBroadcastNotifications() {
    try {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'notifications'),
            _firestoreModule.where('targetUserId', '==', 'all'),
            _firestoreModule.orderBy('createdAt', 'desc'),
            _firestoreModule.limit(20)
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (err) {
        const q = _firestoreModule.query(
            _firestoreModule.collection(_db, 'notifications'),
            _firestoreModule.where('targetUserId', '==', 'all')
        );
        const snap = await _firestoreModule.getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
}

async function markNotificationRead(docId) {
    return _firestoreModule.updateDoc(
        _firestoreModule.doc(_db, 'notifications', docId),
        { read: true }
    );
}

// ============================================
// Utility
// ============================================
function escapeHtml(txt) {
    if (!txt) return '';
    const div = document.createElement('div');
    div.textContent = txt;
    return div.innerHTML;
}

function formatTimestamp(ts) {
    if (!ts) return '--';
    try {
        const date = ts.toDate ? ts.toDate() : new Date(ts);
        return date.toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit', hour12: true
        });
    } catch { return '--'; }
}

function showToast(message, type = 'success') {
    let toast = document.getElementById('vendor-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'vendor-toast';
        toast.className = 'vendor-toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = `vendor-toast ${type}`;
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

function getInitials(name) {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

// Redirect if not authenticated
function requireAuth(redirectTo = 'auth.html') {
    return new Promise((resolve) => {
        let hasResolved = false;
        
        onAuthChange(async (user) => {
            // If already resolved (e.g. they signed in), handle subsequent state changes (like logouts)
            if (hasResolved) {
                if (!user) window.location.href = redirectTo;
                return;
            }

            if (!user) {
                // Grace period: Firebase v10 sometimes fires null instantly when hydrating from IndexedDB
                setTimeout(() => {
                    if (!_auth?.currentUser && !hasResolved) {
                        hasResolved = true;
                        window.location.href = redirectTo;
                    }
                }, 1200);
            } else {
                hasResolved = true;
                try {
                    const profile = await getUserProfile(user.uid);
                    applyDashboardTheme(profile);
                } catch (e) {
                    console.warn('Theme apply error:', e);
                }
                resolve(user);
            }
        });
    });
}

// Update UI elements on Dashboard based on user profile type
function applyDashboardTheme(profile) {
    if (!profile) return;
    const type = profile.type || 'individual';
    const typeCapitalized = type.charAt(0).toUpperCase() + type.slice(1);
    
    // Update badge 
    const badge = document.getElementById('portal-badge');
    if (badge) badge.textContent = typeCapitalized + ' Portal';
    
    // Update title
    document.title = document.title.replace(/Vendor|Individual|Company/i, typeCapitalized);
}
