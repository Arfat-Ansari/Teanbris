const fs = require('fs');
const path = 'public/js/motion.js';
let t = fs.readFileSync(path, 'utf8');

// Replace initStickyStack with exact pinned stack per spec §4.4
const oldStack = t.match(/function initStickyStack\(\) \{[\s\S]*?\n  \}\n/);
if (!oldStack) {
  console.log('initStickyStack not found');
} else {
  const newStack = `function initStickyStack() {
    var stack = document.getElementById('delivery-stack');
    if (!stack || reduced || !hasGsap()) return;
    var cards = Array.prototype.slice.call(stack.querySelectorAll('.service-card'));
    if (cards.length < 2) return;

    var mm = gsap.matchMedia();

    // Desktop: pinned sticky-stack (spec §4.4)
    mm.add('(min-width: 1024px)', function () {
      var viewport = stack;
      function buildStackTimeline() {
        var tl = gsap.timeline({ defaults: { ease: 'none' } });
        cards.forEach(function (card, i) {
          if (i === 0) return;
          tl.fromTo(card,
            { yPercent: 100, scale: 0.94, opacity: 0.4 },
            { yPercent: 0, scale: 1, opacity: 1 },
            i - 1
          ).to(cards[i - 1], { scale: 0.96, opacity: 0.45, filter: 'blur(3px)' }, i - 1);
        });
        return tl;
      }

      // Stack cards absolutely inside a pinned viewport
      stack.style.position = 'relative';
      stack.style.minHeight = '70vh';
      cards.forEach(function (card, i) {
        card.style.position = i === 0 ? 'relative' : 'absolute';
        card.style.inset = i === 0 ? '' : '0';
        card.style.width = i === 0 ? '' : '100%';
        card.style.willChange = 'transform, opacity, filter';
      });

      var st = ScrollTrigger.create({
        trigger: stack,
        start: 'top top',
        end: function () { return '+=' + (cards.length * window.innerHeight * 0.8); },
        pin: viewport,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        animation: buildStackTimeline(),
        onLeave: function () {
          cards.forEach(function (c) { c.style.willChange = 'auto'; });
        }
      });

      return function () {
        st.kill();
        cards.forEach(function (card, i) {
          card.style.position = '';
          card.style.inset = '';
          card.style.width = '';
          card.style.willChange = '';
          gsap.set(card, { clearProps: 'transform,opacity,filter,scale' });
        });
        stack.style.minHeight = '';
      };
    });

    // Mobile: simple T2 reveals (spec §4.4 fallback)
    mm.add('(max-width: 1023px)', function () {
      cards.forEach(function (card) {
        gsap.fromTo(card,
          { opacity: 0 },
          {
            opacity: 1, duration: T.DUR.fast, ease: T.EASE.out,
            scrollTrigger: { trigger: card, start: T.ST_START, once: true }
          }
        );
      });
      return function () {};
    });
  }
`;
  t = t.replace(oldStack[0], newStack);
  console.log('sticky stack replaced');
}

// Add hero timing gate + resize re-split after initHero definition
if (!t.includes('startHeroWhenReady')) {
  t = t.replace(
    '  function initHero() {',
    `  function startHeroWhenReady(run) {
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
    if (!title) return;
    var labelText = title.getAttribute('aria-label') || title.textContent.replace(/\\s+/g, ' ').trim();
    title.setAttribute('aria-label', labelText);
    title.setAttribute('aria-hidden', 'true');
    var source = labelText;
    // Prefer explicit line breaks from original markup if present
    var parts = title.dataset.rawLines
      ? JSON.parse(title.dataset.rawLines)
      : source.split(/\\s{2,}|\\n/);
    if (parts.length < 2) {
      // approximate two-line wrap for the known headline
      var words = source.split(' ');
      var mid = Math.ceil(words.length / 2);
      parts = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    }
    title.innerHTML = parts.map(function (line) {
      return '<span class="hero-line-mask" aria-hidden="true"><span class="hero-line">' + line + '</span></span>';
    }).join('');
  }

  function initHero() {`
  );
  console.log('hero gate added');
}

// Wrap hero body in startHeroWhenReady and add resize re-split
if (!t.includes('startHeroWhenReady(function')) {
  t = t.replace(
    /function initHero\(\) \{\n([\s\S]*?)\n  \}\n/,
    `function initHero() {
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

  function runHeroTimeline(hero) {
$1
  }
`
  );
  console.log('hero wrapped');
}

// Async project cards capped stagger (spec §4.2)
if (!t.includes('initAsyncProjectCards')) {
  t = t.replace(
    '  function refreshAfterFontsAndMedia() {',
    `  function initAsyncProjectCards() {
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

  function refreshAfterFontsAndMedia() {`
  );
  console.log('T2 helpers added');
}

// Call new inits from boot
t = t.replace(
  '    initStickyStack();',
  '    initStickyStack();\n    initAsyncProjectCards();\n    initCapabilityListStagger();\n    initPrincipleGridFade();'
);

fs.writeFileSync(path, t, 'utf8');
console.log('motion.js bytes', t.length);
