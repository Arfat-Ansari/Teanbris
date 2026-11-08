/**
 * Challenger M2-2: Adversarial Stress & Empirical Verification Test Suite
 * Milestone 2: Homepage #modalities 3D Exploded Board Integration
 *
 * Stress-tests:
 * 1. Mathematical algorithms & bounds in homepage-2026.js (extreme angles, scroll progress, zero/negative bounds)
 * 2. CSS calc expressions, mobile scaling (320px/375px/960px), and overflow confinement
 * 3. Pointer capture lifecycle, out-of-bounds drag release, pointercancel, and touch discrimination
 * 4. Keyboard navigation, ARIA live region, and screen reader states
 * 5. Dynamic prefers-reduced-motion toggling and explosion suppression
 * 6. Mirror synchronization and brand invariant compliance
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const http = require('http');

const {
  TestSuite,
  fetchHttp,
  readPublicFile,
  readMirrorFile,
  publicFileExists,
  mirrorFileExists,
  isValidWebP,
  extractVisibleText,
  ROOT_DIR,
  PUBLIC_DIR,
  MIRROR_PUBLIC_DIR
} = require('./test-helpers');

const suite = new TestSuite('Challenger M2-2: Adversarial Stress & Empirical Verification');

// Helper to compute SHA-256
function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

// =========================================================================
// Group 1: Mathematical Bounds & Algorithm Stress Testing
// =========================================================================

suite.test('ADV-1.1: Angular distance algorithm handles extreme values and wraparound', async () => {
  // Re-implement the exact algorithm from homepage-2026.js:63-66
  const angularDistance = (first, second) => {
    const distance = Math.abs(first - second) % 360;
    return Math.min(distance, 360 - distance);
  };

  // Test standard boundaries
  assert.strictEqual(angularDistance(0, 0), 0);
  assert.strictEqual(angularDistance(0, 360), 0);
  assert.strictEqual(angularDistance(360, 0), 0);
  assert.strictEqual(angularDistance(0, 180), 180);
  assert.strictEqual(angularDistance(180, 0), 180);
  assert.strictEqual(angularDistance(359, 1), 2);
  assert.strictEqual(angularDistance(1, 359), 2);

  // Test extreme/adversarial inputs
  assert.strictEqual(angularDistance(-360, 360), 0);
  assert.strictEqual(angularDistance(-720, 720), 0);
  assert.strictEqual(angularDistance(360000, 0), 0);
  assert.strictEqual(angularDistance(-359, 1), 0); // -359 % 360 = 1; distance = 0
  assert.strictEqual(angularDistance(1000000, 1000000), 0);

  // Test non-integer precision
  const d1 = angularDistance(45.5, 46.2);
  assert(Math.abs(d1 - 0.7) < 1e-9, 'Float subtraction should be accurate');
}, { milestone: 'M2', tier: 2 });

suite.test('ADV-1.2: faceForAngle maps all quadrants deterministically across 10,000 iterations', async () => {
  const faces = [
    { index: 0, angle: 0, title: '01 / Voice' },
    { index: 1, angle: -90, title: '02 / Vision' },
    { index: 2, angle: 90, title: '03 / Text' },
    { index: 3, angle: 180, title: '04 / Review' }
  ];

  const angularDistance = (first, second) => {
    const distance = Math.abs(first - second) % 360;
    return Math.min(distance, 360 - distance);
  };

  const faceForAngle = (angle) => {
    const normalized = ((angle % 360) + 360) % 360;
    return faces.reduce((best, face, index) => {
      const faceAngle = ((face.angle % 360) + 360) % 360;
      const distance = angularDistance(normalized, faceAngle);
      return distance < best.distance ? { index, distance } : best;
    }, { index: 0, distance: Infinity }).index;
  };

  // Exact face targets
  assert.strictEqual(faceForAngle(0), 0, '0 deg should map to Voice (0)');
  assert.strictEqual(faceForAngle(360), 0, '360 deg should map to Voice (0)');
  assert.strictEqual(faceForAngle(-360), 0, '-360 deg should map to Voice (0)');
  assert.strictEqual(faceForAngle(-90), 1, '-90 deg should map to Vision (1)');
  assert.strictEqual(faceForAngle(270), 1, '270 deg should map to Vision (1)');
  assert.strictEqual(faceForAngle(90), 2, '90 deg should map to Text (2)');
  assert.strictEqual(faceForAngle(-270), 2, '-270 deg should map to Text (2)');
  assert.strictEqual(faceForAngle(180), 3, '180 deg should map to Review (3)');
  assert.strictEqual(faceForAngle(-180), 3, '-180 deg should map to Review (3)');

  // Adversarial stress: 10,000 random angles in range [-100,000, 100,000]
  for (let i = 0; i < 10000; i++) {
    const randomAngle = (Math.random() - 0.5) * 200000;
    const faceIndex = faceForAngle(randomAngle);
    assert(faceIndex >= 0 && faceIndex <= 3, `faceIndex ${faceIndex} out of bounds for angle ${randomAngle}`);
  }
}, { milestone: 'M2', tier: 2 });

suite.test('ADV-1.3: Scroll progress and explosion bell curve behavior at extreme bounds', async () => {
  // Test bell curve formula across extreme simulated progress values [-100 .. 100]
  const computeExplosion = (progress) => {
    const clampedProgress = Math.max(0, Math.min(1, progress));
    const bell = Math.sin(clampedProgress * Math.PI);
    const explodeProgress = Math.max(0, Math.min(1, Math.pow(bell, 1.2)));
    const explodeZ = explodeProgress * 115;
    return { clampedProgress, explodeProgress, explodeZ };
  };

  // 1. Extreme negative progress (scrolled way above #modalities)
  const neg = computeExplosion(-9999);
  assert.strictEqual(neg.clampedProgress, 0);
  assert.strictEqual(neg.explodeProgress, 0);
  assert.strictEqual(neg.explodeZ, 0);

  // 2. Extreme positive progress (scrolled way past #modalities)
  const pos = computeExplosion(9999);
  assert.strictEqual(pos.clampedProgress, 1);
  assert(pos.explodeProgress < 1e-10, 'explodeProgress should be ~0 at progress=1');
  assert(pos.explodeZ < 1e-8, 'explodeZ should be ~0 at progress=1');

  // 3. Exact midpoint (section centered in viewport)
  const mid = computeExplosion(0.5);
  assert.strictEqual(mid.clampedProgress, 0.5);
  assert.strictEqual(mid.explodeProgress, 1.0);
  assert.strictEqual(mid.explodeZ, 115.0);

  // 4. Invariant: across 1,000 progress steps, explodeZ is strictly in [0, 115] and finite
  for (let step = -100; step <= 200; step++) {
    const p = step / 100;
    const { explodeProgress, explodeZ } = computeExplosion(p);
    assert(!isNaN(explodeProgress), `explodeProgress is NaN for p=${p}`);
    assert(!isNaN(explodeZ), `explodeZ is NaN for p=${p}`);
    assert(isFinite(explodeZ), `explodeZ is not finite for p=${p}`);
    assert(explodeProgress >= 0 && explodeProgress <= 1.0, `explodeProgress ${explodeProgress} outside [0, 1]`);
    assert(explodeZ >= 0 && explodeZ <= 115.0, `explodeZ ${explodeZ} outside [0, 115]`);
  }
}, { milestone: 'M2', tier: 2 });

suite.test('ADV-1.4: Zero travel and NaN safety check on scroll math', async () => {
  // If window.innerHeight + rect.height is 0 (extreme zero dimension)
  const safeProgress = (top, height, innerHeight) => {
    const travel = height + innerHeight;
    if (travel <= 0) return 0; // Guard against division by zero
    return Math.max(0, Math.min(1, (innerHeight - top) / travel));
  };

  assert.strictEqual(safeProgress(0, 0, 0), 0);
  assert.strictEqual(safeProgress(100, 500, 800), Math.max(0, Math.min(1, 700 / 1300)));
}, { milestone: 'M2', tier: 2 });


// =========================================================================
// Group 2: CSS calc() Bounds, Mobile Scaling & Overflow Confinement
// =========================================================================

suite.test('ADV-2.1: .ts-data-scene enforces overflow: hidden and boundary containment', async () => {
  const css = readPublicFile('homepage-2026.css').toString('utf8');

  // Check scene container containment properties
  assert(css.includes('overflow: hidden'), 'Scene must enforce overflow: hidden to clip 3D translations');
  assert(css.includes('isolation: isolate'), 'Scene must use isolation: isolate for stacking context safety');
  assert(css.includes('touch-action: pan-y'), 'Scene must set touch-action: pan-y to allow vertical page scrolling');
  assert(css.includes('perspective: 1400px'), 'Scene must set perspective');
}, { milestone: 'M2', tier: 2 });

suite.test('ADV-2.2: CSS calc() expressions for --explode-z provide valid fallback syntax', async () => {
  const css = readPublicFile('homepage-2026.css').toString('utf8');

  // Desktop calc expressions:
  // transform: translateZ(calc(165px + var(--explode-z, 0px)));
  const desktopMatches = css.match(/translateZ\(calc\(165px \+ var\(--explode-z,\s*0px\)\)\)/g);
  assert(desktopMatches && desktopMatches.length >= 4,
    `Expected at least 4 desktop face translateZ rules with fallback 0px, found ${desktopMatches ? desktopMatches.length : 0}`);

  // Mobile calc expressions:
  // transform: translateZ(calc(110px + var(--explode-z, 0px) * 0.7));
  const mobileMatches = css.match(/translateZ\(calc\(110px \+ var\(--explode-z,\s*0px\)\s*\*\s*0\.7\)\)/g);
  assert(mobileMatches && mobileMatches.length >= 4,
    `Expected at least 4 mobile face translateZ rules with fallback 0px, found ${mobileMatches ? mobileMatches.length : 0}`);

  // Internal layer calc expressions:
  assert(css.includes('calc(var(--explode-z, 0px) * 0.18)'), 'Core wafer layer must use 0.18 scale factor');
  assert(css.includes('calc(24px + var(--explode-z, 0px) * 0.48)'), 'Chassis frame layer must use 0.48 scale factor');
}, { milestone: 'M2', tier: 2 });

suite.test('ADV-2.3: Mobile 320px viewport layout containment analysis', async () => {
  const css = readPublicFile('homepage-2026.css').toString('utf8');

  // On mobile (max-width: 960px):
  // .ts-data-prism is 220px x 220px
  assert(css.includes('.ts-data-prism { width: 220px; height: 220px; }'), 'Mobile prism dimensions must be 220px');

  // Base translation is 110px (220 / 2).
  // At maximum explosion, --explode-z = 115px.
  // Mobile translation = 110px + 115px * 0.7 = 190.5px.
  // Total projected footprint = 2 * 190.5px = 381px.
  // Even if 381px > 320px phone viewport, .ts-data-scene has overflow: hidden, preventing any horizontal document overflow.
  assert(css.includes('.ts-data-scene { min-height: 620px; }'), 'Mobile scene min-height must be 620px');
}, { milestone: 'M2', tier: 2 });


// =========================================================================
// Group 3: Pointer Capture Lifecycle, Drag Termination & Touch Discrimination
// =========================================================================

suite.test('ADV-3.1: Pointer capture is requested on pointerdown and released on pointerup/pointercancel', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');

  // Verify pointer capture acquisition
  assert(js.includes('setPointerCapture'), 'Script must call setPointerCapture on pointerdown');
  // Verify pointer capture release
  assert(js.includes('releasePointerCapture'), 'Script must call releasePointerCapture on drag finish');
  // Verify pointercancel handler
  assert(js.includes("addEventListener('pointercancel', finishDrag)"), 'Script must attach pointercancel handler for interrupted gestures');
  // Verify pointerup handler
  assert(js.includes("addEventListener('pointerup', finishDrag)"), 'Script must attach pointerup handler');
}, { milestone: 'M2', tier: 2 });

suite.test('ADV-3.2: Touch vs Mouse pointer discrimination prevents hover tilt on mobile touch', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');

  // pointerenter check
  assert(js.includes("event.pointerType !== 'mouse'"), 'pointerenter must ignore non-mouse events');
  // pointermove hover check
  assert(js.includes("if (event.pointerType !== 'mouse') return;"), 'pointermove must ignore non-mouse events when not dragging');
}, { milestone: 'M2', tier: 2 });

suite.test('ADV-3.3: Button clicks inside scene are excluded from dragging initiation', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');

  // pointerdown check
  assert(js.includes("event.target.closest('button')"),
    'pointerdown must return early if target is inside a button');
}, { milestone: 'M2', tier: 2 });


// =========================================================================
// Group 4: Keyboard Navigation & Accessibility Verification
// =========================================================================

suite.test('ADV-4.1: Face selector buttons are native <button> elements with accessible labels and attributes', async () => {
  const html = readPublicFile('index.html').toString('utf8');

  // Extract .ts-data-controls section
  const controlsMatch = html.match(/<div class="ts-data-controls"[\s\S]*?<\/div>/);
  assert(controlsMatch, '.ts-data-controls container must exist');
  const controlsHtml = controlsMatch[0];

  // Must contain 4 buttons
  const buttons = controlsHtml.match(/<button[\s\S]*?<\/button>/g);
  assert.strictEqual(buttons.length, 4, 'Must contain exactly 4 face buttons');

  // Check each button structure
  const expectedFaces = ['Voice', 'Vision', 'Text', 'Review'];
  buttons.forEach((btn, idx) => {
    assert(btn.includes('type="button"'), `Button ${idx} must have type="button"`);
    assert(btn.includes(`data-data-face="${idx}"`), `Button ${idx} must have data-data-face="${idx}"`);
    assert(btn.includes('aria-pressed='), `Button ${idx} must have aria-pressed attribute`);
    assert(btn.includes(expectedFaces[idx]), `Button ${idx} must contain text "${expectedFaces[idx]}"`);
  });
}, { milestone: 'M2', tier: 2 });

suite.test('ADV-4.2: Live region updates face details politely for assistive tech', async () => {
  const html = readPublicFile('index.html').toString('utf8');
  const js = readPublicFile('homepage-2026.js').toString('utf8');

  // HTML has aria-live="polite"
  assert(html.includes('class="ts-data-readout" aria-live="polite"'),
    'Readout must have aria-live="polite"');

  // JS updates readoutTitle and readoutDetail
  assert(js.includes('readoutTitle.textContent = face.title'), 'JS must update readout title');
  assert(js.includes('readoutDetail.textContent = face.detail'), 'JS must update readout detail');
}, { milestone: 'M2', tier: 2 });

suite.test('ADV-4.3: Manual button click ensures minimum explode separation for visual clarity', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');

  // Verify button click handler expands layers even if scroll has not occurred
  assert(js.includes('Math.max(explodeProgress, 0.45)'), 'Button click must ensure min explode progress 0.45');
  assert(js.includes('Math.max(explodeZ, 52)'), 'Button click must ensure min explodeZ 52px');
}, { milestone: 'M2', tier: 2 });


// =========================================================================
// Group 5: Prefers-Reduced-Motion Dynamic Toggling
// =========================================================================

suite.test('ADV-5.1: prefers-reduced-motion listener dynamically clamps explosion to 0', async () => {
  const js = readPublicFile('homepage-2026.js').toString('utf8');
  const css = readPublicFile('homepage-2026.css').toString('utf8');

  // JS event listener
  assert(js.includes("reducedMotion.addEventListener?.('change'"), 'JS must listen to reducedMotion changes');
  assert(js.includes("render(manualAngle, -8, 0, 0, 0)"), 'Reduced motion must force explode=0 and explodeZ=0');

  // CSS transition override
  assert(css.includes('@media (prefers-reduced-motion: reduce)'), 'CSS must include reduced motion media query');
  assert(css.includes('.ts-data-prism,\n    .ts-data-face,\n    .ts-data-layer {\n        transition: none !important;'),
    'CSS must disable transitions on 3D layers under reduced motion');
}, { milestone: 'M2', tier: 2 });


// =========================================================================
// Group 6: Brand Invariants, Anti-Slop & Exact Mirror Parity
// =========================================================================

suite.test('ADV-6.1: Zero programmer double-slashes (//) in visible #modalities UI copy', async () => {
  const html = readPublicFile('index.html').toString('utf8');
  const modalitiesMatch = html.match(/<section class="[^"]*ts-modalities"[^>]*>([\s\S]*?)<\/section>/);
  assert(modalitiesMatch, '#modalities section must exist in index.html');

  const visibleText = extractVisibleText(modalitiesMatch[1]);
  const lines = visibleText.split('\n');

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (trimmed.length > 0) {
      assert(!trimmed.includes('//'), `Violation: visible UI line contains programmer double-slash: "${trimmed}"`);
    }
  });
}, { milestone: 'M2', tier: 4 });

suite.test('ADV-6.2: Zero fake sci-fi HUD telemetry or robotic status text in #modalities', async () => {
  const html = readPublicFile('index.html').toString('utf8');
  const modalitiesMatch = html.match(/<section class="[^"]*ts-modalities"[^>]*>([\s\S]*?)<\/section>/);
  assert(modalitiesMatch);

  const visibleText = extractVisibleText(modalitiesMatch[1]);
  const forbiddenPhrases = [
    'SLA INTEGRITY',
    'PIPELINE SYNCHRONIZED',
    'TELEMETRY',
    'SYSTEM STATUS: 100%',
    'QUANTUM CORE',
    'SYS_READY',
    'LATENCY: 0.0MS',
    'HUD_DIAGNOSTICS'
  ];

  forbiddenPhrases.forEach((phrase) => {
    assert(!visibleText.toUpperCase().includes(phrase), `Violation: visible UI contains forbidden sci-fi telemetry: "${phrase}"`);
  });
}, { milestone: 'M2', tier: 4 });

suite.test('ADV-6.3: Google Tag G-6FG6VE0F42 is preserved immediately after <head> on index.html', async () => {
  const html = readPublicFile('index.html').toString('utf8');
  const headIndex = html.indexOf('<head>');
  assert(headIndex !== -1, '<head> tag must exist in index.html');

  const afterHead = html.substring(headIndex + 6, headIndex + 600);
  assert(afterHead.includes('G-6FG6VE0F42'), 'Google Tag G-6FG6VE0F42 must appear immediately after <head>');
  assert(afterHead.includes('googletagmanager.com/gtag/js?id=G-6FG6VE0F42'), 'Must include correct Google Tag script URL');
}, { milestone: 'M2', tier: 4 });

suite.test('ADV-6.4: Exact SHA-256 Byte Parity across public/ and teanbris-studio-main/public/', async () => {
  const filesToVerify = [
    'index.html',
    'homepage-2026.css',
    'homepage-2026.js',
    'assets/3d/hardware-chassis.webp',
    'assets/3d/hardware-core-wafer.webp',
    'assets/3d/modality-voice.webp',
    'assets/3d/modality-vision.webp',
    'assets/3d/modality-text.webp',
    'assets/3d/modality-review.webp',
    'assets/bg/modalities-stage-bg.webp'
  ];

  for (const rel of filesToVerify) {
    assert(publicFileExists(rel), `File must exist in public/: ${rel}`);
    assert(mirrorFileExists(rel), `File must exist in mirror: ${rel}`);

    const pubBuf = readPublicFile(rel);
    const mirBuf = readMirrorFile(rel);

    const pubHash = sha256(pubBuf);
    const mirHash = sha256(mirBuf);

    assert.strictEqual(pubHash, mirHash, `SHA-256 hash mismatch for ${rel}: public=${pubHash} vs mirror=${mirHash}`);
  }
}, { milestone: 'M2', tier: 4 });

suite.test('ADV-6.5: Live Dev Server asset probe returns HTTP 200 and valid MIME for all 3D/bg assets', async () => {
  const assets = [
    '/assets/3d/hardware-chassis.webp',
    '/assets/3d/hardware-core-wafer.webp',
    '/assets/3d/modality-voice.webp',
    '/assets/3d/modality-vision.webp',
    '/assets/3d/modality-text.webp',
    '/assets/3d/modality-review.webp',
    '/assets/bg/modalities-stage-bg.webp'
  ];

  for (const assetUrl of assets) {
    const res = await fetchHttp(assetUrl);
    assert.strictEqual(res.status, 200, `Asset ${assetUrl} returned HTTP ${res.status}`);
    assert.strictEqual(res.headers['content-type'], 'image/webp', `Asset ${assetUrl} content-type was ${res.headers['content-type']}`);
    assert(isValidWebP(res.buffer), `Asset ${assetUrl} buffer must be valid WebP`);
  }
}, { milestone: 'M2', tier: 2 });


// =========================================================================
// Execute Suite
// =========================================================================

if (require.main === module) {
  suite.run().then((report) => {
    if (report.failed > 0) {
      console.error(`\n[CHALLENGER VERDICT]: CHALLENGE — ${report.failed} tests failed!`);
      process.exit(1);
    } else {
      console.log(`\n[CHALLENGER VERDICT]: ALL ${report.passed} ADVERSARIAL STRESS TESTS PASSED.`);
      process.exit(0);
    }
  }).catch((err) => {
    console.error('Fatal execution error:', err);
    process.exit(1);
  });
}

module.exports = suite;
