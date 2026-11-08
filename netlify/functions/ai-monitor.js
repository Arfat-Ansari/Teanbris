/* ============================================
   TEANBRIS STUDIO — AI Site Health Monitor
   Netlify Serverless Function
   Model: Google Gemma 4 31B IT via NVIDIA Cloud
   ============================================ */

const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const NVIDIA_MODEL = 'google/gemma-4-31b-it';
const { getApps, initializeApp, cert, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const crypto = require('crypto');

const ADMIN_EMAILS = new Set([
    'official@teanbrisstudio.in',
    'arfatansari039@gmail.com',
    'teanbrisstudio@gmail.com',
    'contact@teanbrisstudio.in'
]);
const ALLOWED_ORIGINS = new Set([
    'https://teanbrisstudio.in',
    'https://www.teanbrisstudio.in',
    'https://services.teanbrisstudio.in',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
]);

const SITE_BASE = 'https://teanbrisstudio.in';
const SITE_PAGES = [
    '/', '/about', '/services', '/ai-data-services',
    '/process', '/philosophy', '/contact',
    '/projects'
];

function corsHeaders(origin) {
    const headers = {
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Monitor-Secret',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Content-Type': 'application/json',
        'Vary': 'Origin'
    };
    if (ALLOWED_ORIGINS.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
    return headers;
}

function getFirebaseAdmin() {
    if (getApps().length) return getApps()[0];
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (serviceAccountJson) {
        return initializeApp({ credential: cert(JSON.parse(serviceAccountJson)) });
    } else {
        return initializeApp({ credential: applicationDefault() });
    }
}

function safeSecretMatch(provided, expected) {
    if (!provided || !expected) return false;
    const left = Buffer.from(String(provided));
    const right = Buffer.from(String(expected));
    return left.length === right.length && crypto.timingSafeEqual(left, right);
}

async function authorize(event) {
    if (safeSecretMatch(event.headers['x-monitor-secret'], process.env.MONITOR_SECRET)) {
        return { type: 'scheduled' };
    }
    const authorization = String(event.headers.authorization || event.headers.Authorization || '');
    if (!authorization.toLowerCase().startsWith('bearer ')) return null;
    getFirebaseAdmin();
    const decoded = await getAuth().verifyIdToken(authorization.slice(7).trim(), true);
    const email = String(decoded.email || '').toLowerCase();
    return ADMIN_EMAILS.has(email) ? { type: 'admin', uid: decoded.uid, email } : null;
}

// ============================================
// Call NVIDIA Gemma 4 API
// ============================================
async function callGemmaAI(prompt) {
    const apiKey = process.env.NVIDIA_API_KEY;
    if (!apiKey) {
        throw new Error('NVIDIA_API_KEY environment variable not set');
    }

    const response = await fetch(NVIDIA_API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            model: NVIDIA_MODEL,
            messages: [
                {
                    role: 'system',
                    content: 'You are an AI website health monitor for Teanbris Studio (https://teanbrisstudio.in), a data collection and annotation platform. You analyze health data and respond ONLY with valid JSON — no markdown, no code fences, no explanation outside the JSON.'
                },
                { role: 'user', content: prompt }
            ],
            max_tokens: 4096,
            temperature: 0.2,
            top_p: 0.9,
            stream: false
        })
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`NVIDIA API error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '{"error":"No response from AI"}';
}

// ============================================
// Parse AI response (may contain markdown fences)
// ============================================
function parseAIResponse(raw) {
    try {
        // Try direct parse
        return JSON.parse(raw);
    } catch {
        // Extract JSON from markdown code fences
        const jsonMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (jsonMatch) {
            try { return JSON.parse(jsonMatch[1].trim()); } catch {}
        }
        // Extract any JSON object
        const objMatch = raw.match(/\{[\s\S]*\}/);
        if (objMatch) {
            try { return JSON.parse(objMatch[0]); } catch {}
        }
        return { raw: raw.slice(0, 2000), parseError: true };
    }
}

// ============================================
// Write report with the Admin SDK so public Firestore writes stay disabled.
// ============================================
async function writeToFirestore(data) {
    try {
        getFirebaseAdmin();
        await getFirestore().collection('ai-health-reports').add(data);
        return true;
    } catch (err) {
        console.warn('[AI Monitor] Firestore write failed:', err.message);
        return false;
    }
}

// ============================================
// ACTION: Analyze health logs from admin
// ============================================
async function handleAnalyzeLogs(healthData) {
    const prompt = `Analyze these health monitoring logs from Teanbris Studio and provide a structured diagnosis.
Do not mention specific project titles, content names, or user-submitted labels. Refer only to generic pages, routes, or modules.

LOGS:
${JSON.stringify(healthData, null, 2)}

Respond with this exact JSON structure:
{
  "severity": "critical" or "warning" or "info" or "healthy",
  "summary": "One-line overall status",
  "issues": [
    {
      "title": "Issue title",
      "description": "What is happening",
      "severity": "critical" or "warning" or "info",
      "affectedPage": "page path",
      "recommendation": "How to fix it"
    }
  ],
  "userImpact": "How users are affected",
  "overallScore": 85,
  "recommendations": ["actionable fix 1", "actionable fix 2"],
  "patternsDetected": ["pattern 1", "pattern 2"]
}`;

    const raw = await callGemmaAI(prompt);
    const parsed = parseAIResponse(raw);

    const stored = await writeToFirestore({
        type: 'log-analysis',
        severity: parsed.severity || 'info',
        summary: parsed.summary || 'Analysis complete',
        analysis: JSON.stringify(parsed),
        timestamp: new Date().toISOString(),
        source: 'admin-request'
    });

    return { report: parsed, stored };
}

// ============================================
// ACTION: Analyze real-time user issue
// ============================================
async function handleUserIssue(issueData, pageUrl) {
    const prompt = `A user on Teanbris Studio just encountered this issue on page "${pageUrl}".
Do not mention specific project titles, content names, or user-submitted labels. Refer only to generic pages, routes, or modules.

ISSUE DATA:
${JSON.stringify(issueData, null, 2)}

Analyze the issue and respond with this exact JSON:
{
  "severity": "critical" or "warning" or "info",
  "issueType": "js-error" or "network" or "ui" or "performance" or "form" or "navigation",
  "summary": "One-line description of what happened",
  "rootCause": "Most likely root cause",
  "userImpact": "How this affects the user right now",
  "fix": "Specific recommendation to fix this",
  "isRecurring": false,
  "priority": "high" or "medium" or "low"
}`;

    const raw = await callGemmaAI(prompt);
    const parsed = parseAIResponse(raw);

    const stored = await writeToFirestore({
        type: 'user-issue',
        severity: parsed.severity || 'warning',
        summary: parsed.summary || 'User issue detected',
        analysis: JSON.stringify(parsed),
        timestamp: new Date().toISOString(),
        pageUrl: pageUrl || 'unknown',
        source: 'realtime-watchdog'
    });

    return { report: parsed, stored };
}

// ============================================
// ACTION: Full site health check (scheduled)
// ============================================
async function handleSiteCheck() {
    const results = [];

    for (const page of SITE_PAGES) {
        const url = `${SITE_BASE}${page}`;
        try {
            const start = Date.now();
            const res = await fetch(url, {
                headers: { 'User-Agent': 'TeanbrisAI-HealthBot/1.0' },
                redirect: 'follow'
            });
            const elapsed = Date.now() - start;
            const contentType = res.headers.get('content-type') || '';
            const contentLength = parseInt(res.headers.get('content-length') || '0', 10);

            results.push({
                page,
                status: res.status,
                responseTime: elapsed,
                contentType,
                contentLength,
                ok: res.ok,
                redirected: res.redirected
            });
        } catch (err) {
            results.push({
                page,
                status: 0,
                responseTime: -1,
                error: err.message,
                ok: false
            });
        }
    }

    const avgResponseTime = Math.round(
        results.reduce((sum, r) => sum + Math.max(r.responseTime, 0), 0) / results.length
    );
    const failedPages = results.filter(r => !r.ok);

    const prompt = `You are the AI health monitor for Teanbris Studio. Here are the results of a scheduled site-wide health check.
Do not mention specific project titles, content names, or user-submitted labels. Refer only to generic pages, routes, or modules.

RESULTS:
${JSON.stringify(results, null, 2)}

Summary:
- Pages checked: ${results.length}
- Pages failed: ${failedPages.length}
- Average response time: ${avgResponseTime}ms

Analyze the results and respond with this exact JSON:
{
  "severity": "critical" or "warning" or "info" or "healthy",
  "summary": "One-line overall status",
  "overallScore": 95,
  "pagesChecked": ${results.length},
  "pagesFailed": ${failedPages.length},
  "avgResponseTime": ${avgResponseTime},
  "issues": [
    {
      "page": "/path",
      "problem": "description",
      "severity": "critical" or "warning" or "info"
    }
  ],
  "performance": {
    "fastest": {"page": "/", "time": 100},
    "slowest": {"page": "/services", "time": 2000},
    "recommendation": "..."
  },
  "recommendations": ["tip 1", "tip 2"]
}`;

    const raw = await callGemmaAI(prompt);
    const parsed = parseAIResponse(raw);

    const stored = await writeToFirestore({
        type: 'scheduled-check',
        severity: parsed.severity || 'info',
        summary: parsed.summary || `Checked ${results.length} pages`,
        analysis: JSON.stringify(parsed),
        timestamp: new Date().toISOString(),
        pagesChecked: results.length,
        pagesFailed: failedPages.length,
        avgResponseTime,
        source: 'scheduled-cron'
    });

    return { report: parsed, stored };
}

// ============================================
// Main Handler
// ============================================
exports.handler = async (event) => {
    const origin = event.headers.origin || event.headers.Origin || '';
    const headers = corsHeaders(origin);
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return { statusCode: 403, headers, body: JSON.stringify({ error: 'Origin not allowed' }) };
    }
    // CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        if (!event.body || Buffer.byteLength(event.body, 'utf8') > 100 * 1024) {
            return { statusCode: 413, headers, body: JSON.stringify({ error: 'Request is too large' }) };
        }
        const identity = await authorize(event);
        if (!identity) {
            return { statusCode: 401, headers, body: JSON.stringify({ error: 'Admin authentication required' }) };
        }
        const body = JSON.parse(event.body || '{}');
        const { action, healthData, pageUrl } = body;

        let result;

        switch (action) {
            case 'analyze-logs':
                if (!healthData || !Array.isArray(healthData) || healthData.length === 0) {
                    return {
                        statusCode: 400,
                        headers,
                        body: JSON.stringify({ error: 'healthData array required' })
                    };
                }
                result = await handleAnalyzeLogs(healthData);
                break;

            case 'analyze-user-issue':
                if (!healthData) {
                    return {
                        statusCode: 400,
                        headers,
                        body: JSON.stringify({ error: 'healthData required' })
                    };
                }
                result = await handleUserIssue(healthData, pageUrl);
                break;

            case 'site-check':
                result = await handleSiteCheck();
                break;

            default:
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ error: 'Invalid action. Use: analyze-logs, analyze-user-issue, or site-check' })
                };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                action,
                report: result.report,
                stored: result.stored,
                timestamp: new Date().toISOString()
            })
        };
    } catch (error) {
        console.error('[AI Monitor] Error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message || 'AI analysis failed'
            })
        };
    }
};
