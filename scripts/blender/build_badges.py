"""
Teanbris Studio - Modality Relief Badges Pipeline
Generates tactile 3D relief badge assets for services.html:
- public/assets/3d/badge-acoustic.webp (& badge-voice.webp) (512x512, RGBA)
- public/assets/3d/badge-optical.webp (& badge-vision.webp) (512x512, RGBA)
- public/assets/3d/badge-typographic.webp (& badge-text.webp) (512x512, RGBA)
- public/assets/3d/badge-multisensor.webp (& badge-multimodal.webp) (512x512, RGBA)

Adheres strictly to dark OLED slate palette (#071018, #0D1821), signal cyan (#76D9F7),
verified mint (#99E8C2), micro-milled industrial aesthetics, and Blender 4.2 LTS EEVEE Next.
"""

import bpy
import bmesh
import math
import os
import shutil
import sys

script_dir = os.path.dirname(os.path.realpath(__file__))
if script_dir not in sys.path:
    sys.path.append(script_dir)

from materials import get_slate_materials, hex_to_linear, create_pbr_material

def clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def create_beveled_box(name, size, bevel_width=0.03, bevel_segments=3, location=(0,0,0), material=None):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel_width > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel_width, segments=bevel_segments, profile=0.5, affect='EDGES')
    bm.to_mesh(mesh)
    bm.free()
    
    obj.location = location
    if material:
        obj.data.materials.append(material)
    for poly in mesh.polygons:
        poly.use_smooth = True
    return obj

def create_cylinder(name, radius, depth, location=(0,0,0), rotation=(0,0,0), vertices=64, material=None):
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=vertices, radius1=radius, radius2=radius, depth=depth)
    bm.to_mesh(mesh)
    bm.free()
    
    obj.location = location
    obj.rotation_euler = rotation
    if material:
        obj.data.materials.append(material)
    for poly in mesh.polygons:
        poly.use_smooth = True
    return obj

def create_base_medallion(mats):
    """Creates the standard industrial dark slate medallion disc with beveled rim."""
    parts = []
    # Outer dark slate disc (radius 1.15, thickness 0.12)
    base_disc = create_cylinder("Badge_Base_Disc", radius=1.15, depth=0.12, location=(0, 0, 0), material=mats['dark_slate'])
    # Raised metallic chamfer bezel ring
    bezel_ring = create_cylinder("Badge_Bezel_Ring", radius=1.12, depth=0.14, location=(0, 0, 0.02), material=mats['raised_slate'])
    # Inner milled dark steel recess
    inner_bed = create_cylinder("Badge_Inner_Bed", radius=0.98, depth=0.15, location=(0, 0, 0.03), material=mats['milled_steel'])
    parts.extend([base_disc, bezel_ring, inner_bed])
    return parts

# -------------------------------------------------------------------------
# 1. ACOUSTIC / VOICE BADGE
# -------------------------------------------------------------------------
def build_badge_acoustic(mats):
    parts = create_base_medallion(mats)
    
    # Cyan acoustic waveguide outer ring
    cyan_ring = create_cylinder("Acoustic_Cyan_Ring", radius=0.92, depth=0.03, location=(0, 0, 0.11), material=mats['signal_cyan'])
    parts.append(cyan_ring)
    
    # Concentric acoustic diaphragm grille rings
    for r in [0.25, 0.45, 0.65, 0.80]:
        ring = create_cylinder(f"Acoustic_Ring_{r}", radius=r, depth=0.02, location=(0, 0, 0.12), material=mats['dark_slate'])
        parts.append(ring)
        
    # Acoustic wave bars across horizontal axis
    for bi in range(-4, 5):
        bx = bi * 0.16
        bh = 0.08 + 0.38 * math.exp(-(bi**2) / 4.5)
        bar = create_beveled_box(f"WaveBar_{bi}", (0.05, bh, 0.03), 0.008, 2, (bx, 0, 0.13), mats['signal_cyan'])
        parts.append(bar)
        
    # Center gold diaphragm core
    center_core = create_cylinder("Acoustic_Center_Core", radius=0.12, depth=0.04, location=(0, 0, 0.135), material=mats['gold_bus'])
    parts.append(center_core)
    return parts

