"""Run with Blender in background mode. Output is confined to assets/."""
from pathlib import Path
from math import sin, cos, pi
import bpy, numpy as np
from mathutils import Vector
root = Path(__file__).resolve().parent
out = root/'assets'
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
rng=np.random.default_rng(17)
def clip(a):return np.clip(a,0,1)
def mix(a,b,f):return (1-f[...,None])*a+f[...,None]*b
def noise(u,v,n,m):
    grid=rng.random((m,n)).astype('f')
    x=u*n;y=v*m
    i=np.floor(x).astype(int);j=np.floor(y).astype(int)
    f=x-i;g=y-j
    f=f*f*(3-2*f);g=g*g*(3-2*g)
    return ((1-g)*((1-f)*grid[j%m,i%n]+f*grid[j%m,(i+1)%n])+g*((1-f)*grid[(j+1)%m,i%n]+f*grid[(j+1)%m,(i+1)%n]))
def uv(w,h):
    return np.meshgrid((np.arange(w,dtype='f')+.5)/w,(np.arange(h,dtype='f')+.5)/h)
def mat(name,col,rough=.34):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nt=m.node_tree
    p=nt.nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value=rough
    if isinstance(col,tuple):
        p.inputs['Base Color'].default_value=(*col,1)
    else:
        h,w=col.shape[:2]
        img=bpy.data.images.new(name,w,h,alpha=False)
        arr=np.ones((h,w,4),dtype='f')
        arr[:,:,:3]=clip(col/255)
        img.pixels.foreach_set(arr.ravel())
        img.filepath_raw=str(out/(name+'.png')); img.file_format='PNG';img.save()
        img.reload();img.pack()
        tex=nt.nodes.new('ShaderNodeTexImage');tex.image=img;tex.location=(-560,280)
        nt.links.new(tex.outputs[0],p.inputs['Base Color'])
    return m
seal=bpy.data.images.load(str(root/'reference'/'seal.png'))
pixels=np.empty(2048*2048*4,dtype='f');seal.pixels.foreach_get(pixels)
mark=pixels.reshape(2048,2048,4)[:,:,:3]
bpy.data.images.remove(seal)
def flavor(name,deep,light):
    u,v=uv(1536,640)
    warp=noise(u,v,20,7)*.037+noise(u,v,54,18)*.009
    x=u+warp
    a=noise(x,v,29,4)
    b=noise(x,v,58,8)
    c=noise(u,v,90,40)
    f=clip(.27+.33*v+.7*(a-.5)+.5*(b-.5)+.16*(c-.5)+.12*(noise(x,v,9,3)-.5))
    if name=='Cocoa':f=clip(f-.30*np.sin(2*pi*20*x)*clip(v*2))
    base=mix(np.array(deep),np.array(light),f)
    layer=.824+.033*noise(u,v,12,4)+.025*noise(u,v,58,8)-.035*clip((b-.67)*5)
    cream=mix(np.array([228,194,135]),np.array([255,247,222]),clip(.45+.6*c+.35*(v-.86)))
    base=mix(base,cream,clip(105*(v-layer)+.5))
    base*=1-.26*clip((.12-v)*9)[...,None]
    # Sample the dark print from the user's circular seal on the curved front.
    xx=1024+(u-.543)*6110
    yy=2048-(1040-(v-.48)*2110)
    sel=(xx>484)&(xx<1655)&(yy>370)&(yy<1620)
    ink=mark[yy[sel].astype(int),xx[sel].astype(int)]
    base[sel]=mix(base[sel],np.array([23,17,15]),clip((.36-ink.mean(axis=1))*6))
    return mat(name,base,.265)
u,v=uv(512,512)
r=np.sqrt((u-.5)**2+(v-.5)**2)*2
grain=noise(u,v,130,130)
t=.36*noise(u,v,13,13)+.28*noise(u,v,38,38)+.29*grain+.07*noise(u,v,5,5)
toast=clip((t-.26)*2.5+(0.54-r)*1.08)
col=mix(np.array([255,245,211]),np.array([204,117,23]),toast)
col=mix(col,np.array([67,22,5]),clip((t-.51)*6)*toast)
sugar=mat('Caramelized-sugar',col,.46)
u,v=uv(1024,256)
w=v+.115*noise(u,v,3,4)+.03*noise(u,v,9,13)
grain=noise(u,w,9,116)*.26+noise(u,w,8,50)*.34+noise(u,w,3,19)*.33+.07*noise(u,v,300,200)
wood=mat('Walnut',mix(np.array([65,23,11]),np.array([205,129,68]),grain),.40)
rim=mat('Clear rolled rim',(.83,.77,.66),.14)
p=rim.node_tree.nodes.get('Principled BSDF')
p.inputs['Transmission Weight'].default_value=.91
p.inputs['IOR'].default_value=1.47
def mesh(name,verts,faces,uvs,material,loc):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob)
    me.materials.append(material);ob.location=loc
    uvmap=me.uv_layers.new()
    for poly in me.polygons:
        poly.use_smooth=True
        for j in poly.loop_indices:uvmap.data[j].uv=uvs[me.loops[j].vertex_index]
    return ob
