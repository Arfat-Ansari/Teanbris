const fs = require('fs');
const path = require('path');

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== '.git') {
      scanDir(fullPath);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        // Look for text lines outside script/style tags with //
        if (line.includes('//') && !line.includes('https://') && !line.includes('http://') && !line.includes('//www.') && !line.includes('<script') && !line.includes('<!--') && !line.trim().startsWith('//')) {
          const textOnly = line.replace(/<[^>]+>/g, '').trim();
          if (textOnly.includes('//')) {
            console.log(`${path.relative(process.cwd(), fullPath)}:${idx + 1} -> ${textOnly}`);
          }
        }
      });
    }
  }
}

scanDir(path.join(process.cwd(), 'public'));
