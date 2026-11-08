# Teanbris Studio E2E Testing Infrastructure Specification

**Document Version**: 1.0.0  
**Date**: 2026-11-06  
**Status**: ACTIVE & AUTHORITATIVE  
**Scope**: Teanbris Studio Site 3D & Visual Depth Enhancement (Features F1–F21)  
**Author**: E2E Test Engineering Team (`teamwork_test_writer`)

---

## 1. Overview & Testing Architecture

This document establishes the end-to-end testing infrastructure, methodology, and test specifications for the Teanbris Studio platform. The test suite operates as an independent opaque-box verification system validating that all 3D assets, in-browser interaction rigs, visual depth layers, brand invariants, synchronization requirements, and server health contracts meet the specifications set forth in `ORIGINAL_REQUEST.md`, `PROJECT.md`, and `GEMINI.md`.

### 1.1 Architecture & Principles
- **Zero-Dependency Native Execution**: Implemented in native Node.js (v18+) without fragile external browser-automation dependencies. Tests leverage native `fetch`, `node:assert`, `node:http`, and `node:crypto` for 100% deterministic, high-speed execution across Windows, Linux, and macOS environments.
- **Authoritative Expected Output Derivation**: Every test case derives its expected values directly from:
  1. `ORIGINAL_REQUEST.md` (Acceptance criteria, modal properties, invariant definitions)
  2. `PROJECT.md` (Interface contracts, asset paths, DOM selectors, CSS custom properties)
  3. `GEMINI.md` (Engineering invariants, brand standards, domain separation)
  4. Live HTTP and Dev Server responses from `http://localhost:3000` (served by `serve-dev.js`).
- **Test Integrity**: Zero facade or placeholder tests. Tests execute real HTTP requests, inspect actual filesystem assets, parse complete HTML/CSS AST structures, validate DOM hierarchies, and simulate real user event cascades.
- **Progressive Testability**: Tests are tagged by milestone (`[M1]`, `[M2]`, `[M3]`, `[M4]`, `[Baseline]`). While the complete test suite specifies the target final state, the test runner supports granular filtering and reports both current baseline status and milestone progression.

### 1.2 Target System Under Test (SUT)
- **Local Dev Server**: `http://localhost:3000` (driven by `serve-dev.js`)
- **Public Surface**:
  1. `index.html` (Homepage with `#modalities` 3D exploded board and interactive controls)
  2. `about.html` (Company background, founder showcase `ARFAT.png`, tactile backing depth)
  3. `services.html` (Modality relief emblems across Voice, Vision, Text, Multimodal)
  4. `process.html` (3D pipeline stage flow and illuminated stage nodes)
  5. `philosophy.html` (Tactile paper grain, embossed boundary lines, operating principles)
  6. `contact.html` (Precision-milled briefing card, contact submission endpoint)
- **Filesystem & Assets**:
  - `public/assets/3d/` (Rendered PBR assets & `modular-data-core.glb`)
  - `public/assets/bg/` (Rendered background plates & tactile textures)
  - `teanbris-studio-main/public/` (Synchronized production mirror)

---

## 2. 4-Tier Testing Methodology

The test suite is structured into four progressive tiers:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   TIER 4: REAL-WORLD APPLICATION SCENARIOS             │
│  - Complete Client Scoping Journey    - Contributor Onboarding Flow    │
│  - Brand Aesthetic Invariant Audit    - 60 FPS & Load Latency Audit    │
├────────────────────────────────────────────────────────────────────────┤
│                   TIER 3: CROSS-FEATURE INTERACTIONS                   │
│  - Scroll Explosion + Turntable Drag  - Route Switching + WebGL State  │
│  - Modal Opening + 3D Render Pause    - Form Submit + Mirror Sync Check│
├────────────────────────────────────────────────────────────────────────┤
│                   TIER 2: BOUNDARY & CORNER CASES                      │
│  - Empty/Zero Payloads                - Extreme Viewport Dimensions    │
│  - Reduced Motion (prefers-reduced)   - Rapid Click / Pointer Storm    │
│  - Missing Asset Fallback & 404       - Security Path Traversal Attacks│
├────────────────────────────────────────────────────────────────────────┤
│                   TIER 1: FEATURE COVERAGE (≥5 TESTS / FEATURE)        │
│  - F1–F8: 3D Blender Assets & Plates  - F9–F11: Homepage #modalities   │
│  - F12–F16: Public Pages Visual Depth - F17–F20: Sync & Brand Invariants│
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Tier 1: Feature Coverage Specifications (F1–F21)

