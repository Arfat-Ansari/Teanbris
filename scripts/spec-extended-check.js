const fs = require('fs');
const m = fs.readFileSync('public/js/motion.js', 'utf8');
const idx = fs.readFileSync('public/index.html', 'utf8');
const auth = fs.readFileSync('public/auth.html', 'utf8');

const checks = [
  ['SplitText CDN', idx.includes('SplitText.min.js')],
  ['motion SplitText', m.includes('new SplitText')],
  ['ScrollTrigger.batch', m.includes('ScrollTrigger.batch')],
  ['Reveal primitive', m.includes('window.TeanbrisReveal')],
  ['link prefetch', m.includes('initLinkPrefetch')],
  ['video posters on index', /poster="video-poster\.webp"/.test(idx)],
  ['auth fallback', auth.includes('profile-close-fallback')],
  ['Lenis smoothTouch false', m.includes('smoothTouch: false')],
  ['video cap 2', m.includes('MAX_PLAY = 2')],
  ['reduced motion gate', m.includes('prefers-reduced-motion')]
];

let fail = 0;
checks.forEach(([k, ok]) => {
  console.log((ok ? 'OK  ' : 'FAIL') + ' ' + k);
  if (!ok) fail++;
});
console.log(fail ? 'FAILURES ' + fail : 'ALL EXTENDED CHECKS PASS');
process.exit(fail ? 1 : 0);
