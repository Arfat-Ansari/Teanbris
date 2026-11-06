# 004 — Remove competing ambient motion

- **Status**: DONE
- **Commit**: NO-COMMIT (unborn worktree)
- **Severity**: MEDIUM
- **Category**: Purpose, frequency, accessibility
- **Estimated scope**: 4–6 CSS files

## Problem

The site contains many non-user-triggered loops: `hudPulse`, `borderBeamSpin`, `glowMove`, `floatAnimation`, `gradientShift`, `heroDotPulse`, registration pulses, typing bounces, and marquees. Examples include:

```css
/* public/about-modern.css:158 — current */
animation: borderBeamSpin 7s linear infinite;

/* public/animations.css:360 — current */
animation: floatAnimation 6s ease-in-out infinite;

/* public/styles.css:4734 — current */
animation: heroDotPulse 2.4s ease-in-out infinite;
```

These loops compete with the audit thread, which is meant to be the site's single signature motion.

## Target

- The homepage audit thread is the only automatic explanatory sequence.
- Loading spinners and true indeterminate progress may loop linearly.
- Chat typing indicators may animate only while the system is actually responding.
- Status dots are static; no decorative pulse.
- No infinite gradient, float, glow, or marquee loops on marketing pages.
- Reduced motion removes positional movement but retains concise opacity/color feedback.

## Repo conventions to follow

- Marketing motion occurs once and settles.
- Operational UI motion answers a user action or communicates real progress.

## Steps

1. Remove unused infinite keyframes and their animation declarations from shared marketing CSS.
2. Replace status pulses with static high-contrast status marks.
3. Keep only semantically real loading/typing loops and stop them when the state ends.
4. Replace the global reduced-motion `0.01ms` blanket with component-level rules that remove transforms/loops while retaining color and opacity feedback at 140–200ms.

## Boundaries

- Do NOT remove real loading indicators.
- Do NOT hide status changes.
- Do NOT introduce another decorative animation.

## Verification

- Search for `infinite`; every remaining result must represent active loading, typing, or progress and have a lifecycle stop condition.
- Leave every marketing page idle for 20 seconds; no decorative element should continue moving.
- In reduced motion, forms and controls still show hover/focus/error/success state changes.
- **Done when**: only meaningful progress indicators loop.

