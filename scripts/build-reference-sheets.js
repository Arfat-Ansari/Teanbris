const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const sharp = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'sharp'));
const reportRoot = path.join(projectRoot, 'reports', 'reference-audit');
const screenshotRoot = path.join(reportRoot, 'screenshots');
const sheetRoot = path.join(reportRoot, 'contact-sheets');
const data = JSON.parse(fs.readFileSync(path.join(reportRoot, 'reference-data.json'), 'utf8'));

const cellWidth = 360;
const imageHeight = 250;
const labelHeight = 34;
const columns = 4;
const rows = 3;
const perSheet = columns * rows;

function xmlEscape(value) {
  return String(value).replace(/[<>&'\"]/g, (character) => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    "'": '&apos;',
    '"': '&quot;'
  })[character]);
}

async function buildCell(item, index) {
  const screenshotPath = path.join(projectRoot, item.screenshot);
  const image = await sharp(screenshotPath)
    .resize(cellWidth, imageHeight, { fit: 'cover', position: 'top' })
    .jpeg({ quality: 80 })
    .toBuffer();
  const status = item.ok ? String(item.status || 'OK') : `FAIL ${item.status || ''}`.trim();
  const label = Buffer.from(`
    <svg width="${cellWidth}" height="${labelHeight}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#0c1118"/>
      <text x="12" y="22" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#f5f7fa">${index + 1}. ${xmlEscape(item.domain)}</text>
      <text x="348" y="22" text-anchor="end" font-family="Arial, sans-serif" font-size="11" fill="${item.ok ? '#71e6cf' : '#ff8e8e'}">${xmlEscape(status)}</text>
    </svg>
  `);
  return sharp({
    create: {
      width: cellWidth,
      height: imageHeight + labelHeight,
      channels: 3,
      background: '#0c1118'
    }
  }).composite([
    { input: image, top: 0, left: 0 },
    { input: label, top: imageHeight, left: 0 }
  ]).jpeg({ quality: 86 }).toBuffer();
}

async function main() {
  await fs.promises.mkdir(sheetRoot, { recursive: true });
  for (let offset = 0; offset < data.results.length; offset += perSheet) {
    const group = data.results.slice(offset, offset + perSheet);
    const cells = await Promise.all(group.map((item, groupIndex) => buildCell(item, offset + groupIndex)));
    const canvas = sharp({
      create: {
        width: cellWidth * columns,
        height: (imageHeight + labelHeight) * rows,
        channels: 3,
        background: '#05080c'
      }
    });
    const composites = cells.map((input, index) => ({
      input,
      left: (index % columns) * cellWidth,
      top: Math.floor(index / columns) * (imageHeight + labelHeight)
    }));
    const sheetNumber = String(Math.floor(offset / perSheet) + 1).padStart(2, '0');
    await canvas.composite(composites).jpeg({ quality: 88 }).toFile(path.join(sheetRoot, `reference-sheet-${sheetNumber}.jpg`));
  }
  console.log(`Created ${Math.ceil(data.results.length / perSheet)} contact sheets in ${path.relative(projectRoot, sheetRoot)}.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
