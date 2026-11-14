const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { beforeUserCreated } = require('firebase-functions/v2/identity');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { Resend } = require('resend');

initializeApp();
const db = getFirestore();

const WEB_ORIGINS = [
    /^https:\/\/([a-z0-9-]+\.)?teanbrisstudio\.in$/i,
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i
];
const CONTACT_RATE_WINDOW_MS = 15 * 60 * 1000;
const CONTACT_RATE_LIMIT = 10;
const contactAttemptsByIp = new Map();

function isContactRateLimited(ip) {
    const now = Date.now();
    const current = (contactAttemptsByIp.get(ip) || []).filter((time) => now - time < CONTACT_RATE_WINDOW_MS);
    current.push(now);
    contactAttemptsByIp.set(ip, current);
    if (contactAttemptsByIp.size > 1000) {
        for (const [key, entries] of contactAttemptsByIp) {
            if (!entries.some((time) => now - time < CONTACT_RATE_WINDOW_MS)) contactAttemptsByIp.delete(key);
        }
    }
    return current.length > CONTACT_RATE_LIMIT;
}

// ============================================
// EMAIL CONFIGURATION
// Uses local process.env.RESEND_API_KEY
// ============================================
function getResendClient() {
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
        console.error('RESEND_API_KEY not configured.');
        return null;
    }

    return new Resend(apiKey);
}

function cleanText(value, maxLength = 4000) {
    return String(value || '')
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .trim()
        .slice(0, maxLength);
}

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Firebase Hosting uses this endpoint. Persistence succeeds even when outbound
// email is temporarily unavailable, so enquiries never disappear silently.
exports.contactHttp = onRequest({ region: 'us-central1', cors: WEB_ORIGINS, maxInstances: 10, timeoutSeconds: 30 }, async (req, res) => {
    if (req.method !== 'POST') {
        res.set('Allow', 'POST');
        return res.status(405).json({ success: false, message: 'Method not allowed.' });
    }

    const clientIp = String(req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim();
    if (isContactRateLimited(clientIp)) {
        return res.status(429).json({ success: false, message: 'Too many requests. Please try again later.' });
    }

    const honeypot = cleanText(req.body?.website || req.body?._honey, 120);
    if (honeypot) return res.json({ success: true, message: 'Message received.' });

    const formStartedAt = Number(req.body?.formStartedAt || 0);
    if (Number.isFinite(formStartedAt) && formStartedAt > 0) {
        const ageMs = Date.now() - formStartedAt;
        if (ageMs < 2000 || ageMs > 2 * 24 * 60 * 60 * 1000) {
            return res.status(400).json({ success: false, message: 'Please try submitting the form again.' });
        }
    }

    const name = cleanText(req.body?.name, 120);
    const email = cleanText(req.body?.email, 180).toLowerCase();
    const phone = cleanText(req.body?.phone, 40);
    const service = cleanText(req.body?.service, 120) || 'General Inquiry';
    const message = cleanText(req.body?.message, 4000);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name || !emailRegex.test(email) || message.length < 20) {
        return res.status(400).json({
            success: false,
            message: 'Please provide your name, a valid email, and at least 20 characters of project detail.'
        });
    }

    const record = {
        name,
        email,
        phone,
        service,
        message,
        submittedAt: FieldValue.serverTimestamp(),
        status: 'new',
        source: 'website-contact-form',
        deliveryStatus: 'stored'
    };

    let docRef;
    try {
        docRef = await db.collection('contact-submissions').add(record);
    } catch (error) {
        console.error('contactHttp storage error:', error);
        return res.status(500).json({
            success: false,
            stored: false,
            message: 'We could not save your message. Please email official@teanbrisstudio.in.'
        });
    }

    const resend = getResendClient();
    if (!resend) {
        return res.json({
            success: true,
            stored: true,
            emailed: false,
            submissionId: docRef.id,
            message: 'Your message has been saved. Our team will review it shortly.'
        });
    }

    try {
        const fromEmail = process.env.EMAIL_USER || 'contact@services.teanbrisstudio.in';
        const toAdminEmail = process.env.ADMIN_EMAIL || 'official@teanbrisstudio.in';
        const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');
        const { error } = await resend.emails.send({
            from: `Teanbris Studio <${fromEmail}>`,
            to: [toAdminEmail],
            replyTo: email,
            subject: `New Contact: ${name} — ${service}`,
            html: `<div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;padding:28px;color:#111"><h1 style="font-size:22px">New website enquiry</h1><p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p><p><strong>Service:</strong> ${escapeHtml(service)}</p><hr><p style="line-height:1.65">${safeMessage}</p></div>`
        });
        if (error) throw new Error(error.message);

        await docRef.update({
            deliveryStatus: 'emailed',
            emailedAt: FieldValue.serverTimestamp()
        });

        return res.json({
            success: true,
            stored: true,
            emailed: true,
            submissionId: docRef.id,
            message: 'Your message has been sent. We will get back to you shortly.'
        });
    } catch (error) {
        console.warn('contactHttp email delivery error after storage:', error);
        await docRef.update({ deliveryStatus: 'email-pending' }).catch(() => {});
        return res.json({
            success: true,
            stored: true,
            emailed: false,
            submissionId: docRef.id,
            message: 'Your message has been saved. Our team will review it shortly.'
        });
    }
});

