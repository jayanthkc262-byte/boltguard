"""Render the transparent joint illustrations and projected probe coordinates.
Run blender -b -t 8 -P tools/render_joints.py from the project root.
"""
import bpy, sys, os, math, json
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from math import pi, sin,cos
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=9
s.cycles.max_bounces=3
s.cycles.use_denoising=False
s.render.resolution_x=960
s.render.resolution_y=576
s.render.resolution_percentage=100
s.render.film_transparent=True
s.render.image_settings.file_format='WEBP'
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.quality=91
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=bpy.data.worlds.new('sky')
s.world.color=(.63,.76,.93)
def aim(o,v):o.rotation_euler=(Vector(v)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3,-17,3.3))
cam=s.camera=bpy.context.object
cam.data.lens=62
aim(cam,(0,0,0))
for pos,power,size,color in [((-4,-6,8),1550,4,(1,.9,.77)),((6,2,5),2200,4,(.8,.92,1)),((-7,-3,1),380,3,(.9,.94,1))]:
 bpy.ops.object.light_add(type='AREA',location=pos)
 l=bpy.context.object
 aim(l,(0,0,0))
 l.data.energy=power;l.data.size=size;l.data.color=color
def material(name,c,metal=0,rough=.5,grain=72,strength=.14):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes;link=m.node_tree.links.new
 bs=n.get('Principled BSDF')
 bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=grain;noise.inputs['Detail'].default_value=3
 tex=n.new('ShaderNodeTexCoord');link(tex.outputs['Object'],noise.inputs['Vector'])
 ramp=n.new('ShaderNodeValToRGB')
 for element,f in zip(ramp.color_ramp.elements,[.42,1.45]):element.color=(*[v*f for v in c],1)
 link(noise.outputs['Fac'],ramp.inputs[0]);link(ramp.outputs[0],bs.inputs[0])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=.018
 link(noise.outputs['Fac'],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
 return m
paint=material('primer',(.58,.065,.018),.39,.42)
metal=material('zinc',(.42,.47,.52),.8,.33)
dark=material('oxide',(.068,.083,.097),.72,.36)
rubber=material('rubber',(.022,.024,.027),.09,.75)
concrete=material('stone',(.39,.35,.30),0,.83,13,.55)
wood=material('timber',(.38,.155,.045),0,.71,10,.32)
white=material('sheath',(.68,.71,.72),.14,.41)
blue=material('housing',(.025,.075,.095),.46,.37)
pieces=[]
def finish(m,b):
 o=bpy.context.object;pieces.append(o);o.data.materials.append(m)
 if b:
  mod=o.modifiers.new('Rounded edges','BEVEL');mod.width=b;mod.segments=3
  o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def box(x,y,z,w,d,h,m=paint,b=.036):
 bpy.ops.mesh.primitive_cube_add(location=(x,y,z))
 o=bpy.context.object
 for v in o.data.vertices:v.co.x*=w/2;v.co.y*=d/2;v.co.z*=h/2
 return finish(m,b)
def rod(a,b,r,m=metal,k=40,edge=.012):
 v=Vector(b)-Vector(a)
 bpy.ops.mesh.primitive_cylinder_add(vertices=k,radius=r,depth=v.length,location=(Vector(a)+Vector(b))/2)
 o=finish(m,edge);o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
 return o
def line(x,z,u,v,y,w,d,m=paint):
 o=box((x+u)/2,y,(z+v)/2,math.hypot(u-x,v-z),d,w,m)
 o.rotation_euler.y=-math.atan2(v-z,u-x)
def fast(x,z,y,r=.17,rivet=False):
 if rivet:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=r,location=(x,y,z))
  finish(paint,0).scale.y=.64
  return
 rod((x,y,z),(x,y-.042,z),r*1.33,dark,32,.008)
 rod((x,y-.04,z),(x,y-.082,z),r*1.23,metal)
 rod((x,y-.08,z),(x,y-.24,z),r,metal,6,.016)
 rod((x,y-.23,z),(x,y-.28,z),r*.54,dark,24,.01)
def grid(xs,zs,y,r=.17,rivet=False):
 for x in xs:
  for z in zs:fast(x,z,y,r,rivet)
