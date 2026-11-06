const fs = require('fs');

function heads(html) {
  const out = [];
  const re = /<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi;
  let m;
  while ((m = re.exec(html))) {
    const text = m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    out.push(m[1] + ': ' + text);
  }
  return out;
}

function paraText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<h([1-6])[^>]*>/gi, '\n\n## ')
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
    .replace(/&lsquo;|&rsquo;|&#39;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const privacyRaw = fs.readFileSync('C:/Users/ssane/Documents/Yugmai-main/Yugmai-main/public/privacy.html', 'utf8');
const termsRaw = fs.readFileSync('C:/Users/ssane/Documents/Yugmai-main/Yugmai-main/public/terms.html', 'utf8');

console.log('=== PRIVACY HEADINGS ===');
heads(privacyRaw).forEach((h) => console.log(h));
console.log('\n=== TERMS HEADINGS ===');
heads(termsRaw).forEach((h) => console.log(h));

// Save cleaned legal body for reuse (rebrand later)
let privacyBody = paraText(privacyRaw);
let termsBody = paraText(termsRaw);
// drop nav junk at top
privacyBody = privacyBody.replace(/^[\s\S]*?## Privacy Policy/, '## Privacy Policy');
termsBody = termsBody.replace(/^[\s\S]*?## Terms of Service/, '## Terms of Service');
// rebrand
privacyBody = privacyBody
  .replace(/YUGM AI/g, 'Teanbris Studio')
  .replace(/yugmai\.in/g, 'teanbrisstudio.in')
  .replace(/YUGMAI/g, 'TEANBRIS STUDIO');
termsBody = termsBody
  .replace(/YUGM AI/g, 'Teanbris Studio')
  .replace(/yugmai\.in/g, 'teanbrisstudio.in')
  .replace(/YUGMAI/g, 'TEANBRIS STUDIO');

fs.writeFileSync('scripts/_legal_privacy_clean.txt', privacyBody, 'utf8');
fs.writeFileSync('scripts/_legal_terms_clean.txt', termsBody, 'utf8');
console.log('\nprivacy clean', privacyBody.length, 'terms clean', termsBody.length);
