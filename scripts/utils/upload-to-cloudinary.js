/**
 * Upload static files to Cloudinary
 * Teanbris Studio - Asset Upload Script
 */

const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

// Configure Cloudinary
cloudinary.config({
    cloud_name: 'dvhqib73l',
    api_key: '384332636714149',
    api_secret: 'HZO0q_pzpfjD7Gv03PgifCYk2VM'
});

const FOLDER_NAME = 'Teanbris Web';
const PUBLIC_DIR = path.join(__dirname, 'public');

// Files to upload (images and static assets)
const filesToUpload = [
    'logo.png',
    'logo.jpg',
    'footer-logo.jpg',
    'styles.css',
    'animations.css',
    'chatbot.css',
    'script.js',
    'animations.js',
    'chatbot.js',
    'site-config.js',
    'supabase-auth.js',
    'user-auth-ui.js'
];

// Store uploaded URLs
const uploadedUrls = {};

async function uploadFile(filename) {
    const filePath = path.join(PUBLIC_DIR, filename);

    if (!fs.existsSync(filePath)) {
        console.log(`⚠️  File not found: ${filename}`);
        return null;
    }

    const ext = path.extname(filename).toLowerCase();
    const isImage = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico'].includes(ext);
    const isRaw = ['.css', '.js', '.json', '.txt', '.html', '.xml'].includes(ext);

    try {
        let options = {
            folder: FOLDER_NAME,
            public_id: path.basename(filename, ext),
            overwrite: true,
            invalidate: true
        };

        if (isRaw) {
            options.resource_type = 'raw';
        } else if (isImage) {
            options.resource_type = 'image';
        }

        console.log(`📤 Uploading: ${filename}...`);
        const result = await cloudinary.uploader.upload(filePath, options);

        console.log(`✅ Uploaded: ${filename}`);
        console.log(`   URL: ${result.secure_url}`);

        uploadedUrls[filename] = result.secure_url;
        return result.secure_url;
    } catch (error) {
        console.error(`❌ Error uploading ${filename}:`, error.message);
        return null;
    }
}

async function main() {
    console.log('\n========================================');
    console.log('🚀 Teanbris Studio - Cloudinary Upload');
    console.log('========================================\n');
    console.log(`Cloud Name: dvhqib73l`);
    console.log(`Folder: ${FOLDER_NAME}\n`);

    // Upload all files
    for (const file of filesToUpload) {
        await uploadFile(file);
    }

    console.log('\n========================================');
    console.log('📋 Upload Summary');
    console.log('========================================\n');

    // Create a mapping file
    const mappingFile = path.join(__dirname, 'cloudinary-urls.json');
    fs.writeFileSync(mappingFile, JSON.stringify(uploadedUrls, null, 2));
    console.log(`\n📁 URL mapping saved to: cloudinary-urls.json`);

    // Print all URLs
    console.log('\n📎 Uploaded URLs:');
    console.log('─────────────────────────────────────────');
    for (const [file, url] of Object.entries(uploadedUrls)) {
        console.log(`${file}:`);
        console.log(`  ${url}\n`);
    }

    console.log('\n✨ Upload complete!\n');
}

main().catch(console.error);
