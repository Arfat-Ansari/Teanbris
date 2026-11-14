// ============================================
// TEANBRIS STUDIO - Backend Server
// ============================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { Resend } = require('resend');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const crypto = require('crypto');

if (!getApps().length) initializeApp();

const app = express();
const PORT = process.env.PORT || 3000;
const preferBuiltStatic = path.join(__dirname, process.env.STATIC_DIR || 'public-build');
const staticRoot = fs.existsSync(preferBuiltStatic) ? preferBuiltStatic : path.join(__dirname, 'public');
const uploadDir = path.join(staticRoot, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// ============================================
// Runtime & Middleware
// ============================================
app.disable('x-powered-by');
app.set('trust proxy', 1);
const allowedOrigins = new Set([
    'https://teanbrisstudio.in',
    'https://www.teanbrisstudio.in',
    'https://services.teanbrisstudio.in',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
]);
app.use(cors({
    origin(origin, callback) {
        const isLocalDevelopment = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin || '');
        if (!origin || allowedOrigins.has(origin) || isLocalDevelopment) return callback(null, true);
        return callback(new Error('Origin not allowed by CORS'));
    }
}));
app.use((error, req, res, next) => {
    if (error?.message === 'Origin not allowed by CORS') {
        return res.status(403).json({ error: 'Origin not allowed' });
    }
    return next(error);
});
app.use(compression({ level: 6, threshold: 1024 }));

// ============================================
// Local/production file upload (portal CV, submissions, invoices)
// Must be registered BEFORE express.json so the raw multipart body is intact.
// ============================================
function parseMultipartBuffer(buffer, contentType) {
    const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
    if (!match) return null;
    const boundary = Buffer.from(`--${(match[1] || match[2]).trim()}`);
    const parts = [];
    let start = buffer.indexOf(boundary);
    while (start !== -1) {
        const next = buffer.indexOf(boundary, start + boundary.length);
        if (next === -1) break;
        let body = buffer.slice(start + boundary.length, next);
        if (body.slice(0, 2).toString() === '\r\n') body = body.slice(2);
        if (body.slice(-2).toString() === '\r\n') body = body.slice(0, -2);
        const headerEnd = body.indexOf('\r\n\r\n');
        if (headerEnd !== -1) {
            const headerText = body.slice(0, headerEnd).toString('utf8');
            const content = body.slice(headerEnd + 4);
            const nameMatch = /name="([^"]+)"/i.exec(headerText);
            const fileMatch = /filename="([^"]*)"/i.exec(headerText);
            const typeMatch = /content-type:\s*([^\r\n]+)/i.exec(headerText);
            parts.push({
                name: nameMatch ? nameMatch[1] : '',
                filename: fileMatch ? fileMatch[1] : null,
                contentType: typeMatch ? typeMatch[1].trim().toLowerCase() : '',
                data: content
            });
        }
        start = next;
    }
    return parts;
}

function safeUploadName(originalName) {
    const base = path.basename(String(originalName || 'file')).replace(/[^\w.\-]+/g, '_');
    const id = crypto.randomBytes(16).toString('hex');
    return `${Date.now()}_${id}_${base || 'file'}`;
}

