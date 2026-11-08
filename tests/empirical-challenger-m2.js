/**
 * EMPIRICAL ADVERSARIAL CHALLENGER VERIFICATION SUITE — MILESTONE 2 REMEDIATION
 * 
 * Challenger Agent: Challenger M2-Rem-1
 * Target: CSS Cascade Resolution, Viewport Responsiveness, 3D Layer Geometry, Zero Overflow
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT_DIR = path.resolve(__dirname, '..');
const CSS_FILE = path.join(ROOT_DIR, 'public', 'homepage-2026.css');
const MIRROR_CSS_FILE = path.join(ROOT_DIR, 'teanbris-studio-main', 'public', 'homepage-2026.css');

const cssContent = fs.readFileSync(CSS_FILE, 'utf8');

// Helper: Parse CSS into Media Blocks and Rules
function parseMediaBlocks(css) {
  const blocks = [];
  const regex = /@media\s*([^{]+)\{/g;
  let match;
  while ((match = regex.exec(css)) !== null) {
    const query = match[1].trim();
    const startIndex = match.index;
    let depth = 1;
    let pos = regex.lastIndex;
    while (depth > 0 && pos < css.length) {
      if (css[pos] === '{') depth++;
      else if (css[pos] === '}') depth--;
      pos++;
    }
    blocks.push({
      query,
      startIndex,
      endIndex: pos,
      maxWidth: (query.match(/max-width:\s*(\d+)px/) ? parseInt(query.match(/max-width:\s*(\d+)px/)[1], 10) : null),
      content: css.substring(regex.lastIndex, pos - 1)
    });
  }
  return blocks;
}

// Helper: Extract declaration value for a selector in a given CSS chunk
function getDeclaration(cssChunk, selector, property) {
  const ruleRegex = /([^{}]+)\{([^}]+)\}/g;
  let match;
  let val = null;
  while ((match = ruleRegex.exec(cssChunk)) !== null) {
    const rawSelectors = match[1].replace(/\/\*[\s\S]*?\*\//g, '').split(',').map(s => s.trim());
    if (rawSelectors.includes(selector)) {
      const body = match[2];
      const propReg = new RegExp('(?:^|;)\\s*' + property + '\\s*:\\s*([^;!]+)', 'i');
      const pMatch = body.match(propReg);
      if (pMatch) {
        val = pMatch[1].trim();
      }
    }
  }
  return val;
}

// Base desktop chunk (outside all @media blocks)
function extractBaseCss(css, blocks) {
  let base = '';
  let last = 0;
  for (const b of blocks) {
    base += css.substring(last, b.startIndex);
    last = b.endIndex;
  }
  base += css.substring(last);
  return base;
}

const mediaBlocks = parseMediaBlocks(cssContent);
const baseCss = extractBaseCss(cssContent, mediaBlocks);

// Cascade resolver for a specific viewport width
function resolveCascade(viewportWidth, selector, property) {
  // 1. Base rule
  let winningVal = getDeclaration(baseCss, selector, property);
  let winningSource = 'desktop (base)';

  // 2. Iterate matching media queries in source order (cascade winning rule is last matching rule)
  for (const block of mediaBlocks) {
    if (block.query.includes('prefers-reduced-motion')) continue;
    if (block.maxWidth !== null && viewportWidth <= block.maxWidth) {
      const val = getDeclaration(block.content, selector, property);
      if (val !== null) {
        winningVal = val;
        winningSource = `@media ${block.query}`;
      }
    }
  }

  return { value: winningVal, source: winningSource };
}

const testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  failures: []
};

function runTest(name, fn) {
  testResults.total++;
  try {
    fn();
    testResults.passed++;
    console.log(`  ✓ PASS: ${name}`);
  } catch (err) {
    testResults.failed++;
    testResults.failures.push({ name, error: err.message, stack: err.stack });
    console.error(`  ✗ FAIL: ${name}`);
    console.error(`    -> ${err.message}`);
  }
}

console.log('\n======================================================================');
console.log('EMPIRICAL ADVERSARIAL CHALLENGER TEST SUITE: M2 RESPONSIVE CASCADE');
console.log('======================================================================\n');

// -------------------------------------------------------------------------
// TEST GROUP 1: 8 SPECIFIED DEVICE VIEWPORTS CASCADE AUDIT
// -------------------------------------------------------------------------
console.log('--- Group 1: 8 Device Viewports Cascade Evaluation ---');

const VIEWPORTS = [320, 560, 768, 820, 960, 1024, 1080, 1440];
const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom'];

VIEWPORTS.forEach(vp => {
  runTest(`1. Viewport ${vp}px: Winning rules retain dynamic var(--explode-z) across all 6 faces`, () => {
    FACES.forEach(face => {
      const sel = `.ts-data-face--${face}`;
      const res = resolveCascade(vp, sel, 'transform');
      assert(res.value, `No transform found for ${sel} at ${vp}px`);
      assert(
        res.value.includes('var(--explode-z'),
        `At ${vp}px, ${sel} transform "${res.value}" from ${res.source} does not contain var(--explode-z)!`
      );
    });
  });

  runTest(`1. Viewport ${vp}px: Prism and Chassis dimensional ratio guarantees enclosure`, () => {
    const prismW = parseInt(resolveCascade(vp, '.ts-data-prism', 'width').value, 10);
    const prismH = parseInt(resolveCascade(vp, '.ts-data-prism', 'height').value, 10);
    const chassisW = parseInt(resolveCascade(vp, '.ts-data-layer--chassis', 'width').value, 10);
    const chassisH = parseInt(resolveCascade(vp, '.ts-data-layer--chassis', 'height').value, 10);
    const waferW = parseInt(resolveCascade(vp, '.ts-data-layer--core', 'width').value, 10);

    assert(!isNaN(prismW) && prismW > 0, `Invalid prism width at ${vp}px`);
    assert(!isNaN(chassisW) && chassisW > 0, `Invalid chassis width at ${vp}px`);
    assert(!isNaN(waferW) && waferW > 0, `Invalid wafer width at ${vp}px`);

    // Strict containment: wafer < chassis < prism
    assert(
      waferW < chassisW,
      `Wafer width (${waferW}px) must be strictly less than chassis width (${chassisW}px) at ${vp}px`
    );
    assert(
      chassisW < prismW,
      `Chassis width (${chassisW}px) must be strictly less than prism width (${prismW}px) at ${vp}px. Protrusion detected!`
    );

    // Centering margins check
    const chassisMarginL = parseFloat(resolveCascade(vp, '.ts-data-layer--chassis', 'margin-left').value);
    const chassisMarginT = parseFloat(resolveCascade(vp, '.ts-data-layer--chassis', 'margin-top').value);
    assert.strictEqual(chassisMarginL, -chassisW / 2, `Chassis horizontal center offset mismatch at ${vp}px`);
    assert.strictEqual(chassisMarginT, -chassisH / 2, `Chassis vertical center offset mismatch at ${vp}px`);

    const perimeterBuffer = (prismW - chassisW) / 2;
    assert(perimeterBuffer >= 15, `Perimeter buffer (${perimeterBuffer}px) too small at ${vp}px`);
  });
});

// -------------------------------------------------------------------------
// TEST GROUP 2: CONTINUOUS VIEWPORT SWEEP (280px to 2560px)
// -------------------------------------------------------------------------
console.log('\n--- Group 2: Continuous Viewport Resolution Sweep (280px to 2560px in 10px steps) ---');

runTest('2.1: Continuous 229-point sweep verifies zero static clobbering across all viewports', () => {
  let sweepCount = 0;
  for (let vp = 280; vp <= 2560; vp += 10) {
    sweepCount++;
    FACES.forEach(face => {
      const sel = `.ts-data-face--${face}`;
      const res = resolveCascade(vp, sel, 'transform');
      assert(
        res.value && res.value.includes('var(--explode-z'),
        `Sweep failed at ${vp}px for ${sel}: ${res.value}`
      );
    });

    const prismW = parseInt(resolveCascade(vp, '.ts-data-prism', 'width').value, 10);
    const chassisW = parseInt(resolveCascade(vp, '.ts-data-layer--chassis', 'width').value, 10);
    assert(chassisW < prismW, `Sweep failed at ${vp}px: chassis (${chassisW}px) >= prism (${prismW}px)`);
  }
  assert.strictEqual(sweepCount, 229, `Expected 229 sweep points, got ${sweepCount}`);
});

// -------------------------------------------------------------------------
// TEST GROUP 3: EXPLODED BOARD DISPLACEMENT ORACLE & MATHEMATICAL MODEL
// -------------------------------------------------------------------------
console.log('\n--- Group 3: 3D Exploded Displacement Oracle & Mathematical Model ---');

runTest('3.1: Layer Z-Ordering Invariant (Wafer < Chassis < Face) at 0px, 52px, 115px, 200px explode values', () => {
  const explodeValues = [0, 52, 115, 200];
  const testTiers = [
    { name: 'desktop (1440px)', vp: 1440, faceScale: 1.0, topScale: 0.72 },
    { name: 'tablet (768px)',   vp: 768,  faceScale: 0.85, topScale: 0.6 },
    { name: 'mobile (320px)',   vp: 320,  faceScale: 0.7, topScale: 0.5 }
  ];

  testTiers.forEach(tier => {
    explodeValues.forEach(expZ => {
      // Base wafer Z: expZ * 0.18
      const waferZ = expZ * 0.18;
      // Chassis Z: 24px + expZ * 0.48
      const chassisZ = 24 + expZ * 0.48;

      // Lateral face Z:
      const frontTransform = resolveCascade(tier.vp, '.ts-data-face--front', 'transform').value;
      const baseDisplacementMatch = frontTransform.match(/calc\((\d+)px/);
      assert(baseDisplacementMatch, `Could not parse base displacement from ${frontTransform}`);
      const baseDisp = parseInt(baseDisplacementMatch[1], 10);

      const faceZ = baseDisp + expZ * tier.faceScale;

      // Top/bottom face Z:
      const topTransform = resolveCascade(tier.vp, '.ts-data-face--top', 'transform').value;
      const topBaseMatch = topTransform.match(/calc\((\d+)px/);
      const topBaseDisp = parseInt(topBaseMatch[1], 10);
      const topZ = topBaseDisp + expZ * tier.topScale;

      // Invariants:
      assert(waferZ < chassisZ, `Wafer Z (${waferZ}) must be < Chassis Z (${chassisZ}) on ${tier.name} at expZ=${expZ}`);
      assert(chassisZ < faceZ, `Chassis Z (${chassisZ}) must be < Lateral Face Z (${faceZ}) on ${tier.name} at expZ=${expZ}`);
      assert(chassisZ < topZ, `Chassis Z (${chassisZ}) must be < Top Face Z (${topZ}) on ${tier.name} at expZ=${expZ}`);
    });
  });
});

// -------------------------------------------------------------------------
// TEST GROUP 4: ZERO OVERFLOW & CONTAINER CONSTRAINTS
// -------------------------------------------------------------------------
console.log('\n--- Group 4: Zero Overflow & Container Constraints ---');

runTest('4.1: .ts-data-scene enforces overflow: hidden and isolation: isolate', () => {
  const overflow = resolveCascade(1440, '.ts-data-scene', 'overflow').value;
  const isolation = resolveCascade(1440, '.ts-data-scene', 'isolation').value;
  assert.strictEqual(overflow, 'hidden', '.ts-data-scene must specify overflow: hidden');
  assert.strictEqual(isolation, 'isolate', '.ts-data-scene must specify isolation: isolate');
});

runTest('4.2: Tablet & Mobile scene heights accommodate exploded prism bounding box', () => {
  VIEWPORTS.forEach(vp => {
    const minH = parseInt(resolveCascade(vp, '.ts-data-scene', 'min-height').value, 10);
    const prismH = parseInt(resolveCascade(vp, '.ts-data-prism', 'height').value, 10);
    assert(minH >= 620, `Scene min-height (${minH}px) must be >= 620px at ${vp}px`);
    // At max explode (115px), top and bottom faces separate by ~70-90px each
    // Total vertical span = prismH + 2 * faceSeparation < minH
    const maxVerticalSpan = prismH + 2 * (115 * 0.72);
    assert(
      maxVerticalSpan < minH,
      `At ${vp}px, max exploded vertical span (${maxVerticalSpan}px) exceeds scene min-height (${minH}px)`
    );
  });
});

// -------------------------------------------------------------------------
// TEST GROUP 5: SHA-256 MIRROR PARITY FOR REMEDIATED FILES
// -------------------------------------------------------------------------
console.log('\n--- Group 5: SHA-256 Parity Verification ---');

runTest('5.1: homepage-2026.css matches mirror byte-for-byte', () => {
  const crypto = require('crypto');
  const h1 = crypto.createHash('sha256').update(fs.readFileSync(CSS_FILE)).digest('hex');
  const h2 = crypto.createHash('sha256').update(fs.readFileSync(MIRROR_CSS_FILE)).digest('hex');
  assert.strictEqual(h1, h2, `SHA-256 hash mismatch between public and teanbris-studio-main/public: ${h1} vs ${h2}`);
});

console.log('\n======================================================================');
console.log(`TOTAL TESTS: ${testResults.total}`);
console.log(`PASSED:      ${testResults.passed}`);
console.log(`FAILED:      ${testResults.failed}`);
if (testResults.failed === 0) {
  console.log('CHALLENGER VERDICT: APPROVE');
} else {
  console.log('CHALLENGER VERDICT: CHALLENGE');
}
console.log('======================================================================\n');

if (testResults.failed > 0) {
  process.exit(1);
}
