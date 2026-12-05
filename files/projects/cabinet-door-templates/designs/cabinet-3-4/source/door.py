import json, math
from pathlib import Path
import cadquery as cq
from hinges import configure, mortise_stile
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
BASE=json.loads((Path(__file__).resolve().parents[1]/'models/base-parameters.json').read_text())
def exact_bounds(shape):
 b=Bnd_Box();BRepBndLib.AddOptimal_s(shape.wrapped,b,False,False);return cq.BoundBox(b)
def box(x,y,z,w,h,d):return cq.Solid.makeBox(w,h,d,cq.Vector(x,y,z))
def make_door(rise,rail_height):
 p=configure(dict(BASE));p['arch_rise']=rise
 W,H,D,S=p['width'],p['height'],p['depth'],p['stock'];R=p['reveal'];B=p['pocket_floor_y'];DX=p['partition_x'];parts=[]
 def add(name,s,grain='y',material='wood',group='front',note=''):
  s=s.clean();assert s.isValid() and len(s.Solids())==1 and s.Volume()>0,name
  parts.append(dict(name=name,shape=s,grain=grain,material=material,group=group,note=note))
 x=S+p['hinge_strip_thickness']+R;y=B+R;dw=DX-S-p['hinge_strip_thickness']-2*R;dh=H-S-B-2*R;F=p['door_frame_width'];z=p['door_back_z'];T=p['stock'];rt=p['rail_thickness'];bottom_h=38.1;top_h=rail_height
 stiles=[box(x,y,z,F,dh,T),box(x+dw-F,y,z,F,dh,T)];rails=[];tenon_len=12.7;tz=z+5.175
 for yy,hh in [(y,bottom_h),(y+dh-top_h,top_h)]:
  rail=box(x+F,yy,z,dw-2*F,hh,rt)
  for xx in [x+F-tenon_len,x+dw-F]:
   tenon=box(xx,yy+6.35,tz,tenon_len,hh-12.7,6.35);rail=rail.fuse(tenon)
   mortise=box(xx-.10,yy+6.25,tz-.10,tenon_len+.2,hh-12.5,6.55);stiles=[s.cut(mortise) for s in stiles]
  rails.append(rail)
 ox=x+F;oy=y+bottom_h;ow=dw-2*F;oh=dh-bottom_h-top_h
 # Circular inner arch, selected in eighth-inch increments.
 # Concentric profiles give a constant-depth groove, rather than a translated curve.
 rise=p['arch_rise'];radius=((ow/2)**2+rise**2)/(2*rise) if rise else None;cx=ox+ow/2;cy=oy+oh+rise-radius if rise else None
 p['arch_radius']=radius;p['top_rail_min_height']=top_h-rise;p['top_rail_shoulder_height']=top_h
 p['top_rail_wood_above_groove']=top_h-rise-p['groove_depth']
 def panel_profile(margin,zz,depth):
  if not rise:return box(ox-margin,oy-margin,zz,ow+2*margin,oh+2*margin,depth)
  half=ow/2+margin;r=radius+margin;ey=cy+math.sqrt(r*r-half*half)
  return cq.Workplane('XY').workplane(offset=zz).moveTo(cx-half,oy-margin).lineTo(cx+half,oy-margin).lineTo(cx+half,ey).threePointArc((cx,cy+r),(cx-half,ey)).close().extrude(depth).val()
 rails[1]=rails[1].cut(panel_profile(0,z-.1,rt+.2))
 slot=panel_profile(p['groove_depth'],tz,p['groove_width'])
 stiles=[s.cut(slot) for s in stiles];rails=[s.cut(slot) for s in rails]
 stiles[0]=mortise_stile(stiles[0],p)
 for name,shape,grain in [('Door left stile',stiles[0],'y'),('Door right stile',stiles[1],'y'),('Door bottom rail',rails[0],'x'),('Arched door top rail',rails[1],'x')]:add(name,shape,grain,group='front',note=f'Rails include 12.7 mm tenons; top inner arch rises {rise} mm, outer top stays straight')
 # Maple field, tongue and top-rail groove share the same circular arch center.
 engage=p['groove_depth']-p['panel_edge_clearance']
 field=panel_profile(-.15,p['panel_back_z'],2*p['veneer']+p['core'])
 tongue=panel_profile(engage,tz+.125,p['tongue'])
 panel=field.fuse(tongue);add('Arched maple veneered panel',panel,material='maple',group='front',note='3/32 inch veneer each side, 3/8 inch core; curved rebated tongue, composite envelope')
 return parts,p
