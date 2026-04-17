(function () {
    'use strict';

    const SITE_CONFIG = {
        name: 'Teanbris Studio',
        legalName: 'Teanbris Studio',
        alternateName: 'Teanbris',
        tagline: 'Data Collection & Annotation Platform',
        description: 'Teanbris Studio is a data collection and annotation platform by Arfat Ansari, connecting vendors and companies for voice, image, and text dataset projects.',
        url: 'https://teanbrisstudio.in',
        logo: 'logo.png',
        ogImage: 'og-image.png',
        ogImageAlt: 'Teanbris Studio branded social preview for data collection and annotation services',
        email: 'official@teanbrisstudio.in',
        phone: '+91-8882396834',
        phoneE164: '+918882396834',
        location: 'Delhi, India',
        founder: {
            name: 'Arfat Ansari',
            title: 'Founder',
            sameAs: [
                'https://www.linkedin.com/in/arfat-ansari-1536753a4/'
            ]
        },
        organizationProfiles: [],
        keywords: 'Teanbris, Teanbris Studio, Arfat Ansari, data collection platform, data annotation platform, annotation projects, voice recording, image collection, text data, data labelling, dataset delivery',
        themeColor: '#0a0a0a',
        gscVerification: 'googlea7b0a652115ca939',
        gaId: window.TEANBRIS_GA_ID || 'G-RTW93ZC0S1'
    };

    const PAGE_CONFIG = {
        index: {
            title: 'Teanbris Studio - Data Collection & Annotation Platform | Arfat Ansari',
            description: 'Teanbris Studio is a data collection and annotation platform by Arfat Ansari for voice, image, text, and vendor-managed dataset projects.',
            path: '/',
            type: 'WebSite',
            includeSchema: true
        },
        about: {
            title: 'About Teanbris Studio | Arfat Ansari',
            description: 'Learn how Arfat Ansari built Teanbris Studio to connect vendors, manage annotation programs, and deliver reliable datasets.',
            path: '/about',
            type: 'AboutPage',
            includeSchema: true
        },
        services: {
            title: 'Data Collection & Annotation Services | Teanbris Studio',
            description: 'Explore Teanbris Studio services for data collection, voice recording, image gathering, text workflows, and dataset annotation.',
            path: '/services',
            type: 'WebPage',
            includeSchema: true
        },
        'ai-data-services': {
            title: 'AI Data Collection & Annotation Services | Teanbris Studio',
            description: 'Teanbris Studio handles voice, image, text, and multimodal data collection, annotation, validation, and delivery.',
            path: '/ai-data-services',
            type: 'WebPage',
            includeSchema: true
        },
        process: {
            title: 'Project Delivery Process | Teanbris Studio',
            description: 'See how Teanbris Studio scopes projects, coordinates vendors, reviews outputs, and delivers quality-controlled datasets.',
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
            title: 'Contact Teanbris Studio | Arfat Ansari',
            description: 'Contact Arfat Ansari and the Teanbris Studio team to discuss data collection, annotation, and vendor-led delivery.',
            path: '/contact',
            type: 'ContactPage',
            includeSchema: true
        },
        portfolio: {
            title: 'Project Outcomes & Samples | Teanbris Studio',
            description: 'Review selected Teanbris Studio delivery samples that reflect structured execution, communication support, and project quality.',
            path: '/portfolio',
            type: 'CollectionPage',
            includeSchema: true
        },
        projects: {
            title: 'Live Data Collection Projects | Teanbris Studio',
            description: 'Browse live Teanbris Studio projects for data collection, voice recording, image gathering, and annotation work.',
            path: '/projects',
            type: 'CollectionPage',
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
        'Vendor Network Coordination',
        'Voice Recording Projects',
        'Image Collection Programs',
        'Text Data Workflows',
        'Annotation & Labelling',
        'Quality Review & Delivery'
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
        return normalized.replace(/^\//, '').replace(/\.html$/i, '');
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
        setMeta('name', 'keywords', SITE_CONFIG.keywords);
        setMeta('name', 'author', SITE_CONFIG.founder.name);
        setMeta('name', 'theme-color', SITE_CONFIG.themeColor);
        setMeta('name', 'robots', page.noindex ? 'noindex, nofollow' : 'index, follow');
        setMeta('name', 'twitter:card', 'summary_large_image');
        setMeta('name', 'twitter:title', page.title);
        setMeta('name', 'twitter:description', page.description);
        setMeta('name', 'twitter:image', ogImageUrl);
        setMeta('name', 'twitter:image:alt', SITE_CONFIG.ogImageAlt);

        if (SITE_CONFIG.gscVerification) {
            setMeta('name', 'google-site-verification', SITE_CONFIG.gscVerification);
        }

        setMeta('property', 'og:type', 'website');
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
            founder: { '@id': `${SITE_CONFIG.url}/#founder` },
            description: SITE_CONFIG.description,
            contactPoint: [{
                '@type': 'ContactPoint',
                telephone: SITE_CONFIG.phoneE164,
                email: SITE_CONFIG.email,
                contactType: 'customer service',
                areaServed: 'Worldwide'
            }],
            sameAs: SITE_CONFIG.organizationProfiles.slice()
        });

        schemaEntries.push({
            '@context': 'https://schema.org',
            '@type': 'Person',
            '@id': `${SITE_CONFIG.url}/#founder`,
            name: SITE_CONFIG.founder.name,
            jobTitle: SITE_CONFIG.founder.title,
            worksFor: { '@id': `${SITE_CONFIG.url}/#organization` },
            url: SITE_CONFIG.url,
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
            inLanguage: 'en-US'
        });

        if (context.key === 'index') {
            schemaEntries.push({
                '@context': 'https://schema.org',
                '@type': 'WebSite',
                '@id': `${SITE_CONFIG.url}/#website`,
                url: SITE_CONFIG.url,
                name: SITE_CONFIG.name,
                description: SITE_CONFIG.description,
                potentialAction: {
                    '@type': 'SearchAction',
                    target: `${SITE_CONFIG.url}/?q={search_term_string}`,
                    'query-input': 'required name=search_term_string'
                }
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
                send_page_view: true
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