app.post('/api/drive/upload', async (req, res) => {
    const auth = String(req.headers.authorization || '');
    if (!auth.toLowerCase().startsWith('bearer ')) {
        return res.status(401).json({ error: 'Missing Authorization bearer token' });
    }

    try {
        req.authUser = await getAuth().verifyIdToken(auth.slice(7).trim(), true);
    } catch (_) {
        return res.status(401).json({ error: 'Invalid or expired authentication token' });
    }

    const chunks = [];
    let size = 0;
    const maxBytes = 100 * 1024 * 1024;

    req.on('data', (chunk) => {
        size += chunk.length;
        if (size > maxBytes) {
            res.status(413).json({ error: 'File too large' });
            req.destroy();
            return;
        }
        chunks.push(chunk);
    });

    req.on('end', () => {
        try {
            const raw = Buffer.concat(chunks);
            const parts = parseMultipartBuffer(raw, req.headers['content-type']);
            if (!parts || !parts.length) {
                return res.status(400).json({ error: 'Invalid multipart body' });
            }
            const filePart = parts.find((p) => p.filename);
            if (!filePart || !filePart.data.length) {
                return res.status(400).json({ error: 'No file field found' });
            }
            const allowedTypes = new Map([
                ['application/json', ['.json']], ['application/pdf', ['.pdf']],
                ['application/zip', ['.zip']], ['application/x-zip-compressed', ['.zip']],
                ['application/gzip', ['.gz', '.gzip']], ['application/msword', ['.doc']],
                ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', ['.docx']],
                ['application/vnd.ms-excel', ['.xls']],
                ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ['.xlsx']],
                ['application/vnd.ms-powerpoint', ['.ppt']],
                ['application/vnd.openxmlformats-officedocument.presentationml.presentation', ['.pptx']],
                ['text/csv', ['.csv']], ['text/tab-separated-values', ['.tsv']], ['text/plain', ['.txt']],
                ['image/jpeg', ['.jpg', '.jpeg']], ['image/png', ['.png']], ['image/gif', ['.gif']], ['image/webp', ['.webp']],
                ['audio/mpeg', ['.mp3']], ['audio/ogg', ['.ogg', '.oga']], ['audio/wav', ['.wav']],
                ['audio/x-wav', ['.wav']], ['audio/webm', ['.webm']], ['audio/mp4', ['.m4a', '.mp4']],
                ['video/mp4', ['.mp4']], ['video/webm', ['.webm']], ['video/quicktime', ['.mov']]
            ]);
            const extension = path.extname(filePart.filename).toLowerCase();
            if (!allowedTypes.has(filePart.contentType) || !allowedTypes.get(filePart.contentType).includes(extension)) {
                return res.status(415).json({ error: 'Unsupported file type' });
            }
            const fileName = safeUploadName(filePart.filename);
            fs.writeFileSync(path.join(uploadDir, fileName), filePart.data);
            const fields = {};
            parts.forEach((p) => {
                if (!p.filename) fields[p.name] = p.data.toString('utf8');
            });
            const publicUrl = `/uploads/${fileName}`;
            return res.json({
                id: fileName,
                name: filePart.filename,
                link: publicUrl,
                url: publicUrl,
                size: filePart.data.length,
                docType: fields.docType || '',
                projectName: fields.projectName || ''
            });
        } catch (err) {
            return res.status(500).json({ error: err.message || 'Upload failed' });
        }
    });

    req.on('error', () => {
        if (!res.headersSent) res.status(500).json({ error: 'Upload stream error' });
    });
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

const shouldEnforceHttps = process.env.NODE_ENV === 'production' && process.env.ENFORCE_HTTPS !== 'false';
if (shouldEnforceHttps) {
    app.use((req, res, next) => {
        const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
        if (req.secure || forwardedProto === 'https') return next();
        const host = req.headers.host;
        if (!host) return next();
        return res.redirect(301, `https://${host}${req.originalUrl}`);
    });
}

app.use((req, res, next) => {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
    const isHttps = req.secure || forwardedProto === 'https';
    const cspPolicy = [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-ancestors 'none'",
        "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://www.googletagmanager.com https://cdn.jsdelivr.net https://apis.google.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "img-src 'self' data: blob: https://res.cloudinary.com https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://lh3.googleusercontent.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "connect-src 'self' https://www.gstatic.com https://www.googletagmanager.com https://*.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.google-analytics.com https://*.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://formsubmit.co https://api.resend.com https://res.cloudinary.com https://teanbris-studio.firebaseapp.com https://teanbrisstudio.in",
        "media-src 'self' blob: https://res.cloudinary.com",
        "frame-src 'self' https://teanbris-studio.firebaseapp.com https://accounts.google.com https://drive.google.com https://streamable.com",
        "form-action 'self' https://formsubmit.co",
        'upgrade-insecure-requests',
        'block-all-mixed-content'
    ].join('; ');

    if (isHttps) {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }
    res.setHeader('Content-Security-Policy', cspPolicy);
    res.setHeader('X-DNS-Prefetch-Control', 'on');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    // Note: COOP/COEP removed — they block Firebase Auth popup flow
    // res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    // res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Origin-Agent-Cluster', '?1');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('X-XSS-Protection', '0');
    next();
});

function getStaticCacheControl(filePath) {
    if (process.env.NODE_ENV !== 'production') return 'no-store';

    const ext = path.extname(filePath).toLowerCase();

    if (ext === '.html') return 'public, max-age=0, must-revalidate';
    if (ext === '.css' || ext === '.js') return 'public, max-age=2592000, stale-while-revalidate=86400';
    if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg', '.ico'].includes(ext)) {
        return 'public, max-age=31536000, immutable';
    }
    if (['.mp4', '.webm', '.ogg'].includes(ext)) return 'public, max-age=31536000, immutable';
    if (['.woff', '.woff2', '.ttf', '.eot'].includes(ext)) return 'public, max-age=31536000, immutable';
    if (ext === '.xml' || ext === '.txt' || ext === '.json') return 'public, max-age=86400';
    return 'public, max-age=3600, stale-while-revalidate=86400';
}

