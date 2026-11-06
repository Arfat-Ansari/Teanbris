/* Teanbris Studio — Motion controller
   Spec: GSAP 3.13 + ScrollTrigger + Lenis
   T1 hero / T1 counters / T1 sticky stack / T2 reveals / process scrub / marquee / nav / transitions
*/
(function () {
  'use strict';

  var T = window.TEANBRIS_MOTION || {
    DUR: { micro: 0.18, fast: 0.32, base: 0.55, slow: 0.9, cine: 1.4 },
    EASE: { out: 'power3.out', inOut: 'power2.inOut', expo: 'expo.out', linear: 'none' },
    DIST: { sm: 12, md: 24, lg: 64 },
    STAGGER: { tight: 0.05, base: 0.09, loose: 0.14 },
    ST_START: 'top 85%'
  };

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function hasGsap() {
    return typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  }

  function initLenis() {
    if (reduced || typeof Lenis === 'undefined' || !hasGsap()) return null;
    lenis = new Lenis({
      duration: 1.1,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      smoothTouch: false,
      touchMultiplier: 1.5
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(500, 33);
    return lenis;
  }

  function initNav() {
    var navbar = document.getElementById('navbar');
    if (!navbar) return;
    var lastY = 0;
    var prevY = 0;
    navbar.style.transition = 'transform 0.32s cubic-bezier(0.4,0,0.2,1)';
    window.addEventListener('scroll', function () {
      var y = window.scrollY || 0;
      if (Math.abs(y - lastY) < 6) return;
      lastY = y;
      if (y >= 80) navbar.classList.add('scrolled');
      else navbar.classList.remove('scrolled');
      if (y > 400 && y > prevY) navbar.style.transform = 'translateY(-100%)';
      else navbar.style.transform = 'translateY(0)';
      prevY = y;
    }, { passive: true });

    // Mobile menu: clip-path open + lock scroll
    var toggle = document.getElementById('nav-toggle');
    var menu = document.getElementById('nav-menu');
    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        var open = menu.classList.toggle('active');
        toggle.classList.toggle('active', open);
        document.body.classList.toggle('nav-open', open);
        if (!reduced && hasGsap()) {
          gsap.fromTo(menu,
            { clipPath: 'inset(0 0 100% 0)' },
            { clipPath: 'inset(0 0 0% 0)', duration: T.DUR.base, ease: T.EASE.expo });
          gsap.fromTo(menu.querySelectorAll('.nav-link'),
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: T.DUR.fast, stagger: T.STAGGER.base, ease: T.EASE.out });
        }
        if (lenis) {
          if (open) lenis.stop();
          else lenis.start();
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('active')) {
          menu.classList.remove('active');
          toggle.classList.remove('active');
          document.body.classList.remove('nav-open');
          if (lenis) lenis.start();
        }
      });
    }
  }

  function initScrollProgress() {
    if (document.querySelector('.scroll-progress')) return;
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    bar.style.cssText = 'position:fixed;top:0;left:0;height:2px;width:100%;transform-origin:left center;transform:scaleX(0);background:linear-gradient(90deg,#a855f7,#6366f1);z-index:9999;will-change:transform;pointer-events:none;';
    document.body.appendChild(bar);
    if (reduced || !hasGsap()) {
      window.addEventListener('scroll', function () {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
      }, { passive: true });
      return;
    }
    gsap.to(bar, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true }
    });
  }

  function initVideoManager() {
    var videos = Array.prototype.slice.call(document.querySelectorAll('video[data-loop-video], video.section-bg-video, .card-video-bg video'));
    if (!videos.length) return;
    var MAX_PLAY = 2;
    var playing = [];
    function playSafe(v) {
      if (reduced) return;
      if (playing.indexOf(v) === -1 && playing.length >= MAX_PLAY) {
        var old = playing.shift();
        try { old.pause(); } catch (e) {}
      }
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
      if (playing.indexOf(v) === -1) playing.push(v);
    }
    function pauseSafe(v) {
      try { v.pause(); } catch (e) {}
      var i = playing.indexOf(v);
      if (i !== -1) playing.splice(i, 1);
    }
    if (!('IntersectionObserver' in window) || reduced) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) playSafe(entry.target);
        else pauseSafe(entry.target);
      });
    }, { threshold: 0.25 });
    videos.forEach(function (v) {
      v.muted = true; v.playsInline = true;
      if (v.preload === '' || v.preload === 'auto') v.preload = 'none';
      io.observe(v);
    });
  }

  function startHeroWhenReady(run) {
    // Spec: onLoadedData or 400ms timeout — never gate on third-party embed
    var done = false;
    function go() {
      if (done) return;
      done = true;
      run();
    }
    var video = document.querySelector('#hero video, [data-hero="video"] video');
    if (video) {
      if (video.readyState >= 2) go();
      else video.addEventListener('loadeddata', go, { once: true });
    }
    setTimeout(go, 400);
  }

  function reSplitHeroTitle(title) {
    if (!title) return null;
    var labelText = title.getAttribute('aria-label') || title.textContent.replace(/\s+/g, ' ').trim();
    title.setAttribute('aria-label', labelText);
    title.setAttribute('aria-hidden', 'true');

    // Spec §4.1: GSAP SplitText (type lines). Fallback to manual mask if plugin missing.
    if (typeof SplitText !== 'undefined') {
      if (title._split) { try { title._split.revert(); } catch (e) {} }
      var split = new SplitText(title, { type: 'lines', linesClass: 'line' });
      title._split = split;
      split.lines.forEach(function (line) {
        var mask = document.createElement('span');
        mask.className = 'hero-line-mask';
        mask.setAttribute('aria-hidden', 'true');
        line.parentNode.insertBefore(mask, line);
        mask.appendChild(line);
        line.classList.add('hero-line');
      });
      return title.querySelectorAll('.hero-line');
    }

    var parts = labelText.split(/\s{2,}|\n/);
    if (parts.length < 2) {
      var words = labelText.split(' ');
      var mid = Math.ceil(words.length / 2);
      parts = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    }
    title.innerHTML = parts.map(function (line) {
      return '<span class="hero-line-mask" aria-hidden="true"><span class="hero-line">' + line + '</span></span>';
    }).join('');
    return title.querySelectorAll('.hero-line');
  }

  function initHero() {
    var editorialHero = document.querySelector('.hero-editorial-section');
    if (editorialHero) {
      runEditorialHeroTimeline(editorialHero);
      return;
    }

    var hero = document.getElementById('hero') || document.querySelector('.hero');
    if (!hero || reduced || !hasGsap()) return;
    startHeroWhenReady(function () { runHeroTimeline(hero); });
    // Re-split title on resize (spec: mask breaks at new wrap points)
    var title = hero.querySelector('[data-hero="title"]');
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (!title || reduced) return;
        reSplitHeroTitle(title);
        gsap.set(title.querySelectorAll('.hero-line'), { yPercent: 0 });
        if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
      }, 150);
    });
  }

  function runEditorialHeroTimeline(hero) {
    if (!hero) return;
    if (reduced || !hasGsap()) {
      var left = hero.querySelector('.hero-left-text');
      var right = hero.querySelector('.hero-right-text');
      var bigTitle = hero.querySelector('.hero-big-text');
      var rightContent = hero.querySelector('.hero-bottom-right');
      if (left) { left.style.opacity = '1'; left.style.transform = 'none'; }
      if (right) { right.style.opacity = '1'; right.style.transform = 'none'; }
      if (bigTitle) { bigTitle.style.transform = 'none'; }
      if (rightContent) { rightContent.style.opacity = '1'; }
      return;
    }

    var tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

    // 1. Fade up top text (thesis & disciplines)
    tl.from(hero.querySelectorAll('.text-anim'), {
      y: 20,
      opacity: 0,
      duration: 1.1,
      stagger: 0.18,
      delay: 0.1
    });

    // 2. Slide up huge title from overflow hidden
    tl.from(hero.querySelectorAll('.title-anim'), {
      yPercent: 100,
      duration: 1.2,
      ease: 'power4.out'
    }, '-=0.8');

    // 3. Fade in bottom right content (preview card & lines)
    tl.from(hero.querySelectorAll('.content-anim'), {
      opacity: 0,
      y: 20,
      duration: 0.9,
      ease: 'power2.out'
    }, '-=0.8');
  }

  function runHeroTimeline(hero) {
    if (!hero || reduced || !hasGsap()) return;

    var content = hero.querySelector('[data-hero="content"]') || hero.querySelector('.hero-content');
    var eyebrow = hero.querySelector('[data-hero="eyebrow"]');
    var title = hero.querySelector('[data-hero="title"]') || hero.querySelector('.hero-title');
    var body = hero.querySelector('[data-hero="body"]');
    var cta = hero.querySelector('[data-hero="cta"]');
    var chips = hero.querySelectorAll('[data-hero="chip"]');
    var cue = hero.querySelector('[data-hero="scrollcue"]');
    var videoWrap = hero.querySelector('[data-hero="video"]');
    var veil = hero.querySelector('[data-hero="veil"]');

    if (title && !title.dataset.split) {
      title.dataset.split = '1';
      reSplitHeroTitle(title);
    }

    var lines = title ? title.querySelectorAll('.hero-line') : [];
    var tl = gsap.timeline({ defaults: { ease: T.EASE.expo }, delay: 0.12 });

    if (veil) gsap.set(veil, { opacity: 1 });
    if (lines.length) gsap.set(lines, { yPercent: 108 });
    if (eyebrow) gsap.set(eyebrow, { opacity: 0 });
    if (body) gsap.set(body, { opacity: 0, y: T.DIST.sm });
    if (cta) gsap.set(cta.children, { opacity: 0, y: T.DIST.sm });
    if (chips.length) gsap.set(chips, { opacity: 0 });
    if (cue) gsap.set(cue, { opacity: 0 });

    if (veil) tl.fromTo(veil, { opacity: 1 }, { opacity: 0.25, duration: T.DUR.cine }, 0);
    if (lines.length) tl.to(lines, { yPercent: 0, duration: T.DUR.slow, stagger: T.STAGGER.base }, 0.15);
    if (eyebrow) tl.to(eyebrow, { opacity: 1, duration: T.DUR.base }, '-=0.7');
    if (body) tl.to(body, { opacity: 1, y: 0, duration: T.DUR.base }, '-=0.5');
    if (cta && cta.children.length) tl.to(cta.children, { opacity: 1, y: 0, duration: T.DUR.fast, stagger: T.STAGGER.tight }, '-=0.35');
    if (chips.length) tl.to(chips, { opacity: 1, duration: T.DUR.fast, stagger: T.STAGGER.base }, '-=0.25');
    if (cue) tl.to(cue, { opacity: 1, duration: T.DUR.fast }, '-=0.1');

    if (cue) {
      var cueTween = gsap.to(cue, { y: 6, duration: 2, ease: 'sine.inOut', repeat: -1, yoyo: true });
      window.addEventListener('scroll', function onFirst() {
        if ((window.scrollY || 0) > 100) {
          cueTween.kill();
          window.removeEventListener('scroll', onFirst);
        }
      }, { passive: true });
    }

    if (videoWrap && content) {
      gsap.timeline({
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 }
      })
        .to(videoWrap, { yPercent: 18, scale: 1.08, ease: 'none' }, 0)
        .to(content, { yPercent: -24, opacity: 0, ease: 'none' }, 0)
        .to(veil || content, { opacity: veil ? 0.85 : 0, ease: 'none' }, 0);
    }
  }

  function Reveal(el, opts) {
    // Spec §10 reusable primitive (static-site equivalent)
    if (!el || reduced || !hasGsap()) return null;
    opts = opts || {};
    var y = opts.y != null ? opts.y : T.DIST.sm;
    var duration = opts.duration || T.DUR.fast;
    var delay = opts.delay || 0;
    var start = opts.start || T.ST_START;
    var fadeOnly = opts.opacityOnly || y === 0;
    return gsap.fromTo(el,
      fadeOnly ? { opacity: 0 } : { opacity: 0, y: y },
      {
        opacity: 1, y: 0, duration: duration, delay: delay, ease: T.EASE.out,
        onComplete: function () {
          el.classList.add('revealed');
          gsap.set(el, { clearProps: 'transform' });
        },
        scrollTrigger: { trigger: el, start: start, once: true }
      }
    );
  }
  window.TeanbrisReveal = Reveal;

  function initT2Reveals() {
    var els = Array.prototype.slice.call(document.querySelectorAll('.reveal-on-scroll, [data-reveal]'));
    if (!els.length) return;
    if (reduced || !hasGsap()) {
      els.forEach(function (el) {
        el.classList.add('revealed');
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    // Principle/why grids use opacity-only batch (initPrincipleGridFade)
    var batchEls = els.filter(function (el) {
      return !el.closest('.why-grid, .values-grid, .principles-grid');
    });

    // Spec §7: batch T2 reveals instead of one trigger per card
    if (ScrollTrigger.batch) {
      gsap.set(batchEls, { opacity: 0, y: T.DIST.sm });
      ScrollTrigger.batch(batchEls, {
        interval: 0.08,
        batchMax: 6,
        once: true,
        start: T.ST_START,
        onEnter: function (batch) {
          batch.forEach(function (el, i) {
            var delay = (parseInt(el.dataset.delay, 10) || 0) / 1000 + i * T.STAGGER.base;
            gsap.to(el, {
              opacity: 1, y: 0, duration: T.DUR.fast, delay: Math.min(delay, 0.5), ease: T.EASE.out,
              onComplete: function () {
                el.classList.add('revealed');
                gsap.set(el, { clearProps: 'transform' });
              }
            });
          });
        }
      });
      return;
    }

    batchEls.forEach(function (el) {
      Reveal(el, {
        y: el.dataset.reveal === 'fade' ? 0 : T.DIST.sm,
        delay: (parseInt(el.dataset.delay, 10) || 0) / 1000
      });
    });
  }

  function initCounters() {
    var counters = document.querySelectorAll('[data-counter], .stat-number[data-target]');
    if (!counters.length) return;
    if (reduced || !hasGsap()) {
      counters.forEach(function (el) {
        el.textContent = Number(el.dataset.counter || el.dataset.target || 0).toLocaleString('en-IN');
      });
      return;
    }
    counters.forEach(function (el, i) {
      el.style.fontVariantNumeric = 'tabular-nums';
      var target = Number(el.dataset.counter || el.dataset.target) || 0;
      var sample = target.toLocaleString('en-IN');
      el.style.minWidth = (sample.length * 0.62) + 'ch';
      el.setAttribute('aria-hidden', 'true');
      if (!el.nextElementSibling || !el.nextElementSibling.classList.contains('sr-only')) {
        var sr = document.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = sample;
        sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);';
        el.parentNode.insertBefore(sr, el.nextSibling);
      }
    });

    // Spec §4.6: ONE trigger for the metrics block, not one per counter
    var metricsRoot = document.getElementById('metrics') || counters[0].closest('section') || counters[0];
    ScrollTrigger.create({
      trigger: metricsRoot,
      start: 'top 70%',
      once: true,
      onEnter: function () {
        counters.forEach(function (el, i) {
          var target = Number(el.dataset.counter || el.dataset.target) || 0;
          var proxy = { val: 0 };
          gsap.to(proxy, {
            val: target, duration: 1.6, delay: i * 0.12, ease: 'power2.out',
            onUpdate: function () { el.textContent = Math.round(proxy.val).toLocaleString('en-IN'); }
          });
        });
      }
    });
  }

  function initProcessStrip() {
    // Sequential lighting animation is driven by script.js initWorkflowSequence() and CSS keyframes
    var seq = document.querySelector('[data-workflow-sequence]');
    if (!seq) return;
  }

  function initStickyStack() {
    var stack = document.getElementById('delivery-stack');
    if (!stack || reduced || !hasGsap()) return;
    var cards = Array.prototype.slice.call(stack.querySelectorAll('.service-card'));
    if (cards.length < 1) return;

    // Responsive, high-performance stagger reveal without laggy pinning or blur
    gsap.fromTo(cards,
      { opacity: 0, y: 28 },
      {
        opacity: 1,
        y: 0,
        duration: T.DUR.medium || 0.6,
        stagger: 0.1,
        ease: T.EASE.out || 'power2.out',
        scrollTrigger: {
          trigger: stack,
          start: 'top 85%',
          once: true
        }
      }
    );
  }

  function initSectionParallax() {
    var ctaVideo = document.querySelector('#cta-section [data-parallax], #cta-section .section-bg-video');
    if (ctaVideo && !ctaVideo.dataset.parallax) ctaVideo.dataset.parallax = '-12';

    if (reduced || !hasGsap()) return;
    document.querySelectorAll('[data-parallax]').forEach(function (el) {
      var amount = Number(el.dataset.parallax) || -10;
      gsap.to(el, {
        yPercent: amount, ease: 'none',
        scrollTrigger: {
          trigger: el.closest('section') || el,
          start: 'top bottom', end: 'bottom top', scrub: 1
        }
      });
    });
  }

  function initTechMarquee() {
    var track = document.querySelector('[data-marquee]');
    if (!track || reduced || !hasGsap()) return;
    track.innerHTML = track.innerHTML + track.innerHTML;
    var tween = gsap.to(track, { xPercent: -50, duration: 32, ease: 'none', repeat: -1 });
    track.addEventListener('mouseenter', function () { tween.pause(); });
    track.addEventListener('mouseleave', function () { tween.play(); });
    ScrollTrigger.create({
      trigger: track, start: 'top bottom', end: 'bottom top',
      onToggle: function (self) { if (self.isActive) tween.play(); else tween.pause(); }
    });
  }

  function initPortfolioHover() {
    var cards = document.querySelectorAll('.portfolio-card, .video-card, .service-card--video');
    if (!cards.length) return;
    var canHover = window.matchMedia('(hover: hover)').matches;
    cards.forEach(function (card) {
      var vid = card.querySelector('video');
      if (!vid) return;
      if (canHover && !reduced) {
        card.addEventListener('mouseenter', function () {
          gsap.to(card, { scale: 1.02, duration: T.DUR.micro, ease: T.EASE.out });
          var p = vid.play(); if (p && p.catch) p.catch(function () {});
        });
        card.addEventListener('mouseleave', function () {
          gsap.to(card, { scale: 1, duration: T.DUR.micro, ease: T.EASE.out });
          try { vid.pause(); vid.currentTime = 0; } catch (e) {}
        });
      }
    });

    // Spec §4.7 mobile: IO threshold 0.6, one card at a time
    if (!canHover && !reduced && 'IntersectionObserver' in window) {
      var active = null;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var v = entry.target.querySelector('video');
          if (!v) return;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            if (active && active !== v) {
              try { active.pause(); active.currentTime = 0; } catch (e) {}
            }
            active = v;
            var p = v.play(); if (p && p.catch) p.catch(function () {});
          } else {
            try { v.pause(); v.currentTime = 0; } catch (e) {}
            if (active === v) active = null;
          }
        });
      }, { threshold: [0, 0.6, 1] });
      cards.forEach(function (card) { io.observe(card); });
    }
  }

  function initPageTransitions() {
    var overlay = document.getElementById('page-transition');
    if (!overlay || reduced) return;
    if (sessionStorage.getItem('teanbris-enter') === '1') {
      sessionStorage.removeItem('teanbris-enter');
      if (hasGsap()) {
        gsap.fromTo(overlay, { yPercent: 0, opacity: 1 }, {
          yPercent: -100, opacity: 0, duration: T.DUR.base, ease: T.EASE.inOut,
          onComplete: function () { overlay.style.display = 'none'; }
        });
      } else {
        overlay.style.display = 'none';
      }
    } else {
      overlay.style.display = 'none';
    }

    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || a.target === '_blank' || href.indexOf('mailto:') === 0 || href.indexOf('http') === 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!hasGsap()) return;
      e.preventDefault();
      sessionStorage.setItem('teanbris-enter', '1');
      gsap.fromTo(overlay,
        { yPercent: 100, opacity: 1, display: 'block' },
        {
          yPercent: 0, duration: T.DUR.fast, ease: T.EASE.inOut,
          onComplete: function () { window.location.href = href; }
        }
      );
    });
  }

  function initCtaAndFooterHover() {
    if (reduced || !hasGsap()) return;
    document.querySelectorAll('.cta-card .btn, .hero-cta-primary').forEach(function (btn) {
      if (btn.dataset.wipe) return;
      btn.dataset.wipe = '1';
      btn.style.position = 'relative';
      btn.style.overflow = 'hidden';
      var wipe = document.createElement('span');
      wipe.setAttribute('aria-hidden', 'true');
      wipe.style.cssText = 'position:absolute;inset:0;background:rgba(255,255,255,0.14);transform:scaleX(0);transform-origin:left;pointer-events:none;';
      btn.appendChild(wipe);
      btn.addEventListener('mouseenter', function () {
        gsap.to(wipe, { scaleX: 1, duration: T.DUR.micro, ease: T.EASE.out });
      });
      btn.addEventListener('mouseleave', function () {
        gsap.to(wipe, { scaleX: 0, duration: T.DUR.micro, ease: T.EASE.out, transformOrigin: 'right' });
      });
    });
  }

  function initAsyncProjectCards() {
    var grid = document.getElementById('homepage-projects-grid');
    if (!grid) return;
    if (reduced || !hasGsap()) return;

    function animateCards() {
      var cards = grid.querySelectorAll('.project-card, .home-project-card, .portal-project-card, article');
      if (!cards.length) return;
      gsap.fromTo(cards,
        { opacity: 0, y: T.DIST.sm },
        {
          opacity: 1, y: 0, duration: T.DUR.fast, ease: T.EASE.out,
          stagger: { each: T.STAGGER.base, from: 'start', amount: 0.5 },
          overwrite: true
        }
      );
    }

    if ('MutationObserver' in window) {
      var mo = new MutationObserver(function (muts) {
        var added = muts.some(function (m) { return m.addedNodes && m.addedNodes.length; });
        if (added) animateCards();
      });
      mo.observe(grid, { childList: true, subtree: true });
    }
  }

  function initCapabilityListStagger() {
    // Spec §4.3: opacity + x:-DIST.sm, stagger base — list items only
    var lists = document.querySelectorAll('.service-list, .step-deliverables');
    if (!lists.length || reduced || !hasGsap()) return;
    lists.forEach(function (list) {
      var items = list.querySelectorAll('li');
      if (!items.length) return;
      gsap.fromTo(items,
        { opacity: 0, x: -T.DIST.sm },
        {
          opacity: 1, x: 0, duration: T.DUR.fast, ease: T.EASE.out,
          stagger: T.STAGGER.base,
          scrollTrigger: { trigger: list, start: T.ST_START, once: true }
        }
      );
    });
  }

  function initPrincipleGridFade() {
    // Spec §4.8: opacity only, no y
    var grids = document.querySelectorAll('.values-grid, .why-grid, .principles-grid');
    if (!grids.length || reduced || !hasGsap()) return;
    grids.forEach(function (grid) {
      var kids = grid.querySelectorAll('.value-card, .why-card, .principle-tilt-card');
      if (!kids.length) return;
      gsap.fromTo(kids,
        { opacity: 0 },
        {
          opacity: 1, duration: T.DUR.fast, ease: T.EASE.out,
          stagger: { each: 0.07, from: 'start' },
          scrollTrigger: { trigger: grid, start: T.ST_START, once: true }
        }
      );
    });
  }

  function initLinkPrefetch() {
    // Spec §5.3: prefetch on link hover (static-site equivalent of next/link prefetch)
    if (!('HTMLScriptElement' in window)) return;
    var prefetched = {};
    function prefetch(url) {
      if (!url || prefetched[url]) return;
      if (url.charAt(0) === '#' || url.indexOf('mailto:') === 0 || url.indexOf('http') === 0) return;
      prefetched[url] = true;
      var l = document.createElement('link');
      l.rel = 'prefetch';
      l.href = url;
      l.as = 'document';
      document.head.appendChild(l);
    }
    document.addEventListener('mouseover', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (a) prefetch(a.getAttribute('href'));
    }, { passive: true });
  }

  function initCubertoDividersAndAccordion() {
    if (typeof gsap === 'undefined') return;

    // 1. Cuberto Interactive SVG Divider Lines
    document.querySelectorAll('.cb-divider').forEach(function (el) {
      var w = el.offsetWidth || 800;
      var d = 'M0,100 Q' + (w / 2) + ',100 ' + w + ',100';
      el.innerHTML = '<svg><path d="' + d + '"/></svg>';
      var svg = el.querySelector('svg');
      var path = el.querySelector('path');
      if (!svg || !path) return;

      gsap.set(svg, { transformOrigin: 'left center' });
      if (typeof ScrollTrigger !== 'undefined') {
        gsap.from(svg, {
          scaleX: 0,
          duration: 1.8,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 95%',
            toggleActions: 'play none none none'
          }
        });
      }

      var defaultD = d;
      var isHovering = false;
      var wobbleTl = null;

      el.addEventListener('mouseenter', function () {
        isHovering = true;
        if (el.parentElement) el.parentElement.classList.add('is-hovered');

        wobbleTl = gsap.timeline({ repeat: -1, yoyo: true });
        wobbleTl.to(path, {
          attr: { d: 'M0,100 Q' + (w * 0.3) + ',70 ' + w + ',100' },
          duration: 0.35,
          ease: 'sine.inOut'
        });
        wobbleTl.to(path, {
          attr: { d: 'M0,100 Q' + (w * 0.7) + ',130 ' + w + ',100' },
          duration: 0.35,
          ease: 'sine.inOut'
        });
      });

      el.addEventListener('mousemove', function (e) {
        if (!isHovering) return;
        var rect = svg.getBoundingClientRect();
        var mx = e.clientX - rect.left;
        var my = e.clientY - rect.top;
        var cpY = 2 * my - 200;

        gsap.killTweensOf(path);
        var newD = 'M0,100 Q' + mx + ',' + cpY + ' ' + w + ',100';
        gsap.to(path, { attr: { d: newD }, duration: 0.1, overwrite: true });
      });

      el.addEventListener('mouseleave', function () {
        isHovering = false;
        if (el.parentElement) el.parentElement.classList.remove('is-hovered');
        if (wobbleTl) { wobbleTl.kill(); wobbleTl = null; }
        gsap.to(path, {
          attr: { d: defaultD },
          duration: 1.4,
          ease: 'elastic.out(1.2, 0.15)'
        });
      });

      window.addEventListener('resize', function () {
        w = el.offsetWidth || 800;
        defaultD = 'M0,100 Q' + (w / 2) + ',100 ' + w + ',100';
        if (!isHovering) {
          path.setAttribute('d', defaultD);
        }
      }, { passive: true });
    });

    // 2. Service Accordion Interactions
    var serviceBoxes = document.querySelectorAll('.service-box');
    serviceBoxes.forEach(function (box) {
      box.addEventListener('mouseenter', function () {
        if (window.innerWidth > 768) {
          serviceBoxes.forEach(function (b) {
            if (b !== box) b.classList.remove('is-active');
          });
          box.classList.add('is-active');
        }
      });

      box.addEventListener('click', function () {
        var wasActive = box.classList.contains('is-active');
        serviceBoxes.forEach(function (b) { b.classList.remove('is-active'); });
        if (!wasActive) box.classList.add('is-active');
      });
    });
  }

  function refreshAfterFontsAndMedia() {
    if (!hasGsap()) return;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    }
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    var grid = document.getElementById('homepage-projects-grid');
    if (grid && 'MutationObserver' in window) {
      var mo = new MutationObserver(function () { ScrollTrigger.refresh(); });
      mo.observe(grid, { childList: true, subtree: true });
    }
  }

  function boot() {
    if (hasGsap()) gsap.registerPlugin(ScrollTrigger);

    // Spec §2.2 cleanup contract — one scoped context, reverted on pagehide
    if (hasGsap() && gsap.context) {
      var ctx = gsap.context(function () {
        if (!reduced) initLenis();
        initNav();
        initScrollProgress();
        initVideoManager();
        initHero();
        initT2Reveals();
        initCounters();
        initProcessStrip();
        initStickyStack();
        initAsyncProjectCards();
        initCapabilityListStagger();
        initPrincipleGridFade();
        initSectionParallax();
        initTechMarquee();
        initPortfolioHover();
        initPageTransitions();
        initLinkPrefetch();
        initCtaAndFooterHover();
        initCubertoDividersAndAccordion();
        refreshAfterFontsAndMedia();
      });
      window.addEventListener('pagehide', function () {
        try { ctx.revert(); } catch (e) {}
      });
    } else {
      if (!reduced) initLenis();
      initNav();
      initScrollProgress();
      initVideoManager();
      initHero();
      initT2Reveals();
      initCounters();
      initProcessStrip();
      initStickyStack();
      initAsyncProjectCards();
      initCapabilityListStagger();
      initPrincipleGridFade();
      initSectionParallax();
      initTechMarquee();
      initPortfolioHover();
      initPageTransitions();
      initLinkPrefetch();
      initCtaAndFooterHover();
      initCubertoDividersAndAccordion();
      refreshAfterFontsAndMedia();
    }
  }

  ready(boot);
})();
