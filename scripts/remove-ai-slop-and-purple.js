const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'public');
const htmlFiles = fs.readdirSync(publicDir).filter(f => f.endsWith('.html'));

let totalChanges = 0;

htmlFiles.forEach(file => {
    const filePath = path.join(publicDir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // 1. Remove inline purple styling from Creative Services navbar link
    // Replace: style="color: #c084fc; font-weight: 500;" or similar
    content = content.replace(
        /<li><a href="https:\/\/services\.teanbrisstudio\.in" class="nav-link" target="_blank" rel="noopener noreferrer" style="color:\s*#c084fc;\s*font-weight:\s*500;">Creative Services<\/a><\/li>/g,
        '<li><a href="https://services.teanbrisstudio.in" class="nav-link" target="_blank" rel="noopener noreferrer">Creative Services</a></li>'
    );

    // 2. Remove other inline #c084fc in footer / links
    content = content.replace(/style="color:\s*#c084fc;"/g, 'style="color: #e2e8f0;"');
    content = content.replace(/style="color:#c084fc;"/g, 'style="color: #e2e8f0;"');
    content = content.replace(/color:\s*#c084fc/g, 'color: #e2e8f0');

    // 3. In portfolio.html callout:
    content = content.replace(/rgba\(192,\s*132,\s*252,\s*0\.45\)/g, 'rgba(255, 255, 255, 0.22)');
    content = content.replace(/rgba\(168,\s*85,\s*247,\s*0\.06\)/g, 'rgba(255, 255, 255, 0.03)');
    content = content.replace(/rgba\(168,\s*85,\s*247,\s*0\.2\)/g, 'rgba(255, 255, 255, 0.1)');

    // 4. In auth.html:
    if (file === 'auth.html') {
        content = content.replace(/background:\s*rgba\(147,\s*51,\s*234,\s*0\.15\);/g, 'background: rgba(255, 255, 255, 0.08);');
        content = content.replace(/border-color:\s*#a855f7;/g, 'border-color: rgba(255, 255, 255, 0.6);');
        content = content.replace(/stroke:\s*#a855f7;/g, 'stroke: #ffffff;');
        content = content.replace(/border-top-color:\s*#a855f7;/g, 'border-top-color: #ffffff;');
        content = content.replace(/border:\s*3px solid rgba\(168,\s*85,\s*247,\s*0\.15\);/g, 'border: 3px solid rgba(255, 255, 255, 0.15);');
        content = content.replace(/background:\s*linear-gradient\(135deg,\s*#a855f7,\s*#6366f1\);/g, 'background: linear-gradient(135deg, #334155, #1e293b);');
        content = content.replace(/background:\s*#7e22ce;/g, 'background: rgba(255, 255, 255, 0.2);');
        content = content.replace(/outline:\s*2px solid #c084fc;/g, 'outline: 2px solid #ffffff;');
        content = content.replace(/box-shadow:\s*0 6px 24px rgba\(168,\s*85,\s*247,\s*0\.3\);/g, 'box-shadow: 0 6px 24px rgba(255, 255, 255, 0.15);');
        content = content.replace(/background:\s*linear-gradient\(135deg,\s*#9333ea,\s*#4f46e5\);/g, 'background: linear-gradient(135deg, #475569, #334155);');
        content = content.replace(/background:linear-gradient\(135deg,#a855f7,#6366f1\)/g, 'background:linear-gradient(135deg,#334155,#1e293b);border:1px solid rgba(255,255,255,0.2)');
    }

    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Updated: ${file}`);
        totalChanges++;
    }
});

console.log(`Finished processing HTML files. Total files updated: ${totalChanges}`);