def probe(x,y,z):
 global marker
 box(x,y-.05,z,.94,.1,.58,metal)
 box(x,y-.22,z,.76,.31,.47,blue,.06)
 for k in [-1,1]:
  for j in [-1,1]:rod((x+k*.305,y-.35,z+j*.17),(x+k*.305,y-.4,z+j*.17),.028,metal,10,.004)
 rod((x+.38,y-.2,z),(x+.55,y-.2,z),.085,metal,8)
 cu=bpy.data.curves.new('cable','CURVE');cu.dimensions='3D';cu.bevel_depth=.035;cu.bevel_resolution=3
 spline=cu.splines.new('BEZIER');spline.bezier_points.add(3)
 for p,loc in zip(spline.bezier_points,[(x+.54,y-.2,z),(x+1.1,y-.26,z-.12),(x+1.42,y-.4,z-1.38),(x+2.6,y-.49,-4)]):
  p.co=loc;p.handle_left_type=p.handle_right_type='AUTO'
 ob=bpy.data.objects.new('cable',cu);s.collection.objects.link(ob);cu.materials.append(rubber);pieces.append(ob)
 marker=Vector((x,y-.39,z))
def girder(z=-1.05,h=1.5,m=paint):
 box(0,.2,z,18,.28,h,m)
 for a in [-1,1]:box(0,.15,z+a*h/2,18,1.32,.145,m)
