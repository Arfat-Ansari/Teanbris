const fs = require('fs');
const path = require('path');

const root = process.cwd();
const publicDir = path.join(root, 'public');
const reportDir = path.join(root, 'reports');
const snapshotArg = process.argv.find((arg) => arg.startsWith('--snapshot='));
const snapshot = snapshotArg ? snapshotArg.split('=')[1] : 'after';

function walk(dir, acc = []) {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
        const full = path.join(dir, item.name);
        if (item.isDirectory()) {
            walk(full, acc);
            continue;
        }
        acc.push(full);
    }
    return acc;
}

function read(file) {
    return fs.readFileSync(file, 'utf8');
}

function size(file) {
    return fs.statSync(file).size;
}

function has(filePath) {
    return fs.existsSync(filePath);
}

function listByExt(files, regex) {
    return files.filter((file) => regex.test(file));
}

function summarizeTopFiles(files, limit = 10) {
    return files
        .map((file) => ({
            file: path.relative(root, file).replace(/\\/g, '/'),
            bytes: size(file)
        }))
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, limit);
}

function run() {
    fs.mkdirSync(reportDir, { recursive: true });

    const publicFiles = walk(publicDir);
    const htmlFiles = listByExt(publicFiles, /\.html$/i);
    const cssFiles = listByExt(publicFiles, /\.css$/i);
    const jsFiles = listByExt(publicFiles, /\.js$/i);
    const imageFiles = listByExt(publicFiles, /\.(png|jpg|jpeg|gif|webp|avif|svg)$/i);
    const videoFiles = listByExt(publicFiles, /\.(mp4|webm|ogg)$/i);

    const sizeSummary = {
        htmlBytes: htmlFiles.reduce((sum, file) => sum + size(file), 0),
        cssBytes: cssFiles.reduce((sum, file) => sum + size(file), 0),
        jsBytes: jsFiles.reduce((sum, file) => sum + size(file), 0),
        imageBytes: imageFiles.reduce((sum, file) => sum + size(file), 0),
        videoBytes: videoFiles.reduce((sum, file) => sum + size(file), 0),
        totalPublicBytes: publicFiles.reduce((sum, file) => sum + size(file), 0)
    };

    let pagesWithTitle = 0;
    let pagesWithDescription = 0;
    let pagesWithCanonical = 0;
    let pagesWithH1 = 0;
    let pagesWithSchema = 0;
    let pagesWithSiteConfig = 0;
    let pagesWithOptimizer = 0;
    let pagesWithLazyImagesOnly = 0;

    let totalImg = 0;
    let lazyImg = 0;
    let eagerImg = 0;
    let asyncDecodedImg = 0;

    let totalVideo = 0;
    let preloadAutoVideo = 0;
    let preloadMetadataVideo = 0;
    let preloadNoneVideo = 0;

    for (const file of htmlFiles) {
        const html = read(file);

        if (/<title>[\s\S]*?<\/title>/i.test(html)) pagesWithTitle += 1;
        if (/meta\s+name=["']description["']/i.test(html)) pagesWithDescription += 1;
        if (/link\s+rel=["']canonical["']/i.test(html)) pagesWithCanonical += 1;
        if (/<h1\b/i.test(html)) pagesWithH1 += 1;
        if (/application\/ld\+json/i.test(html)) pagesWithSchema += 1;
        if (/site-config\.js/i.test(html)) pagesWithSiteConfig += 1;
        if (/performance-optimizer\.js/i.test(html) || /script\.js/i.test(html) || /__teanbrisCoreInitialized/i.test(html)) pagesWithOptimizer += 1;

        const imgMatches = html.match(/<img\b[^>]*>/gi) || [];
        const videoMatches = html.match(/<video\b[^>]*>/gi) || [];

        totalImg += imgMatches.length;
        totalVideo += videoMatches.length;

        let fileLazyImages = 0;
        imgMatches.forEach((imgTag) => {
            if (/loading=["']lazy["']/i.test(imgTag)) {
                lazyImg += 1;
                fileLazyImages += 1;
            }
            if (/loading=["']eager["']/i.test(imgTag)) eagerImg += 1;
            if (/decoding=["']async["']/i.test(imgTag)) asyncDecodedImg += 1;
        });

        if (imgMatches.length === 0 || fileLazyImages === imgMatches.length) {
            pagesWithLazyImagesOnly += 1;
        }

        videoMatches.forEach((videoTag) => {
            if (/preload=["']auto["']/i.test(videoTag)) preloadAutoVideo += 1;
            if (/preload=["']metadata["']/i.test(videoTag)) preloadMetadataVideo += 1;
            if (/preload=["']none["']/i.test(videoTag)) preloadNoneVideo += 1;
        });
    }

    const serverFile = path.join(root, 'server.js');
    const serverText = has(serverFile) ? read(serverFile) : '';

    const report = {
        generatedAt: new Date().toISOString(),
        snapshot,
        counts: {
            htmlPages: htmlFiles.length,
            cssFiles: cssFiles.length,
            jsFiles: jsFiles.length,
            imageFiles: imageFiles.length,
            videoFiles: videoFiles.length
        },
        sizeSummary,
        seo: {
            pagesWithTitle,
            pagesWithDescription,
            pagesWithCanonical,
            pagesWithH1,
            pagesWithSchema,
            pagesWithSiteConfig,
            hasRobots: has(path.join(publicDir, 'robots.txt')),
            hasSitemap: has(path.join(publicDir, 'sitemap.xml'))
        },
        performance: {
            totalImg,
            lazyImg,
            eagerImg,
            asyncDecodedImg,
            lazyImgCoveragePct: totalImg ? Number((lazyImg / totalImg * 100).toFixed(2)) : 100,
            totalVideo,
            preloadAutoVideo,
            preloadMetadataVideo,
            preloadNoneVideo,
            pagesWithLazyImagesOnly,
            pagesWithOptimizer
        },
        backendDelivery: {
            hasCompression: /compression\(/.test(serverText),
            hasHsts: /Strict-Transport-Security/i.test(serverText),
            hasCsp: /Content-Security-Policy/i.test(serverText),
            hasRateLimit: /rateLimit\(/.test(serverText),
            hasHttpsRedirect: /x-forwarded-proto|req\.secure/.test(serverText),
            staticCacheConfigured: /getStaticCacheControl|Cache-Control/.test(serverText),
            hasMetricsEndpoint: /\/api\/metrics/.test(serverText)
        },
        largestPublicFiles: summarizeTopFiles(publicFiles, 15)
    };

    const outputPath = path.join(reportDir, `optimization-${snapshot}.json`);
    fs.writeFileSync(outputPath, JSON.stringify(report, null, 2), 'utf8');
    console.log(`Wrote ${outputPath}`);
}

run();
