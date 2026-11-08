# Project: Teanbris Studio Site 3D & Visual Depth Enhancement

## Architecture
Teanbris Studio is a high-performance marketing and client portal platform for enterprise AI data operations. The architecture consists of:
- **Core Static Frontend (`public/`)**: Production HTML pages (`index.html`, `about.html`, `services.html`, `process.html`, `philosophy.html`, `contact.html`), CSS design system (`site-system-2026.css`, `homepage-2026.css`), and interaction scripts (`homepage-2026.js`, `site-shell-2026.js`).
- **Mirror Sync Directory (`teanbris-studio-main/public/`)**: Synchronized production mirror maintained in exact 100% parity with `public/`.
- **Local Dev Server (`serve-dev.js`)**: Express/Node server running on port 3000 providing clean route rewriting, media streaming, path traversal validation, and local mock API endpoints.
- **3D Asset Generation Pipeline**: Headless **Blender 4.2.23 LTS** (`C:\Program Files\Blender Foundation\Blender 4.2\blender.exe`) executing Python (`bpy`) scripts using `BLENDER_EEVEE_NEXT` for PBR rendering and GLB Draco export.
- **In-Browser 3D / Interaction Rig**: Hybrid WebGL / CSS 3D layer transforms using local Three.js r128 (`public/three.min.js`) and high-performance DOM hardware acceleration.
- **Design System Invariants**: Dark OLED slate palette (`#071018`, `#0d1821`), paper proof surfaces (`#f2f0e9`), signal cyan (`#76d9f7`), verified mint (`#99e8c2`), typography (Outfit/Inter). Strict prohibition of programmer double slashes (`//`), fake sci-fi HUD telemetry, fake coordinates, wireframe crystals, or robotic status bars.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| F1 | Blender 3D Hardware Model Creation | Automated Python scripts in Blender 4.2 LTS modeling the Modular Hardware Accelerator: chassis, semiconductor core, heat dissipation fins, and 4 modality face modules. | M1 | ORIGINAL_REQUEST §R1 |
| F2 | Modality Face 01 (Voice) 3D Asset | High-res PBR rendered acoustic collector with micro-machined diaphragm grille and cyan pins. | M1 | ORIGINAL_REQUEST §R1 |
| F3 | Modality Face 02 (Vision) 3D Asset | High-res PBR rendered multi-spectrum optical sensor plate with anti-reflective aperture. | M1 | ORIGINAL_REQUEST §R1 |
| F4 | Modality Face 03 (Text) 3D Asset | High-res PBR rendered high-density semantic tokenizer wafer with etched taxonomy matrices. | M1 | ORIGINAL_REQUEST §R1 |
| F5 | Modality Face 04 (Review) 3D Asset | High-res PBR rendered audit & adjudication interlock with verified mint status seal (`#99E8C2`). | M1 | ORIGINAL_REQUEST §R1 |
| F6 | Exploded Board Layer Components | Rendered multi-tier internal layer passes (wafer, bus contacts, mounting frame) with alpha channel for scroll expansion. | M1 | ORIGINAL_REQUEST §R1 |
| F7 | Rendered Studio Background Textures | Rendered dark OLED slate micro-milled backdrop (`modalities-stage-bg.webp`) and subtle tactile surface plates (`slate-milled-bg.webp`, `tactile-paper-grain.webp`). | M1 | ORIGINAL_REQUEST §R2 |
| F8 | Tactile Emblems & Stage Gate 3D Assets | 3D relief emblems for `services.html` and 6 pipeline stage gate models for `process.html`. | M1 | ORIGINAL_REQUEST §R1, §R2 |
| F9 | Homepage `#modalities` 3D Exploded Board Integration | Replace CSS wireframe cube with Modular Hardware Core and scroll-driven exploded board transformation. | M2 | ORIGINAL_REQUEST §R1 |
| F10 | `#modalities` Interactive Controls & Specular Lighting | Interactive 360° drag turntable, pointer hover tilt, face snap buttons, and specular lighting highlights. | M2 | ORIGINAL_REQUEST §R1 |
| F11 | `#modalities` Background & Lighting Upgrade | Replace flat 54px cyan CSS grid with rendered dark OLED slate micro-milled backdrop and optical rim glow. | M2 | ORIGINAL_REQUEST §R1, §R2 |
| F12 | `process.html` Pipeline 3D Stage Upgrade | Upgrade `.ts-flow` vertical dot line into an interactive 3D pipeline stage flow with illuminated stage gates. | M3 | ORIGINAL_REQUEST §R1, §R2 |
| F13 | `services.html` Modality Relief Badges | Integrate tactile 3D relief emblems into Voice, Vision, Text, and Multimodal service cards. | M3 | ORIGINAL_REQUEST §R1, §R2 |
| F14 | `about.html` Founder Showcase & Backing Depth | Integrate `ARFAT.png` with tactile OLED slate card styling and micro-milled edge highlights. | M3 | ORIGINAL_REQUEST §R1, §R2 |
| F15 | `philosophy.html` & `contact.html` Visual Depth | Subtle tactile paper grain, embossed boundary lines, and precision-milled briefing card borders. | M3 | ORIGINAL_REQUEST §R2 |
| F16 | Global Backgrounds & Ambient Lighting Polish | Directional studio vignettes and subtle surface depth across all 6 public pages. | M3 | ORIGINAL_REQUEST §R2 |
| F17 | Directory Mirror Parity & Synchronization | Sync all new assets, HTML, and CSS between `public/` and `teanbris-studio-main/public/`, resolving existing discrepancies. | M4 | ORIGINAL_REQUEST §R4 |
| F18 | Brand Invariant & Anti-Slop Enforcement | Automated audit verifying 0 double slashes (`//`), 0 fake HUDs/coordinates/crystals/status bars. | M4 | ORIGINAL_REQUEST §R3 |
| F19 | Google Tag (`G-6FG6VE0F42`) Preservation | Verify Google Tag is preserved immediately after `<head>` across all production HTML pages. | M4 | ORIGINAL_REQUEST §R4 |
| F20 | Dev Server Health & Zero Broken Paths | Verify `serve-dev.js` on port 3000 serves all pages without console errors, 404s, or broken paths. | M4 | ORIGINAL_REQUEST §R4 |
| F21 | E2E Testing Suite (Tiers 1–4) | Automated opaque-box test suite verifying all 20 features, visual depth, and invariants. | E2E | ORIGINAL_REQUEST Acceptance Criteria |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | 3D Asset Creation in Blender 4.2 LTS | F1, F2, F3, F4, F5, F6, F7, F8 | Survey complete | DONE |
| M2 | Homepage `#modalities` 3D Exploded Board View | F9, F10, F11 | M1 | DONE |
| M3 | Public Pages Visual Depth Polish & 3D Upgrades | F12, F13, F14, F15, F16 | M1, M2 | DONE |
| M4 | Sync, Invariant Enforcement & System Verification | F17, F18, F19, F20 | M2, M3 | DONE |
| E2E | E2E Testing Track | F21 (Tiers 1–4 Test Suite, TEST_INFRA.md, TEST_READY.md) | Survey complete | DONE |

