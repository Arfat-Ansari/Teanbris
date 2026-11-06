const fs = require('fs');
const html = fs.readFileSync('public/admin.html', 'utf8');

// Find all onclick attributes
const regex = /onclick=["']([^"']+)["']/g;
let match;
const handlers = new Set();
while ((match = regex.exec(html)) !== null) {
    handlers.add(match[1]);
}

console.log('Found onclick attributes:');
handlers.forEach(h => console.log(' - ', h));

// Extract function calls from onclick
const fnCalls = new Set();
handlers.forEach(h => {
    const fnMatch = h.match(/^([a-zA-Z0-9_$]+)\s*\(/);
    if (fnMatch) fnCalls.add(fnMatch[1]);
});

console.log('\nFunction names called via onclick:');
fnCalls.forEach(f => {
    const isExposedOnWindow = html.includes(`window.${f} =`) || html.includes(`window['${f}'] =`);
    const isGlobalFunction = html.includes(`function ${f}(`);
    console.log(` - ${f}: exposedOnWindow=${isExposedOnWindow}, isGlobalFn=${isGlobalFunction}`);
});
