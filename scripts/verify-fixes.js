const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: 'localhost', port: 3000, path }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    }).on('error', reject);
  });
}

(async () => {
  const checks = [
    ['/admin.html', ['mapBuilderFieldsForPortal', 'enrichPortalMessages', "'participations'", "'submissions'", 'increment']],
    ['/privacy', ['Teanbris Studio', 'Privacy Policy']],
    ['/terms', ['Teanbris Studio', 'Terms of Service']],
    ['/auth', ['/privacy', '1851a0331']],
    ['/', ['1851a0331', '/privacy', '/terms']],
    ['/portal.html', ['portal-helpers.js', 'data-project-modal', '/privacy']],
  ];
  for (const [path, needles] of checks) {
    const r = await get(path);
    const missing = needles.filter((n) => !r.body.includes(n));
    const yugm = /yugm/i.test(r.body);
    console.log(path, r.status, 'bytes=' + r.body.length, yugm ? 'HAS-YUGM!' : 'brand-ok', missing.length ? 'missing:' + missing.join(',') : 'ok');
  }
  // admin123 should be gone
  const admin = await get('/admin.html');
  console.log('admin123 present?', admin.body.includes('admin123'));
  // form nesting: create submit button should be inside form
  const formIdx = admin.body.indexOf('id="create-project-form"');
  const btnIdx = admin.body.indexOf('id="cp-submit-btn"');
  const formCloseAfterBtn = admin.body.indexOf('</form>', btnIdx);
  console.log('create btn inside form?', formIdx !== -1 && btnIdx > formIdx && formCloseAfterBtn > btnIdx);
})();
