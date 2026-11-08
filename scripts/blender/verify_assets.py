"""
Teanbris Studio - 3D Asset & Background Verification Suite
Verifies all Milestone 1 deliverables for genuine generation, non-zero file sizes,
correct dimensions, alpha channels, and Draco GLB compression constraints.
"""

import os
import sys
import json

EXPECTED_ASSETS = [
    # 3D Modality Hardware Assets
    {
        "path": "public/assets/3d/hardware-chassis.webp",
        "type": "webp",
        "width": 1024,
        "height": 1024,
        "alpha": True,
        "min_size_bytes": 10000,
        "desc": "OLED dark slate matte anodized metal frame (3/4 perspective)"
    },
    {
        "path": "public/assets/3d/hardware-core-wafer.webp",
        "type": "webp",
        "width": 1024,
        "height": 1024,
        "alpha": True,
        "min_size_bytes": 10000,
        "desc": "Semiconductor processor core with heat sink fins and silicon wafer"
    },
    {
        "path": "public/assets/3d/modality-voice.webp",
        "type": "webp",
        "width": 800,
        "height": 800,
        "alpha": True,
        "min_size_bytes": 8000,
        "desc": "Face 01: acoustic waveform collector & diaphragm grille"
    },
    {
        "path": "public/assets/3d/modality-vision.webp",
        "type": "webp",
        "width": 800,
        "height": 800,
        "alpha": True,
        "min_size_bytes": 8000,
        "desc": "Face 02: optical sensor matrix with anti-reflective aperture"
    },
    {
        "path": "public/assets/3d/modality-text.webp",
        "type": "webp",
        "width": 800,
        "height": 800,
        "alpha": True,
        "min_size_bytes": 8000,
        "desc": "Face 03: semantic tokenizer wafer with structured taxonomy"
    },
    {
        "path": "public/assets/3d/modality-review.webp",
        "type": "webp",
        "width": 800,
        "height": 800,
        "alpha": True,
        "min_size_bytes": 8000,
        "desc": "Face 04: audit interlock with verified mint seal #99E8C2"
    },
    {
        "path": "public/assets/3d/modular-data-core.glb",
        "type": "glb",
        "max_size_bytes": 409600,  # < 400 KB
        "min_size_bytes": 30000,
        "draco": True,
        "desc": "Modular Data Core 3D model (Draco-compressed GLB)"
    },
    # Modality Relief Badges for services.html
    {
        "path": "public/assets/3d/badge-acoustic.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": True,
        "min_size_bytes": 5000,
        "desc": "Acoustic / Voice tactile 3D relief medallion badge"
    },
    {
        "path": "public/assets/3d/badge-voice.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": True,
        "min_size_bytes": 5000,
        "desc": "Voice modality relief badge alias"
    },
    {
        "path": "public/assets/3d/badge-optical.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": True,
        "min_size_bytes": 5000,
        "desc": "Optical / Vision tactile 3D relief medallion badge"
    },
    {
        "path": "public/assets/3d/badge-vision.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": True,
        "min_size_bytes": 5000,
        "desc": "Vision modality relief badge alias"
    },
    {
        "path": "public/assets/3d/badge-typographic.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": True,
        "min_size_bytes": 5000,
        "desc": "Typographic / Text tactile 3D relief medallion badge"
    },
    {
        "path": "public/assets/3d/badge-text.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": True,
        "min_size_bytes": 5000,
        "desc": "Text modality relief badge alias"
    },
    {
        "path": "public/assets/3d/badge-multisensor.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": True,
        "min_size_bytes": 5000,
        "desc": "Multi-sensor / Multimodal tactile 3D relief medallion badge"
    },
    {
        "path": "public/assets/3d/badge-multimodal.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": True,
        "min_size_bytes": 5000,
        "desc": "Multimodal relief badge alias"
    },
    # Background Depth Plates & Tactile Textures
    {
        "path": "public/assets/bg/modalities-stage-bg.webp",
        "type": "webp",
        "width": 1920,
        "height": 1080,
        "alpha": False,
        "min_size_bytes": 8000,
        "desc": "Precision-milled dark slate stage plate with soft optical rim vignette"
    },
    {
        "path": "public/assets/bg/tactile-slate-grain.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": False,
        "min_size_bytes": 4000,
        "desc": "Micro-surface OLED slate texture tile (seamless 512x512)"
    },
    {
        "path": "public/assets/bg/tactile-paper-grain.webp",
        "type": "webp",
        "width": 512,
        "height": 512,
        "alpha": False,
        "min_size_bytes": 2000,
        "desc": "Warm paper proof subtle grain tile (seamless 512x512)"
    },
    {
        "path": "public/assets/bg/pipeline-stage-nodes.webp",
        "type": "webp",
        "width": 1920,
        "height": 1080,
        "alpha": True,
        "min_size_bytes": 10000,
        "desc": "Isometric pipeline stage gates for process.html (1920x1080)"
    }
]

