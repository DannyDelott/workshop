"""Provisional inset butt hinges: no manufacturer or screw pattern selected."""
import cadquery as cq

def box(x,y,z,w,h,d):return cq.Solid.makeBox(w,h,d,cq.Vector(x,y,z))
def configure(p):
 p.update(hinge_strip_thickness=6.35,hinge_strip_depth=25.4,hinge_length=50.8,hinge_leaf_thickness=1.5875,hinge_leaf_reach=19.05,hinge_barrel_radius=2.38125,hinge_end_offset=63.5)
 p['hinge_axis_x']=p['stock']+p['hinge_strip_thickness']+p['reveal']/2
 p['hinge_axis_z']=p['door_front_z']+1.5875
 return p

def geometry(p):
 ax,az=p['hinge_axis_x'],p['hinge_axis_z'];rad=p['hinge_barrel_radius'];t=p['hinge_leaf_thickness'];gap=p['reveal'];length=p['hinge_length']
 sy=p['pocket_floor_y'];height=p['height']-p['stock']-sy
 strip=box(p['stock'],sy,p['door_front_z']-p['hinge_strip_depth'],p['hinge_strip_thickness'],height,p['hinge_strip_depth'])
 fixed=[];moving=[];pins=[];door_cuts=[]
 centers=[sy+p['reveal']+p['hinge_end_offset'],p['height']-p['stock']-p['reveal']-p['hinge_end_offset']]
 for center in centers:
  yy=center-length/2;z0=az-p['hinge_leaf_reach'];z1=az-rad-.1
  leaves=[]
  for side in [0,1]:
   xx=ax-gap/2-t if side==0 else ax+gap/2
   leaf=box(xx,yy,z0,t,length,z1-z0)
   for k in range(5):
    if k%2!=side:continue
    ky=yy+k*length/5+.1;kh=length/5-.2
    neck=box(xx,ky,z1-.1,t,kh,az-z1+.1)
    ring=cq.Solid.makeCylinder(rad,kh,cq.Vector(ax,ky,az),cq.Vector(0,1,0)).cut(cq.Solid.makeCylinder(.8,kh,cq.Vector(ax,ky,az),cq.Vector(0,1,0)))
    leaf=leaf.fuse(neck).fuse(ring)
   leaf=leaf.clean();assert leaf.isValid() and len(leaf.Solids())==1
   leaves.append(leaf)
  fixed.append(leaves[0]);moving.append(leaves[1])
  pins.append(cq.Solid.makeCylinder(.7,length,cq.Vector(ax,yy,az),cq.Vector(0,1,0)))
  barrel_clear=cq.Solid.makeCylinder(rad+.1,length+.2,cq.Vector(ax,yy-.1,az),cq.Vector(0,1,0))
  # Flat mortises plus clearance around the rotating barrel envelope.
  fixed_mortise=box(ax-gap/2-t,yy,z0,t,length,p['hinge_leaf_reach'])
  moving_mortise=box(ax+gap/2,yy,z0,t,length,p['hinge_leaf_reach'])
  strip=strip.cut(fixed_mortise).cut(barrel_clear)
  door_cuts.extend([moving_mortise,barrel_clear])
 return dict(strip=strip.clean(),fixed=fixed,moving=moving,pins=pins,door_cuts=door_cuts,centers=centers)

def mortise_stile(stile,p):
 for cut in geometry(p)['door_cuts']:stile=stile.cut(cut)
 return stile.clean()
