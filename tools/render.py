"""Render a compact turntable of the schematic fixture. Blender 4.3, Cycles CPU."""
import bpy as b, math as m, os
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=20
s.cycles.max_bounces=4
s.cycles.use_denoising=False
s.render.film_transparent=True
s.render.resolution_x=s.render.resolution_y=900
s.render.resolution_percentage=100
s.render.image_settings.file_format='WEBP'
s.render.image_settings.quality=87
s.render.image_settings.color_mode='RGBA'
s.world=b.data.worlds.new('Studio')
s.world.color=(.28,.32,.38)
s.view_settings.look='AgX - Medium High Contrast'
def metal(name,c,met=.88,r=.27):
 a=b.data.materials.new(name);a.use_nodes=True
 n=a.node_tree.nodes;links=a.node_tree.links
 p=n.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1)
 p.inputs['Metallic'].default_value=met
 p.inputs['Roughness'].default_value=r
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=145
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.004
 links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
 return a
steel=metal('Zinc',(.62,.66,.71));plate=metal('Machined',(.24,.29,.35),.8,.38)
black=metal('Insulator',(.016,.023,.035),.38,.45)
amber=metal('Sensor', (1,.155,.008),.28,.3)
pcb=metal('Board',(.01,.12,.32),.18)
gold=metal('Contacts',(.9,.49,.09))
parts=[]
def sh(o,mat,bev=.015,shift=0):
 o.data.materials.append(mat)
 if bev:
  j=o.modifiers.new('Edge radius','BEVEL');j.width=bev;j.segments=3;j.harden_normals=True
  o.modifiers.new('Normals','WEIGHTED_NORMAL')
 parts.append((o,o.location.z,shift));return o
def cyl(r,z,h,n=80,x=0,y=0):
 b.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=(x,y,z))
 return b.context.object
def cut(o,x,y,r):
 c=cyl(r,o.location.z,3,64,x,y)
 j=o.modifiers.new('Bore','BOOLEAN');j.operation='DIFFERENCE';j.object=c
 b.context.view_layer.objects.active=o
 b.ops.object.modifier_apply(modifier=j.name);b.data.objects.remove(c,do_unlink=True)
def box(w,h,d,x,y,z):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=b.context.object;o.dimensions=(w,h,d)
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 return o
def ring(r,z,h,n,mat,shift,bev):
 o=cyl(r,z,h,n);cut(o,0,0,.392);return sh(o,mat,bev,shift)
for k in (-1,1):
 o=box(3.46,2.25,.44,0,0,k*.32)
 for x in (-1.38,1.38):
  for y in (-.81,.81):cut(o,x,y,.118)
 cut(o,0,0,.42)
 sh(o,plate,.045,k*.36)
for k in [-1,1]:
 ring(.856,k*.61,.14,80,steel,k*.68,.026)
 ring(.66,k*.049,.098,80,black,0,.009)
# Solid offset contact pad clear of the bolt and corner bores.
# Thin films and interface gaps are exaggerated for visual clarity.
copper=metal('Copper traces',(.9,.37,.07),.57,.27)
film=metal('Active film',(.052,.057,.058),.13,.48)
blue=metal('Trimmer',(.008,.235,.8),.35,.35)
white=metal('Silk markings',(.9,.96,.935),.01,.31)
for side in (-1,1):
 # Thin collar limits travel and two spreaders sit over the sensing area.
 sh(cyl(.403,.067*side,.062,80,1.245,0),black,.009,.19*side)
sh(cyl(.485,0,.055,96,1.245,0),amber,.009)
sh(cyl(.421,.03,.009,96,1.245,0),film,.003)
sh(box(1.38,.34,.041,2.215,0,0),amber,.009)
for y in [-.078,.078]:
 sh(box(1.29,.047,.008,2.26,y,.023),gold,.002)
 sh(box(.32,.072,.052,2.99,y,.008),steel,.006)
 sh(box(.15,.14,.09,2.795,y,.008),black,.006)
# Offset feet prevent the upper board touching the plate.
for y in [-.385,.39]:
 sh(cyl(.075,.58,.08,30,-1.1,y),black,.005,.36)
ring(.72,-1.01,.66,6,steel,-.99,.064)
sh(cyl(.73,1.01,.66,6),steel,.064,1)
sh(cyl(.6,.714,.07),steel,.012,1)
sh(cyl(.324,-.552,2.5),steel,.046,1)
# helical thread, triangular cross section
v=[];f=[]
for i in range(24*64+1):
 a=i*m.tau/64;z=-1.75+.099*i/64
 for h,r in [(0,.323),(.04,.383),(.053,.383),(.093,.323)]:
  v.append((r*m.cos(a),r*m.sin(a),z+h))
 if i:
  for j in range(3):
   k=i*4+j;f.append((k-4,k-3,k+1,k))
mesh=b.data.meshes.new('Thread');mesh.from_pydata(v,[],f);mesh.update()
thread=b.data.objects.new('Thread',mesh);s.collection.objects.link(thread);sh(thread,steel,0,1)
for p in mesh.polygons:p.use_smooth=True
for i in range(6):
 a=m.tau*i/6
 o=box(.14,.036,.019,.428*m.cos(a),.428*m.sin(a),1.342);o.rotation_euler.z=a;sh(o,steel,.008,1)
# vibration module and fasteners
sh(box(.6,1.16,.065,-1.148,.06,.652),pcb,.015,.36)
o=cyl(.131,.806,.645,40,-1.24,.17);o.rotation_euler.x=m.pi/2;sh(o,black,.016,.36)
for y in (-.146,.486):
 o=cyl(.133,.806,.035,40,-1.24,y);o.rotation_euler.x=m.pi/2;sh(o,steel,.008,.36)
for y in (-.25,-.12,.01,.14):sh(box(.115,.071,.055,-.96,y,.717),gold,.004,.36)
for x in (-1.32,-1.16,-1):
 sh(box(.055,.23,.063,x,-.56,.703),gold,.008,.36)
sh(box(.17,.235,.153,-.968,.398,.739),blue,.01,.36)
sh(cyl(.069,.823,.031,30,-.968,.398),gold,.003,.36)
sh(box(.10,.018,.01,-.968,.398,.84),film,.002,.36)
sh(box(.19,.096,.055,-1.22,-.372,.71),white,.004,.36)
for i in range(4):
 sh(box(.074,.021,.013,-1.02,.098+i*.032,.696),white,.001,.36)
for i in range(3):
 sh(box(.044,.29,.044,-1.32+i*.16,-.80,.705),gold,.003,.36)
sh(box(.52,.11,.115,-1.16,-.661,.706),black,.005,.36)
# Stepped washer detail.
for side in [-1,1]:
 ring(.71,.691*side,.023,80,steel,side*.68,.006)
def point(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power,size,col in [((-4,-4,6),810,4,(1,.96,.9)),((4,3,4),1100,3,(.84,.92,1)),((-4,2,0),450,2,(.76,.87,1)),((4,-3,-2),300,3,(1,.91,.84)),((0,-2,6),340,2,(1,1,1))]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;point(o);o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=col
b.ops.object.camera_add();cam=s.camera=b.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=6.55
for i in range(12):
 for state in (1,0):
  for obj,z,d in parts:obj.location.z=z+state*d
  a=m.radians(29+i*30);cam.location=(8*m.sin(a),-8*m.cos(a),3.68);point(cam)
  cam.location.z=-.105+cam.location.z
  s.render.filepath=os.path.join(os.environ.get('OUTPUT','/tmp'),f'{state}-{i}.webp')
  b.ops.render.render(write_still=True)