// Keep user-facing URLs canonical even when an old bookmark contains .html.
app.use((req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method) || !/\.html$/i.test(req.path)) return next();
    if (/^\/google[a-z0-9]+\.html$/i.test(req.path) || req.path === '/404.html') return next();

    let cleanPath = req.path.replace(/\/index\.html$/i, '').replace(/\.html$/i, '');
    if (!cleanPath) cleanPath = '/';
    const queryIndex = req.originalUrl.indexOf('?');
    const queryString = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : '';
    return res.redirect(301, `${cleanPath}${queryString}`);
});

app.use(express.static(staticRoot, {
    etag: true,
    lastModified: true,
    setHeaders: (res, filePath) => {
        res.setHeader('Cache-Control', getStaticCacheControl(filePath));
        if (path.resolve(filePath).startsWith(path.resolve(uploadDir) + path.sep)) {
            res.setHeader('Cache-Control', 'private, no-store');
            res.setHeader('Content-Disposition', 'attachment');
            res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
            res.setHeader('X-Content-Type-Options', 'nosniff');
        }
    }
}));

const files = {
    messages: path.join(__dirname, 'messages.json'),
    registrations: path.join(__dirname, 'registrations.json')
};

function readJsonArray(filePath) {
    try {
        if (!fs.existsSync(filePath)) return [];
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error('[storage] Read failed:', filePath, error.message);
        return [];
    }
}

function writeJsonArray(filePath, data) {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('[storage] Write failed:', filePath, error.message);
        return false;
    }
}

function sanitizeText(value, max = 300) {
    return String(value || '')
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, max);
}

function sanitizeMultiline(value, max = 4000) {
    return String(value || '')
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .replace(/\r\n/g, '\n')
        .trim()
        .slice(0, max);
}

function sanitizeEmail(value) {
    return sanitizeText(value, 180).toLowerCase();
}

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function saveMessage(data) {
    const messages = readJsonArray(files.messages);
    const submittedAt = new Date().toISOString();
    const record = {
        id: crypto.randomUUID(),
        receivedAt: submittedAt,
        submittedAt,
        status: 'new',
        source: 'local-contact-api',
        deliveryStatus: 'stored-local',
        ...data
    };
    messages.unshift(record);
    writeJsonArray(files.messages, messages.slice(0, 100));
    return record;
}

function markMessageEmailed(id) {
    const messages = readJsonArray(files.messages);
    const record = messages.find((message) => message.id === id);
    if (!record) return;
    record.deliveryStatus = 'emailed';
    record.emailedAt = new Date().toISOString();
    writeJsonArray(files.messages, messages);
}

const rateLimitStore = new Map();
function getClientIp(req) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.length > 0) {
        return forwarded.split(',')[0].trim();
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
}

function rateLimit({ windowMs, max, label }) {
    return (req, res, next) => {
        const now = Date.now();
        const key = `${label}:${getClientIp(req)}`;
        const entry = rateLimitStore.get(key);

        if (!entry || now > entry.resetAt) {
            rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
            return next();
        }

        if (entry.count >= max) {
            const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
            res.setHeader('Retry-After', String(retryAfterSeconds));
            return res.status(429).json({
                success: false,
                message: 'Too many requests. Please try again shortly.'
            });
        }

        entry.count += 1;
        next();
    };
}

