const fs = require('fs');

// Add reveal-on-scroll to every remaining service-feature without it
for (const file of ['services.html', 'ai-data-services.html']) {
  let t = fs.readFileSync('public/' + file, 'utf8');
  let n = 0;
  t = t.replace(/<div class="service-feature">/g, () => {
    const delay = (n++ % 6) * 90;
    return `<div class="service-feature reveal-on-scroll" data-delay="${delay}">`;
  });
  fs.writeFileSync('public/' + file, t, 'utf8');
  console.log(file, 'added', n, 'feature reveals; total reveal-on-scroll', (t.match(/reveal-on-scroll/g) || []).length);
}

// process.html process steps if not done
let proc = fs.readFileSync('public/process.html', 'utf8');
const pb = proc;
let pn = 0;
proc = proc.replace(/<div class="(process-step|step-card|timeline-item|workflow-step)([^"]*)"/g, (m, base, rest) => {
  if (/reveal-on-scroll|animate-on-scroll/.test(rest)) return m;
  const delay = (pn++ % 6) * 100;
  return `<div class="${base}${rest} reveal-on-scroll" data-delay="${delay}"`;
});
if (proc !== pb) {
  fs.writeFileSync('public/process.html', proc, 'utf8');
  console.log('process.html reveals', pn);
}

// philosophy value cards
let phil = fs.readFileSync('public/philosophy.html', 'utf8');
const hb = phil;
let hn = 0;
phil = phil.replace(/<div class="(value-card|principle-card|philosophy-card)([^"]*)"/g, (m, base, rest) => {
  if (/reveal-on-scroll|animate-on-scroll/.test(rest)) return m;
  const delay = (hn++ % 6) * 90;
  return `<div class="${base}${rest} reveal-on-scroll" data-delay="${delay}"`;
});
if (phil !== hb) {
  fs.writeFileSync('public/philosophy.html', phil, 'utf8');
  console.log('philosophy.html reveals', hn);
}

console.log('done');
