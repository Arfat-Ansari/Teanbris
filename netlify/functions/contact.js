const nodemailer = require('nodemailer');
const { getApps, initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const ALLOWED_ORIGINS = new Set([
    'https://teanbrisstudio.in',
    'https://www.teanbrisstudio.in',
    'https://services.teanbrisstudio.in',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
]);
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT = 10;
const attemptsByIp = new Map();

function cleanText(value, maxLength) {
    return String(value || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

function isRateLimited(ip) {
    const now = Date.now();
    const current = (attemptsByIp.get(ip) || []).filter((time) => now - time < RATE_WINDOW_MS);
    current.push(now);
    attemptsByIp.set(ip, current);
    if (attemptsByIp.size > 1000) {
        for (const [key, entries] of attemptsByIp) {
            if (!entries.some((time) => now - time < RATE_WINDOW_MS)) attemptsByIp.delete(key);
        }
    }
    return current.length > RATE_LIMIT;
}

async function storeSubmission(record) {
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!serviceAccountJson) return false;
    if (!getApps().length) {
        initializeApp({ credential: cert(JSON.parse(serviceAccountJson)) });
    }
    await getFirestore().collection('contact-submissions').add({
        ...record,
        submittedAt: FieldValue.serverTimestamp(),
        source: 'website-contact-form',
        status: 'new',
        deliveryStatus: 'stored-netlify'
    });
    return true;
}

exports.handler = async (event, context) => {
    const origin = event.headers.origin || event.headers.Origin || '';
    const allowedOrigin = ALLOWED_ORIGINS.has(origin) ? origin : '';
    // 1. CORS Headers for Netlify
    const headers = {
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Vary': 'Origin'
    };
    if (allowedOrigin) headers['Access-Control-Allow-Origin'] = allowedOrigin;

    if (origin && !allowedOrigin) {
        return { statusCode: 403, headers, body: JSON.stringify({ success: false, message: 'Origin not allowed.' }) };
    }

    // 2. Handle preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // 3. Prevent non-POST methods
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ success: false, message: 'Method Not Allowed' })
        };
    }

    try {
        if (!event.body || Buffer.byteLength(event.body, 'utf8') > 12 * 1024) {
            return { statusCode: 413, headers, body: JSON.stringify({ success: false, message: 'Request is too large.' }) };
        }
        const data = JSON.parse(event.body);
        const clientIp = String(event.headers['client-ip'] || event.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
        if (isRateLimited(clientIp)) {
            return { statusCode: 429, headers, body: JSON.stringify({ success: false, message: 'Too many requests. Please try again later.' }) };
        }

        // 4. Honeypot check for bots
        if (data._honey || data.website) {
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ success: true, message: 'Message sent successfully.' })
            };
        }

        const formStartedAt = Number(data.formStartedAt || 0);
        if (Number.isFinite(formStartedAt) && formStartedAt > 0) {
            const ageMs = Date.now() - formStartedAt;
            if (ageMs < 2000 || ageMs > 2 * 24 * 60 * 60 * 1000) {
                return { statusCode: 400, headers, body: JSON.stringify({ success: false, message: 'Please try submitting the form again.' }) };
            }
        }

        // 5. Basic Validation
        const name = cleanText(data.name, 120);
        const email = cleanText(data.email, 180).toLowerCase();
        const phone = cleanText(data.phone, 40);
        const service = cleanText(data.service, 120) || 'General Inquiry';
        const message = cleanText(data.message, 4000);
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!name || !emailRegex.test(email) || message.length < 20) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ success: false, message: 'Please fill in all required fields.' })
            };
        }

        // Prevent header injection logic (though nodemailer is safe from this natively)
        if (/[\r\n]/.test(name) || /[\r\n]/.test(email)) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ success: false, message: 'Invalid characters detected.' })
            };
        }

        let stored = false;
        try {
            stored = await storeSubmission({ name, email, phone, service, message });
        } catch (storeError) {
            console.error('Failed to store contact submission:', storeError.message);
        }

        const ip_address = event.headers['client-ip'] || 'Unknown';
        const timestamp = new Date().toISOString();

        // 6. Hostinger SMTP Configuration
        const transporter = nodemailer.createTransport({
            host: 'smtp.hostinger.com',
            port: 465,
            secure: true, // true for port 465, false for other ports
            auth: {
                user: process.env.SMTP_USER || 'official@teanbrisstudio.in', 
                pass: process.env.SMTP_PASS // Need to set this in Netlify Environment Variables
            }
        });

        const subject = `New Contact Form Submission - ${service}`;
        const text = `You have received a new contact form submission.

=======================================
Name       : ${name}
Email      : ${email}
Phone      : ${phone || 'N/A'}
Capability : ${service}
=======================================

Message:
${message}

=======================================
Technical Details:
IP Address : ${ip_address}
Timestamp  : ${timestamp}
`;

        const mailOptions = {
            from: 'official@teanbrisstudio.in',
            to: 'official@teanbrisstudio.in',
            replyTo: email,
            subject: subject,
            text: text
        };

        // 7. Verify SMTP password exists
        if (!process.env.SMTP_PASS) {
            console.error("Missing SMTP_PASS environment variable in Netlify!");
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({
                    success: false,
                    message: 'Server configuration error. Contact administrator.'
                })
            };
        }

        // 8. Send Email
        await transporter.sendMail(mailOptions);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ success: true, stored, message: 'Message sent successfully. We will get back to you soon.' })
        };
    } catch (error) {
        console.error('Error processing contact form:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                message: 'Failed to send message. Please try again or email us directly at official@teanbrisstudio.in'
            })
        };
    }
};
