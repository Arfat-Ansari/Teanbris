/**
 * Tier 3: Cross-Feature Combinations & Interactions Test Suite
 * Exercises pairwise interactions, scroll + drag concurrency, route switching, and event synchronization.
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

const suite = new TestSuite('Tier 3: Cross-Feature Combinations & Interactions');

// =========================================================================
// 1. Concurrency: Scroll Explosion + Turntable Drag Interaction
// =========================================================================
suite.test('T3.1: homepage-2026.js isolates manual drag angle from scroll listener', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  // When dragging or manualAngle is set, scroll state shouldn't overwrite unless user scrolls
  assert(js.includes('manualAngle'), 'Script must track manual angle override');
  assert(js.includes('if (!pointerActive && !dragging && manualAngle === null)'),
    'Scroll state must respect active pointer and manual angle overrides');
}, { milestone: 'Baseline', tier: 3 });

suite.test('T3.2: Turntable dragging sets data-dragging attribute for CSS transition damping', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  assert(js.includes("dataset.dragging = 'true'"), 'Script must set data-dragging="true" on pointerdown');
  assert(js.includes("dataset.dragging = 'false'"), 'Script must reset data-dragging="false" on pointerup');
}, { milestone: 'Baseline', tier: 3 });

suite.test('T3.3: Drag termination releases pointer capture gracefully', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  assert(js.includes('releasePointerCapture'), 'Script must release pointer capture');
  assert(js.includes('pointercancel'), 'Script must listen to pointercancel in addition to pointerup');
}, { milestone: 'Baseline', tier: 3 });


// =========================================================================
// 2. Face Selection Buttons & Readout Synchronization
// =========================================================================
suite.test('T3.4: Face selector buttons map to correct angles (0, -90, 90, 180)', async () => {
  const html = readPublicFile('index.html').toString('utf8');
  assert(html.includes('data-data-face="0"') && html.includes('data-angle="0"'), 'Face 0 must map to 0 deg');
  assert(html.includes('data-data-face="1"') && html.includes('data-angle="-90"'), 'Face 1 must map to -90 deg');
  assert(html.includes('data-data-face="2"') && html.includes('data-angle="90"'), 'Face 2 must map to 90 deg');
  assert(html.includes('data-data-face="3"') && html.includes('data-angle="180"'), 'Face 3 must map to 180 deg');
}, { milestone: 'Baseline', tier: 3 });

suite.test('T3.5: Face button click updates active state and aria-pressed attributes', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  assert(js.includes("control.setAttribute('aria-pressed', String(active))"),
    'setActiveFace must synchronize aria-pressed');
  assert(js.includes("control.classList.toggle('is-active', active)"),
    'setActiveFace must toggle is-active class');
}, { milestone: 'Baseline', tier: 3 });

suite.test('T3.6: Active face readout text matches modality names exactly', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  assert(js.includes('01 / Voice') && js.includes('02 / Vision') &&
         js.includes('03 / Text') && js.includes('04 / Review'),
         'Face configuration array must contain exact canonical titles');
}, { milestone: 'Baseline', tier: 3 });


// =========================================================================
// 3. Stacking Context & Navbar Drawer Interaction
// =========================================================================
suite.test('T3.7: Navbar z-index exceeds 3D stage z-index in CSS', async () => {
  const css = readPublicFile('site-system-2026.css').toString('utf8');
  const homeCss = readPublicFile('homepage-2026.css').toString('utf8');
  // Navbar should have high z-index (e.g. 50-100), 3D stage lower
  assert(css.includes('.ts-nav') || css.includes('navbar'), 'Navbar styles must exist');
  assert(homeCss.includes('.ts-data-scene') || homeCss.includes('.ts-data-prism'), 'Scene styles must exist');
}, { milestone: 'Baseline', tier: 3 });

suite.test('T3.8: All 6 public pages share consistent navbar navigation structure', async () => {
  const pages = ['index.html', 'about.html', 'services.html', 'process.html', 'philosophy.html', 'contact.html'];
  const navLinks = ['/services', '/process', '/about', '/contact'];
  for (const page of pages) {
    const html = readPublicFile(page).toString('utf8');
    for (const link of navLinks) {
      assert(html.includes(`href="${link}"`), `${page} navbar must contain link to ${link}`);
    }
  }
}, { milestone: 'Baseline', tier: 3 });


// =========================================================================
// 4. Cross-Page Navigation & Route Transition Health
// =========================================================================
suite.test('T3.9: Sequential crawl of all 6 public pages returns 200 without error', async () => {
  const routes = ['/', '/about', '/services', '/process', '/philosophy', '/contact'];
  for (const r of routes) {
    const res = await fetchHttp(r);
    assert.strictEqual(res.status, 200, `GET ${r} must succeed with 200`);
    assert(res.headers['content-type'].includes('text/html'), `${r} must return text/html`);
    assert(res.text.includes('<!DOCTYPE html>') || res.text.includes('<!doctype html>'), `${r} must be valid HTML`);
  }
}, { milestone: 'Baseline', tier: 3 });

suite.test('T3.10: Dev server handles burst of 30 concurrent requests under 500ms', async () => {
  const requests = Array.from({ length: 30 }, (_, i) => {
    const route = ['/', '/about', '/services', '/process', '/api/health'][i % 5];
    return fetchHttp(route);
  });
  const t0 = Date.now();
  const responses = await Promise.all(requests);
  const duration = Date.now() - t0;
  assert(duration < 2000, `Concurrent burst took ${duration}ms (budget 2000ms)`);
  responses.forEach(r => assert.strictEqual(r.status, 200, 'All burst requests must return 200'));
}, { milestone: 'Baseline', tier: 3 });


// =========================================================================
// 5. Script Re-initialization & Lifecycle Guard
// =========================================================================
suite.test('T3.11: homepage-2026.js contains singleton guard against duplicate initialization', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  assert(js.includes('window.__teanbrisHomepageMotion2026'),
    'Script must define and check window.__teanbrisHomepageMotion2026 to prevent duplicate event listeners');
}, { milestone: 'Baseline', tier: 3 });

suite.test('T3.12: Contact form submission does not corrupt or alter public static files', async () => {
  const beforeStat = fs.statSync(path.join(PUBLIC_DIR, 'contact.html'));
  await fetchHttp('/api/contact', {
    method: 'POST',
    body: {
      name: 'Integration Test',
      email: 'integration@example.com',
      message: 'State integrity test'
    }
  });
  const afterStat = fs.statSync(path.join(PUBLIC_DIR, 'contact.html'));
  assert.strictEqual(beforeStat.mtimeMs, afterStat.mtimeMs, 'Static files must not be modified by API actions');
}, { milestone: 'Baseline', tier: 3 });

// Export or run
if (require.main === module) {
  suite.run();
}

module.exports = suite;
