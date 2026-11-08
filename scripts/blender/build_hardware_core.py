"""
Teanbris Studio - Modular Hardware Accelerator Core 3D Modeling & Rendering Pipeline
Canonical Blender 4.2 LTS modeling script for Feature F1 (build_hardware_core.py).

Procedural 3D modeling and rendering of the Modular Hardware Core:
- Hardware chassis with chamfered bevel modifiers, cooling ribs, and mounting lugs
- Semiconductor core wafer with heat dissipation fins and polished silicon die
- 4 Modality Faces: Voice (Acoustic), Vision (Optical), Text (Tokenizer), Review (Audit)
- Studio 3-point lighting and telephoto camera tracking (TRACK_TO)
- Configures BLENDER_EEVEE_NEXT rendering engine
- Exports modular-data-core.glb (Draco-compressed) and modular-data-core-uncompressed.glb via bpy.ops.export_scene.gltf

Adheres strictly to OLED slate palette, micro-milled industrial aesthetics,
zero sci-fi HUD slop, genuine procedural geometry, and Blender 4.2 LTS EEVEE Next.
"""

import bpy
import bmesh
import math
import os
import sys

# Add script directory to sys.path to import materials
script_dir = os.path.dirname(os.path.realpath(__file__))
if script_dir not in sys.path:
    sys.path.append(script_dir)

from materials import get_slate_materials, hex_to_linear

def clean_scene():
    """Removes all default objects, meshes, and lights."""
    bpy.ops.wm.read_factory_settings(use_empty=True)

def create_beveled_box(name, size, bevel_width=0.03, bevel_segments=3, location=(0,0,0), material=None):
    """Creates a precision chamfered/beveled industrial box."""
    mesh = bpy.data.meshes.new(name + "_mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    # Scale cube
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    # Bevel edges
    if bevel_width > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel_width, segments=bevel_segments, profile=0.5, affect='EDGES')
    bm.to_mesh(mesh)
    bm.free()
    
    obj.location = location
    if material:
        obj.data.materials.append(material)
    
    # Smooth shading
    for poly in mesh.polygons:
        poly.use_smooth = True
        
    return obj

def create_cylinder(name, radius, depth, location=(0,0,0), rotation=(0,0,0), vertices=32, material=None):
    """Creates a cylinder."""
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

def join_objects(obj_list, final_name, material=None):
    """Joins a list of mesh objects into one mesh with given name and optional material."""
    if not obj_list:
        return None
    bpy.ops.object.select_all(action='DESELECT')
    for obj in obj_list:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = obj_list[0]
    bpy.ops.object.join()
    active = bpy.context.active_object
    active.name = final_name
    if material and not active.data.materials:
        active.data.materials.append(material)
    return active

