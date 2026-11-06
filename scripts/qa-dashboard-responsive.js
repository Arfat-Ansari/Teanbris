const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const { chromium } = require(path.join(root, 'teanbris-studio-main', 'node_modules', 'playwright'));
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.TEANBRIS_QA_URL || 'http://127.0.0.1:3000';
const outputDir = path.join(root, 'scratch', 'dashboard-responsive-qa');
const widths = [1440, 1024, 768, 390, 320];
const portalRoutes = [
  '/portal',
  '/account/dashboard',
  '/account/dashboard/projects',
  '/account/dashboard/my-projects',
  '/account/dashboard/submit-work',
  '/account/dashboard/messages',
  '/account/dashboard/profile',
  '/project-agreement',
  '/invoice'
];

async function geometry(page) {
  return page.evaluate(() => {
    const visible = (node) => {
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    };

    const containedByScroller = (node) => {
      let parent = node.parentElement;
      while (parent && parent !== document.body) {
        const style = getComputedStyle(parent);
        const clipsX = ['auto', 'scroll', 'hidden', 'clip'].includes(style.overflowX);
        if (clipsX) {
          const parentRect = parent.getBoundingClientRect();
          const nodeRect = node.getBoundingClientRect();
          if (nodeRect.left < parentRect.left - 1 || nodeRect.right > parentRect.right + 1) return true;
        }
        parent = parent.parentElement;
      }
      return false;
    };

    const offenders = Array.from(document.querySelectorAll('body *'))
      .filter(visible)
      .filter((node) => !containedByScroller(node))
      .map((node) => {
        const rect = node.getBoundingClientRect();
        return {
          tag: node.tagName.toLowerCase(),
          id: node.id || '',
          className: typeof node.className === 'string' ? node.className.slice(0, 90) : '',
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width)
        };
      })
      .filter((item) => item.left < -1 || item.right > innerWidth + 1)
      .slice(0, 12);
    return {
      viewport: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      overflow: document.documentElement.scrollWidth - innerWidth,
      offenders
    };
  });
}

async function main() {
  await fs.promises.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: chromePath });
  const results = [];

  for (const width of widths) {
    const admin = await browser.newPage({ viewport: { width, height: 900 } });
    const pageErrors = [];
    admin.on('pageerror', (error) => pageErrors.push(error.message));
    await admin.goto(`${baseUrl}/admin`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await admin.evaluate(() => {
      const login = document.getElementById('admin-login-view');
      const dashboard = document.getElementById('admin-dashboard');
      if (login) login.style.display = 'none';
      if (dashboard) dashboard.style.display = 'block';
    });
    const panels = await admin.locator('.admin-panel-section').evaluateAll((nodes) => nodes.map((node) => node.id));
    for (const panelId of panels) {
      await admin.evaluate((id) => {
        document.querySelectorAll('.admin-panel-section').forEach((panel) => panel.classList.toggle('active', panel.id === id));
      }, panelId);
      const measure = await geometry(admin);
      results.push({ surface: 'admin', route: '/admin', panelId, width, pageErrors: [...pageErrors], ...measure });
    }
    await admin.close();

    const staticContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 900 } });
    for (const route of portalRoutes) {
      const page = await staticContext.newPage();
      const response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const measure = await geometry(page);
      results.push({ surface: 'portal', route, width, status: response && response.status(), ...measure });
      await page.close();
    }
    await staticContext.close();
  }

  await browser.close();
  const failures = results.filter((result) => result.overflow > 1 || result.offenders.length || (result.status && result.status >= 400));
  const report = { generatedAt: new Date().toISOString(), checks: results.length, failures, results };
  await fs.promises.writeFile(path.join(outputDir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ checks: results.length, failures: failures.length, firstFailures: failures.slice(0, 10) }, null, 2));
  if (failures.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