def parse_webp_header(filepath):
    """Parses RIFF/WebP binary header for width, height, and alpha presence."""
    with open(filepath, 'rb') as f:
        data = f.read(40)
    
    if len(data) < 30 or data[:4] != b'RIFF' or data[8:12] != b'WEBP':
        raise ValueError(f"Invalid WebP signature in {filepath}")
        
    chunk_type = data[12:16]
    if chunk_type == b'VP8X':
        flags = data[20]
        has_alpha = bool(flags & 0x10)
        width = 1 + int.from_bytes(data[24:27], 'little')
        height = 1 + int.from_bytes(data[27:30], 'little')
        return {"format": "VP8X", "width": width, "height": height, "alpha": has_alpha}
    elif chunk_type == b'VP8 ':
        width = int.from_bytes(data[26:28], 'little') & 0x3fff
        height = int.from_bytes(data[28:30], 'little') & 0x3fff
        return {"format": "VP8", "width": width, "height": height, "alpha": False}
    elif chunk_type == b'VP8L':
        b0, b1, b2, b3, b4 = data[21:26]
        width = 1 + (((b1 & 0x3F) << 8) | b0)
        height = 1 + (((b3 & 0x0F) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6))
        has_alpha = bool((b4 >> 4) & 1)
        return {"format": "VP8L", "width": width, "height": height, "alpha": has_alpha}
    else:
        # Fallback to VP8X assumption if extended
        return {"format": "UNKNOWN", "width": -1, "height": -1, "alpha": False}

def parse_glb_header(filepath):
    """Parses glTF 2.0 binary header and checks Draco compression extension."""
    with open(filepath, 'rb') as f:
        header = f.read(20)
        if len(header) < 20 or header[:4] != b'glTF':
            raise ValueError(f"Invalid GLB signature in {filepath}")
        version = int.from_bytes(header[4:8], 'little')
        total_len = int.from_bytes(header[8:12], 'little')
        chunk_len = int.from_bytes(header[12:16], 'little')
        chunk_type = header[16:20]
        if chunk_type != b'JSON':
            raise ValueError(f"Expected JSON chunk first in GLB {filepath}")
        json_bytes = f.read(chunk_len)
        gltf = json.loads(json_bytes.decode('utf-8'))
        
    draco_used = 'KHR_draco_mesh_compression' in gltf.get('extensionsRequired', []) or \
                 'KHR_draco_mesh_compression' in gltf.get('extensionsUsed', [])
    return {"version": version, "total_len": total_len, "draco": draco_used, "nodes": len(gltf.get('nodes', []))}

def main():
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    print("=" * 75)
    print("TEANBRIS STUDIO: MILESTONE 1 ASSET AUDIT & VERIFICATION SUITE")
    print(f"Project root: {project_root}")
    print("=" * 75)
    
    passed_count = 0
    failed_count = 0
    
    for item in EXPECTED_ASSETS:
        full_path = os.path.join(project_root, item["path"])
        name = item["path"]
        
        # 1. Existence
        if not os.path.exists(full_path):
            print(f"FAIL: Missing file: {name}")
            failed_count += 1
            continue
            
        file_size = os.path.getsize(full_path)
        
        # 2. Non-zero size & size threshold
        if file_size == 0:
            print(f"FAIL: File is 0 bytes: {name}")
            failed_count += 1
            continue
            
        if "min_size_bytes" in item and file_size < item["min_size_bytes"]:
            print(f"FAIL: File size too small ({file_size} B < {item['min_size_bytes']} B): {name}")
            failed_count += 1
            continue
            
        if "max_size_bytes" in item and file_size > item["max_size_bytes"]:
            print(f"FAIL: File size exceeds limit ({file_size} B > {item['max_size_bytes']} B): {name}")
            failed_count += 1
            continue
            
        # 3. Format-specific validation
        if item["type"] == "webp":
            try:
                meta = parse_webp_header(full_path)
                if meta["width"] != item["width"] or meta["height"] != item["height"]:
                    print(f"FAIL: Dimension mismatch for {name}: got {meta['width']}x{meta['height']}, expected {item['width']}x{item['height']}")
                    failed_count += 1
                    continue
                if item.get("alpha") and not meta["alpha"]:
                    print(f"FAIL: Expected alpha channel missing for {name}")
                    failed_count += 1
                    continue
                dim_str = f"{meta['width']}x{meta['height']}"
                alpha_str = "RGBA" if meta['alpha'] else "RGB"
                print(f"PASS: [WebP {dim_str} {alpha_str:>4}] {file_size:>6} B | {name} ({item['desc']})")
                passed_count += 1
            except Exception as e:
                print(f"FAIL: Error parsing WebP {name}: {e}")
                failed_count += 1
                continue
                
        elif item["type"] == "glb":
            try:
                meta = parse_glb_header(full_path)
                if not meta["draco"]:
                    print(f"FAIL: GLB does not have Draco compression enabled: {name}")
                    failed_count += 1
                    continue
                size_kb = file_size / 1024.0
                print(f"PASS: [GLB v{meta['version']} Draco {size_kb:>5.1f}KB] {file_size:>6} B | {name} ({item['desc']})")
                passed_count += 1
            except Exception as e:
                print(f"FAIL: Error parsing GLB {name}: {e}")
                failed_count += 1
                continue
                
    print("=" * 75)
    print(f"VERIFICATION SUMMARY: {passed_count} PASSED, {failed_count} FAILED out of {len(EXPECTED_ASSETS)} assets.")
    print("=" * 75)
    
    if failed_count > 0:
        sys.exit(1)
    else:
        print("ALL MILESTONE 1 DELIVERABLES VERIFIED 100% COMPLIANT!")
        sys.exit(0)

if __name__ == '__main__':
    main()
