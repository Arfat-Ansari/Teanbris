(function () {
    'use strict';

    if (window.__teanbrisSiteShell2026) return;
    window.__teanbrisSiteShell2026 = true;
    document.documentElement.classList.add('js');

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function currentRoute() {
        const route = window.location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
        return route || '/';
    }

    function initSkipLink() {
        if (document.querySelector('.ts-skip-link')) return;
        const main = document.querySelector('main');
        if (!main) return;
        if (!main.id) main.id = 'main-content';
        const link = document.createElement('a');
        link.className = 'ts-skip-link';
        link.href = `#${main.id}`;
        link.textContent = 'Skip to content';
        document.body.prepend(link);
    }

    function initNavigation() {
        const nav = document.querySelector('.ts-nav, .navbar');
        const toggle = document.getElementById('nav-toggle');
        const menu = document.getElementById('nav-menu');
        if (!nav) return;

        if (!nav.querySelector('.nav-center-dispatch')) {
            const logo = nav.querySelector('.nav-logo');
            if (logo) {
                const dispatch = document.createElement('div');
                dispatch.className = 'nav-center-dispatch';
                dispatch.setAttribute('aria-label', 'Operating status');
                dispatch.innerHTML = `
                    <span class="nav-dispatch-badge">
                        <span class="nav-dispatch-dot"></span>
                        <span class="nav-dispatch-text">Human Data Operations · Production AI</span>
                    </span>`;
                logo.insertAdjacentElement('afterend', dispatch);
            }
        }

        if (menu && document.body.classList.contains('ts-page-v2')) {
            const links = [
                ['/services', 'Capabilities'],
                ['https://services.teanbrisstudio.in', 'Creative Studio'],
                ['/process', 'Quality'],
                ['/projects', 'Projects'],
                ['/about', 'Company'],
                ['/auth', 'Partner portal'],
                ['/contact', 'Talk to us', 'nav-link--cta']
            ];
            menu.innerHTML = links.map(([href, label, extraClass = '']) => (
                `<li><a href="${href}" class="nav-link ${extraClass}">${label}</a></li>`
            )).join('');
        }

        let ticking = false;
        const updateNav = () => {
            nav.classList.toggle('scrolled', window.scrollY > 24);
            ticking = false;
        };
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(updateNav);
        }, { passive: true });
        updateNav();

        const route = currentRoute();
        menu?.querySelectorAll('a[href]').forEach((link) => {
            const url = new URL(link.href, window.location.href);
            const linkRoute = url.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
            if (url.origin === window.location.origin && linkRoute === route) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });

        if (!toggle || !menu) return;
        toggle.setAttribute('aria-controls', 'nav-menu');
        toggle.setAttribute('aria-expanded', 'false');

        const setOpen = (open, restoreFocus) => {
            menu.classList.toggle('active', open);
            toggle.classList.toggle('active', open);
            toggle.setAttribute('aria-expanded', String(open));
            document.body.classList.toggle('nav-open', open);
            if (open) menu.querySelector('a')?.focus({ preventScroll: true });
            else if (restoreFocus) toggle.focus({ preventScroll: true });
        };

        toggle.addEventListener('click', () => setOpen(!menu.classList.contains('active'), false));
        menu.addEventListener('click', (event) => {
            if (event.target.closest('a')) setOpen(false, false);
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && menu.classList.contains('active')) setOpen(false, true);
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 960 && menu.classList.contains('active')) setOpen(false, false);
        });
    }

    function initReveals() {
        if (document.body.matches('.ts-page-v2:not(.enterprise-home-v2)')) {
            document.querySelectorAll([
                '.ts-page-hero h1',
                '.ts-page-hero__aside',
                '.ts-section-intro',
                '.ts-row',
                '.ts-panel-v2',
                '.ts-note',
                '.ts-flow > li',
                '.ts-form-v2',
                '.ts-closing-v2__layout'
            ].join(',')).forEach((item) => item.classList.add('ts-reveal-v2'));
        }

        document.querySelectorAll('.legal-section').forEach((item) => item.classList.add('ts-reveal-v2'));

        const items = Array.from(document.querySelectorAll('.ts-reveal-v2, .enterprise-home-v2 .ts-reveal'));
        if (!items.length) return;

        if (reducedMotion.matches || !('IntersectionObserver' in window)) {
            items.forEach((item) => item.classList.add('is-visible'));
            return;
        }

        items.forEach((item, index) => {
            item.dataset.revealReady = 'true';
            item.style.setProperty('--ts-reveal-delay', `${Math.min(index % 3, 2) * 70}ms`);
        });

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });

        items.forEach((item) => observer.observe(item));
    }

    function initPublicFooter() {
        const footer = document.querySelector('footer');
        if (!footer || !document.body.classList.contains('ts-page-v2')) return;
        footer.className = 'ts-footer-v2';
        footer.innerHTML = `
            <div class="ts-shell">
                <div class="ts-footer-v2__top">
                    <a href="/" class="ts-footer-v2__brand"><img src="logo-icon-transparent.png" alt=""><span>Teanbris Studio</span></a>
                    <p>Human data operations for production AI.<br>Delhi, India · Serving globally.</p>
                </div>
                <div class="ts-footer-v2__links">
                    <div><h3>Work</h3><a href="/services">Capabilities</a><a href="https://services.teanbrisstudio.in">Creative Studio</a><a href="/process">Quality process</a><a href="/projects">Live projects</a></div>
                    <div><h3>Company</h3><a href="/about">About</a><a href="/arfat-ansari">Arfat Ansari</a><a href="/philosophy">Operating standards</a><a href="/contact">Contact</a></div>
                    <div><h3>Partner</h3><a href="/auth">Portal</a><a href="/auth?mode=register">Register</a><a href="mailto:official@teanbrisstudio.in">Email</a></div>
                    <div><h3>Legal</h3><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="https://www.linkedin.com/in/arfat-ansari-1851a0331/" target="_blank" rel="noopener">LinkedIn</a></div>
                </div>
                <div class="ts-footer-v2__bottom"><span>© 2026 Teanbris Studio</span><span>Human work. Clear systems.</span></div>
            </div>`;
    }

    function init() {
        document.body.classList.add('page-loaded');
        initSkipLink();
        initNavigation();
        initPublicFooter();
        initReveals();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