// ============================================
// Email via Resend API
// ============================================
console.log('------------------------------------------------');
console.log('Configuration Check:');
console.log(`- DIR: ${__dirname}`);
console.log(`- RESEND_API_KEY: ${process.env.RESEND_API_KEY ? 'SET' : 'NOT SET'}`);
console.log(`- ADMIN_EMAIL: ${process.env.ADMIN_EMAIL ? 'SET' : 'NOT SET'}`);
console.log('------------------------------------------------');

let resend;
if (process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY);
    console.log('[email] RESEND_API_KEY is configured.');
} else {
    console.log('[email] RESEND_API_KEY not set. API will store messages but skip outbound email via Resend SDK.');
}

async function sendResendEmail(options) {
    if (!resend) return;
    
    const { data, error } = await resend.emails.send({
        from: options.from,
        to: options.to,
        reply_to: options.replyTo,
        subject: options.subject,
        text: options.text,
        html: options.html
    });
    
    if (error) {
        throw new Error(error.message || 'Error from Resend API');
    }
    return data;
}

// ============================================
// API Routes
// ============================================
// Local-only contact inbox used by the admin panel during development.
// Production submissions are stored in Firestore and read directly by admins.
function isLocalDevelopmentRequest(req) {
    const host = String(req.hostname || '').toLowerCase();
    const remoteAddress = String(req.socket.remoteAddress || '').toLowerCase();
    return process.env.NODE_ENV !== 'production'
        && (host === 'localhost' || host === '127.0.0.1' || host === '::1')
        && (remoteAddress === '127.0.0.1' || remoteAddress === '::1' || remoteAddress === '::ffff:127.0.0.1');
}

app.get('/api/dev/contact-submissions', (req, res) => {
    if (!isLocalDevelopmentRequest(req)) {
        return res.status(404).json({ success: false });
    }
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 500);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const allMessages = readJsonArray(files.messages);

    return res.json({
        success: true,
        total: allMessages.length,
        limit,
        offset,
        messages: allMessages.slice(offset, offset + limit)
    });
});

app.patch('/api/dev/contact-submissions/:id', (req, res) => {
    if (!isLocalDevelopmentRequest(req)) {
        return res.status(404).json({ success: false });
    }

    const status = sanitizeText(req.body?.status, 20).toLowerCase();
    if (!['new', 'reviewed'].includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Status must be new or reviewed.'
        });
    }

    const messages = readJsonArray(files.messages);
    const index = messages.findIndex((message) => String(message.id) === String(req.params.id));
    if (index < 0) {
        return res.status(404).json({ success: false, message: 'Contact submission not found.' });
    }

    messages[index] = {
        ...messages[index],
        status,
        reviewedAt: status === 'reviewed' ? new Date().toISOString() : null
    };
    writeJsonArray(files.messages, messages);

    return res.json({ success: true, submission: messages[index] });
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Teanbris Studio API is running',
        email_configured: Boolean(process.env.RESEND_API_KEY),
        uptime_seconds: Math.round(process.uptime()),
        server_time: new Date().toISOString()
    });
});

app.get('/api/metrics', (req, res) => {
    const memory = process.memoryUsage();
    res.json({
        status: 'ok',
        uptime_seconds: Math.round(process.uptime()),
        memory: {
            rss_mb: Math.round(memory.rss / (1024 * 1024)),
            heap_total_mb: Math.round(memory.heapTotal / (1024 * 1024)),
            heap_used_mb: Math.round(memory.heapUsed / (1024 * 1024))
        },
        node_version: process.version,
        timestamp: new Date().toISOString()
    });
});

