const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, 'public');
const accountFolders = [
    path.join(baseDir, 'account', 'vendor'),
    path.join(baseDir, 'account', 'individual'),
    path.join(baseDir, 'account', 'company')
];

const filesToCopy = [
    { src: 'vendor-dashboard.html', dest: 'index.html' },
    { src: 'vendor-projects.html', dest: 'projects.html' },
    { src: 'vendor-my-projects.html', dest: 'my-projects.html' },
    { src: 'vendor-submit-work.html', dest: 'submit-work.html' },
    { src: 'vendor-messages.html', dest: 'messages.html' },
    { src: 'vendor-profile.html', dest: 'profile.html' }
];

accountFolders.forEach(folder => {
    // Ensure folder exists
    if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });

    filesToCopy.forEach(f => {
        const srcPath = path.join(baseDir, f.src);
        if (fs.existsSync(srcPath)) {
            let content = fs.readFileSync(srcPath, 'utf8');

            // 1. Update Asset Paths
            content = content.replace(/href="vendor-portal\.css"/g, 'href="../../vendor-portal.css"');
            content = content.replace(/href="logo\.png"/g, 'href="../../logo.png"');
            content = content.replace(/src="logo\.png"/g, 'src="../../logo.png"');
            content = content.replace(/src="vendor-portal\.js"/g, 'src="../../vendor-portal.js"');
            content = content.replace(/src="user-auth-ui\.js"/g, 'src="../../user-auth-ui.js"');
            content = content.replace(/src="firebase-auth\.js"/g, 'src="../../firebase-auth.js"');

            // auth / root redirects
            content = content.replace(/href="auth\.html"/g, 'href="../../auth.html"');
            content = content.replace(/href='auth\.html'/g, "href='../../auth.html'");
            content = content.replace(/window\.location\.href\s*=\s*['"]auth\.html['"]/g, "window.location.href = '../../auth.html'");
            content = content.replace(/window\.location\.href\s*=\s*['"]index\.html['"]/g, "window.location.href = '../../index.html'");

            // 2. Update Navbar Internal Links
            content = content.replace(/href="vendor-dashboard\.html"/g, 'href="index.html"');
            content = content.replace(/href="vendor-projects\.html"/g, 'href="projects.html"');
            content = content.replace(/href="vendor-my-projects\.html"/g, 'href="my-projects.html"');
            content = content.replace(/href="vendor-submit-work\.html"/g, 'href="submit-work.html"');
            content = content.replace(/href="vendor-messages\.html"/g, 'href="messages.html"');
            content = content.replace(/href="vendor-profile\.html"/g, 'href="profile.html"');

            const destPath = path.join(folder, f.dest);
            fs.writeFileSync(destPath, content, 'utf8');
            console.log(`Created: ${destPath}`);
        }
    });
});
console.log('Dashboard creation complete.');
