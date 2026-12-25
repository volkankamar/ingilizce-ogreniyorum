"""blender -b -P scripts/render.py -- hero|open|exploded|collection cikti.png [ornek]"""
import bpy, sys, math, os
from mathutils import Vector
mode, out, spp = (sys.argv[sys.argv.index("--")+1:]+["64"])[:3]
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+"/onizleme/"
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def lin(h): return [((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (1,3,5)]+[1]
LOOK = dict(ivory=("#E9DAC0",0,.62), gold=("#C8923A",1,.3), petg=("#8D8F93",0,.4))
def mat(o):
    k = o.name.split("_")[0]; m = o.data.materials[0]; b = next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    if k in LOOK: c,me,ro = LOOK[k]; b.inputs["Base Color"].default_value = lin(c); b.inputs["Metallic"].default_value = me; b.inputs["Roughness"].default_value = ro
    elif k=="navy": b.inputs["Roughness"].default_value=.5; b.inputs["Metallic"].default_value=0
    elif k=="photo": m = o.data.materials[0] = photo()
_p=[None]
def photo():
    if _p[0]: return _p[0]
    m=bpy.data.materials.new("ph"); m.use_nodes=True; nt=m.node_tree; b=nt.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value=.25
    img=bpy.data.images.new("im",270,180); px=[]                       # özgün örnek manzara
    for y in range(180):
        for x in range(270):
            v=y/180; u=x/270; h1=.52+.16*math.sin(u*7+1)+.05*math.sin(u*23); h2=.42+.08*math.sin(u*9+4)
            br=abs(u-.5)<.34 and .30<v<.40-.35*(u-.5)**2+.03 and (u-.5)**2/.045+(v-.22)**2/.022>1
            c=(.62,.5,.34) if br else (.10,.30,.36) if v<.27+.02*math.sin(u*30) else (.16,.27,.14) if v<h2 else (.30,.38,.44) if v<h1 else (.45+.4*(1-v),.62+.2*(1-v),.85)
            px+=[*c,1]
    img.pixels=px; t=nt.nodes.new("ShaderNodeTexImage"); t.image=img; nt.links.new(t.outputs[0],b.inputs["Base Color"])
    g=nt.nodes.new("ShaderNodeTexCoord"); nt.links.new(g.outputs["Generated"],nt.nodes.new("ShaderNodeMapping").inputs[0])
    nt.links.new(g.outputs["UV"],t.inputs[0]); _p[0]=m; return m
def imp(n, x=0, y=0, a=0, z=0):
    bpy.ops.object.select_all(action="DESELECT"); bpy.ops.import_scene.gltf(filepath=R+n+".glb"); obs=list(bpy.context.selected_objects)
    e=bpy.data.objects.new("e",None); sc.collection.objects.link(e)
    for o in obs:
        if o.type!="MESH": continue
        w=o.matrix_world.copy(); o.parent=None; o.data.transform(w); o.matrix_world.identity(); o.parent=e; mat(o)
        if o.name.startswith("photo"):
            me=o.data; uv=me.uv_layers.new() if not me.uv_layers else me.uv_layers[0]; vs=[v.co for v in me.vertices]; c=sum(vs,Vector())/len(vs)
            t=Vector((-c.y,c.x,0)).normalized(); zs=[v.z for v in vs]
            for l in me.loops: v=me.vertices[l.vertex_index].co; uv.data[l.index].uv=((v-c).dot(t)/45+.5,(v.z-min(zs))/(max(zs)-min(zs)))
        else:
            bpy.context.view_layer.objects.active=o; o.select_set(True)
            try: bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=.001); bpy.ops.object.mode_set(mode="OBJECT")
            except RuntimeError: pass
            o.data.shade_smooth(); o.data.use_auto_smooth=True; o.data.auto_smooth_angle=math.radians(28); o.select_set(False)
    e.location=(x,y,z); e.rotation_euler=(0,0,math.radians(a)); return e
def light(loc,s,p,col=(1,.93,.84)):
    l=bpy.data.lights.new("l","AREA"); l.size=s; l.energy=p; l.color=col; o=bpy.data.objects.new("l",l); o.location=loc; sc.collection.objects.link(o)
    o.rotation_euler=(Vector((0,0,60))-Vector(loc)).to_track_quat("-Z","Y").to_euler()
def cam(loc,tgt,lens):
    c=bpy.data.cameras.new("c"); c.lens=lens; c.clip_end=1e4; o=bpy.data.objects.new("c",c); o.location=loc; sc.collection.objects.link(o)
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); sc.camera=o
floor=True; res=(1600,1000)
if mode=="hero": imp("bosnia_kapali",-118,0,8); imp("bosnia_acik",0,-6,14); imp("bosnia_yarim",122,20,-4); cam((0,-560,190),(2,-4,56),56)
elif mode=="open": imp("bosnia_acik",0,0,24); cam((0,-420,200),(2,-20,54),84); res=(1200,1100)
elif mode=="exploded": imp("bosnia_patlatilmis"); cam((620,-640,300),(0,-20,136),58); floor=False; res=(1200,1400)
else:
    for i,c in enumerate("bosnia turkiye italy france greece croatia montenegro japan spain germany".split()): imp(c+"_kapali",(i%5-2)*108,(95 if i<5 else -30),4-(i%5-2)*5,(88 if i<5 else 0))
    bpy.ops.mesh.primitive_cube_add(size=1,location=(0,175,44)); b=bpy.context.object; b.scale=(700,280,87.9); pm=bpy.data.materials.new("p"); pm.use_nodes=True
    pm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=lin("#B9A994"); b.data.materials.append(pm)
    cam((0,-900,330),(0,20,96),56); res=(2000,1200)
if floor:
    bpy.ops.mesh.primitive_plane_add(size=20000,location=(0,0,0)); m=bpy.data.materials.new("f"); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=lin("#CDBFAE"); b.inputs["Roughness"].default_value=.55; bpy.context.object.data.materials.append(m)
light((-420,-420,520),260,2.3e6); light((480,-300,300),220,0.9e6,(1,.96,.92)); light((60,420,420),200,1.3e6,(1,.85,.66))
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.82,.76,.70,1); w.node_tree.nodes["Background"].inputs[1].default_value=.4
sc.render.engine="CYCLES"; sc.cycles.samples=int(spp); sc.cycles.max_bounces=5
try: sc.cycles.use_denoising=True; sc.cycles.denoiser="OPENIMAGEDENOISE"
except Exception: sc.cycles.use_denoising=False; print("denoise yok")
sc.view_settings.view_transform="Filmic"; sc.view_settings.look="Medium High Contrast"
sc.render.resolution_x,sc.render.resolution_y=res; sc.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
