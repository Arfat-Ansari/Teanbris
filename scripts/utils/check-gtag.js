const fs = require('fs');
const path = require('path');

const GOOGLE_TAG = `<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-6FG6VE0F42"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'G-6FG6VE0F42');
</script>`;

function checkDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== '.git') {
      checkDir(fullPath);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (!content.includes('G-6FG6VE0F42')) {
        console.log('MISSING Google Tag:', path.relative(process.cwd(), fullPath));
      }
    }
  }
}

checkDir(path.join(process.cwd(), 'public'));
checkDir(path.join(process.cwd(), 'teanbris-studio-main', 'public'));
