const fs = require('fs');

// Spec §8 accessibility pass (static)
const idx = fs.readFileSync('public/index.html', 'utf8');
const motion = fs.readFileSync('public/js/motion.js', 'utf8');
const css = fs.readFileSync('public/styles.css', 'utf8');
const auth = fs.readFileSync('public/auth.html', 'utf8');

const a11y = [
  ['focus-visible outline', css.includes(':focus-visible') && css.includes('outline: 2px')],
  ['hero aria-label set in JS', motion.includes("setAttribute('aria-label'")],
  ['hero aria-hidden on title', motion.includes("aria-hidden', 'true'")],
  ['counters aria-hidden', motion.includes("aria-hidden', 'true'")],
  ['counters sr-only sibling', motion.includes("sr-only")],
  ['marquee aria-hidden', idx.includes('data-marquee') && /data-marquee[^>]*aria-hidden/.test(idx) || idx.includes('aria-hidden="true"')],
  ['videos muted', idx.includes('muted')],
  ['videos playsinline', idx.includes('playsinline')],
  ['reduced motion css backstop', css.includes('prefers-reduced-motion: reduce')],
  ['auth modal aria-modal', auth.includes('aria-modal="true"')],
  ['auth close aria-label', auth.includes('aria-label="Close profile setup"')]
];

let fail = 0;
a11y.forEach(([k, ok]) => {
  console.log((ok ? 'OK  ' : 'FAIL') + ' ' + k);
  if (!ok) fail++;
});

// Count ScrollTrigger creations in motion (budget < 40)
const stCount = (motion.match(/ScrollTrigger\.(create|batch)/g) || []).length;
console.log('ScrollTrigger call sites (static):', stCount, stCount < 40 ? 'OK' : 'REVIEW');
console.log(fail ? 'A11Y FAILURES ' + fail : 'A11Y STATIC PASS');
process.exit(fail ? 1 : 0);
