const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const publicDir = path.join(__dirname, '..', 'public');

test('contact form cannot be silently discarded by browser autofill', () => {
    const html = fs.readFileSync(path.join(publicDir, 'contact.html'), 'utf8');
    const client = fs.readFileSync(path.join(publicDir, 'contact-form.js'), 'utf8');

    assert.doesNotMatch(html, /id=["']honey-field["']/i);
    assert.doesNotMatch(html, /name=["'](?:_honey|website)["']/i);
    assert.doesNotMatch(client, /Thanks\. We will be in touch soon\./);
    assert.doesNotMatch(client, /document\.getElementById\(["']honey-field["']\)/);
    assert.match(html, /name=["']formStartedAt["']/i);
    assert.match(client, /postJson\(["']\/api\/contact["']/);
});
