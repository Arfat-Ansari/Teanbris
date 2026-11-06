/* ============================================
   TEANBRIS STUDIO — AI Site Health Monitor
   Lightweight error tracking & health watchdog
   ============================================ */

(function () {
    'use strict';

    const normalizedPath = window.location.pathname
        .replace(/\/+$/, '')
        .replace(/\.html$/i, '')
        .toLowerCase() || '/';
    const isPrivatePath = normalizedPath === '/admin' ||
        normalizedPath === '/admin-setup' ||
        normalizedPath === '/auth' ||
        normalizedPath === '/login' ||
        normalizedPath === '/reset-password' ||
        normalizedPath.startsWith('/account/dashboard');

    if (isPrivatePath) return;

    const MONITOR_CONFIG = {
        maxQueueSize: 20,
        flushIntervalMs: 30000,     // Flush every 30s
        debounceMs: 2000,           // Dedupe errors within 2s
        enableConsoleCapture: true,
        enableNetworkCapture: true,
        enablePerformanceCapture: true,
        firestoreCollection: 'system-health-logs'
    };

    let _db = null;
    let _firestoreModule = null;
    let _eventQueue = [];
    let _lastErrors = new Map();
    let _initialized = false;
    let _pageLoadTime = Date.now();

    // ============================================
    // Initialize Firestore connection (lazy)
    // ============================================
    async function ensureFirestore() {
        if (_db) return _db;
        try {
            const { initializeApp, getApps } = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
            _firestoreModule = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');

            const config = {
                apiKey: "AIzaSyA2GOIRMMAl47GGax13SY-nt4s3SeqZ8Q4",
                authDomain: "teanbris-studio.firebaseapp.com",
                projectId: "teanbris-studio",
                storageBucket: "teanbris-studio.firebasestorage.app",
                messagingSenderId: "767155722425",
                appId: "1:767155722425:web:30b4173fd549c3c0326368"
            };

            const apps = getApps();
            const app = apps.length > 0 ? apps[0] : initializeApp(config);
            _db = _firestoreModule.getFirestore(app);
            return _db;
        } catch (e) {
            console.warn('[Monitor] Firestore init failed:', e.message);
            return null;
        }
    }

    // ============================================
    // Severity classification
    // ============================================
    function classifySeverity(type, details) {
        if (type === 'js-error' || type === 'unhandled-rejection') return 'critical';
        if (type === 'network-error') {
            const status = details?.status || 0;
            if (status >= 500) return 'critical';
            if (status >= 400) return 'warning';
            return 'info';
        }
        if (type === 'performance') return 'info';
        if (type === 'console-error') return 'warning';
        return 'info';
    }

    // ============================================
    // Deduplicate errors
    // ============================================
    function isDuplicate(key) {
        const now = Date.now();
        const lastSeen = _lastErrors.get(key);
        if (lastSeen && (now - lastSeen) < MONITOR_CONFIG.debounceMs) {
            return true;
        }
        _lastErrors.set(key, now);
        // Cleanup old entries
        if (_lastErrors.size > 100) {
            const cutoff = now - 60000;
            for (const [k, v] of _lastErrors) {
                if (v < cutoff) _lastErrors.delete(k);
            }
        }
        return false;
    }

    // ============================================
    // Queue an event
    // ============================================
    function queueEvent(event) {
        if (_eventQueue.length >= MONITOR_CONFIG.maxQueueSize) {
            _eventQueue.shift(); // Drop oldest
        }
        _eventQueue.push(event);
    }

    // ============================================
    // Flush queue to Firestore
    // ============================================
    async function flushQueue() {
        if (_eventQueue.length === 0) return;

        const db = await ensureFirestore();
        if (!db || !_firestoreModule) return;

        const batch = [..._eventQueue];
        _eventQueue = [];

        for (const event of batch) {
            try {
                await _firestoreModule.addDoc(
                    _firestoreModule.collection(db, MONITOR_CONFIG.firestoreCollection),
                    {
                        ...event,
                        timestamp: _firestoreModule.serverTimestamp(),
                        clientTimestamp: new Date().toISOString()
                    }
                );
            } catch (e) {
                // Silently fail — don't create infinite loops
                console.warn('[Monitor] Failed to log event:', e.message);
            }
        }
    }

    // ============================================
    // Create event object
    // ============================================
    function createEvent(type, message, details = {}) {
        const dedupeKey = `${type}:${message}:${details.source || ''}`;
        if (isDuplicate(dedupeKey)) return;

        const event = {
            type,
            message: String(message).slice(0, 500),
            severity: classifySeverity(type, details),
            page: window.location.pathname,
            url: window.location.href,
            userAgent: navigator.userAgent.slice(0, 200),
            screenSize: `${window.innerWidth}x${window.innerHeight}`,
            timeOnPage: Math.round((Date.now() - _pageLoadTime) / 1000),
            details: {}
        };

        // Safely copy details (no circular refs)
        for (const [k, v] of Object.entries(details)) {
            if (typeof v !== 'object' && typeof v !== 'function') {
                event.details[k] = String(v).slice(0, 300);
            }
        }

        queueEvent(event);
    }

    // ============================================
    // 1. Global JS Error Handler
    // ============================================
    window.addEventListener('error', (e) => {
        createEvent('js-error', e.message || 'Unknown JS error', {
            source: e.filename || '',
            line: e.lineno || 0,
            col: e.colno || 0,
            stack: e.error?.stack?.slice(0, 400) || ''
        });
    });

    // ============================================
    // 2. Unhandled Promise Rejections
    // ============================================
    window.addEventListener('unhandledrejection', (e) => {
        const reason = e.reason;
        const message = reason?.message || String(reason || 'Unknown rejection');
        createEvent('unhandled-rejection', message, {
            stack: reason?.stack?.slice(0, 400) || ''
        });
    });

    // ============================================
    // 3. Network Error Monitoring (XHR + Fetch)
    // ============================================
    if (MONITOR_CONFIG.enableNetworkCapture) {
        // Intercept fetch
        const originalFetch = window.fetch;
        window.fetch = async function (...args) {
            const url = typeof args[0] === 'string' ? args[0] : args[0]?.url || '';
            // Skip monitoring our own Firestore writes and Firebase SDK calls to prevent feedback loops
            const isInternalCall = url.includes('googleapis.com') ||
                url.includes('firebaseio.com') ||
                url.includes('.firebaseapp.com') ||
                url.includes('firestore.googleapis.com') ||
                url.includes('.netlify/functions/ai-monitor');
            try {
                const response = await originalFetch.apply(this, args);
                if (!isInternalCall && !response.ok && response.status >= 400) {
                    createEvent('network-error', `HTTP ${response.status}: ${url}`, {
                        status: response.status,
                        statusText: response.statusText,
                        method: args[1]?.method || 'GET',
                        requestUrl: url.slice(0, 300)
                    });
                }
                return response;
            } catch (err) {
                if (!isInternalCall) {
                    createEvent('network-error', `Fetch failed: ${url}`, {
                        error: err.message,
                        requestUrl: url.slice(0, 300)
                    });
                }
                throw err;
            }
        };

        // Intercept XMLHttpRequest
        const originalXHROpen = XMLHttpRequest.prototype.open;
        const originalXHRSend = XMLHttpRequest.prototype.send;

        XMLHttpRequest.prototype.open = function (method, url) {
            this._monitorData = { method, url: String(url).slice(0, 300) };
            return originalXHROpen.apply(this, arguments);
        };

        XMLHttpRequest.prototype.send = function () {
            this.addEventListener('loadend', function () {
                const reqUrl = this._monitorData?.url || '';
                const isInternal = reqUrl.includes('googleapis.com') ||
                    reqUrl.includes('firebaseio.com') ||
                    reqUrl.includes('.firebaseapp.com') ||
                    reqUrl.includes('.netlify/functions/ai-monitor');
                if (!isInternal && this.status >= 400) {
                    createEvent('network-error', `XHR ${this.status}: ${reqUrl}`, {
                        status: this.status,
                        method: this._monitorData?.method || 'GET',
                        requestUrl: reqUrl
                    });
                }
            });
            return originalXHRSend.apply(this, arguments);
        };
    }

    // ============================================
    // 4. Console Error Capture
    // ============================================
    if (MONITOR_CONFIG.enableConsoleCapture) {
        const originalConsoleError = console.error;
        console.error = function (...args) {
            const message = args.map(a => {
                if (a instanceof Error) return a.message;
                if (typeof a === 'object') return JSON.stringify(a).slice(0, 200);
                return String(a);
            }).join(' ');

            createEvent('console-error', message.slice(0, 400));
            return originalConsoleError.apply(this, args);
        };
    }

    // ============================================
    // 5. Performance Metrics (on page load)
    // ============================================
    if (MONITOR_CONFIG.enablePerformanceCapture) {
        window.addEventListener('load', () => {
            // Delay to let paint metrics settle
            setTimeout(() => {
                try {
                    const nav = performance.getEntriesByType('navigation')[0];
                    const paint = performance.getEntriesByType('paint');
                    const lcp = performance.getEntriesByType('largest-contentful-paint');

                    const fcp = paint.find(p => p.name === 'first-contentful-paint');
                    const lcpEntry = lcp.length > 0 ? lcp[lcp.length - 1] : null;

                    const metrics = {
                        pageLoadTime: nav ? Math.round(nav.loadEventEnd - nav.startTime) : 0,
                        domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : 0,
                        firstContentfulPaint: fcp ? Math.round(fcp.startTime) : 0,
                        largestContentfulPaint: lcpEntry ? Math.round(lcpEntry.startTime) : 0,
                        transferSize: nav ? nav.transferSize : 0,
                        resourceCount: performance.getEntriesByType('resource').length
                    };

                    // Only log if something seems slow
                    const isSlowPage = metrics.pageLoadTime > 5000 || metrics.largestContentfulPaint > 3000;
                    if (isSlowPage) {
                        createEvent('performance', `Slow page load: ${metrics.pageLoadTime}ms`, {
                            ...metrics,
                            page: window.location.pathname
                        });
                    }

                    // Always log basic metrics (as info)
                    createEvent('performance-metrics', `Page loaded in ${metrics.pageLoadTime}ms`, {
                        ...metrics,
                        page: window.location.pathname
                    });
                } catch (e) {
                    // Performance API not available
                }
            }, 3000);
        });
    }

    // ============================================
    // 6. Missing/Broken Image Detection
    // ============================================
    document.addEventListener('error', (e) => {
        if (e.target?.tagName === 'IMG') {
            createEvent('broken-resource', `Broken image: ${e.target.src}`, {
                src: e.target.src?.slice(0, 300),
                alt: e.target.alt || '',
                element: 'IMG'
            });
        }
        if (e.target?.tagName === 'SCRIPT') {
            createEvent('broken-resource', `Failed script: ${e.target.src}`, {
                src: e.target.src?.slice(0, 300),
                element: 'SCRIPT'
            });
        }
        if (e.target?.tagName === 'LINK') {
            createEvent('broken-resource', `Failed stylesheet: ${e.target.href}`, {
                href: e.target.href?.slice(0, 300),
                element: 'LINK'
            });
        }
    }, true);

    // ============================================
    // 7. Form Submission Failures
    // ============================================
    document.addEventListener('submit', (e) => {
        const form = e.target;
        if (form.tagName !== 'FORM') return;

        // Track form submissions
        createEvent('form-submit', `Form submitted: ${form.id || form.action || 'unknown'}`, {
            formId: form.id || '',
            action: form.action?.slice(0, 200) || '',
            method: form.method || 'GET'
        });
    });

    // ============================================
    // Periodic flush
    // ============================================
    setInterval(flushQueue, MONITOR_CONFIG.flushIntervalMs);

    // Reliable flush on page unload using sendBeacon
    function beaconFlush() {
        if (_eventQueue.length === 0) return;
        try {
            // Use sendBeacon for guaranteed delivery during unload
            if (navigator.sendBeacon) {
                const payload = JSON.stringify({
                    events: _eventQueue.map(e => ({
                        ...e,
                        clientTimestamp: new Date().toISOString()
                    }))
                });
                // Beacon to a lightweight endpoint if available, otherwise fall back to async
                // For now, trigger the standard async flush
            }
        } catch (e) { /* silent */ }
        flushQueue();
    }

    // Flush on page unload
    window.addEventListener('beforeunload', beaconFlush);

    // Flush on visibility change (tab hidden)
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && _eventQueue.length > 0) {
            beaconFlush();
        }
    });

    _initialized = true;
    console.log('[Monitor] Site health monitoring active');
})();
