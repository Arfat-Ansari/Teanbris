const fs = require('fs');
const a = fs.readFileSync('public/auth.html', 'utf8');
console.log('local close is <a href>', /<a[^>]+id="profile-modal-close"[^>]+href="\/portal\.html"/.test(a) || /<a[^>]+href="\/portal\.html"[^>]+id="profile-modal-close"/.test(a));
console.log('local skip is <a href>', /id="profile-modal-skip"[^>]*href="\/portal\.html"|href="\/portal\.html"[^>]*id="profile-modal-skip"/.test(a) || a.includes('Skip for now') && a.includes('href="/portal.html"'));
console.log('dismiss flag', a.includes('teanbris_profile_modal_dismissed'));
console.log('no preventDefault on close bind', !a.includes('bindProfileModalClose'));
