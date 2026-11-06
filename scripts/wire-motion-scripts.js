const fs = require('fs');
let t = fs.readFileSync('public/js/motion.js', 'utf8');
t = t.replace(
  "var counters = document.querySelectorAll('[data-counter]');",
  "var counters = document.querySelectorAll('[data-counter], .stat-number[data-target]');"
);
t = t.replace(
  'var target = Number(el.dataset.counter) || 0;',
  'var target = Number(el.dataset.counter || el.dataset.target) || 0;'
);
// appears twice (reduced + animated) — replace_all style
t = t.split('Number(el.dataset.counter) || 0').join('Number(el.dataset.counter || el.dataset.target) || 0');
fs.writeFileSync('public/js/motion.js', t, 'utf8');
console.log('motion counters patched', t.includes('data-target'));

// services page: add motion stack
let s = fs.readFileSync('public/services.html', 'utf8');
if (!s.includes('js/motion.js')) {
  s = s.replace(
    '<script src="animations.js" defer></script>',
    `<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js" defer></script>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js" defer></script>
    <script src="https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js" defer></script>
    <script src="js/motion-tokens.js" defer></script>
    <script src="js/motion.js" defer></script>
    <script src="animations.js" defer></script>`
  );
  fs.writeFileSync('public/services.html', s, 'utf8');
  console.log('services motion scripts added');
}

// ai-data-services + process
for (const f of ['ai-data-services.html', 'process.html', 'about.html']) {
  let h = fs.readFileSync('public/' + f, 'utf8');
  if (!h.includes('js/motion.js') && h.includes('animations.js')) {
    h = h.replace(
      '<script src="animations.js" defer></script>',
      `<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js" defer></script>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js" defer></script>
    <script src="https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js" defer></script>
    <script src="js/motion-tokens.js" defer></script>
    <script src="js/motion.js" defer></script>
    <script src="animations.js" defer></script>`
    );
    fs.writeFileSync('public/' + f, h, 'utf8');
    console.log('motion scripts:', f);
  }
}
console.log('done');
