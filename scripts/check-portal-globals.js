const fs = require('fs');
const portal = fs.readFileSync('public/portal.js', 'utf8');
const helpers = fs.readFileSync('public/portal-helpers.js', 'utf8');
const auth = fs.readFileSync('public/auth.js', 'utf8');

const used = new Set();
const re = /\b(esc|fail|setBusy|uiAlert|uiPrompt|logout|initPush|buildNotifBell|authHeader|guardPage|signOutUser|getAuth)\s*\(/g;
let m;
while ((m = re.exec(portal))) used.add(m[1]);

const defined = new Set();
const re2 = /function\s+(\w+)\s*\(|window\.(\w+)\s*=/g;
while ((m = re2.exec(helpers + '\n' + auth))) defined.add(m[1] || m[2]);

console.log('Used by portal.js:', [...used].sort().join(', '));
console.log('Missing definitions:', [...used].filter((n) => !defined.has(n)).join(', ') || '(none)');
console.log('Defined helpers/auth:', [...defined].sort().join(', '));