Every feature in `PROJECT.md` is covered by at least 5 discrete, automated test cases.

### Feature 1: Blender 3D Hardware Model Creation (F1)
*Automated Python modeling scripts in Blender 4.2 LTS modeling chassis, core wafer, heat dissipation fins, and 4 modality face modules.*
- `T1.1.1`: Blender generation script `scripts/blender/build_hardware_core.py` exists and is non-empty.
- `T1.1.2`: Script imports `bpy`, configures `BLENDER_EEVEE_NEXT` or Cycles engine, and sets color management to sRGB.
- `T1.1.3`: Script defines modular chassis geometry with bevel modifiers and metallic/roughness PBR nodes.
- `T1.1.4`: Script defines semiconductor core wafer geometry with micro-machined heat fin array.
- `T1.1.5`: Script exports `modular-data-core.glb` with Draco compression enabled.

### Feature 2: Modality Face 01 (Voice) 3D Asset (F2)
*High-res PBR rendered acoustic collector with micro-machined diaphragm grille and cyan pins.*
- `T1.2.1`: Asset `public/assets/3d/modality-voice.webp` exists and has size > 5 KB.
- `T1.2.2`: Server serves `modality-voice.webp` with HTTP 200 and `image/webp` MIME type.
- `T1.2.3`: Image file header verifies valid RIFF/WEVP binary format with VP8X/alpha channel.
- `T1.2.4`: Asset dimensions conform to 800x800 square aspect ratio.
- `T1.2.5`: Mirror copy exists in `teanbris-studio-main/public/assets/3d/modality-voice.webp` with identical byte length.

### Feature 3: Modality Face 02 (Vision) 3D Asset (F3)
*High-res PBR rendered multi-spectrum optical sensor plate with anti-reflective aperture.*
- `T1.3.1`: Asset `public/assets/3d/modality-vision.webp` exists and has size > 5 KB.
- `T1.3.2`: Server serves `modality-vision.webp` with HTTP 200 and `image/webp` MIME type.
- `T1.3.3`: Image file header confirms valid WebP binary with alpha transparency.
- `T1.3.4`: Asset dimensions conform to 800x800 square aspect ratio.
- `T1.3.5`: Mirror copy exists in `teanbris-studio-main/public/assets/3d/modality-vision.webp` with identical byte length.

### Feature 4: Modality Face 03 (Text) 3D Asset (F4)
*High-res PBR rendered high-density semantic tokenizer wafer with etched taxonomy matrices.*
- `T1.4.1`: Asset `public/assets/3d/modality-text.webp` exists and has size > 5 KB.
- `T1.4.2`: Server serves `modality-text.webp` with HTTP 200 and `image/webp` MIME type.
- `T1.4.3`: Image file header confirms valid WebP binary with alpha transparency.
- `T1.4.4`: Asset dimensions conform to 800x800 square aspect ratio.
- `T1.4.5`: Mirror copy exists in `teanbris-studio-main/public/assets/3d/modality-text.webp` with identical byte length.

### Feature 5: Modality Face 04 (Review) 3D Asset (F5)
*High-res PBR rendered audit & adjudication interlock with verified mint status seal (`#99E8C2`).*
- `T1.5.1`: Asset `public/assets/3d/modality-review.webp` exists and has size > 5 KB.
- `T1.5.2`: Server serves `modality-review.webp` with HTTP 200 and `image/webp` MIME type.
- `T1.5.3`: Image file header confirms valid WebP binary with alpha transparency.
- `T1.5.4`: Asset dimensions conform to 800x800 square aspect ratio.
- `T1.5.5`: Mirror copy exists in `teanbris-studio-main/public/assets/3d/modality-review.webp` with identical byte length.

### Feature 6: Exploded Board Layer Components (F6)
*Rendered multi-tier internal layer passes (wafer, bus contacts, mounting frame) with alpha channel for scroll expansion.*
- `T1.6.1`: `public/assets/3d/hardware-chassis.webp` exists with size > 10 KB.
- `T1.6.2`: `public/assets/3d/hardware-core-wafer.webp` exists with size > 10 KB.
- `T1.6.3`: `public/assets/3d/modular-data-core.glb` exists with size > 20 KB and < 500 KB (budget limit).
- `T1.6.4`: Server serves GLB binary with HTTP 200.
- `T1.6.5`: GLB file header verifies standard glTF binary magic number (`0x46546C67`).

