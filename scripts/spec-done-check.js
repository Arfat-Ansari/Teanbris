const fs = require('fs');
const http = require('http');

const m = fs.readFileSync('public/js/motion.js', 'utf8');
const auth = fs.readFileSync('public/auth.html', 'utf8');
const idx = fs.readFileSync('public/index.html', 'utf8');
const css = fs.readFileSync('public/styles.css', 'utf8');

const checks = {
  'auth close outside overlay': auth.indexOf('id="profile-modal-close"') > auth.indexOf('id="profile-modal-skip"'),
  'auth openProfileSetupModal': auth.includes('openProfileSetupModal'),
  'auth close !important': auth.includes('display: flex !important'),
  'spec pinned stack': m.includes('anticipatePin: 1') && m.includes('buildStackTimeline'),
  'spec blur on prev card': m.includes("blur(3px)"),
  'spec project stagger amount 0.5': m.includes('amount: 0.5'),
  'spec capability list x': m.includes('x: -T.DIST.sm'),
  'spec principle fade only': m.includes('initPrincipleGridFade'),
  'spec hero 400ms gate': m.includes('setTimeout(go, 400)'),
  'spec re-split resize': m.includes('reSplitHeroTitle'),
  'spec nav condense 64': css.includes('min-height: 64px') && css.includes('scale(0.88)'),
  'spec footer underline': css.includes('f-col a::after'),
  'index veil': idx.includes('data-hero="veil"'),
  'index marquee': idx.includes('data-marquee'),
  'index process line': idx.includes('data-process-line'),
  'index delivery stack': idx.includes('delivery-stack')
};

let fail = 0;
Object.keys(checks).forEach((k) => {
  console.log((checks[k] ? 'OK  ' : 'FAIL') + ' ' + k);
  if (!checks[k]) fail++;
});

// CSS balance
let o = 0;
for (const c of css) { if (c === '{') o++; if (c === '}') o--; }
console.log(o === 0 ? 'OK   styles.css balanced' : 'FAIL styles.css braces ' + o);
if (o !== 0) fail++;

// Server
http.get('http://127.0.0.1:3000/js/motion.js', (r) => {
  console.log('OK   motion.js served', r.statusCode);
  r.resume();
}).on('error', () => { console.log('FAIL server down'); fail++; });

setTimeout(() => process.exit(fail ? 1 : 0), 400);
