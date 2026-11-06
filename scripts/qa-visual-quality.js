const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const { chromium } = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'playwright'));
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.TEANBRIS_QA_URL || 'http://127.0.0.1:3000';
const label = process.env.TEANBRIS_QA_LABEL || 'visual-current';
const captureScreenshots = process.env.TEANBRIS_QA_SCREENSHOTS !== '0';
const reducedMotion = process.env.TEANBRIS_QA_REDUCED_MOTION === '1';
const outputRoot = path.join(projectRoot, 'scratch', 'visual-quality', label);

const allRoutes = [
  '/', '/about', '/services', '/ai-data-services', '/process',
  '/projects', '/philosophy', '/contact', '/auth', '/portal', '/reset-password',
  '/privacy', '/terms', '/thank-you', '/admin-setup', '/admin',
  '/account/dashboard', '/account/dashboard/projects', '/account/dashboard/my-projects',
  '/account/dashboard/submit-work', '/account/dashboard/messages', '/account/dashboard/profile'
];
const scope = process.env.TEANBRIS_QA_SCOPE || 'all';
const routeOverride = process.env.TEANBRIS_QA_ROUTE;
const appRoutes = ['/auth', '/portal', '/admin', '/admin-setup'];
const scopedRoutes = scope === 'marketing'
  ? allRoutes.filter((route) => !route.startsWith('/account/') && !appRoutes.includes(route))
  : scope === 'apps'
    ? allRoutes.filter((route) => route.startsWith('/account/') || appRoutes.includes(route))
    : allRoutes;
const routes = routeOverride ? [routeOverride] : scopedRoutes;

const viewports = [
  { name: 'desktop', width: 1440, height: 960 },
  { name: 'mobile', width: 390, height: 844 }
];

