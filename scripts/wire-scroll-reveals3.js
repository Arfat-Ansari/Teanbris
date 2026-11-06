const fs = require('fs');
let t = fs.readFileSync('public/ai-data-services.html', 'utf8');
const before = t;
t = t.replace('<p class="service-priority-note">', '<p class="service-priority-note reveal-on-scroll" data-delay="100">');
t = t.replace('<div class="service-cta-row">', '<div class="service-cta-row reveal-on-scroll" data-delay="140">');
t = t.replace('<div class="cta-card">', '<div class="cta-card reveal-on-scroll">');
t = t.replace('<h1 class="page-title">', '<h1 class="page-title reveal-on-scroll">');
t = t.replace('<p class="page-subtitle">', '<p class="page-subtitle reveal-on-scroll" data-delay="80">');
fs.writeFileSync('public/ai-data-services.html', t, 'utf8');
console.log('changed', t !== before, 'reveals', (t.match(/reveal-on-scroll/g) || []).length);

// process page title + cta
let p = fs.readFileSync('public/process.html', 'utf8');
const pb = p;
p = p.replace('<h1 class="page-title">', '<h1 class="page-title reveal-on-scroll">');
p = p.replace('<p class="page-subtitle">', '<p class="page-subtitle reveal-on-scroll" data-delay="80">');
p = p.replace('<div class="cta-card">', '<div class="cta-card reveal-on-scroll">');
fs.writeFileSync('public/process.html', p, 'utf8');
console.log('process changed', p !== pb);

// services cta already done; ensure process-step stagger is visible via CSS already
console.log('done');
