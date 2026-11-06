const fs = require('fs');
const path = require('path');

const dir = 'public';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.html'));
const LEGAL_COL = `                    <div class="f-col">
                        <h3>Legal</h3>
                        <a href="/privacy">Privacy Policy</a>
                        <a href="/terms">Terms of Service</a>
                    </div>
`;

let updated = 0;
for (const f of files) {
  if (f === 'privacy.html' || f === 'terms.html') continue;
  const p = path.join(dir, f);
  let t = fs.readFileSync(p, 'utf8');
  if (!t.includes('footer-top')) continue;
  if (t.includes('/privacy')) continue;
  // insert Legal column before Connect column
  const marker = '                    <div class="f-col">\n                        <h3>Connect</h3>';
  const markerCRLF = marker.replace(/\n/g, '\r\n');
  if (t.includes(marker)) {
    t = t.replace(marker, LEGAL_COL + marker);
    fs.writeFileSync(p, t, 'utf8');
    updated++;
    console.log('legal col:', f);
  } else if (t.includes(markerCRLF)) {
    t = t.replace(markerCRLF, LEGAL_COL.replace(/\n/g, '\r\n') + markerCRLF);
    fs.writeFileSync(p, t, 'utf8');
    updated++;
    console.log('legal col CRLF:', f);
  } else {
    // try without exact indent
    const re = /(<div class="f-col">\s*<h3>Connect<\/h3>)/;
    if (re.test(t)) {
      t = t.replace(re, LEGAL_COL + '$1');
      fs.writeFileSync(p, t, 'utf8');
      updated++;
      console.log('legal col re:', f);
    } else {
      console.log('skip (no connect col):', f);
    }
  }
}
console.log('updated', updated);