app.post('/api/contact', rateLimit({ windowMs: 15 * 60 * 1000, max: 10, label: 'contact' }), async (req, res) => {
    let storedRecord = null;
    try {
        const honeypot = sanitizeText(req.body?.website, 120);
        const formStartedAt = Number(req.body?.formStartedAt || 0);
        if (honeypot) {
            return res.json({ success: true, message: 'Thank you! Your message has been sent successfully.' });
        }

        if (Number.isFinite(formStartedAt) && formStartedAt > 0) {
            const ageMs = Date.now() - formStartedAt;
            if (ageMs < 2000 || ageMs > 2 * 24 * 60 * 60 * 1000) {
                return res.status(400).json({
                    success: false,
                    message: 'Please try submitting the form again.'
                });
            }
        }

        const name = sanitizeText(req.body?.name, 120);
        const email = sanitizeEmail(req.body?.email);
        const phone = sanitizeText(req.body?.phone, 40);
        const service = sanitizeText(req.body?.service, 120);
        const message = sanitizeMultiline(req.body?.message, 4000);

        if (!name || !email || !message) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in all required fields (name, email, message)'
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address'
            });
        }

        if (phone && !/^[+()\-.\s0-9]{7,20}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid phone number'
            });
        }

        if (message.length < 20) {
            return res.status(400).json({
                success: false,
                message: 'Please share a few more project details (minimum 20 characters).'
            });
        }

        storedRecord = saveMessage({ name, email, phone, service, message });

        if (!process.env.RESEND_API_KEY) {
            console.warn('[contact] RESEND_API_KEY missing. Stored message without outbound email.');
            return res.json({
                success: true,
                stored: true,
                emailed: false,
                queued: true,
                submissionId: storedRecord.id,
                message: 'Thank you. Your message has been saved and our team will review it shortly.'
            });
        }

        const submittedAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
        const safeName = escapeHtml(name);
        const safeEmail = escapeHtml(email);
        const safePhone = escapeHtml(phone);
        const safeService = escapeHtml(service);
        const safeMessage = escapeHtml(message);

        const htmlContent = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #0a0a0a; color: #f5f5f5;">
                <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 1px solid #222;">
                    <h1 style="color: #f5f5f5; margin: 0; font-size: 24px;">New Contact Form Submission</h1>
                    <p style="color: #888; margin-top: 10px;">Teanbris Studio Website</p>
                </div>
                <div style="background: #111; padding: 25px; border-radius: 8px; margin-bottom: 20px;">
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td style="padding: 12px 0; border-bottom: 1px solid #222; color: #888; width: 120px;">Name:</td>
                            <td style="padding: 12px 0; border-bottom: 1px solid #222; color: #f5f5f5; font-weight: 500;">${safeName}</td>
                        </tr>
                        <tr>
                            <td style="padding: 12px 0; border-bottom: 1px solid #222; color: #888;">Email:</td>
                            <td style="padding: 12px 0; border-bottom: 1px solid #222; color: #f5f5f5;">
                                <a href="mailto:${safeEmail}" style="color: #60a5fa; text-decoration: none;">${safeEmail}</a>
                            </td>
                        </tr>
                        ${phone ? `
                        <tr>
                            <td style="padding: 12px 0; border-bottom: 1px solid #222; color: #888;">Phone:</td>
                            <td style="padding: 12px 0; border-bottom: 1px solid #222; color: #f5f5f5;">
                                <a href="tel:${safePhone}" style="color: #60a5fa; text-decoration: none;">${safePhone}</a>
                            </td>
                        </tr>` : ''}
                        ${service ? `
                        <tr>
                            <td style="padding: 12px 0; border-bottom: 1px solid #222; color: #888;">Service:</td>
                            <td style="padding: 12px 0; border-bottom: 1px solid #222; color: #f5f5f5;">${safeService}</td>
                        </tr>` : ''}
                    </table>
                </div>
                <div style="background: #111; padding: 25px; border-radius: 8px; margin-bottom: 20px;">
                    <h3 style="color: #888; margin: 0 0 15px 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Message</h3>
                    <p style="color: #f5f5f5; line-height: 1.8; margin: 0; white-space: pre-wrap;">${safeMessage}</p>
                </div>
                <div style="text-align: center; padding-top: 20px; border-top: 1px solid #222;">
                    <p style="color: #666; font-size: 12px; margin: 0;">Sent from Teanbris Studio Website - ${submittedAt}</p>
                </div>
            </div>
        `;

        const textContent = `
