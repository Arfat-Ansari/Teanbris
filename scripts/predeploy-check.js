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
const projects = read('public/projects.html');
const contact = read('public/contact.html');
const contactForm = read('public/contact-form.js');
const admin = read('public/admin.html');
const adminSetup = read('public/admin-setup.html');
const firestoreRules = read('firestore.rules');
const storageRules = read('storage.rules');
const sitemap = read('public/sitemap.xml');
const robots = read('public/robots.txt');
const firebase = JSON.parse(read('firebase.json'));
const googleTagId = 'G-5S6PQSMFE0';
const retiredGoogleTagId = 'G-6FG6VE0F42';

function publicHtmlDocuments(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) publicHtmlDocuments(fullPath, files);
    else if (entry.isFile() && entry.name.endsWith('.html') && !entry.name.startsWith('google')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (/<head(?:\s[^>]*)?>/i.test(content)) files.push({ fullPath, content });
    }
  }
  return files;
}

check(!/nav-center-dispatch|nav-dispatch-label/i.test(index + shell), 'Removed header dispatch line is absent');
check(founder.includes('"@type": "ProfilePage"') && founder.includes('Arfat Ansari'), 'Founder ProfilePage schema exists');
check(sitemap.includes('https://teanbrisstudio.in/arfat-ansari'), 'Founder URL is in sitemap');
check(robots.includes('Sitemap: https://teanbrisstudio.in/sitemap.xml'), 'Robots file advertises sitemap');
const htmlDocuments = publicHtmlDocuments(path.join(root, 'public'));
check(htmlDocuments.every(({ content }) =>
  content.includes(`gtag/js?id=${googleTagId}`) &&
  content.includes(googleTagId) &&
  !content.includes(retiredGoogleTagId)),
  `Every HTML document uses Google tag ${googleTagId}`);
check(htmlDocuments.every(({ content }) =>
  (content.match(/googletagmanager\.com\/gtag\/js\?id=/g) || []).length === 1),
  'Every HTML document loads Google tag once');
check(!chatbot.includes('nvapi-'), 'No NVIDIA credential is present in browser code');
check(chatbot.includes('escapeHtml(text)'), 'Chatbot output is HTML-escaped');
check(!portal.includes('/api/drive/upload') && portal.includes('uploadPortalFile'), 'Portal uses Firebase Storage rather than dead Express upload route');
check(!/id=["']honey-field["']|name=["'](?:_honey|website)["']/i.test(contact) &&
  !/Thanks\. We will be in touch soon\.|getElementById\(["']honey-field["']\)/.test(contactForm),
  'Contact submissions cannot be silently discarded by browser autofill');
check(!/id="admin-email"[^>]*placeholder="official@teanbrisstudio\.in"/i.test(admin) &&
  !admin.includes('admin-allowed-email') &&
  !adminSetup.includes('official@teanbrisstudio.in'),
  'Admin address is not displayed in sign-in or setup UI');
check([firestoreRules, storageRules].every(rules =>
  rules.includes("'official@teanbrisstudio.in'") &&
  !/arfat[a-z0-9._-]*@|contact@teanbrisstudio\.in|teanbrisstudio@gmail\.com/i.test(rules)),
  'Firebase admin rules allow only the official account');
check(firestoreRules.includes('function hasSafeContributorRole()') &&
  (firestoreRules.match(/isOwner\(userId\) && hasSafeContributorRole\(\)/g) || []).length === 2,
  'Contributor profile writes cannot grant an admin role');
const projectImageDir = path.join(root, 'public', 'driver-images', 'web');
check(!projects.includes('02-indic-speech-studio-recording') &&
  !fs.existsSync(path.join(projectImageDir, '02-indic-speech-studio-recording.webp')) &&
  !fs.existsSync(path.join(projectImageDir, '02-indic-speech-studio-recording-mobile.webp')),
  'Removed speech image is absent from project cards and public assets');
check(['05-voice-agent-conversational-eval.webp', '05-voice-agent-conversational-eval-mobile.webp']
  .every(file => fs.existsSync(path.join(projectImageDir, file))),
  'Replacement project image has desktop and mobile variants');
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
