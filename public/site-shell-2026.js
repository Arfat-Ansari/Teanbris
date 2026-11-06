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
            if (linkRoute === route) link.setAttribute('aria-current', 'page');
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

        // Text and layout content remain in their final position at all times.
        // The previous intersection choreography briefly hid already-painted text,
        // which looked like fluctuation during fast scroll and font loading.
        document.querySelectorAll('.ts-reveal-v2, .enterprise-home-v2 .ts-reveal').forEach((item) => {
            item.classList.add('is-visible');
            item.removeAttribute('data-reveal-ready');
            item.style.removeProperty('--ts-reveal-delay');
        });
    }

    function init() {
        document.body.classList.add('page-loaded');
        initSkipLink();
        initNavigation();
        initReveals();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
