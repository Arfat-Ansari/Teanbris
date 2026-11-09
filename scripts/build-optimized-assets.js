const fs = require('fs');
const path = require('path');
const { minify: minifyHtml } = require('html-minifier-terser');
const CleanCSS = require('clean-css');
const { minify: minifyJs } = require('terser');

const root = process.cwd();
const sourceDir = path.join(root, 'public');
const outputDir = path.join(root, 'public-build');

function walk(dir, acc = []) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            walk(full, acc);
        } else {
            acc.push(full);
        }
    }
    return acc;
}

function ensureDirFor(filePath) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function copyRaw(src, dest) {
    ensureDirFor(dest);
    fs.copyFileSync(src, dest);
}

async function optimizeFile(srcFile) {
    const rel = path.relative(sourceDir, srcFile);
    const destFile = path.join(outputDir, rel);
    const ext = path.extname(srcFile).toLowerCase();

    // The high-resolution driver photos are local sources for the committed
    // WebP variants and should not be shipped in the deployable bundle.
    if (path.dirname(rel) === 'driver-images' && ['.jpg', '.jpeg', '.png'].includes(ext)) return;

    if (ext === '.html') {
        const html = fs.readFileSync(srcFile, 'utf8');
        const output = await minifyHtml(html, {
            collapseWhitespace: true,
            removeComments: true,
            removeRedundantAttributes: true,
            removeEmptyAttributes: false,
            minifyCSS: true,
            minifyJS: true
        });
        ensureDirFor(destFile);
        fs.writeFileSync(destFile, output, 'utf8');
        return;
    }

    if (ext === '.css') {
        const css = fs.readFileSync(srcFile, 'utf8');
        const minified = new CleanCSS({
            level: 2
        }).minify(css);

        if (minified.errors.length) {
            throw new Error(`CSS minify failed for ${rel}: ${minified.errors.join('; ')}`);
        }

        ensureDirFor(destFile);
        fs.writeFileSync(destFile, minified.styles, 'utf8');
        return;
    }

    if (ext === '.js') {
        const js = fs.readFileSync(srcFile, 'utf8');
        const minified = await minifyJs(js, {
            module: rel === 'firebase-config.js',
            ecma: 2022,
            compress: true,
            mangle: false,
            format: { comments: false }
        });

        if (minified.error) {
            throw minified.error;
        }

        ensureDirFor(destFile);
        fs.writeFileSync(destFile, minified.code, 'utf8');
        return;
    }

    copyRaw(srcFile, destFile);
}

async function run() {
    if (!fs.existsSync(sourceDir)) {
        throw new Error(`Missing source directory: ${sourceDir}`);
    }

    fs.rmSync(outputDir, { recursive: true, force: true });
    fs.mkdirSync(outputDir, { recursive: true });

    const files = walk(sourceDir);
    for (const file of files) {
        try {
            await optimizeFile(file);
        } catch (error) {
            throw new Error(`Failed processing ${path.relative(sourceDir, file)}: ${error.message}`, { cause: error });
        }
    }

    console.log(`Optimized static bundle created at ${outputDir}`);
}

run().catch((error) => {
    console.error('Asset optimization failed:', error);
    process.exit(1);
});
