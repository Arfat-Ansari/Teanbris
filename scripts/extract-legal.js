const fs = require('fs');
const path = require('path');

function extractText(htmlPath) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  // strip scripts/styles
  html = html.replace(/<script[\s\S]*?<\/script>/gi, ' ');
  html = html.replace(/<style[\s\S]*?<\/style>/gi, ' ');
  // keep headings as markers
  html = html.replace(/<h([1-6])[^>]*>/gi, '\n\nH$1: ');
  html = html.replace(/<\/h[1-6]>/gi, '\n');
  html = html.replace(/<li[^>]*>/gi, '\n- ');
  html = html.replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n');
  html = html.replace(/<br\s*\/?>/gi, '\n');
  html = html.replace(/<[^>]+>/g, ' ');
  html = html.replace(/&nbsp;/g, ' ');
  html = html.replace(/&amp;/g, '&');
  html = html.replace(/&lt;/g, '<');
  html = html.replace(/&gt;/g, '>');
  html = html.replace(/&quot;/g, '"');
  html = html.replace(/&#39;/g, "'");
  html = html.replace(/[ \t]+/g, ' ');
  html = html.replace(/\n{3,}/g, '\n\n');
  return html.trim();
}

const root = 'C:/Users/ssane/Documents/Yugmai-main/Yugmai-main/public';
const privacy = extractText(path.join(root, 'privacy.html'));
const terms = extractText(path.join(root, 'terms.html'));
fs.writeFileSync('scripts/_yugmai_privacy_text.txt', privacy, 'utf8');
fs.writeFileSync('scripts/_yugmai_terms_text.txt', terms, 'utf8');
console.log('privacy chars', privacy.length);
console.log('terms chars', terms.length);
console.log('--- privacy head ---');
console.log(privacy.slice(0, 1500));
console.log('--- terms head ---');
console.log(terms.slice(0, 1500));