# -------------------------------------------------------------------------
# 1. HARDWARE CHASSIS
# -------------------------------------------------------------------------
def build_hardware_chassis(mats):
    """
    Builds the outer OLED slate matte anodized metal chassis frame:
    - Square outer perimeter 2.4 x 2.4 x 0.5 with chamfered edges
    - Central square docking bay 1.7 x 1.7
    - 4 corner mounting lugs with steel hex socket bolts
    - Perimeter cooling/bus vents
    - Internal gold bus contact rails
    """
    chassis_parts = []
    
    # Main outer perimeter frame bars (4 sides)
    bar_len = 2.4
    bar_width = 0.35
    bar_thick = 0.48
    bevel = 0.03
    
    # North / South bars
    b_north = create_beveled_box("Chassis_N", (bar_len, bar_width, bar_thick), bevel, 3, (0, 1.025, 0), mats['dark_slate'])
    b_south = create_beveled_box("Chassis_S", (bar_len, bar_width, bar_thick), bevel, 3, (0, -1.025, 0), mats['dark_slate'])
    # East / West bars
    b_east = create_beveled_box("Chassis_E", (bar_width, bar_len - 2*bar_width + 0.05, bar_thick), bevel, 3, (1.025, 0, 0), mats['dark_slate'])
    b_west = create_beveled_box("Chassis_W", (bar_width, bar_len - 2*bar_width + 0.05, bar_thick), bevel, 3, (-1.025, 0, 0), mats['dark_slate'])
    
    chassis_parts.extend([b_north, b_south, b_east, b_west])
    
    # 4 Corner mounting lugs and precision steel fasteners
    corner_coords = [(-1.02, -1.02), (1.02, -1.02), (1.02, 1.02), (-1.02, 1.02)]
    for idx, (cx, cy) in enumerate(corner_coords):
        corner_plate = create_beveled_box(f"Corner_Lug_{idx}", (0.36, 0.36, bar_thick + 0.04), 0.02, 3, (cx, cy, 0), mats['raised_slate'])
        chassis_parts.append(corner_plate)
        
        # Steel hex fastener bolt
        bolt = create_cylinder(f"Bolt_{idx}", radius=0.07, depth=0.08, location=(cx, cy, bar_thick/2 + 0.03), material=mats['milled_steel'])
        chassis_parts.append(bolt)
        
        # Inner socket cavity
        socket = create_cylinder(f"Bolt_Socket_{idx}", radius=0.035, depth=0.04, location=(cx, cy, bar_thick/2 + 0.06), material=mats['dark_slate'])
        chassis_parts.append(socket)
        
    # Perimeter heat dispersion slots (ribs along sides)
    for side_idx, (sx, sy, is_vert) in enumerate([
        (0, 1.20, False), (0, -1.20, False), (1.20, 0, True), (-1.20, 0, True)
    ]):
        for rib_i in range(-4, 5):
            offset = rib_i * 0.16
            rx = sx + (offset if not is_vert else 0)
            ry = sy + (offset if is_vert else 0)
            dim = (0.06, 0.04, 0.28) if not is_vert else (0.04, 0.06, 0.28)
            rib = create_beveled_box(f"Rib_{side_idx}_{rib_i}", dim, 0.008, 2, (rx, ry, 0), mats['milled_steel'])
            chassis_parts.append(rib)
            
    # Internal gold bus contacts along inner bay perimeter
    for bus_i in range(-6, 7):
        pos_offset = bus_i * 0.11
        # Top & bottom gold pins
        pin_n = create_beveled_box(f"BusPin_N_{bus_i}", (0.04, 0.06, 0.04), 0.005, 2, (pos_offset, 0.83, 0), mats['gold_bus'])
        pin_s = create_beveled_box(f"BusPin_S_{bus_i}", (0.04, 0.06, 0.04), 0.005, 2, (pos_offset, -0.83, 0), mats['gold_bus'])
        chassis_parts.extend([pin_n, pin_s])
        
    chassis = join_objects(chassis_parts, "Chassis", mats['dark_slate'])
    return chassis