### Feature 7: Rendered Studio Background Textures (F7)
*Rendered dark OLED slate micro-milled backdrop and subtle tactile surface plates.*
- `T1.7.1`: `public/assets/bg/modalities-stage-bg.webp` exists and has size > 10 KB.
- `T1.7.2`: `public/assets/bg/tactile-slate-grain.webp` exists (512x512 tileable).
- `T1.7.3`: `public/assets/bg/tactile-paper-grain.webp` exists (512x512 tileable).
- `T1.7.4`: Server serves background assets with HTTP 200 and valid MIME types.
- `T1.7.5`: All 3 background assets are mirrored with byte-for-byte fidelity in `teanbris-studio-main/public/assets/bg/`.

### Feature 8: Tactile Emblems & Stage Gate 3D Assets (F8)
*3D relief emblems for services.html and pipeline stage gate models for process.html.*
- `T1.8.1`: `public/assets/bg/pipeline-stage-nodes.webp` exists and has size > 10 KB.
- `T1.8.2`: `public/assets/3d/modality-relief-emblems.webp` or individual relief badges exist.
- `T1.8.3`: Server serves stage gate nodes with HTTP 200.
- `T1.8.4`: Alpha transparency is preserved in relief emblem assets.
- `T1.8.5`: Mirror parity confirmed across `public/assets/bg/pipeline-stage-nodes.webp`.

### Feature 9: Homepage `#modalities` 3D Exploded Board Integration (F9)
*Chassis, core wafer, and 4 modality faces transformed via scroll-driven explosion.*
- `T1.9.1`: `public/index.html` contains `<section id="modalities">` with container `.ts-data-scene`.
- `T1.9.2`: `.ts-data-scene` contains `data-active-face` attribute defaulting to `"0"`.
- `T1.9.3`: DOM contains `.ts-data-prism` with chassis, core, and 4 face elements.
- `T1.9.4`: CSS defines custom properties `--explode-z` and `--explode-y` with 3D transform layers.
- `T1.9.5`: `homepage-2026.css` contains hardware acceleration properties (`transform-style: preserve-3d`, `will-change: transform`).

### Feature 10: `#modalities` Interactive Controls & Specular Lighting (F10)
*Interactive 360° drag turntable, pointer hover tilt, face snap buttons, and specular highlights.*
- `T1.10.1`: `.ts-data-controls` contains 4 face selector buttons corresponding to Voice, Vision, Text, Review.
- `T1.10.2`: Each button contains `data-data-face="0..3"` and `aria-pressed` accessibility state.
- `T1.10.3`: `homepage-2026.js` registers `pointerdown`, `pointermove`, `pointerup` for drag turntable.
- `T1.10.4`: Pointer interaction calculates angular distance and updates `--data-turn` and `--data-tilt`.
- `T1.10.5`: Clicking face snap button updates `.ts-data-readout` with active face title and description.

### Feature 11: `#modalities` Background & Lighting Upgrade (F11)
*Dark OLED slate micro-milled backdrop and optical rim glow replacing flat CSS grid.*
- `T1.11.1`: Section `#modalities` or `.ts-modality-stage` references `modalities-stage-bg.webp` in CSS background.
- `T1.11.2`: Optical halo/rim glow element `.ts-data-scene__halo` exists and uses radial-gradient.
- `T1.11.3`: No flat cyan 54px repetitive CSS grid is active on `#modalities`.
- `T1.11.4`: Stage background maintains high contrast against `#071018` dark OLED base.
- `T1.11.5`: Specular lighting highlights activate on pointer hover over active modality face.

### Feature 12: `process.html` Pipeline 3D Stage Upgrade (F12)
*Interactive 3D pipeline stage flow with illuminated stage gates.*
- `T1.12.1`: `process.html` contains pipeline stage container `.ts-stage-pipeline` or enhanced `.ts-flow`.
- `T1.12.2`: 6 distinct stage gates exist: Scope, Pilot, Prepare, Produce, Review, Deliver.
- `T1.12.3`: Stage nodes incorporate 3D depth indicators or illuminated state rings.
- `T1.12.4`: CSS contains perspective and transform rules for stage flow depth.
- `T1.12.5`: Stage gates maintain accessible semantic numbering (01 to 06).

