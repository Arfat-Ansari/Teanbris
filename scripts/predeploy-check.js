const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
  console.log(`${condition ? 'PASS' : 'FAIL'} ${message}`);
};

const index = read('public/index.html');
const founder = read('public/arfat-ansari.html');
const shell = read('public/site-shell-2026.js');
const chatbot = read('public/chatbot.js');
const portal = read('public/portal.js');
const sitemap = read('public/sitemap.xml');
const robots = read('public/robots.txt');
const firebase = JSON.parse(read('firebase.json'));

check(!/nav-center-dispatch|nav-dispatch-label/i.test(index + shell), 'Removed header dispatch line is absent');
check(founder.includes('"@type": "ProfilePage"') && founder.includes('Arfat Ansari'), 'Founder ProfilePage schema exists');
check(sitemap.includes('https://teanbrisstudio.in/arfat-ansari'), 'Founder URL is in sitemap');
check(robots.includes('Sitemap: https://teanbrisstudio.in/sitemap.xml'), 'Robots file advertises sitemap');
check(!chatbot.includes('nvapi-'), 'No NVIDIA credential is present in browser code');
check(chatbot.includes('escapeHtml(text)'), 'Chatbot output is HTML-escaped');
check(!portal.includes('/api/drive/upload') && portal.includes('uploadPortalFile'), 'Portal uses Firebase Storage rather than dead Express upload route');
check(firebase.hosting.cleanUrls === true, 'Firebase clean URLs are enabled');
check(!firebase.hosting.rewrites.some(item => item.source === '**'), 'No soft-404 catch-all rewrite exists');
const globalHeaders = firebase.hosting.headers.find(item => item.source === '**')?.headers || [];
check(globalHeaders.some(item => item.key === 'Content-Security-Policy'), 'Production CSP header is configured');
check(fs.existsSync(path.join(root, 'package-lock.json')), 'Root dependency lockfile exists');
check(fs.existsSync(path.join(root, 'functions', 'package-lock.json')), 'Firebase Functions dependency lockfile exists');
check(fs.existsSync(path.join(root, 'netlify', 'functions', 'package-lock.json')), 'Netlify Functions dependency lockfile exists');

if (failures.length) {
  console.error(`\nPre-deploy gate failed (${failures.length} checks).`);
  process.exitCode = 1;
} else {
  console.log('\nPre-deploy gate passed.');
}
