# 002 — Unify the marketing motion controller

- **Status**: DONE
- **Commit**: NO-COMMIT (unborn worktree)
- **Severity**: HIGH
- **Category**: Purpose, interruptibility, cohesion
- **Estimated scope**: marketing HTML includes plus 2 shared scripts

## Problem

`about.html`, `ai-data-services.html`, `services.html`, and `process.html` load `script.js`, `js/motion.js`, and `animations.js` together. Each initializes independently. The shared controller already registers navigation at `public/script.js:59`, while the legacy motion controller registers another navigation handler at `public/js/motion.js:43`:

```js
// public/js/motion.js:64 — current
toggle.addEventListener('click', function () {
  var open = menu.classList.toggle('active');
  toggle.classList.toggle('active', open);
  document.body.classList.toggle('nav-open', open);
});
```

The same pages also run multiple hero/reveal systems (`initHero`, `initScrollReveal`, and `animations.js`). Multiple controllers can write transform and opacity on the same page and attach duplicate interaction handlers.

## Target

- Exactly one navigation controller per page.
- Exactly one reveal observer per element.
- No smooth-scroll or parallax controller on operational/account/admin pages.
- Marketing-page reveal motion uses `380ms cubic-bezier(0.23, 1, 0.32, 1)` and a maximum `12px` vertical offset.
- UI navigation motion remains under 220ms.

## Repo conventions to follow

- `public/script.js` owns navigation, menu focus/escape behavior, skip link, media optimization, and shared utility behavior.
- Page-specific scripts may own one rare, page-specific explanatory sequence, but must not initialize navigation or generic reveal behavior.
- Use `window.__teanbrisCoreInitialized` as the existing shared initialization guard.

## Steps

1. Inventory the selectors used by `public/animations.js` and `public/js/motion.js`; migrate only essential page-specific behavior into a new lightweight page controller or CSS class.
2. Remove `js/motion.js`, `js/motion-tokens.js`, and `animations.js` includes from pages that already load `script.js`, unless a verified unique behavior still requires one.
3. Make `script.js` the single owner of the mobile menu, reveal observer, and page navigation behavior.
4. Remove Lenis, SplitText, and ScrollTrigger includes from pages that no longer use them.
5. Confirm each page remains readable and interactive when JavaScript is disabled.

## Boundaries

- Do NOT remove functional form, authentication, Firebase, project, or portal scripts.
- Do NOT change legal content.
- Do NOT add smooth scrolling.
- Do NOT keep a dependency solely for a decorative effect.

## Verification

- **Mechanical**: search every HTML file and confirm no marketing page loads more than one generic motion controller.
- At 375px, one click opens the menu and one click closes it; Escape closes and restores focus.
- At 1440px, scroll each page end-to-end; headings never jump, replay, or become stuck transparent.
- With reduced motion, all content is immediately present and UI feedback remains visible.
- **Done when**: every marketing page has one navigation owner and one reveal owner.

