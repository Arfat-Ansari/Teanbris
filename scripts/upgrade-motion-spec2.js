const fs = require('fs');
const p = 'public/js/motion.js';
let t = fs.readFileSync(p, 'utf8');

// --- Replace reSplitHeroTitle + hero split to use SplitText when available ---
const oldSplit = t.match(/function reSplitHeroTitle\(title\) \{[\s\S]*?\n  \}\n/);
if (oldSplit) {
  t = t.replace(oldSplit[0], `function reSplitHeroTitle(title) {
    if (!title) return null;
    var labelText = title.getAttribute('aria-label') || title.textContent.replace(/\\s+/g, ' ').trim();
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

    var parts = labelText.split(/\\s{2,}|\\n/);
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
`);
  console.log('reSplitHeroTitle upgraded');
}

// In runHeroTimeline, use reSplitHeroTitle instead of manual split
t = t.replace(
  `    if (title && !title.dataset.split) {
      title.dataset.split = '1';
      var labelText = title.textContent.replace(/\\s+/g, ' ').trim();
      title.setAttribute('aria-label', labelText);
      title.setAttribute('aria-hidden', 'true');
      var parts = title.innerHTML.split(/<br\\s*\\/?>/i);
      title.innerHTML = parts.map(function (line) {
        return '<span class="hero-line-mask" aria-hidden="true"><span class="hero-line">' + line + '</span></span>';
      }).join('');
    }`,
  `    if (title && !title.dataset.split) {
      title.dataset.split = '1';
      reSplitHeroTitle(title);
    }`
);

// --- Replace initT2Reveals with ScrollTrigger.batch + Reveal primitive ---
const oldT2 = t.match(/function initT2Reveals\(\) \{[\s\S]*?\n  \}\n/);
if (oldT2) {
  t = t.replace(oldT2[0], `function Reveal(el, opts) {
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
`);
  console.log('T2 batch + Reveal primitive');
}

// --- Link hover prefetch (spec §5.3) ---
if (!t.includes('initLinkPrefetch')) {
  t = t.replace(
    '  function refreshAfterFontsAndMedia() {',
    `  function initLinkPrefetch() {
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

  function refreshAfterFontsAndMedia() {`
  );
  t = t.replace(
    '    initPageTransitions();',
    '    initPageTransitions();\n    initLinkPrefetch();'
  );
  console.log('link prefetch');
}

// CTA parallax -12 on cta section video
if (!t.includes('cta-section')) {
  t = t.replace(
    /function initSectionParallax\(\) \{/,
    `function initSectionParallax() {
    var ctaVideo = document.querySelector('#cta-section [data-parallax], #cta-section .section-bg-video');
    if (ctaVideo && !ctaVideo.dataset.parallax) ctaVideo.dataset.parallax = '-12';
`
  );
  console.log('cta parallax hook');
}

fs.writeFileSync(p, t, 'utf8');
console.log('bytes', t.length);