# -------------------------------------------------------------------------
# 2. OPTICAL / VISION BADGE
# -------------------------------------------------------------------------
def build_badge_optical(mats):
    parts = create_base_medallion(mats)
    
    # Stepped lens barrel
    barrel_outer = create_cylinder("Optical_Barrel_Outer", radius=0.88, depth=0.04, location=(0, 0, 0.11), material=mats['raised_slate'])
    barrel_mid = create_cylinder("Optical_Barrel_Mid", radius=0.74, depth=0.06, location=(0, 0, 0.12), material=mats['milled_steel'])
    barrel_inner = create_cylinder("Optical_Barrel_Inner", radius=0.60, depth=0.08, location=(0, 0, 0.13), material=mats['dark_slate'])
    parts.extend([barrel_outer, barrel_mid, barrel_inner])
    
    # Cyan aperture ring
    cyan_aperture = create_cylinder("Optical_Cyan_Aperture", radius=0.58, depth=0.02, location=(0, 0, 0.16), material=mats['signal_cyan'])
    # Deep anti-reflective glass element
    glass_element = create_cylinder("Optical_Glass_Element", radius=0.52, depth=0.03, location=(0, 0, 0.17), material=mats['optical_glass'])
    parts.extend([cyan_aperture, glass_element])
    
    # 4 Cardinal sensor calibration ticks
    for deg in [0, 90, 180, 270]:
        rad = math.radians(deg)
        tx = 0.82 * math.cos(rad)
        ty = 0.82 * math.sin(rad)
        tick = create_beveled_box(f"Optical_Tick_{deg}", (0.08, 0.025, 0.02), 0.004, 2, (tx, ty, 0.13), mats['signal_cyan'])
        tick.rotation_euler = (0, 0, rad)
        parts.append(tick)
        
    # Quad auxiliary sensor dots
    for deg in [45, 135, 225, 315]:
        rad = math.radians(deg)
        sx = 0.80 * math.cos(rad)
        sy = 0.80 * math.sin(rad)
        dot = create_cylinder(f"Optical_Aux_{deg}", radius=0.05, depth=0.03, location=(sx, sy, 0.13), material=mats['gold_bus'])
        parts.append(dot)
        
    return parts

# -------------------------------------------------------------------------
# 3. TYPOGRAPHIC / TEXT BADGE
# -------------------------------------------------------------------------
def build_badge_typographic(mats):
    parts = create_base_medallion(mats)
    
    # Tokenizer matrix bed (1.2 x 1.2 square)
    matrix_bed = create_beveled_box("Text_Matrix_Bed", (1.25, 1.25, 0.04), 0.02, 3, (0, 0, 0.11), mats['raised_slate'])
    parts.append(matrix_bed)
    
    # 4x4 array of semantic tokenizer cells
    pitch = 0.26
    for row in range(4):
        for col in range(4):
            cx = (col - 1.5) * pitch
            cy = (row - 1.5) * pitch
            
            # Cell substrate
            cell = create_beveled_box(f"Badge_Token_{row}_{col}", (0.20, 0.20, 0.025), 0.006, 2, (cx, cy, 0.135), mats['dark_slate'])
            # Pad material
            pad_mat = mats['signal_cyan'] if (row + col) % 2 == 0 else mats['gold_bus']
            pad = create_beveled_box(f"Badge_Pad_{row}_{col}", (0.10, 0.10, 0.015), 0.003, 2, (cx, cy, 0.15), pad_mat)
            parts.extend([cell, pad])
            
    # Orthogonal taxonomy bus traces
    for bus_pos in [-0.39, 0.39]:
        b_h = create_beveled_box(f"Badge_Bus_H_{bus_pos}", (1.10, 0.02, 0.01), 0.002, 2, (0, bus_pos, 0.14), mats['signal_cyan'])
        b_v = create_beveled_box(f"Badge_Bus_V_{bus_pos}", (0.02, 1.10, 0.01), 0.002, 2, (bus_pos, 0, 0.14), mats['gold_bus'])
        parts.extend([b_h, b_v])
        
    return parts

