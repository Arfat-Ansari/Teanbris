const fs = require('fs');
const path = require('path');

// Spec §5.4: every video gets a poster. Use existing lightweight brand asset
// as a dark placeholder poster (og-image is ~145KB; footer-logo.webp is ~18KB).
const poster = 'footer-logo.webp';
const files = fs.readdirSync('public').filter((f) => f.endsWith('.html'));
let n = 0;
for (const f of files) {
  let t = fs.readFileSync('public/' + f, 'utf8');
  const before = t;
  t = t.replace(/<video\b([^>]*?)>/gi, (m, attrs) => {
    if (/poster=/i.test(attrs)) return m;
    if (!/src=|<source/i.test(m) && !/data-loop-video/i.test(attrs) && !/section-bg-video/i.test(attrs) && !/card-video/i.test(attrs)) {
      // still add poster to all videos for safety
    }
    n++;
    return `<video poster="${poster}"${attrs}>`;
  });
  if (t !== before) {
    fs.writeFileSync('public/' + f, t, 'utf8');
    console.log('posters', f);
  }
}
console.log('video tags patched', n);

// Performance CSS: will-change only for pinned/parallax (already in motion); add focus-visible global
let css = fs.readFileSync('public/styles.css', 'utf8');
if (!css.includes('a11y-focus-pass')) {
  css += `
/* a11y-focus-pass — spec §8 */
:focus-visible {
    outline: 2px solid #c084fc;
    outline-offset: 2px;
}

/* Performance: do not keep will-change on all cards */
.service-card,
.why-card,
.value-card,
.portfolio-card {
    will-change: auto;
}
`;
  fs.writeFileSync('public/styles.css', css, 'utf8');
  console.log('a11y/perf css');
}

// Auth: extra DOMContentLoaded bind
let auth = fs.readFileSync('public/auth.html', 'utf8');
if (!auth.includes('DOMContentLoaded') || !auth.includes('closeProfileSetupModal')) {
  // already has early bind
}
if (!auth.includes('profile-close-fallback')) {
  auth = auth.replace(
    '</body>',
    `    <script id="profile-close-fallback">
        // Absolute last-resort close (spec: never trap the user in a modal)
        document.addEventListener('DOMContentLoaded', function () {
            var btn = document.getElementById('profile-modal-close');
            if (btn) {
                btn.addEventListener('click', function () {
                    try { (window.closeProfileSetupModal || function () { window.location.replace('/portal.html'); })(); }
                    catch (e) { window.location.replace('/portal.html'); }
                }, false);
            }
        });
    </script>
</body>`
  );
  fs.writeFileSync('public/auth.html', auth, 'utf8');
  console.log('auth fallback bind');
}
