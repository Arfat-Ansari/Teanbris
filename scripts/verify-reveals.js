const http = require('http');
function get(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: 3000, path }, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => resolve({ status: res.statusCode, body: d }));
    }).on('error', reject);
  });
}
(async () => {
  const pages = ['/services', '/ai-data-services', '/process', '/index.html', '/'];
  for (const p of pages) {
    const r = await get(p);
    const reveals = (r.body.match(/reveal-on-scroll/g) || []).length;
    const delays = [...r.body.matchAll(/data-delay="(\d+)"/g)].map((m) => m[1]);
    const uniqueDelays = [...new Set(delays)].sort((a, b) => a - b);
    console.log(p, r.status, 'reveals=' + reveals, 'delays=' + uniqueDelays.join(','));
  }
  const css = await get('/styles.css');
  console.log('css reveal opacity0', /\.reveal-on-scroll\s*\{[^}]*opacity:\s*0/.test(css.body));
  const js = await get('/script.js');
  console.log('script sets --reveal-delay', js.body.includes('--reveal-delay'));
})();
