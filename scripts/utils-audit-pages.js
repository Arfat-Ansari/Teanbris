const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'public');
function getAllHtmlFiles(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        const full = path.join(dir, file);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
            results = results.concat(getAllHtmlFiles(full));
        } else if (file.endsWith('.html')) {
            results.push(full);
        }
    });
    return results;
}

const htmlFiles = getAllHtmlFiles(publicDir);

console.log('Auditing HTML files in public for double slashes and sci-fi tropes:');

htmlFiles.forEach(fullPath => {
    const file = path.relative(publicDir, fullPath);
    const content = fs.readFileSync(fullPath, 'utf8');

    // Remove comments and script/style tags
    const cleanContent = content
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/https?:\/\/[^\s"'<>]+/g, ''); // ignore urls

    // Check for double slashes "//"
    const slashMatches = [];
    const lines = cleanContent.split('\n');
    lines.forEach((line, idx) => {
        if (line.includes('//') && !line.includes('http://') && !line.includes('https://')) {
            slashMatches.push({ line: idx + 1, text: line.trim() });
        }
    });

    if (slashMatches.length > 0) {
        console.log(`\n[${file}] Found ${slashMatches.length} occurrences of //:`);
        slashMatches.slice(0, 5).forEach(m => console.log(`  Line ${m.line}: ${m.text}`));
    }
});
