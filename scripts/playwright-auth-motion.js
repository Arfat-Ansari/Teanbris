const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const page = await browser.newPage();
  const navs = [];
  page.on('framenavigated', (f) => {
    if (f === page.mainFrame()) navs.push(f.url());
  });

  // 1) Auth modal close runtime test (force-open modal, no Google OAuth needed)
  await page.goto('http://127.0.0.1:3000/auth', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(800);

  const setup = await page.evaluate(() => {
    var o = document.getElementById('profile-modal-overlay');
    var c = document.getElementById('profile-modal-close');
    var s = document.getElementById('profile-modal-skip');
    if (window.openProfileSetupModal) window.openProfileSetupModal();
    else if (o) { o.classList.add('active'); o.style.display = 'flex'; o.style.opacity = '1'; o.style.visibility = 'visible'; o.style.pointerEvents = 'auto'; if (c) c.classList.add('is-open'); }
    return {
      hasOpen: typeof window.openProfileSetupModal === 'function',
      hasClose: typeof window.closeProfileSetupModal === 'function',
      overlayActive: o ? o.classList.contains('active') : false,
      closeVisible: c ? getComputedStyle(c).display !== 'none' : false,
      closeRect: c ? c.getBoundingClientRect().toJSON() : null,
      skipExists: !!s
    };
  });
  console.log('MODAL SETUP', JSON.stringify(setup, null, 2));

  // Click ×
  try {
    await page.click('#profile-modal-close', { timeout: 5000, force: true });
    await page.waitForTimeout(1200);
    const url = page.url();
    console.log('AFTER CLOSE URL', url);
    console.log('CLOSE REDIRECT OK', /portal\.html/.test(url));
  } catch (e) {
    console.log('CLOSE CLICK FAIL', e.message);
  }

  // 2) Re-open and test Skip
  await page.goto('http://127.0.0.1:3000/auth', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  await page.evaluate(() => { if (window.openProfileSetupModal) window.openProfileSetupModal(); });
  try {
    await page.click('#profile-modal-skip', { timeout: 5000, force: true });
    await page.waitForTimeout(1200);
    console.log('AFTER SKIP URL', page.url());
    console.log('SKIP REDIRECT OK', /portal\.html/.test(page.url()));
  } catch (e) {
    console.log('SKIP CLICK FAIL', e.message);
  }

  // 3) Homepage motion runtime: ScrollTrigger count + hero present
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const motion = await page.evaluate(() => {
    var st = (typeof ScrollTrigger !== 'undefined' && ScrollTrigger.getAll) ? ScrollTrigger.getAll().length : -1;
    var lines = document.querySelectorAll('.hero-line').length;
    var batchReady = document.querySelectorAll('.reveal-on-scroll').length;
    var posters = document.querySelectorAll('video[poster]').length;
    var mobileSrc = document.querySelectorAll('source[media*="768"]').length;
    return {
      gsap: typeof gsap !== 'undefined',
      lenis: typeof Lenis !== 'undefined',
      splitText: typeof SplitText !== 'undefined',
      scrollTriggers: st,
      heroLines: lines,
      revealCount: batchReady,
      posters,
      mobileSrc
    };
  });
  console.log('HOME MOTION', JSON.stringify(motion, null, 2));
  console.log('ST BUDGET OK', motion.scrollTriggers >= 0 && motion.scrollTriggers < 40);

  // 4) Reduced motion: content visible
  const page2 = await browser.newPage();
  await page2.emulateMedia({ reducedMotion: 'reduce' });
  await page2.goto('http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded' });
  await page2.waitForTimeout(1000);
  const reduced = await page2.evaluate(() => {
    var hero = document.querySelector('.hero-title');
    var reveal = document.querySelector('.reveal-on-scroll');
    var hs = hero ? getComputedStyle(hero) : null;
    var rs = reveal ? getComputedStyle(reveal) : null;
    return {
      heroOpacity: hs ? hs.opacity : null,
      revealOpacity: rs ? rs.opacity : null,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches
    };
  });
  console.log('REDUCED MOTION', JSON.stringify(reduced));
  console.log('REDUCED CONTENT VISIBLE', Number(reduced.revealOpacity) === 1);

  await browser.close();
  console.log('PLAYWRIGHT PASS COMPLETE');
})().catch((e) => {
  console.error('PLAYWRIGHT ERROR', e);
  process.exit(1);
});
