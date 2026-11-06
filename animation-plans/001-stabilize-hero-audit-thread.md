# 001 — Stabilize the hero audit thread

- **Status**: DONE
- **Commit**: NO-COMMIT (unborn worktree)
- **Severity**: HIGH
- **Category**: Interruptibility, cohesion, accessibility
- **Estimated scope**: 2 files, small focused rewrite

## Problem

The homepage has two independent writers for the hero's final state. `showEverything()` writes inline styles directly, while a GSAP timeline may still be active and continue writing the same properties:

```js
// public/homepage-2026.js:7 — current
function showEverything() {
    document.body.classList.add('ts-motion-complete');
    revealItems.forEach((item) => {
        item.style.opacity = '1';
        item.style.transform = 'none';
    });
    document.querySelectorAll('.audit-thread__dot').forEach((dot) => {
        dot.style.borderColor = 'var(--ts-signal)';
        dot.style.backgroundColor = 'var(--ts-signal)';
    });
    const progress = document.querySelector('.audit-thread__progress');
    if (progress) progress.style.transform = 'scaleY(1)';
}
```

```js
// public/homepage-2026.js:50 — current
const heroTimeline = gsap.timeline({
    defaults: { ease: 'power4.out' },
    onComplete: () => document.body.classList.add('ts-motion-complete')
});
```

At `public/homepage-2026.js:92`, a runtime preference change calls `showEverything()` but does not kill the timeline or observers. The audit progress and dots can therefore fluctuate between states. The sequence also runs substantially longer than the design system's intended 700–900ms orchestrated hero moment.

## Target

- Use one owner for all hero motion.
- Store the hero timeline and all observers so they can be killed/disconnected.
- Animate only opacity and transform; change stage colors through an `is-complete` class.
- Finish the complete hero sequence within 900ms.
- When reduced motion becomes active, stop all motion and synchronously render the final state.
- Do not replay the audit thread on resize, scroll, BFCache restore, or preference changes.

Use these exact curves and budgets:

```css
--motion-out: cubic-bezier(0.23, 1, 0.32, 1);
--motion-in-out: cubic-bezier(0.77, 0, 0.175, 1);
--motion-ui: 180ms;
--motion-reveal: 380ms;
```

## Repo conventions to follow

- Motion tokens belong in `public/homepage-2026.css` alongside the existing `--ts-ease` token.
- The audit thread remains understandable when all animation is removed.
- The permanent final state is represented by classes, not scattered inline styles.

## Steps

1. In `public/homepage-2026.js`, keep module-level references to the hero timeline and reveal observer.
2. Add a single `finishMotion()` function that kills the timeline, disconnects observers, removes transient inline GSAP properties with `gsap.set(..., { clearProps: 'all' })` when available, and adds final-state classes.
3. Replace per-dot color tweens with sequential `is-complete` class changes tied to a single sub-900ms timeline.
4. Replace the `change` handler with a handler that calls `finishMotion()` when reduced motion becomes active and does not replay when it becomes inactive.
5. In `public/homepage-2026.css`, express initial and final audit states through classes and retain opacity/color feedback in reduced motion while removing movement.

## Boundaries

- Do NOT add a new dependency.
- Do NOT add looping or ambient hero motion.
- Do NOT animate layout properties.
- Do NOT hide meaningful content before JavaScript runs.

## Verification

- **Mechanical**: `node --check public/homepage-2026.js` exits 0.
- **Feel check**: load `/` with DevTools animation playback at 10%; the audit line advances once, each stage settles once, and no stage reverses or flashes.
- Toggle reduced motion while the hero is mid-sequence; motion stops and every stage remains in its final state.
- Navigate away and back with browser history; the final state is stable and readable.
- **Done when**: no overlapping writer can change audit-thread transform or stage completion after `finishMotion()` runs.

