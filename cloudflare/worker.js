/**
 * Teanbris Studio — Zero-Cost Production Edge Backend (Cloudflare Worker)
 *
 * Runs 100% free on Cloudflare Workers (100k req/day) + Firebase Spark Free Tier:
 *   - GET  /api/health                    -> live edge health check
 *   - POST /api/contact                   -> validates, saves to Firestore REST, emails via Resend
 *   - GET  /api/vendor-ops/me             -> caller profile + masked payout summary + wallets
 *   - POST /api/vendor-ops/payout-profile -> validates, masks & saves payoutProfiles/{uid}
 *   - POST /api/vendor-ops/vendor/apply   -> validates & saves vendorApplications/{uid}
 *   - POST /api/vendor-ops/consents       -> writes immutable consent record
 *
 * Secrets (encrypted Worker bindings — NEVER commit values):
 *   RESEND_API_KEY
 *
 * Vars:
 *   FIREBASE_PROJECT_ID   ("teanbris-studio")
 *   FIREBASE_WEB_API_KEY  (public Firebase web API key for Auth token verification)
 *   EMAIL_USER            ("contact@services.teanbrisstudio.in")
 *   ADMIN_EMAIL           ("official@teanbrisstudio.in")
 */

const ALLOWED_ORIGINS = [
  /^https:\/\/([a-z0-9-]+\.)?teanbrisstudio\.in$/i,
  /^https:\/\/([a-z0-9-]+\.)?teanbris\.pages\.dev$/i,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i
];

const ALLOWED_CURRENCIES = new Set(['INR', 'USD', 'EUR', 'GBP', 'SGD', 'AED']);

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowed = ALLOWED_ORIGINS.some((re) => re.test(origin)) ? origin : 'https://teanbrisstudio.in';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept',
    'Vary': 'Origin'
  };
}

function jsonResponse(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(request)
    }
  });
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

function maskAccountNumber(accountNumber) {
  const cleaned = String(accountNumber || '').replace(/\s+/g, '');
  if (!cleaned) return '';
  if (cleaned.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(8, cleaned.length - 4))}${cleaned.slice(-4)}`;
}

// Convert JS object -> Firestore REST fields
function toFsValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFsValue) } };
  if (typeof v === 'object') {
    const fields = {};
    for (const [k, val] of Object.entries(v)) fields[k] = toFsValue(val);
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

function fromFsValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromFsValue);
  if ('mapValue' in v) return fromFsFields(v.mapValue.fields || {});
  return null;
}

function fromFsFields(fields = {}) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) out[k] = fromFsValue(v);
  return out;
}

async function verifyFirebaseUser(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]) throw Object.assign(new Error('Authentication required.'), { status: 401 });
  const idToken = match[1].trim();
  const apiKey = env.FIREBASE_WEB_API_KEY;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken })
  });
  if (!res.ok) throw Object.assign(new Error('Invalid or expired session token.'), { status: 401 });
  const data = await res.json();
  const user = data.users && data.users[0];
  if (!user || !user.localId) throw Object.assign(new Error('Invalid session user.'), { status: 401 });
  return { uid: user.localId, email: String(user.email || '').toLowerCase(), name: user.displayName || '', idToken };
}

async function fsGetDoc(env, path, idToken) {
  const base = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const headers = idToken ? { Authorization: `Bearer ${idToken}` } : {};
  const res = await fetch(`${base}/${path}`, { headers });
  if (res.status === 404) return null;
  if (!res.ok) return null;
  const doc = await res.json();
  return fromFsFields(doc.fields || {});
}

async function fsPatchDoc(env, path, data, idToken) {
  const base = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const keys = Object.keys(data);
  const mask = keys.map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const fields = {};
  for (const [k, v] of Object.entries(data)) fields[k] = toFsValue(v);
  const res = await fetch(`${base}/${path}?${mask}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ fields })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw Object.assign(new Error(`Firestore write rejected (${res.status}). ${errText.slice(0, 140)}`), { status: res.status === 403 ? 403 : 400 });
  }
  return res.json();
}