const safeName = (route) => route === '/' ? 'home' : route.replace(/^\//, '').replace(/[\\/]+/g, '--');

async function inspectPage(page) {
  return page.evaluate(() => {
    const parseColor = (value) => {
      const match = value && value.match(/rgba?\(([^)]+)\)/i);
      if (!match) return null;
      const parts = match[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return { r: parts[0], g: parts[1], b: parts[2], a: Number.isFinite(parts[3]) ? parts[3] : 1 };
    };
    const composite = (top, bottom) => {
      const alpha = top.a + bottom.a * (1 - top.a);
      if (!alpha) return { r: 0, g: 0, b: 0, a: 0 };
      return {
        r: (top.r * top.a + bottom.r * bottom.a * (1 - top.a)) / alpha,
        g: (top.g * top.a + bottom.g * bottom.a * (1 - top.a)) / alpha,
        b: (top.b * top.a + bottom.b * bottom.a * (1 - top.a)) / alpha,
        a: alpha
      };
    };
    const luminance = ({ r, g, b }) => {
      const channel = (value) => {
        const s = value / 255;
        return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
      };
      return .2126 * channel(r) + .7152 * channel(g) + .0722 * channel(b);
    };
    const ratio = (a, b) => {
      const l1 = luminance(a);
      const l2 = luminance(b);
      return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
    };
    const effectiveBackground = (element) => {
      const layers = [];
      let node = element;
      while (node && node.nodeType === Node.ELEMENT_NODE) {
        const color = parseColor(getComputedStyle(node).backgroundColor);
        if (color && color.a > 0) layers.push(color);
        node = node.parentElement;
      }
      let result = parseColor(getComputedStyle(document.documentElement).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
      if (result.a === 0) result = { r: 255, g: 255, b: 255, a: 1 };
      for (let index = layers.length - 1; index >= 0; index -= 1) result = composite(layers[index], result);
      return result;
    };
    const label = (element) => {
      const text = (element.innerText || element.getAttribute('aria-label') || element.value || '').replace(/\s+/g, ' ').trim();
      return text.slice(0, 100);
    };
    const selector = (element) => {
      if (element.id) return `#${element.id}`;
      const classes = Array.from(element.classList).slice(0, 3).join('.');
      return `${element.tagName.toLowerCase()}${classes ? `.${classes}` : ''}`;
    };
    const isVisible = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > .01 && rect.width > 2 && rect.height > 2;
    };
    const controls = Array.from(document.querySelectorAll('a[href], button, input[type="button"], input[type="submit"], [role="button"]'))
      .filter(isVisible)
      .map((element) => {
        const style = getComputedStyle(element);
        const foreground = parseColor(style.color);
        const background = effectiveBackground(element);
        const contrast = foreground ? ratio(foreground, background) : null;
        return {
          selector: selector(element),
          text: label(element),
          contrast: contrast ? Number(contrast.toFixed(2)) : null,
          color: style.color,
          background: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight
        };
      });
    const textIssues = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,label,small,strong,span,a,button'))
      .filter((element) => isVisible(element) && label(element) && !Array.from(element.children).some((child) => isVisible(child) && label(child)))
      .map((element) => {
        const style = getComputedStyle(element);
        const foreground = parseColor(style.color);
        const background = effectiveBackground(element);
        const contrast = foreground ? ratio(foreground, background) : 21;
        const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
        return {
          selector: selector(element),
          text: label(element),
          contrast: Number(contrast.toFixed(2)),
          required: large ? 3 : 4.5,
          color: style.color,
          background: style.backgroundColor
        };
      })
      .filter((item) => item.contrast < item.required);
    const animations = Array.from(document.querySelectorAll('*'))
      .filter(isVisible)
      .map((element) => {
        const style = getComputedStyle(element);
        return {
          selector: selector(element),
          animationName: style.animationName,
          animationDuration: style.animationDuration,
          animationIterationCount: style.animationIterationCount,
          transitionDuration: style.transitionDuration,
          transitionProperty: style.transitionProperty
        };
      })
      .filter((item) => item.animationName !== 'none' || item.transitionDuration.split(',').some((value) => parseFloat(value) > .7));

    return {
      url: location.href,
      title: document.title,
      h1: document.querySelector('h1')?.innerText.replace(/\s+/g, ' ').trim() || '',
      viewport: { width: innerWidth, height: innerHeight },
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      revealReadyCount: document.querySelectorAll('[data-reveal-ready="true"]').length,
      hiddenRevealCount: document.querySelectorAll('[data-reveal-ready="true"]:not(.is-visible)').length,
      hiddenRevealItems: Array.from(document.querySelectorAll('[data-reveal-ready="true"]:not(.is-visible)')).map((element) => ({
        selector: selector(element),
        text: label(element),
        top: Math.round(element.getBoundingClientRect().top)
      })),
      dataFieldLayerCount: Array.from(document.querySelectorAll('*')).filter((element) => {
        const style = getComputedStyle(element);
        const before = getComputedStyle(element, '::before');
        const after = getComputedStyle(element, '::after');
        return [style.backgroundImage, before.backgroundImage, after.backgroundImage].some((value) => value.includes('teanbris-data-field.svg'));
      }).length,
      controls,
      controlIssues: controls.filter((item) => item.contrast !== null && item.contrast < 4.5),
      textIssues,
      animations
    };
  });
}

async function main() {
  await fs.promises.mkdir(outputRoot, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: chromePath });
  const results = [];

  for (const viewport of viewports) {
    for (const route of routes) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
      if (reducedMotion) await page.emulateMedia({ reducedMotion: 'reduce' });
      const consoleErrors = [];
      const pageErrors = [];
      const httpErrors = [];
      page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
      page.on('pageerror', (error) => pageErrors.push(error.message));
      page.on('response', (response) => { if (response.status() >= 400) httpErrors.push({ status: response.status(), url: response.url() }); });
      try {
        const response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.waitForTimeout(captureScreenshots ? 900 : 300);
        if (route === '/portal') {
          await page.waitForTimeout(1400);
          await page.waitForLoadState('domcontentloaded', { timeout: 5000 }).catch(() => {});
        }
        await page.evaluate(async (scrollDelay) => {
          const previousScrollBehavior = document.documentElement.style.scrollBehavior;
          document.documentElement.style.scrollBehavior = 'auto';
          const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
          for (let y = 0; y <= max; y += Math.max(500, Math.floor(innerHeight * .72))) {
            scrollTo(0, y);
            await new Promise((resolve) => setTimeout(resolve, scrollDelay));
          }
          scrollTo(0, max);
          await new Promise((resolve) => setTimeout(resolve, scrollDelay));
          scrollTo(0, 0);
          document.documentElement.style.scrollBehavior = previousScrollBehavior;
        }, captureScreenshots ? 80 : 25);
        await page.waitForTimeout(captureScreenshots ? 500 : 120);
        const metrics = await inspectPage(page);
        const screenshotPath = path.join(outputRoot, `${viewport.name}--${safeName(route)}.jpg`);
        let screenshotError = null;
        if (captureScreenshots) {
          try {
            await page.screenshot({ path: screenshotPath, type: 'jpeg', quality: 82, fullPage: !route.startsWith('/account/'), timeout: 8000 });
          } catch (error) {
            screenshotError = error.message;
          }
        }
        results.push({ viewport: viewport.name, route, status: response?.status(), metrics, consoleErrors, pageErrors, httpErrors, screenshotPath, screenshotError });
      } catch (error) {
        results.push({ viewport: viewport.name, route, error: error.message, consoleErrors, pageErrors, httpErrors });
      }
      await page.close();
    }
  }

  await browser.close();
  const report = { generatedAt: new Date().toISOString(), baseUrl, label, results };
  await fs.promises.writeFile(path.join(outputRoot, 'report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  const summary = results.map((result) => ({
    viewport: result.viewport,
    route: result.route,
    status: result.status,
    url: result.metrics?.url,
    controlIssues: result.metrics?.controlIssues.length,
    textIssues: result.metrics?.textIssues.length,
    animations: result.metrics?.animations.length,
    reveals: result.metrics ? `${result.metrics.revealReadyCount}/${result.metrics.hiddenRevealCount}` : null,
    dataFieldLayers: result.metrics?.dataFieldLayerCount,
    overflow: result.metrics ? result.metrics.scrollWidth > result.metrics.viewport.width : null,
    consoleErrors: result.consoleErrors.length,
    pageErrors: result.pageErrors.length,
    httpErrors: result.httpErrors.length,
    screenshotError: result.screenshotError,
    error: result.error
  }));
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