New Contact Form Submission - Teanbris Studio

Name: ${name}
Email: ${email}
${phone ? `Phone: ${phone}` : ''}
${service ? `Service: ${service}` : ''}

Message:
${message}

---
Sent from Teanbris Studio Website
${submittedAt}
        `;

        // Resend accepts any sender local-part on the verified services subdomain.
        const fromEmail = process.env.EMAIL_USER || 'contact@services.teanbrisstudio.in';
        const toAdminEmail = process.env.ADMIN_EMAIL || 'official@teanbrisstudio.in';
        
        await sendResendEmail({
            from: `Teanbris Studio <${fromEmail}>`,
            to: [toAdminEmail],
            replyTo: email,
            subject: `New Contact: ${name} - ${service || 'General Inquiry'}`,
            text: textContent,
            html: htmlContent
        });

        console.log(`[contact] Email sent via Resend to ${toAdminEmail}`);
        try {
            markMessageEmailed(storedRecord.id);
        } catch (recordError) {
            console.warn('[contact] Email sent but local delivery status could not be updated:', recordError.message);
        }

        return res.json({
            success: true,
            stored: true,
            emailed: true,
            submissionId: storedRecord.id,
            message: 'Thank you! Your message has been sent successfully.'
        });
    } catch (error) {
        console.error('[contact] Error sending email:', error.message);
        if (storedRecord) {
            return res.json({
                success: true,
                stored: true,
                emailed: false,
                submissionId: storedRecord.id,
                message: 'Your message was saved. Email notification is temporarily unavailable, but the inquiry is visible in the admin panel.'
            });
        }
        return res.status(500).json({
            success: false,
            message: 'We could not save your message. Please try again.'
        });
    }
});

app.post('/api/registration', rateLimit({ windowMs: 15 * 60 * 1000, max: 20, label: 'registration' }), (req, res) => {
    try {
        const payload = req.body || {};
        const projectName = sanitizeText(payload.projectName, 180);
        const email = sanitizeEmail(payload.email);
        const phone = sanitizeText(payload.phone, 40);

        if (!projectName || !email || !phone) {
            return res.status(400).json({ success: false, message: 'Missing required fields' });
        }

        const registrations = readJsonArray(files.registrations);
        const record = {
            id: Date.now().toString(),
            ...payload,
            projectName,
            email,
            phone,
            type: sanitizeText(payload.type, 40) || 'user',
            registeredAt: payload.registeredAt || new Date().toISOString()
        };

        registrations.unshift(record);
        writeJsonArray(files.registrations, registrations.slice(0, 500));

        console.log(`[registration] New ${record.type} registration: ${record.email}`);
        return res.json({ success: true, message: 'Registration successful' });
    } catch (error) {
        console.error('[registration] Error:', error.message);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============================================
// HTML Routes
// ============================================
app.get('/', (req, res) => res.sendFile(path.join(staticRoot, 'index.html')));
app.get('/login', (req, res) => res.redirect('/auth'));
app.get('/auth', (req, res) => res.sendFile(path.join(staticRoot, 'auth.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(staticRoot, 'admin.html')));
app.get('/admin-setup', (req, res) => res.sendFile(path.join(staticRoot, 'admin-setup.html')));
app.get('/reset-password', (req, res) => res.sendFile(path.join(staticRoot, 'reset-password.html')));
app.get('/thank-you', (req, res) => res.sendFile(path.join(staticRoot, 'thank-you.html')));
app.get('/projects', (req, res) => res.sendFile(path.join(staticRoot, 'projects.html')));
app.get('/robots.txt', (req, res) => res.sendFile(path.join(staticRoot, 'robots.txt')));
app.get('/sitemap.xml', (req, res) => res.sendFile(path.join(staticRoot, 'sitemap.xml')));
app.get('/manifest.json', (req, res) => res.sendFile(path.join(staticRoot, 'manifest.json')));

const seoPages = {
    '/about': 'about.html',
    '/arfat-ansari': 'arfat-ansari.html',
    '/services': 'services.html',
    '/ai-data-services': 'ai-data-services.html',
    '/speech-data-collection': 'speech-data-collection.html',
    '/image-video-annotation': 'image-video-annotation.html',
    '/human-evaluation-rlhf': 'human-evaluation-rlhf.html',
    '/ai-data-quality-assurance': 'ai-data-quality-assurance.html',
    '/process': 'process.html',
    '/philosophy': 'philosophy.html',
    '/contact': 'contact.html',
    '/privacy': 'privacy.html',
    '/terms': 'terms.html'
};

Object.entries(seoPages).forEach(([route, file]) => {
    app.get(route, (req, res) => res.sendFile(path.join(staticRoot, file)));
});

// Canonical account flow plus backwards-compatible vendor aliases.
app.get('/portal', (req, res) => res.sendFile(path.join(staticRoot, 'portal.html')));
app.get('/project-agreement', (req, res) => res.sendFile(path.join(staticRoot, 'project-agreement.html')));
app.get('/invoice', (req, res) => res.sendFile(path.join(staticRoot, 'invoice.html')));
app.get(['/dashboard', '/account'], (req, res) => res.redirect('/portal'));
app.get(['/vendor', '/vendor-login'], (req, res) => res.redirect('/auth'));
app.get('/vendor-dashboard', (req, res) => res.redirect('/portal'));
app.get('/vendor-projects', (req, res) => res.redirect('/account/dashboard/projects'));
app.get('/vendor-my-projects', (req, res) => res.redirect('/account/dashboard/my-projects'));
app.get('/vendor-submit-work', (req, res) => res.redirect('/account/dashboard/submit-work'));
app.get('/vendor-messages', (req, res) => res.redirect('/account/dashboard/messages'));
app.get('/vendor-profile', (req, res) => res.redirect('/account/dashboard/profile'));

// Account / Dashboard routes — explicit serving to prevent catch-all redirect
app.get('/account/dashboard', (req, res) => res.sendFile(path.join(staticRoot, 'account', 'dashboard', 'index.html')));
app.get('/account/dashboard/', (req, res) => res.sendFile(path.join(staticRoot, 'account', 'dashboard', 'index.html')));
app.get('/account/dashboard/:page.html', (req, res) => {
    const page = req.params.page;
    const filePath = path.join(staticRoot, 'account', 'dashboard', `${page}.html`);
    res.sendFile(filePath, (err) => {
        if (err) res.status(404).sendFile(path.join(staticRoot, 'account', 'dashboard', 'index.html'));
    });
});

app.get('/account/dashboard/:page', (req, res) => {
    const page = req.params.page;
    if (!/^[a-z0-9-]+$/i.test(page)) return res.redirect('/account/dashboard');
    const filePath = path.join(staticRoot, 'account', 'dashboard', `${page}.html`);
    return res.sendFile(filePath, (err) => {
        if (err) res.status(404).sendFile(path.join(staticRoot, 'account', 'dashboard', 'index.html'));
    });
});

app.get('/:page.html', (req, res) => {
    const page = req.params.page;
    const filePath = path.join(staticRoot, `${page}.html`);
    res.sendFile(filePath, (err) => {
        if (err) {
            res.status(404).sendFile(path.join(staticRoot, '404.html'));
        }
    });
});

app.get('*', (req, res) => {
    res.status(404).sendFile(path.join(staticRoot, '404.html'));
});

// ============================================
// Start Server
// ============================================
function getNetworkAddress() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const networkInterface of interfaces[name]) {
            if (networkInterface.family === 'IPv4' && !networkInterface.internal) {
                return networkInterface.address;
            }
        }
    }
    return '127.0.0.1';
}

app.listen(PORT, '0.0.0.0', () => {
    const networkIP = getNetworkAddress();
    console.log('------------------------------------------------');
    console.log('[server] Teanbris Studio API is running');
    console.log(`[server] Static root: ${staticRoot}`);
    console.log(`[server] Local:   http://localhost:${PORT}/`);
    console.log(`[server] Network: http://${networkIP}:${PORT}/`);
    console.log('------------------------------------------------');
});
