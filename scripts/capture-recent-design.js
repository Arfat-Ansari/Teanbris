const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const playwright = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'playwright'));
const sharp = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'sharp'));
const outputRoot = path.join(projectRoot, 'reports', 'reference-audit', 'current-design');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function main() {
  await fs.promises.mkdir(outputRoot, { recursive: true });
  const browser = await playwright.chromium.launch({ headless: true, executablePath: chromePath });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto('https://recent.design/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  for (let index = 0; index < 8; index += 1) {
    await page.mouse.wheel(0, 1300);
    await page.waitForTimeout(550);
  }
  const feed = await page.evaluate(() => {
    const seen = new Set();
    return Array.from(document.images)
      .map((image) => ({
        src: image.currentSrc || image.src,
        alt: image.alt || '',
        width: image.naturalWidth,
        height: image.naturalHeight
      }))
      .filter((item) => item.src.includes('cdn.recent.design/items/') && !seen.has(item.src) && seen.add(item.src))
      .slice(0, 30);
  });
  await page.screenshot({ path: path.join(outputRoot, 'recent-design-page.jpg'), type: 'jpeg', quality: 82, fullPage: false });
  await browser.close();

  const cells = [];
  for (let index = 0; index < feed.length; index += 1) {
    const item = feed[index];
    const response = await fetch(item.src);
    const source = Buffer.from(await response.arrayBuffer());
    const image = await sharp(source).resize(288, 210, { fit: 'cover', position: 'centre' }).jpeg({ quality: 80 }).toBuffer();
    const label = Buffer.from(`<svg width="288" height="28" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#0c1118"/><text x="10" y="19" font-family="Arial" font-size="12" font-weight="700" fill="#f5f7fa">${index + 1}. ${String(item.alt || 'Recent design').replace(/[&<>]/g, '')}</text></svg>`);
    cells.push(await sharp({ create: { width: 288, height: 238, channels: 3, background: '#0c1118' } })
      .composite([{ input: image, left: 0, top: 0 }, { input: label, left: 0, top: 210 }])
      .jpeg({ quality: 84 })
      .toBuffer());
  }
  const columns = 5;
  const rows = Math.ceil(cells.length / columns);
  await sharp({ create: { width: columns * 288, height: rows * 238, channels: 3, background: '#05080c' } })
    .composite(cells.map((input, index) => ({ input, left: (index % columns) * 288, top: Math.floor(index / columns) * 238 })))
    .jpeg({ quality: 88 })
    .toFile(path.join(outputRoot, 'recent-design-feed.jpg'));
  await fs.promises.writeFile(path.join(outputRoot, 'recent-design-feed.json'), `${JSON.stringify(feed, null, 2)}\n`, 'utf8');
  const heroReferences = [
    { name: 'Better Stack', url: 'https://pub-26e6aa63ed7942ecb7e9dbc72f09f164.r2.dev/heroes/better-stack.webp' },
    { name: 'Resend', url: 'https://pub-26e6aa63ed7942ecb7e9dbc72f09f164.r2.dev/heroes/resend.webp' },
    { name: 'Linear', url: 'https://pub-26e6aa63ed7942ecb7e9dbc72f09f164.r2.dev/heroes/linear.webp' },
    { name: 'Lambda', url: 'https://pub-26e6aa63ed7942ecb7e9dbc72f09f164.r2.dev/heroes/lambda.webp' }
  ];
  const heroCells = [];
  for (const hero of heroReferences) {
    const response = await fetch(hero.url);
    const source = Buffer.from(await response.arrayBuffer());
    const image = await sharp(source).resize(720, 500, { fit: 'cover', position: 'top' }).jpeg({ quality: 84 }).toBuffer();
    const label = Buffer.from(`<svg width="720" height="38" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#0c1118"/><text x="14" y="25" font-family="Arial" font-size="16" font-weight="700" fill="#f5f7fa">${hero.name}</text></svg>`);
    heroCells.push(await sharp({ create: { width: 720, height: 538, channels: 3, background: '#0c1118' } })
      .composite([{ input: image, left: 0, top: 0 }, { input: label, left: 0, top: 500 }])
      .jpeg({ quality: 86 })
      .toBuffer());
  }
  await sharp({ create: { width: 1440, height: 1076, channels: 3, background: '#05080c' } })
    .composite(heroCells.map((input, index) => ({ input, left: (index % 2) * 720, top: Math.floor(index / 2) * 538 })))
    .jpeg({ quality: 88 })
    .toFile(path.join(outputRoot, 'supahero-references.jpg'));
  console.log(`Captured ${feed.length} Recent.design items.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
