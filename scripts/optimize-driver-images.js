const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'public', 'driver-images');
const outputDir = path.join(sourceDir, 'web');

const selectedImages = [
    ['01-computer-vision-workstation.jpg', 1440],
    ['04-audio-phoneme-waveform-annotation.jpg', 1440],
    ['05-voice-agent-conversational-eval.jpg', 1440],
    ['06-lidar-3d-point-cloud-labeling.jpg', 1376],
    ['07-retail-shelf-object-detection.jpg', 1200],
    ['08-field-imagery-camera-rig-capture.jpg', 1264],
    ['09-rlhf-side-by-side-prompt-ranking.jpg', 1376],
    ['11-medical-legal-domain-expert-review.jpg', 1024],
    ['12-code-generation-expert-eval.jpg', 1376],
    ['13-consensus-review-dispute-adjudication.jpg', 1376],
    ['14-batch-qa-audit-inspection.jpg', 1800],
    ['15-founder-systems-architecture-session.jpg', 1440],
    ['16-data-provenance-tamper-evident-export.jpg', 1440],
    ['17-hardware-chassis-sensor-array.jpg', 1440],
    ['18-indic-language-handwritten-digitization.jpg', 1440],
    ['21-hero-executive-data-operations-center.jpg', 2200],
    ['23-handover-documentation-client-brief.jpg', 1800]
];

async function buildVariant(source, output, width, quality) {
    await sharp(source)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality, effort: 5 })
        .toFile(output);
}

(async () => {
    fs.mkdirSync(outputDir, { recursive: true });

    for (const [filename, desktopWidth] of selectedImages) {
        const source = path.join(sourceDir, filename);
        const basename = path.basename(filename, path.extname(filename));
        const desktopOutput = path.join(outputDir, `${basename}.webp`);
        const mobileOutput = path.join(outputDir, `${basename}-mobile.webp`);

        // Source photos are intentionally kept out of Git. A fresh checkout
        // can still use the committed optimized variants without those photos.
        if (!fs.existsSync(source)) {
            if (fs.existsSync(desktopOutput) && fs.existsSync(mobileOutput)) {
                console.log(`Using existing optimized variants for ${filename}`);
                continue;
            }
            throw new Error(`Missing source and optimized variants for ${filename}`);
        }
        await Promise.all([
            buildVariant(source, desktopOutput, desktopWidth, 82),
            buildVariant(source, mobileOutput, 760, 78)
        ]);
        console.log(`Optimized ${filename}`);
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
