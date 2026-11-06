const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const { chromium } = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'playwright'));
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.TEANBRIS_QA_URL || 'http://127.0.0.1:3001';
const label = process.env.TEANBRIS_QA_LABEL || 'current';
const viewportWidth = Number(process.env.TEANBRIS_QA_WIDTH || 1440);
const viewportHeight = Number(process.env.TEANBRIS_QA_HEIGHT || 960);
const outputRoot = path.join(projectRoot, 'scratch', 'site-family-qa', label);

const routes = [
  '/', '/about', '/services', '/ai-data-services', '/process',
  '/projects', '/philosophy', '/contact', '/auth', '/login', '/portal', '/dashboard', '/account', '/reset-password',
  '/privacy', '/terms', '/thank-you', '/admin-setup', '/admin',
  '/vendor', '/vendor-login', '/vendor-dashboard', '/vendor-projects', '/vendor-my-projects',
  '/vendor-submit-work', '/vendor-messages', '/vendor-profile',
  '/account/dashboard/index.html', '/account/dashboard/projects.html', '/account/dashboard/my-projects.html',
  '/account/dashboard/submit-work.html', '/account/dashboard/messages.html', '/account/dashboard/profile.html',
  '/account/dashboard', '/account/dashboard/projects', '/account/dashboard/my-projects',
  '/account/dashboard/submit-work', '/account/dashboard/messages', '/account/dashboard/profile'
];

const safeName = (route) => route === '/' ? 'home' : route.replace(/^\//, '').replace(/\/$/, '').replace(/[\\/]+/g, '--');

async function main() {
  await fs.promises.mkdir(outputRoot, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: chromePath });
  const results = [];

  for (const route of routes) {
    const page = await browser.newPage({ viewport: { width: viewportWidth, height: viewportHeight }, deviceScaleFactor: 1 });
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    page.on('pageerror', (error) => pageErrors.push(error.message));

    let response;
    try {
      response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1200);
      let metrics;
      for (let attempt = 0; attempt < 3 && !metrics; attempt += 1) {
        try {
          metrics = await page.evaluate(() => ({
            url: location.href,
            title: document.title,
            h1: document.querySelector('h1')?.textContent.replace(/\s+/g, ' ').trim() || '',
            bodyClass: document.body.className,
            mainCount: document.querySelectorAll('main').length,
            navCount: document.querySelectorAll('nav').length,
            formCount: document.querySelectorAll('form').length,
            buttonCount: document.querySelectorAll('button').length,
            scrollWidth: document.documentElement.scrollWidth,
            viewportWidth: innerWidth,
            scrollHeight: document.documentElement.scrollHeight
          }));
        } catch (error) {
          if (!/Execution context was destroyed/.test(error.message) || attempt === 2) throw error;
          await page.waitForTimeout(600);
        }
      }
      await page.screenshot({
        path: path.join(outputRoot, `${safeName(route)}.jpg`),
        type: 'jpeg', quality: 80, fullPage: true
      });
      results.push({ route, status: response?.status(), metrics, consoleErrors, pageErrors });
    } catch (error) {
      results.push({ route, error: error.message, consoleErrors, pageErrors });
    }
    await page.close();
  }

  await browser.close();
  const report = { generatedAt: new Date().toISOString(), baseUrl, label, viewport: { width: viewportWidth, height: viewportHeight }, results };
  await fs.promises.writeFile(path.join(outputRoot, 'report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
