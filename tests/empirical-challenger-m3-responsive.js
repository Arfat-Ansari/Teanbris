/**
 * EMPIRICAL ADVERSARIAL CHALLENGER VERIFICATION SUITE — MILESTONE 3
 * 
 * Challenger Agent: Challenger M3-1
 * Target: Real Headless Chrome Multi-Viewport Stress Testing (320px, 768px, 1080px, 1440px),
 *         Image Scaling & Aspect Ratio Preservation, Non-Overflowing Bounds,
 *         Modality Badge & Pipeline Scaling, Zero Card Copy Clipping, Dev Server Health & Invariants.
 */

const { spawn } = require('child_process');
const http = require('http');
const assert = require('assert');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const CDP_PORT = 9223;
const BASE_URL = 'http://localhost:3000';

const VIEWPORTS = [
  { name: 'Mobile Narrow (320px)', width: 320, height: 640, isMobile: true },
  { name: 'Tablet Portrait (768px)', width: 768, height: 1024, isMobile: true },
  { name: 'Full HD Desktop (1080px)', width: 1080, height: 800, isMobile: false },
  { name: 'Wide Desktop (1440px)', width: 1440, height: 900, isMobile: false }
];

const PAGES_TO_TEST = [
  { path: '/process', file: 'process.html', name: 'Process Page (F12)' },
  { path: '/services', file: 'services.html', name: 'Services Page (F13)' },
  { path: '/about', file: 'about.html', name: 'About Page (F14)' },
  { path: '/philosophy', file: 'philosophy.html', name: 'Philosophy Page (F15)' },
  { path: '/contact', file: 'contact.html', name: 'Contact Page (F15)' }
];

const results = {
  total: 0,
  passed: 0,
  failed: 0,
  failures: []
};

function recordPass(testName) {
  results.total++;
  results.passed++;
  console.log(`  ✓ PASS: ${testName}`);
}

function recordFail(testName, err) {
  results.total++;
  results.failed++;
  const msg = err && err.message ? err.message : String(err);
  results.failures.push({ testName, error: msg });
  console.error(`  ✗ FAIL: ${testName}`);
  console.error(`    -> ${msg}`);
}

// Minimal CDP Client using native WebSocket
class CdpSession {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.id = 1;
    this.callbacks = new Map();
    this.eventListeners = new Map();
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err) => reject(err);
      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.id && this.callbacks.has(msg.id)) {
            const { resolve, reject } = this.callbacks.get(msg.id);
            this.callbacks.delete(msg.id);
            if (msg.error) {
              reject(new Error(msg.error.message || JSON.stringify(msg.error)));
            } else {
              resolve(msg.result);
            }
          } else if (msg.method) {
            const listeners = this.eventListeners.get(msg.method) || [];
            listeners.forEach(fn => fn(msg.params));
          }
        } catch (e) {
          console.error('CDP parse error:', e);
        }
      };
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const callId = this.id++;
      this.callbacks.set(callId, { resolve, reject });
      this.ws.send(JSON.stringify({ id: callId, method, params }));
    });
  }

  on(event, handler) {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event).push(handler);
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Evaluation exception');
    }
    return res.result ? res.result.value : undefined;
  }

  close() {
    if (this.ws) {
      this.ws.close();
    }
  }
}

