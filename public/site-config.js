(function () {
    'use strict';

    const SITE_CONFIG = {
        name: 'Teanbris Studio',
        legalName: 'Teanbris Studio',
        alternateName: 'Teanbris',
        tagline: 'Human Data for Production AI',
        description: 'Teanbris Studio runs managed data collection, annotation, evaluation, and quality workflows for voice, vision, text, and multimodal AI systems.',
        url: 'https://teanbrisstudio.in',
        logo: 'logo.png',
        ogImage: 'og-image.png',
        ogImageAlt: 'Teanbris Studio branded social preview for data collection and annotation services',
        email: 'official@teanbrisstudio.in',
        phone: '',
        phoneE164: '',
        location: 'Delhi, India',
        founder: {
            name: 'Arfat Ansari',
            title: 'Founder and Systems Lead',
            sameAs: [
                'https://www.linkedin.com/in/arfat-ansari-1851a0331/'
            ]
        },
        organizationProfiles: [],
        themeColor: '#0a0a0a',
        gscVerification: 'googlea7b0a652115ca939',
        gaId: window.TEANBRIS_GA_ID || 'G-5S6PQSMFE0'
    };

    const PAGE_CONFIG = {
        index: {
            title: 'AI Data Collection & Annotation Services | Teanbris Studio',
            description: 'Teanbris Studio runs managed AI data collection, annotation, human evaluation, RLHF, and quality workflows for voice, vision, text, and multimodal systems.',
            path: '/',
            type: 'WebSite',
            includeSchema: true
        },
        about: {
            title: 'About Teanbris Studio & Founder Arfat Ansari',
            description: 'Meet Teanbris Studio founder Arfat Ansari and learn how the company runs accountable AI data collection, annotation, evaluation, and delivery programs.',
            path: '/about',
            type: 'AboutPage',
            includeSchema: true
        },
        'arfat-ansari': {
            title: 'Arfat Ansari | Founder of Teanbris Studio',
            description: 'Arfat Ansari is the founder and systems lead of Teanbris Studio, directing AI data program design, workflow infrastructure, quality, and delivery from Delhi, India.',
            path: '/arfat-ansari',
            type: 'ProfilePage',
            ogType: 'profile',
            includeSchema: true
        },
        services: {
            title: 'AI Data Services & Human Evaluation | Teanbris Studio',
            description: 'One operating partner for AI data program design, collection, annotation, evaluation, workflow infrastructure, quality control, and delivery.',
            path: '/services',
            type: 'WebPage',
            includeSchema: true
        },
        'ai-data-services': {
            title: 'AI Data Operations | Teanbris Studio',
            description: 'Technical detail on Teanbris Studio voice, vision, text, multimodal, annotation, evaluation, and AI data quality workflows.',
            path: '/ai-data-services',
            type: 'WebPage',
            includeSchema: true
        },
        'speech-data-collection': {
            title: 'Speech Data Collection Services | Teanbris Studio',
            description: 'Managed speech and audio data collection with contributor coordination, recording protocols, transcription, validation, and delivery for production AI.',
            path: '/speech-data-collection',
            type: 'WebPage',
            includeSchema: true
        },
        'image-video-annotation': {
            title: 'Image & Video Annotation Services | Teanbris Studio',
            description: 'Managed image and video annotation for computer vision, with task design, bounding boxes, segmentation, classification, review, and structured delivery.',
            path: '/image-video-annotation',
            type: 'WebPage',
            includeSchema: true
        },
        'human-evaluation-rlhf': {
            title: 'RLHF & Human Evaluation Services | Teanbris Studio',
            description: 'Human evaluation and RLHF data operations for model response scoring, preference ranking, rubric design, expert review, adjudication, and delivery.',
            path: '/human-evaluation-rlhf',
            type: 'WebPage',
            includeSchema: true
        },
        'ai-data-quality-assurance': {
            title: 'AI Data Quality Assurance Services | Teanbris Studio',
            description: 'AI data quality assurance with validation, sampling, human review, disagreement analysis, adjudication, acceptance records, and delivery controls.',
            path: '/ai-data-quality-assurance',
            type: 'WebPage',
            includeSchema: true
        },
        process: {
            title: 'Project Delivery & Quality Process | Teanbris Studio',
            description: 'A clear delivery process for human data programs: scope, pilot, production, validation, human review, adjudication, and documented handover.',
            path: '/process',
            type: 'WebPage',
            includeSchema: true
        },
        philosophy: {
            title: 'Operating Standards | Teanbris Studio',
            description: 'Read the operating standards Teanbris Studio uses for vendor management, quality review, and dependable data delivery.',
            path: '/philosophy',
            type: 'WebPage',
            includeSchema: true
        },
        contact: {
            title: 'Contact Teanbris Studio | Plan a Data Program',
            description: 'Contact Teanbris Studio about data collection, annotation, evaluation, workflow infrastructure, or managed AI data operations.',
            path: '/contact',
            type: 'ContactPage',
            includeSchema: true
        },
        projects: {
            title: 'Live Contributor & Partner Projects | Teanbris Studio',
            description: 'Explore verified live data collection and annotation projects at Teanbris Studio and access the contributor portal.',
            path: '/projects',
            type: 'CollectionPage',
            includeSchema: true
        },
        privacy: {
            title: 'Privacy Policy | Teanbris Studio',
            description: 'How Teanbris Studio collects, uses, stores, and protects personal data for contributors, vendors, clients, and visitors.',
            path: '/privacy',
            type: 'WebPage',
            includeSchema: true
        },
        terms: {
            title: 'Terms of Service | Teanbris Studio',
            description: 'Master terms of service and vendor agreement for Teanbris Studio platforms, contributor projects, managed programs, and AI data services.',
            path: '/terms',
            type: 'WebPage',
            includeSchema: true
        },
        'thank-you': {
            title: 'Thank You | Teanbris Studio',
            description: 'Thanks for contacting Teanbris Studio. Our team will review your request and reply shortly.',
            path: '/thank-you',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        auth: {
            title: 'Authentication | Teanbris Studio',
            description: 'Secure sign in and registration for vendors, clients, and Teanbris Studio project participants.',
            path: '/auth',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        login: {
            title: 'Login Redirect | Teanbris Studio',
            description: 'Redirecting to the secure Teanbris Studio sign-in page now.',
            path: '/login',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        'reset-password': {
            title: 'Reset Password | Teanbris Studio',
            description: 'Reset your Teanbris Studio account password securely.',
            path: '/reset-password',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        admin: {
            title: 'Admin Panel | Teanbris Studio',
            description: 'Secure internal admin access for Teanbris Studio operations only.',
            path: '/admin',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        'admin-setup': {
            title: 'Admin Setup | Teanbris Studio',
            description: 'Internal setup page for Teanbris Studio admin access.',
            path: '/admin-setup',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        'account/dashboard': {
            title: 'Dashboard | Teanbris Studio',
            description: 'Secure Teanbris Studio dashboard overview.',
            path: '/account/dashboard',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        'account/dashboard/messages': {
            title: 'Messages | Teanbris Studio Dashboard',
            description: 'Secure Teanbris Studio dashboard messages area.',
            path: '/account/dashboard/messages',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        'account/dashboard/my-projects': {
            title: 'My Projects | Teanbris Studio Dashboard',
            description: 'Secure Teanbris Studio dashboard project assignments.',
            path: '/account/dashboard/my-projects',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        'account/dashboard/profile': {
            title: 'Profile | Teanbris Studio Dashboard',
            description: 'Secure Teanbris Studio dashboard profile settings.',
            path: '/account/dashboard/profile',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        'account/dashboard/projects': {
            title: 'Dashboard Projects | Teanbris Studio',
            description: 'Secure Teanbris Studio dashboard project listings.',
            path: '/account/dashboard/projects',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        },
        'account/dashboard/submit-work': {
            title: 'Submit Work | Teanbris Studio Dashboard',
            description: 'Secure Teanbris Studio dashboard work submission page.',
            path: '/account/dashboard/submit-work',
            type: 'WebPage',
            noindex: true,
            includeSchema: false
        }
    };

    const SERVICE_NAMES = [
        'Speech Data Collection',
        'Image and Video Annotation',
        'Human Evaluation and RLHF',
        'AI Data Quality Assurance',
        'Text and Multimodal Data Operations',
        'Workflow Design and Delivery'
    ];

    function normalizePath(pathname) {
        if (!pathname || pathname === '/') return '/';
        const trimmed = pathname.replace(/\/+$/, '');
        return trimmed || '/';
    }

    function cleanPath(pathname) {
        if (pathname === '/') return '/';
        return pathname.replace(/\.html$/i, '');
    }

    function pathToKey(pathname) {
        const normalized = normalizePath(pathname);
        if (normalized === '/') return 'index';
        const key = normalized.replace(/^\//, '').replace(/\.html$/i, '');
        return key === 'account/dashboard/index' ? 'account/dashboard' : key;
    }

    function isRestrictedPath(key) {
        return key.startsWith('account/') || key.startsWith('oauth/') || key.startsWith('vendor-') ||
            key === 'vendor' || key === 'auth' || key === 'login' ||
            key === 'admin' || key === 'admin-setup' || key === 'reset-password';
    }

    function resolvePageContext() {
        const normalizedPath = normalizePath(window.location.pathname);
        const key = pathToKey(normalizedPath);
        const byKey = PAGE_CONFIG[key];

        if (byKey) {
            return {
                key,
                pathname: normalizedPath,
                page: byKey
            };
        }

        const fallbackKey = key.split('/').pop();
        if (PAGE_CONFIG[fallbackKey]) {
            return {
                key: fallbackKey,
                pathname: normalizedPath,
                page: PAGE_CONFIG[fallbackKey]
            };
        }

        if (isRestrictedPath(key)) {
            return {
                key,
                pathname: normalizedPath,
                page: {
                    title: 'Teanbris Studio',
                    description: 'Secure Teanbris Studio portal.',
                    path: cleanPath(normalizedPath),
                    type: 'WebPage',
                    noindex: true,
                    includeSchema: false
                }
            };
        }

        return {
            key: 'index',
            pathname: normalizedPath,
            page: {
                ...PAGE_CONFIG.index,
                path: cleanPath(normalizedPath)
            }
        };
    }

    function absoluteUrl(pathname) {
        const normalized = normalizePath(pathname || '/');
        const clean = cleanPath(normalized);
        return clean === '/' ? SITE_CONFIG.url : SITE_CONFIG.url + clean;
    }

    function absoluteAssetUrl(assetPath) {
        if (!assetPath) return SITE_CONFIG.url;
        if (/^https?:\/\//i.test(assetPath)) return assetPath;
        const clean = String(assetPath).replace(/^\/+/, '');
        return `${SITE_CONFIG.url}/${clean}`;
    }

    function setMeta(attr, value, content) {
        let el = document.head.querySelector(`meta[${attr}="${value}"]`);
        if (!el) {
            el = document.createElement('meta');
            el.setAttribute(attr, value);
            document.head.appendChild(el);
        }
        el.setAttribute('content', content);
    }

    function ensureLink(rel, href) {
        let link = document.head.querySelector(`link[rel="${rel}"]`);
        if (!link) {
            link = document.createElement('link');
            link.setAttribute('rel', rel);
            document.head.appendChild(link);
        }
        link.setAttribute('href', href);
    }

    function ensurePreconnect(href, crossorigin = false) {
        if (document.head.querySelector(`link[rel="preconnect"][href="${href}"]`)) return;
        const link = document.createElement('link');
        link.rel = 'preconnect';
        link.href = href;
        if (crossorigin) {
            link.crossOrigin = 'anonymous';
        }
        document.head.appendChild(link);
    }

    function injectSiteMeta(context) {
        const page = context.page;
        const canonicalPath = page.path || cleanPath(context.pathname || '/');
        const canonical = absoluteUrl(canonicalPath);
        const ogImageUrl = absoluteAssetUrl(SITE_CONFIG.ogImage);

        document.title = page.title;
        setMeta('name', 'title', page.title);
        setMeta('name', 'description', page.description);
        setMeta('name', 'author', SITE_CONFIG.founder.name);
        setMeta('name', 'theme-color', SITE_CONFIG.themeColor);
        setMeta('name', 'robots', page.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
        setMeta('name', 'twitter:card', 'summary_large_image');
        setMeta('name', 'twitter:title', page.title);
        setMeta('name', 'twitter:description', page.description);
        setMeta('name', 'twitter:image', ogImageUrl);
        setMeta('name', 'twitter:image:alt', SITE_CONFIG.ogImageAlt);

        if (SITE_CONFIG.gscVerification) {
            setMeta('name', 'google-site-verification', SITE_CONFIG.gscVerification);
        }

        setMeta('property', 'og:type', page.ogType || 'website');
        setMeta('property', 'og:url', canonical);
        setMeta('property', 'og:title', page.title);
        setMeta('property', 'og:description', page.description);
        setMeta('property', 'og:image', ogImageUrl);
        setMeta('property', 'og:image:secure_url', ogImageUrl);
        setMeta('property', 'og:image:width', '1200');
        setMeta('property', 'og:image:height', '630');
        setMeta('property', 'og:image:alt', SITE_CONFIG.ogImageAlt);
        setMeta('property', 'og:site_name', SITE_CONFIG.name);
        setMeta('property', 'og:locale', 'en_US');

        ensureLink('canonical', canonical);
        ensureLink('manifest', '/manifest.json');
        ensurePreconnect('https://res.cloudinary.com');

        if (!document.head.querySelector('link[rel="apple-touch-icon"]')) {
            const appleIcon = document.createElement('link');
            appleIcon.rel = 'apple-touch-icon';
            appleIcon.href = '/logo.png';
            document.head.appendChild(appleIcon);
        }
    }

    function injectStructuredData(context) {
        const page = context.page;
        if (page.noindex || page.includeSchema === false) return;
        if (document.head.querySelector('script[type="application/ld+json"]:not([data-teanbris-schema])')) return;

        Array.from(document.querySelectorAll('script[data-teanbris-schema]')).forEach((node) => node.remove());

        const pageUrl = absoluteUrl(page.path || context.pathname || '/');
        const schemaEntries = [];

        schemaEntries.push({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            '@id': `${SITE_CONFIG.url}/#organization`,
            name: SITE_CONFIG.name,
            legalName: SITE_CONFIG.legalName,
            alternateName: SITE_CONFIG.alternateName,
            url: SITE_CONFIG.url,
            logo: absoluteAssetUrl(SITE_CONFIG.logo),
            founder: { '@id': `${SITE_CONFIG.url}/arfat-ansari#person` },
            description: SITE_CONFIG.description,
            areaServed: 'Worldwide',
            knowsAbout: [
                'AI data collection',
                'Data annotation',
                'Speech data',
                'Computer vision data',
                'Human evaluation',
                'Reinforcement learning from human feedback',
                'AI data quality assurance'
            ],
            contactPoint: [{
                '@type': 'ContactPoint',
                email: SITE_CONFIG.email,
                contactType: 'customer service',
                areaServed: 'Worldwide'
            }],
            sameAs: SITE_CONFIG.organizationProfiles.slice()
        });

        schemaEntries.push({
            '@context': 'https://schema.org',
            '@type': 'Person',
            '@id': `${SITE_CONFIG.url}/arfat-ansari#person`,
            name: SITE_CONFIG.founder.name,
            jobTitle: SITE_CONFIG.founder.title,
            worksFor: { '@id': `${SITE_CONFIG.url}/#organization` },
            url: `${SITE_CONFIG.url}/arfat-ansari`,
            sameAs: SITE_CONFIG.founder.sameAs.slice()
        });

        schemaEntries.push({
            '@context': 'https://schema.org',
            '@type': page.type || 'WebPage',
            '@id': `${pageUrl}#webpage`,
            url: pageUrl,
            name: page.title,
            description: page.description,
            isPartOf: { '@id': `${SITE_CONFIG.url}/#website` },
            about: { '@id': `${SITE_CONFIG.url}/#organization` },
            inLanguage: 'en-IN'
        });

        if (context.key === 'index') {
            schemaEntries.push({
                '@context': 'https://schema.org',
                '@type': 'WebSite',
                '@id': `${SITE_CONFIG.url}/#website`,
                url: SITE_CONFIG.url,
                name: SITE_CONFIG.name,
                alternateName: [SITE_CONFIG.alternateName, 'Teanbris Studio AI Data Operations'],
                description: SITE_CONFIG.description,
                publisher: { '@id': `${SITE_CONFIG.url}/#organization` },
                inLanguage: 'en-IN'
            });

            schemaEntries.push({
                '@context': 'https://schema.org',
                '@type': 'ItemList',
                itemListElement: SERVICE_NAMES.map((service, index) => ({
                    '@type': 'ListItem',
                    position: index + 1,
                    name: service
                }))
            });
        }

        schemaEntries.forEach((entry) => {
            const script = document.createElement('script');
            script.type = 'application/ld+json';
            script.setAttribute('data-teanbris-schema', 'true');
            script.textContent = JSON.stringify(entry);
            document.head.appendChild(script);
        });
    }

    function initAnalytics(context) {
        const gaId = SITE_CONFIG.gaId;
        if (!gaId) return;

        const host = window.location.hostname;
        const isPrimaryHost = host === 'teanbrisstudio.in' || host.endsWith('.teanbrisstudio.in');
        if (!isPrimaryHost && !window.TEANBRIS_ENABLE_GA_ON_LOCAL) return;

        if (!window.dataLayer) {
            window.dataLayer = [];
        }

        if (!window.gtag) {
            window.gtag = function gtag() {
                window.dataLayer.push(arguments);
            };
        }

        window.trackTeanbrisEvent = function trackTeanbrisEvent(eventName, params) {
            if (!eventName || !window.gtag) return;
            window.gtag('event', eventName, params || {});
        };

        const loadAnalytics = () => {
            if (!document.head.querySelector(`script[src*="gtag/js?id=${gaId}"]`)) {
                const gaScript = document.createElement('script');
                gaScript.async = true;
                gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
                document.head.appendChild(gaScript);
            }

            window.gtag('js', new Date());
            window.gtag('config', gaId, {
                page_title: document.title,
                page_location: window.location.href,
                page_path: cleanPath(context.pathname || '/'),
                anonymize_ip: true,
                send_page_view: false
            });
        };

        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(loadAnalytics, { timeout: 3500 });
        } else {
            setTimeout(loadAnalytics, 2500);
        }
    }

    function trackPerformanceSignals() {
        if (!('performance' in window)) return;

        window.addEventListener('load', () => {
            const nav = performance.getEntriesByType('navigation')[0];
            if (!nav || !window.trackTeanbrisEvent) return;

            window.trackTeanbrisEvent('page_timing', {
                ttfb_ms: Math.round(nav.responseStart - nav.requestStart),
                dom_ready_ms: Math.round(nav.domContentLoadedEventEnd - nav.fetchStart),
                load_ms: Math.round(nav.loadEventEnd - nav.fetchStart),
                event_category: 'Performance'
            });
        }, { once: true });
    }

    function initSiteConfig() {
        const context = resolvePageContext();
        injectSiteMeta(context);
        injectStructuredData(context);
        initAnalytics(context);
        trackPerformanceSignals();

        window.TeanbrisSiteConfig = {
            getSiteInfo: (key) => SITE_CONFIG[key] || null,
            getPageInfo: (key) => PAGE_CONFIG[key] || null,
            pageContext: context
        };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSiteConfig, { once: true });
    } else {
        initSiteConfig();
    }
})();
