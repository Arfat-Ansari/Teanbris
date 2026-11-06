const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const { chromium } = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'playwright'));
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.TEANBRIS_QA_URL || 'http://127.0.0.1:3000';

async function main() {
  const browser = await chromium.launch({ headless: true, executablePath: chromePath });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce'
  });
  const consoleErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(4200);

  const audit = await page.evaluate(() => {
    const duplicateIds = Object.entries(Array.from(document.querySelectorAll('[id]')).reduce((map, node) => {
      map[node.id] = (map[node.id] || 0) + 1;
      return map;
    }, {})).filter(([, count]) => count > 1);
    const unnamedControls = Array.from(document.querySelectorAll('a[href], button, input, select, textarea'))
      .filter((node) => !((node.getAttribute('aria-label') || node.textContent || node.value || '').trim()))
      .map((node) => node.outerHTML.slice(0, 180));
    const smallTargets = Array.from(document.querySelectorAll('a[href], button'))
      .filter((node) => {
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && (rect.width < 24 || rect.height < 24);
      })
      .map((node) => ({ text: (node.textContent || node.getAttribute('aria-label') || '').trim().slice(0, 80), rect: node.getBoundingClientRect().toJSON() }));
    const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6'))
      .map((node) => ({ level: Number(node.tagName.slice(1)), text: node.textContent.replace(/\s+/g, ' ').trim() }));
    const skippedHeadings = headings.filter((heading, index) => index > 0 && heading.level > headings[index - 1].level + 1);
    const primary = document.querySelector('.ts-button--primary');
    const primaryStyle = primary ? getComputedStyle(primary) : null;
    const progress = document.querySelector('.audit-thread__progress');
    return {
      lang: document.documentElement.lang,
      mainCount: document.querySelectorAll('main').length,
      h1Count: document.querySelectorAll('h1').length,
      duplicateIds,
      unnamedControls,
      smallTargets,
      skippedHeadings,
      projectCount: document.querySelectorAll('.project-card--stack').length,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      auditProgressTransform: progress ? getComputedStyle(progress).transform : null,
      primaryButton: primaryStyle ? { color: primaryStyle.color, background: primaryStyle.backgroundColor, height: primary.getBoundingClientRect().height } : null,
      horizontalOverflow: document.documentElement.scrollWidth - innerWidth
    };
  });

  const keyboardPath = [];
  for (let index = 0; index < 10; index += 1) {
    await page.keyboard.press('Tab');
    keyboardPath.push(await page.evaluate(() => {
      const active = document.activeElement;
      return {
        tag: active?.tagName,
        text: (active?.textContent || active?.getAttribute?.('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 80),
        outline: active ? getComputedStyle(active).outlineStyle : ''
      };
    }));
  }

  await browser.close();
  console.log(JSON.stringify({ consoleErrors, audit, keyboardPath }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
