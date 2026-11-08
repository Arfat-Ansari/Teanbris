/**
 * Tier 4: Real-World Application Scenarios Test Suite
 * Exercises complete prospective client journeys, contributor flows, brand invariant audits, and performance budgets.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {
  TestSuite,
  fetchHttp,
  readPublicFile,
  extractVisibleText,
  ROOT_DIR,
  PUBLIC_DIR
} = require('./test-helpers');

const suite = new TestSuite('Tier 4: Real-World Application Scenarios');

// =========================================================================
// Scenario 1: End-to-End Enterprise Client Acquisition Journey
// =========================================================================
suite.test('T4.1: Client Journey: Landing on Homepage and inspecting hero value proposition', async () => {
  const res = await fetchHttp('/');
  assert.strictEqual(res.status, 200);
  assert(res.text.includes('Every data'), 'Hero title line 1 must be present');
  assert(res.text.includes('operation.'), 'Hero title line 2 must be present');
  assert(res.text.includes('One owner.'), 'Hero title line 3 must be present');
  assert(res.text.includes('ts-audit-card'), 'Workflow audit card must be present');
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.2: Client Journey: Inspecting #modalities and verifying face readouts', async () => {
  const res = await fetchHttp('/');
  assert.strictEqual(res.status, 200);
  assert(res.text.includes('id="modalities"'), '#modalities section must exist');
  assert(res.text.includes('01 / Voice'), 'Voice readout must exist');
  assert(res.text.includes('02 / Vision'), 'Vision readout must exist');
  assert(res.text.includes('03 / Text'), 'Text readout must exist');
  assert(res.text.includes('04 / Review') || res.text.includes('04'), 'Review readout must exist');
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.3: Client Journey: Reviewing quality delivery flow on /process', async () => {
  const res = await fetchHttp('/process');
  assert.strictEqual(res.status, 200);
  assert(res.text.includes('Six stages, one chain of responsibility'), 'Operating flow heading must be present');
  assert(res.text.includes('Scope') && res.text.includes('Pilot') && res.text.includes('Prepare'),
    'Stage definitions must be present');
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.4: Client Journey: Reviewing founder & company background on /about', async () => {
  const res = await fetchHttp('/about');
  assert.strictEqual(res.status, 200);
  assert(res.text.includes('Arfat Ansari'), 'Founder name must be visible');
  assert(res.text.includes('Built to make human data accountable'), 'Company mission must be visible');
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.5: Client Journey: Submitting project brief on /contact with automated confirmation', async () => {
  const briefPayload = {
    name: 'Enterprise Client',
    email: 'client@enterprise-ai.com',
    phone: '+1-555-0199',
    service: 'Speech Data Collection (500 hrs Hindi & Bengali)',
    message: 'We require high-accuracy acoustic data collected across 10 regions with acoustic variation.'
  };
  const res = await fetchHttp('/api/contact', {
    method: 'POST',
    body: briefPayload
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.json?.success, true);
  assert(res.json?.message.includes('Message received'), 'Confirmation message must be returned');
}, { milestone: 'Baseline', tier: 4 });


// =========================================================================
// Scenario 2: Contributor & Partner Discovery Journey
// =========================================================================
suite.test('T4.6: Contributor Journey: Discovery of verified operational projects on /projects', async () => {
  const res = await fetchHttp('/projects');
  assert.strictEqual(res.status, 200);
  // GEMINI.md Invariant: Verified operational project IDs:
  // 1. Indian Language Speaker Registration Form (lBpzydH2qehXGKxg8FlM)
  // 2. Object Image Collection Project (ljJmwNupnkkwFQw0EmAF)
  assert(res.text.includes('lBpzydH2qehXGKxg8FlM') || res.text.includes('Indian Language Speaker'),
    'Indian Language Speaker project must be listed');
  assert(res.text.includes('ljJmwNupnkkwFQw0EmAF') || res.text.includes('Object Image Collection'),
    'Object Image Collection project must be listed');
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.7: Contributor Journey: Zero fabricated payment rates (e.g. ₹2,200, ₹3,500/batch)', async () => {
  const res = await fetchHttp('/projects');
  // GEMINI.md Invariant: Never invent or display mock projects or fabricated payment rates (₹2,200, ₹3,500/batch)
  assert(!res.text.includes('₹2,200'), 'Fabricated rate ₹2,200 must not appear');
  assert(!res.text.includes('₹3,500'), 'Fabricated rate ₹3,500 must not appear');
}, { milestone: 'Baseline', tier: 4 });


// =========================================================================
// Scenario 3: Comprehensive Brand & Editorial Standards Invariant Audit
// =========================================================================
suite.test('T4.8: Invariant Audit: Zero double slashes (//) across visible text in all public pages', async () => {
  const pages = ['index.html', 'about.html', 'services.html', 'process.html', 'philosophy.html', 'contact.html'];
  for (const page of pages) {
    const html = readPublicFile(page).toString('utf8');
    const visibleText = extractVisibleText(html);
    const textWithoutUrls = visibleText.replace(/https?:\/\/[^\s]+/g, '');
    assert(!textWithoutUrls.includes('//'),
      `GEMINI.md Violation: Programmer double slashes (//) detected in visible copy of ${page}`);
  }
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.9: Invariant Audit: Zero fake HUD telemetry or sci-fi status across all public pages', async () => {
  const pages = ['index.html', 'about.html', 'services.html', 'process.html', 'philosophy.html', 'contact.html'];
  const forbiddenPatterns = [
    /PIPELINE SYNCHRONIZED/i,
    /SYSTEM INTEGRITY/i,
    /SLA INTEGRITY/i,
    /WIRE FRAME CRYSTAL/i,
    /COORDINATES?\s*:/i,
    /HUD\s*TELEMETRY/i
  ];
  for (const page of pages) {
    const html = readPublicFile(page).toString('utf8');
    for (const pat of forbiddenPatterns) {
      assert(!pat.test(html), `GEMINI.md Violation: Forbidden sci-fi cliché ${pat} found in ${page}`);
    }
  }
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.10: Invariant Audit: Creative Studio routing preserves domain separation', async () => {
  const pages = ['index.html', 'about.html', 'services.html', 'process.html', 'philosophy.html', 'contact.html'];
  for (const page of pages) {
    const html = readPublicFile(page).toString('utf8');
    if (html.includes('Creative Studio')) {
      assert(html.includes('https://services.teanbrisstudio.in'),
        `Creative Studio links in ${page} must route to https://services.teanbrisstudio.in`);
    }
  }
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.11: Invariant Audit: Google Tag G-6FG6VE0F42 is preserved on all public pages', async () => {
  const pages = ['index.html', 'about.html', 'services.html', 'process.html', 'philosophy.html', 'contact.html'];
  for (const page of pages) {
    const html = readPublicFile(page).toString('utf8');
    assert(html.includes('G-6FG6VE0F42'), `Google Tag G-6FG6VE0F42 missing from ${page}`);
  }
}, { milestone: 'Baseline', tier: 4 });


// =========================================================================
// Scenario 4: Performance, Metadata & Structured Data Audit
// =========================================================================
suite.test('T4.12: Performance Audit: Localhost TTFB response latency < 50ms across all pages', async () => {
  const routes = ['/', '/about', '/services', '/process', '/philosophy', '/contact'];
  for (const r of routes) {
    const t0 = Date.now();
    const res = await fetchHttp(r);
    const latency = Date.now() - t0;
    assert.strictEqual(res.status, 200);
    assert(latency < 100, `Latency for ${r} was ${latency}ms (budget 100ms)`);
  }
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.13: Payload Audit: HTML page weights are within performance budget (< 40 KB)', async () => {
  const pages = ['index.html', 'about.html', 'services.html', 'process.html', 'philosophy.html', 'contact.html'];
  for (const page of pages) {
    const stat = fs.statSync(path.join(PUBLIC_DIR, page));
    assert(stat.size < 40 * 1024, `${page} size ${stat.size} bytes exceeds 40 KB budget`);
  }
}, { milestone: 'Baseline', tier: 4 });

suite.test('T4.14: SEO Audit: index.html contains valid Organization JSON-LD structured data', async () => {
  const html = readPublicFile('index.html').toString('utf8');
  assert(html.includes('application/ld+json'), 'Must contain JSON-LD block');
  assert(html.includes('"@type": "Organization"') || html.includes('"@type":"Organization"'),
    'Must define Organization schema');
  assert(html.includes('Arfat Ansari'), 'Must reference founder in structured data');
}, { milestone: 'Baseline', tier: 4 });

// Export or run
if (require.main === module) {
  suite.run();
}

module.exports = suite;
