const test = require('node:test');
const assert = require('node:assert/strict');
const { handler } = require('../netlify/functions/contact');

function eventFor(ip) {
    return {
        httpMethod: 'POST',
        headers: { origin: 'https://teanbrisstudio.in', 'client-ip': ip },
        body: JSON.stringify({
            name: 'Test Visitor',
            email: 'visitor@example.com',
            service: 'Data operations',
            message: 'A project brief with enough detail for the contact form.'
        })
    };
}

test('contact only reports success after storage or email delivery', async () => {
    const previousKey = process.env.RESEND_API_KEY;
    const previousServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
    const previousSmtpPassword = process.env.SMTP_PASS;
    const previousFetch = global.fetch;

    try {
        delete process.env.RESEND_API_KEY;
        delete process.env.FIREBASE_SERVICE_ACCOUNT;
        delete process.env.SMTP_PASS;

        const unavailable = await handler(eventFor('192.0.2.11'));
        assert.equal(unavailable.statusCode, 503);
        assert.equal(JSON.parse(unavailable.body).success, false);

        process.env.RESEND_API_KEY = 'test-key';
        global.fetch = async () => ({ ok: true, json: async () => ({ id: 'mock-email-id' }) });
        const delivered = await handler(eventFor('192.0.2.12'));
        assert.equal(delivered.statusCode, 200);
        assert.equal(JSON.parse(delivered.body).emailed, true);

        global.fetch = async () => ({ ok: false, status: 403, text: async () => 'mock rejection' });
        const rejected = await handler(eventFor('192.0.2.13'));
        assert.equal(rejected.statusCode, 503);
        assert.equal(JSON.parse(rejected.body).success, false);
    } finally {
        if (previousKey === undefined) delete process.env.RESEND_API_KEY;
        else process.env.RESEND_API_KEY = previousKey;
        if (previousServiceAccount === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT;
        else process.env.FIREBASE_SERVICE_ACCOUNT = previousServiceAccount;
        if (previousSmtpPassword === undefined) delete process.env.SMTP_PASS;
        else process.env.SMTP_PASS = previousSmtpPassword;
        global.fetch = previousFetch;
    }
});