## Interface Contracts
### 3D Assets (Blender) ↔ Frontend (`public/assets/3d/`, `public/assets/bg/`)
- **Modality Hardware Assets**:
  - `public/assets/3d/hardware-chassis.webp`: Matte dark OLED slate frame (1024x1024, RGBA alpha)
  - `public/assets/3d/hardware-core-wafer.webp`: Semiconductor processor core with micro-fins (1024x1024, RGBA alpha)
  - `public/assets/3d/modality-voice.webp`: Acoustic waveform collector & diaphragm grille (800x800, RGBA alpha)
  - `public/assets/3d/modality-vision.webp`: Optical sensor matrix with anti-reflective aperture (800x800, RGBA alpha)
  - `public/assets/3d/modality-text.webp`: Semantic tokenizer wafer with structured matrix (800x800, RGBA alpha)
  - `public/assets/3d/modality-review.webp`: Audit & adjudication interlock with verified mint seal (800x800, RGBA alpha)
  - `public/assets/3d/modular-data-core.glb`: Draco-compressed GLB 3D model (<400 KB)
- **Background Depth Plates**:
  - `public/assets/bg/modalities-stage-bg.webp`: Precision-milled dark slate stage plate with soft optical rim vignette (1920x1080)
  - `public/assets/bg/tactile-slate-grain.webp`: Micro-surface OLED slate texture tile (512x512, seamless)
  - `public/assets/bg/tactile-paper-grain.webp`: Warm paper proof subtle surface texture (512x512, seamless)
  - `public/assets/bg/pipeline-stage-nodes.webp`: 3D isometric pipeline stage gates for `process.html`

### Frontend Markup & CSS Contracts
- **`#modalities` DOM Structure**:
  - Container `.ts-data-scene` with `data-active-face="0..3"`
  - `.ts-data-prism` containing `.ts-data-layer--chassis`, `.ts-data-layer--core`, `.ts-data-layer--face[0..3]`
  - CSS custom properties: `--explode-z`, `--explode-y`, `--data-turn`, `--data-tilt`
  - Controlled by scroll progress and user drag/click events in `homepage-2026.js`
- **Subpage Visual Depth Containers**:
  - `.ts-stage-pipeline` in `process.html` replacing or wrapping `.ts-flow`
  - `.ts-modality-badge` in `services.html` `.ts-grid-v2` panels
  - `.ts-founder-card` in `about.html` integrating `ARFAT.png`

## Code Layout
- `public/index.html`: Homepage with upgraded `#modalities` 3D section
- `public/about.html`: About page with founder showcase and tactile card depth
- `public/services.html`: Services page with 3D tactile modality relief badges
- `public/process.html`: Process page with interactive 3D pipeline stage visualization
- `public/philosophy.html`: Philosophy page with paper proof tactile depth
- `public/contact.html`: Contact page with precision-milled briefing card
- `public/site-system-2026.css`: Global design system tokens and background textures
- `public/homepage-2026.css`: Homepage styling and 3D exploded board transformation
- `public/homepage-2026.js`: 3D interaction rig (scroll explosion, turntable, tilt)
- `public/assets/3d/`: Rendered PBR 3D assets and GLB models
- `public/assets/bg/`: Rendered background depth plates and micro-textures
- `scripts/blender/`: Autonomous Python modeling and rendering scripts for Blender 4.2 LTS
- `scripts/sync-public.js`: Synchronization script between `public/` and `teanbris-studio-main/public/`
- `tests/e2e/`: Requirement-driven E2E test suites (Tiers 1–4)
