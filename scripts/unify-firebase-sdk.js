const fs = require('fs');
const path = require('path');

const VERSION = '10.12.2';
const dir = 'public';
let updated = 0;

function walk(d) {
  for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'uploads' || entry.name === 'node_modules') continue;
      walk(p);
      continue;
    }
    if (!/\.(html|js)$/.test(entry.name)) continue;
    let t = fs.readFileSync(p, 'utf8');
    if (!t.includes('gstatic.com/firebasejs/')) continue;
    const before = t;
    t = t.replace(/gstatic\.com\/firebasejs\/10\.\d+\.\d+\//g, `gstatic.com/firebasejs/${VERSION}/`);
    if (t !== before) {
      fs.writeFileSync(p, t, 'utf8');
      updated++;
      console.log('sdk unified:', path.relative(dir, p));
    }
  }
}

walk(dir);
console.log('files updated', updated);

// Verify no mixed versions remain
const leftover = [];
function verify(d) {
  for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'uploads') continue;
      verify(p);
      continue;
    }
    if (!/\.(html|js)$/.test(entry.name)) continue;
    const t = fs.readFileSync(p, 'utf8');
    const m = t.match(/firebasejs\/(10\.\d+\.\d+)/g);
    if (m) {
      const versions = [...new Set(m.map((x) => x.split('/')[1]))];
      if (versions.some((v) => v !== VERSION)) {
        leftover.push(path.relative(dir, p) + ': ' + versions.join(','));
      }
    }
  }
}
verify(dir);
console.log('leftover mismatches:', leftover.length ? leftover : '(none)');
