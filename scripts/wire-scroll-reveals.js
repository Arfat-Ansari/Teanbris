const fs = require('fs');

// Wire services.html with staggered scroll reveals
let t = fs.readFileSync('public/services.html', 'utf8');
const before = t;

// Page header
t = t.replace(
  `<div class="container text-center">
            <h1 class="page-title">Data Collection & Annotation Services</h1>
            <p class="page-subtitle">Execution-focused service lines for structured collection, annotation, and delivery.</p>
        </div>`,
  `<div class="container text-center">
            <h1 class="page-title reveal-on-scroll">Data Collection & Annotation Services</h1>
            <p class="page-subtitle reveal-on-scroll" data-delay="80">Execution-focused service lines for structured collection, annotation, and delivery.</p>
        </div>`
);

// Service detail sections — whole section reveals, then features stagger
t = t.replace(
  /<section id="([^"]+)" class="service-detail-section section-video-bg">/g,
  (m, id) => `<section id="${id}" class="service-detail-section section-video-bg reveal-on-scroll">`
);

// Service headers
t = t.replace(
  /<div class="service-detail-header">\s*\n\s*<h2>/g,
  `<div class="service-detail-header reveal-on-scroll" data-delay="40">\n                <h2>`
);

// Feature cards — staggered 0/90/180/270/360 within each grid
// Process each service-content-grid block separately
t = t.replace(
  /<div class="service-content-grid">([\s\S]*?)<\/div>/g,
  (block, inner) => {
    let i = 0;
    const updated = inner.replace(/<div class="service-feature">/g, () => {
      const delay = i * 90;
      i++;
      return `<div class="service-feature reveal-on-scroll" data-delay="${delay}">`;
    });
    return `<div class="service-content-grid">${updated}</div>`;
  }
);

// Priority notes + CTA rows
t = t.replace(
  /<p class="service-priority-note">/g,
  `<p class="service-priority-note reveal-on-scroll" data-delay="120">`
);
t = t.replace(
  /<div class="service-cta-row">/g,
  `<div class="service-cta-row reveal-on-scroll" data-delay="160">`
);

fs.writeFileSync('public/services.html', t, 'utf8');
console.log('services.html changed', t !== before);

// Count reveals
const reveals = (t.match(/reveal-on-scroll/g) || []).length;
const features = (t.match(/service-feature reveal-on-scroll/g) || []).length;
console.log('reveal-on-scroll count', reveals, 'service-feature reveals', features);

// ai-data-services page — similar treatment if it has static cards
let ads = fs.readFileSync('public/ai-data-services.html', 'utf8');
const adsBefore = ads;
ads = ads.replace(
  /<div class="service-feature">/g,
  (m, offset, str) => {
    // count within file simply by replacing all with incremental via a counter
    return m; // handled below
  }
);
// simpler: add reveal to all service-feature and dossier-like blocks
let featureIdx = 0;
ads = ads.replace(/<div class="(service-feature|dossier-card|capability-card|feature-card)([^"]*)">/g, (m, base, rest) => {
  if (/reveal-on-scroll|animate-on-scroll/.test(rest)) return m;
  const delay = (featureIdx++ % 6) * 80;
  return `<div class="${base}${rest} reveal-on-scroll" data-delay="${delay}">`;
});
if (ads !== adsBefore) {
  fs.writeFileSync('public/ai-data-services.html', ads, 'utf8');
  console.log('ai-data-services polished');
} else {
  console.log('ai-data-services no service-feature pattern');
}

// about / process / philosophy: value cards + process steps
for (const f of ['about.html', 'process.html', 'philosophy.html', 'contact.html']) {
  let html = fs.readFileSync('public/' + f, 'utf8');
  const b = html;
  let n = 0;
  html = html.replace(/<div class="(value-card|process-step|why-card|principle-tilt-card)([^"]*)"/g, (m, base, rest) => {
    if (/reveal-on-scroll|animate-on-scroll/.test(rest)) return m;
    const delay = (n++ % 6) * 90;
    return `<div class="${base}${rest} reveal-on-scroll" data-delay="${delay}"`;
  });
  if (html !== b) {
    fs.writeFileSync('public/' + f, html, 'utf8');
    console.log('revealed cards in', f);
  }
}

console.log('done');