# -------------------------------------------------------------------------
# 2. HARDWARE CORE WAFER
# -------------------------------------------------------------------------
def build_hardware_core_wafer(mats):
    """
    Builds the central semiconductor processor core:
    - Dark ceramic carrier substrate (1.6 x 1.6 x 0.12)
    - Array of micro-milled heat sink dissipation fins
    - Polished dark silicon wafer die (0.75 x 0.75 x 0.05) with micro-traces
    - Corner surface-mount capacitor packages & gold bond pads
    - Discrete signal cyan micro-LED indicator
    """
    core_parts = []
    
    # 1. Ceramic package substrate
    carrier = create_beveled_box("Core_Carrier", (1.62, 1.62, 0.14), 0.02, 3, (0, 0, -0.04), mats['raised_slate'])
    core_parts.append(carrier)
    
    # Micro gold ball pads along edge perimeter
    for i in range(-7, 8):
        pos = i * 0.10
        p_east = create_beveled_box(f"CorePad_E_{i}", (0.04, 0.05, 0.03), 0.005, 2, (0.78, pos, -0.02), mats['gold_bus'])
        p_west = create_beveled_box(f"CorePad_W_{i}", (0.04, 0.05, 0.03), 0.005, 2, (-0.78, pos, -0.02), mats['gold_bus'])
        core_parts.extend([p_east, p_west])
        
    # 2. Heat sink fins (matte dark slate fins on both sides of central wafer)
    fin_count = 10
    fin_thickness = 0.025
    fin_height = 0.24
    fin_len = 0.38
    for side in [-1, 1]:  # Left and right fin banks
        for fi in range(fin_count):
            fy = (fi - fin_count/2 + 0.5) * 0.12
            fx = side * 0.54
            fin = create_beveled_box(f"Fin_{side}_{fi}", (fin_len, fin_thickness, fin_height), 0.005, 2, (fx, fy, 0.08), mats['heatsink_fin'])
            core_parts.append(fin)
            
    # 3. Central Silicon Wafer Die
    die_base = create_beveled_box("Die_Base", (0.78, 0.78, 0.08), 0.015, 3, (0, 0, 0.04), mats['dark_slate'])
    die_wafer = create_beveled_box("Die_Wafer", (0.70, 0.70, 0.04), 0.008, 3, (0, 0, 0.085), mats['silicon_wafer'])
    core_parts.extend([die_base, die_wafer])
    
    # Gold circuit traces on wafer surface
    for ti in [-0.22, -0.08, 0.08, 0.22]:
        trace_h = create_beveled_box(f"Trace_H_{ti}", (0.58, 0.02, 0.01), 0.002, 2, (0, ti, 0.11), mats['gold_bus'])
        trace_v = create_beveled_box(f"Trace_V_{ti}", (0.02, 0.58, 0.01), 0.002, 2, (ti, 0, 0.11), mats['gold_bus'])
        core_parts.extend([trace_h, trace_v])
        
    # Micro capacitors / SMDs on carrier corners
    smd_coords = [(-0.55, -0.65), (0.55, -0.65), (-0.55, 0.65), (0.55, 0.65)]
    for s_idx, (sx, sy) in enumerate(smd_coords):
        smd = create_beveled_box(f"SMD_{s_idx}", (0.10, 0.06, 0.05), 0.005, 2, (sx, sy, 0.04), mats['milled_steel'])
        term_l = create_beveled_box(f"SMD_TL_{s_idx}", (0.02, 0.065, 0.055), 0.002, 2, (sx - 0.05, sy, 0.04), mats['gold_bus'])
        term_r = create_beveled_box(f"SMD_TR_{s_idx}", (0.02, 0.065, 0.055), 0.002, 2, (sx + 0.05, sy, 0.04), mats['gold_bus'])
        core_parts.extend([smd, term_l, term_r])
        
    # Central signal cyan micro-LED emitter
    led = create_cylinder("Core_LED", radius=0.035, depth=0.03, location=(0.28, 0.28, 0.11), material=mats['signal_cyan'])
    core_parts.append(led)
    
    core = join_objects(core_parts, "Core_Wafer")
    return core

# -------------------------------------------------------------------------
# 3. MODALITY FACE 01: VOICE (ACOUSTIC WAVEFORM COLLECTOR)
# -------------------------------------------------------------------------
def build_modality_voice(mats):
    """
    Builds Face 01 (Voice):
    - Dark OLED slate module front plate (1.8 x 1.8 x 0.12)
    - Central micro-machined acoustic diaphragm chamber
    - Circular acoustic mesh with precision concentric perforations
    - Cyan acoustic waveguide ring (#76D9F7)
    - Dual acoustic boundary mic ports & milled technical grooves
    """
    voice_parts = []
    
    # Front face plate
    plate = create_beveled_box("Voice_Plate", (1.80, 1.80, 0.10), 0.03, 3, (0, 0, 0), mats['dark_slate'])
    voice_parts.append(plate)
    
    # Outer bezel ring
    outer_ring = create_cylinder("Voice_Outer_Ring", radius=0.68, depth=0.04, location=(0, 0, 0.06), material=mats['raised_slate'])
    voice_parts.append(outer_ring)
    
    # Cyan waveguide accent ring
    cyan_ring = create_cylinder("Voice_Cyan_Waveguide", radius=0.61, depth=0.045, location=(0, 0, 0.065), material=mats['signal_cyan'])
    voice_parts.append(cyan_ring)
    
    # Inner acoustic chamber plate
    chamber = create_cylinder("Voice_Chamber", radius=0.55, depth=0.05, location=(0, 0, 0.07), material=mats['milled_steel'])
    voice_parts.append(chamber)
    
    # Concentric acoustic diaphragm grille perforations (rings of tiny cylindrical perforations)
    for ring_r, count in [(0.15, 8), (0.28, 14), (0.40, 20), (0.49, 26)]:
        for i in range(count):
            angle = i * (2 * math.pi / count)
            px = ring_r * math.cos(angle)
            py = ring_r * math.sin(angle)
            hole = create_cylinder(f"Voice_Hole_{ring_r}_{i}", radius=0.02, depth=0.06, location=(px, py, 0.095), material=mats['dark_slate'])
            voice_parts.append(hole)
            
    # Central acoustic core diaphragm
    diaphragm = create_cylinder("Voice_Center_Diaphragm", radius=0.08, depth=0.065, location=(0, 0, 0.095), material=mats['gold_bus'])
    voice_parts.append(diaphragm)
    
    # Acoustic waveform visualizer relief bars at top/bottom
    for bar_i in range(-5, 6):
        bx = bar_i * 0.12
        # Waveform envelope height
        bh = 0.04 + 0.16 * math.exp(-(bar_i**2) / 8.0)
        w_top = create_beveled_box(f"Wave_T_{bar_i}", (0.04, bh, 0.02), 0.005, 2, (bx, 0.72, 0.06), mats['signal_cyan'])
        w_bot = create_beveled_box(f"Wave_B_{bar_i}", (0.04, bh, 0.02), 0.005, 2, (bx, -0.72, 0.06), mats['signal_cyan'])
        voice_parts.extend([w_top, w_bot])
        
    voice = join_objects(voice_parts, "Face_01_Voice")
    return voice

