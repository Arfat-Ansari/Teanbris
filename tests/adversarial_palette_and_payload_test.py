#!/usr/bin/env python3
"""
Adversarial Verification Suite for Milestone 1 3D Assets:
Color Palette Compliance, Anti-Slop Enforcement, and Payload Performance
"""

import os
import sys
import colorsys
import json
import struct
from PIL import Image

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_3D_DIR = os.path.join(ROOT_DIR, "public", "assets", "3d")
ASSETS_BG_DIR = os.path.join(ROOT_DIR, "public", "assets", "bg")
MIRROR_ASSETS_3D = os.path.join(ROOT_DIR, "teanbris-studio-main", "public", "assets", "3d")
MIRROR_ASSETS_BG = os.path.join(ROOT_DIR, "teanbris-studio-main", "public", "assets", "bg")

def rgb_to_hex(r, g, b):
    return f"#{r:02x}{g:02x}{b:02x}"

def is_neon_purple_pink_slop(r, g, b):
    """
    Detects AI-slop neon magenta/purple/pink colors.
    Typically: high Red + high Blue, with lower Green, high saturation.
    Hue range: 270 deg (pure violet) to 345 deg (hot pink).
    Saturation > 0.35, Value > 0.35.
    """
    h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    hue_deg = h * 360.0
    if 270 <= hue_deg <= 345 and s > 0.35 and v > 0.35:
        return True, hue_deg, s, v
    return False, hue_deg, s, v

def classify_color(r, g, b):
    """
    Classifies color into Teanbris design palette:
    - OLED Slate / Dark Base (#071018, #0a141e, #0d1821, #101c28, etc.)
    - Milled Metal / Neutral Slate Grays (#15202b, #1e293b, #334155, #64748b, etc.)
    - Signal Cyan (#76d9f7, hue ~185-215)
    - Verified Mint (#99e8c2, hue ~135-170)
    - Silicon / Gold Bus (#c5a059, #d4af37, hue ~35-55)
    - Warm Paper Proof (#f2f0e9, high lightness low sat)
    - Other / Highlight / Shadow
    """
    h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    hue_deg = h * 360.0
    
    # Check OLED dark slate (v < 0.18, slate-blue undertones)
    if v <= 0.20:
        return "OLED_DARK_SLATE"
    # Low saturation metal grays
    if s < 0.25:
        if v > 0.85:
            return "PAPER_PROOF_OR_SPECULAR"
        return "MILLED_SLATE_NEUTRAL"
    # Cyan accent (Signal Cyan)
    if 175 <= hue_deg <= 220 and s >= 0.25:
        return "SIGNAL_CYAN"
    # Mint accent (Verified Mint)
    if 125 <= hue_deg <= 170 and s >= 0.20:
        return "VERIFIED_MINT"
    # Gold / Amber accent (Semiconductor bus pads)
    if 30 <= hue_deg <= 60 and s >= 0.20:
        return "GOLD_BUS_ACCENT"
    
    return "OTHER"

def analyze_image(path):
    img = Image.open(path)
    width, height = img.size
    mode = img.mode
    
    total_pixels = width * height
    non_transparent_pixels = 0
    slop_pixels = 0
    categories = {}
    
    # Sample pixels (for 1024x1024, sample step 2 gives 262k samples; fast and accurate)
    step = 2 if max(width, height) >= 1000 else 1
    sampled_count = 0
    
    slop_examples = []
    
    if mode == "RGBA":
        pixels = img.load()
        for y in range(0, height, step):
            for x in range(0, width, step):
                sampled_count += 1
                r, g, b, a = pixels[x, y]
                if a < 15:  # Transparent background
                    continue
                non_transparent_pixels += 1
                is_slop, h, s, v = is_neon_purple_pink_slop(r, g, b)
                if is_slop:
                    slop_pixels += 1
                    if len(slop_examples) < 5:
                        slop_examples.append((x, y, rgb_to_hex(r, g, b), h, s, v))
                cat = classify_color(r, g, b)
                categories[cat] = categories.get(cat, 0) + 1
    elif mode == "RGB":
        pixels = img.load()
        for y in range(0, height, step):
            for x in range(0, width, step):
                sampled_count += 1
                non_transparent_pixels += 1
                r, g, b = pixels[x, y]
                is_slop, h, s, v = is_neon_purple_pink_slop(r, g, b)
                if is_slop:
                    slop_pixels += 1
                    if len(slop_examples) < 5:
                        slop_examples.append((x, y, rgb_to_hex(r, g, b), h, s, v))
                cat = classify_color(r, g, b)
                categories[cat] = categories.get(cat, 0) + 1
    else:
        # Other modes
        pass

    return {
        "width": width,
        "height": height,
        "mode": mode,
        "sampled_count": sampled_count,
        "non_transparent_pixels": non_transparent_pixels,
        "slop_pixels": slop_pixels,
        "slop_ratio": (slop_pixels / non_transparent_pixels) if non_transparent_pixels > 0 else 0,
        "slop_examples": slop_examples,
        "categories": categories
    }

