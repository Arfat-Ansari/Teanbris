const fs = require('fs');
const path = require('path');

const gTagSnippet = `    <!-- Google tag (gtag.js) -->
    <script async src="https://www.googletagmanager.com/gtag/js?id=G-6FG6VE0F42"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());

      gtag('config', 'G-6FG6VE0F42');
    </script>
`;

function getHtmlFiles(dir) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    const list = fs.readdirSync(dir, { withFileTypes: true });
    for (const dirent of list) {
        const fullPath = path.join(dir, dirent.name);
        if (dirent.isDirectory()) {
            if (dirent.name !== 'node_modules' && dirent.name !== '.mimocode') {
                results = results.concat(getHtmlFiles(fullPath));
            }
        } else if (dirent.isFile() && dirent.name.endsWith('.html')) {
            if (!dirent.name.startsWith('google') && !dirent.name.includes('verification')) {
                results.push(fullPath);
            }
        }
    }
    return results;
}

const targetDirs = [
    path.join(__dirname, '..', 'public'),
    path.join(__dirname, '..', 'teanbris-studio-main', 'public')
];

let targetFiles = [];
for (const dir of targetDirs) {
    targetFiles = targetFiles.concat(getHtmlFiles(dir));
}

console.log(`Found ${targetFiles.length} HTML candidate files.`);

let updatedCount = 0;
let alreadyHasTagCount = 0;

for (const filePath of targetFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Check if tag is already present
    if (content.includes('G-6FG6VE0F42') || content.includes('gtag/js?id=')) {
        console.log(`[SKIP - Already present] ${path.relative(path.join(__dirname, '..'), filePath)}`);
        alreadyHasTagCount++;
        continue;
    }

    // Match <head> or <head ...>
    const headRegex = /(<head(?:\s[^>]*)?>)/i;
    if (!headRegex.test(content)) {
        console.log(`[SKIP - No <head>] ${path.relative(path.join(__dirname, '..'), filePath)}`);
        continue;
    }

    const updatedContent = content.replace(headRegex, `$1\n${gTagSnippet}`);
    fs.writeFileSync(filePath, updatedContent, 'utf8');
    console.log(`[ADDED TAG] ${path.relative(path.join(__dirname, '..'), filePath)}`);
    updatedCount++;
}

console.log(`\nSummary: Added tag to ${updatedCount} files. Skipped ${alreadyHasTagCount} files.`);
