const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const { chromium } = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'playwright'));
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outputRoot = path.join(projectRoot, 'scratch', 'homepage-2026-qa');
const baseUrl = process.env.TEANBRIS_QA_URL || 'http://127.0.0.1:3000';
const viewports = [
  { name: 'desktop-1440', width: 1440, height: 1000 },
  { name: 'laptop-1024', width: 1024, height: 900 },
  { name: 'tablet-768', width: 768, height: 900 },
  { name: 'mobile-375', width: 375, height: 812 }
];

async function main() {
  await fs.promises.mkdir(outputRoot, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: chromePath });
  const results = [];

  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => pageErrors.push(error.message));
    const response = await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(4200);
    const metrics = await page.evaluate(() => ({
      title: document.title,
      h1: document.querySelector('h1')?.textContent.replace(/\s+/g, ' ').trim(),
      bodyClass: document.body.className,
      projects: document.querySelectorAll('#homepage-projects-grid .project-card--stack').length,
      headings: Array.from(document.querySelectorAll('h2')).map((node) => node.textContent.replace(/\s+/g, ' ').trim()),
      viewportWidth: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      navButtonVisible: getComputedStyle(document.querySelector('#nav-toggle')).display !== 'none',
      reducedMotionSupported: matchMedia('(prefers-reduced-motion: reduce)').media.includes('prefers-reduced-motion')
    }));
    await page.screenshot({
      path: path.join(outputRoot, `${viewport.name}-viewport.jpg`),
      type: 'jpeg',
      quality: 86,
      fullPage: false
    });
    let mobileMenu = null;
    if (viewport.width <= 768) {
      await page.click('#nav-toggle');
      await page.waitForTimeout(180);
      mobileMenu = await page.evaluate(() => ({
        expanded: document.querySelector('#nav-toggle')?.getAttribute('aria-expanded'),
        menuActive: document.querySelector('#nav-menu')?.classList.contains('active'),
        bodyLocked: document.body.classList.contains('nav-open')
      }));
      await page.screenshot({
        path: path.join(outputRoot, `${viewport.name}-menu.jpg`),
        type: 'jpeg',
        quality: 86,
        fullPage: false
      });
      await page.keyboard.press('Escape');
    }
    await page.screenshot({
      path: path.join(outputRoot, `${viewport.name}.jpg`),
      type: 'jpeg',
      quality: 82,
      fullPage: true
    });
    results.push({ viewport, status: response?.status(), consoleErrors, pageErrors, metrics, mobileMenu });
    await page.close();
  }

  const privacy = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await privacy.goto(`${baseUrl}/privacy`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await privacy.waitForTimeout(800);
  const privacyMetrics = await privacy.evaluate(() => {
    const h1 = document.querySelector('h1');
    const style = h1 ? getComputedStyle(h1) : null;
    return {
      bodyClass: document.body.className,
      h1: h1?.textContent.trim(),
      h1Size: style?.fontSize,
      h1LineHeight: style?.lineHeight,
      overflow: document.documentElement.scrollWidth - innerWidth
    };
  });
  await privacy.close();
  await browser.close();

  const report = { generatedAt: new Date().toISOString(), results, privacyMetrics };
  await fs.promises.writeFile(path.join(outputRoot, 'qa-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
