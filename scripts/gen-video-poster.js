const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Spec §5.4: dark poster WebP ≤40KB for background videos
const W = 1280;
const H = 720;

async function main() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0a0a12"/>
        <stop offset="55%" stop-color="#0c0d18"/>
        <stop offset="100%" stop-color="#12081c"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <circle cx="980" cy="180" r="220" fill="#7e22ce" opacity="0.12"/>
    <circle cx="220" cy="560" r="180" fill="#6366f1" opacity="0.10"/>
  </svg>`;

  const out = path.join('public', 'video-poster.webp');
  await sharp(Buffer.from(svg)).webp({ quality: 70 }).toFile(out);
  const size = fs.statSync(out).size;
  console.log('poster', out, size + ' bytes', size <= 40 * 1024 ? 'OK<=40KB' : 'TOO BIG');

  // Replace footer-logo posters with proper video-poster
  const files = fs.readdirSync('public').filter((f) => f.endsWith('.html'));
  for (const f of files) {
    let t = fs.readFileSync(path.join('public', f), 'utf8');
    if (!t.includes('poster="footer-logo.webp"') && !t.includes('<video')) continue;
    t = t.replace(/poster="footer-logo\.webp"/g, 'poster="video-poster.webp"');
    // add poster if missing
    t = t.replace(/<video\b(?![^>]*poster=)([^>]*?)>/gi, (m, attrs) => `<video poster="video-poster.webp"${attrs}>`);
    fs.writeFileSync(path.join('public', f), t, 'utf8');
    console.log('poster wired', f);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