### Feature 13: `services.html` Modality Relief Badges (F13)
*Tactile 3D relief emblems integrated into Voice, Vision, Text, and Multimodal service cards.*
- `T1.13.1`: `services.html` contains modality cards for Voice, Vision, Text, and Multimodal.
- `T1.13.2`: Cards incorporate `.ts-modality-badge` elements or tactile 3D relief illustrations.
- `T1.13.3`: Badge images render with high visual fidelity and lazy-loading attributes.
- `T1.13.4`: Card hover states apply elevation lift and subtle specular border sheen.
- `T1.13.5`: Verified mint seal accent `#99E8C2` is featured on quality/review panels.

### Feature 14: `about.html` Founder Showcase & Backing Depth (F14)
*Founder showcase integrating `ARFAT.png` with tactile OLED slate card styling and micro-milled edge highlights.*
- `T1.14.1`: `about.html` contains founder section referencing `ARFAT.png`.
- `T1.14.2`: Image tag contains accessible `alt="Arfat Ansari - Founder of Teanbris Studio"` and `fetchpriority="high"` or `loading="lazy"`.
- `T1.14.3`: Founder card uses tactile OLED slate styling with subtle border highlight.
- `T1.14.4`: Backing depth plate or micro-texture elevates image from background.
- `T1.14.5`: Layout remains responsive across mobile and desktop without overflow.

### Feature 15: `philosophy.html` & `contact.html` Visual Depth (F15)
*Subtle tactile paper grain, embossed boundary lines, and precision-milled briefing card borders.*
- `T1.15.1`: `philosophy.html` incorporates tactile paper surface styling on `.ts-section-v2--paper`.
- `T1.15.2`: `philosophy.html` principles use embossed boundary dividers.
- `T1.15.3`: `contact.html` features precision-milled card container for brief intake form.
- `T1.15.4`: Form input fields feature high-contrast accessible border tokens (`#223242` resting, `#76d9f7` focus).
- `T1.15.5`: Subtle grain background tile applies without interfering with text contrast.

### Feature 16: Global Backgrounds & Ambient Lighting Polish (F16)
*Directional studio vignettes and subtle surface depth across all 6 public pages.*
- `T1.16.1`: `site-system-2026.css` defines global background tokens and directional ambient gradients.
- `T1.16.2`: All 6 public pages import `site-system-2026.css` with valid version query string.
- `T1.16.3`: Body background color resolves to `#071018` dark OLED slate across all pages.
- `T1.16.4`: Vignette overlay does not block pointer events (`pointer-events: none`).
- `T1.16.5`: Text contrast against background meets WCAG AA standards (≥ 4.5:1 ratio).

### Feature 17: Directory Mirror Parity & Synchronization (F17)
*Exact 100% synchronization between `public/` and `teanbris-studio-main/public/`.*
- `T1.17.1`: Synchronization script `scripts/sync-public.js` exists and is executable via Node.
- `T1.17.2`: All 6 public HTML pages in `public/` and `teanbris-studio-main/public/` match byte-for-byte.
- `T1.17.3`: CSS files (`site-system-2026.css`, `homepage-2026.css`) match byte-for-byte.
- `T1.17.4`: JS files (`homepage-2026.js`, `site-shell-2026.js`) match byte-for-byte.
- `T1.17.5`: All 3D assets in `public/assets/3d/` and background assets in `public/assets/bg/` are perfectly mirrored.

### Feature 18: Brand Invariant & Anti-Slop Enforcement (F18)
*0 programmer double slashes (`//`), 0 fake HUDs/coordinates/crystals/status bars.*
- `T1.18.1`: Zero visible text nodes across all 6 public HTML pages contain programmer double slashes (`//`).
- `T1.18.2`: Zero visible UI elements contain fake coordinates (e.g., `LAT:`, `LONG:`, `37.7749° N`).
- `T1.18.3`: Zero visible UI elements contain robotic sci-fi status bars (`PIPELINE SYNCHRONIZED`, `SYSTEM INTEGRITY`).
- `T1.18.4`: Zero wireframe polygon crystals or fake telemetry overlays exist in markup.
- `T1.18.5`: Typography across all headings and body copy conforms to Inter / Outfit font families.

