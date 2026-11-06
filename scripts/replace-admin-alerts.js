const fs = require('fs');
const path = require('path');

const adminPath = path.join(__dirname, '..', 'public', 'admin.html');
let content = fs.readFileSync(adminPath, 'utf8');

// Replace all alert(...) calls except window.alert =
content = content.replace(/(?<!window\.)alert\(/g, 'showAdminToast(');

fs.writeFileSync(adminPath, content, 'utf8');
console.log('Replaced alerts in admin.html. Remaining:');
const matches = content.match(/\balert\(/g) || [];
console.log('Matches:', matches.length);
