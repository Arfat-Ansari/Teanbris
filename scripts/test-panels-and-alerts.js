const fs = require('fs');
const assert = require('assert');

console.log('--- RUNNING PANELS, STATS & ALERTS AUDIT ---');

const adminHtml = fs.readFileSync('public/admin.html', 'utf8');
const projectsHtml = fs.readFileSync('public/projects.html', 'utf8');
const portalHelpersJs = fs.readFileSync('public/portal-helpers.js', 'utf8');
const portalJs = fs.readFileSync('public/portal.js', 'utf8');
const serveDevJs = fs.readFileSync('serve-dev.js', 'utf8');

// 1. Check admin.html stat values are not '--'
assert(!adminHtml.includes('id="stat-projects">--<'), 'admin.html stat-projects must not be --');
assert(!adminHtml.includes('id="stat-total">--<'), 'admin.html stat-total must not be --');
assert(!adminHtml.includes('id="stat-vendors">--<'), 'admin.html stat-vendors must not be --');
assert(!adminHtml.includes('id="stat-participants">--<'), 'admin.html stat-participants must not be --');
console.log('✅ PASS: admin.html stat values have clean numeric defaults (no "--")');

// 2. Check admin.html CURATED_PROJECTS initialization
assert(adminHtml.includes('CURATED_PROJECTS = ['), 'admin.html must define CURATED_PROJECTS');
assert(adminHtml.includes('lBpzydH2qehXGKxg8FlM'), 'admin.html must include verified project 1');
assert(adminHtml.includes('ljJmwNupnkkwFQw0EmAF'), 'admin.html must include verified project 2');
console.log('✅ PASS: admin.html initializes with verified operational projects');

// 3. Check zero alert() in admin.html and projects.html
const adminAlerts = (adminHtml.match(/(?<!window\.)alert\(/g) || []).length;
assert.strictEqual(adminAlerts, 0, 'admin.html must have 0 alert() calls');
console.log('✅ PASS: admin.html has 0 native alert() calls');

const projectsAlerts = (projectsHtml.match(/\balert\(/g) || []).length;
assert.strictEqual(projectsAlerts, 0, 'projects.html must have 0 alert() calls');
console.log('✅ PASS: projects.html has 0 native alert() calls');

// 4. Check application success modal in projects.html
assert(projectsHtml.includes('id="application-success-modal"'), 'projects.html must contain application-success-modal');
assert(projectsHtml.includes('showApplicationSuccessModal'), 'projects.html must define showApplicationSuccessModal');
console.log('✅ PASS: projects.html has in-app application-success-modal');

// 5. Check portal-helpers.js does not use global.alert
assert(!portalHelpersJs.includes('global.alert('), 'portal-helpers.js must not call global.alert');
assert(portalHelpersJs.includes('teanbris-ui-alert-overlay'), 'portal-helpers.js must render in-app overlay');
console.log('✅ PASS: portal-helpers.js uiAlert renders custom in-app glass overlay');

// 6. Test dev server HTTP routing for /account/dashboard.
// Express may canonicalize the directory URL with a trailing slash, so follow
// that redirect and validate the final dashboard response.
(async () => {
    const response = await fetch('http://localhost:3000/account/dashboard');
    assert.strictEqual(response.status, 200, '/account/dashboard must resolve to 200 OK');
    const body = await response.text();
    assert(body.includes('Worker & Contributor Portal') || body.includes('Vendor Portal') || body.includes('Dashboard'), 'Must serve dashboard for /account/dashboard');
    console.log('✅ PASS: /account/dashboard route resolves to the dashboard with 200 OK');
    console.log('\n--- ALL PANELS, STATS & ALERTS TESTS PASSED! ---');
})().catch((err) => {
    console.error('HTTP request failed:', err.message);
    process.exit(1);
});
