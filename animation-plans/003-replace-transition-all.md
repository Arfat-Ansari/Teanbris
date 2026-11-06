# 003 — Replace broad UI transitions

- **Status**: DONE
- **Commit**: NO-COMMIT (unborn worktree)
- **Severity**: HIGH
- **Category**: Performance, easing, cohesion
- **Estimated scope**: shared, admin, portal, auth, and page CSS

## Problem

The motion sweep found broad transitions throughout operational UI, including:

```css
/* public/admin-base.css:67 — current */
transition: all 0.3s;

/* public/vendor-portal.css:133 — current */
transition: all 0.25s;

/* public/auth.css:16 — current */
transition: all 0.3s ease;
```

`transition: all` can animate layout and unrelated state changes, producing soft or fluctuating controls and avoidable style/layout work.

## Target

Use these exact shared tokens:

```css
--motion-out: cubic-bezier(0.23, 1, 0.32, 1);
--motion-in-out: cubic-bezier(0.77, 0, 0.175, 1);
--motion-ui-fast: 140ms;
--motion-ui: 180ms;
--motion-panel: 240ms;
```

Transition only properties that the component intentionally changes, normally `color`, `background-color`, `border-color`, `box-shadow`, `opacity`, and `transform`. Do not transition width, height, margin, padding, top, left, or `all`.

## Repo conventions to follow

- Operational UI is crisp and restrained.
- Press feedback is `transform: scale(0.97)` over `140ms var(--motion-out)`.
- Hover movement is gated by `@media (hover: hover) and (pointer: fine)`.

## Steps

1. Add the shared motion tokens to the root token blocks in marketing, admin, and vendor styles.
2. Replace each `transition: all` with an explicit property list based on the component's hover/focus/active rules.
3. Keep button feedback at 140–180ms, small popovers at 180–200ms, and panels at 240ms.
4. Move hover-only transforms into the fine-pointer media query.
5. Preserve visible focus outlines and error/success color changes.

## Boundaries

- Do NOT visually redesign content in this plan.
- Do NOT animate layout properties.
- Do NOT remove loading spinners or progress feedback.
- Do NOT alter Firebase/admin data behavior.

## Verification

- `rg -n 'transition:\s*all' public --glob '*.css' --glob '!three.min.js'` returns no authored UI rules.
- Use DevTools Performance while opening admin panels and portal navigation; no animation frames are caused by layout-property transitions.
- Keyboard focus remains immediate and visible.
- **Done when**: all authored UI transitions name their properties explicitly.

