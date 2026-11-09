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

    function prepareHeroTitle() {
        document.querySelectorAll('.ts-hero-title .line').forEach((line) => {
            if (line.querySelector('.line-inner')) return;
            const inner = document.createElement('span');
            inner.className = 'line-inner';
            while (line.firstChild) inner.appendChild(line.firstChild);
            line.appendChild(inner);
        });
    }

    function startHero() {
        if (started) return;
        started = true;
        prepareHeroTitle();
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

    function initWordReveal() {
        const heading = document.querySelector('[data-word-reveal]');
        if (!heading) return;
        const phrase = heading.textContent.trim();
        heading.textContent = '';
        heading.setAttribute('aria-label', phrase);
        phrase.split(/\s+/).forEach((word, index, words) => {
            const span = document.createElement('span');
            span.className = 'ts-word';
            span.textContent = word;
            span.setAttribute('aria-hidden', 'true');
            span.style.setProperty('--word-index', index);
            heading.appendChild(span);
            if (index < words.length - 1) heading.appendChild(document.createTextNode(' '));
        });
        heading.classList.add('ts-word-ready');

        if (reducedMotion.matches || !('IntersectionObserver' in window)) {
            heading.classList.add('is-visible');
            return;
        }

        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            heading.classList.add('is-visible');
            observer.disconnect();
        }, { rootMargin: '0px 0px -18% 0px', threshold: .2 });
        observer.observe(heading);
        reducedMotion.addEventListener?.('change', (event) => {
            if (event.matches) heading.classList.add('is-visible');
        });
    }

    function initDataObject() {
        const section = document.getElementById('modalities');
        const scene = section?.querySelector('.ts-data-scene');
        const prism = scene?.querySelector('.ts-data-prism');
        const controls = Array.from(scene?.querySelectorAll('[data-data-face]') || []);
        const readoutTitle = scene?.querySelector('.ts-data-readout strong');
        const readoutDetail = scene?.querySelector('.ts-data-readout small');
        const compactObject = window.matchMedia('(max-width: 820px)');
        if (!section || !scene || !prism || !controls.length) return;

        const faces = [
            { title: '01 / Voice', detail: 'Source and speaker context', angle: 0 },
            { title: '02 / Vision', detail: 'Capture and scene variation', angle: -90 },
            { title: '03 / Text', detail: 'Judgment and taxonomy', angle: 90 },
            { title: '04 / Review', detail: 'Approval and delivery record', angle: 180 }
        ];

        let frame = 0;
        let currentAngle = 0;
        let scrollAngle = 0;
        let scrollTilt = -8;
        let scrollLift = 0;
        let explodeProgress = 0;
        let explodeZ = 0;
        let manualAngle = null;
        let pointerActive = false;
        let dragging = false;
        let dragStartX = 0;
        let dragStartAngle = 0;
        let manualSetAt = 0;

        const angularDistance = (first, second) => {
            const distance = Math.abs(first - second) % 360;
            return Math.min(distance, 360 - distance);
        };

        const faceForAngle = (angle) => {
            const normalized = ((angle % 360) + 360) % 360;
            return faces.reduce((best, face, index) => {
                const faceAngle = ((face.angle % 360) + 360) % 360;
                const distance = angularDistance(normalized, faceAngle);
                return distance < best.distance ? { index, distance } : best;
            }, { index: 0, distance: Infinity }).index;
        };

        const setActiveFace = (index) => {
            const face = faces[index];
            scene.dataset.activeFace = String(index);
            if (readoutTitle) readoutTitle.textContent = face.title;
            if (readoutDetail) readoutDetail.textContent = face.detail;
            controls.forEach((control, controlIndex) => {
                const active = controlIndex === index;
                control.classList.toggle('is-active', active);
                control.setAttribute('aria-pressed', String(active));
            });
        };

        const render = (angle, tilt = scrollTilt, lift = scrollLift, explode = explodeProgress, explodeZVal = explodeZ) => {
            currentAngle = angle;
            scene.style.setProperty('--data-turn', `${angle}deg`);
            scene.style.setProperty('--data-tilt', `${tilt}deg`);
            scene.style.setProperty('--data-lift', `${lift}px`);
            scene.style.setProperty('--explode', typeof explode === 'number' ? explode.toFixed(3) : String(explode));
            scene.style.setProperty('--explode-z', typeof explodeZVal === 'number' ? `${explodeZVal.toFixed(1)}px` : String(explodeZVal));
            setActiveFace(faceForAngle(angle));
        };

        const renderRestingState = () => {
            const angle = manualAngle === null ? scrollAngle : manualAngle;
            render(angle, scrollTilt, scrollLift, explodeProgress, explodeZ);
        };

        const updateScrollState = () => {
            frame = 0;
            if (reducedMotion.matches) return;
            const rect = section.getBoundingClientRect();
            const travel = rect.height + window.innerHeight;
            const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / travel));
            scrollAngle = -18 + progress * 378;
            scrollTilt = 10 - progress * 20;
            scrollLift = (progress - .5) * -18;

            // Keep the internal layers legible without pulling the face plates apart on small screens.
            const bell = Math.sin(progress * Math.PI);
            explodeProgress = Math.max(0, Math.min(1, Math.pow(bell, 1.2)));
            explodeZ = explodeProgress * (compactObject.matches ? 0 : 28);

            if (!pointerActive && !dragging && manualAngle === null) renderRestingState();
        };

        const requestScrollUpdate = () => {
            if (frame) return;
            frame = requestAnimationFrame(updateScrollState);
        };

        window.addEventListener('scroll', () => {
            if (manualAngle !== null && !pointerActive && !dragging && performance.now() - manualSetAt > 360) manualAngle = null;
            requestScrollUpdate();
        }, { passive: true });
        window.addEventListener('resize', requestScrollUpdate, { passive: true });

        scene.addEventListener('pointerenter', (event) => {
            if (reducedMotion.matches || event.pointerType !== 'mouse') return;
            pointerActive = true;
        });

        scene.addEventListener('pointermove', (event) => {
            if (reducedMotion.matches || event.target.closest('button')) return;
            if (dragging) {
                render(dragStartAngle + (event.clientX - dragStartX) * .72, scrollTilt, 0, explodeProgress, explodeZ);
                return;
            }
            if (event.pointerType !== 'mouse') return;
            const rect = scene.getBoundingClientRect();
            const horizontal = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
            const vertical = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
            render((.5 - horizontal) * 360, (vertical - .5) * -18, 0, explodeProgress, explodeZ);
        });

        scene.addEventListener('pointerleave', () => {
            if (dragging) return;
            pointerActive = false;
            renderRestingState();
        });

        scene.addEventListener('pointerdown', (event) => {
            if (reducedMotion.matches || event.target.closest('button')) return;
            dragging = true;
            pointerActive = true;
            dragStartX = event.clientX;
            dragStartAngle = currentAngle;
            scene.dataset.dragging = 'true';
            scene.setPointerCapture?.(event.pointerId);
        });

        const finishDrag = (event) => {
            if (!dragging) return;
            dragging = false;
            pointerActive = false;
            manualAngle = currentAngle;
            scene.dataset.dragging = 'false';
            if (scene.hasPointerCapture?.(event.pointerId)) scene.releasePointerCapture(event.pointerId);
        };

        scene.addEventListener('pointerup', finishDrag);
        scene.addEventListener('pointercancel', finishDrag);

        controls.forEach((control, index) => {
            control.addEventListener('click', () => {
                manualAngle = faces[index].angle;
                manualSetAt = performance.now();
                pointerActive = false;
                const selectedExplode = compactObject.matches ? 0 : Math.max(explodeZ, 16);
                render(manualAngle, -8, 0, compactObject.matches ? 0 : Math.max(explodeProgress, 0.35), selectedExplode);
            });
        });

        reducedMotion.addEventListener?.('change', (event) => {
            if (event.matches) {
                manualAngle = faces[faceForAngle(currentAngle)].angle;
                render(manualAngle, -8, 0, 0, 0);
            } else {
                manualAngle = null;
                updateScrollState();
            }
        });

        updateScrollState();
    }

    reducedMotion.addEventListener?.('change', (event) => {
        if (event.matches) finishHero();
    });

    window.addEventListener('pageshow', (event) => {
        if (event.persisted) finishHero();
    });

    function init() {
        initWordReveal();
        startHero();
        initDataObject();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
