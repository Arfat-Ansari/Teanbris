const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'public');
const destDir = path.join(__dirname, '..', 'teanbris-studio-main', 'public');

if (!fs.existsSync(destDir)) {
    console.error('Destination directory does not exist:', destDir);
    process.exit(1);
}

const filesToSync = [
    'index.html',
    'homepage-2026.css',
    'homepage-2026.js',
    'teanbris-flagship-dark.css',
    'teanbris-flagship-v3.css',
    'app-os.css',
    'app-os-shell.js',
    'artifact-bench.js',
    'site-system-2026.css',
    'site-shell-2026.js',
    'legal-pages.css',
    'teanbris-data-field.svg',
    'app-shell-2026.css',
    'app-shell-2026.js',
    'projects.html',
    'home-projects.js',
    'admin.html',
    'admin-setup.html',
    'about.html',
    'arfat-ansari.html',
    '404.html',
    'about-modern.css',
    'services.html',
    'process.html',
    'contact.html',
    'auth.html',
    'auth.js',
    'vendor-portal.js',
    'firebase-config.js',
    'portal.html',
    'portal.js',
    'portal-helpers.js',
    'vendor-ops.html',
    'vendor-ops.js',
    'vendor-ops.css',
    'partner-intake.html',
    'partner-intake.js',
    'contact-form.js',
    'document-workflow.css',
    'project-agreement.html',
    'project-agreement.js',
    'invoice.html',
    'invoice.js',
    'about-3d.js',
    'privacy.html',
    'terms.html',
    'philosophy.html',
    'ai-data-services.html',
    'speech-data-collection.html',
    'image-video-annotation.html',
    'human-evaluation-rlhf.html',
    'ai-data-quality-assurance.html',
    'chatbot.js',
    'site-config.js',
    'service-dossier-modal.js',
    'styles.css',
    'animations.css',
    'animations.js',
    'admin-base.css',
    'vendor-portal.css',
    'registration.css',
    'thank-you.html',
    'reset-password.html',
    'sitemap.xml',
    'interactive-showcase.js',
    '_headers',
    '_redirects'
];

filesToSync.forEach(file => {
    const srcFile = path.join(srcDir, file);
    const destFile = path.join(destDir, file);

    if (fs.existsSync(srcFile)) {
        fs.copyFileSync(srcFile, destFile);
        console.log(`Synced ${file} -> teanbris-studio-main/public/${file}`);
    } else {
        console.warn(`Source file not found: ${srcFile}`);
    }
});

const directoriesToSync = ['account', 'assets', 'driver-images'];
directoriesToSync.forEach((directory) => {
    const sourceDirectory = path.join(srcDir, directory);
    const destinationDirectory = path.join(destDir, directory);
    if (!fs.existsSync(sourceDirectory)) return;
    fs.cpSync(sourceDirectory, destinationDirectory, { recursive: true, force: true });
    console.log(`Synced ${directory}/ -> teanbris-studio-main/public/${directory}/`);
});

// Sync subfolder js/motion.js if exists
const srcMotion = path.join(srcDir, 'js', 'motion.js');
const destMotionDir = path.join(destDir, 'js');
if (fs.existsSync(srcMotion)) {
    if (!fs.existsSync(destMotionDir)) {
        fs.mkdirSync(destMotionDir, { recursive: true });
    }
    fs.copyFileSync(srcMotion, path.join(destMotionDir, 'motion.js'));
    console.log(`Synced js/motion.js -> teanbris-studio-main/public/js/motion.js`);
}

console.log('Synchronization complete!');
