/**
 * Teanbris Studio — Interactive Showcase & Video Lightbox Controller
 * Engineered for studio media playback with full audio support.
 */
(function () {
    'use strict';

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    function init() {
        initVideoLightbox();
        initMediaCardHover();
    }

    /* ==========================================================
       1. CINEMATIC VIDEO LIGHTBOX (FULL AUDIO & SOUND TOGGLE)
       ========================================================== */
    function initVideoLightbox() {
        const lightbox = document.getElementById('video-lightbox');
        const player = document.getElementById('video-lightbox-player');
        const titleEl = document.getElementById('video-lightbox-title');
        const categoryEl = document.getElementById('video-lightbox-category');
        const closeBtn = document.getElementById('video-lightbox-close');
        const backdrop = document.getElementById('video-lightbox-backdrop');
        const soundBtn = document.getElementById('video-lightbox-sound-toggle');
        const soundStatus = document.getElementById('sound-status');
        const soundIcon = document.getElementById('sound-icon');

        if (!lightbox || !player) return;

        function updateSoundUI() {
            if (!soundStatus || !soundIcon) return;
            if (player.muted || player.volume === 0) {
                soundIcon.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle;"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
                soundStatus.textContent = 'Muted (Click for Sound)';
                if (soundBtn) {
                    soundBtn.style.background = 'rgba(239, 68, 68, 0.15)';
                    soundBtn.style.borderColor = 'rgba(239, 68, 68, 0.4)';
                    soundBtn.style.color = '#f87171';
                }
            } else {
                soundIcon.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle;"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
                soundStatus.textContent = 'Sound: ON';
                if (soundBtn) {
                    soundBtn.style.background = 'rgba(56, 189, 248, 0.15)';
                    soundBtn.style.borderColor = 'rgba(56, 189, 248, 0.4)';
                    soundBtn.style.color = '#38bdf8';
                }
            }
        }

        function openVideo(src, title, category) {
            if (!src) return;
            player.src = src;
            player.muted = false; // Always prefer unmuted audio
            player.volume = 1.0;

            if (titleEl) titleEl.textContent = title || 'Studio Deliverable';
            if (categoryEl) categoryEl.textContent = category || 'Visual & Media Craft';

            lightbox.classList.add('is-open');
            lightbox.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            updateSoundUI();

            // Try unmuted play first
            const playPromise = player.play();
            if (playPromise !== undefined) {
                playPromise.then(function () {
                    updateSoundUI();
                }).catch(function (error) {
                    console.warn('Browser autoplay policy deferred unmuted audio:', error);
                    // Fallback to muted so video plays immediately, then prompt user
                    player.muted = true;
                    updateSoundUI();
                    player.play().catch(function () {});

                    // Show temporary unmute hint if muted
                    showUnmuteBanner();
                });
            }
        }

        function closeVideo() {
            lightbox.classList.remove('is-open');
            lightbox.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            player.pause();
            player.currentTime = 0;
            player.src = '';
            hideUnmuteBanner();
        }

        function toggleSound() {
            player.muted = !player.muted;
            if (!player.muted && player.volume === 0) {
                player.volume = 1.0;
            }
            updateSoundUI();
            hideUnmuteBanner();
        }

        function showUnmuteBanner() {
            let banner = document.getElementById('video-unmute-hint');
            if (!banner) {
                banner = document.createElement('div');
                banner.id = 'video-unmute-hint';
                banner.style.cssText = 'position:absolute; bottom:20px; left:50%; transform:translateX(-50%); background:rgba(15,23,42,0.92); border:1px solid rgba(56,189,248,0.5); color:#fff; padding:8px 18px; border-radius:99px; font-size:0.82rem; font-weight:600; cursor:pointer; z-index:20; box-shadow:0 8px 24px rgba(0,0,0,0.5); display:flex; align-items:center; gap:0.5rem; transition:color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, opacity 0.3s ease;';
                banner.innerHTML = '<span>Click anywhere to unmute audio</span>';
                const container = lightbox.querySelector('.video-lightbox__video-container') || lightbox;
                container.style.position = 'relative';
                container.appendChild(banner);

                banner.addEventListener('click', function (e) {
                    e.stopPropagation();
                    player.muted = false;
                    player.volume = 1.0;
                    updateSoundUI();
                    hideUnmuteBanner();
                });
            }
            banner.style.display = 'flex';
        }

        function hideUnmuteBanner() {
            const banner = document.getElementById('video-unmute-hint');
            if (banner) banner.style.display = 'none';
        }

        if (soundBtn) {
            soundBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                toggleSound();
            });
        }

        // Attach click listeners to all playable media triggers
        const mediaSelector = '.video-item[data-video-src], .portfolio-card[data-video-src], .pillar-card__media-preview[data-video-src]';
        document.querySelectorAll(mediaSelector).forEach(function (item) {
            item.addEventListener('click', function (e) {
                if (e.target.tagName === 'A' && !e.target.classList.contains('play-trigger')) return;
                e.preventDefault();
                const src = item.getAttribute('data-video-src');
                const title = item.getAttribute('data-video-title');
                const cat = item.getAttribute('data-video-category');
                openVideo(src, title, cat);
            });
        });

        if (closeBtn) closeBtn.addEventListener('click', closeVideo);
        if (backdrop) backdrop.addEventListener('click', closeVideo);

        window.addEventListener('keydown', function (e) {
            if (!lightbox.classList.contains('is-open')) return;
            if (e.key === 'Escape') {
                closeVideo();
            } else if (e.key === 'm' || e.key === 'M') {
                toggleSound();
            } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') {
                e.preventDefault();
                if (player.paused) player.play();
                else player.pause();
            }
        });

        player.addEventListener('volumechange', updateSoundUI);
    }

    /* ==========================================================
       2. REFINED MEDIA CARD HOVER & SMOOTH INTERACTION
       ========================================================== */
    function initMediaCardHover() {
        const mediaCards = document.querySelectorAll('.pillar-card__media-preview');
        mediaCards.forEach(function (card) {
            const video = card.querySelector('video');
            if (!video) return;

            card.addEventListener('mouseenter', function () {
                video.style.transform = 'scale(1.03)';
                video.style.opacity = '1';
                const playPromise = video.play();
                if (playPromise !== undefined) playPromise.catch(function () {});
            });

            card.addEventListener('mouseleave', function () {
                video.style.transform = 'scale(1)';
                video.style.opacity = '0.85';
            });
        });
    }
})();
