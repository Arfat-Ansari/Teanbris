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

test('contact stores in Firestore and sends through Resend using the contact sender', async () => {
    const previousKey = process.env.RESEND_API_KEY;
    const previousServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
    const previousSmtpPassword = process.env.SMTP_PASS;
    const previousEmailUser = process.env.EMAIL_USER;
    const previousFetch = global.fetch;

    try {
        delete process.env.RESEND_API_KEY;
        delete process.env.FIREBASE_SERVICE_ACCOUNT;
        delete process.env.SMTP_PASS;

        global.fetch = async (url, options) => {
            assert.match(String(url), /firestore\.googleapis\.com/);
            assert.equal(options.method, 'POST');
            return {
                ok: true,
                json: async () => ({ name: 'projects/test/databases/(default)/documents/contact-submissions/test-doc' })
            };
        };
        const stored = await handler(eventFor('192.0.2.11'));
        assert.equal(stored.statusCode, 200);
        assert.equal(JSON.parse(stored.body).stored, true);
        assert.equal(JSON.parse(stored.body).emailed, false);

        process.env.RESEND_API_KEY = 'test-key';
        process.env.EMAIL_USER = 'website@services.teanbrisstudio.in';
        let resendRequest;
        global.fetch = async (url, options) => {
            if (String(url).includes('firestore.googleapis.com')) {
                return {
                    ok: true,
                    json: async () => ({ name: 'projects/test/databases/(default)/documents/contact-submissions/test-doc-2' })
                };
            }
            resendRequest = JSON.parse(options.body);
            return { ok: true, json: async () => ({ id: 'mock-email-id' }) };
        };
        const delivered = await handler(eventFor('192.0.2.12'));
        assert.equal(delivered.statusCode, 200);
        assert.equal(JSON.parse(delivered.body).stored, true);
        assert.equal(JSON.parse(delivered.body).emailed, true);
        assert.equal(resendRequest.from, 'Teanbris Studio <contact@services.teanbrisstudio.in>');
        assert.deepEqual(resendRequest.to, ['official@teanbrisstudio.in']);

        delete process.env.RESEND_API_KEY;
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
        if (previousEmailUser === undefined) delete process.env.EMAIL_USER;
        else process.env.EMAIL_USER = previousEmailUser;
        global.fetch = previousFetch;
    }
});
