const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const { chromium } = require(path.join(projectRoot, 'teanbris-studio-main', 'node_modules', 'playwright'));

const REFERENCE_DOMAINS = [
  'scale.com',
  'surgehq.ai',
  'defined.ai',
  'transperfect.com',
  'telusinternational.com',
  'rws.com',
  'prolific.com',
  'turing.com',
  'oneforma.com',
  'snorkel.ai',
  'sama.com',
  'toloka.ai',
  'clickworker.com',
  'datatang.com',
  'shaip.com',
  'lxt.ai',
  'encord.com',
  'dataloop.ai',
  'v7labs.com',
  'centaurlabs.com',
  'labelbox.com',
  'appen.com',
  'invisible.co',
  'databricks.com',
  'snowflake.com',
  'elevenlabs.io',
  'cartesia.ai',
  'suno.com',
  'udio.com',
  'kyutai.org',
  'hume.ai',
  'deepgram.com',
  'assemblyai.com',
  'resemble.ai',
  'play.ht',
  'synthesia.io',
  'heygen.com',
  'tavus.io',
  'speechify.com',
  'murf.ai',
  'wellsaidlabs.com',
  'fish.audio',
  'voicemod.net',
  'sarvam.ai',
  'olakrutrim.com',
  'ai4bharat.org',
  'karya.in',
  'gnani.ai',
  'reverieinc.com',
  'corover.ai',
  'openai.com',
  'anthropic.com',
  'mistral.ai',
  'cohere.com',
  'ai21.com',
  'aleph-alpha.com',
  'perplexity.ai',
  'deepmind.google',
  'ai.meta.com',
  'microsoft.com',
  'apple.com',
  'nvidia.com',
  'deepl.com',
  'alibabacloud.com',
  'deepseek.com',
  '01.ai',
  'moonshot.cn',
  'zhipuai.cn',
  'minimax.io',
  'tii.ae',
  'allenai.org',
  'eleuther.ai',
  'huggingface.co',
  'together.ai',
  'cognition.ai',
  'magic.dev',
  'poolside.ai',
  'codeium.com',
  'cursor.com',
  'phind.com',
  'writer.com',
  'harvey.ai',
  'replit.com',
  'tabnine.com',
  'factory.com',
  'runwayml.com',
  'lumalabs.ai',
  'pika.art',
  'blackforestlabs.ai',
  'stability.ai',
  'ideogram.ai',
  'midjourney.com',
  'worldlabs.ai',
  'decart.ai',
  'photoroom.com',
  'viggle.ai',
  'captions.ai',
  'twelvelabs.io',
  'leonardo.ai',
  'krea.ai',
  'hedra.com',
  'meshy.ai',
  'tripo3d.ai',
  'klingai.com',
  'volcengine.com',
  'tencent.com',
  'sensetime.com',
  'physicalintelligence.company',
  'figure.ai',
  'skild.ai',
  'covariant.ai',
  '1x.tech',
  'sanctuary.ai',
  'apptronik.com',
  'bostondynamics.com',
  'agilityrobotics.com',
  'unitree.com',
  'civitai.com',
  'lighton.ai',
  'teraflow.ai'
];

const outputRoot = path.join(projectRoot, 'reports', 'reference-audit');
const screenshotRoot = path.join(outputRoot, 'screenshots');
const resultsPath = path.join(outputRoot, 'reference-data.json');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const viewport = { width: 1440, height: 1000 };
const concurrency = Math.max(1, Math.min(Number(process.env.REFERENCE_CONCURRENCY || 4), 8));

function argValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

