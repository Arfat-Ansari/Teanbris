const fs = require('fs');
let t = fs.readFileSync('public/services.html', 'utf8');
const before = t;
// Section-level reveal makes the whole block appear together with its kids.
// Keep header + cards + CTA staggered instead.
t = t.replace(
  / class="service-detail-section section-video-bg reveal-on-scroll"/g,
  ' class="service-detail-section section-video-bg"'
);
fs.writeFileSync('public/services.html', t, 'utf8');
console.log('removed section-level reveal', t !== before, 'remaining', (t.match(/service-detail-section[^"]*reveal-on-scroll/g) || []).length);
