"""Headless D17 cup. Geometry is authored in mm and converted to metres on creation."""
import argparse
import json
import sys
from math import cos, sin, pi, radians, tan
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "output"
OUT.mkdir(exist_ok=True)
config = json.loads((ROOT / "drinks.json").read_text())
parser = argparse.ArgumentParser()
parser.add_argument("--drink", default="matcha", choices=config["drinks"])
parser.add_argument("--quality", choices=["preview", "final"], default="preview")
parser.add_argument("--export", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
d = config["drinks"][args.drink]
if d is None:
    parser.error(f"{args.drink} is a placeholder")
c = config["cup_mm"]
H, R, B = c["height"], c["top_diameter"]/2, c["bottom_diameter"]/2
roll, wall = c["rim_roll_radius"], c["wall_thickness"]
rng = np.random.default_rng(d["seed"])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
product = []


def clip(x):
    return np.clip(x, 0, 1)


def mix(a, b, f):
    return np.asarray(a, dtype="f") * (1-f[..., None]) + np.asarray(b, dtype="f") * f[..., None]


def grid(w, h):
    return np.meshgrid((np.arange(w, dtype="f")+.5)/w, (np.arange(h, dtype="f")+.5)/h)


def noise(u, v, nx, ny):
    """Smooth periodic value noise, seamless around the back of the cup."""
    values = rng.random((ny, nx), dtype="f")
    x, y = u*nx, v*ny
    i, j = np.floor(x).astype("i"), np.floor(y).astype("i")
    a, b = x-i, y-j
    a, b = a*a*(3-2*a), b*b*(3-2*b)
    return ((1-b)*((1-a)*values[j%ny, i%nx]+a*values[j%ny, (i+1)%nx])
            + b*((1-a)*values[(j+1)%ny, i%nx]+a*values[(j+1)%ny, (i+1)%nx]))


def material(name, rgb, rough):
    m = bpy.data.materials.new(name)
    if bpy.app.version < (5, 0, 0):
        m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = rough
    return m, p


def texture(m, name, rgb, alpha=None, normal=False):
    h, w = rgb.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=alpha is not None, is_data=normal)
    data = np.ones((h, w, 4), dtype="f")
    data[:, :, :3] = clip(rgb/255)
    if alpha is not None:
        data[:, :, 3] = alpha
    im.pixels.foreach_set(data.ravel())
    im.filepath_raw = str(OUT / (name+".png"))
    im.file_format = "PNG"
    im.save()
    im.reload()
    tree = m.node_tree
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = im
    p = tree.nodes.get("Principled BSDF")
    if normal:
        n = tree.nodes.new("ShaderNodeNormalMap")
        tree.links.new(tex.outputs["Color"], n.inputs["Color"])
        tree.links.new(n.outputs["Normal"], p.inputs["Normal"])
    else:
        tree.links.new(tex.outputs["Color"], p.inputs["Base Color"])
        if alpha is not None:
            cut = tree.nodes.new("ShaderNodeMath")
            cut.operation = "GREATER_THAN"
            cut.inputs[1].default_value = .48
            tree.links.new(tex.outputs["Alpha"], cut.inputs[0])
            tree.links.new(cut.outputs[0], p.inputs["Alpha"])


def bump(m, name, height):
    dy, dx = np.gradient(height)
    n = np.stack((-dx, -dy, np.ones_like(dx)), axis=2)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    texture(m, name, (n+1)*127.5, normal=True)


