"""
Teanbris Studio - Background Depth Plates & Tactile Textures Pipeline
Generates photorealistic rendered background assets for Teanbris Studio:
- public/assets/bg/modalities-stage-bg.webp (1920x1080, precision-milled dark slate stage plate)
- public/assets/bg/tactile-slate-grain.webp (512x512, seamless micro-surface OLED slate tile)
- public/assets/bg/tactile-paper-grain.webp (512x512, seamless warm paper proof texture tile)
- public/assets/bg/pipeline-stage-nodes.webp (1920x1080, isometric 3D pipeline stage gates for process.html)

Adheres strictly to dark OLED slate palette (#071018, #0D1821), signal cyan (#76D9F7),
verified mint (#99E8C2), zero AI slop, and Blender 4.2 LTS EEVEE Next.
"""

import bpy
import bmesh
import math
import os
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

def create_procedural_texture_material(name, base_color_1_hex, base_color_2_hex, scale=50.0, roughness=0.7, bump_strength=0.05):
    """Creates a material with procedural noise nodes for tactile surfaces."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    
    output = nodes.new(type='ShaderNodeOutputMaterial')
    output.location = (600, 0)
    
    bsdf = nodes.new(type='ShaderNodeBsdfPrincipled')
    bsdf.location = (200, 0)
    bsdf.inputs['Roughness'].default_value = roughness
    
    # Texture coordinate & mapping
    tex_coord = nodes.new(type='ShaderNodeTexCoord')
    tex_coord.location = (-600, 0)
    
    # Noise texture
    noise = nodes.new(type='ShaderNodeTexNoise')
    noise.location = (-400, 0)
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 8.0
    noise.inputs['Roughness'].default_value = 0.6
    
    # Color Ramp
    ramp = nodes.new(type='ShaderNodeValToRGB')
    ramp.location = (-150, 0)
    ramp.color_ramp.elements[0].position = 0.3
    ramp.color_ramp.elements[0].color = hex_to_linear(base_color_1_hex)
    ramp.color_ramp.elements[1].position = 0.7
    ramp.color_ramp.elements[1].color = hex_to_linear(base_color_2_hex)
    
    # Bump node
    bump = nodes.new(type='ShaderNodeBump')
    bump.location = (0, -200)
    bump.inputs['Strength'].default_value = bump_strength
    bump.inputs['Distance'].default_value = 0.1
    
    # Connect links
    links.new(tex_coord.outputs['Object'], noise.inputs['Vector'])
    links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])
    
    return mat

# -------------------------------------------------------------------------
# 1. MODALITIES STAGE BACKGROUND (1920x1080)
# -------------------------------------------------------------------------
def render_modalities_stage_bg(out_path):
    """
    Renders public/assets/bg/modalities-stage-bg.webp (1920x1080)
    - Dark OLED slate stage plate with soft optical rim vignette
    - Precision-machined circular turntable bed with concentric micro-lathe grooves
    - Studio key lighting and cyan rim glow centered on the interaction zone
    """
    clean_scene()
    mats = get_slate_materials()
    
    # Large base floor plane
    floor_mat = create_pbr_material("Floor_OLED_Slate", "#060D15", metallic=0.75, roughness=0.38)
    floor = create_beveled_box("Floor_Plane", (18.0, 14.0, 0.2), 0.05, 3, (0, 0, -0.2), floor_mat)
    
    # Circular turntable stage bed (radius 3.4)
    bed_mat = create_pbr_material("Turntable_Bed", "#09131D", metallic=0.85, roughness=0.28)
    bed = create_cylinder("Stage_Bed", radius=3.4, depth=0.10, location=(0, 0, -0.05), material=bed_mat)
    
    # Concentric micro-milled grooves on stage bed
    groove_mat = create_pbr_material("Milled_Groove", "#111D28", metallic=0.92, roughness=0.20)
    for r in [0.9, 1.5, 2.1, 2.7, 3.2]:
        ring = create_cylinder(f"Groove_Ring_{r}", radius=r, depth=0.015, location=(0, 0, 0.005), material=groove_mat)
        
    # Docking alignment markers (subtle signal cyan tick marks at 0°, 90°, 180°, 270°)
    for deg in [0, 90, 180, 270]:
        rad = math.radians(deg)
        mx = 2.7 * math.cos(rad)
        my = 2.7 * math.sin(rad)
        tick = create_beveled_box(f"StageTick_{deg}", (0.12, 0.03, 0.02), 0.005, 2, (mx, my, 0.01), mats['signal_cyan'])
        tick.rotation_euler = (0, 0, rad)
        
    # Central soft pedestal ring
    center_ring = create_cylinder("Center_Glow_Ring", radius=0.6, depth=0.015, location=(0, 0, 0.008), material=mats['signal_cyan'])
    
    # Overhead directional lighting setup
    # Key spot directly over the stage bed (focused pool of light)
    spot_data = bpy.data.lights.new(name="Stage_Spot_Data", type='SPOT')
    spot_data.energy = 380.0
    spot_data.spot_size = math.radians(65)
    spot_data.spot_blend = 0.65
    spot_data.color = (0.95, 0.98, 1.0)
    spot_light = bpy.data.objects.new("Stage_Spot", spot_data)
    bpy.context.collection.objects.link(spot_light)
    spot_light.location = (0, 0, 5.2)
    
    # Soft cyan rim backlight for optical halo
    halo_data = bpy.data.lights.new(name="Cyan_Halo_Data", type='POINT')
    halo_data.energy = 45.0
    halo_data.color = (0.46, 0.85, 0.97)
    halo_light = bpy.data.objects.new("Cyan_Halo", halo_data)
    bpy.context.collection.objects.link(halo_light)
    halo_light.location = (0, 1.8, 1.2)
    
    # Gentle fill from front
    fill_data = bpy.data.lights.new(name="Fill_Data", type='AREA')
    fill_data.energy = 60.0
    fill_data.size = 6.0
    fill_data.color = (0.75, 0.82, 0.90)
    fill_light = bpy.data.objects.new("Fill", fill_data)
    bpy.context.collection.objects.link(fill_light)
    fill_light.location = (0, -4.5, 3.5)
    fill_light.rotation_euler = (math.radians(45), 0, 0)
    
    # Camera setup (looking down at the stage bed at a refined editorial 3/4 angle)
    cam_data = bpy.data.cameras.new("Stage_Camera")
    cam_data.lens = 45
    cam_obj = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj
    
    cam_obj.location = (0, -4.6, 3.8)
    cam_obj.rotation_euler = (math.radians(52), 0, 0)
    
    # Render settings
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.render.film_transparent = False  # Full opaque background plate
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.quality = 92
    scene.render.filepath = out_path
    
    print(f"Rendering modalities stage background: {out_path} (1920x1080)...")
    bpy.ops.render.render(write_still=True)
    print(f"Saved: {out_path}")

# -------------------------------------------------------------------------
# 2. TACTILE SLATE GRAIN TILE (512x512)
# -------------------------------------------------------------------------
def render_tactile_slate_grain(out_path):
    """
    Renders public/assets/bg/tactile-slate-grain.webp (512x512)
    - Seamless procedural micro-surface OLED slate texture tile
    - Microscopic anodized surface noise between #071018 and #101C28
    """
    clean_scene()
    slate_mat = create_procedural_texture_material("Slate_Grain_Mat", "#071018", "#121E2A", scale=90.0, roughness=0.45, bump_strength=0.08)
    
    plane = create_beveled_box("Texture_Plane", (2.0, 2.0, 0.02), 0, 1, (0,0,0), slate_mat)
    
    # Flat even lighting
    sun_data = bpy.data.lights.new(name="Sun_Data", type='SUN')
    sun_data.energy = 3.5
    sun_data.color = (1.0, 1.0, 1.0)
    sun = bpy.data.objects.new("Sun", sun_data)
    bpy.context.collection.objects.link(sun)
    sun.location = (0, 0, 4.0)
    
    # Orthographic camera
    cam_data = bpy.data.cameras.new("Ortho_Camera")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 2.0
    cam_obj = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj
    cam_obj.location = (0, 0, 3.0)
    cam_obj.rotation_euler = (0, 0, 0)
    
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.render.film_transparent = False
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.quality = 90
    scene.render.filepath = out_path
    
    print(f"Rendering tactile slate grain tile: {out_path} (512x512)...")
    bpy.ops.render.render(write_still=True)
    print(f"Saved: {out_path}")

# -------------------------------------------------------------------------
# 3. TACTILE PAPER GRAIN TILE (512x512)
# -------------------------------------------------------------------------
def render_tactile_paper_grain(out_path):
    """
    Renders public/assets/bg/tactile-paper-grain.webp (512x512)
    - Seamless procedural warm paper proof surface texture tile
    - Microscopic paper fibers and tooth between #F2F0E9 and #E8E4DA
    """
    clean_scene()
    paper_mat = create_procedural_texture_material("Paper_Grain_Mat", "#F2F0E9", "#E6E2D6", scale=80.0, roughness=0.88, bump_strength=0.06)
    
    plane = create_beveled_box("Texture_Plane", (2.0, 2.0, 0.02), 0, 1, (0,0,0), paper_mat)
    
    # Flat even lighting
    sun_data = bpy.data.lights.new(name="Sun_Data", type='SUN')
    sun_data.energy = 3.5
    sun_data.color = (1.0, 0.99, 0.96)
    sun = bpy.data.objects.new("Sun", sun_data)
    bpy.context.collection.objects.link(sun)
    sun.location = (0, 0, 4.0)
    
    cam_data = bpy.data.cameras.new("Ortho_Camera")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 2.0
    cam_obj = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj
    cam_obj.location = (0, 0, 3.0)
    cam_obj.rotation_euler = (0, 0, 0)
    
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.render.film_transparent = False
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.quality = 90
    scene.render.filepath = out_path
    
    print(f"Rendering tactile paper grain tile: {out_path} (512x512)...")
    bpy.ops.render.render(write_still=True)
    print(f"Saved: {out_path}")

# -------------------------------------------------------------------------
# 4. PIPELINE STAGE NODES (1920x1080)
# -------------------------------------------------------------------------
def render_pipeline_stage_nodes(out_path):
    """
    Renders public/assets/bg/pipeline-stage-nodes.webp (1920x1080)
    - 3D isometric visualization of the 6 pipeline quality gates:
      01 Scope -> 02 Pilot -> 03 Prepare -> 04 Produce -> 05 Review -> 06 Deliver
    - Precision dark OLED slate pedestals with chamfered edges, connected by optical bus rails
    - Illuminated cyan (#76D9F7) and verified mint (#99E8C2) status beacons
    """
    clean_scene()
    mats = get_slate_materials()
    
    # Base dark slate stage floor
    floor_mat = create_pbr_material("Floor_Pipeline", "#060C14", metallic=0.8, roughness=0.35)
    floor = create_beveled_box("Floor", (20.0, 10.0, 0.2), 0.05, 3, (0, 0, -0.3), floor_mat)
    
    # Continuous optical bus rails connecting the 6 nodes
    bus_rail_1 = create_beveled_box("Bus_Rail_1", (15.0, 0.06, 0.03), 0.01, 2, (0, 0.25, 0.02), mats['gold_bus'])
    bus_rail_2 = create_beveled_box("Bus_Rail_2", (15.0, 0.06, 0.03), 0.01, 2, (0, -0.25, 0.02), mats['signal_cyan'])
    
    # 6 Precision stage pedestals
    # X coordinates from -6.25 to +6.25 in 6 steps
    stages = [
        ("01_Scope", -6.25, mats['signal_cyan']),
        ("02_Pilot", -3.75, mats['signal_cyan']),
        ("03_Prepare", -1.25, mats['signal_cyan']),
        ("04_Produce", 1.25, mats['signal_cyan']),
        ("05_Review", 3.75, mats['verified_mint']),
        ("06_Deliver", 6.25, mats['verified_mint'])
    ]
    
    for name, pos_x, accent_mat in stages:
        # Hexagonal / Chamfered pedestal block
        pedestal = create_beveled_box(f"Ped_{name}", (1.40, 1.40, 0.32), 0.06, 3, (pos_x, 0, 0.14), mats['dark_slate'])
        # Upper step
        upper_step = create_beveled_box(f"Step_{name}", (1.10, 1.10, 0.08), 0.03, 3, (pos_x, 0, 0.34), mats['raised_slate'])
        # Illuminated beacon ring / status indicator
        beacon = create_cylinder(f"Beacon_{name}", radius=0.38, depth=0.06, location=(pos_x, 0, 0.40), material=accent_mat)
        # Inner dark core
        inner_core = create_cylinder(f"Core_{name}", radius=0.24, depth=0.08, location=(pos_x, 0, 0.43), material=mats['milled_steel'])
        # Micro gold contact pin in center
        pin = create_cylinder(f"Pin_{name}", radius=0.06, depth=0.09, location=(pos_x, 0, 0.45), material=mats['gold_bus'])
        
    # High-contrast studio lighting
    # Overhead key light strip
    key_strip = bpy.data.lights.new(name="Key_Strip_Data", type='AREA')
    key_strip.energy = 420.0
    key_strip.size = 14.0
    key_strip.size_y = 3.0
    key_strip.color = (0.95, 0.98, 1.0)
    key_obj = bpy.data.objects.new("Key_Strip", key_strip)
    bpy.context.collection.objects.link(key_obj)
    key_obj.location = (0, -3.5, 5.0)
    key_obj.rotation_euler = (math.radians(35), 0, 0)
    
    # Cyan accent kicker from left
    cyan_kicker = bpy.data.lights.new(name="Cyan_Kicker_Data", type='POINT')
    cyan_kicker.energy = 80.0
    cyan_kicker.color = (0.46, 0.85, 0.97)
    cyan_obj = bpy.data.objects.new("Cyan_Kicker", cyan_kicker)
    bpy.context.collection.objects.link(cyan_obj)
    cyan_obj.location = (-6.5, -2.0, 2.0)
    
    # Mint accent kicker from right (over review/deliver)
    mint_kicker = bpy.data.lights.new(name="Mint_Kicker_Data", type='POINT')
    mint_kicker.energy = 80.0
    mint_kicker.color = (0.60, 0.91, 0.76)
    mint_obj = bpy.data.objects.new("Mint_Kicker", mint_kicker)
    bpy.context.collection.objects.link(mint_obj)
    mint_obj.location = (6.5, -2.0, 2.0)
    
    # Isometric camera setup (wide telephoto perspective)
    cam_data = bpy.data.cameras.new("Pipeline_Camera")
    cam_data.lens = 65
    cam_obj = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj
    
    cam_obj.location = (0, -11.2, 7.5)
    cam_obj.rotation_euler = (math.radians(58), 0, 0)
    
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.render.film_transparent = True  # Alpha channel on background for flexible layout integration
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 92
    scene.render.filepath = out_path
    
    print(f"Rendering pipeline stage nodes: {out_path} (1920x1080)...")
    bpy.ops.render.render(write_still=True)
    print(f"Saved: {out_path}")

def main():
    print("=" * 60)
    print("TEANBRIS STUDIO: BACKGROUND DEPTH PLATES & TEXTURES")
    print("=" * 60)
    
    project_root = os.path.abspath(os.path.join(script_dir, "..", ".."))
    out_bg_dir = os.path.join(project_root, "public", "assets", "bg")
    os.makedirs(out_bg_dir, exist_ok=True)
    
    # 1. Modalities stage background (1920x1080)
    path_stage_bg = os.path.join(out_bg_dir, "modalities-stage-bg.webp")
    render_modalities_stage_bg(path_stage_bg)
    
    # 2. Tactile slate grain tile (512x512)
    path_slate_grain = os.path.join(out_bg_dir, "tactile-slate-grain.webp")
    render_tactile_slate_grain(path_slate_grain)
    
    # 3. Tactile paper grain tile (512x512)
    path_paper_grain = os.path.join(out_bg_dir, "tactile-paper-grain.webp")
    render_tactile_paper_grain(path_paper_grain)
    
    # 4. Pipeline stage nodes for process.html (1920x1080)
    path_pipeline = os.path.join(out_bg_dir, "pipeline-stage-nodes.webp")
    render_pipeline_stage_nodes(path_pipeline)
    
    print("=" * 60)
    print("ALL BACKGROUND DEPTH PLATES SUCCESSFULLY GENERATED!")
    print("=" * 60)

if __name__ == '__main__':
    main()