async function handleContact(request, env) {
  if (request.method !== 'POST') {
    return jsonResponse(request, { success: false, message: 'Method not allowed.' }, 405);
  }
  let body;
  try { body = await request.json(); } catch (_) {
    return jsonResponse(request, { success: false, message: 'Invalid JSON request.' }, 400);
  }

  const honeypot = cleanText(body?.website || body?._honey, 120);
  if (honeypot) return jsonResponse(request, { success: true, message: 'Message received.' });

  const formStartedAt = Number(body?.formStartedAt || 0);
  if (Number.isFinite(formStartedAt) && formStartedAt > 0) {
    const ageMs = Date.now() - formStartedAt;
    if (ageMs < 1500 || ageMs > 2 * 24 * 60 * 60 * 1000) {
      return jsonResponse(request, { success: false, message: 'Please try submitting the form again.' }, 400);
    }
  }

  const name = cleanText(body?.name, 120);
  const email = cleanText(body?.email, 180).toLowerCase();
  const phone = cleanText(body?.phone, 40);
  const service = cleanText(body?.service, 120) || 'General Inquiry';
  const message = cleanText(body?.message, 2000);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!name || !emailRegex.test(email) || message.length < 20) {
    return jsonResponse(request, {
      success: false,
      message: 'Please provide your name, a valid email, and at least 20 characters of project detail.'
    }, 400);
  }

  // 1. Store directly in Firestore (respects public create rule in firestore.rules)
  let stored = false;
  let submissionId = null;
  try {
    const base = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/contact-submissions`;
    const fields = {
      name: toFsValue(name),
      email: toFsValue(email),
      phone: toFsValue(phone),
      service: toFsValue(service),
      message: toFsValue(message),
      submittedAt: toFsValue(new Date()),
      source: toFsValue('website-contact-form'),
      status: toFsValue('new'),
      deliveryStatus: toFsValue('stored')
    };
    const fsRes = await fetch(base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields })
    });
    if (fsRes.ok) {
      const created = await fsRes.json();
      stored = true;
      submissionId = String(created.name || '').split('/').pop() || null;
    }
  } catch (_) {}

  // 2. Send email via Resend
  let emailed = false;
  if (env.RESEND_API_KEY) {
    try {
      const fromEmail = env.EMAIL_USER || 'contact@services.teanbrisstudio.in';
      const toEmail = env.ADMIN_EMAIL || 'official@teanbrisstudio.in';
      const safeMsg = escapeHtml(message).replace(/\n/g, '<br>');
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: `Teanbris Studio <${fromEmail}>`,
          to: [toEmail],
          reply_to: email,
          subject: `New Contact: ${name} — ${service}`,
          html: `<div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;padding:28px;color:#111"><h1 style="font-size:22px">New website enquiry</h1><p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Phone:</strong> ${escapeHtml(phone || 'Not provided')}</p><p><strong>Service:</strong> ${escapeHtml(service)}</p><hr><p style="line-height:1.65">${safeMsg}</p></div>`
        })
      });
      emailed = r.ok;
    } catch (_) {}
  }

  if (!stored && !emailed) {
    return jsonResponse(request, {
      success: false,
      stored: false,
      emailed: false,
      message: 'We could not process your message right now. Please email official@teanbrisstudio.in.'
    }, 503);
  }

  return jsonResponse(request, {
    success: true,
    stored,
    emailed,
    submissionId,
    message: emailed
      ? 'Your message has been sent. We will get back to you shortly.'
      : 'Your message has been saved. Our team will review it shortly.'
  });
}