def drink_material():
    u, v = grid(1024, 512)
    warp = (noise(u,v,12,4)-.5)*.049 + (noise(u,v,38,9)-.5)*.009
    x = u + warp*(.35+v) + .002*noise(u,v,85,22)
    clouds = noise(x,v,17,4)
    veins = noise(x,v,46,3)
    fine = noise(x,v,118,7)
    pigment = clip(.23 + .64*clouds + .32*(veins-.5) + .18*noise(u,v,90,40)
                   + .12*(fine-.5) - .26*v**5)
    green = mix(d["deep"], d["light"], pigment) * [.81, 1.025, 1.26]
    milk = clip((.28*clouds+.46*veins+.26*fine-.59)*6.4)
    milk *= clip(1.44-1.16*v + .42*(noise(x,v,33,5)-.5))
    color = mix(green, d["milk"], milk)
    color *= (1-.15*clip(1-v*7)+.08*(rng.random(v.shape)-.5))[...,None]
    froth = noise(u,v,128,56)*.45 + noise(u,v,55,28)*.55
    color = mix(color, d["cream"], clip((v-split/H+.057*froth-.009)*55))
    m, _ = material("Milk and tea", (1,1,1), .32)
    texture(m, args.drink+"-swirls", color)
    return m


def caramel():
    u, v = grid(768, 768)
    r = 2*np.hypot(u-.5, v-.5)
    grain = noise(u,v,256,256)
    bubbles = noise(u,v,96,96)
    fleck = noise(u,v,42,42)
    heat = .45*noise(u,v,8,8)+.25*fleck+.18*bubbles+.12*grain
    # Distance between the nearest two jittered cell centres gives hairline fractures.
    x = u*14 + .15*fleck
    y = v*14 + .16*noise(u,v,40,40)
    sites = rng.random((18,18,2))
    first = second = np.full_like(x, 10)
    for i in (-1,0,1):
        for j in (-1,0,1):
            a, b = x.astype("i")+i, y.astype("i")+j
            sx, sy = sites[a,b].transpose(2,0,1)
            dist = np.hypot(x-a-sx, y-b-sy)
            second = np.minimum(second, np.maximum(first, dist))
            first = np.minimum(first, dist)
    crack = clip(1-(second-first)*32)
    toast = clip((heat-.52)*4.8 + .38*(bubbles-.5)+.59*crack + .52*clip((grain-.78)*7))
    amber = mix(d["amber"], d["toast"], toast)
    amber *= (.95+.38*(grain-.5)+.36*(fleck-.5))[...,None]
    edge = clip((r-.59)*3.6 + .6-heat*1.4)
    m, _ = material("Torched sugar", (1,1,1), .205)
    texture(m, args.drink+"-sugar", mix(amber, d["cream"], edge))
    bump(m, "sugar-relief", (grain*.85+bubbles*1.8+fleck*2.2-crack*.95)*(1-.75*edge))
    return m


def ink():
    im = bpy.data.images.load(str(ROOT.parents[2]/"references/branding/seal.png"))
    raw = np.empty(len(im.pixels), dtype="f")
    im.pixels.foreach_get(raw)
    crop = raw.reshape(2048,2048,4)[350:1630, 266:1646, :3]
    # The lettering includes brown script. Paper is much brighter in the green channel.
    mask = clip((.51-crop[:,:,1])*7)
    mask[:165,:400] = 0  # Exclude the outer seal border below BREW HAVEN.
    bpy.data.images.remove(im)
    mask = mask.reshape(640,2,690,2).mean(axis=(1,3))
    m, _ = material("D17 ink", (.003,)*3, .48)
    texture(m, "d17-ink", np.full((*mask.shape,3), 9, dtype="f"), mask)
    m.surface_render_method = "DITHERED"
    return m


