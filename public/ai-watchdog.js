/* ============================================
   TEANBRIS STUDIO — AI Watchdog (Client-Side)
   Real-time user experience monitor with AI analysis
   
   Detects: Rage clicks, dead clicks, long tasks,
   form errors, navigation issues, and all errors
   from site-monitor.js — then sends critical issues
   to the AI for real-time analysis.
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
    if (window.__teanbrisWatchdogActive) return;
    window.__teanbrisWatchdogActive = true;

    const WATCHDOG_CONFIG = {
        // Public visitors are monitored locally, but only authenticated admins may
        // invoke the paid AI endpoint. This prevents anonymous quota abuse.
        enableAnonymousAI: false,
        aiEndpoint: '/.netlify/functions/ai-monitor',
        maxAICallsPerSession: 3,         // Don't flood the API
        criticalThreshold: 2,             // N critical issues before calling AI
        rageClickWindow: 1000,            // ms — 3+ clicks in this window = rage click
        rageClickCount: 3,
        deadClickTimeout: 300,            // ms — if no DOM change after click
        sessionId: Math.random().toString(36).slice(2, 10),
        cooldownMs: 300000                // 5 min cooldown between AI calls
    };

    let _aiCallCount = 0;
    let _lastAICall = 0;
    let _criticalIssues = [];
    let _clickTracker = [];
    let _pageLoadTime = Date.now();
    let _userJourney = [];
    let _lastDomSnapshot = '';

    // ============================================
    // Track user journey
    // ============================================
    _userJourney.push({
        page: window.location.pathname,
        timestamp: new Date().toISOString(),
        referrer: document.referrer || 'direct'
    });

    // ============================================
    // Rage Click Detection
    // ============================================
    document.addEventListener('click', (e) => {
        const now = Date.now();
        const target = e.target;
        const rect = target.getBoundingClientRect();
        const clickInfo = {
            x: Math.round(rect.left),
            y: Math.round(rect.top),
            time: now,
            tag: target.tagName,
            id: target.id || '',
            text: (target.textContent || '').slice(0, 50).trim()
        };

        _clickTracker.push(clickInfo);

        // Keep only recent clicks
        _clickTracker = _clickTracker.filter(c => now - c.time < WATCHDOG_CONFIG.rageClickWindow * 2);

        // Detect rage clicks — 3+ clicks in same area within 1 second
        const recentClicks = _clickTracker.filter(c =>
            now - c.time < WATCHDOG_CONFIG.rageClickWindow &&
            Math.abs(c.x - clickInfo.x) < 50 &&
            Math.abs(c.y - clickInfo.y) < 50
        );

        if (recentClicks.length >= WATCHDOG_CONFIG.rageClickCount) {
            _clickTracker = []; // Reset to avoid re-triggering
            reportIssue('rage-click', 'User rage-clicking on element', {
                element: `${target.tagName}#${target.id || 'unknown'}.${target.className?.split?.(' ')?.[0] || ''}`,
                text: clickInfo.text,
                clickCount: recentClicks.length,
                area: `${clickInfo.x},${clickInfo.y}`,
                possibleCause: 'Element may be unresponsive, broken, or confusing to the user'
            });
        }

        // Dead click detection — click on non-interactive element
        const interactiveTags = ['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'LABEL', 'SUMMARY'];
        const hasClickHandler = target.onclick || target.getAttribute('onclick');
        const isLink = target.closest('a') || target.closest('button');

        if (!interactiveTags.includes(target.tagName) && !hasClickHandler && !isLink) {
            // Snapshot DOM before and after
            const preClickState = document.body.innerHTML.length;
            setTimeout(() => {
                const postClickState = document.body.innerHTML.length;
                if (Math.abs(postClickState - preClickState) < 10) {
                    reportIssue('dead-click', 'User clicked on non-interactive element', {
                        element: `${target.tagName}`,
                        id: target.id || '',
                        className: (target.className || '').toString().slice(0, 100),
                        text: clickInfo.text,
                        hint: 'User expected this element to be interactive'
                    });
                }
            }, WATCHDOG_CONFIG.deadClickTimeout);
        }
    }, { passive: true });

    // ============================================
    // Long Task Detection (>200ms)
    // ============================================
    if (window.PerformanceObserver) {
        try {
            const longTaskObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.duration > 200) {
                        reportIssue('long-task', `Long task detected: ${Math.round(entry.duration)}ms`, {
                            duration: Math.round(entry.duration),
                            startTime: Math.round(entry.startTime),
                            name: entry.name
                        });
                    }
                }
            });
            longTaskObserver.observe({ type: 'longtask', buffered: true });
        } catch {}
    }

    // ============================================
    // Layout Shift Detection (CLS)
    // ============================================
    if (window.PerformanceObserver) {
        try {
            let clsScore = 0;
            const clsObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (!entry.hadRecentInput) {
                        clsScore += entry.value;
                    }
                }
                // Bad CLS = > 0.25
                if (clsScore > 0.25) {
                    reportIssue('layout-shift', `Bad CLS score: ${clsScore.toFixed(3)}`, {
                        clsScore: clsScore.toFixed(3),
                        threshold: '0.25',
                        impact: 'Content is jumping around, causing poor user experience'
                    });
                }
            });
            clsObserver.observe({ type: 'layout-shift', buffered: true });
        } catch {}
    }

    // ============================================
    // Form Error Detection
    // ============================================
    document.addEventListener('invalid', (e) => {
        const field = e.target;
        reportIssue('form-validation', `Form field validation failed: ${field.name || field.id || field.type}`, {
            field: field.name || field.id || 'unknown',
            type: field.type,
            value: field.type === 'password' ? '[hidden]' : (field.value || '').slice(0, 50),
            validationMessage: field.validationMessage || '',
            formId: field.form?.id || ''
        });
    }, true);

    // ============================================
    // Navigation Timing Issues
    // ============================================
    window.addEventListener('load', () => {
        setTimeout(() => {
            try {
                const nav = performance.getEntriesByType('navigation')[0];
                if (nav) {
                    const ttfb = Math.round(nav.responseStart - nav.requestStart);
                    const domReady = Math.round(nav.domContentLoadedEventEnd - nav.startTime);
                    const fullLoad = Math.round(nav.loadEventEnd - nav.startTime);

                    if (ttfb > 1500) {
                        reportIssue('slow-ttfb', `Slow server response: ${ttfb}ms TTFB`, {
                            ttfb, domReady, fullLoad,
                            threshold: '1500ms'
                        });
                    }
                    if (fullLoad > 8000) {
                        reportIssue('slow-page', `Very slow page load: ${fullLoad}ms`, {
                            ttfb, domReady, fullLoad,
                            threshold: '8000ms'
                        });
                    }
                }
            } catch {}
        }, 5000);
    });

    // ============================================
    // Intercept errors from site-monitor.js
    // ============================================
    const originalConsoleError = console.error;
    const _monitoredErrors = [];

    // Listen for window errors
    window.addEventListener('error', (e) => {
        _monitoredErrors.push({
            type: 'js-error',
            message: e.message,
            source: e.filename,
            line: e.lineno,
            col: e.colno,
            timestamp: new Date().toISOString()
        });
        checkCriticalThreshold();
    });

    window.addEventListener('unhandledrejection', (e) => {
        const reason = e.reason;
        _monitoredErrors.push({
            type: 'unhandled-rejection',
            message: reason?.message || String(reason),
            timestamp: new Date().toISOString()
        });
        checkCriticalThreshold();
    });

    // ============================================
    // Issue Reporter — collects & triggers AI
    // ============================================
    function reportIssue(type, message, details = {}) {
        const issue = {
            type,
            message,
            details,
            page: window.location.pathname,
            url: window.location.href,
            sessionId: WATCHDOG_CONFIG.sessionId,
            timeOnPage: Math.round((Date.now() - _pageLoadTime) / 1000),
            screenSize: `${window.innerWidth}x${window.innerHeight}`,
            timestamp: new Date().toISOString()
        };

        // Classify severity
        const criticalTypes = ['js-error', 'unhandled-rejection', 'rage-click', 'slow-page'];
        if (criticalTypes.includes(type)) {
            issue.severity = 'critical';
            _criticalIssues.push(issue);
        } else {
            issue.severity = 'warning';
        }

        // Write to Firestore via the existing site-monitor queue
        if (window.__teanbrisMonitorQueue) {
            window.__teanbrisMonitorQueue(issue);
        }
    }

    // ============================================
    // Check if we should call AI
    // ============================================
    function checkCriticalThreshold() {
        if (!WATCHDOG_CONFIG.enableAnonymousAI) return;
        if (_aiCallCount >= WATCHDOG_CONFIG.maxAICallsPerSession) return;
        if (Date.now() - _lastAICall < WATCHDOG_CONFIG.cooldownMs) return;

        const recentCritical = _criticalIssues.filter(i =>
            Date.now() - new Date(i.timestamp).getTime() < 60000 // last 60s
        );

        if (recentCritical.length >= WATCHDOG_CONFIG.criticalThreshold ||
            _monitoredErrors.length >= 3) {
            triggerAIAnalysis();
        }
    }

    // ============================================
    // Call AI for real-time analysis
    // ============================================
    async function triggerAIAnalysis() {
        if (!WATCHDOG_CONFIG.enableAnonymousAI) return;
        if (_aiCallCount >= WATCHDOG_CONFIG.maxAICallsPerSession) return;
        if (Date.now() - _lastAICall < WATCHDOG_CONFIG.cooldownMs) return;

        _aiCallCount++;
        _lastAICall = Date.now();

        const issueData = {
            criticalIssues: _criticalIssues.slice(-5),
            recentErrors: _monitoredErrors.slice(-5),
            userJourney: _userJourney,
            sessionId: WATCHDOG_CONFIG.sessionId,
            currentPage: window.location.pathname,
            timeOnPage: Math.round((Date.now() - _pageLoadTime) / 1000),
            screenSize: `${window.innerWidth}x${window.innerHeight}`,
            userAgent: navigator.userAgent.slice(0, 150)
        };

        try {
            const response = await fetch(WATCHDOG_CONFIG.aiEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'analyze-user-issue',
                    healthData: issueData,
                    pageUrl: window.location.pathname
                })
            });

            if (response.ok) {
                const result = await response.json();
                console.log('[AI Watchdog] Real-time analysis:', result.report?.summary || 'done');
            }
        } catch (err) {
            // Silent fail — don't let the watchdog break the site
            console.warn('[AI Watchdog] Analysis call failed:', err.message);
        }

        // Clear accumulated issues
        _criticalIssues = [];
        _monitoredErrors = [];
    }

    // ============================================
    // Expose queue function for site-monitor.js
    // ============================================
    window.__teanbrisMonitorQueue = window.__teanbrisMonitorQueue || function () {};

    // ============================================
    // Track page visibility changes
    // ============================================
    document.addEventListener('visibilitychange', () => {
        _userJourney.push({
            event: document.visibilityState === 'hidden' ? 'tab-hidden' : 'tab-visible',
            page: window.location.pathname,
            timestamp: new Date().toISOString(),
            timeOnPage: Math.round((Date.now() - _pageLoadTime) / 1000)
        });
    });

    // Track navigation away
    window.addEventListener('beforeunload', () => {
        _userJourney.push({
            event: 'page-exit',
            page: window.location.pathname,
            timestamp: new Date().toISOString(),
            timeOnPage: Math.round((Date.now() - _pageLoadTime) / 1000)
        });
    });

    console.log('[AI Watchdog] Real-time monitoring active — session:', WATCHDOG_CONFIG.sessionId);
})();
