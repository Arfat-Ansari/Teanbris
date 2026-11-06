const fs = require('fs');
const path = require('path');
const http = require('http');

console.log('========================================================');
console.log('TEANBRIS STUDIO - DEEP VERIFICATION SUITE');
console.log('========================================================\n');

// 1. Syntax check
console.log('--- STEP 1: JavaScript Syntax Validation ---');
const jsFiles = [
  'public/ecosystem-3d.js',
  'public/about-3d.js',
  'public/script.js',
  'public/animations.js',
  'serve-dev.js'
];
let jsPass = true;
for (const f of jsFiles) {
  try {
    const code = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    new Function(code);
    console.log(' [PASS] ' + f);
  } catch (err) {
    console.error(' [FAIL] Syntax error in ' + f + ': ' + err.message);
    jsPass = false;
  }
}

// 2. HTML and Tag Check
console.log('\n--- STEP 2: HTML Integrity & Google Tag Verification ---');
const htmlFiles = [
  'public/index.html',
  'public/about.html',
  'public/services.html',
  'public/portfolio.html',
  'public/ai-data-services.html'
];
let htmlPass = true;
for (const h of htmlFiles) {
  const fullPath = path.join(__dirname, '..', h);
  const content = fs.readFileSync(fullPath, 'utf8');
  
  const hasGtag = content.includes('G-6FG6VE0F42');
  console.log(' [' + (hasGtag ? 'PASS' : 'FAIL') + '] Google Tag (G-6FG6VE0F42) in ' + h);
  if (!hasGtag) htmlPass = false;

  // Check asset references
  const srcRegex = /src=["']([^"']+)["']/g;
  const hrefCssRegex = /href=["']([^"']+\.css)["']/g;
  let m;
  const refs = [];
  while ((m = srcRegex.exec(content)) !== null) refs.push(m[1]);
  while ((m = hrefCssRegex.exec(content)) !== null) refs.push(m[1]);

  let missingRefs = 0;
  for (const r of refs) {
    if (r.startsWith('http://') || r.startsWith('https://') || r.startsWith('//') || r.startsWith('data:') || r.startsWith('#')) {
      continue;
    }
    const cleanRef = r.split('?')[0].split('#')[0].replace(/^\//, '');
    const localTarget = path.join(__dirname, '..', 'public', cleanRef);
    if (!fs.existsSync(localTarget)) {
      console.warn('   [WARNING] Asset referenced in ' + h + ' not found locally: ' + r + ' (checked ' + localTarget + ')');
      missingRefs++;
    }
  }
  if (missingRefs === 0) {
    console.log(' [PASS] All local asset links resolve for ' + h);
  } else {
    console.log(' [NOTICE] ' + missingRefs + ' remote or missing assets referenced in ' + h);
  }
}

// 3. HTTP Server Connectivity
console.log('\n--- STEP 3: Live Dev Server HTTP 200 Verification ---');
const routesToTest = [
  '/',
  '/index.html',
  '/about',
  '/about.html',
  '/services',
  '/services.html',
  '/portfolio',
  '/portfolio.html',
  '/ai-data-services.html',
  '/ecosystem-3d.css',
  '/ecosystem-3d.js',
  '/three.min.js',
  '/styles.css',
  '/animations.css'
];

let completed = 0;
for (const route of routesToTest) {
  const req = http.get('http://localhost:3000' + route, (res) => {
    const ok = res.statusCode === 200;
    console.log(' [' + (ok ? 'PASS' : 'FAIL') + '] ' + route + ' -> HTTP ' + res.statusCode);
    completed++;
    if (completed === routesToTest.length) {
      console.log('\n========================================================');
      console.log('VERIFICATION COMPLETE');
      console.log('========================================================');
    }
  });
  req.on('error', (err) => {
    console.error(' [FAIL] Could not connect to http://localhost:3000' + route + ': ' + err.message);
    completed++;
    if (completed === routesToTest.length) {
      console.log('\n========================================================');
      console.log('VERIFICATION COMPLETED WITH ERRORS');
      console.log('========================================================');
    }
  });
}
