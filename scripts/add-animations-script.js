const fs = require('fs');
const path = require('path');

const files = [
  'index.html', 'about.html', 'services.html', 'process.html',
  'philosophy.html', 'portfolio.html', 'ai-data-services.html',
  'contact.html', 'thank-you.html', 'projects.html'
];

let added = 0;
for (const f of files) {
  const p = path.join('public', f);
  if (!fs.existsSync(p)) continue;
  let t = fs.readFileSync(p, 'utf8');
  if (t.includes('animations.js')) {
    console.log('already has animations.js:', f);
    continue;
  }
  // Insert before </body> or before last script if needed
  if (t.includes('</body>')) {
    t = t.replace('</body>', '    <script src="animations.js" defer></script>\n</body>');
    fs.writeFileSync(p, t, 'utf8');
    added++;
    console.log('added animations.js:', f);
  } else {
    console.log('no </body>:', f);
  }
}
console.log('added to', added, 'pages');
