/**
 * Challenger M2-2: Full DOM Simulation Adversarial Harness
 * Milestone 2: Homepage #modalities 3D Exploded Board Integration
 *
 * Simulates browser DOM, Pointer Events, Scroll RAF, and MediaQueryList
 * to stress-test runtime behavior of public/homepage-2026.js under
 * hostile input patterns without external dependencies.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const { ROOT_DIR, PUBLIC_DIR } = require('./test-helpers');

console.log('\n======================================================');
console.log('Running Challenger M2-2 DOM Simulation Stress Test');
console.log('======================================================\n');

// Mock DOM Node factory
class MockElement {
  constructor(tagName, id = '', className = '') {
    this.tagName = tagName.toUpperCase();
    this.id = id;
    this.className = className;
    this.dataset = {};
    this.attributes = {};
    this.style = {
      _props: {},
      setProperty(prop, val) { this._props[prop] = String(val); },
      getPropertyValue(prop) { return this._props[prop] || ''; }
    };
    this.children = [];
    this.listeners = {};
    this.textContent = '';
    this._capturedPointers = new Set();
  }

  classList = {
    _classes: new Set(),
    add(...cls) { cls.forEach(c => this._classes.add(c)); },
    remove(...cls) { cls.forEach(c => this._classes.delete(c)); },
    toggle(c, force) {
      if (force === undefined) {
        if (this._classes.has(c)) this._classes.delete(c);
        else this._classes.add(c);
      } else if (force) {
        this._classes.add(c);
      } else {
        this._classes.delete(c);
      }
    },
    contains(c) { return this._classes.has(c); }
  };

  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] || null; }
  hasAttribute(name) { return name in this.attributes; }

  addEventListener(type, fn, opts) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(fn);
  }

  dispatchEvent(evt) {
    if (!evt.target) evt.target = this;
    evt.currentTarget = this;
    const handlers = this.listeners[evt.type] || [];
    for (const h of handlers) h(evt);
  }

  setPointerCapture(id) { this._capturedPointers.add(id); }
  releasePointerCapture(id) { this._capturedPointers.delete(id); }
  hasPointerCapture(id) { return this._capturedPointers.has(id); }

  getBoundingClientRect() {
    return {
      top: this._rectTop !== undefined ? this._rectTop : 200,
      left: 100,
      width: 600,
      height: 800,
      bottom: (this._rectTop !== undefined ? this._rectTop : 200) + 800,
      right: 700
    };
  }

  closest(selector) {
    if (selector === 'button' && this.tagName === 'BUTTON') return this;
    return null;
  }
}

// Build Document Mock
function createSandbox() {
  const documentListeners = {};
  const windowListeners = {};
  let rafQueue = [];

  const section = new MockElement('section', 'modalities', 'ts-section ts-modalities');
  section._rectTop = 400;

  const scene = new MockElement('div', '', 'ts-data-scene');
  const prism = new MockElement('div', '', 'ts-data-prism');
  const readout = new MockElement('div', '', 'ts-data-readout');
  const readoutStrong = new MockElement('strong', '', '');
  const readoutSmall = new MockElement('small', '', '');

  const controls = [
    new MockElement('button', '', 'is-active'),
    new MockElement('button', '', ''),
    new MockElement('button', '', ''),
    new MockElement('button', '', '')
  ];
  controls[0].setAttribute('data-data-face', '0');
  controls[0].setAttribute('aria-pressed', 'true');
  controls[1].setAttribute('data-data-face', '1');
  controls[1].setAttribute('aria-pressed', 'false');
  controls[2].setAttribute('data-data-face', '2');
  controls[2].setAttribute('aria-pressed', 'false');
  controls[3].setAttribute('data-data-face', '3');
  controls[3].setAttribute('aria-pressed', 'false');

  let reducedMotionListeners = [];
  const reducedMotion = {
    matches: false,
    addEventListener(event, handler) {
      reducedMotionListeners.push(handler);
    }
  };

  const bodyMock = new MockElement('body');

  const documentMock = {
    readyState: 'complete',
    body: bodyMock,
    getElementById(id) {
      if (id === 'modalities') return section;
      return null;
    },
    querySelector(sel) {
      if (sel === '.ts-modalities') return section;
      if (sel === '.ts-data-scene') return scene;
      if (sel === '.ts-data-prism') return prism;
      if (sel === '.ts-data-readout strong') return readoutStrong;
      if (sel === '.ts-data-readout small') return readoutSmall;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '.ts-data-controls button' || sel === '[data-data-face]') return controls;
      if (sel === '.ts-data-face') return [new MockElement('div'), new MockElement('div'), new MockElement('div'), new MockElement('div')];
      return [];
    },
    addEventListener(type, fn) {
      if (!documentListeners[type]) documentListeners[type] = [];
      documentListeners[type].push(fn);
    }
  };

  // Mock scene querySelector
  scene.querySelector = function(sel) {
    if (sel === '.ts-data-prism') return prism;
    if (sel === '.ts-data-readout strong') return readoutStrong;
    if (sel === '.ts-data-readout small') return readoutSmall;
    return null;
  };
  scene.querySelectorAll = function(sel) {
    if (sel.includes('data-data-face')) return controls;
    return [];
  };
  section.querySelector = function(sel) {
    if (sel === '.ts-data-scene') return scene;
    return null;
  };

  const windowMock = {
    innerHeight: 900,
    innerWidth: 1440,
    setTimeout: (cb, ms) => setTimeout(cb, ms),
    clearTimeout: (id) => clearTimeout(id),
    matchMedia(query) {
      if (query.includes('prefers-reduced-motion')) return reducedMotion;
      return { matches: false, addEventListener() {} };
    },
    requestAnimationFrame(cb) {
      const id = rafQueue.length + 1;
      rafQueue.push(cb);
      return id;
    },
    addEventListener(type, fn) {
      if (!windowListeners[type]) windowListeners[type] = [];
      windowListeners[type].push(fn);
    },
    flushRaf() {
      const current = rafQueue;
      rafQueue = [];
      for (const cb of current) cb();
    },
    dispatchWindowEvent(type, evt = {}) {
      const handlers = windowListeners[type] || [];
      for (const h of handlers) h(evt);
    }
  };

  return {
    document: documentMock,
    window: windowMock,
    section,
    scene,
    readoutStrong,
    readoutSmall,
    controls,
    reducedMotion,
    fireReducedMotionChange(matches) {
      reducedMotion.matches = matches;
      for (const h of reducedMotionListeners) h({ matches });
    }
  };
}

async function runAdversarialDomSimulation() {
  const sandboxEnv = createSandbox();

  // Read homepage-2026.js source code
  const jsSource = fs.readFileSync(path.join(PUBLIC_DIR, 'homepage-2026.js'), 'utf8');

  // Create isolated VM context
  const context = {
    window: sandboxEnv.window,
    document: sandboxEnv.document,
    requestAnimationFrame: sandboxEnv.window.requestAnimationFrame,
    setTimeout: sandboxEnv.window.setTimeout,
    clearTimeout: sandboxEnv.window.clearTimeout,
    console: { log() {}, warn() {}, error() {} },
    Math,
    String,
    Number,
    Infinity,
    NaN,
    isNaN,
    isFinite
  };

  vm.createContext(context);
  vm.runInContext(jsSource, context);
  sandboxEnv.window.flushRaf();

  console.log('  ✓ Initialized homepage-2026.js inside sandbox cleanly');

  // Test 1: Rapid Scroll Jitter (1,000 frames)
  console.log('  Testing 1: Rapid scroll events under erratic view heights (-5000px to +15000px)...');
  for (let i = 0; i < 1000; i++) {
    const randomTop = (Math.random() - 0.3) * 15000;
    sandboxEnv.section._rectTop = randomTop;
    sandboxEnv.window.dispatchWindowEvent('scroll');
    sandboxEnv.window.flushRaf();

    const turn = sandboxEnv.scene.style.getPropertyValue('--data-turn');
    const tilt = sandboxEnv.scene.style.getPropertyValue('--data-tilt');
    const explode = sandboxEnv.scene.style.getPropertyValue('--explode');
    const explodeZ = sandboxEnv.scene.style.getPropertyValue('--explode-z');

    assert(!turn.includes('NaN'), `Turn value was NaN on iteration ${i}: ${turn}`);
    assert(!tilt.includes('NaN'), `Tilt value was NaN on iteration ${i}: ${tilt}`);
    assert(!explode.includes('NaN'), `Explode value was NaN on iteration ${i}: ${explode}`);
    assert(!explodeZ.includes('NaN'), `ExplodeZ value was NaN on iteration ${i}: ${explodeZ}`);

    const explodeNum = parseFloat(explode);
    const explodeZNum = parseFloat(explodeZ);
    assert(explodeNum >= 0 && explodeNum <= 1.0, `Explode out of range [0, 1]: ${explodeNum}`);
    assert(explodeZNum >= 0 && explodeZNum <= 115.0, `ExplodeZ out of range [0, 115]: ${explodeZNum}`);
  }
  console.log('    -> PASSED: All 1,000 rapid scroll frames yielded bounded, non-NaN CSS values.');

  // Test 2: Pointer Drag with Extreme Out-of-Bounds Movements and Release
  console.log('  Testing 2: Pointer drag turntable with out-of-bounds coords (-999,999px) and capture release...');
  sandboxEnv.scene.dispatchEvent({
    type: 'pointerdown',
    pointerId: 42,
    clientX: 300,
    clientY: 400,
    pointerType: 'mouse',
    target: sandboxEnv.scene
  });

  assert.strictEqual(sandboxEnv.scene.dataset.dragging, 'true', 'Scene should have data-dragging="true"');
  assert(sandboxEnv.scene.hasPointerCapture(42), 'Scene should acquire pointer capture for pointerId 42');

  // Drag across extreme coords
  for (let step = 0; step < 100; step++) {
    const xCoord = (step % 2 === 0 ? 1 : -1) * 999999;
    sandboxEnv.scene.dispatchEvent({
      type: 'pointermove',
      pointerId: 42,
      clientX: xCoord,
      clientY: 500,
      pointerType: 'mouse',
      target: sandboxEnv.scene
    });
  }

  // Release pointer far away from scene
  sandboxEnv.scene.dispatchEvent({
    type: 'pointerup',
    pointerId: 42,
    clientX: 999999,
    clientY: 999999,
    pointerType: 'mouse',
    target: sandboxEnv.scene
  });

  assert.strictEqual(sandboxEnv.scene.dataset.dragging, 'false', 'Scene should set data-dragging="false" after pointerup');
  assert(!sandboxEnv.scene.hasPointerCapture(42), 'Scene should release pointer capture');
  console.log('    -> PASSED: Out-of-bounds drag release cleanly restored resting state.');

  // Test 3: Gesture Cancellation (pointercancel)
  console.log('  Testing 3: Gesture cancellation via pointercancel (incoming call / OS gesture)...');
  sandboxEnv.scene.dispatchEvent({
    type: 'pointerdown',
    pointerId: 99,
    clientX: 300,
    clientY: 400,
    pointerType: 'touch',
    target: sandboxEnv.scene
  });
  assert.strictEqual(sandboxEnv.scene.dataset.dragging, 'true');

  sandboxEnv.scene.dispatchEvent({
    type: 'pointercancel',
    pointerId: 99,
    clientX: 300,
    clientY: 400,
    pointerType: 'touch',
    target: sandboxEnv.scene
  });

  assert.strictEqual(sandboxEnv.scene.dataset.dragging, 'false', 'pointercancel must terminate dragging');
  assert(!sandboxEnv.scene.hasPointerCapture(99), 'pointercancel must release pointer capture');
  console.log('    -> PASSED: pointercancel handled gracefully with 0 dangling state.');

  // Test 4: Sequential Button Activations
  console.log('  Testing 4: Sequential Face selector buttons click & ARIA state transitions...');
  const expectedFaces = [
    { title: '01 / Voice', detail: 'Source and speaker context' },
    { title: '02 / Vision', detail: 'Capture and scene variation' },
    { title: '03 / Text', detail: 'Judgment and taxonomy' },
    { title: '04 / Review', detail: 'Approval and delivery record' }
  ];

  for (let idx = 0; idx < 4; idx++) {
    sandboxEnv.controls[idx].dispatchEvent({
      type: 'click',
      target: sandboxEnv.controls[idx]
    });

    assert.strictEqual(sandboxEnv.scene.dataset.activeFace, String(idx), `Active face should be ${idx}`);
    assert.strictEqual(sandboxEnv.controls[idx].getAttribute('aria-pressed'), 'true', `Control ${idx} should have aria-pressed="true"`);

    for (let other = 0; other < 4; other++) {
      if (other !== idx) {
        assert.strictEqual(sandboxEnv.controls[other].getAttribute('aria-pressed'), 'false', `Control ${other} should have aria-pressed="false"`);
      }
    }

    assert.strictEqual(sandboxEnv.readoutStrong.textContent, expectedFaces[idx].title, 'Readout title match');
    assert.strictEqual(sandboxEnv.readoutSmall.textContent, expectedFaces[idx].detail, 'Readout detail match');

    const explodeZVal = parseFloat(sandboxEnv.scene.style.getPropertyValue('--explode-z'));
    assert(explodeZVal >= 52.0, `Button click must ensure min explode separation >= 52px, got ${explodeZVal}`);
  }
  console.log('    -> PASSED: All 4 button transitions, ARIA states, and readouts verified.');

  // Test 5: Dynamic prefers-reduced-motion Toggling
  console.log('  Testing 5: Dynamic prefers-reduced-motion change event...');
  sandboxEnv.fireReducedMotionChange(true);
  const reducedExplode = sandboxEnv.scene.style.getPropertyValue('--explode');
  const reducedExplodeZ = sandboxEnv.scene.style.getPropertyValue('--explode-z');
  assert.strictEqual(reducedExplode, '0.000', 'Explode should clamp to 0 under reduced-motion');
  assert.strictEqual(reducedExplodeZ, '0.0px', 'ExplodeZ should clamp to 0 under reduced-motion');

  // Verify scroll is suppressed during reduced motion
  sandboxEnv.section._rectTop = 450;
  sandboxEnv.window.dispatchWindowEvent('scroll');
  sandboxEnv.window.flushRaf();
  assert.strictEqual(sandboxEnv.scene.style.getPropertyValue('--explode'), '0.000');
  assert.strictEqual(sandboxEnv.scene.style.getPropertyValue('--explode-z'), '0.0px');

  // Toggle back to full motion
  sandboxEnv.fireReducedMotionChange(false);
  sandboxEnv.window.flushRaf();
  const restoredExplode = parseFloat(sandboxEnv.scene.style.getPropertyValue('--explode'));
  assert(restoredExplode > 0, 'Explode should resume reactivity once reduced motion is disabled');
  console.log('    -> PASSED: Dynamic reduced-motion clamp and resume verified.');

  console.log('\n------------------------------------------------------');
  console.log('CHALLENGER DOM SIMULATION VERDICT: 100% EMPIRICALLY ROBUST');
  console.log('------------------------------------------------------\n');
}

runAdversarialDomSimulation().catch((err) => {
  console.error('DOM Simulation failed:', err);
  process.exit(1);
});
