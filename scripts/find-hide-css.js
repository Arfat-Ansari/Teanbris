const fs = require('fs');
const css = fs.readFileSync('public/styles.css', 'utf8');
const lines = css.split(/\r?\n/);
// print context for opacity:0 that might hide content permanently
lines.forEach((l, i) => {
  if (!/opacity:\s*0\s*;/.test(l)) return;
  const ctx = lines.slice(Math.max(0, i - 3), i + 1).join(' | ');
  if (/animate-on-scroll|reveal|\.from|hidden|overlay|veil|card-glow|scroll-progress|cursor/i.test(ctx)) {
    console.log((i + 1) + ':', ctx.slice(0, 160));
  }
});
