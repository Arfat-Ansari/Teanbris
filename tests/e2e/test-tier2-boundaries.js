/**
 * Tier 2: Boundary & Corner Cases Test Suite
 * Exercises empty/zero inputs, missing assets, edge screen sizes, reduced motion, rapid clicks, path traversal, and extreme parameters.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {
  TestSuite,
  fetchHttp,
  readPublicFile,
  ROOT_DIR,
  PUBLIC_DIR
} = require('./test-helpers');

const suite = new TestSuite('Tier 2: Boundary & Corner Cases');

// =========================================================================
// 1. Empty, Zero, and Malformed API Inputs
// =========================================================================
suite.test('T2.1: POST /api/contact with empty JSON object returns 400', async () => {
  const res = await fetchHttp('/api/contact', {
    method: 'POST',
    body: {}
  });
  assert.strictEqual(res.status, 400, 'Should reject empty body with 400');
  assert.strictEqual(res.json?.success, false);
  assert(res.json?.message.includes('required'), 'Should indicate missing required fields');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.2: POST /api/contact with empty strings returns 400', async () => {
  const res = await fetchHttp('/api/contact', {
    method: 'POST',
    body: { name: '', email: '', message: '' }
  });
  assert.strictEqual(res.status, 400, 'Should reject empty string values with 400');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.3: POST /api/contact with missing email returns 400', async () => {
  const res = await fetchHttp('/api/contact', {
    method: 'POST',
    body: { name: 'Arfat', message: 'Hello' }
  });
  assert.strictEqual(res.status, 400, 'Should reject missing email with 400');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.4: POST /api/contact with whitespace-only values is sanitized or rejected', async () => {
  const res = await fetchHttp('/api/contact', {
    method: 'POST',
    body: { name: '   ', email: 'valid@example.com', message: '   ' }
  });
  // If accepted, verify it doesn't crash server
  assert(res.status === 200 || res.status === 400);
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.5: POST /api/drive/upload without bearer token returns 401', async () => {
  const res = await fetchHttp('/api/drive/upload', {
    method: 'POST',
    body: 'dummy data'
  });
  assert.strictEqual(res.status, 401, 'Should reject unauthorized upload with 401');
  assert(res.json?.error.includes('Authorization'));
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.6: POST /api/drive/upload with invalid multipart body returns 400', async () => {
  const res = await fetchHttp('/api/drive/upload', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test-token-12345',
      'Content-Type': 'multipart/form-data; boundary=----WebKitFormBoundaryXYZ'
    },
    body: 'invalid-multipart-raw-content'
  });
  assert.strictEqual(res.status, 400, 'Should reject invalid multipart data with 400');
}, { milestone: 'Baseline', tier: 2 });


// =========================================================================
// 2. Missing Assets & Error Recovery
// =========================================================================
suite.test('T2.7: Requesting non-existent 3D asset returns clean 404', async () => {
  const res = await fetchHttp('/assets/3d/missing-model-xyz.glb');
  assert.strictEqual(res.status, 404, 'Must return 404 Not Found');
  assert(res.text.includes('404'), 'Body must indicate 404');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.8: Requesting non-existent background plate returns clean 404', async () => {
  const res = await fetchHttp('/assets/bg/missing-plate-abc.webp');
  assert.strictEqual(res.status, 404, 'Must return 404 Not Found');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.9: 404 response does not leak internal server filesystem paths', async () => {
  const res = await fetchHttp('/random-probe-' + Date.now());
  assert(!res.text.includes('C:\\Users\\'), 'Response must not leak Windows drive path');
  assert(!res.text.includes('/home/'), 'Response must not leak Unix home path');
}, { milestone: 'Baseline', tier: 2 });


// =========================================================================
// 3. Security & Path Traversal Boundary Attacks
// =========================================================================
suite.test('T2.10: Path traversal attempt (..%2F..%2Fserve-dev.js) is blocked', async () => {
  const res = await fetchHttp('/..%2F..%2Fserve-dev.js');
  // Must return 403 or 404, never 200 with server source
  assert(res.status === 403 || res.status === 404, `Status was ${res.status}`);
  assert(!res.text.includes('crypto.randomBytes'), 'Server source must not leak');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.11: Path traversal attempt (/etc/passwd) is blocked', async () => {
  const res = await fetchHttp('/..%2F..%2F..%2Fetc%2Fpasswd');
  assert(res.status === 403 || res.status === 404, `Status was ${res.status}`);
  assert(!res.text.includes('root:x:0:0:'), 'System files must not be exposed');
}, { milestone: 'Baseline', tier: 2 });


// =========================================================================
// 4. Reduced Motion & Accessibility Boundary Conditions
// =========================================================================
suite.test('T2.12: homepage-2026.js checks prefers-reduced-motion media query', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  assert(js.includes('prefers-reduced-motion: reduce'),
    'Script must check window.matchMedia for prefers-reduced-motion');
  assert(js.includes('reducedMotion.matches'),
    'Script must test reducedMotion.matches before animating');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.13: site-system-2026.css provides @media (prefers-reduced-motion) overrides', async () => {
  const css = readPublicFile('site-system-2026.css').toString('utf8');
  assert(css.includes('prefers-reduced-motion') || css.includes('scroll-behavior: auto'),
    'CSS must handle reduced motion gracefully');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.14: Reduced motion handler finishes hero animation without delay', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  assert(js.includes('finishHero'), 'Script must define finishHero callback');
  assert(js.includes('ts-motion-complete'), 'Script must apply ts-motion-complete class');
}, { milestone: 'Baseline', tier: 2 });


// =========================================================================
// 5. Edge Screen Sizes & Viewport Boundaries
// =========================================================================
suite.test('T2.15: All 6 public pages define responsive viewport meta tag', async () => {
  const pages = ['index.html', 'about.html', 'services.html', 'process.html', 'philosophy.html', 'contact.html'];
  for (const page of pages) {
    const html = readPublicFile(page).toString('utf8');
    assert(/<meta\s+name=["']viewport["']\s+content=["'][^"']*width=device-width[^"']*["']/i.test(html),
      `${page} must have viewport meta tag with width=device-width`);
  }
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.16: site-system-2026.css clamps shell layout with max-width boundaries', async () => {
  const css = readPublicFile('site-system-2026.css').toString('utf8');
  assert(css.includes('max-width') && (css.includes('1320px') || css.includes('1280px') || css.includes('1400px') || css.includes('var(--')),
    'Layout shell must define responsive max-width boundary');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.17: homepage-2026.css actively preserves var(--explode-z) across all responsive breakpoints', async () => {
  const css = readPublicFile('homepage-2026.css').toString('utf8');

  // Helper to extract nested @media blocks
  function extractMediaBlocks(cssText) {
    const blocks = [];
    const regex = /@media\s*([^{]+)\{/g;
    let match;
    while ((match = regex.exec(cssText)) !== null) {
      const query = match[1].trim();
      let depth = 1;
      let pos = regex.lastIndex;
      const start = pos;
      while (depth > 0 && pos < cssText.length) {
        if (cssText[pos] === '{') depth++;
        else if (cssText[pos] === '}') depth--;
        pos++;
      }
      blocks.push({ query, content: cssText.substring(start, pos - 1) });
    }
    return blocks;
  }

  const mediaBlocks = extractMediaBlocks(css);
  const targetBreakpoints = [320, 560, 768, 820, 960, 1024, 1080, 1440];
  const faces = ['front', 'back', 'right', 'left', 'top', 'bottom'];

  // 1. Audit media blocks: no face rule may hardcode static translateZ without var(--explode-z)
  for (const b of mediaBlocks) {
    if (b.query.includes('prefers-reduced-motion')) continue;
    for (const face of faces) {
      const selector = `.ts-data-face--${face}`;
      const ruleMatch = b.content.match(new RegExp(`${selector}\\s*\\{[^}]*transform:\\s*([^;]+);`));
      if (ruleMatch) {
        const transformValue = ruleMatch[1];
        assert(
          transformValue.includes('var(--explode-z'),
          `Media query "@media ${b.query}" overrides ${selector} with static transform "${transformValue}". Must incorporate var(--explode-z, 0px) to maintain 3D explosion.`
        );
      }
    }
  }

  // 2. Cascade simulation across all responsive tablet/mobile breakpoints
  for (const width of targetBreakpoints) {
    const matchingBlocks = mediaBlocks.filter(b => {
      const maxW = b.query.match(/max-width:\s*(\d+)px/);
      return maxW && width <= parseInt(maxW[1], 10);
    });

    let activeTransform = null;
    let activeSource = 'desktop';

    const desktopMatch = css.match(/\.ts-data-face--front\s*\{[^}]*transform:\s*([^;]+);/);
    if (desktopMatch) activeTransform = desktopMatch[1].trim();

    for (const b of matchingBlocks) {
      const rule = b.content.match(/\.ts-data-face--front\s*\{[^}]*transform:\s*([^;]+);/);
      if (rule) {
        activeTransform = rule[1].trim();
        activeSource = `@media ${b.query}`;
      }
    }

    assert(
      activeTransform && activeTransform.includes('var(--explode-z'),
      `At viewport width ${width}px (resolved from ${activeSource}), active transform for .ts-data-face--front is "${activeTransform}" lacking var(--explode-z). Exploded board is frozen!`
    );
  }
}, { milestone: 'M2', tier: 2 });


// =========================================================================
// 6. Rapid Event & Parameter Boundary Conditions
// =========================================================================
suite.test('T2.18: Scroll progress in homepage-2026.js is clamped between 0 and 1', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  // Verify Math.max(0, Math.min(1, ...)) pattern
  assert(/Math\.max\(\s*0\s*,\s*Math\.min\(\s*1\s*,/i.test(js),
    'Scroll progress calculation must be clamped between 0 and 1');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.19: Angular distance calculation handles modulo 360 boundary cleanly', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  assert(js.includes('% 360'), 'Angle arithmetic must use modulo 360');
  assert(js.includes('Math.min'), 'Angular distance must handle wrap-around');
}, { milestone: 'Baseline', tier: 2 });

suite.test('T2.20: OPTIONS HTTP preflight request returns 204 with CORS headers', async () => {
  const res = await fetchHttp('/api/health', { method: 'OPTIONS' });
  assert.strictEqual(res.status, 204, 'Preflight OPTIONS request must return 204');
  assert(res.headers['access-control-allow-origin'], 'Must return Access-Control-Allow-Origin header');
}, { milestone: 'Baseline', tier: 2 });

// Export or run
if (require.main === module) {
  suite.run();
}

module.exports = suite;
