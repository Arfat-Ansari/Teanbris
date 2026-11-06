const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const reportRoot = path.join(projectRoot, 'reports', 'reference-audit');
const data = JSON.parse(fs.readFileSync(path.join(reportRoot, 'reference-data.json'), 'utf8'));
const successful = data.results.filter((item) => item.ok);

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
}

function luminance(value) {
  const channels = String(value || '').match(/\d+(?:\.\d+)?/g);
  if (!channels || channels.length < 3) return null;
  const [red, green, blue] = channels.map(Number);
  return (0.2126 * red) + (0.7152 * green) + (0.0722 * blue);
}

function topValues(key, limit = 10) {
  const counts = new Map();
  successful.forEach((item) => {
    const value = item[key] || '(none)';
    counts.set(value, (counts.get(value) || 0) + 1);
  });
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([value, count]) => ({ value, count }));
}

const summary = {
  generatedAt: new Date().toISOString(),
  requested: data.results.length,
  successful: successful.length,
  failed: data.results.filter((item) => !item.ok).map((item) => ({
    domain: item.domain,
    status: item.status,
    error: item.error || null,
    screenshot: item.screenshot
  })),
  screenshots: data.results.filter((item) => item.screenshot).length,
  darkBackgrounds: successful.filter((item) => luminance(item.bodyBackground) !== null && luminance(item.bodyBackground) < 70).length,
  lightBackgrounds: successful.filter((item) => luminance(item.bodyBackground) !== null && luminance(item.bodyBackground) > 200).length,
  visibleVideoAtCapture: successful.filter((item) => Number(item.videoCount) > 0).length,
  medianSections: median(successful.map((item) => Number(item.sectionCount))),
  medianLinks: median(successful.map((item) => Number(item.linkCount))),
  medianScrollHeight: median(successful.map((item) => Number(item.scrollHeight))),
  medianHeroHeight: median(successful.map((item) => Number(item.heroHeight))),
  headlineAlignment: topValues('headlineAlign'),
  bodyBackgrounds: topValues('bodyBackground'),
  bodyFonts: topValues('bodyFont')
};

fs.writeFileSync(path.join(reportRoot, 'reference-summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
console.log(JSON.stringify(summary, null, 2));
