const fs = require('fs');
const path = require('path');

// Scan for remaining emoji-like characters in public HTML/JS/CSS
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}\u{2764}\u{2705}\u{274C}\u{2728}\u{26A1}]/gu;
// Allow checkmarks and close X as UI glyphs
const ALLOW = new Set(['✓', '✗', '✕', '×', '→', '↗', '←']);

const dir = 'public';
const found = [];

function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (e.name === 'uploads') continue;
      walk(p);
      continue;
    }
    if (!/\.(html|js|css)$/.test(e.name)) continue;
    const t = fs.readFileSync(p, 'utf8');
    const lines = t.split(/\r?\n/);
    lines.forEach((line, i) => {
      const matches = line.match(EMOJI);
      if (matches) {
        const filtered = matches.filter((m) => !ALLOW.has(m));
        if (filtered.length) {
          found.push({ file: path.relative(dir, p), line: i + 1, chars: filtered.join(''), snippet: line.trim().slice(0, 100) });
        }
      }
    });
  }
}
walk(dir);
console.log('Remaining emoji-like:', found.length);
found.slice(0, 40).forEach((f) => console.log(f.file + ':' + f.line, JSON.stringify(f.chars), f.snippet));
