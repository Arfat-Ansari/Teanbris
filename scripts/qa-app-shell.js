const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const { chromium } = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'playwright'));
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.TEANBRIS_QA_URL || 'http://127.0.0.1:3000';
const outputRoot = path.join(projectRoot, 'scratch', 'app-shell-qa');

async function main() {
  await fs.promises.mkdir(outputRoot, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: chromePath });

  const admin = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const adminErrors = [];
  admin.on('pageerror', (error) => adminErrors.push(error.message));
  await admin.goto(`${baseUrl}/admin`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await admin.waitForTimeout(1200);
  const adminMetrics = await admin.evaluate(() => {
    const login = document.getElementById('admin-login-view');
    const dashboard = document.getElementById('admin-dashboard');
    if (login) login.style.display = 'none';
    if (dashboard) dashboard.style.display = 'block';
    return {
      tabs: document.querySelectorAll('.admin-tab[data-panel]').length,
      tabRoles: document.querySelectorAll('.admin-tab[role="tab"]').length,
      safetyNotes: document.querySelectorAll('.ts-admin-safety').length,
      flowStrips: document.querySelectorAll('.admin-flow-strip').length,
      destructiveControls: document.querySelectorAll('.is-destructive').length,
      overflow: document.documentElement.scrollWidth - innerWidth
    };
  });
  await admin.screenshot({ path: path.join(outputRoot, 'admin-dashboard-simulated.jpg'), type: 'jpeg', quality: 82, fullPage: false });
  await admin.close();

  const staticContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 960 } });
  const portal = await staticContext.newPage();
  await portal.goto(`${baseUrl}/account/dashboard/projects.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const portalMetrics = await portal.evaluate(() => ({
    title: document.title,
    bodyClass: document.body.className,
    nav: document.querySelectorAll('nav').length,
    main: document.querySelectorAll('main, .vendor-container').length,
    overflow: document.documentElement.scrollWidth - innerWidth
  }));
  await portal.screenshot({ path: path.join(outputRoot, 'portal-projects-static.jpg'), type: 'jpeg', quality: 82, fullPage: false });
  await staticContext.close();
  await browser.close();

  const report = { adminMetrics, adminErrors, portalMetrics };
  await fs.promises.writeFile(path.join(outputRoot, 'report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
