/* ============================================
   TEANBRIS STUDIO - Premium Animations JS v2.0
   Handles scroll animations, cursor effects, etc.
   ============================================ */

(function () {
    'use strict';

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    function init() {
        initScrollAnimations();
        initScrollProgress();
        initParallaxEffects();
        initCounterAnimations();
        initMagneticButtons();
        initSmoothAnchorLinks();
    }

    /* =============================================
       SCROLL REVEAL ANIMATIONS
       ============================================= */
    function initScrollAnimations() {
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReducedMotion) return;

        // Get all elements with animation classes
        const animatedElements = document.querySelectorAll(
            '.animate-on-scroll, .animate-left, .animate-right, .animate-zoom, ' +
            '.value-item, .stat-item, .philosophy-quote, ' +
            '.cta-content, .video-card'
        );

        // Intersection Observer for scroll animations
        const observerOptions = {
            root: null,
            rootMargin: '0px 0px -10% 0px',
            threshold: 0.1
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                }
            });
        }, observerOptions);

        animatedElements.forEach(el => {
            if (!el.classList.contains('animate-on-scroll') &&
                !el.classList.contains('animate-left') &&
                !el.classList.contains('animate-right') &&
                !el.classList.contains('animate-zoom')) {
                el.classList.add('animate-on-scroll');
            }
            observer.observe(el);
        });
    }

    /* =============================================
       SCROLL PROGRESS BAR
       ============================================= */
    function initScrollProgress() {
        // Check if one already exists
        if (document.querySelector('.scroll-progress')) return;

        const progressBar = document.createElement('div');
        progressBar.className = 'scroll-progress';
        document.body.appendChild(progressBar);

        let progressTicking = false;
        window.addEventListener('scroll', () => {
            if (!progressTicking) {
                requestAnimationFrame(() => {
                    const scrollTop = window.scrollY;
                    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                    const scrollPercent = (scrollTop / docHeight) * 100;
                    progressBar.style.width = scrollPercent + '%';
                    progressTicking = false;
                });
                progressTicking = true;
            }
        }, { passive: true });
    }

    /* =============================================
       PARALLAX EFFECTS
       ============================================= */
    function initParallaxEffects() {
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReducedMotion) return;

        const parallaxElements = document.querySelectorAll('.parallax-image');
        if (parallaxElements.length === 0) return;

        window.addEventListener('scroll', () => {
            const scrollY = window.scrollY;

            parallaxElements.forEach(el => {
                const speed = el.dataset.speed || 0.3;
                const yPos = -(scrollY * speed);
                el.style.transform = `translateY(${yPos}px)`;
            });
        }, { passive: true });
    }

    /* =============================================
       COUNTER ANIMATIONS (Legacy support)
       ============================================= */
    function initCounterAnimations() {
        const counters = document.querySelectorAll('.stat-value');
        if (counters.length === 0) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const counter = entry.target;
                    const target = counter.textContent;

                    const numMatch = target.match(/^(\d+)(\+?)$/);
                    if (numMatch) {
                        const endValue = parseInt(numMatch[1]);
                        const suffix = numMatch[2] || '';
                        animateCounter(counter, endValue, suffix);
                    }

                    observer.unobserve(counter);
                }
            });
        }, { threshold: 0.5 });

        counters.forEach(counter => {
            observer.observe(counter);
        });
    }

    function animateCounter(element, end, suffix = '') {
        const duration = 2000;
        const start = 0;
        const startTime = performance.now();

        function updateCounter(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            const current = Math.floor(start + (end - start) * easeOutQuart);
            element.textContent = current + suffix;

            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            } else {
                element.textContent = end + suffix;
            }
        }

        requestAnimationFrame(updateCounter);
    }

    /* =============================================
       MAGNETIC BUTTONS
       ============================================= */
    function initMagneticButtons() {
        if ('ontouchstart' in window) return;

        const magneticElements = document.querySelectorAll('.magnetic-btn');
        if (magneticElements.length === 0) return;

        magneticElements.forEach(el => {
            el.addEventListener('mousemove', (e) => {
                const rect = el.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;

                el.style.transform = `translate(${x * 0.15}px, ${y * 0.15}px)`;
            });

            el.addEventListener('mouseleave', () => {
                el.style.transform = 'translate(0, 0)';
            });
        });
    }

    /* =============================================
       SMOOTH SCROLL FOR ANCHOR LINKS
       ============================================= */
    function initSmoothAnchorLinks() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                const targetId = this.getAttribute('href');
                if (targetId === '#') return;

                const target = document.querySelector(targetId);
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
    }

})();
