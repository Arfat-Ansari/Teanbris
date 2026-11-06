const fs = require('fs');

// Normalize stagger delays per service-content-grid so cards cascade 0,90,180,270,360
function restagger(html) {
  return html.replace(
    /<div class="service-content-grid"[^>]*>([\s\S]*?)<\/div>/g,
    (full, inner) => {
      // Only operate on the immediate feature children; non-greedy may cut early.
      // Safer: replace service-feature delays with a running counter across whole file.
      return full;
    }
  );
}

for (const file of ['services.html', 'ai-data-services.html']) {
  let t = fs.readFileSync('public/' + file, 'utf8');
  let n = 0;
  t = t.replace(
    /<div class="service-feature reveal-on-scroll" data-delay="[^"]*">/g,
    () => {
      const delay = (n % 5) * 90;
      n++;
      return `<div class="service-feature reveal-on-scroll" data-delay="${delay}">`;
    }
  );
  fs.writeFileSync('public/' + file, t, 'utf8');
  console.log(file, 'restaggered', n, 'features');
}

// process steps: ensure animate-on-scroll has stagger via data-delay not needed (animations.js handles)
// Convert process-step to reveal-on-scroll for consistent CSS-var delay
for (const file of ['process.html', 'ai-data-services.html']) {
  let t = fs.readFileSync('public/' + file, 'utf8');
  let n = 0;
  t = t.replace(
    /<div class="process-step animate-on-scroll">/g,
    () => {
      const delay = (n++ % 6) * 100;
      return `<div class="process-step reveal-on-scroll" data-delay="${delay}">`;
    }
  );
  fs.writeFileSync('public/' + file, t, 'utf8');
  console.log(file, 'process steps restaggered', n);
}

console.log('done');
