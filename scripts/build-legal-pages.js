const fs = require('fs');

function fixBrand(s) {
  return s
    .replace(/Yugm AI/g, 'Teanbris Studio')
    .replace(/YugmAI/g, 'Teanbris Studio')
    .replace(/YUGM AI/g, 'Teanbris Studio')
    .replace(/YUGM/g, 'TEANBRIS')
    .replace(/yugmai\.in/g, 'teanbrisstudio.in');
}

function mdToHtmlSections(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  let listOpen = false;
  let buffer = [];

  function flushP() {
    if (!buffer.length) return;
    const p = buffer.join(' ').trim();
    if (p) out.push(`        <p>${escapeHtml(p)}</p>`);
    buffer = [];
  }
  function closeList() {
    if (listOpen) {
      out.push('        </ul>');
      listOpen = false;
    }
  }
  function escapeHtml(s) {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushP();
      continue;
    }
    if (line.startsWith('## ')) {
      flushP();
      closeList();
      const title = line.slice(3).trim();
      const isSection = /^SECTION\b/i.test(title) || /^Privacy Policy$/i.test(title) || /^Terms of Service$/i.test(title);
      if (isSection) {
        out.push(`      <section class="legal-section reveal">`);
        out.push(`        <h2>${escapeHtml(title)}</h2>`);
      } else {
        out.push(`        <h3>${escapeHtml(title)}</h3>`);
      }
      continue;
    }
    if (line.startsWith('- ')) {
      flushP();
      if (!listOpen) {
        out.push('        <ul>');
        listOpen = true;
      }
      out.push(`          <li>${escapeHtml(line.slice(2).trim())}</li>`);
      continue;
    }
    closeList();
    buffer.push(line);
  }
  flushP();
  closeList();
  // close any open sections
  return out.join('\n');
}

const FOOTER = `    <footer class="footer">
        <div class="container">
            <div class="footer-top">
                <div class="footer-brand">
                    <a href="/" class="footer-logo">
                        <img decoding="async" src="footer-logo.webp" alt="Teanbris Studio" class="footer-logo-img" width="48" height="48" loading="lazy">
                    </a>
                    <p class="tagline">Data Operations. Governance. Delivery.</p>
                </div>
                <div class="footer-links">
                    <div class="f-col">
                        <h3>Studio</h3>
                        <a href="/about">About</a>
                        <a href="/services">Capabilities</a>
                        <a href="/process">Process</a>
                        <a href="/philosophy">Philosophy</a>
                    </div>
                    <div class="f-col">
                        <h3>Services</h3>
                        <a href="/ai-data-services">AI Data Services</a>
                        <a href="/services#video-editing">Video Communication Support</a>
                        <a href="/services#software">Software & Data Infrastructure</a>
                        <a href="/services#strategy">Program Governance</a>
                    </div>
                    <div class="f-col">
                        <h3>Legal</h3>
                        <a href="/privacy">Privacy Policy</a>
                        <a href="/terms">Terms of Service</a>
                        <a href="/contact">Contact</a>
                    </div>
                    <div class="f-col">
                        <h3>Connect</h3>
                        <a href="https://www.linkedin.com/in/arfat-ansari-1851a0331/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
                        <a href="mailto:official@teanbrisstudio.in">Email</a>
                    </div>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; 2026 Teanbris Studio. All rights reserved.</p>
                <p class="footer-location">Delhi, India | Serving Globally</p>
            </div>
        </div>
    </footer>`;

