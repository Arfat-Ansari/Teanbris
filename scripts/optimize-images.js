const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = process.cwd();
const publicDir = path.join(root, 'public');

const imageTargets = [
    'logo.png',
    'logo.jpg',
    'footer-logo.jpg'
];

async function optimizeImage(relativePath) {
    const inputPath = path.join(publicDir, relativePath);
    const parsed = path.parse(inputPath);
    const outputPath = path.join(parsed.dir, `${parsed.name}.webp`);

    if (!fs.existsSync(inputPath)) {
        console.warn(`Skipping missing file: ${relativePath}`);
        return;
    }

    await sharp(inputPath)
        .rotate()
        .webp({ quality: 78, effort: 5 })
        .toFile(outputPath);

    const originalBytes = fs.statSync(inputPath).size;
    const optimizedBytes = fs.statSync(outputPath).size;
    const savings = ((1 - optimizedBytes / originalBytes) * 100).toFixed(2);
    console.log(`${relativePath} -> ${path.basename(outputPath)} (${savings}% smaller)`);
}

async function run() {
    for (const target of imageTargets) {
        await optimizeImage(target);
    }
}

run().catch((error) => {
    console.error('Image optimization failed:', error);
    process.exit(1);
});