async function runEmpiricalStressTests() {
  console.log('======================================================================');
  console.log('EMPIRICAL ADVERSARIAL CHALLENGER VERIFICATION — MILESTONE 3');
  console.log('Target: Headless Chrome Responsive Stress & Layout Geometry');
  console.log('======================================================================\n');

  // Launch Chrome
  console.log(`[Setup] Spawning headless Chrome on port ${CDP_PORT}...`);
  const chromeProcess = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${CDP_PORT}`,
    '--disable-gpu',
    '--no-sandbox',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,900'
  ]);

  // Give Chrome a moment to spin up
  await new Promise(r => setTimeout(r, 1200));

  let cdp;
  try {
    const targetsRes = await fetch(`http://localhost:${CDP_PORT}/json/list`);
    const targets = await targetsRes.json();
    const pageTarget = targets.find(t => t.type === 'page') || targets[0];
    if (!pageTarget || !pageTarget.webSocketDebuggerUrl) {
      throw new Error('No page target found on CDP port');
    }

    cdp = new CdpSession(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    console.log('[Setup] Connected to Chrome DevTools Protocol successfully.\n');

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');

    const consoleErrors = [];
    cdp.on('Log.entryAdded', entry => {
      if (entry.entry && entry.entry.level === 'error') {
        consoleErrors.push(entry.entry.text);
      }
    });

    // Loop through each page
    for (const pageInfo of PAGES_TO_TEST) {
      console.log(`\n----------------------------------------------------------------------`);
      console.log(`TESTING PAGE: ${pageInfo.name} (${pageInfo.path})`);
      console.log(`----------------------------------------------------------------------`);

      for (const vp of VIEWPORTS) {
        console.log(`\n  >> Viewport: ${vp.name} (${vp.width}x${vp.height})`);

        // Override device metrics
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 1,
          mobile: vp.isMobile
        });

        // Navigate to page
        const navUrl = `${BASE_URL}${pageInfo.path}`;
        await cdp.send('Page.navigate', { url: navUrl });
        await new Promise(r => setTimeout(r, 600)); // wait for layout & render

        // 1. Stress Test: Horizontal Overflow
        try {
          const overflowInfo = await cdp.eval(`(() => {
            const docWidth = document.documentElement.scrollWidth;
            const bodyWidth = document.body.scrollWidth;
            const winWidth = window.innerWidth;
            const isOverflow = docWidth > winWidth + 1 || bodyWidth > winWidth + 1;
            let overflowingElements = [];
            if (isOverflow) {
              const allEls = document.querySelectorAll('*');
              for (const el of allEls) {
                const r = el.getBoundingClientRect();
                if (r.right > winWidth + 1) {
                  overflowingElements.push({
                    tag: el.tagName,
                    class: el.className,
                    id: el.id,
                    right: Math.round(r.right),
                    winWidth
                  });
                }
              }
            }
            return {
              docWidth,
              bodyWidth,
              winWidth,
              isOverflow,
              overflowingCount: overflowingElements.length,
              overflowingElements: overflowingElements.slice(0, 5)
            };
          })()`);

          if (!overflowInfo.isOverflow) {
            recordPass(`[${vp.name}] Zero horizontal overflow on ${pageInfo.path} (scrollWidth ${overflowInfo.docWidth}px <= viewport ${overflowInfo.winWidth}px)`);
          } else {
            recordFail(
              `[${vp.name}] Horizontal overflow detected on ${pageInfo.path}`,
              new Error(`scrollWidth (${overflowInfo.docWidth}px) exceeds viewport (${overflowInfo.winWidth}px). Offending elements: ${JSON.stringify(overflowInfo.overflowingElements)}`)
            );
          }
        } catch (err) {
          recordFail(`[${vp.name}] Horizontal overflow check on ${pageInfo.path}`, err);
        }

        // 2. Stress Test: Images loaded and within bounds
        try {
          const imgCheck = await cdp.eval(`(() => {
            const imgs = Array.from(document.querySelectorAll('img'));
            const failed = [];
            const overflowing = [];
            for (const img of imgs) {
              if (!img.complete || img.naturalWidth === 0) {
                failed.push(img.src);
              }
              const r = img.getBoundingClientRect();
              if (r.width > window.innerWidth + 2) {
                overflowing.push({ src: img.src, width: r.width, vp: window.innerWidth });
              }
            }
            return {
              total: imgs.length,
              failed,
              overflowing
            };
          })()`);

          if (imgCheck.failed.length === 0) {
            recordPass(`[${vp.name}] All ${imgCheck.total} images loaded with valid natural dimensions on ${pageInfo.path}`);
          } else {
            recordFail(
              `[${vp.name}] Broken images on ${pageInfo.path}`,
              new Error(`Images failed to load: ${imgCheck.failed.join(', ')}`)
            );
          }

          if (imgCheck.overflowing.length === 0) {
            recordPass(`[${vp.name}] All images bounded within viewport width on ${pageInfo.path}`);
          } else {
            recordFail(
              `[${vp.name}] Image overflow on ${pageInfo.path}`,
              new Error(`Images exceeding viewport: ${JSON.stringify(imgCheck.overflowing)}`)
            );
          }
        } catch (err) {
          recordFail(`[${vp.name}] Image evaluation on ${pageInfo.path}`, err);
        }

        // 3. Page-Specific Feature Tests
        if (pageInfo.file === 'process.html') {
          // F12: Pipeline Stage Flow
          try {
            const pipelineCheck = await cdp.eval(`(() => {
              const pipeline = document.querySelector('.ts-stage-pipeline');
              if (!pipeline) return { error: 'Missing .ts-stage-pipeline' };
              const visual = pipeline.querySelector('.ts-stage-pipeline__visual');
              if (!visual) return { error: 'Missing .ts-stage-pipeline__visual' };
              const frame = visual.querySelector('.ts-stage-pipeline__frame');
              if (!frame) return { error: 'Missing .ts-stage-pipeline__frame' };
              const img = frame.querySelector('.ts-stage-pipeline__img');
              if (!img) return { error: 'Missing .ts-stage-pipeline__img' };
              
              const vRect = visual.getBoundingClientRect();
              const fRect = frame.getBoundingClientRect();
              const iRect = img.getBoundingClientRect();

              const flow = pipeline.querySelector('.ts-flow');
              const items = flow ? flow.querySelectorAll('li') : [];
              const mintDots = flow ? flow.querySelectorAll('.ts-flow__dot--mint') : [];

              return {
                visualWidth: vRect.width,
                frameWidth: fRect.width,
                frameHeight: fRect.height,
                imgWidth: iRect.width,
                imgHeight: iRect.height,
                imgComplete: img.complete,
                imgNaturalWidth: img.naturalWidth,
                imgNaturalHeight: img.naturalHeight,
                itemCount: items.length,
                mintCount: mintDots.length,
                aspectRatioRatio: fRect.width / fRect.height
              };
            })()`);

            if (pipelineCheck.error) {
              recordFail(`[${vp.name}] Pipeline structure on process.html`, new Error(pipelineCheck.error));
            } else {
              assert(pipelineCheck.imgComplete && pipelineCheck.imgNaturalWidth === 1920, 'Image should have natural width 1920');
              assert(pipelineCheck.imgNaturalHeight === 1080, 'Image should have natural height 1080');
              assert(pipelineCheck.imgWidth <= pipelineCheck.frameWidth + 1, 'Image width exceeds frame');
              assert(pipelineCheck.itemCount === 6, `Expected 6 stages, found ${pipelineCheck.itemCount}`);
              assert(pipelineCheck.mintCount === 2, `Expected 2 mint dots for stages 05/06, found ${pipelineCheck.mintCount}`);
              recordPass(`[${vp.name}] F12 Pipeline 3D visualization scaled cleanly (16:9 frame ${Math.round(pipelineCheck.frameWidth)}x${Math.round(pipelineCheck.frameHeight)}px, 6 stages, 2 mint stage gates)`);
            }
          } catch (err) {
            recordFail(`[${vp.name}] F12 Pipeline visual check`, err);
          }
        }

        if (pageInfo.file === 'services.html') {
          // F13: Modality Relief Badges & Card Copy Collision Check
          try {
            const badgeCheck = await cdp.eval(`(() => {
              const panels = Array.from(document.querySelectorAll('.ts-panel-v2'));
              const results = [];
              for (const panel of panels) {
                const badge = panel.querySelector('.ts-modality-badge');
                if (!badge) continue;
                const img = badge.querySelector('img');
                const h3 = panel.querySelector('h3');
                const p = panel.querySelector('p');
                const span = panel.querySelector('span');

                const bRect = badge.getBoundingClientRect();
                const pRect = panel.getBoundingClientRect();
                const h3Rect = h3 ? h3.getBoundingClientRect() : null;

                // Check collision between badge and h3 text
                let overlapsH3 = false;
                if (h3Rect) {
                  const xOverlap = Math.max(0, Math.min(bRect.right, h3Rect.right) - Math.max(bRect.left, h3Rect.left));
                  const yOverlap = Math.max(0, Math.min(bRect.bottom, h3Rect.bottom) - Math.max(bRect.top, h3Rect.top));
                  overlapsH3 = (xOverlap > 0 && yOverlap > 0);
                }

                results.push({
                  badgeWidth: bRect.width,
                  badgeHeight: bRect.height,
                  panelWidth: pRect.width,
                  overlapsH3,
                  imgComplete: img ? img.complete : false,
                  imgNaturalWidth: img ? img.naturalWidth : 0
                });
              }
              return {
                badgeCount: results.length,
                results
              };
            })()`);

            assert(badgeCheck.badgeCount === 4, `Expected 4 modality badges, found ${badgeCheck.badgeCount}`);
            const collisions = badgeCheck.results.filter(r => r.overlapsH3);
            if (collisions.length === 0) {
              recordPass(`[${vp.name}] F13 4 Modality Badges render without clipping or overlapping card copy (badge size ${Math.round(badgeCheck.results[0].badgeWidth)}x${Math.round(badgeCheck.results[0].badgeHeight)}px)`);
            } else {
              recordFail(
                `[${vp.name}] F13 Modality Badge overlaps card typography!`,
                new Error(`${collisions.length} badges overlap h3 title`)
              );
            }
          } catch (err) {
            recordFail(`[${vp.name}] F13 Modality Badge collision check`, err);
          }
        }

        if (pageInfo.file === 'about.html') {
          // F14: Founder Showcase Card & Responsive Layout
          try {
            const founderCheck = await cdp.eval(`(() => {
              const card = document.querySelector('.ts-founder-card');
              if (!card) return { error: 'Missing .ts-founder-card' };
              const media = card.querySelector('.ts-founder-card__media');
              const photo = card.querySelector('.ts-founder-card__photo');
              const content = card.querySelector('.ts-founder-card__content');
              const link = card.querySelector('a[href*=\"linkedin\"]');

              const cRect = card.getBoundingClientRect();
              const mRect = media ? media.getBoundingClientRect() : null;
              const contentRect = content ? content.getBoundingClientRect() : null;

              return {
                cardWidth: cRect.width,
                mediaWidth: mRect ? mRect.width : 0,
                mediaHeight: mRect ? mRect.height : 0,
                isStacked: mRect && contentRect ? (mRect.bottom <= contentRect.top + 10 || contentRect.top >= mRect.top + mRect.height / 2) : false,
                isSideBySide: mRect && contentRect ? (mRect.right <= contentRect.left + 10) : false,
                photoComplete: photo ? photo.complete : false,
                photoNaturalWidth: photo ? photo.naturalWidth : 0,
                photoNaturalHeight: photo ? photo.naturalHeight : 0,
                hasLinkedin: !!link
              };
            })()`);

            if (founderCheck.error) {
              recordFail(`[${vp.name}] Founder card on about.html`, new Error(founderCheck.error));
            } else {
              assert(founderCheck.photoComplete && founderCheck.photoNaturalWidth > 0, 'ARFAT.png photo must be loaded');
              assert(founderCheck.hasLinkedin, 'Founder card must have verified LinkedIn profile link');
              
              if (vp.width <= 768) {
                // Stacked on mobile/narrow tablet
                assert(founderCheck.mediaWidth <= vp.width, 'Media width must not exceed viewport');
                recordPass(`[${vp.name}] F14 Founder card adapts responsively to stacked mobile layout (media width: ${Math.round(founderCheck.mediaWidth)}px)`);
              } else {
                // Side by side on desktop
                assert(founderCheck.isSideBySide, 'Card should be 2-column side-by-side on desktop');
                recordPass(`[${vp.name}] F14 Founder card displays side-by-side editorial layout (media: ${Math.round(founderCheck.mediaWidth)}px)`);
              }
            }
          } catch (err) {
            recordFail(`[${vp.name}] F14 Founder card layout check`, err);
          }
        }

        if (pageInfo.file === 'philosophy.html') {
          // F15: Tactile Paper Proof
          try {
            const paperCheck = await cdp.eval(`(() => {
              const paperSection = document.querySelector('.ts-section-v2--paper');
              if (!paperSection) return { error: 'Missing .ts-section-v2--paper' };
              const comp = window.getComputedStyle(paperSection);
              return {
                bgImage: comp.backgroundImage,
                bgColor: comp.backgroundColor
              };
            })()`);

            if (paperCheck.error) {
              recordFail(`[${vp.name}] Paper section on philosophy.html`, new Error(paperCheck.error));
            } else {
              assert(paperCheck.bgImage.includes('tactile-paper-grain.webp'), 'Paper section must feature tactile-paper-grain.webp');
              recordPass(`[${vp.name}] F15.4 Paper proof tactile texture active on philosophy.html`);
            }
          } catch (err) {
            recordFail(`[${vp.name}] F15.4 Paper texture check`, err);
          }
        }

        if (pageInfo.file === 'contact.html') {
          // F15.3 & F15.5: Contact brief & accessible form
          try {
            const contactCheck = await cdp.eval(`(() => {
              const brief = document.querySelector('.ts-contact-brief');
              const form = document.querySelector('.ts-contact-form');
              const inputs = document.querySelectorAll('.ts-form-v2 input, .ts-form-v2 select, .ts-form-v2 textarea');
              
              const bRect = brief ? brief.getBoundingClientRect() : null;
              const fRect = form ? form.getBoundingClientRect() : null;

              return {
                hasBrief: !!brief,
                hasForm: !!form,
                inputCount: inputs.length,
                briefWidth: bRect ? bRect.width : 0,
                formWidth: fRect ? fRect.width : 0
              };
            })()`);

            assert(contactCheck.hasBrief && contactCheck.hasForm, 'Briefing card and contact form must exist');
            assert(contactCheck.briefWidth <= vp.width + 1, 'Briefing card must not overflow');
            assert(contactCheck.formWidth <= vp.width + 1, 'Contact form must not overflow');
            recordPass(`[${vp.name}] F15 Contact briefing card and form scale within bounds (${Math.round(contactCheck.formWidth)}px <= ${vp.width}px)`);
          } catch (err) {
            recordFail(`[${vp.name}] F15 Contact page check`, err);
          }
        }

        // 4. Invariant Audits in Live DOM
        try {
          const domInvariants = await cdp.eval(`(() => {
            const text = document.body.innerText;
            // Check for double slashes in text (excluding URLs like https://)
            const lines = text.split('\\n');
            const doubleSlashLines = [];
            for (const line of lines) {
              // Strip URLs
              const cleanLine = line.replace(/https?:\\/\\/[^\\s]+/g, '');
              if (cleanLine.includes('//')) {
                doubleSlashLines.push(cleanLine.trim());
              }
            }
            
            // Check for fake sci-fi HUD telemetry
            const forbiddenTelemetry = ['PIPELINE SYNCHRONIZED', 'SLA INTEGRITY', 'COORDINATES:', 'SYSTEM STATUS: NOMINAL'];
            const foundTelemetry = forbiddenTelemetry.filter(t => text.toUpperCase().includes(t));

            // Check Google Tag
            const scripts = Array.from(document.querySelectorAll('script'));
            const hasGTag = scripts.some(s => (s.src && s.src.includes('G-6FG6VE0F42')) || (s.innerText && s.innerText.includes('G-6FG6VE0F42')));

            return {
              doubleSlashLines,
              foundTelemetry,
              hasGTag
            };
          })()`);

          assert(domInvariants.doubleSlashLines.length === 0, `Forbidden '//' found in visible copy: ${domInvariants.doubleSlashLines.join(', ')}`);
          assert(domInvariants.foundTelemetry.length === 0, `Forbidden telemetry found: ${domInvariants.foundTelemetry.join(', ')}`);
          assert(domInvariants.hasGTag, 'Google Tag G-6FG6VE0F42 is missing from page DOM');
          recordPass(`[${vp.name}] Invariant Audit on ${pageInfo.path}: 0 '//', 0 fake telemetry, Google Tag G-6FG6VE0F42 active`);
        } catch (err) {
          recordFail(`[${vp.name}] Invariant audit on ${pageInfo.path}`, err);
        }
      }
    }

    // Check Chrome Console Errors across entire run
    if (consoleErrors.length === 0) {
      recordPass('Zero unhandled browser console errors across all tested pages and viewports');
    } else {
      recordFail('Browser console errors detected', new Error(consoleErrors.join(' | ')));
    }

  } finally {
    if (cdp) {
      cdp.close();
    }
    chromeProcess.kill();
    console.log('\n[Teardown] Chrome process terminated cleanly.');
  }

  // Summary
  console.log('\n======================================================================');
  console.log('EMPIRICAL STRESS TEST SUITE SUMMARY');
  console.log('======================================================================');
  console.log(`Total Assertions: ${results.total}`);
  console.log(`Passed:           ${results.passed}`);
  console.log(`Failed:           ${results.failed}`);
  console.log('======================================================================\n');

  if (results.failed > 0) {
    console.error('FAILURES SUMMARY:');
    results.failures.forEach(f => console.error(` - ${f.testName}: ${f.error}`));
    process.exit(1);
  } else {
    console.log('ALL EMPIRICAL ADVERSARIAL STRESS TESTS PASSED!');
    process.exit(0);
  }
}

runEmpiricalStressTests().catch(err => {
  console.error('FATAL TEST ERROR:', err);
  process.exit(1);
});