# -------------------------------------------------------------------------
# 4. MODALITY FACE 02: VISION (OPTICAL SENSOR MATRIX)
# -------------------------------------------------------------------------
def build_modality_vision(mats):
    """
    Builds Face 02 (Vision):
    - Dark OLED slate module front plate (1.8 x 1.8 x 0.12)
    - Stepped circular optical lens barrel with knurled ring
    - Anti-reflective dark optical glass element
    - Quad-sensor micro-aperture matrix around barrel
    - Laser-etched optical calibration crosshairs and tick marks
    """
    vision_parts = []
    
    # Front face plate
    plate = create_beveled_box("Vision_Plate", (1.80, 1.80, 0.10), 0.03, 3, (0, 0, 0), mats['dark_slate'])
    vision_parts.append(plate)
    
    # Stepped lens barrel base
    barrel_base = create_cylinder("Vision_Barrel_Base", radius=0.68, depth=0.05, location=(0, 0, 0.065), material=mats['raised_slate'])
    barrel_mid = create_cylinder("Vision_Barrel_Mid", radius=0.58, depth=0.08, location=(0, 0, 0.09), material=mats['milled_steel'])
    barrel_inner = create_cylinder("Vision_Barrel_Inner", radius=0.48, depth=0.10, location=(0, 0, 0.10), material=mats['dark_slate'])
    vision_parts.extend([barrel_base, barrel_mid, barrel_inner])
    
    # Knurled grip ridges around barrel perimeter (36 micro teeth)
    for ki in range(36):
        k_angle = ki * (2 * math.pi / 36)
        kx = 0.585 * math.cos(k_angle)
        ky = 0.585 * math.sin(k_angle)
        ridge = create_beveled_box(f"Knurl_{ki}", (0.025, 0.025, 0.075), 0.003, 2, (kx, ky, 0.09), mats['milled_steel'])
        ridge.rotation_euler = (0, 0, k_angle)
        vision_parts.append(ridge)
        
    # Deep anti-reflective optical glass element
    lens_glass = create_cylinder("Vision_Lens_Glass", radius=0.44, depth=0.03, location=(0, 0, 0.11), material=mats['optical_glass'])
    cyan_aperture_ring = create_cylinder("Vision_Cyan_Aperture", radius=0.46, depth=0.025, location=(0, 0, 0.105), material=mats['signal_cyan'])
    vision_parts.extend([lens_glass, cyan_aperture_ring])
    
    # Quad auxiliary optical sensors at 4 corners
    corner_sensors = [(-0.64, -0.64), (0.64, -0.64), (0.64, 0.64), (-0.64, 0.64)]
    for c_idx, (cx, cy) in enumerate(corner_sensors):
        sensor_pod = create_cylinder(f"AuxSensor_{c_idx}", radius=0.10, depth=0.04, location=(cx, cy, 0.065), material=mats['raised_slate'])
        sensor_lens = create_cylinder(f"AuxLens_{c_idx}", radius=0.06, depth=0.03, location=(cx, cy, 0.08), material=mats['optical_glass'])
        sensor_cyan = create_cylinder(f"AuxCyan_{c_idx}", radius=0.075, depth=0.015, location=(cx, cy, 0.075), material=mats['signal_cyan'])
        vision_parts.extend([sensor_pod, sensor_lens, sensor_cyan])
        
    # Optical calibration crosshairs (precision alignment marks)
    for c_axis in [(0, 0.68), (0, -0.68), (0.68, 0), (-0.68, 0)]:
        tick = create_beveled_box(f"Tick_{c_axis[0]}_{c_axis[1]}", (0.02, 0.08, 0.01) if c_axis[0] == 0 else (0.08, 0.02, 0.01), 0.002, 2, (c_axis[0], c_axis[1], 0.06), mats['signal_cyan'])
        vision_parts.append(tick)
        
    vision = join_objects(vision_parts, "Face_02_Vision")
    return vision

