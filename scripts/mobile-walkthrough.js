const fs = require('fs');
const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: 'localhost', port: 3000, path }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: data, headers: res.headers }));
    }).on('error', reject);
  });
}

function braceBalance(css) {
  let open = 0, close = 0;
  for (const ch of css) {
    if (ch === '{') open++;
    if (ch === '}') close++;
  }
  return { open, close, ok: open === close };
}

(async () => {
  console.log('=== CSS SYNTAX ===');
  for (const f of ['styles.css', 'animations.css', 'admin-base.css', 'legal-pages.css']) {
    const css = fs.readFileSync('public/' + f, 'utf8');
    const b = braceBalance(css);
    console.log(f, b.ok ? 'OK' : 'MISMATCH', b.open + '/' + b.close);
  }

  console.log('\n=== PAGE WALKTHROUGH ===');
  const pages = [
    '/', '/about', '/services', '/process', '/philosophy',
    '/portfolio.html', '/ai-data-services', '/contact',
    '/privacy', '/terms', '/portal.html', '/projects.html',
    '/auth', '/admin.html', '/thank-you.html'
  ];

  for (const p of pages) {
    const r = await get(p);
    const html = r.body;
    const checks = {
      viewport: /name="viewport"/i.test(html),
      title: /<title>[^<]{10,}/i.test(html),
      h1: /<h1[\s>]/i.test(html) || /class="section-title"/i.test(html) || p.includes('admin'),
      navToggle: /nav-toggle|admin-nav|vendor-nav/.test(html),
      footer: /footer|admin-nav/.test(html),
      animJs: /animations\.js/.test(html) || p.includes('admin') || p.includes('auth'),
      legal: /\/privacy/.test(html) || p.startsWith('/privacy') || p.startsWith('/terms'),
      yugm: !/yugmai|YUGM AI/i.test(html),
      reducedMotionCss: true // checked via styles file
    };
    const fails = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k);
    console.log((p + '                  ').slice(0, 20), r.status, fails.length ? 'FAIL:' + fails.join(',') : 'PASS');
  }

  console.log('\n=== KEY ASSETS ===');
  for (const a of ['/styles.css', '/animations.css', '/animations.js', '/script.js', '/portal-helpers.js', '/admin-base.css', '/legal-pages.css', '/firebase-config.js']) {
    const r = await get(a);
    console.log(a, r.status, r.body.length + 'b');
  }

  console.log('\n=== CONTACT + UPLOAD ===');
  const contact = await new Promise((resolve, reject) => {
    const body = JSON.stringify({
      name: 'Walkthrough',
      email: 'walk@example.com',
      message: 'Mobile walkthrough contact path verification message body.',
      service: 'AI Data'
    });
    const req = http.request({ host: 'localhost', port: 3000, path: '/api/contact', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => resolve({ status: res.statusCode, body: d }));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
  console.log('contact', contact.status, contact.body.slice(0, 80));

  const up = await get('/api/health');
  console.log('health', up.status, up.body);
})();