exports.healthHttp = onRequest({ region: 'us-central1', cors: WEB_ORIGINS, maxInstances: 3 }, (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({
        status: 'ok',
        service: 'teanbris-studio',
        timestamp: new Date().toISOString(),
        contactPersistence: 'firestore',
        emailConfigured: Boolean(process.env.RESEND_API_KEY)
    });
});

// ============================================
// SEND CONTACT FORM EMAIL
// Called from the contact form via Firebase SDK
// ============================================
exports.sendContactEmail = onCall({
    region: 'us-central1',
    enforceAppCheck: true
}, async (request) => {
    const name = cleanText(request.data?.name, 120);
    const email = cleanText(request.data?.email, 180).toLowerCase();
    const service = cleanText(request.data?.service, 120) || 'General Inquiry';
    const message = cleanText(request.data?.message, 4000);

    // Validate required fields
    if (!name || !email || !message) {
        throw new HttpsError(
            'invalid-argument',
            'Name, email, and message are required.'
        );
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        throw new HttpsError('invalid-argument', 'Invalid email address.');
    }

    const resend = getResendClient();
    if (!resend) {
        // Still store in Firestore even if email fails
        throw new HttpsError(
            'unavailable',
            'Email service not configured. Your message has been saved and we will contact you soon.'
        );
    }

    const fromEmail = process.env.EMAIL_USER || 'contact@services.teanbrisstudio.in';
    const toAdminEmail = process.env.ADMIN_EMAIL || 'official@teanbrisstudio.in';

    // Email to Teanbris Studio
    const mailOptions = {
        from: `Teanbris Website <${fromEmail}>`,
        to: [toAdminEmail],
        replyTo: email,
        subject: `New Contact: ${name} — ${service}`,
        html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: #0a0a0a; color: white; padding: 30px; border-radius: 8px 8px 0 0;">
                    <h2 style="margin: 0; font-size: 20px;">New Contact Form Submission</h2>
                </div>
                <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td style="padding: 10px 0; color: #666; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Name</td>
                            <td style="padding: 10px 0; font-weight: 600;">${escapeHtml(name)}</td>
                        </tr>
                        <tr>
                            <td style="padding: 10px 0; color: #666; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Email</td>
                            <td style="padding: 10px 0;"><a href="mailto:${escapeHtml(email)}" style="color: #0066cc;">${escapeHtml(email)}</a></td>
                        </tr>
                        <tr>
                            <td style="padding: 10px 0; color: #666; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Service</td>
                            <td style="padding: 10px 0;">${escapeHtml(service)}</td>
                        </tr>
                    </table>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                    <h3 style="font-size: 14px; color: #666; text-transform: uppercase; letter-spacing: 1px;">Message</h3>
                    <p style="line-height: 1.7; color: #333;">${escapeHtml(message).replace(/\n/g, '<br>')}</p>
                </div>
                <div style="background: #f8f8f8; padding: 15px 30px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0; border-top: none;">
                    <p style="color: #999; font-size: 12px; margin: 0;">
                        Sent from Teanbris Studio website contact form
                    </p>
                </div>
            </div>
        `
    };

    try {
        const { error: adminError } = await resend.emails.send(mailOptions);
        if (adminError) throw new Error(adminError.message);

        // Also send confirmation to the user
        const confirmationMail = {
            from: `Teanbris Studio <${fromEmail}>`,
            to: [email],
            subject: 'Thank you for contacting Teanbris Studio',
            html: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 600px; margin: 0 auto;">
                    <div style="background: #0a0a0a; color: white; padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
                        <h2 style="margin: 0; font-size: 22px;">Thank You, ${escapeHtml(name)}</h2>
                    </div>
                    <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0;">
                        <p style="line-height: 1.7; color: #333;">We've received your message and will get back to you within <strong>24 hours</strong>.</p>
                        <div style="background: #f8f8f8; padding: 20px; border-left: 3px solid #0a0a0a; border-radius: 4px; margin: 20px 0;">
                            <p style="color: #666; font-size: 13px; margin: 0 0 8px; text-transform: uppercase; letter-spacing: 1px;">Your Message</p>
                            <p style="margin: 0; color: #333; line-height: 1.6;">${escapeHtml(message).replace(/\n/g, '<br>')}</p>
                        </div>
                        <p style="line-height: 1.7; color: #333;">Best regards,<br><strong>Teanbris Studio Team</strong></p>
                    </div>
                    <div style="background: #f8f8f8; padding: 15px 30px; border-radius: 0 0 8px 8px; border: 1px solid #e0e0e0; border-top: none; text-align: center;">
                        <p style="color: #999; font-size: 12px; margin: 0;">
                            official@teanbrisstudio.in· Delhi, India
                        </p>
                    </div>
                </div>
            `
        };

        const { error: confError } = await resend.emails.send(confirmationMail);
        if (confError) console.warn("Sending confirmation failed, but admin received:", confError.message);

        return { success: true, message: 'Email sent successfully' };
    } catch (error) {
        console.error('Email send error:', error);
        throw new HttpsError(
            'internal',
            'Failed to send email. Your message has been saved and we will contact you soon.'
        );
    }
});

