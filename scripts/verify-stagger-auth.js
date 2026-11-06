const http = require('http');
const fs = require('fs');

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
  const css = await get('/styles.css');
  console.log('css combo rule', css.body.includes('.service-feature.reveal-on-scroll'));
  console.log('css uses --reveal-delay in combo', /\.service-feature\.reveal-on-scroll\s*\{[\s\S]{0,400}--reveal-delay/.test(css.body));

  const auth = await get('/auth');
  console.log('auth close btn', auth.body.includes('id="profile-modal-close"'));
  console.log('auth skip btn', auth.body.includes('id="profile-modal-skip"'));
  console.log('auth bind close', auth.body.includes('closeProfileModal'));

  const services = await get('/services');
  const delays = [...services.body.matchAll(/service-feature reveal-on-scroll" data-delay="(\d+)"/g)].map((m) => m[1]);
  console.log('feature delays', delays.join(','));
  console.log('section still has reveal', /service-detail-section section-video-bg reveal-on-scroll/.test(services.body));

  const script = await get('/script.js');
  console.log('script double rAF', script.body.includes('requestAnimationFrame(() => {\n                    requestAnimationFrame'));
  console.log('script sets transitionDelay', script.body.includes('transitionDelay'));
})();
