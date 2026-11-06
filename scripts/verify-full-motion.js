const fs = require('fs');

// Add page transition overlay to public marketing pages
const pages = [
  'about.html', 'services.html', 'process.html', 'philosophy.html',
  'portfolio.html', 'ai-data-services.html', 'contact.html'
];

for (const f of pages) {
  let t = fs.readFileSync('public/' + f, 'utf8');
  if (t.includes('page-transition')) {
    console.log('already', f);
    continue;
  }
  if (t.includes('<body')) {
    t = t.replace(/<body([^>]*)>/, '<body$1>\n    <div class="page-transition" id="page-transition" aria-hidden="true"></div>');
    fs.writeFileSync('public/' + f, t, 'utf8');
    console.log('transition overlay', f);
  }
}

// Verify auth close button outside overlay
const auth = fs.readFileSync('public/auth.html', 'utf8');
const overlayEnd = auth.indexOf('id="profile-modal-overlay"');
const closeIdx = auth.indexOf('id="profile-modal-close"');
const overlayClose = auth.indexOf('</div>', auth.indexOf('profile-modal-skip'));
console.log('close after skip/overlay?', closeIdx > overlayClose);
console.log('close is-open class', auth.includes('is-open'));
console.log('openProfileSetupModal', auth.includes('openProfileSetupModal'));

// motion features
const m = fs.readFileSync('public/js/motion.js', 'utf8');
['initProcessStrip', 'initStickyStack', 'initTechMarquee', 'initPageTransitions', 'initPortfolioHover', 'data-hero="veil"'].forEach((k) => {
  console.log(k, m.includes(k) || fs.readFileSync('public/index.html', 'utf8').includes(k));
});
const idx = fs.readFileSync('public/index.html', 'utf8');
console.log('index veil', idx.includes('data-hero="veil"'));
console.log('index marquee', idx.includes('data-marquee'));
console.log('index process-line', idx.includes('data-process-line'));
console.log('index transition', idx.includes('page-transition'));
console.log('index delivery-stack', idx.includes('delivery-stack'));
