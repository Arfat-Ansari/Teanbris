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
  const pages = ['/', '/about', '/services', '/process', '/philosophy', '/ai-data-services', '/contact', '/privacy', '/terms', '/admin.html', '/portal.html', '/projects.html', '/auth'];
  for (const p of pages) {
    const r = await get(p);
    const hasAnimJs = r.body.includes('animations.js');
    const hasLegal = r.body.includes('/privacy') || p.startsWith('/privacy') || p.startsWith('/terms') || p.startsWith('/admin');
    const hasLi = r.body.includes('1851a0331') || p.startsWith('/admin');
    const yugm = /yugmai|YUGM AI/i.test(r.body);
    console.log(
      (p + '                    ').slice(0, 22),
      r.status,
      'anim=' + (hasAnimJs ? 'Y' : 'n'),
      'legal=' + (hasLegal ? 'Y' : 'n'),
      'li=' + (hasLi ? 'Y' : 'n'),
      yugm ? 'YUGM!' : 'brand-ok'
    );
  }
})();