# -------------------------------------------------------------------------
# 5. MODALITY FACE 03: TEXT (SEMANTIC TOKENIZER WAFER)
# -------------------------------------------------------------------------
def build_modality_text(mats):
    """
    Builds Face 03 (Text):
    - Dark OLED slate module front plate (1.8 x 1.8 x 0.12)
    - High-density matrix of semantic tokenizer cells (6x6 grid)
    - Structured taxonomy bus routing traces
    - Central semantic parsing register die
    - Milled micro-grid calibration pins
    """
    text_parts = []
    
    # Front face plate
    plate = create_beveled_box("Text_Plate", (1.80, 1.80, 0.10), 0.03, 3, (0, 0, 0), mats['dark_slate'])
    text_parts.append(plate)
    
    # Recessed matrix carrier bed
    carrier_bed = create_beveled_box("Text_Bed", (1.46, 1.46, 0.04), 0.015, 3, (0, 0, 0.055), mats['raised_slate'])
    text_parts.append(carrier_bed)
    
    # High-density tokenizer cell matrix (6x6 array of precision micro-cells)
    grid_size = 6
    cell_pitch = 0.20
    for row in range(grid_size):
        for col in range(grid_size):
            cx = (col - grid_size/2 + 0.5) * cell_pitch
            cy = (row - grid_size/2 + 0.5) * cell_pitch
            
            # Skip central 2x2 for central processing die
            if abs(cx) < 0.18 and abs(cy) < 0.18:
                continue
                
            # Cell substrate
            cell = create_beveled_box(f"TokenCell_{row}_{col}", (0.15, 0.15, 0.03), 0.008, 2, (cx, cy, 0.075), mats['dark_slate'])
            # Cell active contact pad (alternate gold and cyan for taxonomy clustering)
            mat_pad = mats['gold_bus'] if (row + col) % 3 == 0 else (mats['signal_cyan'] if (row + col) % 3 == 1 else mats['silicon_wafer'])
            pad = create_beveled_box(f"TokenPad_{row}_{col}", (0.08, 0.08, 0.015), 0.004, 2, (cx, cy, 0.09), mat_pad)
            text_parts.extend([cell, pad])
            
    # Central semantic parsing register die
    reg_base = create_beveled_box("Register_Base", (0.44, 0.44, 0.05), 0.01, 3, (0, 0, 0.08), mats['milled_steel'])
    reg_wafer = create_beveled_box("Register_Wafer", (0.36, 0.36, 0.03), 0.008, 2, (0, 0, 0.105), mats['silicon_wafer'])
    text_parts.extend([reg_base, reg_wafer])
    
    # Orthogonal taxonomy bus routing traces
    for bus_pos in [-0.55, -0.35, 0.35, 0.55]:
        b_h = create_beveled_box(f"Taxonomy_H_{bus_pos}", (1.30, 0.02, 0.01), 0.002, 2, (0, bus_pos, 0.078), mats['gold_bus'])
        b_v = create_beveled_box(f"Taxonomy_V_{bus_pos}", (0.02, 1.30, 0.01), 0.002, 2, (bus_pos, 0, 0.078), mats['signal_cyan'])
        text_parts.extend([b_h, b_v])
        
    text_face = join_objects(text_parts, "Face_03_Text")
    return text_face