const NAV = `    <nav class="navbar" id="navbar">
        <div class="nav-container">
            <a href="/" class="nav-logo">
                <img fetchpriority="high" loading="eager" decoding="async" src="logo-icon-transparent.png" alt="Teanbris Studio" class="logo-img" width="40" height="40">
                <span class="logo-text">Teanbris Studio</span>
            </a>
            <ul class="nav-menu" id="nav-menu">
                <li><a href="/ai-data-services" class="nav-link">AI Data Services</a></li>
                <li><a href="/services" class="nav-link">Services</a></li>
                <li><a href="https://services.teanbrisstudio.in" class="nav-link" target="_blank" rel="noopener noreferrer" style="color: #c084fc; font-weight: 500;">Creative Services</a></li>
                <li><a href="/about" class="nav-link">About</a></li>
                <li><a href="/process" class="nav-link">Process</a></li>
                <li><a href="/contact" class="nav-link">Contact</a></li>
                <li><a href="/auth" class="nav-link auth-trigger">Login / Register</a></li>
            </ul>
            <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">
                <span></span><span></span><span></span>
            </button>
        </div>
    </nav>`;

function page({ title, description, canonical, bodyClass, main }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <meta name="description" content="${description}">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="${canonical}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:site_name" content="Teanbris Studio">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" type="image/png" href="logo.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="styles.css">
    <link rel="stylesheet" href="animations.css">
    <link rel="stylesheet" href="legal-pages.css">
</head>
<body class="${bodyClass}">
${NAV}
${main}
${FOOTER}
    <script src="script.js" defer></script>
    <script src="animations.js" defer></script>
</body>
</html>
`;
}

// Privacy
const privacyText = fixBrand(fs.readFileSync('scripts/_legal_privacy_clean.txt', 'utf8'));
const privacySections = mdToHtmlSections(privacyText);
const privacyHtml = page({
  title: 'Privacy Policy | Teanbris Studio',
  description: 'How Teanbris Studio collects, uses, stores, and protects personal data for contributors, vendors, clients, and visitors.',
  canonical: 'https://teanbrisstudio.in/privacy',
  bodyClass: 'legal-page',
  main: `    <main class="page-main legal-main">
        <section class="section legal-hero">
            <div class="container">
                <span class="eyebrow">Legal</span>
                <h1 class="section-title">Privacy Policy</h1>
                <p class="section-copy legal-lead">Last updated: January 2026. This policy explains how Teanbris Studio handles personal data across our platform and services.</p>
                <div class="legal-toc" aria-label="On this page">
                    <a href="#about">About</a>
                    <a href="#collection">Data Collection</a>
                    <a href="#rights">Your Rights</a>
                    <a href="#contact-legal">Contact</a>
                </div>
            </div>
        </section>
        <section class="section legal-body">
            <div class="container legal-container">
${privacySections}
            </div>
        </section>
    </main>`
});
fs.writeFileSync('public/privacy.html', privacyHtml, 'utf8');

// Terms
const termsText = fixBrand(fs.readFileSync('scripts/_legal_terms_clean.txt', 'utf8'));
const termsSections = mdToHtmlSections(termsText);
const termsHtml = page({
  title: 'Terms of Service | Teanbris Studio',
  description: 'Master terms of service and vendor agreement for Teanbris Studio platforms, projects, and AI data services.',
  canonical: 'https://teanbrisstudio.in/terms',
  bodyClass: 'legal-page',
  main: `    <main class="page-main legal-main">
        <section class="section legal-hero">
            <div class="container">
                <span class="eyebrow">Legal</span>
                <h1 class="section-title">Terms of Service</h1>
                <p class="section-copy legal-lead">Master Vendor Agreement and platform terms governing use of Teanbris Studio services.</p>
            </div>
        </section>
        <section class="section legal-body">
            <div class="container legal-container">
${termsSections}
            </div>
        </section>
    </main>`
});
fs.writeFileSync('public/terms.html', termsHtml, 'utf8');

console.log('privacy.html', fs.statSync('public/privacy.html').size);
console.log('terms.html', fs.statSync('public/terms.html').size);
console.log('remaining yugm in privacy', (fs.readFileSync('public/privacy.html','utf8').match(/yugm/gi)||[]).length);
console.log('remaining yugm in terms', (fs.readFileSync('public/terms.html','utf8').match(/yugm/gi)||[]).length);
