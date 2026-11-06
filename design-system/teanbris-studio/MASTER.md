# Teanbris Studio Design System

**Direction:** Editorial operations system  
**Design dials:** variance 7/10 · motion 5/10 · density 4/10  
**Implementation:** existing HTML, CSS, and JavaScript with shared marketing and application shells

## Brand idea

Teanbris makes human data work legible. The site should feel like a precise delivery document brought to life: calm, specific, globally credible, and unmistakably human. The single signature move is an **audit thread** that connects brief, collection, review, and delivery. It may animate once in the hero and reappear statically elsewhere.

Avoid science-fiction control panels, fake telemetry, anonymous stock collages, generic SaaS bento grids, and decorative 3D. Proof must come from process clarity and verified live projects.

## Tokens

| Role | Value | Variable |
|---|---:|---|
| Ink | `#071018` | `--ts-ink` |
| Ink raised | `#0D1821` | `--ts-ink-raised` |
| Paper | `#F2F0E9` | `--ts-paper` |
| Paper raised | `#FBFAF6` | `--ts-paper-raised` |
| Primary text on dark | `#F6F7F4` | `--ts-text-dark` |
| Muted text on dark | `#AAB7C1` | `--ts-muted-dark` |
| Primary text on light | `#111820` | `--ts-text-light` |
| Muted text on light | `#56636D` | `--ts-muted-light` |
| Signal cyan | `#76D9F7` | `--ts-signal` |
| Verified mint | `#99E8C2` | `--ts-verified` |
| Warm marker | `#FFB36B` | `--ts-warm` |
| Dark line | `rgba(255,255,255,.12)` | `--ts-line-dark` |
| Light line | `rgba(7,16,24,.17)` | `--ts-line-light` |

Signal cyan is functional and sparse: active audit stage, focus, links, and a single CTA. Warm marker is reserved for exceptions or annotations, never as a second brand gradient.

## Typography

- Display: Outfit 500–600, tight tracking (`-0.045em` to `-0.065em`), sentence case.
- Body/UI: Inter 400–600.
- H1: `clamp(3.8rem, 8vw, 8rem)`, line-height `.9–.96`.
- H2: `clamp(2.5rem, 5.4vw, 5.2rem)`, line-height `.96–1.02`.
- Body lead: `clamp(1.05rem, 1.5vw, 1.3rem)`, max 58 characters.
- Labels stay sentence case. Do not use ubiquitous all-caps eyebrow text.

## Layout

- Maximum content width: `1280px`; wide hero rail: `1360px`.
- Section rhythm: `clamp(88px, 11vw, 152px)`.
- Use asymmetric 7/5 or 8/4 compositions; do not default every section to three equal cards.
- Alternate dark operational sections with warm paper proof sections.
- Radius scale: 8 / 12 / 18px. Pills only for statuses and compact controls.
- Shadows are rare; separation comes from tone, line, spacing, and hierarchy.

## Components

- Primary CTA: paper on ink, 44–48px high, 8px radius; cyan on hover.
- Primary CTA on paper: ink fill with paper text. Never reuse the dark-surface paper fill on a paper section.
- Secondary CTA: transparent with visible line and arrow; never low contrast.
- Capability rows: numbered editorial rows with one expanded evidence panel, not boxed feature cards.
- Project cards: dynamic real data only; two-column desktop, single-column mobile.
- Process stages: connected by the audit thread; all content remains understandable when motion is disabled.
- Focus: `2px solid var(--ts-signal)` with `3px` offset.
- Application shell: ink workspace, restrained cyan signal color, visible state labels, and explicit workflow stages.
- Admin safety: live-operation notice above controls, recorded-change language, clear risky-action color, and confirmation before destructive mutations.

## Motion

- Hero: one 700–900ms orchestrated sequence; copy settles before the audit thread completes.
- Marketing copy remains stable. The homepage audit thread is the one finite, non-user-triggered motion moment; dense portal screens use motion only to explain a state change.
- UI interaction: 160–220ms, transform/opacity/color only.
- No parallax, scroll-jacking, mouse-following glow, looping marquee, or ambient floating objects.
- Honor `prefers-reduced-motion`; the finite hero sequence renders its final state immediately.
- Hover transforms only inside `(hover: hover) and (pointer: fine)`.
- The original `teanbris-data-field.svg` is the only ambient visual field. It appears behind heroes and the authentication story panel; it does not move.

## Page system

- Marketing: homepage, about, services, AI data services, process, philosophy, projects, and contact use `site-system-2026.css` and `site-shell-2026.js`.
- Utility and legal: privacy, terms, thank-you, and reset-password inherit the marketing system without decorative reveal motion.
- Product: authentication, contributor dashboards, admin, and admin setup use `app-shell-2026.css` and `app-shell-2026.js`.
- Capability language spans sourcing, collection, annotation, evaluation, workflow tooling, quality control, and governed delivery. It describes one accountable operating partner, not a directory of copied competitors.

## Accessibility and QA

- WCAG AA contrast, semantic heading order, 44px targets, visible focus.
- No auto-playing content without a pause control.
- No horizontal overflow at 375, 768, 1024, or 1440px.
- Sticky elements must not cover focused controls.
- Animate only transform and opacity; never use `transition: all`.
- Verify with keyboard navigation, reduced motion, Playwright screenshots, and automated accessibility checks.

## Anti-patterns

- No fake metrics, client logos, testimonials, maps, coordinates, telemetry, or unsupported case studies.
- No purple/pink AI gradients, neon glass stacks, or excessive glowing borders.
- No three-identical-card hero follow-up.
- No hidden content that depends on JavaScript animation to become visible.
- No unscoped homepage rules that alter legal, portal, or company pages.