function normalizeFileName(domain) {
  return domain.replace(/[^a-z0-9.-]/gi, '-').replace(/\.+/g, '-');
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

async function writeResults(results) {
  const payload = {
    generatedAt: new Date().toISOString(),
    viewport,
    requestedCount: REFERENCE_DOMAINS.length,
    completedCount: results.length,
    successfulCount: results.filter((item) => item.ok).length,
    failedCount: results.filter((item) => !item.ok).length,
    results
  };
  await fs.promises.writeFile(resultsPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

async function captureViewport(page, screenshotPath, quality = 78) {
  try {
    await page.screenshot({
      path: screenshotPath,
      type: 'jpeg',
      quality,
      fullPage: false,
      animations: 'disabled',
      timeout: 45000
    });
  } catch (screenshotError) {
    const session = await page.context().newCDPSession(page);
    try {
      const { data } = await session.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality,
        fromSurface: true,
        captureBeyondViewport: false
      });
      await fs.promises.writeFile(screenshotPath, Buffer.from(data, 'base64'));
    } finally {
      await session.detach().catch(() => {});
    }
  }
}

async function inspectPage(page, domain) {
  const requestedUrl = `https://${domain}`;
  const screenshotPath = path.join(screenshotRoot, `${normalizeFileName(domain)}.jpg`);
  const consoleErrors = [];
  page.removeAllListeners('console');
  page.on('console', (message) => {
    if (message.type() === 'error' && consoleErrors.length < 12) {
      consoleErrors.push(cleanText(message.text()).slice(0, 360));
    }
  });

  const startedAt = Date.now();
  let response;
  try {
    try {
      response = await page.goto(requestedUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
    } catch (navigationError) {
      response = await page.goto(`https://www.${domain}`, {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
    }
    await page.waitForTimeout(1800);

    const details = await page.evaluate(() => {
      const tidy = (value) => String(value || '').replace(/\s+/g, ' ').trim();
      const visible = (element) => {
        if (!element) return false;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0;
      };
      const texts = (selector, limit, maxLength = 120) => Array.from(document.querySelectorAll(selector))
        .filter(visible)
        .map((element) => tidy(element.textContent))
        .filter(Boolean)
        .slice(0, limit)
        .map((text) => text.slice(0, maxLength));
      const bodyStyle = getComputedStyle(document.body);
      const h1 = Array.from(document.querySelectorAll('h1')).find(visible);
      const h1Style = h1 ? getComputedStyle(h1) : null;
      const hero = Array.from(document.querySelectorAll('main > section, main > header, body > header, [class*="hero"]'))
        .find((element) => visible(element) && element.getBoundingClientRect().top < innerHeight);
      const heroRect = hero ? hero.getBoundingClientRect() : null;
      const metaDescription = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
      return {
        title: tidy(document.title),
        description: tidy(metaDescription).slice(0, 320),
        headline: tidy(h1?.textContent).slice(0, 320),
        navItems: texts('nav a, header nav a', 16, 80),
        ctas: texts('a, button', 18, 90),
        sectionHeadings: texts('main h2, main h3', 24, 160),
        bodyFont: bodyStyle.fontFamily,
        bodyFontSize: bodyStyle.fontSize,
        bodyBackground: bodyStyle.backgroundColor,
        bodyColor: bodyStyle.color,
        headlineFont: h1Style?.fontFamily || '',
        headlineSize: h1Style?.fontSize || '',
        headlineWeight: h1Style?.fontWeight || '',
        headlineAlign: h1Style?.textAlign || '',
        headlineLineHeight: h1Style?.lineHeight || '',
        heroHeight: heroRect ? Math.round(heroRect.height) : null,
        heroColumns: hero ? getComputedStyle(hero).gridTemplateColumns : '',
        sectionCount: document.querySelectorAll('main section, body > section').length,
        imageCount: document.images.length,
        videoCount: document.querySelectorAll('video').length,
        linkCount: document.links.length,
        scrollHeight: document.documentElement.scrollHeight,
        viewportWidth: innerWidth,
        viewportHeight: innerHeight
      };
    });

    await captureViewport(page, screenshotPath, 78);

    return {
      domain,
      requestedUrl,
      finalUrl: page.url(),
      ok: Boolean(response && response.status() < 400),
      status: response?.status() || null,
      elapsedMs: Date.now() - startedAt,
      screenshot: path.relative(projectRoot, screenshotPath).replace(/\\/g, '/'),
      consoleErrors,
      ...details
    };
  } catch (error) {
    try {
      await captureViewport(page, screenshotPath, 72);
    } catch (_) {
      // The page may have closed or never initialized; the JSON error remains authoritative.
    }
    return {
      domain,
      requestedUrl,
      finalUrl: page.url(),
      ok: false,
      status: response?.status() || null,
      elapsedMs: Date.now() - startedAt,
      screenshot: fs.existsSync(screenshotPath) ? path.relative(projectRoot, screenshotPath).replace(/\\/g, '/') : null,
      consoleErrors,
      error: cleanText(error.message).slice(0, 600)
    };
  }
}

async function main() {
  await fs.promises.mkdir(screenshotRoot, { recursive: true });
  const only = argValue('--only');
  const limit = Number(argValue('--limit') || 0);
  const selected = REFERENCE_DOMAINS
    .filter((domain) => !only || domain.includes(only))
    .slice(0, limit > 0 ? limit : undefined);

  const previous = fs.existsSync(resultsPath)
    ? JSON.parse(await fs.promises.readFile(resultsPath, 'utf8')).results || []
    : [];
  const byDomain = new Map(previous.map((item) => [item.domain, item]));
  const resume = process.argv.includes('--resume');
  const queue = resume ? selected.filter((domain) => !byDomain.get(domain)?.ok) : selected;

  console.log(`Reference set: ${REFERENCE_DOMAINS.length}; selected: ${selected.length}; queued: ${queue.length}; concurrency: ${concurrency}`);

  const browser = await chromium.launch({
    headless: true,
    executablePath: chromePath,
    args: ['--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run']
  });
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    locale: 'en-US',
    colorScheme: 'dark',
    ignoreHTTPSErrors: true,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
  });

  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async (_, workerIndex) => {
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    while (cursor < queue.length) {
      const domain = queue[cursor++];
      const result = await inspectPage(page, domain);
      byDomain.set(domain, result);
      const ordered = selected.map((item) => byDomain.get(item)).filter(Boolean);
      await writeResults(ordered);
      console.log(`[${ordered.length}/${selected.length}] worker ${workerIndex + 1}: ${domain} -> ${result.status || 'ERR'} ${result.ok ? 'ok' : 'failed'}`);
      await page.goto('about:blank').catch(() => {});
    }
    await page.close();
  });

  await Promise.all(workers);
  await context.close();
  await browser.close();
  const ordered = selected.map((domain) => byDomain.get(domain)).filter(Boolean);
  await writeResults(ordered);
  const failed = ordered.filter((item) => !item.ok);
  console.log(`Done. Captured ${ordered.length - failed.length}/${ordered.length}. Failed: ${failed.length}.`);
  if (failed.length) {
    console.log(failed.map((item) => `${item.domain}: ${item.status || item.error}`).join('\n'));
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { REFERENCE_DOMAINS };
