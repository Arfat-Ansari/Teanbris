# Teanbris Studio Engineering & Content Invariants

## 1. Domain Separation
- **Main Domain (`teanbrisstudio.in`)**: Exclusively reserved for Enterprise AI Data Collection, Annotation, RLHF / Model Alignment, and Software Infrastructure.
- **Creative Subsite (`services.teanbrisstudio.in`)**: All commercial video post-production, shoe/brand commercials, motion design showreels, and creative agency services must be routed here. Do not embed commercial video showreels on the main domain.

## 2. Data & Pricing Integrity
- Never invent or display mock projects or fabricated payment rates (e.g., ₹2,200, ₹3,500/batch) unless explicitly configured by the business owner.
- The two verified operational projects are:
  1. `Indian Language Speaker Registration Form` (ID: `lBpzydH2qehXGKxg8FlM`)
  2. `Object Image Collection Project` (ID: `ljJmwNupnkkwFQw0EmAF`)

## 3. Visual & Aesthetic Standards (No AI Slop)
- Never use programmer double slashes (`//`) in visible UI labels, cards, or badges (e.g., use `01. Dataset Engineering`, not `01 // AI Data`).
- Never inject fake sci-fi HUD telemetry, fake coordinates, wireframe polygon crystals, or robotic status bars (`PIPELINE SYNCHRONIZED`, `SLA INTEGRITY: 99.8%`). Maintain refined human editorial design (Inter / Outfit typography, dark OLED slate, high-contrast accessible borders).

## 4. Git & Deployment Constraints
- Do NOT run `git commit` or `git push` to remote GitHub repositories without explicit instruction from Arfat.
- Keep the local dev server running (`serve-dev.js` on port 3000) for real-time verification.
- Maintain exact synchronization between `public/` and `teanbris-studio-main/public/`.
- Preserve Google Tag `G-6FG6VE0F42` immediately after `<head>` on all production HTML pages.
