const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else {
            results.push(file);
        }
    });
    return results;
}

const files = walk('public');
files.forEach(file => {
    if (file.endsWith('.html') || file.endsWith('.js')) {
        let content = fs.readFileSync(file, 'utf8');
        let modified = false;

        // Replace references to vendor-login.html
        if (content.includes('vendor-login.html')) {
            content = content.replace(/vendor-login\.html/g, 'auth.html');
            modified = true;
        }

        if (content.includes('>For Vendors<')) {
            content = content.replace(/>For Vendors</g, '>Login / Register<');
            modified = true;
        }

        if (content.includes("'For Vendors'")) {
            content = content.replace(/'For Vendors'/g, "'Login / Register'");
            modified = true;
        }

        if (file.endsWith('firebase-auth.js')) {
            if (content.includes('btn.textContent = \'For Vendors\';')) {
                content = content.replace(/btn\.textContent = 'For Vendors';/g, "btn.textContent = 'Login / Register';");
                modified = true;
            }
        }

        // Remove registration.js script references in ALL html files
        if (content.includes('<script src="registration.js" defer></script>')) {
            content = content.replace(/<script src="registration\.js" defer><\/script>/g, '');
            modified = true;
        }

        // Remove registration.css style references in ALL html files
        if (content.includes('<link rel="stylesheet" href="registration.css">')) {
            content = content.replace(/<link rel="stylesheet" href="registration\.css">/g, '');
            modified = true;
        }

        if (modified) {
            fs.writeFileSync(file, content, 'utf8');
            console.log('Updated ' + file);
        }
    }
});
console.log('Update Complete.');
