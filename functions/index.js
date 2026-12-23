const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { beforeUserCreated } = require('firebase-functions/v2/identity');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { Resend } = require('resend');
const { createVendorOpsService, isProtectedAdmin, filterReportRowsForCaller } = require('./vendor-ops');

initializeApp();
const db = getFirestore();
const adminAuth = getAuth();
const vendorOps = createVendorOpsService({ db, auth: adminAuth, FieldValue });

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

// ============================================
// VENDOR OPERATIONS OS HTTP API
// Authenticated via Firebase ID Token (never trusts client-supplied role/uid)
// ============================================

function getVendorOpsRoutePath(req) {
    const rawPath = String(req.path || req.url || '/').split('?')[0];
    return rawPath.replace(/^\/api\/vendor-ops(?=\/|$)/, '') || '/';
}

async function verifyBearerUser(req) {
    const header = String(req.headers.authorization || '');
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match || !match[1]) {
        const err = new Error('Authentication required.');
        err.status = 401;
        throw err;
    }
    try {
        return await adminAuth.verifyIdToken(match[1].trim(), true);
    } catch (_) {
        const err = new Error('Invalid or expired session token.');
        err.status = 401;
        throw err;
    }
}

async function assertAdminCaller(decoded) {
    const email = String(decoded.email || '').trim().toLowerCase();
    if (email === 'official@teanbrisstudio.in') return true;
    const roleClaim = String(decoded.role || '').toLowerCase();
    if (roleClaim === 'admin' || roleClaim === 'super_admin') return true;
    const snap = await db.collection('users').doc(decoded.uid).get();
    if (snap.exists && isProtectedAdmin(snap.data(), email)) return true;
    const err = new Error('Administrator access required.');
    err.status = 403;
    throw err;
}

