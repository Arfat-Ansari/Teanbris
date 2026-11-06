const fs = require('fs');
const path = require('path');
const dir = 'public';
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.html'));
for (const f of files) {
  const t = fs.readFileSync(path.join(dir, f), 'utf8');
  const hasFooter = t.includes('class="footer"');
  const hasFooterTop = t.includes('footer-top');
  const hasLinkedIn = t.includes('1851a0331');
  const hasNav = t.includes('nav-menu');
  console.log([
    f,
    hasFooter ? 'footer' : 'NO-FOOTER',
    hasFooterTop ? 'full' : 'minimal',
    hasLinkedIn ? 'li-ok' : 'NO-LI',
    hasNav ? 'nav' : 'no-nav'
  ].join(' | '));
}