// ============================================
// STORE CONTACT SUBMISSION IN FIRESTORE
// Creates a record for every form submission
// ============================================
exports.storeContactSubmission = onCall({
    region: 'us-central1',
    enforceAppCheck: true
}, async (request) => {
    const name = cleanText(request.data?.name, 120);
    const email = cleanText(request.data?.email, 180).toLowerCase();
    const service = cleanText(request.data?.service, 120);
    const message = cleanText(request.data?.message, 4000);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name || !emailRegex.test(email) || message.length < 20) {
        throw new HttpsError(
            'invalid-argument',
            'Name, email, and message are required.'
        );
    }

    try {
        const submission = {
            name,
            email,
            service: service || '',
            message,
            submittedAt: FieldValue.serverTimestamp(),
            status: 'new',
            source: 'website-contact-form'
        };

        const docRef = await db.collection('contact-submissions').add(submission);

        return {
            success: true,
            message: 'Submission stored successfully',
            submissionId: docRef.id
        };
    } catch (error) {
        console.error('Firestore error:', error);
        throw new HttpsError(
            'internal',
            'Failed to store submission.'
        );
    }
});

// ============================================
// WELCOME EMAIL — Triggered on new user signup
// ============================================
exports.sendWelcomeEmail = require('firebase-functions/v1').auth.user().onCreate(async (user) => {
    if (!user.email) return;

    const resend = getResendClient();
    if (!resend) return;

    const fromEmail = process.env.EMAIL_USER || 'contact@services.teanbrisstudio.in';

    const safeDisplayName = escapeHtml(user.displayName || 'there');
    const welcomeMail = {
        from: `Teanbris Studio <${fromEmail}>`,
        to: [user.email],
        subject: 'Welcome to Teanbris Studio',
        html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: #0a0a0a; color: white; padding: 30px; border-radius: 8px 8px 0 0; text-align: center;">
                    <h2 style="margin: 0; font-size: 22px;">Welcome to Teanbris Studio!</h2>
                </div>
                <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0;">
                    <p style="line-height: 1.7; color: #333;">Hi ${safeDisplayName},</p>
                    <p style="line-height: 1.7; color: #333;">Thank you for creating an account with us. You now have access to:</p>
                    <ul style="line-height: 2; color: #333;">
                        <li>Exclusive project updates</li>
                        <li>Direct communication with our team</li>
                        <li>Priority support</li>
                    </ul>
                    <p style="line-height: 1.7; color: #333;">
                        If you have any questions, feel free to reach out at
                        <a href="mailto:official@teanbrisstudio.in" style="color: #0066cc;">official@teanbrisstudio.in</a>
                    </p>
                    <p style="line-height: 1.7; color: #333;">Best regards,<br><strong>Teanbris Studio Team</strong></p>
                </div>
            </div>
        `
    };

    try {
        const { error } = await resend.emails.send(welcomeMail);
        if (error) throw new Error(error.message);
        
        console.log('Welcome email sent to:', user.email);
    } catch (error) {
        console.error('Failed to send welcome email:', error);
    }
});
