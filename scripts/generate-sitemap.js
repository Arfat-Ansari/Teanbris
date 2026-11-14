const fs = require('fs');
const path = require('path');

const root = process.cwd();
const publicDir = path.join(root, 'public');
const outputFile = path.join(publicDir, 'sitemap.xml');

const baseUrl = 'https://teanbrisstudio.in';
const today = new Date().toISOString().slice(0, 10);

const pages = [
    { loc: '/', changefreq: 'weekly', priority: '1.0', image: 'og-image.png' },
    { loc: '/about', changefreq: 'monthly', priority: '0.9', image: 'og-image.png' },
    { loc: '/arfat-ansari', changefreq: 'monthly', priority: '0.9', image: 'og-image.png' },
    { loc: '/services', changefreq: 'weekly', priority: '0.9', image: 'og-image.png' },
    { loc: '/ai-data-services', changefreq: 'weekly', priority: '0.95', image: 'og-image.png' },
    { loc: '/speech-data-collection', changefreq: 'weekly', priority: '0.9', image: 'og-image.png' },
    { loc: '/image-video-annotation', changefreq: 'weekly', priority: '0.9', image: 'og-image.png' },
    { loc: '/human-evaluation-rlhf', changefreq: 'weekly', priority: '0.9', image: 'og-image.png' },
    { loc: '/ai-data-quality-assurance', changefreq: 'weekly', priority: '0.9', image: 'og-image.png' },
    { loc: '/projects', changefreq: 'daily', priority: '0.9', image: 'og-image.png' },
    { loc: '/process', changefreq: 'monthly', priority: '0.75', image: 'og-image.png' },
    { loc: '/philosophy', changefreq: 'monthly', priority: '0.7', image: 'og-image.png' },
    { loc: '/contact', changefreq: 'weekly', priority: '0.85', image: 'og-image.png' },
    { loc: '/privacy', changefreq: 'yearly', priority: '0.3' },
    { loc: '/terms', changefreq: 'yearly', priority: '0.3' }
];

function buildUrlEntry(page) {
    const imageBlock = page.image
        ? `
        <image:image>
            <image:loc>${baseUrl}/${page.image}</image:loc>
            <image:title>Teanbris Studio</image:title>
            <image:caption>Teanbris Studio data collection and annotation platform by Arfat Ansari</image:caption>
        </image:image>`
        : '';

    return `
    <url>
        <loc>${baseUrl}${page.loc}</loc>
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
