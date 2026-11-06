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

    function initDataObject() {
        const section = document.getElementById('modalities');
        const scene = section?.querySelector('.ts-data-scene');
        if (!section || !scene || reducedMotion.matches) return;

        let frame = 0;
        const update = () => {
            const rect = section.getBoundingClientRect();
            const travel = rect.height + window.innerHeight;
            const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / travel));
            scene.style.setProperty('--data-turn', `${-28 + progress * 132}deg`);
            scene.style.setProperty('--data-tilt', `${12 - progress * 24}deg`);
            scene.style.setProperty('--data-lift', `${(progress - .5) * -18}px`);
            frame = 0;
        };
        const requestUpdate = () => {
            if (frame) return;
            frame = requestAnimationFrame(update);
        };
        window.addEventListener('scroll', requestUpdate, { passive: true });
        window.addEventListener('resize', requestUpdate, { passive: true });
        update();
    }

    reducedMotion.addEventListener?.('change', (event) => {
        if (event.matches) finishHero();
    });

    window.addEventListener('pageshow', (event) => {
        if (event.persisted) finishHero();
    });

    function init() {
        startHero();
        initDataObject();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
