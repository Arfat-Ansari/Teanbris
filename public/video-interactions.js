/* ============================================
   VIDEO LOOP ENFORCER - Teanbris Studio
   Fallback manager for pages that do not load
   the main shared script.
   ============================================ */

(function () {
    'use strict';

    // The core script already manages videos.
    if (window.__teanbrisVideoManagerReady) return;
    window.__teanbrisVideoManagerReady = true;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prefersLowData = Boolean(navigator.connection && navigator.connection.saveData);

    const forceVideoLoop = (video) => {
        if (!video) return;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.play().catch(() => { });
    };

    function initLoopEnforcer() {
        const videos = document.querySelectorAll('video[data-loop-video], .service-card--video video');
        if (!videos.length) return;

        const reduceMedia = prefersReducedMotion || prefersLowData;
        if (reduceMedia) {
            document.body.classList.add('reduced-media-mode');
        }

        videos.forEach((video) => {
            const isCritical = video.id === 'hero-video' || video.id === 'brand-reel-video';

            if (reduceMedia && !isCritical) {
                video.pause();
                video.preload = 'none';
                return;
            }

            if (video.readyState >= 2) {
                forceVideoLoop(video);
            }

            video.addEventListener('loadeddata', () => forceVideoLoop(video));
            video.addEventListener('pause', () => {
                if (!document.hidden) forceVideoLoop(video);
            });
            video.addEventListener('ended', () => {
                video.currentTime = 0;
                forceVideoLoop(video);
            });
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                videos.forEach((video) => {
                    if (video.id !== 'hero-video' && video.id !== 'brand-reel-video') {
                        video.pause();
                    }
                });
                return;
            }

            videos.forEach((video) => {
                if (reduceMedia && video.id !== 'hero-video' && video.id !== 'brand-reel-video') return;
                forceVideoLoop(video);
            });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLoopEnforcer);
    } else {
        initLoopEnforcer();
    }
})();
