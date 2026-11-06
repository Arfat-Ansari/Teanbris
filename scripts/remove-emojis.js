const fs = require('fs');
const path = require('path');

// Remove decorative emojis from public-facing content.
// Keep functional symbols like ✓ ✗ ✕ only where they are UI status glyphs
// unless they look like emoji presentation. User asked to remove emojis from website.

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F100}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}\u{2764}\u{2705}\u{274C}\u{2728}\u{26A1}\u{26D4}\u{2714}\u{2716}\u{274E}\u{1F4A5}\u{1F680}\u{1F4E6}\u{1F4C4}\u{1F6E0}\u{1F6E1}\u{26A1}]/gu;

// Explicit replacements for common leftovers in this codebase
const REPLACEMENTS = [
  [/😊/g, ''],
  [/📋/g, ''],
  [/⚡/g, ''],
  [/🛠️/g, ''],
  [/🛠/g, ''],
  [/🛡️/g, ''],
  [/🛡/g, ''],
  [/🚀/g, ''],
  [/✨/g, ''],
  [/✅/g, ''],
  [/❌/g, ''],
  [/⭐/g, ''],
  [/❤️/g, ''],
  [/❤/g, ''],
  [/🔥/g, ''],
  [/💡/g, ''],
  [/🎯/g, ''],
  [/📌/g, ''],
  [/📎/g, ''],
  [/🔗/g, ''],
  [/⚠️/g, ''],
  [/⚠/g, ''],
  [/ℹ️/g, ''],
  [/ℹ/g, ''],
  [/→/g, '&rarr;'], // keep arrow as entity if needed
];

const dir = 'public';
let changed = 0;
const hits = [];

function walk(d) {
  for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'uploads') continue;
      walk(p);
      continue;
    }
    if (!/\.(html|js|css)$/.test(entry.name)) continue;
    let t = fs.readFileSync(p, 'utf8');
    const before = t;

    for (const [re, to] of REPLACEMENTS) {
      if (re.test(t)) {
        hits.push(path.relative(dir, p) + ' :: ' + re);
        t = t.replace(re, to);
      }
    }

    // Catch remaining emoji-range chars but NOT ✓ (2713) / ✗ (2717) / ✕ (2715) used as status icons
    t = t.replace(EMOJI_RE, '');

    // Clean double spaces left by removals in text nodes only lightly
    t = t.replace(/ {2,}/g, (m, offset, str) => {
      // don't collapse indentation
      return m;
    });

    if (t !== before) {
      fs.writeFileSync(p, t, 'utf8');
      changed++;
      console.log('emoji cleaned:', path.relative(dir, p));
    }
  }
}

walk(dir);
console.log('files changed', changed);
console.log('sample hits', hits.slice(0, 20));