# -------------------------------------------------------------------------
# 6. MODALITY FACE 04: REVIEW (AUDIT INTERLOCK)
# -------------------------------------------------------------------------
def build_modality_review(mats):
    """
    Builds Face 04 (Review & Governance):
    - Dark OLED slate module front plate (1.8 x 1.8 x 0.12)
    - Heavy industrial security interlock bezel
    - Verified mint status seal (#99E8C2)
    - Dual sliding interlock latches with tamper-evident hex screws
    - Inspection glass port over internal adjudication status plate
    """
    review_parts = []
    
    # Front face plate
    plate = create_beveled_box("Review_Plate", (1.80, 1.80, 0.10), 0.03, 3, (0, 0, 0), mats['dark_slate'])
    review_parts.append(plate)
    
    # Heavy octagonal/circular security bezel
    outer_seal_ring = create_cylinder("Review_Outer_Bezel", radius=0.68, depth=0.05, location=(0, 0, 0.065), material=mats['raised_slate'])
    inner_seal_ring = create_cylinder("Review_Inner_Bezel", radius=0.56, depth=0.07, location=(0, 0, 0.08), material=mats['milled_steel'])
    review_parts.extend([outer_seal_ring, inner_seal_ring])
    
    # VERIFIED MINT STATUS SEAL (#99E8C2)
    mint_seal = create_cylinder("Review_Mint_Seal", radius=0.48, depth=0.04, location=(0, 0, 0.095), material=mats['verified_mint'])
    review_parts.append(mint_seal)
    
    # Inner inspection window with dark optical shield
    glass_shield = create_cylinder("Review_Glass_Shield", radius=0.38, depth=0.03, location=(0, 0, 0.11), material=mats['optical_glass'])
    review_parts.append(glass_shield)
    
    # Center adjudication badge emblem (precision geometric check / core seal)
    check_center = create_cylinder("Review_Emblem_Center", radius=0.18, depth=0.035, location=(0, 0, 0.12), material=mats['raised_slate'])
    check_mint_dot = create_cylinder("Review_Emblem_Mint", radius=0.08, depth=0.045, location=(0, 0, 0.125), material=mats['verified_mint'])
    review_parts.extend([check_center, check_mint_dot])
    
    # Dual sliding physical interlock latches (left & right)
    for latch_side in [-1, 1]:
        lx = latch_side * 0.70
        latch_body = create_beveled_box(f"Latch_Body_{latch_side}", (0.18, 0.42, 0.06), 0.015, 3, (lx, 0, 0.075), mats['raised_slate'])
        latch_slide = create_beveled_box(f"Latch_Slide_{latch_side}", (0.08, 0.28, 0.04), 0.01, 2, (lx - latch_side*0.04, 0, 0.10), mats['milled_steel'])
        screw_t = create_cylinder(f"Latch_Screw_T_{latch_side}", radius=0.03, depth=0.03, location=(lx, 0.14, 0.11), material=mats['dark_slate'])
        screw_b = create_cylinder(f"Latch_Screw_B_{latch_side}", radius=0.03, depth=0.03, location=(lx, -0.14, 0.11), material=mats['dark_slate'])
        review_parts.extend([latch_body, latch_slide, screw_t, screw_b])
        
    # Tamper-evident perimeter seal bolts (6 radial bolts around seal)
    for bi in range(6):
        b_angle = bi * (2 * math.pi / 6)
        bx = 0.62 * math.cos(b_angle)
        by = 0.62 * math.sin(b_angle)
        bolt = create_cylinder(f"SealBolt_{bi}", radius=0.035, depth=0.03, location=(bx, by, 0.095), material=mats['milled_steel'])
        review_parts.append(bolt)
        
    review = join_objects(review_parts, "Face_04_Review")
    return review

