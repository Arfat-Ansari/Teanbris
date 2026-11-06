const fs = require('fs');
const path = require('path');

// Add lightweight reveal classes to common section/card patterns so the fixed
// scroll animations actually fire. Only touches elements that currently lack them.
const files = [
  'index.html', 'about.html', 'services.html', 'process.html',
  'philosophy.html', 'portfolio.html', 'ai-data-services.html',
  'contact.html', 'thank-you.html'
];

const patterns = [
  // section blocks
  [/(<section\b[^>]*class=")([^"]*\bsection\b[^"]*)(")/gi, (m, a, cls, c) =>
    /animate-|reveal/.test(cls) ? m : a + cls + ' reveal' + c],
];

let changed = 0;
for (const f of files) {
  const p = path.join('public', f);
  if (!fs.existsSync(p)) continue;
  let t = fs.readFileSync(p, 'utf8');
  const before = t;

  // Add reveal to major sections that don't already have animation classes
  t = t.replace(/<section class="section([^"]*)"/g, (m, rest) => {
    if (/animate-|reveal/.test(rest)) return m;
    return '<section class="section' + rest + ' reveal"';
  });

  // Service / value cards often use these class names
  t = t.replace(/class="(service-card|value-card|value-item|stat-item|process-step|team-card|portfolio-card)([^"]*)"/g,
    (m, base, rest) => {
      if (/animate-|reveal|stagger-/.test(rest)) return m;
      return 'class="' + base + rest + ' animate-on-scroll"';
    });

  if (t !== before) {
    fs.writeFileSync(p, t, 'utf8');
    changed++;
    console.log('animated:', f);
  } else {
    console.log('no change:', f);
  }
}
console.log('files changed', changed);
