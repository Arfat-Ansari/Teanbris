"""
Teanbris Studio - Blender 4.2 LTS PBR Material Library
Adheres strictly to OLED slate palette (#071018, #0D1821), signal cyan (#76D9F7),
verified mint (#99E8C2), precision-machined metals, and micro-textures.
"""

import bpy
import math

def hex_to_linear(hex_code, alpha=1.0):
    hex_code = hex_code.lstrip('#')
    r = int(hex_code[0:2], 16) / 255.0
    g = int(hex_code[2:4], 16) / 255.0
    b = int(hex_code[4:6], 16) / 255.0
    # sRGB to linear conversion
    r_lin = r / 12.92 if r <= 0.04045 else ((r + 0.055) / 1.055) ** 2.4
    g_lin = g / 12.92 if g <= 0.04045 else ((g + 0.055) / 1.055) ** 2.4
    b_lin = b / 12.92 if b <= 0.04045 else ((b + 0.055) / 1.055) ** 2.4
    return (r_lin, g_lin, b_lin, alpha)

def create_pbr_material(name, base_color_hex, metallic=0.0, roughness=0.5, 
                        emission_color_hex=None, emission_strength=0.0,
                        transmission=0.0, ior=1.45, specular_level=0.5):
    """Creates or returns a high-fidelity Principled BSDF material."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    
    # Clear default nodes
    nodes.clear()
    
    # Create Principled BSDF and Material Output
    output_node = nodes.new(type='ShaderNodeOutputMaterial')
    output_node.location = (400, 0)
    
    bsdf = nodes.new(type='ShaderNodeBsdfPrincipled')
    bsdf.location = (0, 0)
    
    # Set inputs
    base_color = hex_to_linear(base_color_hex)
    bsdf.inputs['Base Color'].default_value = base_color
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['IOR'].default_value = ior
    bsdf.inputs['Specular IOR Level'].default_value = specular_level
    
    if transmission > 0:
        bsdf.inputs['Transmission Weight'].default_value = transmission
        
    if emission_color_hex:
        em_color = hex_to_linear(emission_color_hex)
        bsdf.inputs['Emission Color'].default_value = em_color
        bsdf.inputs['Emission Strength'].default_value = emission_strength
    else:
        bsdf.inputs['Emission Strength'].default_value = 0.0
        
    links.new(bsdf.outputs['BSDF'], output_node.inputs['Surface'])
    return mat

def get_slate_materials():
    """Generates all standard Teanbris Studio materials."""
    materials = {}
    
    # 1. Dark OLED Slate (Primary Matte Metal Chassis)
    materials['dark_slate'] = create_pbr_material(
        name='Teanbris_Dark_Slate',
        base_color_hex='#0A141E',
        metallic=0.88,
        roughness=0.32,
        specular_level=0.55
    )
    
    # 2. Raised Slate Accent (Bevels, Mounts)
    materials['raised_slate'] = create_pbr_material(
        name='Teanbris_Raised_Slate',
        base_color_hex='#101C28',
        metallic=0.92,
        roughness=0.24,
        specular_level=0.6
    )
    
    # 3. Micro-milled Steel / Fasteners
    materials['milled_steel'] = create_pbr_material(
        name='Teanbris_Milled_Steel',
        base_color_hex='#16222E',
        metallic=0.96,
        roughness=0.18,
        specular_level=0.7
    )
    
    # 4. Silicon Wafer Core (Reflective Semiconductor Die)
    materials['silicon_wafer'] = create_pbr_material(
        name='Teanbris_Silicon_Wafer',
        base_color_hex='#070E16',
        metallic=0.75,
        roughness=0.06,
        ior=2.2,
        specular_level=0.9
    )
    
    # 5. Gold Bus Contacts & Micro-traces
    materials['gold_bus'] = create_pbr_material(
        name='Teanbris_Gold_Bus',
        base_color_hex='#D4AF37',
        metallic=1.0,
        roughness=0.15,
        specular_level=0.8
    )
    
    # 6. Heat Sink Matte Fins
    materials['heatsink_fin'] = create_pbr_material(
        name='Teanbris_Heatsink_Fin',
        base_color_hex='#060C12',
        metallic=0.82,
        roughness=0.45,
        specular_level=0.4
    )
    
    # 7. Signal Cyan Active Indicator / Tracer (#76D9F7)
    materials['signal_cyan'] = create_pbr_material(
        name='Teanbris_Signal_Cyan',
        base_color_hex='#76D9F7',
        metallic=0.1,
        roughness=0.2,
        emission_color_hex='#76D9F7',
        emission_strength=3.2
    )
    
    # 8. Verified Mint Seal Indicator (#99E8C2)
    materials['verified_mint'] = create_pbr_material(
        name='Teanbris_Verified_Mint',
        base_color_hex='#99E8C2',
        metallic=0.1,
        roughness=0.2,
        emission_color_hex='#99E8C2',
        emission_strength=3.2
    )
    
    # 9. Optical Anti-Reflective Glass
    materials['optical_glass'] = create_pbr_material(
        name='Teanbris_Optical_Glass',
        base_color_hex='#03070B',
        metallic=0.1,
        roughness=0.02,
        transmission=0.85,
        ior=1.58,
        specular_level=0.8
    )
    
    # 10. Warm Paper Proof (#F2F0E9)
    materials['warm_paper'] = create_pbr_material(
        name='Teanbris_Warm_Paper',
        base_color_hex='#F2F0E9',
        metallic=0.0,
        roughness=0.85,
        specular_level=0.15
    )
    
    return materials

if __name__ == '__main__':
    print('Testing materials module...')
    mats = get_slate_materials()
    print(f'Successfully generated {len(mats)} PBR materials.')
