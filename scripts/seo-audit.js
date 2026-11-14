const fs = require('fs');
const path = require('path');

const root = process.cwd();
const publicDir = path.join(root, 'public');
const sitemapPath = path.join(publicDir, 'sitemap.xml');
const robotsPath = path.join(publicDir, 'robots.txt');
const baseUrl = 'https://teanbrisstudio.in';
const gaId = 'G-5S6PQSMFE0';

const errors = [];
const warnings = [];
const seenTitles = new Map();
const seenDescriptions = new Map();

function read(file) {
    return fs.readFileSync(file, 'utf8');
}

function stripTags(value) {
    return value.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

function one(html, regex) {
    const matches = [...html.matchAll(regex)];
    return { count: matches.length, value: matches[0] ? stripTags(matches[0][1]) : '' };
}

function meta(html, key, value) {
    const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const patterns = [
        new RegExp(`<meta[^>]+${key}=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'gi'),
        new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${key}=["']${escaped}["'][^>]*>`, 'gi')
    ];
    const values = patterns.flatMap((pattern) => [...html.matchAll(pattern)].map((match) => match[1]));
    return { count: values.length, value: values[0] ? stripTags(values[0]) : '' };
}

function canonical(html) {
    const matches = [...html.matchAll(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["'][^>]*>|<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["'][^>]*>/gi)];
    return { count: matches.length, value: matches[0] ? (matches[0][1] || matches[0][2]) : '' };
}

function pageFile(urlPath) {
    if (urlPath === '/') return path.join(publicDir, 'index.html');
    return path.join(publicDir, `${urlPath.replace(/^\//, '')}.html`);
}

function routeExists(route) {
    const pathname = route.split(/[?#]/)[0];
    if (!pathname || pathname === '/') return true;
    const relative = pathname.replace(/^\//, '');
    if (path.extname(relative)) return fs.existsSync(path.join(publicDir, relative));
    return fs.existsSync(path.join(publicDir, `${relative}.html`)) || fs.existsSync(path.join(publicDir, relative, 'index.html'));
}

function recordUnique(map, value, route, label) {
    if (!value) return;
    if (map.has(value)) errors.push(`${route}: duplicate ${label} also used by ${map.get(value)}`);
    else map.set(value, route);
}

if (!fs.existsSync(sitemapPath)) errors.push('sitemap.xml is missing');
if (!fs.existsSync(robotsPath)) errors.push('robots.txt is missing');

const sitemap = fs.existsSync(sitemapPath) ? read(sitemapPath) : '';
const sitemapUrls = [...sitemap.matchAll(/<loc>(https:\/\/teanbrisstudio\.in([^<]*))<\/loc>/g)]
    .map((match) => match[2] || '/')
    .filter((route) => !/\.(png|jpe?g|webp|svg|avif)$/i.test(route));

if (!sitemapUrls.length) errors.push('sitemap.xml contains no Teanbris page URLs');
if (new Set(sitemapUrls).size !== sitemapUrls.length) errors.push('sitemap.xml contains duplicate page URLs');

for (const route of sitemapUrls) {
    const file = pageFile(route);
    if (!fs.existsSync(file)) {
        errors.push(`${route}: sitemap target has no matching HTML file`);
        continue;
    }

    const html = read(file);
    const title = one(html, /<title[^>]*>([\s\S]*?)<\/title>/gi);
    const description = meta(html, 'name', 'description');
    const robots = meta(html, 'name', 'robots');
    const canonicalTag = canonical(html);
    const h1 = one(html, /<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/gi);
    const expectedCanonical = `${baseUrl}${route === '/' ? '/' : route}`;

    if (title.count !== 1) errors.push(`${route}: expected one <title>, found ${title.count}`);
    if (description.count !== 1) errors.push(`${route}: expected one meta description, found ${description.count}`);
    if (robots.count !== 1 || !/\bindex\b/i.test(robots.value) || /noindex/i.test(robots.value)) errors.push(`${route}: public page must have one indexable robots tag`);
    if (canonicalTag.count !== 1) errors.push(`${route}: expected one canonical, found ${canonicalTag.count}`);
    if (canonicalTag.value && canonicalTag.value !== expectedCanonical) errors.push(`${route}: canonical is ${canonicalTag.value}, expected ${expectedCanonical}`);
    if (h1.count !== 1) errors.push(`${route}: expected one H1, found ${h1.count}`);
    if (title.value.length < 25 || title.value.length > 65) warnings.push(`${route}: title length is ${title.value.length} characters`);
    if (description.value.length < 110 || description.value.length > 170) warnings.push(`${route}: description length is ${description.value.length} characters`);
    recordUnique(seenTitles, title.value, route, 'title');
    recordUnique(seenDescriptions, description.value, route, 'description');

    const jsonLdBlocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    for (const [index, block] of jsonLdBlocks.entries()) {
        try {
            JSON.parse(block[1]);
        } catch (error) {
            errors.push(`${route}: JSON-LD block ${index + 1} is invalid (${error.message})`);
        }
    }
    if (!jsonLdBlocks.length && !/site-config\.js/i.test(html)) warnings.push(`${route}: no static or configured structured data`);

    const gaLoads = [...html.matchAll(new RegExp(`googletagmanager\\.com/gtag/js\\?id=${gaId}`, 'g'))].length;
    if (gaLoads !== 1) errors.push(`${route}: expected one Google tag loader for ${gaId}, found ${gaLoads}`);

    const hrefs = [...html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)].map((match) => match[1]);
    for (const href of hrefs) {
        if (/^(?:https?:|mailto:|tel:|#|javascript:)/i.test(href)) continue;
        const normalized = href.startsWith('/') ? href : `/${href}`;
        if (!routeExists(normalized)) errors.push(`${route}: broken internal link ${href}`);
    }
}

const robots = fs.existsSync(robotsPath) ? read(robotsPath) : '';
if (!robots.includes(`Sitemap: ${baseUrl}/sitemap.xml`)) errors.push('robots.txt does not declare the canonical sitemap URL');

const home = fs.existsSync(path.join(publicDir, 'index.html')) ? read(path.join(publicDir, 'index.html')) : '';
if (!/"@type"\s*:\s*"Organization"/.test(home)) errors.push('/: Organization structured data is missing');
if (!/"@type"\s*:\s*"WebSite"/.test(home)) errors.push('/: WebSite structured data is missing');
if (!/"alternateName"\s*:/.test(home)) errors.push('/: alternateName is missing from site-name structured data');

console.log(`SEO audit checked ${sitemapUrls.length} public pages.`);
for (const warning of warnings) console.warn(`WARN  ${warning}`);
for (const error of errors) console.error(`ERROR ${error}`);

if (errors.length) {
    console.error(`SEO audit failed with ${errors.length} error(s) and ${warnings.length} warning(s).`);
    process.exit(1);
}

console.log(`SEO audit passed with ${warnings.length} warning(s).`);
