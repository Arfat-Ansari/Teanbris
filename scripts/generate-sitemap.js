const fs = require('fs');
const path = require('path');

const root = process.cwd();
const publicDir = path.join(root, 'public');
const outputFile = path.join(publicDir, 'sitemap.xml');

const baseUrl = 'https://teanbrisstudio.in';
const today = new Date().toISOString().slice(0, 10);

const pages = [
    {
        loc: '/',
        changefreq: 'weekly',
        priority: '1.0',
        image: 'driver-images/web/21-hero-executive-data-operations-center.webp',
        imageTitle: 'Teanbris Studio AI Data Operations',
        imageCaption: 'Operations center backing managed AI data collection, annotation, evaluation, and quality workflows by Teanbris Studio.'
    },
    {
        loc: '/about',
        changefreq: 'monthly',
        priority: '0.9',
        image: 'driver-images/web/15-founder-systems-architecture-session.webp',
        imageTitle: 'About Teanbris Studio and Founder Arfat Ansari',
        imageCaption: 'Systems leadership and operating governance session at Teanbris Studio, founded by Arfat Ansari in Delhi, India.'
    },
    {
        loc: '/arfat-ansari',
        changefreq: 'monthly',
        priority: '0.9',
        image: 'driver-images/web/23-handover-documentation-client-brief.webp',
        imageTitle: 'Arfat Ansari — Founder and Systems Lead of Teanbris Studio',
        imageCaption: 'Program architecture, governance, and documented dataset delivery directed by Arfat Ansari at Teanbris Studio.'
    },
    {
        loc: '/services',
        changefreq: 'weekly',
        priority: '0.9',
        image: 'driver-images/web/05-voice-agent-conversational-eval.webp',
        imageTitle: 'AI Data Services and Human Evaluation',
        imageCaption: 'Teanbris Studio end-to-end AI data lifecycle covering speech, vision, text, multimodal annotation, and RLHF evaluation.'
    },
    {
        loc: '/ai-data-services',
        changefreq: 'weekly',
        priority: '0.9',
        image: 'driver-images/web/17-hardware-chassis-sensor-array.webp',
        imageTitle: 'AI Data Operations Technical Architecture',
        imageCaption: 'Technical specifications and acceptance architecture for multimodal AI data operations at Teanbris Studio.'
    },
    {
        loc: '/speech-data-collection',
        changefreq: 'weekly',
        priority: '0.95',
        image: 'driver-images/web/04-audio-phoneme-waveform-annotation.webp',
        imageTitle: 'Speech Data Collection Services',
        imageCaption: 'Audio waveform inspection, regional and Indic language speaker collection, transcription, and acoustic QA workflows.'
    },
    {
        loc: '/image-video-annotation',
        changefreq: 'weekly',
        priority: '0.95',
        image: 'driver-images/web/06-lidar-3d-point-cloud-labeling.webp',
        imageTitle: 'Image and Video Annotation Services',
        imageCaption: 'Computer vision annotation workflows covering classification, bounding boxes, segmentation, and sequence tracking.'
    },
    {
        loc: '/human-evaluation-rlhf',
        changefreq: 'weekly',
        priority: '0.95',
        image: 'driver-images/web/09-rlhf-side-by-side-prompt-ranking.webp',
        imageTitle: 'RLHF and Human Evaluation Services',
        imageCaption: 'Rubric-led human evaluation, pairwise preference ranking, critique capture, and adjudication for AI models.'
    },
    {
        loc: '/ai-data-quality-assurance',
        changefreq: 'weekly',
        priority: '0.95',
        image: 'driver-images/web/14-batch-qa-audit-inspection.webp',
        imageTitle: 'AI Data Quality Assurance Services',
        imageCaption: 'Automated validation, blind batch inspection, disagreement resolution, and documented acceptance records.'
    },
    {
        loc: '/projects',
        changefreq: 'daily',
        priority: '0.9',
        image: 'driver-images/web/07-retail-shelf-object-detection.webp',
        imageTitle: 'Live Contributor and Partner Projects at Teanbris Studio',
        imageCaption: 'Verified active Indian language speech recording and object image collection programs run by Teanbris Studio.'
    },
    {
        loc: '/process',
        changefreq: 'monthly',
        priority: '0.8',
        image: 'driver-images/web/01-computer-vision-workstation.webp',
        imageTitle: 'Project Delivery and Quality Process',
        imageCaption: 'Six-stage delivery path from scope and pilot through validation, human review, adjudication, and handover.'
    },
    {
        loc: '/philosophy',
        changefreq: 'monthly',
        priority: '0.7',
        image: 'driver-images/web/13-consensus-review-dispute-adjudication.webp',
        imageTitle: 'Teanbris Studio Operating Standards',
        imageCaption: 'Consensus review, proportional access, and escalation-over-guessing standards for human data programs.'
    },
    {
        loc: '/contact',
        changefreq: 'weekly',
        priority: '0.85',
        image: 'driver-images/web/18-indic-language-handwritten-digitization.webp',
        imageTitle: 'Contact Teanbris Studio',
        imageCaption: 'Scope an AI data collection, annotation, human evaluation, or quality assurance program with Teanbris Studio.'
    },
    { loc: '/privacy', changefreq: 'yearly', priority: '0.3' },
    { loc: '/terms', changefreq: 'yearly', priority: '0.3' }
];

function escapeXml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function buildUrlEntry(page) {
    const imageBlock = page.image
        ? `
        <image:image>
            <image:loc>${escapeXml(`${baseUrl}/${page.image}`)}</image:loc>
            <image:title>${escapeXml(page.imageTitle)}</image:title>
            <image:caption>${escapeXml(page.imageCaption)}</image:caption>
        </image:image>`
        : '';

    return `
    <url>
        <loc>${escapeXml(`${baseUrl}${page.loc}`)}</loc>
        <lastmod>${today}</lastmod>
        <changefreq>${page.changefreq}</changefreq>
        <priority>${page.priority}</priority>${imageBlock}
    </url>`;
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.map(buildUrlEntry).join('\n')}
</urlset>
`;

fs.writeFileSync(outputFile, xml, 'utf8');
console.log(`Updated sitemap: ${outputFile}`);
