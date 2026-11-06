// ============================================
// TEANBRIS STUDIO - Core JavaScript
// Shared behavior for navigation, motion,
// media playback, and page interactions.
// ============================================

(function () {
    'use strict';

    if (window.__teanbrisCoreInitialized) return;
    window.__teanbrisCoreInitialized = true;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prefersLowData = Boolean(navigator.connection && navigator.connection.saveData);
    const mobileQuery = window.matchMedia('(max-width: 768px)');

    const isMobileViewport = () => mobileQuery.matches;
    const canUseIntersectionObserver = 'IntersectionObserver' in window;

    document.body.classList.add('page-loaded');

    function trackEvent(eventName, params = {}) {
        if (!eventName) return;
        if (typeof window.trackTeanbrisEvent === 'function') {
            window.trackTeanbrisEvent(eventName, params);
        }
    }

    function getCurrentPageFile() {
        const path = window.location.pathname;
        const file = path.split('/').pop();
        return file || 'index.html';
    }

    function initSkipLink() {
        let skipLink = document.querySelector('.skip-link');
        if (!skipLink) {
            skipLink = document.createElement('a');
            skipLink.className = 'skip-link';
            skipLink.textContent = 'Skip to content';
            document.body.prepend(skipLink);
        }

        let mainTarget = document.getElementById('main-content') || document.querySelector('main');
        if (!mainTarget) {
            mainTarget = document.querySelector('.hero, .page-header, .section');
        }

        if (!mainTarget) return;

        if (!mainTarget.id) {
            mainTarget.id = 'main-content';
        }

        mainTarget.setAttribute('tabindex', '-1');
        skipLink.setAttribute('href', '#' + mainTarget.id);
    }

    function initNavigation() {
        const navbar = document.getElementById('navbar');
        const navToggle = document.getElementById('nav-toggle');
        const navMenu = document.getElementById('nav-menu');
        const navContainer = document.querySelector('.nav-container');

        let scrollTicking = false;
        window.addEventListener('scroll', () => {
            if (!scrollTicking) {
                requestAnimationFrame(() => {
                    if (window.pageYOffset > 36) {
                        navbar?.classList.add('scrolled');
                    } else {
                        navbar?.classList.remove('scrolled');
                    }
                    scrollTicking = false;
                });
                scrollTicking = true;
            }
        }, { passive: true });

        const currentPage = getCurrentPageFile();
        document.querySelectorAll('.nav-link').forEach((link) => {
            const href = link.getAttribute('href');
            if (!href) return;

            const targetFile = href.split('/').pop().split('#')[0];
            const isHome = currentPage === 'index.html' && (targetFile === '' || targetFile === 'index.html');
            const isActive = isHome || targetFile === currentPage;

            link.classList.toggle('active', isActive);
            if (isActive) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });

        if (!navToggle || !navMenu) return;

        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-controls', 'nav-menu');

        const closeMenu = () => {
            navMenu.classList.remove('active');
            navToggle.classList.remove('active');
            navToggle.setAttribute('aria-expanded', 'false');
            document.body.classList.remove('nav-open');
        };

        const openMenu = () => {
            navMenu.classList.add('active');
            navToggle.classList.add('active');
            navToggle.setAttribute('aria-expanded', 'true');
            document.body.classList.add('nav-open');
        };

        navToggle.addEventListener('click', () => {
            if (navMenu.classList.contains('active')) {
                closeMenu();
            } else {
                openMenu();
            }
        });

        navMenu.querySelectorAll('.nav-link').forEach((link) => {
            link.addEventListener('click', closeMenu);
        });

        document.addEventListener('click', (event) => {
            if (!isMobileViewport()) return;
            if (!navMenu.classList.contains('active')) return;

            const clickedInsideNav = navContainer?.contains(event.target);
            if (!clickedInsideNav) {
                closeMenu();
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                closeMenu();
            }
        });

        window.addEventListener('resize', () => {
            if (!isMobileViewport()) {
                closeMenu();
            }
        });
    }

    function initHeroVideo() {
        const heroVideo = document.getElementById('hero-video');
        if (!heroVideo) return;

        // Skip if hero is an iframe embed (Streamable CDN) — no video API needed
        if (heroVideo.tagName !== 'VIDEO') return;

        const hasSources = heroVideo.querySelector('source') || heroVideo.src;
        if (!hasSources) return;

        const markReady = () => heroVideo.classList.add('is-ready');

        if (prefersLowData || prefersReducedMotion) {
            heroVideo.preload = 'none';
            heroVideo.pause();
            markReady();
            return;
        }

        heroVideo.preload = 'metadata';

        if (heroVideo.readyState >= 2) {
            markReady();
        }

        heroVideo.addEventListener('loadeddata', markReady, { once: true });
        heroVideo.addEventListener('playing', markReady, { once: true });

        if (typeof heroVideo.play === 'function') {
            heroVideo.play().then(markReady).catch(markReady);
        } else {
            markReady();
        }

        heroVideo.addEventListener('pause', () => {
            if (typeof heroVideo.play === 'function') {
                heroVideo.play().catch(() => { });
            }
        });
    }

    function initCursorGlow() {
        const glow = document.getElementById('cursor-glow');
        if (!glow || isMobileViewport()) return;

        let mouseX = 0;
        let mouseY = 0;
        let glowX = 0;
        let glowY = 0;

        document.addEventListener('mousemove', (event) => {
            mouseX = event.clientX;
            mouseY = event.clientY;
        }, { passive: true });

        function animate() {
            glowX += (mouseX - glowX) * 0.06;
            glowY += (mouseY - glowY) * 0.06;
            glow.style.left = glowX + 'px';
            glow.style.top = glowY + 'px';
            requestAnimationFrame(animate);
        }

        animate();
    }

    function initVideoPortfolio() {
        const videoItems = document.querySelectorAll('.video-item');
        if (!videoItems.length) return;

        videoItems.forEach((item) => {
            const video = item.querySelector('video');
            const playBtn = item.querySelector('.play-pause-btn');
            const iconPlay = item.querySelector('.icon-play');
            const iconPause = item.querySelector('.icon-pause');

            if (!video) return;

            if (video.hasAttribute('data-loop-video')) {
                video.muted = true;
                video.loop = true;
                video.play().catch(() => { });
                if (playBtn) playBtn.style.display = 'none';
                return;
            }

            if (!playBtn) return;

            const updateIcons = (isPlaying) => {
                if (iconPlay) iconPlay.style.display = isPlaying ? 'none' : 'block';
                if (iconPause) iconPause.style.display = isPlaying ? 'block' : 'none';
            };

            if (canUseIntersectionObserver) {
                const videoObserver = new IntersectionObserver((entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            video.preload = 'metadata';
                            videoObserver.unobserve(entry.target);
                        }
                    });
                }, { threshold: 0, rootMargin: '200px' });
                videoObserver.observe(item);
            }

            if (!isMobileViewport()) {
                item.addEventListener('mouseenter', () => {
                    if (video.paused) {
                        video.play().catch(() => { });
                        updateIcons(true);
                    }
                });

                item.addEventListener('mouseleave', () => {
                    video.pause();
                    video.currentTime = 0;
                    updateIcons(false);
                });
            }

            playBtn.addEventListener('click', (event) => {
                event.stopPropagation();

                videoItems.forEach((other) => {
                    if (other === item) return;
                    const otherVideo = other.querySelector('video');
                    if (!otherVideo) return;

                    otherVideo.pause();
                    otherVideo.muted = true;
                    other.classList.remove('playing');

                    const otherPlayIcon = other.querySelector('.icon-play');
                    const otherPauseIcon = other.querySelector('.icon-pause');
                    if (otherPlayIcon) otherPlayIcon.style.display = 'block';
                    if (otherPauseIcon) otherPauseIcon.style.display = 'none';
                });

                if (item.classList.contains('playing')) {
                    video.pause();
                    video.muted = true;
                    item.classList.remove('playing');
                    updateIcons(false);
                } else {
                    video.muted = false;
                    video.play().catch(() => {
                        video.muted = true;
                        video.play().catch(() => { });
                    });
                    item.classList.add('playing');
                    updateIcons(true);
                }
            });

            video.addEventListener('ended', () => {
                item.classList.remove('playing');
                video.muted = true;
                updateIcons(false);
            });
        });
    }

    function initScrollReveal() {
        const revealElements = document.querySelectorAll('.reveal-on-scroll');
        if (!revealElements.length) return;

        if (prefersReducedMotion || !canUseIntersectionObserver) {
            revealElements.forEach((element) => element.classList.add('revealed'));
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                const el = entry.target;
                const delay = parseInt(el.dataset.delay, 10) || 0;

                // Apply delay BEFORE revealing so the transition actually waits.
                el.style.setProperty('--reveal-delay', delay + 'ms');
                el.style.transitionDelay = delay + 'ms';

                // Double rAF: first frame applies delay styles, second adds .revealed
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        el.classList.add('revealed');
                    });
                });

                observer.unobserve(el);
            });
        }, {
            threshold: 0.15,
            rootMargin: '0px 0px -8% 0px'
        });

        revealElements.forEach((element) => observer.observe(element));
    }

    function initWorkflowSequence() {
        const sequence = document.querySelector('[data-workflow-sequence]');
        if (!sequence) return;

        const words = sequence.querySelectorAll('.workflow-word');
        if (!words.length) return;

        words.forEach((word, index) => {
            word.style.setProperty('--word-step', String(index));
        });

        if (prefersReducedMotion || !canUseIntersectionObserver) {
            sequence.classList.add('is-animated');
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                sequence.classList.add('is-animated');
                observer.unobserve(entry.target);
            });
        }, {
            threshold: 0.45,
            rootMargin: '0px 0px -8% 0px'
        });

        observer.observe(sequence);
    }

    function animateCount(element, target) {
        const duration = 2200;
        const startTime = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 4);
            element.textContent = String(Math.floor(target * eased));

            if (progress < 1) {
                requestAnimationFrame(update);
            } else {
                element.textContent = String(target);
            }
        }

        requestAnimationFrame(update);
    }

    function initCounterAnimation() {
        const statNumbers = document.querySelectorAll('.stat-number[data-target]');
        if (!statNumbers.length) return;

        if (!canUseIntersectionObserver) {
            statNumbers.forEach((element) => {
                const target = parseInt(element.dataset.target, 10);
                if (!Number.isNaN(target)) animateCount(element, target);
            });
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                const target = parseInt(entry.target.dataset.target, 10);
                if (!Number.isNaN(target)) {
                    animateCount(entry.target, target);
                }
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.5 });

        statNumbers.forEach((element) => observer.observe(element));
    }

    function initBrandReel() {
        const reelVideo = document.getElementById('brand-reel-video');
        if (!reelVideo) return;

        reelVideo.classList.add('is-playing');

        const mobileSrc = reelVideo.dataset.mobileSrc;
        if (mobileSrc && isMobileViewport()) {
            reelVideo.innerHTML = '';
            const source = document.createElement('source');
            source.src = mobileSrc;
            source.type = 'video/mp4';
            reelVideo.appendChild(source);
        }

        const hasSources = reelVideo.querySelector('source') || reelVideo.src;
        if (!hasSources) return;

        if (prefersLowData || prefersReducedMotion) {
            reelVideo.preload = 'none';
            reelVideo.pause();
            return;
        }

        const ensurePlay = () => {
            reelVideo.classList.add('is-playing');
            reelVideo.play().catch(() => { });
        };

        reelVideo.preload = 'metadata';
        reelVideo.load();
        ensurePlay();

        reelVideo.addEventListener('pause', ensurePlay);
        reelVideo.addEventListener('ended', () => {
            reelVideo.currentTime = 0;
            ensurePlay();
        });
    }

    function initLoopVideos() {
        if (window.__teanbrisVideoManagerReady) return;
        window.__teanbrisVideoManagerReady = true;

        const videos = Array.from(document.querySelectorAll('video[data-loop-video], .service-card--video video'));
        if (!videos.length) return;

        const shouldReduceMedia = prefersReducedMotion || prefersLowData;
        if (shouldReduceMedia) {
            document.body.classList.add('reduced-media-mode');
        }

        const isCriticalVideo = (video) => {
            return video.id === 'hero-video' ||
                video.id === 'brand-reel-video' ||
                video.classList.contains('brand-reel__video');
        };

        const forcePlay = (video) => {
            if (!video) return;
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            video.play().catch(() => { });
        };

        const maybePause = (video) => {
            if (!video || isCriticalVideo(video)) return;
            video.pause();
        };

        const visibleVideos = new Set();

        if (canUseIntersectionObserver) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    const video = entry.target;

                    if (entry.isIntersecting) {
                        visibleVideos.add(video);
                        if (!isCriticalVideo(video) && video.preload !== 'metadata') {
                            video.preload = 'metadata';
                            video.load();
                        }

                        if (shouldReduceMedia && !isCriticalVideo(video)) {
                            maybePause(video);
                        } else {
                            forcePlay(video);
                        }
                    } else {
                        visibleVideos.delete(video);
                        maybePause(video);
                    }
                });
            }, {
                threshold: 0.15,
                rootMargin: '220px 0px'
            });

            videos.forEach((video) => {
                if (!isCriticalVideo(video)) {
                    video.preload = 'none';
                }

                if (shouldReduceMedia && !isCriticalVideo(video)) {
                    video.preload = 'none';
                    maybePause(video);
                    return;
                }

                if (video.readyState >= 2) {
                    forcePlay(video);
                }

                video.addEventListener('loadeddata', () => forcePlay(video));
                video.addEventListener('pause', () => {
                    if (!document.hidden && visibleVideos.has(video)) {
                        forcePlay(video);
                    }
                });
                video.addEventListener('ended', () => {
                    video.currentTime = 0;
                    forcePlay(video);
                });

                observer.observe(video);
            });
        } else {
            videos.forEach((video) => {
                if (shouldReduceMedia && !isCriticalVideo(video)) {
                    maybePause(video);
                    return;
                }
                forcePlay(video);
            });
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                videos.forEach((video) => maybePause(video));
                return;
            }

            videos.forEach((video) => {
                if (shouldReduceMedia && !isCriticalVideo(video)) return;
                forcePlay(video);
            });
        });
    }

    function initStickyCTA() {
        const stickyCta = document.getElementById('sticky-cta');
        const stickyRegister = document.getElementById('sticky-register');
        if (!stickyCta && !stickyRegister) return;

        let stickyTicking = false;
        window.addEventListener('scroll', () => {
            if (!stickyTicking) {
                requestAnimationFrame(() => {
                    if (window.pageYOffset > window.innerHeight * 0.8) {
                        if (stickyCta) stickyCta.classList.add('visible');
                        if (stickyRegister) stickyRegister.classList.add('visible');
                    } else {
                        if (stickyCta) stickyCta.classList.remove('visible');
                        if (stickyRegister) stickyRegister.classList.remove('visible');
                    }
                    stickyTicking = false;
                });
                stickyTicking = true;
            }
        }, { passive: true });
    }


    function initBackToTop() {
        let button = document.getElementById('back-to-top');
        if (!button) {
            button = document.createElement('button');
            button.id = 'back-to-top';
            button.className = 'back-to-top';
            button.type = 'button';
            button.setAttribute('aria-label', 'Back to top');
            button.innerHTML = '<span class="back-to-top__arrow" aria-hidden="true">^</span><span>Top</span>';
            document.body.appendChild(button);
        }

        button.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
        });

        let tick = false;
        window.addEventListener('scroll', () => {
            if (!tick) {
                requestAnimationFrame(() => {
                    if (window.pageYOffset > window.innerHeight) {
                        button.classList.add('visible');
                    } else {
                        button.classList.remove('visible');
                    }
                    tick = false;
                });
                tick = true;
            }
        }, { passive: true });
    }

    function initPageTransitions() {
        const links = document.querySelectorAll('a[href]');
        links.forEach((link) => {
            const href = link.getAttribute('href');
            if (!href) return;
            if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
            if (link.getAttribute('target') === '_blank') return;
            if (link.hasAttribute('download')) return;

            let destination;
            try {
                destination = new URL(href, window.location.href);
            } catch (_) {
                return;
            }

            if (destination.origin !== window.location.origin) return;

            const hasFileExtension = /\.[a-z0-9]+$/i.test(destination.pathname);
            const isHtmlPage = destination.pathname.endsWith('.html') || destination.pathname === '/' || !hasFileExtension;
            if (!isHtmlPage) return;

            link.addEventListener('click', (event) => {
                if (event.defaultPrevented) return;
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

                const currentNoHash = window.location.href.split('#')[0];
                const destinationNoHash = destination.href.split('#')[0];
                if (currentNoHash === destinationNoHash && destination.hash) return;

                event.preventDefault();
                document.body.classList.add('page-exit');
                setTimeout(() => {
                    window.location.href = destination.href;
                }, 220);
            });
        });
    }

    function initParallax() {
        if (isMobileViewport() || prefersReducedMotion) return;

        const heroContent = document.querySelector('.hero-content');
        if (!heroContent) return;

        let lastScrollY = 0;
        let tick = false;

        window.addEventListener('scroll', () => {
            lastScrollY = window.pageYOffset;
            if (!tick) {
                requestAnimationFrame(() => {
                    if (lastScrollY < window.innerHeight) {
                        const translateY = lastScrollY * 0.08;
                        const opacity = 1 - (lastScrollY / window.innerHeight) * 0.5;
                        heroContent.style.transform = 'translateY(' + translateY + 'px)';
                        heroContent.style.opacity = String(Math.max(0, opacity));
                    }
                    tick = false;
                });
                tick = true;
            }
        }, { passive: true });
    }

    function initMediaOptimizations() {
        const images = Array.from(document.querySelectorAll('img'));
        images.forEach((img, index) => {
            const isPrimaryLogo = img.classList.contains('logo-img') || Boolean(img.closest('.nav-logo'));
            if (!img.hasAttribute('decoding')) {
                img.setAttribute('decoding', 'async');
            }
            if (!img.hasAttribute('loading')) {
                img.setAttribute('loading', (isPrimaryLogo && index === 0) ? 'eager' : 'lazy');
            }
            if (!img.hasAttribute('fetchpriority') && isPrimaryLogo && index === 0) {
                img.setAttribute('fetchpriority', 'high');
            }

            const src = img.getAttribute('src') || '';
            if (!src || /^https?:\/\//i.test(src)) return;
            if (!/\.(png|jpe?g)$/i.test(src)) return;
            if (!/(logo\.png|logo\.jpg|footer-logo\.jpg)$/i.test(src)) return;

            const webpSrc = src.replace(/\.(png|jpe?g)$/i, '.webp');
            const fallbackSrc = src;
            img.addEventListener('error', () => {
                if (img.getAttribute('src') === webpSrc) {
                    img.setAttribute('src', fallbackSrc);
                }
            }, { once: true });
            img.setAttribute('src', webpSrc);
        });

        document.querySelectorAll('iframe').forEach((iframe) => {
            if (!iframe.hasAttribute('loading')) {
                iframe.setAttribute('loading', 'lazy');
            }
        });

        const videos = Array.from(document.querySelectorAll('video'));
        videos.forEach((video) => {
            const isCritical = video.id === 'hero-video' ||
                video.id === 'brand-reel-video' ||
                video.classList.contains('brand-reel__video') ||
                video.classList.contains('hero-video');

            if (!isCritical) {
                video.removeAttribute('autoplay');
            }

            if (!video.querySelector('track[kind=\"captions\"]')) {
                const track = document.createElement('track');
                track.kind = 'captions';
                track.label = 'No spoken audio';
                track.srclang = 'en';
                track.src = '/captions/empty.vtt';
                track.default = true;
                video.appendChild(track);
            }
        });
    }

    function loadScriptOnce(src, id) {
        if (!src) return;
        if (id && document.getElementById(id)) return;
        const existing = document.querySelector(`script[src=\"${src}\"]`);
        if (existing) return;

        const script = document.createElement('script');
        script.src = src;
        script.defer = true;
        if (id) script.id = id;
        document.body.appendChild(script);
    }

    function loadStylesheetOnce(href, id) {
        if (!href) return;
        if (id && document.getElementById(id)) return;
        const existing = document.querySelector(`link[rel=\"stylesheet\"][href=\"${href}\"]`);
        if (existing) return;

        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        if (id) link.id = id;
        document.head.appendChild(link);
    }

    function initDeferredScripts() {
        const schedule = (fn) => {
            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(fn, { timeout: 4500 });
            } else {
                setTimeout(fn, 3500);
            }
        };

        if (!prefersLowData && !prefersReducedMotion) {
            schedule(() => {
                loadStylesheetOnce('chatbot.css', 'deferred-chatbot-style');
                loadScriptOnce('chatbot.js', 'deferred-chatbot-script');
            });
        }
    }

    function initAnalyticsTracking() {
        const ctaSelector = [
            '#cta-start-project',
            '#sticky-cta',
            '.btn',
            '.card-link',
            '.link-arrow'
        ].join(', ');

        document.querySelectorAll(ctaSelector).forEach((element) => {
            element.addEventListener('click', () => {
                const label = element.textContent ? element.textContent.trim().slice(0, 80) : 'cta_click';
                const href = element.getAttribute('href') || '';
                trackEvent('cta_click', {
                    event_category: 'engagement',
                    event_label: label,
                    destination: href
                });
            });
        });

        const depthMilestones = [25, 50, 75, 100];
        const seenDepth = new Set();
        window.addEventListener('scroll', () => {
            const total = document.documentElement.scrollHeight - window.innerHeight;
            if (total <= 0) return;
            const depth = Math.min(100, Math.round((window.scrollY / total) * 100));
            depthMilestones.forEach((point) => {
                if (depth >= point && !seenDepth.has(point)) {
                    seenDepth.add(point);
                    trackEvent('scroll_depth', {
                        event_category: 'engagement',
                        event_label: `${point}%`,
                        value: point
                    });
                }
            });
        }, { passive: true });
    }

    function initContactFormMarker() {
        const form = document.getElementById('contact-form');
        if (!form) return;
        form.dataset.formReady = 'true';

        if (!form.querySelector('input[name=\"website\"]')) {
            const honeypot = document.createElement('input');
            honeypot.type = 'text';
            honeypot.name = 'website';
            honeypot.autocomplete = 'off';
            honeypot.tabIndex = -1;
            honeypot.className = 'visually-hidden';
            honeypot.setAttribute('aria-hidden', 'true');
            form.appendChild(honeypot);
        }

        if (!form.querySelector('input[name=\"formStartedAt\"]')) {
            const formStartedAt = document.createElement('input');
            formStartedAt.type = 'hidden';
            formStartedAt.name = 'formStartedAt';
            formStartedAt.value = String(Date.now());
            form.appendChild(formStartedAt);
        }
    }

    function init() {
        initSkipLink();
        initNavigation();
        initMediaOptimizations();
        initHeroVideo();
        initBrandReel();
        initLoopVideos();
        initCursorGlow();
        initVideoPortfolio();
        initScrollReveal();
        initWorkflowSequence();
        initCounterAnimation();
        initStickyCTA();
        initBackToTop();
        initPageTransitions();
        initParallax();
        initAnalyticsTracking();
        initContactFormMarker();
        initDeferredScripts();
        console.log('Teanbris Studio core initialized');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.addEventListener('pageshow', (event) => {
        if (!event.persisted) return;
        document.body.classList.remove('page-exit');
        document.body.classList.add('page-loaded');
    });
})();
