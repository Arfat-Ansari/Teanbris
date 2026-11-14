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

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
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
    if (serviceAccountJson) {
        try {
            if (!getApps().length) {
                initializeApp({ credential: cert(JSON.parse(serviceAccountJson)) });
            }
            const ref = await getFirestore().collection('contact-submissions').add({
                ...record,
                submittedAt: FieldValue.serverTimestamp(),
                source: 'website-contact-form',
                status: 'new',
                deliveryStatus: 'stored-netlify'
            });
            return { id: ref.id, update: (fields) => ref.update(fields) };
        } catch (error) {
            console.warn('Firebase Admin storage failed; trying the Firestore web fallback:', error.message);
        }
    }

    // The Firebase Admin credential is optional. The web fallback is protected by
    // the strict create-only rules for contact-submissions and works on Spark.
    const projectId = process.env.FIREBASE_PROJECT_ID || 'teanbris-studio';
    const apiKey = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyA2GOIRMMAl47GGax13SY-nt4s3SeqZ8Q4';
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/contact-submissions?key=${encodeURIComponent(apiKey)}`;
    const fields = {
        name: { stringValue: record.name },
        email: { stringValue: record.email },
        phone: { stringValue: record.phone || '' },
        service: { stringValue: record.service || 'General Inquiry' },
        message: { stringValue: record.message },
        submittedAt: { timestampValue: new Date().toISOString() },
        source: { stringValue: 'website-contact-form' },
        status: { stringValue: 'new' },
        deliveryStatus: { stringValue: 'stored-client-fallback' }
    };
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields })
    });
    if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(`Firestore fallback returned ${response.status}${detail ? `: ${detail.slice(0, 180)}` : ''}`);
    }
    const document = await response.json();
    return { id: String(document.name || '').split('/').pop(), update: null };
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
                body: JSON.stringify({ success: false, message: 'Please fill in your name, a valid email, and your project details.' })
            };
        }

        // Prevent header injection logic
        if (/[\r\n]/.test(name) || /[\r\n]/.test(email)) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ success: false, message: 'Invalid characters detected.' })
            };
        }

        let stored = false;
        let storedRef = null;
        try {
            storedRef = await storeSubmission({ name, email, phone, service, message });
            stored = Boolean(storedRef);
        } catch (storeError) {
            console.warn('Failed to store contact submission:', storeError.message);
        }

        const ip_address = event.headers['client-ip'] || event.headers['x-forwarded-for'] || 'Unknown';
        const timestamp = new Date().toISOString();

        // 6. Resend & SMTP Dispatch
        let emailSent = false;
        let emailProvider = null;

        // Try Resend first (https://resend.com)
        const resendApiKey = process.env.RESEND_API_KEY;
        if (resendApiKey) {
            try {
                const fromEmail = 'contact@services.teanbrisstudio.in';
                const toEmail = process.env.ADMIN_EMAIL || 'official@teanbrisstudio.in';
                const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

                const resendResponse = await fetch('https://api.resend.com/emails', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${resendApiKey.trim()}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        from: `Teanbris Studio <${fromEmail}>`,
                        to: [toEmail],
                        reply_to: email,
                        subject: `New Contact: ${name} — ${service}`,
                        html: `<div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;padding:28px;color:#111">
                            <h2 style="font-size:20px;margin-bottom:16px;">New website inquiry</h2>
                            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
                            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
                            <p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p>
                            <p><strong>Service:</strong> ${escapeHtml(service)}</p>
                            <p><strong>IP:</strong> ${escapeHtml(ip_address)}</p>
                            <p><strong>Timestamp:</strong> ${timestamp}</p>
                            <hr style="margin:20px 0;border:0;border-top:1px solid #eee;">
                            <div style="line-height:1.6;font-size:15px;">${safeMessage}</div>
                        </div>`
                    })
                });

                if (resendResponse.ok) {
                    const resendData = await resendResponse.json().catch(() => ({}));
                    emailSent = true;
                    emailProvider = 'resend';
                    console.log('[contact] Email delivered via Resend:', resendData.id);
                } else {
                    const errBody = await resendResponse.text().catch(() => '');
                    console.warn('[contact] Resend API rejected email:', resendResponse.status, errBody);
                }
            } catch (resendError) {
                console.warn('[contact] Resend request exception:', resendError.message);
            }
        }

        // Fallback to Hostinger SMTP if Resend didn't send and SMTP_PASS is configured
        if (!emailSent && process.env.SMTP_PASS) {
            try {
                const transporter = nodemailer.createTransport({
                    host: 'smtp.hostinger.com',
                    port: 465,
                    secure: true,
                    auth: {
                        user: process.env.SMTP_USER || 'official@teanbrisstudio.in',
                        pass: process.env.SMTP_PASS
                    }
                });

                const mailOptions = {
                    from: 'official@teanbrisstudio.in',
                    to: process.env.ADMIN_EMAIL || 'official@teanbrisstudio.in',
                    replyTo: email,
                    subject: `New Contact Form Submission - ${service}`,
                    text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || 'N/A'}\nService: ${service}\nMessage:\n${message}\n\nIP: ${ip_address}\nTime: ${timestamp}`
                };

                const info = await transporter.sendMail(mailOptions);
                emailSent = true;
                emailProvider = 'smtp';
                console.log('[contact] Email delivered via SMTP:', info.messageId);
            } catch (smtpError) {
                console.warn('[contact] SMTP fallback error:', smtpError.message);
            }
        }

        if (storedRef?.update && emailSent) {
            await storedRef.update({
                deliveryStatus: 'emailed',
                emailedAt: FieldValue.serverTimestamp()
            }).catch((error) => console.warn('[contact] Email sent but delivery status update failed:', error.message));
        }

        if (!stored && !emailSent) {
            return {
                statusCode: 503,
                headers,
                body: JSON.stringify({
                    success: false,
                    stored: false,
                    emailed: false,
                    message: 'We could not save or email your message. Please try again or email official@teanbrisstudio.in.'
                })
            };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                stored,
                emailed: emailSent,
                provider: emailProvider,
                message: stored
                    ? 'Your message has been received. Our team will review it shortly.'
                    : 'Your message was emailed to our team. We will review it shortly.'
            })
        };
    } catch (error) {
        console.error('Error processing contact form:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                message: 'Failed to process request. Please email us directly at official@teanbrisstudio.in'
            })
        };
    }
};