# -------------------------------------------------------------------------
# LIGHTING & CAMERA SETUP
# -------------------------------------------------------------------------
def setup_studio_lighting():
    """Configures high-contrast studio 3-point lighting for dark OLED slate hardware."""
    # Key light: Top-left soft directional key
    key_light_data = bpy.data.lights.new(name="Key_Light_Data", type='AREA')
    key_light_data.energy = 220.0
    key_light_data.size = 2.4
    key_light_data.color = (1.0, 0.98, 0.95)
    key_light = bpy.data.objects.new("Key_Light", key_light_data)
    bpy.context.collection.objects.link(key_light)
    key_light.location = (2.2, -2.6, 3.2)
    key_light.rotation_euler = (math.radians(40), math.radians(18), math.radians(45))
    
    # Fill light: Left gentle slate fill
    fill_light_data = bpy.data.lights.new(name="Fill_Light_Data", type='AREA')
    fill_light_data.energy = 55.0
    fill_light_data.size = 3.0
    fill_light_data.color = (0.75, 0.85, 0.95)
    fill_light = bpy.data.objects.new("Fill_Light", fill_light_data)
    bpy.context.collection.objects.link(fill_light)
    fill_light.location = (-3.2, -1.8, 1.8)
    fill_light.rotation_euler = (math.radians(50), math.radians(-30), math.radians(-70))
    
    # Rim light: Sharp specular edge highlight from back
    rim_light_data = bpy.data.lights.new(name="Rim_Light_Data", type='AREA')
    rim_light_data.energy = 140.0
    rim_light_data.size = 1.8
    rim_light_data.color = (0.85, 0.95, 1.0)
    rim_light = bpy.data.objects.new("Rim_Light", rim_light_data)
    bpy.context.collection.objects.link(rim_light)
    rim_light.location = (-1.4, 3.2, 2.6)
    rim_light.rotation_euler = (math.radians(-45), math.radians(-15), math.radians(-150))
    
    # Cyan subtle bounce kicker from bottom right
    cyan_kicker_data = bpy.data.lights.new(name="Cyan_Kicker_Data", type='POINT')
    cyan_kicker_data.energy = 30.0
    cyan_kicker_data.color = (0.46, 0.85, 0.97)
    cyan_kicker = bpy.data.objects.new("Cyan_Kicker", cyan_kicker_data)
    bpy.context.collection.objects.link(cyan_kicker)
    cyan_kicker.location = (2.0, -1.5, -1.2)

def setup_camera(cam_pos=(2.7, -2.7, 2.1), target=(0, 0, 0), focal_length=55):
    """Sets up camera with TRACK_TO constraint for exact architectural product framing."""
    cam_data = bpy.data.cameras.new("Studio_Camera")
    cam_data.lens = focal_length
    cam_data.sensor_width = 36
    cam_obj = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj
    
    target_empty = bpy.data.objects.new("Cam_Target", None)
    bpy.context.collection.objects.link(target_empty)
    target_empty.location = target
    
    cam_obj.location = cam_pos
    track = cam_obj.constraints.new(type='TRACK_TO')
    track.target = target_empty
    track.track_axis = 'TRACK_NEGATIVE_Z'
    track.up_axis = 'UP_Y'
    
    bpy.context.view_layer.update()
    return cam_obj, target_empty

# -------------------------------------------------------------------------
# RENDER EXECUTION
# -------------------------------------------------------------------------
def render_asset(output_filepath, width, height, visible_objects):
    """Renders the scene with only the specified objects visible, saving as WebP with alpha."""
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.render.film_transparent = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 95
    
    # Hide all mesh objects first
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            obj.hide_render = True
            
    # Unhide visible objects
    for obj in visible_objects:
        if obj:
            obj.hide_render = False
            
    # Set output filepath and render
    scene.render.filepath = output_filepath
    print(f"Rendering: {output_filepath} ({width}x{height})...")
    bpy.ops.render.render(write_still=True)
    print(f"Saved: {output_filepath}")