### Feature 19: Google Tag (`G-6FG6VE0F42`) Preservation (F19)
*Google Tag script present immediately after `<head>` on all production HTML pages.*
- `T1.19.1`: `index.html` contains Google Tag `G-6FG6VE0F42` in `<head>` within first 5 child nodes.
- `T1.19.2`: `about.html` contains Google Tag `G-6FG6VE0F42` in `<head>` within first 5 child nodes.
- `T1.19.3`: `services.html` contains Google Tag `G-6FG6VE0F42` in `<head>` within first 5 child nodes.
- `T1.19.4`: `process.html` contains Google Tag `G-6FG6VE0F42` in `<head>` within first 5 child nodes.
- `T1.19.5`: `philosophy.html` and `contact.html` contain Google Tag `G-6FG6VE0F42` in `<head>` within first 5 child nodes.

### Feature 20: Dev Server Health & Zero Broken Paths (F20)
*`serve-dev.js` on port 3000 serves all pages without console errors, 404s, or broken paths.*
- `T1.20.1`: GET `/api/health` returns status 200 with `{ status: 'ok', server: 'serve-dev' }`.
- `T1.20.2`: GET `/` serves `index.html` with status 200 and `text/html`.
- `T1.20.3`: Clean route rewriting correctly resolves `/about`, `/services`, `/process`, `/philosophy`, `/contact` without `.html` extension.
- `T1.20.4`: POST `/api/contact` handles valid submission and records to `messages.json` with status 200.
- `T1.20.5`: Server handles non-existent paths with clean 404 response without leaking server paths or crashing.

### Feature 21: E2E Testing Suite (Tiers 1–4) (F21)
*Automated opaque-box test suite verifying all 20 features, visual depth, and invariants.*
- `T1.21.1`: Test runner `tests/e2e/run-all-e2e.js` executes and exits cleanly.
- `T1.21.2`: Test script `tests/e2e/test-tier1-features.js` executes and reports per-feature assertions.
- `T1.21.3`: Test script `tests/e2e/test-tier2-boundaries.js` executes boundary assertions.
- `T1.21.4`: Test script `tests/e2e/test-tier3-interactions.js` executes cross-feature assertions.
- `T1.21.5`: Test script `tests/e2e/test-tier4-scenarios.js` executes end-to-end user journeys.

---

## 4. Tier 2: Boundary & Corner Cases

Tier 2 exercises the system under stress, invalid inputs, edge screen sizes, and edge environments:

1. **Empty and Zero Inputs**:
   - `POST /api/contact` with `{}` -> Expect HTTP 400 with `'Please fill in all required fields.'`.
   - `POST /api/contact` with empty string fields (`""`) -> Expect HTTP 400 rejection.
   - `POST /api/contact` with oversized message payload (> 2 MB) -> Expect HTTP 413 / 500 rejection.
2. **Missing Assets & Fallbacks**:
   - Request to `/assets/3d/non-existent-asset.webp` -> Expect HTTP 404, not server crash.
   - Browser rendering `#modalities` when 3D WebP assets fail -> Graceful CSS text face fallback retains legibility.
3. **Edge Screen Sizes & Viewports**:
   - Mobile Viewport (320px width): `#modalities` 3D prism scales to fit without horizontal scrollbar.
   - Ultra-Wide Viewport (3840px 4K): Shell containers clamp to maximum max-width (1320px) with centered layout.
   - Extreme Aspect Ratio (21:9 and 4:3): Background plates maintain cover/contain scaling without distortion.
4. **Reduced Motion Compliance**:
   - When media query `(prefers-reduced-motion: reduce)` is true:
     - Hero animation completes instantly without delay (`ts-motion-complete`).
     - `#modalities` scroll-driven rotation is deactivated; object snaps to flat readable orientation.
     - Turntable drag is locked to orthogonal 90-degree steps or gentle transitions.
5. **Rapid User Interaction Storm**:
   - 50 rapid sequential clicks on face snap buttons within 200ms -> DOM remains consistent, no desync between readout text and active button.
   - Pointer drag out of bounds (`pointerleave` while dragging) -> Clean release of pointer capture without sticky drag state.
