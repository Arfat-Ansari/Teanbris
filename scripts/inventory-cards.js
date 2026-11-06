const fs = require('fs');
const path = require('path');

// Inventory card-like class names used in HTML
const dir = 'public';
const counts = {};
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (e.name === 'uploads') continue;
      walk(p);
      continue;
    }
    if (!e.name.endsWith('.html')) continue;
    const t = fs.readFileSync(p, 'utf8');
    const re = /class="([^"]*)"/g;
    let m;
    while ((m = re.exec(t))) {
      m[1].split(/\s+/).forEach((cls) => {
        if (/card|tile|panel|stat|grid-item/i.test(cls)) {
          counts[cls] = (counts[cls] || 0) + 1;
        }
      });
    }
  }
}
walk(dir);
const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
console.log('Card-related classes:');
sorted.forEach(([k, v]) => console.log(String(v).padStart(4), k));
