const fs = require('fs');

// 1) Add SplitText CDN after ScrollTrigger on pages that load motion.js
const pages = fs.readdirSync('public').filter((f) => f.endsWith('.html'));
for (const f of pages) {
  let t = fs.readFileSync('public/' + f, 'utf8');
  if (!t.includes('js/motion.js')) continue;
  if (t.includes('SplitText')) {
    console.log('SplitText already', f);
    continue;
  }
  t = t.replace(
    'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js',
    'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js" defer></script>\n    <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/SplitText.min.js'
  );
  // fix if double defer broken - simpler replace
  fs.writeFileSync('public/' + f, t, 'utf8');
  console.log('SplitText tag', f);
}

// Fix any double-defer artifacts
for (const f of pages) {
  let t = fs.readFileSync('public/' + f, 'utf8');
  t = t.replace(
    /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@3\.13\.0\/dist\/ScrollTrigger\.min\.js" defer><\/script>\s*<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@3\.13\.0\/dist\/SplitText\.min\.js" defer><\/script>/,
    '<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js" defer></script>\n    <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/SplitText.min.js" defer></script>'
  );
  // broken pattern: ...min.js" defer></script>" defer></script>
  t = t.replace(
    'ScrollTrigger.min.js" defer></script>" defer></script>',
    'ScrollTrigger.min.js" defer></script>'
  );
  fs.writeFileSync('public/' + f, t, 'utf8');
}

// Verify script tags look sane on index
const idx = fs.readFileSync('public/index.html', 'utf8');
const scripts = idx.match(/gsap@3\.13\.0[^"]+/g) || [];
console.log('index gsap scripts', scripts);