6. **Path Traversal Security Verification**:
   - Requests containing `..%2F..%2Fetc%2Fpasswd` or `public/../../serve-dev.js` -> Server blocks with HTTP 403 Forbidden or 404.
7. **Malformed API Request Headers**:
   - `POST /api/drive/upload` without `Authorization: Bearer <token>` -> HTTP 401 Unauthorized.
   - `POST /api/drive/upload` with missing multipart boundary -> HTTP 400 Invalid multipart body.

---

## 5. Tier 3: Cross-Feature Combinations

Tier 3 validates pairwise and multi-feature concurrent behaviors:

1. **Scroll Explosion + Turntable Drag Concurrency**:
   - User initiates pointer drag while page scroll is in motion. `homepage-2026.js` isolates manual angle override from scroll listener without jitter or NaN values in CSS variables.
2. **Page Navigation + 3D Interaction State Lifecycle**:
   - User navigates from `/index.html` to `/services`, `/process`, and back to `/index.html`. Event listeners clean up cleanly without memory leaks or duplicate animation frames.
3. **Face Selection + Active Readout Synchronization**:
   - Face button click triggers:
     - Update of `data-active-face` on `.ts-data-scene`.
     - Update of `aria-pressed="true"` on selected button, `"false"` on others.
     - Update of `.ts-data-readout strong` and `small` text nodes.
     - Rotation `--data-turn` CSS variable applied to `.ts-data-prism`.
4. **Subpage Visual Depth + Responsive Navbar Navigation**:
   - Navigating via mobile drawer toggle while inspecting 3D stage on `process.html` does not cause z-index layering conflicts between navbar drawer (`z-index: 99`) and 3D stage (`z-index: 10`).
5. **Contact Form Submission + Dev Server Invariant**:
   - Submitting inquiry via `/contact` writes valid JSON to `messages.json`, returns HTTP 200, and does not alter any public static asset.

---

## 6. Tier 4: Real-World Application Scenarios

Tier 4 exercises full user workflows and audits end-to-end brand fidelity:

1. **Scenario 1: Prospective Enterprise Client Journey**:
   - Client visits `http://localhost:3000/`.
   - Inspects `#hero` value proposition, scrolls down through `#capabilities`.
   - Reaches `#modalities`: inspects Voice, clicks Vision, drags turntable to inspect Review face.
   - Clicks "Talk to us" CTA -> navigates to `/contact`.
   - Completes briefing form with enterprise project criteria (e.g., "Hindi Speech Collection 500 hours").
   - Submits form -> verifies success message received.
2. **Scenario 2: Contributor & Partner Discovery Journey**:
   - Contributor visits `http://localhost:3000/process`.
   - Reviews all 6 quality stages (Scope -> Pilot -> Prepare -> Produce -> Review -> Deliver).
   - Verifies clear explanation of contributor qualification and review standards.
   - Navigates to `/about` -> inspects founder showcase and operating principles.
3. **Scenario 3: Deep Brand & Editorial Standards Audit**:
   - Comprehensive crawl of all 6 public pages (`index.html`, `about.html`, `services.html`, `process.html`, `philosophy.html`, `contact.html`).
   - Audit 1: Search for double slashes (`//`) in every visible text element -> 0 occurrences.
   - Audit 2: Search for fake HUD strings (`HUD`, `COORDINATE:`, `LAT:`, `LONG:`, `STATUS: OPTIMAL`, `PIPELINE SYNCHRONIZED`) -> 0 occurrences.
   - Audit 3: Verify Google Tag `G-6FG6VE0F42` in `<head>` on every page.
   - Audit 4: Verify domain separation (Creative Studio links explicitly point to `services.teanbrisstudio.in`).
4. **Scenario 4: Performance, Latency & Accessibility Audit**:
   - HTTP response latency across all 6 pages < 100ms on localhost.
   - Page payload sizes conform to performance budgets (< 50 KB HTML, < 100 KB CSS).
   - High-contrast color verification on key interactive elements.

---

## 7. Test Suite Execution & Runner Guide

### Test File Inventory
```
tests/e2e/
├── test-tier1-features.js       # Feature coverage (F1–F21, ≥5 tests/feature)
├── test-tier2-boundaries.js     # Boundary, corner cases, error paths
├── test-tier3-interactions.js   # Cross-feature combinations & concurrency
├── test-tier4-scenarios.js      # Real-world journeys & brand invariant audit
└── run-all-e2e.js               # Unified runner with CLI flags and summary reporting
```