def mesh(name, rows, mat, planar=False):
    """Rows have duplicated seam endpoints and optional single-vertex poles."""
    verts, uv, faces = [], [], []
    offsets = []
    for row in rows:
        offsets.append(len(verts))
        for x,y,z,u,v in row:
            verts.append((x*.001,y*.001,z*.001))
            uv.append((.5+x/(2*R),.5+y/(2*R)) if planar else (u,v))
    for k in range(len(rows)-1):
        l = k+1
        a,b = offsets[k],offsets[l]
        for i in range(max(len(rows[k]),len(rows[l]))-1):
            if len(rows[k]) == 1:
                faces.append((a,b+i+1,b+i))
            elif len(rows[l]) == 1:
                faces.append((a+i,a+i+1,b))
            else:
                faces.append((a+i,a+i+1,b+i+1,b+i))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new()
    for loop in me.loops:
        layer.data[loop.index].uv = uv[loop.vertex_index]
    for poly in me.polygons:
        poly.use_smooth = True
    # Weld seam vertices after assigning per-corner UVs.
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-7)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    scene.collection.objects.link(obj)
    me.materials.append(mat)
    product.append(obj)


def ring(r,z,offset=None):
    row = []
    for i in range(113 if r else 1):
        t = (i/112-.5)*2*pi
        h = z + (offset(t) if offset else 0)
        row.append((r*sin(t),-r*cos(t),h,i/112,h/H))
    return row


def radius(z):
    return B + (R-2*roll-B)*z/H


pet, plastic = material("Clear PET", (.96,.98,1), .075)
plastic.inputs["IOR"].default_value = 1.49
plastic.inputs["Transmission Weight"].default_value = 1
plastic.inputs["Alpha"].default_value = .53
pet.surface_render_method = "BLENDED"
pet.use_backface_culling = True


def condensation():
    u, v = grid(1024, 512)
    drops = clip((noise(u,v,232,112)-.82)*6)**1.5
    drops += .55*clip((noise(u,v,490,232)-.8)*5)
    bump(pet, "pet-droplets", drops*clip((.89-v)*22)*clip((v-.08)*12))


condensation()
# Moulded steps around the foot, followed by a shallow shoulder under the roll.
steps = [(H*(.055+.089*i),c["base_ridge_height"]) for i in range(c["base_ridge_count"])]
steps += [(H*.835,.43),(H*.928,.6)]
profile = [(B-.7,0),(B-.16,.22),(radius(.8),.8)]
for z, size in steps:
    for dz, dr in [(-.85,0),(-.32,.05),(0,.76),(.34,1),(1,.93),(2.6,0)]:
        profile.append((radius(z+dz)+size*dr,z+dz))
profile.append((radius(H-2*roll)+.45,H-2*roll))
outer = [ring(r,z) for r,z in profile]
for i in range(17):
    t = -pi*.62 + i*pi*1.62/16
    outer.append(ring(R-roll+roll*cos(t),H-roll+roll*sin(t)))
inner = [(r-wall,z) for r,z in profile[2:]]
mesh("PET tumbler", [ring(0,.12),ring(B-1,.12)] + outer +
     [ring(r,z) for r,z in reversed(inner)] + [ring(B-1,.8),ring(0,.8)],pet)

split = H-d["cream_depth_mm"]-roll
fill = H-roll-.32


def ripple(t):
    return 1.65*sin(5*t-1.2)+1.1*sin(9*t)+.54*sin(24*t)+.32*sin(49*t)


def foam(t):
    return .22*sin(8*t)+.13*cos(19*t)+.07*sin(38*t)


liquid = [ring(0,.86)] + [ring(r-.07,z+.06) for r,z in inner if z<split-4.5]
join = [(x,y,z,u,split/H) for x,y,z,u,v in ring(radius(split)-wall-.05,split,ripple)]
mesh("Matcha",liquid+[join,ring(0,split)],drink_material())
cream, _ = material("Egg cream", tuple((x/255)**2.2 for x in d["cream"]), .34)
edge = R-2*roll-wall-.12
collar = [ring(r-.07,z) for r,z in inner if z>split+4.5]
mesh("Whipped cream",[ring(0,split),join]+collar+
     [ring(edge,fill-.55,foam),ring(edge-.45,fill,foam),ring(edge-2,fill+.1,foam),
      ring(edge-6,fill+.1),ring(0,fill+.1)],cream)
