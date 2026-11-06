const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync('public/admin.html', 'utf8');

// Extract the script type="module" block
const scriptStart = html.indexOf('<script type="module">');
const scriptEnd = html.indexOf('</script>', scriptStart);
const scriptContent = html.slice(scriptStart + '<script type="module">'.length, scriptEnd);

console.log('--- TESTING ADMIN JS RUNTIME FUNCTIONS ---');

function mockElement() {
    return {
        value: '',
        textContent: '',
        innerHTML: '',
        style: {},
        classList: { add: () => {}, remove: () => {}, toggle: () => {} },
        addEventListener: () => {},
        dispatchEvent: () => {},
        options: [{ value: 'active' }, { value: 'Other' }],
        checked: false,
        files: [],
        querySelector: () => mockElement(),
        querySelectorAll: () => []
    };
}

const mockDoc = {
    getElementById: (id) => mockElement(),
    querySelectorAll: () => [],
    querySelector: () => mockElement(),
    createElement: () => mockElement()
};

const sandbox = {
    window: { location: { pathname: '/admin' } },
    document: mockDoc,
    navigator: { userAgent: 'NodeTest' },
    console: console,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    setInterval: setInterval,
    clearInterval: clearInterval,
    Event: function() {},
    Array: Array,
    Object: Object,
    String: String,
    Number: Number,
    Boolean: Boolean,
    Date: Date,
    Promise: Promise
};

try {
    let runnableCode = scriptContent.replace(/import\s+[\s\S]*?from\s+['"][^'"]+['"];?/g, '// import replaced\n');
    
    runnableCode = `
    const initializeApp = () => ({});
    const getApps = () => [];
    const getAuth = () => ({ currentUser: { email: 'official@teanbrisstudio.in' } });
    const signInWithEmailAndPassword = async () => ({ user: { email: 'official@teanbrisstudio.in' } });
    const signInWithPopup = async () => ({ user: { email: 'official@teanbrisstudio.in' } });
    const GoogleAuthProvider = function() { this.setCustomParameters = () => {}; };
    const onAuthStateChanged = (auth, cb) => {};
    const signOut = async () => {};
    const getFirestore = () => ({});
    const collection = () => ({});
    const getDocs = async () => ({ docs: [] });
    const getDoc = async () => ({ exists: () => true, data: () => ({}) });
    const doc = () => ({});
    const query = () => ({});
    const orderBy = () => ({});
    const limit = () => ({});
    const onSnapshot = () => () => {};
    const addDoc = async () => ({ id: 'new_id' });
    const updateDoc = async () => {};
    const deleteDoc = async () => {};
    const serverTimestamp = () => new Date();
    const where = () => ({});
    const increment = (n) => n;
    class FormBuilder {
        constructor() {}
        init() {}
        getFields() { return []; }
        setFields() {}
        render() {}
    }
    
    ${runnableCode}
    `;

    const context = vm.createContext(sandbox);
    vm.runInContext(runnableCode, context);
    console.log('✅ Admin module compiled without syntax errors.');

    // Now test each render function with sample populated data
    vm.runInContext(`
        allProjects = [
            { id: 'proj1', name: 'Indian Language Speaker Form', status: 'active', workType: 'Recording', languages: ['Hindi', 'Tamil'] }
        ];
        allParticipants = [
            { id: 'part1', projectId: 'proj1', name: 'John Doe', email: 'john@example.com', status: 'pending', languageData: { Hindi: { speakers: 5, na: false } }, totalSpeakers: 5 }
        ];
        allSubmissions = [
            { id: 'sub1', projectId: 'proj1', userName: 'John Doe', userEmail: 'john@example.com', workType: 'Recording', status: 'pending', submittedAt: new Date() }
        ];
        allRegistrations = [
            { id: 'reg1', name: 'Jane Vendor', email: 'jane@example.com', projectName: 'Vendor Registration', registeredAt: new Date() }
        ];
        allContacts = [
            { id: 'c1', name: 'Bob Client', email: 'bob@enterprise.com', message: 'Hello', submittedAt: new Date() }
        ];
        allSignins = [
            { id: 's1', email: 'official@teanbrisstudio.in', method: 'google', timestamp: new Date() }
        ];
        allMessages = [
            { id: 'm1', name: 'Alice', email: 'alice@test.com', message: 'Question', sentAt: new Date() }
        ];
        allHealthLogs = [
            { id: 'h1', status: 'healthy', timestamp: new Date() }
        ];
    `, context);

    const renderFunctions = [
        'updateStats',
        'renderOverview',
        'renderProjects',
        'renderParticipants',
        'renderWorkTracking',
        'renderRegistrations',
        'renderContacts',
        'renderSignins',
        'renderMessages',
        'renderPayments',
        'renderHealthLogs'
    ];

    for (const fn of renderFunctions) {
        try {
            vm.runInContext(`${fn}();`, context);
            console.log(`✅ ${fn}() executed successfully.`);
        } catch (err) {
            console.error(`❌ ${fn}() threw error:`, err.message);
        }
    }

} catch (e) {
    console.error('Fatal execution error:', e);
}