def build(key):
 if key in ('gusset','rivet','arch','rail','post'):
  girder(-1.17,1.3)
  for k in [-1,1]:
   if key=='post' and k==-1:continue
   u=k*({'arch':6,'rail':3,'post':5}.get(key,4))
   line(0,-1,u,5,.18,1.1,.5)
   line(0,-1,u,5,-.11,.75,.12)
  if key in ('rail','rivet','post'):box(0,.06,2,1,.46,6)
  box(0,-.36,-.06,4.92,.32,3.4,paint,.08)
  grid([-1.98,-1.32,-.66,0,.66,1.32,1.98],[-1.26,-.55],-.52,.178,key=='rivet')
  grid([-1.98,-1.32,1.32,1.98],[.24,1.03],-.52,.178,key=='rivet')
  if key=='arch':grid([-.64,0,.64],[.24],-.52)
  probe(-.14,-.52,.93)
 elif key in ('bearing','roller','shoe','pad'):
  box(0,.28,-2.37,7,4,2.44,concrete,.095)
  box(0,0,-1.08,5.96,2.5,.23,dark)
  for k in [-1,1]:
   for y in [-.8,.8]:rod((k*2.56,y,-.98),(k*2.56,y,-.63),.2,metal,6)
  if key=='roller':
   for i in range(-2,3):rod((i*.81,-1,-.61),(i*.81,1,-.61),.39,metal)
  elif key=='shoe':
   box(0,0,-.54,3.65,1.96,.89,paint)
   rod((0,-1.13,-.53),(0,1,-.53),.55,dark)
   rod((0,-1.23,-.53),(0,-1.1,-.53),.39,metal)
  else:
   for i in range(7):box(0,0,-.927+i*.108,4.1,1.9,.109,metal if i%2 else rubber)
  box(0,0,-.13,5.2,2.5,.26,paint)
  girder(.85,1.6,concrete if key=='pad' else paint)
  for x in [-1.66,1.66]:box(x,-.31,.85,.18,.76,1.54,metal)
  probe(-.39,.06,.83)
 elif key in ('stay','fan','socket'):
  girder(-1.65,1.6)
  box(0,-.24,-1,4.16,.48,2.38,paint)
  grid([-1.65,-1.04,1.04,1.65],[-1.8,-1.05,-.3],-.48,.17)
  a=Vector((0,.02,-.04));v=Vector(({'fan':-.63,'stay':.63,'socket':.25}[key],0,1)).normalized()
  for t,u,r,m in [(0,8,.41,white),(-.4,1.54,.61,metal),(.1,.31,.89,paint),(1.4,1.61,.74,dark),(1.68,1.8,.45,metal)]:
   rod(a+t*v,a+u*v,r,m)
  if key=='fan':
   for i in [-1,1]:rod((i*3,1,-1),(i*3-4,1,6),.19,white)
  probe(-.39,-.48,-.56)
 elif key in ('clamp','hanger','rope','clevis'):
  girder(-1.64,1.16,wood if key=='rope' else paint)
  d=.105 if key=='rope' else .18
  for x in [-.46,.46]:
   for i in range(7):
    ang=i*2*pi/7
    rod((x+cos(ang)*d,sin(ang)*d,-.54),(x+cos(ang)*d,sin(ang)*d,5),d*.55,metal)
  if key=='clamp':
   rod((-6,.45,.75),(6,.45,2.56),.5,paint)
  if key=='rope':
   for z in [.65,1.38,2.1]:rod((-7,.44,z),(7,.44,z),.084,dark)
  box(0,-.05,.46,2.19,.66,2.29,metal if key=='rope' else paint)
  for z in [-.22,1.14]:
   box(0,-.45,z,2.68,.18,.42,dark)
   grid([-.99,0,.99],[z],-.54,.142)
  box(0,-.03,-1.09,1.11,.62,1.26,paint)
  box(0,-.47,-1.51,1.8,.44,1.29,paint)
  rod((0,-.86,-1.5),(0,.7,-1.5),.46,metal)
  rod((0,-.93,-1.5),(0,-.85,-1.5),.27,dark,6)
  if key=='clevis':
   for k in [-1,1]:line(0,-1.3,k*4,-3,.3,.45,.32)
  probe(-.11,-.39,.46)
 elif key in ('masonry','parapet','block','slab'):
  for j in range(4):
   for i in range(-3,4):
    box(i*2.24+(j%2)*1.12,.72,-2.82+j,2.21,2,.978,concrete,.06)
  box(0,.72,.9,16,2.48,.42,concrete,.06)
  if key=='parapet':
   for x in [-2.4,2.4]:box(x,.1,2.5,.21,.23,3,dark)
   rod((-7,.12,2.16),(7,.12,2.16),.11,dark)
  if key=='block':
   for x in [-2,2]:box(x,.7,2.1,1.4,1.95,2,concrete)
  if key=='slab':box(0,0,.53,16,1.25,.88,concrete)
  box(0,-.49,.18,1.7,.37,1.13,dark)
  grid([-.67,.67],[-.2,.56],-.675,.088)
  probe(-.05,-.69,.18)
 elif key in ('splice','beam','flange','timber','cross','brace','web','joint'):
  girder(-.42,2.7,wood if key=='timber' else paint)
  if key=='cross':line(-4,4,1,-1,.8,1,1)
  if key=='brace':line(0,-1,4,4,.8,1,1)
  if key in ('web','beam','brace'):
   for x in [-2,2]:box(x,-.3,-.43,.2,.77,2.61,metal)
  if key=='timber':
   for x in [-3,-1,1,3]:box(x,.04,2,.3,.27,3,wood)
   box(0,0,2.41,16,.34,.26,wood)
  if key=='joint':
   for i in range(-10,11):box(i*.57,0,1.31,.48,1,.88,dark if i%2 else metal)
  w=3.12 if key in ('web','beam','brace') else 5.42
  box(0,-.09,-.37,w,.28,2.25,metal if key in ('timber','flange') else paint)
  for k in [-1,1]:
   grid([k*(w*.5-.36),k*(w*.5-.96)] if w>4 else [k*(w*.5-.36)],[-1.09,-.38,.33],-.23,.165)
  probe(-.29,-.23,.13)
 else:raise KeyError(key)
keys='gusset bearing stay clamp masonry splice rope roller rail shoe timber arch post web socket block cross joint rivet pad fan clevis beam brace hanger slab parapet flange'.split()
if '--' in sys.argv:keys=sys.argv[sys.argv.index('--')+1:]
root=os.path.abspath('web/joints')
os.makedirs(root,exist_ok=True)
meta={}
for k in keys:
 for o in pieces:bpy.data.objects.remove(o,do_unlink=True)
 pieces.clear()
 build(k)
 bpy.context.view_layer.update()
 u,v,z=world_to_camera_view(s,cam,marker)
 meta[k]=[round(u*100,3),round((1-v)*100,3)]
 s.render.filepath=root+'/'+k+'.webp'
 bpy.ops.render.render(write_still=True)
 with open(root+'/probes.mjs','w') as f:f.write('export const probes='+json.dumps(meta)+'\n')
