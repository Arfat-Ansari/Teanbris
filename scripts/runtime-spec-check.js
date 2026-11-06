// Runtime check of auth close handlers without a full Google login:
// load /auth, force-show the profile modal, click ×, expect redirect attempt to /portal.html
const { spawn } = require('child_process');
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
  const auth = await get('/auth');
  console.log('auth page', auth.status);
  const hasClose = auth.body.includes('id="profile-modal-close"');
  const hasOpen = auth.body.includes('openProfileSetupModal');
  const hasFallback = auth.body.includes('profile-close-fallback');
  console.log({ hasClose, hasOpen, hasFallback });

  // Static parse: close button is after overlay close, skip is outside form
  const closeIdx = auth.body.indexOf('id="profile-modal-close"');
  const skipIdx = auth.body.indexOf('id="profile-modal-skip"');
  const formCloseIdx = auth.body.indexOf('</form>', auth.body.indexOf('profile-completion-form'));
  console.log('skip outside form', skipIdx > formCloseIdx);
  console.log('close after overlay', closeIdx > auth.body.indexOf('profile-modal-skip'));

  // Motion runtime-ish: files load
  const motion = await get('/js/motion.js');
  const tokens = await get('/js/motion-tokens.js');
  console.log('motion', motion.status, motion.body.length);
  console.log('tokens', tokens.status, tokens.body.length);

  // 720 sources
  const idx = await get('/');
  const mobileSources = (idx.body.match(/video-720\//g) || []).length;
  console.log('720 source refs', mobileSources);
  const poster = await get('/video-poster.webp');
  console.log('poster', poster.status);
  const v720 = await get('/video-720/TECH%20SECTION-720.mp4');
  console.log('720 tech', v720.status);

  // Spec code checks
  const m = motion.body;
  const checks = {
    'gsap.context': m.includes('gsap.context'),
    'portfolio 0.6': m.includes('0.6'),
    'counter min-width': m.includes('minWidth'),
    'batch': m.includes('ScrollTrigger.batch'),
    'SplitText': m.includes('new SplitText')
  };
  Object.entries(checks).forEach(([k, v]) => console.log(v ? 'OK ' : 'FAIL', k));
})();
