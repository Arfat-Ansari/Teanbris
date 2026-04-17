const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, 'public', 'account');
const folders = ['vendor', 'company', 'individual'];

folders.forEach(folder => {
    const dir = path.join(baseDir, folder);
    if (!fs.existsSync(dir)) return;

    const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));

    files.forEach(file => {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        let modified = false;

        // Fix requireAuth
        if (content.includes('requireAuth()')) {
            content = content.replace(/requireAuth\(\)/g, "requireAuth('../../auth.html')");
            modified = true;
        }

        // Fix Portal Badge
        const properName = folder.charAt(0).toUpperCase() + folder.slice(1) + ' Portal';
        // Some might literally say '<span class="portal-badge">Vendor Portal</span>'
        const badgeRegex1 = /<span class="portal-badge">Vendor Portal<\/span>/g;
        if (badgeRegex1.test(content)) {
            content = content.replace(badgeRegex1, '<span class="portal-badge">' + properName + '</span>');
            modified = true;
        }

        // Just in case it has the ID version (index.html had <span class="portal-badge" id="portal-badge">Portal</span>)
        // Which dynamically gets updated anyway, but we can update static elements.
        const badgeRegex2 = /<span class="portal-badge" id="portal-badge">.*?<\/span>/g;
        if (badgeRegex2.test(content)) {
            content = content.replace(badgeRegex2, '<span class="portal-badge" id="portal-badge">' + properName + '</span>');
            modified = true;
        }

        if (modified) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log('Updated ' + filePath);
        }
    });
});

console.log('Done applying fixes.');