async function handleVendorOps(request, env, route) {
  let caller;
  try {
    caller = await verifyFirebaseUser(request, env);
  } catch (err) {
    return jsonResponse(request, { ok: false, error: err.message }, err.status || 401);
  }

  try {
    if (request.method === 'GET' && route === '/me') {
      const [profile, payout] = await Promise.all([
        fsGetDoc(env, `users/${caller.uid}`, caller.idToken),
        fsGetDoc(env, `payoutProfiles/${caller.uid}`, caller.idToken)
      ]);
      const payoutSummary = payout ? {
        accountHolderName: payout.accountHolderName || '',
        maskedAccount: maskAccountNumber(payout.accountNumber || ''),
        accountLast4: payout.accountLast4 || '',
        ifscOrSwift: payout.ifscOrSwift || '',
        branchName: payout.branchName || '',
        currency: payout.currency || 'INR'
      } : null;
      return jsonResponse(request, {
        ok: true,
        profile: profile || { uid: caller.uid, email: caller.email, name: caller.name, role: 'individual', vendorStatus: 'none' },
        payoutProfile: payoutSummary,
        wallets: []
      });
    }

    if (request.method === 'POST' && route === '/payout-profile') {
      const raw = await request.json();
      const accountHolderName = cleanText(raw.accountHolderName, 120);
      const accountNumber = String(raw.accountNumber || '').replace(/\s+/g, '').slice(0, 34);
      const ifscOrSwift = String(raw.ifscOrSwift || '').trim().toUpperCase().slice(0, 20);
      const branchName = cleanText(raw.branchName, 120);
      const mobileNumber = cleanText(raw.mobileNumber, 24);
      const currency = String(raw.currency || 'INR').trim().toUpperCase();
      if (accountHolderName.length < 2) throw new Error('Account holder name is required.');
      if (!/^[A-Za-z0-9]{6,34}$/.test(accountNumber)) throw new Error('Account number / IBAN must be 6–34 alphanumeric characters.');
      if (!/^[A-Z0-9]{8,20}$/.test(ifscOrSwift)) throw new Error('Valid IFSC or SWIFT/BIC code is required.');
      if (!ALLOWED_CURRENCIES.has(currency)) throw new Error('Unsupported payout currency.');

      await fsPatchDoc(env, `payoutProfiles/${caller.uid}`, {
        accountHolderName,
        accountNumber,
        accountLast4: accountNumber.slice(-4),
        ifscOrSwift,
        branchName,
        payoutMethod: 'Bank Transfer',
        taxId: '',
        mobileNumber,
        currency,
        updatedAt: new Date()
      }, caller.idToken);

      return jsonResponse(request, {
        ok: true,
        payoutProfile: {
          accountHolderName,
          maskedAccount: maskAccountNumber(accountNumber),
          accountLast4: accountNumber.slice(-4),
          ifscOrSwift,
          branchName,
          currency
        }
      });
    }

    if (request.method === 'POST' && route === '/vendor/apply') {
      const raw = await request.json();
      const companyName = cleanText(raw.companyName, 140);
      if (companyName.length < 2) throw new Error('Organization or team name is required.');
      if (!raw.msaSigned) throw new Error('Master Service Agreement acknowledgement is required.');
      await fsPatchDoc(env, `vendorApplications/${caller.uid}`, {
        uid: caller.uid,
        email: caller.email,
        companyName,
        entityType: ['individual', 'vendor_team', 'company'].includes(raw.entityType) ? raw.entityType : 'vendor_team',
        teamSize: Math.max(1, Math.min(10000, Math.floor(Number(raw.teamSize) || 1))),
        languages: String(raw.languages || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 30),
        capabilities: String(raw.capabilities || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20),
        msaSigned: true,
        msaVersion: '2026.1',
        status: 'pending',
        updatedAt: new Date()
      }, caller.idToken);
      return jsonResponse(request, { ok: true, status: 'pending' });
    }

    if (request.method === 'POST' && route === '/consents') {
      const raw = await request.json();
      const acceptedName = cleanText(raw.acceptedName, 140);
      if (!acceptedName) throw new Error('Accepted legal name is required.');
      const base = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/consents`;
      const fields = {
        userId: toFsValue(caller.uid),
        email: toFsValue(caller.email),
        projectId: toFsValue(cleanText(raw.projectId, 80)),
        documentType: toFsValue(cleanText(raw.documentType || 'NDA', 40)),
        documentVersion: toFsValue(cleanText(raw.documentVersion || '2026.1', 24)),
        acceptedName: toFsValue(acceptedName),
        acceptedAt: toFsValue(new Date())
      };
      const res = await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${caller.idToken}` },
        body: JSON.stringify({ fields })
      });
      if (!res.ok) throw new Error('Could not save consent record.');
      return jsonResponse(request, { ok: true });
    }

    return jsonResponse(request, {
      ok: false,
      error: 'This privileged server action requires Cloudflare D1 admin setup or Firebase Blaze.'
    }, 501);
  } catch (err) {
    return jsonResponse(request, { ok: false, error: err.message || 'Request failed.' }, err.status || 400);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (url.pathname === '/api/health') {
      return jsonResponse(request, {
        status: 'ok',
        service: 'teanbris-studio',
        runtime: 'cloudflare-worker',
        timestamp: new Date().toISOString(),
        contactPersistence: 'firestore-rest',
        emailConfigured: Boolean(env.RESEND_API_KEY),
        storage: 'r2-pending-enable'
      });
    }

    if (url.pathname === '/api/contact') {
      return handleContact(request, env);
    }

    if (url.pathname === '/api/vendor-ops' || url.pathname.startsWith('/api/vendor-ops/')) {
      const route = url.pathname.replace(/^\/api\/vendor-ops(?=\/|$)/, '') || '/';
      return handleVendorOps(request, env, route);
    }

    return fetch(request);
  }
};
