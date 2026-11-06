const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const { chromium } = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'playwright'));
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.TEANBRIS_QA_URL || 'http://127.0.0.1:3000';
const outputRoot = path.join(projectRoot, 'scratch', 'motion-quality');

async function heroState(page) {
  return page.evaluate(() => {
    const state = (selector) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const style = getComputedStyle(element);
      return { opacity: style.opacity, transform: style.transform, backgroundColor: style.backgroundColor };
    };
    return {
      bodyClass: document.body.className,
      kicker: state('.ts-hero-kicker'),
      title: state('.ts-hero-title .line'),
      card: state('.ts-audit-card'),
      progress: state('.audit-thread__progress'),
      dots: Array.from(document.querySelectorAll('.audit-thread__dot')).map((element) => getComputedStyle(element).backgroundColor)
    };
  });
}

async function normalMotion(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(120);
  const heroEarly = await heroState(page);
  await page.waitForTimeout(1050);
  const heroFinal = await heroState(page);
  await page.waitForTimeout(1400);
  const heroLate = await heroState(page);

  await page.goto(`${baseUrl}/about`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(80);
  const aboutEarly = await page.evaluate(() => ({
    h1Ready: document.querySelector('.ts-page-hero h1')?.dataset.revealReady || '',
    h1Visible: document.querySelector('.ts-page-hero h1')?.classList.contains('is-visible') || false,
    h1Opacity: getComputedStyle(document.querySelector('.ts-page-hero h1')).opacity
  }));
  await page.waitForTimeout(700);
  const aboutFinal = await page.evaluate(() => ({
    h1Visible: document.querySelector('.ts-page-hero h1')?.classList.contains('is-visible') || false,
    h1Opacity: getComputedStyle(document.querySelector('.ts-page-hero h1')).opacity,
    hiddenArmedReveals: document.querySelectorAll('[data-reveal-ready="true"]:not(.is-visible)').length
  }));
  const firstRow = page.locator('.ts-row').first();
  const rowBeforeScroll = await firstRow.evaluate((element) => ({
    visible: element.classList.contains('is-visible'),
    opacity: getComputedStyle(element).opacity
  }));
  await firstRow.scrollIntoViewIfNeeded();
  await page.waitForTimeout(620);
  const rowAfterScroll = await firstRow.evaluate((element) => ({
    visible: element.classList.contains('is-visible'),
    opacity: getComputedStyle(element).opacity
  }));
  await page.close();
  return { heroEarly, heroFinal, heroLate, aboutEarly, aboutFinal, rowBeforeScroll, rowAfterScroll };
}

async function reducedMotionState(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(120);
  const home = await heroState(page);
  await page.goto(`${baseUrl}/about`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(120);
  const about = await page.evaluate(() => ({
    hiddenArmedReveals: document.querySelectorAll('[data-reveal-ready="true"]:not(.is-visible)').length,
    h1Opacity: getComputedStyle(document.querySelector('.ts-page-hero h1')).opacity,
    h1Transform: getComputedStyle(document.querySelector('.ts-page-hero h1')).transform
  }));
  await page.close();
  return { home, about };
}

async function main() {
  await fs.promises.mkdir(outputRoot, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: chromePath });
  const normal = await normalMotion(browser);
  const reduced = await reducedMotionState(browser);
  await browser.close();

  const stableHero = JSON.stringify(normal.heroFinal) === JSON.stringify(normal.heroLate);
  const report = {
    generatedAt: new Date().toISOString(),
    baseUrl,
    normal,
    reduced,
    checks: {
      heroSequenceObserved: normal.heroEarly.bodyClass.includes('ts-hero-motion-ready') || normal.heroEarly.bodyClass.includes('ts-hero-motion-run') || normal.heroEarly.bodyClass.includes('ts-motion-complete'),
      heroCopyNeverHidden: normal.heroEarly.kicker.opacity === '1' && normal.heroEarly.title.opacity === '1' && normal.heroEarly.card.opacity === '1',
      heroCompleted: normal.heroFinal.bodyClass.includes('ts-motion-complete'),
      stableHero,
      allDotsFinal: normal.heroFinal.dots.length === 4 && new Set(normal.heroFinal.dots).size === 1,
      aboutSettled: normal.aboutFinal.h1Visible && normal.aboutFinal.h1Opacity === '1',
      aboutScrollReveal: !normal.rowBeforeScroll.visible && normal.rowAfterScroll.visible && normal.rowAfterScroll.opacity === '1',
      reducedHomeFinal: reduced.home.kicker.opacity === '1' && reduced.home.card.opacity === '1',
      reducedAboutFinal: reduced.about.hiddenArmedReveals === 0 && reduced.about.h1Opacity === '1' && reduced.about.h1Transform === 'none'
    }
  };
  await fs.promises.writeFile(path.join(outputRoot, 'report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(report, null, 2));
  if (Object.values(report.checks).some((value) => !value)) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