# -------------------------------------------------------------------------
# 4. MULTI-SENSOR / MULTIMODAL BADGE
# -------------------------------------------------------------------------
def build_badge_multisensor(mats):
    parts = create_base_medallion(mats)
    
    # Dual interconnected outer status rings: Cyan + Verified Mint
    cyan_weave_ring = create_cylinder("Multi_Cyan_Ring", radius=0.90, depth=0.03, location=(0, 0, 0.11), material=mats['signal_cyan'])
    mint_weave_ring = create_cylinder("Multi_Mint_Ring", radius=0.76, depth=0.035, location=(0, 0, 0.12), material=mats['verified_mint'])
    parts.extend([cyan_weave_ring, mint_weave_ring])
    
    # 4 Modality node nodes at cardinal directions
    node_coords = [(0, 0.65), (0.65, 0), (0, -0.65), (-0.65, 0)]
    for idx, (nx, ny) in enumerate(node_coords):
        n_plate = create_cylinder(f"Multi_Node_{idx}", radius=0.18, depth=0.04, location=(nx, ny, 0.135), material=mats['raised_slate'])
        n_dot = create_cylinder(f"Multi_Dot_{idx}", radius=0.09, depth=0.05, location=(nx, ny, 0.15), material=mats['signal_cyan'] if idx % 2 == 0 else mats['verified_mint'])
        parts.extend([n_plate, n_dot])
        
    # Central fusion core processor
    center_hub = create_beveled_box("Multi_Center_Hub", (0.42, 0.42, 0.05), 0.01, 3, (0, 0, 0.14), mats['milled_steel'])
    center_silicon = create_beveled_box("Multi_Center_Silicon", (0.32, 0.32, 0.03), 0.008, 2, (0, 0, 0.17), mats['silicon_wafer'])
    center_mint_seal = create_cylinder("Multi_Center_Seal", radius=0.08, depth=0.04, location=(0, 0, 0.185), material=mats['verified_mint'])
    parts.extend([center_hub, center_silicon, center_mint_seal])
    
    # Interconnecting bus channels
    bus_x = create_beveled_box("Multi_Bus_X", (1.20, 0.03, 0.015), 0.003, 2, (0, 0, 0.14), mats['gold_bus'])
    bus_y = create_beveled_box("Multi_Bus_Y", (0.03, 1.20, 0.015), 0.003, 2, (0, 0, 0.14), mats['gold_bus'])
    parts.extend([bus_x, bus_y])
    
    return parts

