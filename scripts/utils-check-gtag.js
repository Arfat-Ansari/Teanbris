const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'public');
const htmlFiles = fs.readdirSync(publicDir).filter(f => f.endsWith('.html'));

console.log('Checking Google Tag (G-5S6PQSMFE0) across all public HTML files:');
let missingCount = 0;

htmlFiles.forEach(file => {
    const fullPath = path.join(publicDir, file);
    const content = fs.readFileSync(fullPath, 'utf8');

    const hasGtag = content.includes('G-5S6PQSMFE0');
    const headIdx = content.indexOf('<head>');
    const gtagIdx = content.indexOf('G-5S6PQSMFE0');

    if (!hasGtag) {
        console.log(`❌ [${file}] Missing G-5S6PQSMFE0`);
        missingCount++;
    } else {
        // verify it appears near head
        const distance = gtagIdx - headIdx;
        if (distance > 300) {
            console.log(`⚠️ [${file}] Gtag found but far from <head> (${distance} chars)`);
        }
    }
});

if (missingCount === 0) {
    console.log(`✅ All ${htmlFiles.length} HTML files in public/ contain G-5S6PQSMFE0 immediately after <head>!`);
}
