const fs = require('fs');
const html = fs.readFileSync('public/admin.html', 'utf8');

// Collect id="..." attributes
const ids = new Set();
const idRe = /\bid=["']([^"']+)["']/g;
let m;
while ((m = idRe.exec(html))) ids.add(m[1]);

// Collect getElementById('...') usages
const used = new Map();
const useRe = /getElementById\(\s*['"]([^'"]+)['"]\s*\)/g;
while ((m = useRe.exec(html))) {
  const id = m[1];
  const line = html.slice(0, m.index).split('\n').length;
  if (!used.has(id)) used.set(id, []);
  used.get(id).push(line);
}

// Template-literal panel-${...} skip
const missing = [];
for (const [id, lines] of used) {
  if (id.includes('${')) continue;
  if (!ids.has(id)) missing.push({ id, lines });
}

console.log('Total ids in HTML:', ids.size);
console.log('Unique getElementById targets:', used.size);
console.log('MISSING ids referenced by JS:');
if (!missing.length) console.log('  (none)');
missing.forEach((x) => console.log('  ' + x.id + ' @ lines ' + x.lines.join(',')));

// querySelector data-attr checks
const qs = new Map();
const qsRe = /querySelector(?:All)?\(\s*[`'"]([^`'"]+)[`'"]\s*\)/g;
while ((m = qsRe.exec(html))) {
  const sel = m[1];
  const line = html.slice(0, m.index).split('\n').length;
  if (!qs.has(sel)) qs.set(sel, []);
  qs.get(sel).push(line);
}
console.log('\nquerySelector selectors sample (first 40):');
[...qs.keys()].slice(0, 40).forEach((s) => console.log(' ', s));