def lathe(name,prof,material,loc,n=96,top=False):
    verts=[];uvs=[];faces=[]
    for j,(rr,z) in enumerate(prof):
        for i in range(n+1):
            a=(i/n-.5)*2*pi
            x,y=sin(a)*rr,-cos(a)*rr
            bump=.0016*(sin(x*66)+sin(y*49)+sin(115*y+73*x)) if top else 0
            verts.append((x,y,z+bump))
            uvs.append((x+.5,y+.5) if top else (i/n,z/1.15))
            k=len(verts)-1
            if j and i:faces.append((k-n-2,k-n-1,k,k-1))
    obj=mesh(name,verts,faces,uvs,material,loc)
    # Smooth the UV seam while retaining separate texture coordinates.
    normals=[v.normal.copy() for v in obj.data.vertices]
    for j in range(len(prof)):
        k=j*(n+1);normals[k]=normals[k+n]=(normals[k]+normals[k+n]).normalized()
    obj.data.normals_split_custom_set_from_vertices(normals)
    return obj
def make_cup(name,loc,deep,light):
    side=flavor(name,deep,light)
    profile=[(0,0),(.348,0),(.362,.005),(.373,.016),(.374,.042),(.373,.05),(.38,.061),(.383,.077),(.38,.089),(.383,.101),(.393,.19),(.394,.202),(.40,.211),(.40,.222),(.396,.23),(.476,.968),(.488,1.03),(.492,1.045),(.491,1.052),(.496,1.062),(.497,1.08),(.493,1.085),(.497,1.108),(.497,1.139),(.491,1.148)]
    lathe(name+' | cup',profile,side,loc)
    for j,(r,z,d) in enumerate([(.501,1.142,.018),(.498,1.108,.006),(.496,1.072,.005),(.379,.064,.004)]):
        lathe(name+' | lip '+str(j),[(r+d*cos(k*pi/6),z+d*sin(k*pi/6)) for k in range(13)],rim,loc)
    lathe(name+' | brûlée',[(.494*(1-i/40),1.147+.012*sin(i*pi/80)) for i in range(41)],sugar,loc,96,True)
make_cup('Eggspresso',(-1.19,.042,.129),(36,13,7),(177,106,51))
make_cup('Matcha',(0,0,.129),(56,101,27),(202,224,123))
make_cup('Cocoa',(1.19,-.042,.129),(52,15,8),(238,185,135))
bpy.ops.mesh.primitive_cube_add(location=(0,0,.064))
board=bpy.context.object;board.name='Serving board';board.dimensions=(3.96,1.46,.128)
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
mod=board.modifiers.new('Soft corners','BEVEL');mod.width=.052;mod.segments=5
bpy.ops.object.modifier_apply(modifier=mod.name)
board.data.materials.append(wood)
for loop in board.data.loops:
    x,y,z=board.data.vertices[loop.vertex_index].co
    board.data.uv_layers.active.data[loop.index].uv=(x/4+.5,(y+z)/1.65+.5)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(out/'d17-trio.glb'),export_format='GLB',use_selection=True,export_image_format='AUTO',export_yup=True)
# Studio-only details. Shared mesh keeps the web export free of individual beads.
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1)
drop=bpy.context.object
drop.data.materials.append(rim)
for face in drop.data.polygons: face.use_smooth=True
for origin in [(-1.19,.042),(0,0),(1.19,-.042)]:
    for j in range(155):
        a=rng.uniform(-1.15,1.93);z=rng.uniform(.14,1.035)
        if abs(a-.27)<.54 and .25<z<.84 and rng.random()<.86:continue
        rad=.376+z*.104
        ob=drop.copy();ob.data=drop.data;scene.collection.objects.link(ob)
        ob.location=(origin[0]+sin(a)*rad,origin[1]-cos(a)*rad,.129+z)
        size=.002+rng.random()**3*.008
        ob.rotation_euler.z=a;ob.scale=(size,.63*size,size*1.18)
bpy.data.objects.remove(drop,do_unlink=True)
def aim(ob,target):
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,power,w,h,color,target=(0,0,.5)):
    light=bpy.data.lights.new(name,'AREA');light.energy=power;light.shape='RECTANGLE'
    light.size=w;light.size_y=h;light.color=color
    ob=bpy.data.objects.new(name,light);scene.collection.objects.link(ob);ob.location=loc;aim(ob,target)
area('Window',(-3.5,-3.1,4.5),265,2.3,4.3,(1,.87,.71))
area('Edge',(1,2.6,3.4),275,4,.85,(1,.73,.42))
area('Strip',(3,-2,2.1),92,.58,3,(1,.96,.91))
area('Fill',(0,-4,1.7),30,4,3,(1,.95,.93))
bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.001))
bpy.context.object.data.materials.append(mat('Dark counter',(.014,.009,.006),.28))
bpy.ops.object.camera_add(location=(3.3,-7.55,4.2))
cam=scene.camera=bpy.context.object;cam.data.lens=66;aim(cam,(.05,0,.62))
scene.world=bpy.data.worlds.new('Studio');scene.world.color=(.085,.055,.045)
scene.render.engine='CYCLES';scene.cycles.samples=80;scene.cycles.use_denoising=False;scene.cycles.max_bounces=5
scene.render.resolution_percentage=100;scene.render.resolution_x=1200;scene.render.resolution_y=740
scene.render.filepath=str(out/'D17-preview.png')
scene.view_settings.look='AgX - Medium High Contrast'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'D17-studio.blend'),relative_remap=True)
bpy.ops.render.render(write_still=True)
