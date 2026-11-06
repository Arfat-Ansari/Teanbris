const fs = require('fs');

// Services page: ensure service cards and major sections reveal on scroll
let t = fs.readFileSync('public/services.html', 'utf8');
const before = t;

t = t.replace(/class="service-card([^"]*)"/g, (m, rest) => {
  if (/animate-|reveal/.test(rest)) return m;
  return 'class="service-card' + rest + ' animate-on-scroll"';
});

t = t.replace(/<section class="([^"]*\bsection\b[^"]*)"/g, (m, cls) => {
  if (/animate-|reveal/.test(cls)) return m;
  return '<section class="' + cls + ' reveal"';
});

// Thank-you: light reveal on main card
let ty = fs.readFileSync('public/thank-you.html', 'utf8');
const tyBefore = ty;
ty = ty.replace(/class="(thank-you-card|success-card|confirmation-card)([^"]*)"/g, (m, base, rest) => {
  if (/animate-|reveal/.test(rest)) return m;
  return 'class="' + base + rest + ' animate-zoom"';
});
if (ty !== tyBefore) fs.writeFileSync('public/thank-you.html', ty, 'utf8');

if (t !== before) {
  fs.writeFileSync('public/services.html', t, 'utf8');
  console.log('services polished');
} else {
  console.log('services already polished');
}
console.log('thank-you changed', ty !== tyBefore);