exports.vendorOpsHttp = onRequest(
    { region: 'us-central1', cors: WEB_ORIGINS, maxInstances: 10, timeoutSeconds: 30 },
    async (req, res) => {
        res.set('Cache-Control', 'no-store');
        const route = getVendorOpsRoutePath(req);
        const method = String(req.method || 'GET').toUpperCase();

        if (!['GET', 'POST'].includes(method)) {
            res.set('Allow', 'GET, POST');
            return res.status(405).json({ ok: false, error: 'Method not allowed.' });
        }

        let caller;
        try {
            caller = await verifyBearerUser(req);
        } catch (err) {
            return res.status(err.status || 401).json({ ok: false, error: err.message });
        }

        try {
            if (method === 'GET' && route === '/me') {
                const ensured = await vendorOps.ensureUserProfile(caller, {});
                const [payoutSnap, walletsSnap] = await Promise.all([
                    db.collection('payoutProfiles').doc(caller.uid).get(),
                    db.collection('walletAccounts').where('userId', '==', caller.uid).get()
                ]);
                const payoutRaw = payoutSnap.exists ? payoutSnap.data() : null;
                const payoutSummary = payoutRaw ? {
                    accountHolderName: payoutRaw.accountHolderName || '',
                    maskedAccount: payoutRaw.maskedAccount || '',
                    accountLast4: payoutRaw.accountLast4 || '',
                    ifscOrSwift: payoutRaw.ifscOrSwift || '',
                    branchName: payoutRaw.branchName || '',
                    currency: payoutRaw.currency || 'INR'
                } : null;
                const wallets = walletsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
                return res.json({ ok: true, profile: ensured.profile, payoutProfile: payoutSummary, wallets });
            }

            if (method === 'POST' && route === '/profile/ensure') {
                const result = await vendorOps.ensureUserProfile(caller, req.body || {});
                return res.json({ ok: true, ...result });
            }

            if (method === 'POST' && route === '/payout-profile') {
                const saved = await vendorOps.savePayoutProfile(caller, req.body || {});
                return res.json({ ok: true, payoutProfile: saved });
            }

            if (method === 'POST' && route === '/partner-intake/enroll') {
                const enrolled = await vendorOps.enrollViaPartnerLink(caller, {
                    vendorCode: req.body?.vendorCode,
                    projectId: req.body?.projectId,
                    name: req.body?.name,
                    locale: req.body?.locale
                });
                return res.json({ ok: true, ...enrolled });
            }

            if (method === 'POST' && route === '/vendor/apply') {
                const applied = await vendorOps.applyVendor(caller, req.body || {});
                return res.json(applied);
            }

            if (method === 'POST' && route === '/consents') {
                const consent = await vendorOps.recordConsent(caller, req.body || {});
                return res.json(consent);
            }

            if (method === 'POST' && route === '/invoices') {
                const created = await vendorOps.submitInvoice(caller, req.body || {});
                return res.json(created);
            }

            if (method === 'POST' && route === '/wallet/withdraw') {
                const wd = await vendorOps.requestWithdrawal(caller, req.body || {});
                return res.json({ ok: true, ...wd });
            }

            const myReportMatch = method === 'GET' && route.match(/^\/my-report\/([^/]+)$/);
            if (myReportMatch) {
                const projectId = decodeURIComponent(myReportMatch[1]);
                const [repSnap, assignSnap] = await Promise.all([
                    db.collection('projectReports').doc(projectId).get(),
                    db.collection('assignments').where('userId', '==', caller.uid).limit(50).get()
                ]);
                const rows = repSnap.exists ? (repSnap.data().rows || []) : [];
                const participantCodes = assignSnap.docs.map((d) => d.data().participantCode).filter(Boolean);
                const isAdmin = caller.email?.toLowerCase() === 'official@teanbrisstudio.in';
                return res.json({ ok: true, projectId, rows: filterReportRowsForCaller(rows, { uid: caller.uid, participantCodes, isAdmin }) });
            }

            const vendorDecisionMatch = method === 'POST' && route.match(/^\/admin\/vendors\/([^/]+)\/decision$/);
            if (vendorDecisionMatch) {
                await assertAdminCaller(caller);
                const targetUid = decodeURIComponent(vendorDecisionMatch[1]);
                const outcome = await vendorOps.decideVendor(
                    caller,
                    targetUid,
                    String(req.body?.decision || '').trim().toLowerCase(),
                    req.body?.reason || ''
                );
                return res.json({ ok: true, ...outcome });
            }

            if (method === 'POST' && route === '/admin/vendors/bulk-decision') {
                await assertAdminCaller(caller);
                const outcome = await vendorOps.bulkDecideVendors(
                    caller,
                    req.body?.uids || [],
                    String(req.body?.decision || '').trim().toLowerCase(),
                    req.body?.reason || ''
                );
                return res.json({ ok: true, ...outcome });
            }

            const vendorTierMatch = method === 'POST' && route.match(/^\/admin\/vendors\/([^/]+)\/priority$/);
            if (vendorTierMatch) {
                await assertAdminCaller(caller);
                const outcome = await vendorOps.setVendorPriority(caller, decodeURIComponent(vendorTierMatch[1]), req.body?.tier);
                return res.json({ ok: true, ...outcome });
            }

            const invoiceSettleMatch = method === 'POST' && route.match(/^\/admin\/invoices\/([^/]+)\/settle$/);
            if (invoiceSettleMatch) {
                await assertAdminCaller(caller);
                const invoiceId = decodeURIComponent(invoiceSettleMatch[1]);
                const outcome = await vendorOps.settleInvoice(caller, invoiceId, {
                    decision: String(req.body?.decision || '').trim().toLowerCase(),
                    approvedAmount: req.body?.approvedAmount,
                    adminNote: req.body?.adminNote || ''
                });
                return res.json({ ok: true, ...outcome });
            }

            const payoutDecideMatch = method === 'POST' && route.match(/^\/admin\/payout-requests\/([^/]+)\/decision$/);
            if (payoutDecideMatch) {
                await assertAdminCaller(caller);
                const outcome = await vendorOps.decidePayoutRequest(
                    caller,
                    decodeURIComponent(payoutDecideMatch[1]),
                    String(req.body?.decision || '').trim().toLowerCase(),
                    req.body?.reference || ''
                );
                return res.json({ ok: true, ...outcome });
            }

            if (method === 'POST' && route === '/admin/payouts/release-pending') {
                await assertAdminCaller(caller);
                const outcome = await vendorOps.releasePendingBalance(
                    caller,
                    String(req.body?.userId || '').trim(),
                    req.body?.currency,
                    req.body?.amount,
                    req.body?.note || ''
                );
                return res.json({ ok: true, ...outcome });
            }

            const qcVerdictMatch = method === 'POST' && route.match(/^\/admin\/qc\/([^/]+)\/verdict$/);
            if (qcVerdictMatch) {
                await assertAdminCaller(caller);
                const outcome = await vendorOps.recordQcVerdict(caller, decodeURIComponent(qcVerdictMatch[1]), req.body || {});
                return res.json(outcome);
            }

            const assignUpdateMatch = method === 'POST' && route.match(/^\/admin\/assignments\/([^/]+)\/delivery$/);
            if (assignUpdateMatch) {
                await assertAdminCaller(caller);
                const outcome = await vendorOps.setAssignmentDelivery(caller, decodeURIComponent(assignUpdateMatch[1]), req.body || {});
                return res.json(outcome);
            }

            const reportImportMatch = method === 'POST' && route.match(/^\/admin\/reports\/([^/]+)\/import$/);
            if (reportImportMatch) {
                await assertAdminCaller(caller);
                const outcome = await vendorOps.importProjectReportRows(caller, decodeURIComponent(reportImportMatch[1]), req.body?.rows || []);
                return res.json(outcome);
            }

            if (method === 'GET' && route === '/admin/audit-logs') {
                await assertAdminCaller(caller);
                const snap = await db.collection('auditLogs').orderBy('createdAt', 'desc').limit(50).get();
                return res.json({ ok: true, logs: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
            }

            const archiveMatch = method === 'POST' && route.match(/^\/admin\/assignments\/([^/]+)\/archive$/);
            if (archiveMatch) {
                await assertAdminCaller(caller);
                const assignId = decodeURIComponent(archiveMatch[1]);
                const outcome = await vendorOps.archiveAssignment(caller, assignId, req.body?.reason || '');
                return res.json(outcome);
            }

            return res.status(404).json({ ok: false, error: 'Route not found.' });
        } catch (err) {
            const status = Number(err.status) || 400;
            if (status >= 500) console.error('vendorOpsHttp error:', err);
            return res.status(status).json({ ok: false, error: err.message || 'Request failed.' });
        }
    }
);