def main():
    print("=" * 60)
    print("TEANBRIS STUDIO: 3D HARDWARE CORE PIPELINE (build_hardware_core.py)")
    print("=" * 60)
    
    clean_scene()
    mats = get_slate_materials()
    
    # Build models
    print("1. Building Hardware Chassis...")
    chassis = build_hardware_chassis(mats)
    
    print("2. Building Semiconductor Core Wafer...")
    core = build_hardware_core_wafer(mats)
    
    print("3. Building Face 01 (Voice - Acoustic)...")
    voice = build_modality_voice(mats)
    
    print("4. Building Face 02 (Vision - Optical)...")
    vision = build_modality_vision(mats)
    
    print("5. Building Face 03 (Text - Tokenizer)...")
    text_face = build_modality_text(mats)
    
    print("6. Building Face 04 (Review - Audit Interlock)...")
    review = build_modality_review(mats)
    
    # Setup lighting
    print("Setting up studio lighting...")
    setup_studio_lighting()
    
    # Setup camera for 3/4 perspective layer renders
    print("Setting up camera...")
    cam, target_empty = setup_camera(cam_pos=(2.7, -2.7, 2.1), target=(0, 0, 0.05), focal_length=55)
    
    # Resolve project root and output directory
    project_root = os.path.abspath(os.path.join(script_dir, "..", ".."))
    out_3d_dir = os.path.join(project_root, "public", "assets", "3d")
    os.makedirs(out_3d_dir, exist_ok=True)
    
    skip_render = "--export-glb-only" in sys.argv or "--skip-render" in sys.argv
    if not skip_render:
        # Render Layer 1: Hardware Chassis (1024x1024, 3/4 perspective)
        chassis_path = os.path.join(out_3d_dir, "hardware-chassis.webp")
        render_asset(chassis_path, 1024, 1024, [chassis])
        
        # Render Layer 2: Semiconductor Core Wafer (1024x1024, identical 3/4 perspective for stacking)
        core_path = os.path.join(out_3d_dir, "hardware-core-wafer.webp")
        render_asset(core_path, 1024, 1024, [core])
        
        # For face renders: frontal perspective at (0, -0.35, 3.8) looking down at (0, 0, 0.05)
        # Slight angle creates natural studio specular reflections across milled grooves
        target_empty.location = (0, 0, 0.05)
        cam.location = (0.0, -0.35, 3.8)
        cam.data.lens = 55
        bpy.context.view_layer.update()
        
        # Face 01: Voice (800x800)
        voice_path = os.path.join(out_3d_dir, "modality-voice.webp")
        render_asset(voice_path, 800, 800, [voice])
        
        # Face 02: Vision (800x800)
        vision_path = os.path.join(out_3d_dir, "modality-vision.webp")
        render_asset(vision_path, 800, 800, [vision])
        
        # Face 03: Text (800x800)
        text_path = os.path.join(out_3d_dir, "modality-text.webp")
        render_asset(text_path, 800, 800, [text_face])
        
        # Face 04: Review (800x800)
        review_path = os.path.join(out_3d_dir, "modality-review.webp")
        render_asset(review_path, 800, 800, [review])
    else:
        print("Skipping WebP 2D still rendering as requested (--export-glb-only).")
    
    # -------------------------------------------------------------------------
    # EXPORT GLB 3D MODELS (DRACO + UNCOMPRESSED)
    # -------------------------------------------------------------------------
    print("Preparing 3D hierarchy for GLB export...")
    
    # Position faces around the core for full 3D assembly:
    # Voice on front (-Y), Vision on right (+X), Text on left (-X), Review on back (+Y)
    voice.location = (0, -1.02, 0)
    voice.rotation_euler = (math.radians(-90), 0, 0)
    
    vision.location = (1.02, 0, 0)
    vision.rotation_euler = (0, math.radians(90), math.radians(90))
    
    text_face.location = (-1.02, 0, 0)
    text_face.rotation_euler = (0, math.radians(-90), math.radians(-90))
    
    review.location = (0, 1.02, 0)
    review.rotation_euler = (math.radians(90), 0, math.radians(180))
    
    # Make all objects renderable and visible for export
    for obj in [chassis, core, voice, vision, text_face, review]:
        obj.hide_render = False
        obj.hide_viewport = False
        
    # 1. Draco Compressed GLB
    glb_path = os.path.join(out_3d_dir, "modular-data-core.glb")
    print(f"Exporting Draco GLB to: {glb_path}...")
    
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=7,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_materials='EXPORT',
        export_cameras=False,
        export_lights=False
    )
    
    glb_size_kb = os.path.getsize(glb_path) / 1024.0
    print(f"Draco GLB export complete! File size: {glb_size_kb:.2f} KB (Requirement: <400 KB)")

    # 2. Uncompressed Standard GLB (for runtime WebGL loaders without Draco WASM requirements)
    uncompressed_glb_path = os.path.join(out_3d_dir, "modular-data-core-uncompressed.glb")
    print(f"Exporting Uncompressed GLB to: {uncompressed_glb_path}...")
    
    bpy.ops.export_scene.gltf(
        filepath=uncompressed_glb_path,
        export_format='GLB',
        export_apply=True,
        export_draco_mesh_compression_enable=False,
        export_materials='EXPORT',
        export_cameras=False,
        export_lights=False
    )
    
    uncompressed_size_kb = os.path.getsize(uncompressed_glb_path) / 1024.0
    print(f"Uncompressed GLB export complete! File size: {uncompressed_size_kb:.2f} KB")
    print("=" * 60)

if __name__ == '__main__':
    main()
