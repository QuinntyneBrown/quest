"""Build the park kit in Blender 4.5 LTS. Run with blender -b -t 4 -P art/park.py."""
import bpy
from math import pi, sin, cos
from mathutils import Vector
from pathlib import Path
import random
rng = random.Random(9231)
base = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
materials = {}

def mat(color):
    if color not in materials:
        m = bpy.data.materials.new(color)
        rgb = [int(color[i:i+2],16) / 255 for i in (0,2,4)]
        m.diffuse_color = tuple(pow(c,2.2) for c in rgb)+(1,)
        m.roughness = .79
        materials[color] = m
    return materials[color]

pieces = []
def finish(o, color):
    o.data.materials.append(mat(color))
    pieces.append(o)
    return o

def plank(pos,dims,c,bevel=.008,angles=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    o = bpy.context.object
    o.scale = dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('Weathered edges','BEVEL')
        mod.width=bevel
        mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    o.rotation_euler = angles
    return finish(o,c)

def pole(a,b,r,c,top=None):
    v=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=r,radius2=r if top is None else top,depth=v.length,location=Vector(a)+v/2)
    o=bpy.context.object
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return finish(o,c)

def face(points,c):
    geo=bpy.data.meshes.new('Sail cloth')
    geo.from_pydata(points,[],[tuple(range(len(points)))])
    geo.update()
    o=bpy.data.objects.new('Sail',geo)
    bpy.context.collection.objects.link(o)
    return finish(o,c)

def group(name, x, y=0):
    bpy.ops.object.select_all(action='DESELECT')
    for o in pieces: o.select_set(True)
    bpy.context.view_layer.objects.active=pieces[0]
    if len(pieces)>1: bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o=bpy.context.object
    o.name=name
    o.data.name=name
    o.location=(x,y,0)
    pieces.clear()

iron='292c2d'
post='624736'
nut='939189'
for s in [-.73,.73]:
    plank((s,.015,.08),(.085,.56,.06),iron)
    for f in [-1,1]:
        pole((s,f*.25,0),(s,f*.14,.43),.038,iron)
    plank((s,0,.41),(.065,.55,.06),iron)
    pole((s,.17,.34),(s,.31,.97),.033,iron)
    pole((s,.24,.64),(s,-.17,.64),.025,iron)
    pole((s,-.17,.64),(s,-.17,.42),.025,iron)
for j in range(5):
    plank((0,-.19+j*.097,.458),(1.91,.087,.047),['a16d41','956042','b27d4c'][j%3])
for j in range(3):
    plank((0,.201+.028*j,.64+j*.133),(1.91,.047,.119),['936043','ad7849','a36f47'][j],.009,(-.21,0,0))
    for s in [-.73,.73]:
        pole((s,.17+.028*j,.645+j*.133),(s,.197+.028*j,.645+j*.133),.011,nut)
group("Bench",0)
for s in [-.675,.675]:
    for f in [-1,1]:
        pole((s,.62*f,0),(s,.22*f,.719),.045,iron)
        plank((s,f*.61,.396),(.08,.3,.064),iron)
    plank((s,0,.387),(.08,1.42,.06),iron)
    plank((s,0,.71),(.12,.74,.056),iron)
    pole((s,0,.4),(0,0,.696),.025,iron)
for j in range(5):
    plank((0,.157*(j-2),.758),(1.94,.145,.058),['9c3927','ad4231','983928'][j%3])
for f in [-1,1]:
    for j in range(2):
        plank((0,f*(.537+.142*j),.446),(1.94,.135,.049),'a73828')
group("Picnic",3)
plank((0,0,.51),(.162,.164,1.15),post)
plank((0,0,1.066),(.174,.174,.045),'79624d')
for z in [.405,.84]:
    plank((1.5,0,z),(3,.09,.132),'79583c')
    pole((0,-.085,z),(0,-.094,z),.02,iron)
group("Rail",6)
for f in [-1,1]:
    plank((f*1.01,0,.859),(.137,.155,1.78),post)
    plank((f*1.01,0,1.739),(.155,.167,.048),iron)
plank((0,-.08,1.175),(2.32,.117,.932),'204535',.04)
plank((0,-.15,1.6),(2.29,.039,.059),'8bc66e')
plank((0,-.15,.731),(2.29,.039,.049),'2d7593')
group("Sign",11)
plank((0,0,.83),(.175,.17,1.76),'624d37',.013)
plank((0,0,1.695),(.185,.184,.044),iron)
plank((0,-.098,1.472),(.151,.044,.298),'205963')
for s in [-1,1]:
    plank((s*.028,-.126,1.505),(.084,.016,.018),'f5f6d4',.003,(0,s*.78,0))
plank((0,-.124,1.454),(.018,.018,.138),'ffffff')
group("Marker",13)
for i in range(4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1)
    obj=bpy.context.object
    for v in obj.data.vertices:
        x,y,z=v.co
        v.co=(max(-.82,min(.82,x))*(1.14+rng.random()*.24)+z*.12,
              max(-.8,min(.84,y))*(.87+rng.random()*.2), min(.69,z)*.72+rng.uniform(-.075,.075)+.09*x)
    for f in obj.data.polygons: f.use_smooth=True
    obj.data.update()
    finish(obj,['a79e89','b3afa2','968778','918d84'][i])
    group('Stone'+str(i),3*i,-4)
plank((0,0,.13),(6.25,1.84,.65),'e3e3d7',.29)
plank((0,0,.25),(6.28,1.845,.088),'12263b')
plank((-.28,0,.55),(2.8,1.31,.56),'ebe8da',.21)
pole((0,0,.42),(0,0,9.78),.064,nut,.039)
pole((0,0,1.23),(-2.75,0,1.25),.065,nut)
for s,h in [(-1,9.61),(1,8.32)]:
    for j in range(7):
        a,b=j/7,(j+1)/7
        def point(t,edge):
            return (s*(.083+edge*2.61*(1-t)),sin(pi*t)*.13,1.28+(h-1.28)*t-edge*.31*t)
        face([point(a,0),point(a,1),point(b,1),point(b,0)],'31608d' if j==4 and s==1 else 'fffaf0')
group('Sailboat',17,-4)
for s in [-1,1]:
    for t in [-1,1]:
        plank((s*3,t*2,1.58),(.235,.24,3.21),post)
        plank((s*3,t*2,.278),(.36,.36,.557),'9a9486')
        pole((s*3,t*2,2.17),(s*2.26,t*2,3.14),.086,post)
    plank((0,s*2,3.14),(7,.21,.29),post)
    plank((0,s*1.36,3.63),(7.6,3.06,.18),'38423d',.012,(-s*.36,0,0))
    for j in range(-12,13):
        plank((j*.305,s*1.36,3.721),(.04,3.06,.03),'54645b',.005,(-s*.36,0,0))
plank((0,0,0),(7.21,5.24,.14),'a09886')
group('Shelter',20,4)
# Keep the workstation's default file browser path out of the shared project.
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type == 'FILE_BROWSER' and space.params:
                # Blender keeps unused bytes when shortening a path. Clear the old buffer first.
                space.params.directory = b'/' * 512
                space.params.directory = b'//'
bpy.ops.wm.save_as_mainfile(filepath=str(base/'JackDarling.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(base.parent/'public'/'scenery'/'park.glb'),export_format='GLB',export_yup=True)