mesh("Sugar glass",[ring(0,fill-.4),ring(edge-2,fill-.4,foam),
     ring(edge-2,fill+.17,foam),ring(edge-4,fill+.29,foam),
     ring(edge-7,fill+.36),ring(0,fill+.44)],caramel(),planar=True)
rows = []
for j in range(9):
    z = H*(.283+.405*j/8)
    r = radius(z)+.16
    row = []
    for i in range(65):
        t = -.105 + (i/64-.5)*H*.46/r
        row.append((r*sin(t),-r*cos(t),z,i/64,j/8))
    rows.append(row)
mesh("Front print",rows,ink())

if args.export:
    for obj in product:
        obj.select_set(True)
    path = OUT / f"cup-{args.drink}.glb"
    bpy.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_format="GLB",
                              export_image_format="AUTO",export_yup=True)
    print("GLB bytes:",path.stat().st_size)


def aim(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()


def softbox(name, loc, power, w, h):
    bpy.ops.object.light_add(type="AREA", location=loc)
    lamp = bpy.context.object
    lamp.name = name
    lamp.data.shape = "RECTANGLE"
    lamp.data.size, lamp.data.size_y = w,h
    lamp.data.energy = power
    aim(lamp,(0,0,.06))


bpy.ops.mesh.primitive_plane_add(size=20)
floor, paper = material("Ivory sweep",(.62,.48,.36),.78)
# A broad background wash, restricted to camera rays to avoid lighting the drink.
tree = floor.node_tree
rays = tree.nodes.new("ShaderNodeLightPath")
pos = tree.nodes.new("ShaderNodeNewGeometry")
axis = tree.nodes.new("ShaderNodeSeparateXYZ")
wash = tree.nodes.new("ShaderNodeMapRange")
wash.inputs["From Min"].default_value = .025
wash.inputs["From Max"].default_value = .31
wash.inputs["To Min"].default_value = .16
wash.inputs["To Max"].default_value = 1.26
strength = tree.nodes.new("ShaderNodeMath")
strength.operation = "MULTIPLY"
tree.links.new(pos.outputs["Position"],axis.inputs[0])
tree.links.new(axis.outputs["Y"],wash.inputs[0])
tree.links.new(wash.outputs[0],strength.inputs[0])
tree.links.new(rays.outputs["Is Camera Ray"],strength.inputs[1])
tree.links.new(strength.outputs[0],paper.inputs["Emission Strength"])
paper.inputs["Emission Color"].default_value = (.57,.46,.37,1)
bpy.context.object.data.materials.append(floor)
scene.world = bpy.data.worlds.new("Soft studio")
scene.world.color = (.94,.90,.85)
bpy.context.object.visible_diffuse = False
softbox("Key",(-.24,-.19,.38),2.6,.19,.24)
softbox("Strip",(.20,-.13,.16),.6,.048,.24)
softbox("Bounce",(.05,-.32,.115),.93,.27,.24)
softbox("Rim",(-.12,.21,.28),1.1,.23,.10)
bpy.ops.object.camera_add(location=(0,-.54,H*.001+.54*tan(radians(12))))
scene.camera = bpy.context.object
scene.camera.data.lens = 129
scene.camera.data.clip_start = .01
aim(scene.camera,(0,0,.063))
scene.render.engine = "CYCLES"
preview = args.quality == "preview"
scene.cycles.samples = 8 if preview else 96
scene.cycles.use_denoising = True
scene.cycles.transparent_max_bounces = 16
scene.cycles.sample_clamp_indirect = 1.4
scene.render.resolution_x = scene.render.resolution_y = 640 if preview else 1600
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "Khronos PBR Neutral"
version = 1
while True:
    target = OUT / f"{args.drink}-{args.quality}-v{version}.png"
    if not target.exists():
        break
    version += 1
scene.render.filepath = str(target)
bpy.ops.render.render(write_still=True)