### Execution Commands
```bash
# Execute entire E2E test suite (all 4 tiers)
node tests/e2e/run-all-e2e.js

# Execute individual tiers
node tests/e2e/test-tier1-features.js
node tests/e2e/test-tier2-boundaries.js
node tests/e2e/test-tier3-interactions.js
node tests/e2e/test-tier4-scenarios.js

# Execute with milestone filter (e.g. baseline or M1)
node tests/e2e/run-all-e2e.js --milestone baseline
node tests/e2e/run-all-e2e.js --tier 1
```

---

## 8. Requirements Traceability Matrix

| Feature | Requirement Ref | Test File | Tier | Coverage Count |
|---------|-----------------|-----------|------|----------------|
| F1: Blender Hardware Model | ORIGINAL_REQUEST §R1 | `test-tier1-features.js` | 1 | 5 tests |
| F2: Modality Face 01 (Voice) | ORIGINAL_REQUEST §R1 | `test-tier1-features.js` | 1 | 5 tests |
| F3: Modality Face 02 (Vision) | ORIGINAL_REQUEST §R1 | `test-tier1-features.js` | 1 | 5 tests |
| F4: Modality Face 03 (Text) | ORIGINAL_REQUEST §R1 | `test-tier1-features.js` | 1 | 5 tests |
| F5: Modality Face 04 (Review) | ORIGINAL_REQUEST §R1 | `test-tier1-features.js` | 1 | 5 tests |
| F6: Exploded Board Layers | ORIGINAL_REQUEST §R1 | `test-tier1-features.js` | 1 | 5 tests |
| F7: Studio Background Textures | ORIGINAL_REQUEST §R2 | `test-tier1-features.js` | 1 | 5 tests |
| F8: Tactile Emblems & Stage 3D | ORIGINAL_REQUEST §R1, §R2 | `test-tier1-features.js` | 1 | 5 tests |
| F9: `#modalities` Exploded View | ORIGINAL_REQUEST §R1 | `test-tier1-features.js` | 1 | 5 tests |
| F10: `#modalities` Controls & Light | ORIGINAL_REQUEST §R1 | `test-tier1-features.js` | 1 | 5 tests |
| F11: `#modalities` Background Upgr. | ORIGINAL_REQUEST §R1, §R2 | `test-tier1-features.js` | 1 | 5 tests |
| F12: `process.html` 3D Stage | ORIGINAL_REQUEST §R1, §R2 | `test-tier1-features.js` | 1 | 5 tests |
| F13: `services.html` Relief Badges | ORIGINAL_REQUEST §R1, §R2 | `test-tier1-features.js` | 1 | 5 tests |
| F14: `about.html` Founder Showcase | ORIGINAL_REQUEST §R1, §R2 | `test-tier1-features.js` | 1 | 5 tests |
| F15: `philosophy`/`contact` Depth | ORIGINAL_REQUEST §R2 | `test-tier1-features.js` | 1 | 5 tests |
| F16: Global Backgrounds Polish | ORIGINAL_REQUEST §R2 | `test-tier1-features.js` | 1 | 5 tests |
| F17: Mirror Parity & Sync | ORIGINAL_REQUEST §R4 | `test-tier1-features.js` | 1 | 5 tests |
| F18: Brand Invariant & Anti-Slop | ORIGINAL_REQUEST §R3 | `test-tier1-features.js` | 1 | 5 tests |
| F19: Google Tag Preservation | ORIGINAL_REQUEST §R4 | `test-tier1-features.js` | 1 | 5 tests |
| F20: Dev Server Health | ORIGINAL_REQUEST §R4 | `test-tier1-features.js` | 1 | 5 tests |
| F21: E2E Test Suite | Acceptance Criteria | `test-tier1-features.js` | 1 | 5 tests |
| Boundaries & Stress Cases | Acceptance Criteria | `test-tier2-boundaries.js` | 2 | 15+ tests |
| Cross-Feature Combinations | Acceptance Criteria | `test-tier3-interactions.js` | 3 | 10+ tests |
| Real-World Scenarios | Acceptance Criteria | `test-tier4-scenarios.js` | 4 | 10+ tests |