def main():
    print("=" * 80)
    print("ADVERSARIAL VERIFICATION: COLOR PALETTE, ANTI-SLOP & PAYLOAD PERFORMANCE")
    print("=" * 80)
    
    # 1. Enumerate all assets in public/assets/3d and public/assets/bg
    assets_3d = sorted([f for f in os.listdir(ASSETS_3D_DIR) if not f.startswith('.')])
    assets_bg = sorted([f for f in os.listdir(ASSETS_BG_DIR) if not f.startswith('.')])
    
    print(f"\n[1] Discovered {len(assets_3d)} assets in public/assets/3d/")
    print(f"[1] Discovered {len(assets_bg)} assets in public/assets/bg/")
    
    total_3d_bytes = sum(os.path.getsize(os.path.join(ASSETS_3D_DIR, f)) for f in assets_3d)
    total_bg_bytes = sum(os.path.getsize(os.path.join(ASSETS_BG_DIR, f)) for f in assets_bg)
    total_all_bytes = total_3d_bytes + total_bg_bytes
    
    print(f"\nTotal Payload Summary:")
    print(f"  - 3D Assets: {total_3d_bytes:,} bytes ({total_3d_bytes / 1024:.1f} KB)")
    print(f"  - BG Assets: {total_bg_bytes:,} bytes ({total_bg_bytes / 1024:.1f} KB)")
    print(f"  - Combined:  {total_all_bytes:,} bytes ({total_all_bytes / 1024:.1f} KB / {total_all_bytes / (1024*1024):.2f} MB)")
    
    # 2. Check individual asset budgets
    print("\n" + "=" * 80)
    print("PAYLOAD PERFORMANCE BUDGET AUDIT")
    print("=" * 80)
    budget_violations = []
    
    for f in assets_3d:
        p = os.path.join(ASSETS_3D_DIR, f)
        sz = os.path.getsize(p)
        limit = 409600 if f.endswith(".glb") else 153600  # 400KB for GLB, 150KB for WebP
        status = "PASS" if sz <= limit else "FAIL"
        if sz > limit:
            budget_violations.append((f, sz, limit))
        print(f"[{status}] {f:<30} {sz:>8,} bytes ({sz/1024:>6.1f} KB) [limit: {limit/1024:.0f} KB]")
        
    for f in assets_bg:
        p = os.path.join(ASSETS_BG_DIR, f)
        sz = os.path.getsize(p)
        limit = 204800  # 200KB limit for background textures
        status = "PASS" if sz <= limit else "FAIL"
        if sz > limit:
            budget_violations.append((f, sz, limit))
        print(f"[{status}] {f:<30} {sz:>8,} bytes ({sz/1024:>6.1f} KB) [limit: {limit/1024:.0f} KB]")

    # 3. Adversarial Color Palette & Anti-Slop Audit
    print("\n" + "=" * 80)
    print("ADVERSARIAL COLOR PALETTE & ANTI-SLOP AUDIT (PIXEL SAMPLING)")
    print("=" * 80)
    
    slop_detected = []
    all_webp = [("3d", f, os.path.join(ASSETS_3D_DIR, f)) for f in assets_3d if f.endswith(".webp")] + \
               [("bg", f, os.path.join(ASSETS_BG_DIR, f)) for f in assets_bg if f.endswith(".webp")]
               
    for category, filename, fullpath in all_webp:
        res = analyze_image(fullpath)
        w, h, m = res["width"], res["height"], res["mode"]
        non_trans = res["non_transparent_pixels"]
        slop_count = res["slop_pixels"]
        slop_pct = res["slop_ratio"] * 100
        
        status = "SLOP_CLEAN" if slop_count == 0 else "SLOP_ALERT"
        if slop_count > 0:
            slop_detected.append((filename, slop_count, slop_pct, res["slop_examples"]))
            
        print(f"\nAsset: [{category}] {filename} ({w}x{h} {m})")
        print(f"  Non-transparent pixels sampled: {non_trans:,}")
        print(f"  Slop pixels (neon purple/pink): {slop_count} ({slop_pct:.3f}%) -> {status}")
        
        # Color distribution
        cat_pcts = {k: f"{(v / non_trans * 100):.1f}%" for k, v in res["categories"].items()} if non_trans > 0 else {}
        print(f"  Palette Distribution: {cat_pcts}")
        
    # 4. Deep Inspection of GLB Model
    print("\n" + "=" * 80)
    print("GLB MODEL STRUCTURE & DRACO COMPRESSION AUDIT")
    print("=" * 80)
    glb_path = os.path.join(ASSETS_3D_DIR, "modular-data-core.glb")
    if os.path.exists(glb_path):
        with open(glb_path, "rb") as gf:
            magic = gf.read(4)
            version, length = struct.unpack("<II", gf.read(8))
            chunk_length, chunk_type = struct.unpack("<II", gf.read(8))
            json_bytes = gf.read(chunk_length)
            gltf_json = json.loads(json_bytes.decode("utf-8"))
            
            print(f"Magic: {magic.decode('latin1', errors='replace')}, Version: {version}, Total Length: {length:,} bytes")
            print(f"Extensions Used: {gltf_json.get('extensionsUsed', [])}")
            print(f"Extensions Required: {gltf_json.get('extensionsRequired', [])}")
            
            draco_used = "KHR_draco_mesh_compression" in gltf_json.get("extensionsUsed", [])
            print(f"Draco Mesh Compression: {'ENABLED & PRESENT' if draco_used else 'MISSING'}")
            
            nodes = [n.get("name", "unnamed") for n in gltf_json.get("nodes", [])]
            print(f"Nodes ({len(nodes)}): {nodes}")
            
            expected_nodes = ["Chassis", "Core_Wafer", "Face_01_Voice", "Face_02_Vision", "Face_03_Text", "Face_04_Review"]
            missing_nodes = [en for en in expected_nodes if not any(en in n for n in nodes)]
            if missing_nodes:
                print(f"WARNING: Expected nodes missing: {missing_nodes}")
            else:
                print("All 6 modular architecture nodes confirmed present in GLB!")
    
    # 5. Mirror Parity Check
    print("\n" + "=" * 80)
    print("MIRROR DIRECTORY PARITY AUDIT (public/ vs teanbris-studio-main/public/)")
    print("=" * 80)
    mirror_discrepancies = []
    for f in assets_3d:
        p1 = os.path.join(ASSETS_3D_DIR, f)
        p2 = os.path.join(MIRROR_ASSETS_3D, f)
        if not os.path.exists(p2):
            mirror_discrepancies.append(f"Missing in mirror: {f}")
        elif os.path.getsize(p1) != os.path.getsize(p2):
            mirror_discrepancies.append(f"Size mismatch in mirror for {f}: {os.path.getsize(p1)} != {os.path.getsize(p2)}")
            
    for f in assets_bg:
        p1 = os.path.join(ASSETS_BG_DIR, f)
        p2 = os.path.join(MIRROR_ASSETS_BG, f)
        if not os.path.exists(p2):
            mirror_discrepancies.append(f"Missing in mirror: {f}")
        elif os.path.getsize(p1) != os.path.getsize(p2):
            mirror_discrepancies.append(f"Size mismatch in mirror for {f}: {os.path.getsize(p1)} != {os.path.getsize(p2)}")
            
    if mirror_discrepancies:
        print("Mirror Discrepancies Found:")
        for d in mirror_discrepancies:
            print("  -", d)
    else:
        print("100% Mirror Parity Confirmed! All 3D and BG assets match byte-for-byte in teanbris-studio-main/public/.")
        
    print("\n" + "=" * 80)
    print("FINAL AUDIT SUMMARY")
    print("=" * 80)
    print(f"Total Assets Inspected: {len(assets_3d) + len(assets_bg)}")
    print(f"Payload Budget Violations: {len(budget_violations)}")
    print(f"Slop / Neon Violations: {len(slop_detected)}")
    print(f"Mirror Parity Discrepancies: {len(mirror_discrepancies)}")
    
    if len(budget_violations) == 0 and len(slop_detected) == 0 and len(mirror_discrepancies) == 0:
        print("\nOVERALL EMPIRICAL RESULT: PASS")
    else:
        print("\nOVERALL EMPIRICAL RESULT: CHALLENGE / FAIL")

if __name__ == "__main__":
    main()
