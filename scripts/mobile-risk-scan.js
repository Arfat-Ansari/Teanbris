const fs = require('fs');
const path = require('path');

// Static mobile-risk scanner for public pages + CSS
const issues = [];

function scanCss(file) {
  const css = fs.readFileSync(path.join('public', file), 'utf8');
  // Fixed pixel widths on containers without max-width media override risk
  const fixedWide = css.match(/width:\s*[4-9]\d{2,}px/g) || [];
  fixedWide.forEach((m) => issues.push({ file, kind: 'wide-fixed-width', detail: m }));
  // Tables without overflow wrapper nearby is hard; flag bare table rules without overflow
  if (/\.admin-signin-table\s*\{[^}]*\}/.test(css) && !css.includes('overflow-x')) {
    // already handled in admin-base
  }
}

function scanHtml(file) {
  const html = fs.readFileSync(path.join('public', file), 'utf8');
  const name = file;

  if (!/<meta name="viewport"/i.test(html)) {
    issues.push({ file: name, kind: 'no-viewport', detail: 'missing viewport meta' });
  }

  // Inline fixed widths on major containers
  const inlineWide = html.match(/style="[^"]*width:\s*[3-9]\d{2,}px[^"]*"/gi) || [];
  inlineWide.slice(0, 5).forEach((m) => issues.push({ file: name, kind: 'inline-wide', detail: m.slice(0, 80) }));

  // Tables without admin-table-wrap or overflow
  const tables = html.match(/<table[\s\S]*?<\/table>/gi) || [];
  tables.forEach((t) => {
    if (!/admin-table-wrap|overflow-x|table-wrap/.test(html.slice(Math.max(0, html.indexOf(t) - 120), html.indexOf(t)))) {
      // only flag if table has many columns
      const thCount = (t.match(/<th/gi) || []).length;
      if (thCount >= 4) issues.push({ file: name, kind: 'table-maybe-overflow', detail: thCount + ' columns' });
    }
  });

  // Missing nav-toggle on marketing pages with nav-menu
  if (html.includes('nav-menu') && !html.includes('nav-toggle') && !html.includes('admin')) {
    if (!name.includes('admin') && name !== 'projects.html') {
      issues.push({ file: name, kind: 'no-hamburger', detail: 'has nav-menu but no nav-toggle' });
    }
  }

  // Images without dimensions (CLS on mobile)
  const imgs = html.match(/<img\b[^>]*>/gi) || [];
  imgs.forEach((img) => {
    if (!/width=/i.test(img) && !/style=/i.test(img) && !/logo|icon|favicon/i.test(img)) {
      issues.push({ file: name, kind: 'img-no-size', detail: img.slice(0, 70) });
    }
  });

  // Forms with many fields in one row via field-grid is handled by CSS
}

const dir = 'public';
for (const f of fs.readdirSync(dir)) {
  if (f.endsWith('.html')) scanHtml(f);
}
['styles.css', 'admin-base.css', 'legal-pages.css', 'portal.html'].forEach((f) => {
  const p = path.join('public', f);
  if (fs.existsSync(p) && f.endsWith('.css')) scanCss(f);
});

// Summarize
const byKind = {};
issues.forEach((i) => {
  byKind[i.kind] = byKind[i.kind] || [];
  byKind[i.kind].push(i);
});
console.log('=== MOBILE RISK SCAN ===');
Object.keys(byKind).sort().forEach((k) => {
  console.log('\n[' + k + '] x' + byKind[k].length);
  byKind[k].slice(0, 8).forEach((i) => console.log('  ', i.file, '-', i.detail));
});
console.log('\nTotal issues:', issues.length);
