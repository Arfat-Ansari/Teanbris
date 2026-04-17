/**
 * Update HTML files to use Cloudinary URLs
 * Teanbris Studio - CDN Migration Script
 */

const fs = require('fs');
const path = require('path');

const PUBLIC_DIR = path.join(__dirname, 'public');
const CDN_DIR = path.join(__dirname, 'public-cdn');

// Cloudinary URLs mapping
const cloudinaryUrls = {
    "logo.png": "https://res.cloudinary.com/dvhqib73l/image/upload/v1768940664/Teanbris%20Web/logo.png",
    "logo.jpg": "https://res.cloudinary.com/dvhqib73l/image/upload/v1768940665/Teanbris%20Web/logo.jpg",
    "footer-logo.jpg": "https://res.cloudinary.com/dvhqib73l/image/upload/v1768940666/Teanbris%20Web/footer-logo.jpg",
    "styles.css": "https://res.cloudinary.com/dvhqib73l/raw/upload/v1768940667/Teanbris%20Web/styles.css",
    "animations.css": "https://res.cloudinary.com/dvhqib73l/raw/upload/v1768940668/Teanbris%20Web/animations.css",
    "chatbot.css": "https://res.cloudinary.com/dvhqib73l/raw/upload/v1768940669/Teanbris%20Web/chatbot.css",
    "script.js": "https://res.cloudinary.com/dvhqib73l/raw/upload/v1768940670/Teanbris%20Web/script.js",
    "animations.js": "https://res.cloudinary.com/dvhqib73l/raw/upload/v1768940670/Teanbris%20Web/animations.js",
    "chatbot.js": "https://res.cloudinary.com/dvhqib73l/raw/upload/v1768940671/Teanbris%20Web/chatbot.js",
    "site-config.js": "https://res.cloudinary.com/dvhqib73l/raw/upload/v1768940672/Teanbris%20Web/site-config.js",
    "supabase-auth.js": "https://res.cloudinary.com/dvhqib73l/raw/upload/v1768940673/Teanbris%20Web/supabase-auth.js",
    "user-auth-ui.js": "https://res.cloudinary.com/dvhqib73l/raw/upload/v1768940674/Teanbris%20Web/user-auth-ui.js"
};

// HTML files to process
const htmlFiles = [
    'index.html',
    'about.html',
    'services.html',
    'contact.html',
    'process.html',
    'philosophy.html',
    'auth.html',
    'login.html',
    'reset-password.html',
    'thank-you.html'
];

function replaceUrls(content) {
    let updatedContent = content;

    // Replace each local reference with Cloudinary URL
    for (const [localFile, cdnUrl] of Object.entries(cloudinaryUrls)) {
        // Replace href and src attributes
        const patterns = [
            new RegExp(`href="${localFile}"`, 'g'),
            new RegExp(`href="./${localFile}"`, 'g'),
            new RegExp(`src="${localFile}"`, 'g'),
            new RegExp(`src="./${localFile}"`, 'g'),
            new RegExp(`url\\('${localFile}'\\)`, 'g'),
            new RegExp(`url\\("./${localFile}"\\)`, 'g')
        ];

        patterns.forEach(pattern => {
            if (pattern.source.includes('href')) {
                updatedContent = updatedContent.replace(pattern, `href="${cdnUrl}"`);
            } else if (pattern.source.includes('src')) {
                updatedContent = updatedContent.replace(pattern, `src="${cdnUrl}"`);
            } else if (pattern.source.includes('url')) {
                updatedContent = updatedContent.replace(pattern, `url('${cdnUrl}')`);
            }
        });
    }

    return updatedContent;
}

function main() {
    console.log('\n========================================');
    console.log('🔄 Teanbris Studio - CDN Migration');
    console.log('========================================\n');

    // Create CDN directory if it doesn't exist
    if (!fs.existsSync(CDN_DIR)) {
        fs.mkdirSync(CDN_DIR, { recursive: true });
    }

    let processedCount = 0;

    // Process each HTML file
    for (const htmlFile of htmlFiles) {
        const inputPath = path.join(PUBLIC_DIR, htmlFile);
        const outputPath = path.join(CDN_DIR, htmlFile);

        if (!fs.existsSync(inputPath)) {
            console.log(`⚠️  File not found: ${htmlFile}`);
            continue;
        }

        console.log(`📄 Processing: ${htmlFile}...`);

        let content = fs.readFileSync(inputPath, 'utf8');
        content = replaceUrls(content);

        fs.writeFileSync(outputPath, content, 'utf8');
        console.log(`✅ Created CDN version: public-cdn/${htmlFile}`);
        processedCount++;
    }

    // Copy other necessary files (robots.txt, sitemap.xml, etc.)
    const otherFiles = ['robots.txt', 'sitemap.xml', 'googlea7b0a652115ca939.html'];
    for (const file of otherFiles) {
        const src = path.join(PUBLIC_DIR, file);
        const dest = path.join(CDN_DIR, file);
        if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
            console.log(`📋 Copied: ${file}`);
        }
    }

    console.log('\n========================================');
    console.log(`✨ Migration complete! ${processedCount} files processed.`);
    console.log('========================================');
    console.log('\n📁 CDN-ready files are in: public-cdn/');
    console.log('\n🌐 Your Cloudinary URLs:');
    console.log('─────────────────────────────────────────\n');

    for (const [file, url] of Object.entries(cloudinaryUrls)) {
        console.log(`${file}:`);
        console.log(`  ${url}\n`);
    }
}

main();