# -------------------------------------------------------------------------
# LIGHTING & CAMERA FOR BADGES
# -------------------------------------------------------------------------
def setup_badge_scene():
    # Key light: Top-left high-contrast area light
    key_light_data = bpy.data.lights.new(name="Badge_Key_Data", type='AREA')
    key_light_data.energy = 240.0
    key_light_data.size = 2.0
    key_light_data.color = (1.0, 0.98, 0.95)
    key_light = bpy.data.objects.new("Badge_Key", key_light_data)
    bpy.context.collection.objects.link(key_light)
    key_light.location = (1.8, -1.8, 2.8)
    key_light.rotation_euler = (math.radians(35), math.radians(15), math.radians(45))
    
    # Fill light from left
    fill_data = bpy.data.lights.new(name="Badge_Fill_Data", type='AREA')
    fill_data.energy = 50.0
    fill_data.size = 2.5
    fill_data.color = (0.75, 0.85, 0.95)
    fill_light = bpy.data.objects.new("Badge_Fill", fill_data)
    bpy.context.collection.objects.link(fill_light)
    fill_light.location = (-2.2, -1.2, 1.8)
    
    # Rim light from back
    rim_data = bpy.data.lights.new(name="Badge_Rim_Data", type='AREA')
    rim_data.energy = 120.0
    rim_data.size = 1.5
    rim_data.color = (0.85, 0.95, 1.0)
    rim_light = bpy.data.objects.new("Badge_Rim", rim_data)
    bpy.context.collection.objects.link(rim_light)
    rim_light.location = (-1.0, 2.2, 2.2)
    
    # Cyan specular kicker from bottom
    cyan_kicker_data = bpy.data.lights.new(name="Badge_Cyan_Data", type='POINT')
    cyan_kicker_data.energy = 25.0
    cyan_kicker_data.color = (0.46, 0.85, 0.97)
    cyan_kicker = bpy.data.objects.new("Badge_Cyan", cyan_kicker_data)
    bpy.context.collection.objects.link(cyan_kicker)
    cyan_kicker.location = (1.5, -1.5, -0.8)
    
    # Camera with TRACK_TO
    cam_data = bpy.data.cameras.new("Badge_Camera")
    cam_data.lens = 65
    cam_obj = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj
    
    target_empty = bpy.data.objects.new("Badge_Target", None)
    bpy.context.collection.objects.link(target_empty)
    target_empty.location = (0, 0, 0.08)
    
    # Slight perspective angle (0, -0.28, 3.2) to reveal 3D bezel relief and specular sheen
    cam_obj.location = (0.0, -0.28, 3.2)
    track = cam_obj.constraints.new(type='TRACK_TO')
    track.target = target_empty
    track.track_axis = 'TRACK_NEGATIVE_Z'
    track.up_axis = 'UP_Y'
    bpy.context.view_layer.update()
    
    return cam_obj

def render_badge(out_filepath, build_func):
    clean_scene()
    mats = get_slate_materials()
    build_func(mats)
    setup_badge_scene()
    
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.render.film_transparent = True
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 95
    scene.render.filepath = out_filepath
    
    print(f"Rendering relief badge: {out_filepath} (512x512)...")
    bpy.ops.render.render(write_still=True)
    print(f"Saved: {out_filepath}")

def main():
    print("=" * 60)
    print("TEANBRIS STUDIO: MODALITY RELIEF BADGES PIPELINE")
    print("=" * 60)
    
    mats = get_slate_materials()
    project_root = os.path.abspath(os.path.join(script_dir, "..", ".."))
    out_3d_dir = os.path.join(project_root, "public", "assets", "3d")
    os.makedirs(out_3d_dir, exist_ok=True)
    
    # 1. Acoustic / Voice
    path_acoustic = os.path.join(out_3d_dir, "badge-acoustic.webp")
    render_badge(path_acoustic, build_badge_acoustic)
    # Alias
    shutil.copyfile(path_acoustic, os.path.join(out_3d_dir, "badge-voice.webp"))
    
    # 2. Optical / Vision
    path_optical = os.path.join(out_3d_dir, "badge-optical.webp")
    render_badge(path_optical, build_badge_optical)
    # Alias
    shutil.copyfile(path_optical, os.path.join(out_3d_dir, "badge-vision.webp"))
    
    # 3. Typographic / Text
    path_typographic = os.path.join(out_3d_dir, "badge-typographic.webp")
    render_badge(path_typographic, build_badge_typographic)
    # Alias
    shutil.copyfile(path_typographic, os.path.join(out_3d_dir, "badge-text.webp"))
    
    # 4. Multi-sensor / Multimodal
    path_multisensor = os.path.join(out_3d_dir, "badge-multisensor.webp")
    render_badge(path_multisensor, build_badge_multisensor)
    # Alias
    shutil.copyfile(path_multisensor, os.path.join(out_3d_dir, "badge-multimodal.webp"))
    
    print("=" * 60)
    print("ALL 4 MODALITY RELIEF BADGES (& ALIASES) SUCCESSFULLY GENERATED!")
    print("=" * 60)

if __name__ == '__main__':
    main()
