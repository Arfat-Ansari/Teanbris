(function () {
    'use strict';

    if (window.__teanbrisHomepageMotion2026) return;
    window.__teanbrisHomepageMotion2026 = true;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let settleTimer = 0;
    let started = false;

    function finishHero() {
        window.clearTimeout(settleTimer);
        document.body.classList.remove('ts-hero-motion-ready', 'ts-hero-motion-run');
        document.body.classList.add('ts-motion-complete');
    }

    function startHero() {
        if (started) return;
        started = true;
        if (reducedMotion.matches) {
            finishHero();
            return;
        }

        document.body.classList.add('ts-hero-motion-ready');
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                document.body.classList.add('ts-hero-motion-run');
                settleTimer = window.setTimeout(finishHero, 900);
            });
        });
    }

    reducedMotion.addEventListener?.('change', (event) => {
        if (event.matches) finishHero();
    });

    window.addEventListener('pageshow', (event) => {
        if (event.persisted) finishHero();
    });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startHero, { once: true });
    else startHero();
})();
