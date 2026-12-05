"""B1 arched rail: shallow circular inner edge on the top door rail."""
import json, math, zipfile, argparse
from pathlib import Path
from xml.etree import ElementTree as ET
import cadquery as cq
from hinges import configure, geometry, mortise_stile
import trimesh
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib
def exact_bounds(shape):
 b=Bnd_Box();BRepBndLib.AddOptimal_s(shape.wrapped,b,False,False);return cq.BoundBox(b)
parser=argparse.ArgumentParser();parser.add_argument('--eighths',type=int,choices=range(13),default=4);parser.add_argument('--rail-eighths',type=int,choices=range(9,19),default=12);args=parser.parse_args();assert args.rail_eighths-args.eighths>=3, 'Keep at least 3/8 inch at the crown'
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'models'/f'arch-{args.eighths:02d}-rail-{args.rail_eighths:02d}';OUT.mkdir(parents=True,exist_ok=True)
p=dict(width=457.2,height=685.8,depth=152.4,stock=19.05,reveal=1.5875,tail_count=3,dovetail_slope=6,full_pin_scale=.5,drawer_web_y=114.3,web_thickness=19.05,partition_x=285.75,pocket_floor_y=133.35,pocket_height=533.4,veneer=2.38125,core=9.525,housing=6.35,groove_width=6.35,groove_depth=6.35,tongue=6.10,panel_edge_clearance=2.,door_frame_width=28.575)
p['arch_rise']=round(args.eighths*3.175,3)
p['depth_step']=1.5875
p['door_front_z']=p['depth']-p['depth_step'];p['door_back_z']=p['door_front_z']-p['stock']
p['rail_front_z']=p['door_front_z']-p['depth_step'];p['rail_thickness']=p['rail_front_z']-p['door_back_z']
p['panel_front_z']=p['rail_front_z']-p['depth_step'];p['panel_back_z']=p['panel_front_z']-(2*p['veneer']+p['core'])
p['divider_front_z']=p['depth'];p['divider_setback_from_door']=-p['depth_step']
p['pull_projection']=6.35;p['overall_depth']=p['door_front_z']+p['pull_projection']
configure(p)
DP=p['divider_front_z']
W,H,D,S=p['width'],p['height'],p['depth'],p['stock'];R=p['reveal'];GD=p['housing'];B=p['pocket_floor_y'];SY=B+p['pocket_height'];ST=SY+12.7;DX=p['partition_x'];parts=[]
def box(x,y,z,w,h,d):return cq.Solid.makeBox(w,h,d,cq.Vector(x,y,z))
def add(name,s,grain='y',material='wood',group='case',note=''):
 s=s.clean();assert s.isValid() and len(s.Solids())==1 and s.Volume()>0,name
 parts.append(dict(name=name,shape=s,grain=grain,material=material,group=group,note=note));return s
# Actual complementary through-dovetails. Vertical boards carry the tails.
left=box(0,S,0,S,H-2*S,D);right=box(W-S,S,0,S,H-2*S,D);horiz=[box(0,0,0,W,S,D),box(0,H-S,0,W,S,D)]
pitch=D/3;flare=S/6;old_pin=22.225;neck=pitch-old_pin-2*flare;pin=old_pin*.5;spread=(old_pin-pin)/2;profiles=[]
for i in range(3):
 c=(i+.5)*pitch;lo=c-neck/2-(spread if i>0 else 0);hi=c+neck/2+(spread if i<2 else 0);profiles.append([lo,hi])
for side,x in enumerate([0,W-S]):
 for end in [0,1]:
  for lo,hi in profiles:
   yz=[(S,lo),(0,lo-flare),(0,hi+flare),(S,hi)]
   if end:yz=[(H-y,z) for y,z in yz][::-1]
   wire=cq.Wire.makePolygon([cq.Vector(x,y,z) for y,z in yz],close=True);tail=cq.Solid.extrudeLinear(wire,[],cq.Vector(S,0,0))
   if side==0:left=left.fuse(tail)
   else:right=right.fuse(tail)
   horiz[end]=horiz[end].cut(tail)
# Prepare the center stock, then split it above and below the full-width drawer blade.
divider=box(DX,S,0,S,H-2*S,DP)
p['divider_end_front_stop']=6.35;p['divider_end_housing_depth']=GD
bottom_tongue=box(DX+6.35,S-GD,0,6.35,GD,DP-p['divider_end_front_stop'])
top_tongue=box(DX+6.35,H-S,0,6.35,GD,DP-p['divider_end_front_stop'])
divider=divider.fuse(bottom_tongue).fuse(top_tongue)
horiz[0]=horiz[0].cut(bottom_tongue);horiz[1]=horiz[1].cut(top_tongue)
# Top and bottom front bridges remain uncut across the divider end housing.
for board,yy in [(horiz[0],S-GD),(horiz[1],H-S)]:
 sample=box(DX,yy,D-p['divider_end_front_stop'],S,GD,p['divider_end_front_stop'])
 assert abs(board.intersect(sample).Volume()-sample.Volume())<1e-4
HD=4.7625;STOP=6.35;HT=19.05;UPPER_HT=15.875
# Full-width shelf body remains flush. Only its projecting end portions
# stop short of the front, leaving matching notches and intact vertical noses.
def housed_horizontal(x0,x1,y,depth,thickness=HT):
 body=box(x0,y,0,x1-x0,thickness,depth)
 for xx in [x0-HD,x1]:body=body.fuse(box(xx,y,0,HD,thickness,depth-STOP))
 return body.clean()
full_web=housed_horizontal(S,W-S,p['drawer_web_y'],D)
left=left.cut(full_web);right=right.cut(full_web)
short=housed_horizontal(S,DX,406.4,D-31.75,12.7)
p['right_middle_opening_height']=95.25;p['right_shallow_opening_height']=95.25;p['right_middle_floor']=B;p['right_upper_floor']=244.475;p['right_top_floor']=355.6;p['right_niche_floor']=466.725;p['bottom_drawer_band_pitch']=114.3;p['upper_drawer_band_pitch']=111.125;p['upper_horizontal_thickness']=UPPER_HT;p['concealed_shelf_thickness']=12.7
right_middle_web=housed_horizontal(DX+S,W-S,228.6,D,UPPER_HT)
right_upper_web=housed_horizontal(DX+S,W-S,339.725,D,UPPER_HT)
side_shelf=housed_horizontal(DX+S,W-S,p['right_niche_floor']-UPPER_HT,D,UPPER_HT)
for horizontal in [short]:
 left=left.cut(horizontal);divider=divider.cut(horizontal)
for horizontal in [right_middle_web,right_upper_web,side_shelf]:
 right=right.cut(horizontal);divider=divider.cut(horizontal)
p['horizontal_thickness']=HT;p['dado_depth']=HD;p['dado_front_stop']=STOP;p['divider_remaining_web']=S-2*HD
assert abs(p['divider_remaining_web']-9.525)<1e-6
# Verify the full center web and front bridges actually survive the cuts.
for yy in [406.4]:
 for sample in [box(DX+HD,yy,0,S-2*HD,HT,100),box(DX,yy,D-STOP,S,HT,STOP)]:
  assert abs(divider.intersect(sample).Volume()-sample.Volume())<1e-4
# One wall-fixed flag back with integral top cleat; cabinet retains a straight mate.
# 3/4-inch beech-faced structural plywood is a material assumption, not a load rating.
CH=(76.2+S)/2;C=H-S-CH;band_bottom=C+S-CH
p['flag_back_thickness']=S;p['flag_side_clearance']=.79375;p['mount_lift_clearance']=25.4
p['flag_divider_overlap']=3.175
p['flag_drop_width']=W-S-(DX+S)+p['flag_divider_overlap']-p['flag_side_clearance']
p['flag_back_front_z']=S;p['upper_niche_clear_depth']=D-S
p['flag_mount']='Wall-fixed stepped upper back, separate straight cabinet cleat'
p['cupboard_back_floor']=419.1
p['cupboard_back_width']=DX-S+p['flag_divider_overlap']-p['flag_side_clearance']
p['cupboard_shelf_usable_depth']=D-31.75-(S+1.5875)
def cleat_shape(pts):
 wire=cq.Wire.makePolygon([cq.Vector(S,y,z) for y,z in pts],close=True)
 return cq.Solid.extrudeLinear(wire,[],cq.Vector(W-2*S,0,0))
cabinet_cleat=cleat_shape([(C,0),(H-S,0),(H-S,S),(C+S,S)])
wall_cleat=cleat_shape([(band_bottom,0),(C,0),(C+S,S),(band_bottom,S)])
flag_drop=box(DX+S-p['flag_divider_overlap'],p['right_niche_floor'],0,p['flag_drop_width'],band_bottom+6.35-p['right_niche_floor'],S)
cupboard_drop=box(S+p['flag_side_clearance'],p['cupboard_back_floor'],0,p['cupboard_back_width'],band_bottom+6.35-p['cupboard_back_floor'],S)
wall_flag=wall_cleat.fuse(flag_drop).fuse(cupboard_drop).clean()
assert wall_flag.isValid() and len(wall_flag.Solids())==1
add('Cabinet straight French cleat',cabinet_cleat,'x',group='cleat',note='Cabinet-fixed straight cleat, 45-degree bevel; part of 3-inch assembled top band. Fastening to case not yet detailed.')
add('Wall-mounted flag back and cleat',wall_flag,'x',group='wallFlag',note='One assumed 3/4-inch beech-faced structural plywood blank: full-width beveled top band plus drops to the upper-right shelf and upper cupboard shelf. Wall-fastened; not captured in cabinet grooves. Screw pattern and wall anchors await wall construction and load.')
# Relieve the divider behind the band for a full 1-inch lift-off path.
divider=divider.cut(box(DX,band_bottom-p['mount_lift_clearance'],0,S,H-S-(band_bottom-p['mount_lift_clearance']),S+1.5875))
# Open rear relief in the niche shelf lets it rise past the stationary flag drop.
# No four-sided grooves capture this wall-fixed component.
divider=divider.cut(box(DX+S-p['flag_divider_overlap'],p['right_niche_floor']-p['mount_lift_clearance'],0,p['flag_divider_overlap'],H-S-(p['right_niche_floor']-p['mount_lift_clearance']),S+1.5875))
side_shelf=side_shelf.cut(box(DX+S-p['flag_divider_overlap'],p['right_niche_floor']-UPPER_HT,0,W-S-(DX+S)+p['flag_divider_overlap'],UPPER_HT,S+1.5875))
# Left drop uses the same open rear relief as the right; retain the central web.
divider=divider.cut(box(DX,p['cupboard_back_floor']-p['mount_lift_clearance'],0,p['flag_divider_overlap'],H-S-(p['cupboard_back_floor']-p['mount_lift_clearance']),S+1.5875))
short=short.cut(box(S,406.4,0,DX-S+p['flag_divider_overlap'],12.7,S+1.5875))
# The back covers the upper compartment to the shelf, with the lower cupboard open.
assert abs(wall_flag.intersect(cupboard_drop).Volume()-cupboard_drop.Volume())<1e-4
assert wall_flag.intersect(box(S,133.35,0,DX-S,406.4-133.35,S)).Volume()<1e-4
# Two separate verticals terminate at the continuous horizontal. Their 1/4-inch
# centered stub tenons enter 3/16-inch stopped housings, leaving a 3/8-inch web.
p['divider_blade_housing_depth']=HD
p['drawer_blade_remaining_web']=HT-2*HD
upper_divider=divider.intersect(box(DX,B,0,S,H-B+GD,DP))
lower_divider=divider.intersect(box(DX,S-GD,0,S,p['drawer_web_y']-(S-GD),DP))
upper_stub=box(DX+6.35,B-HD,0,6.35,HD,DP-STOP)
lower_stub=box(DX+6.35,p['drawer_web_y'],0,6.35,HD,DP-STOP)
upper_divider=upper_divider.fuse(upper_stub).clean()
lower_divider=lower_divider.fuse(lower_stub).clean()
full_web=full_web.cut(upper_stub).cut(lower_stub).clean()
# Verify uninterrupted horizontal wood between the two shallow housings and
# at the front edge, where the horizontal must visually run side to side.
for sample in [box(S,p['drawer_web_y']+HD,0,W-2*S,HT-2*HD,D),
               box(S,p['drawer_web_y'],D-STOP,W-2*S,HT,STOP)]:
 assert abs(full_web.intersect(sample).Volume()-sample.Volume())<1e-4
for name,shape,grain in [('Left tail board',left,'y'),('Right tail board',right,'y'),('Bottom pin board',horiz[0],'x'),('Top pin board',horiz[1],'x'),('Full-width drawer blade',full_web,'x'),('Right middle drawer blade',right_middle_web,'x'),('Right upper drawer blade',right_upper_web,'x'),('Upper center divider',upper_divider,'y'),('Lower drawer divider',lower_divider,'y'),('Cupboard shelf',short,'x'),('Open niche shelf',side_shelf,'x')]:add(name,shape,grain,note='Blank envelope includes modeled joinery; 3/4-inch full-width lowest drawer horizontal, 5/8-inch upper right horizontals and niche shelf, 1/2-inch concealed shelf; ends seat in 3/16-inch-deep stopped dados with 1/4-inch front stops in the case sides and upper divider; split divider has 1/4-inch outer end housings and 3/16-inch blade housings, all stopped 1/4 inch short of front; exposed casework flush')
# Single inset maple door: full-length stiles, recessed rails, fitted tenons.
x=S+p['hinge_strip_thickness']+R;y=B+R;dw=DX-S-p['hinge_strip_thickness']-2*R;dh=H-S-B-2*R;F=p['door_frame_width'];z=p['door_back_z'];T=p['stock'];rt=p['rail_thickness'];bottom_h=38.1;top_h=round(args.rail_eighths*3.175,3)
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
# Fixed strip and two articulated provisional brass butt hinges.
hardware=geometry(p)
add('Beech hinge strip',hardware['strip'],'y',group='hingeFixed',note='1/4 inch thick against inside left case; assumed 1 inch deep; front flush with door, 1/16 inch behind case. Hinge mortises modeled; strip attachment and screws not specified.')
for i in range(2):
 for label,key,group in [('fixed leaf','fixed','hingeFixed'),('door leaf','moving','front'),('pin','pins','hingeFixed')]:
  add(f'Brass hinge {i+1} {label}',hardware[key][i],'y',material='brass',group=group,note='Provisional 2 inch butt hinge: 1/16 inch leaf, 3/16 inch barrel; center 2-1/2 inches from door end. Undrilled leaves; replace dimensions and fastener pattern with chosen hardware.')
# Door-stop lips removed. Bullet catch specified; hardware bore/strike awaits selection.
p['door_retention']='Bullet catch; location study only, no hardware bores'
p['drawer_tails_per_corner']=3;p['drawer_dovetail_slope']=6
p['drawer_front_blind_lap']=6.35;p['drawer_back_blind_lap']=6.35
p['drawer_side_thickness']=9.525;p['drawer_front_back_thickness']=12.7
# Two separately fitted drawers, split exactly beneath the upper divider.
p['drawer_fit_clearance']=0.25
FIT=p['drawer_fit_clearance'];fy=S+FIT;fh=p['drawer_web_y']-S-2*FIT;t=9.525;ft=12.7;bt=12.7;bz=6.35;end=p['door_front_z']-ft;drawers=[]
for label,start,clear,floor_y,opening_height,rear_z in [('Left',S,DX-S,S,p['drawer_web_y']-S,6.35),('Right',DX+S,W-S-DX-S,S,p['drawer_web_y']-S,6.35),('Right middle',DX+S,W-S-DX-S,p['right_middle_floor'],p['right_middle_opening_height'],S+1.5875),('Right upper',DX+S,W-S-DX-S,p['right_upper_floor'],p['right_shallow_opening_height'],S+1.5875),('Right top',DX+S,W-S-DX-S,p['right_top_floor'],p['right_shallow_opening_height'],S+1.5875)]:
 fy=floor_y+FIT;fh=opening_height-2*FIT;bz=rear_z
 fx=start+FIT;fw=clear-2*FIT
 front=box(fx,fy,end,fw,fh,ft);bx=fx;by=fy;bw=fw;bh=fh
 # Side tail boards seat into front and back pin boards; three tails at each end.
 sides=[box(bx,by,bz+bt,t,bh,end-bz-bt),box(bx+bw-t,by,bz+bt,t,bh,end-bz-bt)]
 back=box(bx,by,bz,bw,bh,bt)
 for side_index,sx in enumerate([bx,bx+bw-t]):
  for is_front,root_z,tip_z in [(True,end,end+ft-6.35),(False,bz+bt,bz+6.35)]:
   length=abs(tip_z-root_z);flare=length/6
   # Broad bottom tail contains the bottom-groove height at its root.
   centers=[by+11.90625,by+bh/2,by+bh-11.90625];half_neck=9.525
   if bh>100:
    neck_height=(bh-2*2.38125-2*6.35)/3;half_neck=neck_height/2
    centers=[by+2.38125+half_neck+i*(neck_height+6.35) for i in range(3)]
   for center in centers:
    points=[(center-half_neck,root_z),(center-half_neck-flare,tip_z),(center+half_neck+flare,tip_z),(center+half_neck,root_z)]
    wire=cq.Wire.makePolygon([cq.Vector(sx,yy,zz) for yy,zz in points],close=True)
    tail=cq.Solid.extrudeLinear(wire,[],cq.Vector(t,0,0))
    sides[side_index]=sides[side_index].fuse(tail)
    if is_front:front=front.cut(tail)
    else:back=back.cut(tail)
 # Check untouched blind faces on both pin boards.
 for board,sample in [(front,box(fx,fy,end+ft-6.35,fw,fh,6.35)),(back,box(bx,by,bz,bw,bh,6.35))]:
  assert abs(board.intersect(sample).Volume()-sample.Volume())<1e-4
 dbottom=box(bx+t-3.175,by+3.175,bz+bt-3.175,bw-2*t+6.35,6.35,end-(bz+bt)+6.35)
 sides=[s.cut(dbottom) for s in sides];back=back.cut(dbottom);front=front.cut(dbottom)
 for name,shape,grain in [('front',front,'x'),('left side',sides[0],'z'),('right side',sides[1],'z'),('back',back,'x'),('bottom',dbottom,'x')]:add(label+' drawer '+name,shape,grain,group='drawerFront' if name=='front' else 'drawer',note='Three half-blind dovetails per corner, 1:6; tails on sides, sockets in front/back. Front blind lap 1/4 inch; rear lap 1/4 inch. All four boards share full height; 0.25 mm nominal clearance per opening edge; piston fit requires final hand fitting. Bottom grooves modeled')
 # Full-height drawer sides bear on the case floor; raised runner strips omitted.
 for board in [front,back,*sides]:
  bb=exact_bounds(board);assert abs(bb.ymin-fy)<1e-5 and abs(bb.ymax-(fy+fh))<1e-5
 assert abs(fx-start-FIT)<1e-6 and abs((start+clear)-(fx+fw)-FIT)<1e-6
 drawers.append(dict(name=label,front_mm=[fw,fh],clear_mm=[bw-2*t,end-(bz+bt),bh-9.525],center=fx+fw/2,pull_y=fy+fh-19.05,floor_y=floor_y))
# Slim lens-shaped pulls: bevel the exposed face, leave a flat attachment face.
def pull(cx,cy,rx,ry):
 return cq.Workplane('XY').workplane(offset=p['door_front_z']).center(cx,cy).ellipse(rx,ry).extrude(6.35).faces('>Z').edges().chamfer(.3).val()
add('Shaped maple-door pull',pull(x+dw-F/2,y+dh*.48,4.7625,38.1),'y',group='front')
for d in drawers:add(d['name']+' shaped drawer pull',pull(d['center'],d['pull_y'],28.575 if d['name']=='Left' else 19.05,4.7625),'x',group='drawerFront')
# Sample the actual pin-axis swing against stationary solids, including hinge leaves.
swing_samples=[]
fixed_parts=[a for a in parts if a['group']!='front']
for angle in [0,5,15,30,45,60,75,90,100,110]:
 for a in [a for a in parts if a['group']=='front']:
  moved=a['shape'].rotate((p['hinge_axis_x'],0,p['hinge_axis_z']),(p['hinge_axis_x'],1,p['hinge_axis_z']),-angle)
  aa=exact_bounds(moved)
  for b in fixed_parts:
   bb=exact_bounds(b['shape'])
   if aa.xmax<=bb.xmin+1e-6 or bb.xmax<=aa.xmin+1e-6 or aa.ymax<=bb.ymin+1e-6 or bb.ymax<=aa.ymin+1e-6 or aa.zmax<=bb.zmin+1e-6 or bb.zmax<=aa.zmin+1e-6:continue
   volume=moved.intersect(b['shape']).Volume()
   assert volume<1e-4,('swing collision',angle,a['name'],b['name'],volume)
 swing_samples.append(angle)
# Check cabinet lift followed by forward removal against the stationary wall flag.
mount_checks=[]
for lift,forward in [(0,0),(6.35,0),(12.7,0),(19.05,0),(25.4,0),(25.4,25.4),(25.4,50.8)]:
 for part in parts:
  if part['group']=='wallFlag':continue
  overlap=part['shape'].translate(cq.Vector(0,lift,forward)).intersect(wall_flag).Volume()
  assert overlap<1e-4,(part['name'],lift,forward,overlap)
 mount_checks.append([lift,forward])
# All part intersections are checked; touches at mating faces are allowed.
collisions=[]
for i,a in enumerate(parts):
 for b in parts[i+1:]:
  if not a['shape'].BoundingBox().isInside(b['shape'].BoundingBox()) and not b['shape'].BoundingBox().isInside(a['shape'].BoundingBox()):
   aa=a['shape'].BoundingBox();bb=b['shape'].BoundingBox()
   if aa.xmax<=bb.xmin+1e-6 or bb.xmax<=aa.xmin+1e-6 or aa.ymax<=bb.ymin+1e-6 or bb.ymax<=aa.ymin+1e-6 or aa.zmax<=bb.zmin+1e-6 or bb.zmax<=aa.zmin+1e-6:continue
  v=a['shape'].intersect(b['shape']).Volume()
  if v>1e-4:collisions.append([a['name'],b['name'],v])
assert not collisions,collisions
ns='http://schemas.microsoft.com/3dmanufacturing/core/2015/02';ET.register_namespace('',ns);root=ET.Element('{'+ns+'}model',unit='millimeter');resources=ET.SubElement(root,'{'+ns+'}resources');build=ET.SubElement(root,'{'+ns+'}build');meshes=[];cuts=[]
for i,part in enumerate(parts,1):
 shape=part['shape'];vs,fs=shape.tessellate(.06,.08);mesh=trimesh.Trimesh([[v.x,v.y,v.z] for v in vs],fs,process=True);mesh.fix_normals();assert mesh.is_watertight,part['name']
 bb=exact_bounds(shape);bounds=[bb.xmin,bb.ymin,bb.zmin,bb.xmax,bb.ymax,bb.zmax]
 meshes.append({k:v for k,v in part.items() if k!='shape'}|dict(vertices=mesh.vertices.tolist(),triangles=mesh.faces.tolist(),bounds=bounds))
 cuts.append(dict(name=part['name'],xyz_mm=[bb.xlen,bb.ylen,bb.zlen],note=part['note']))
 obj=ET.SubElement(resources,'{'+ns+'}object',id=str(i),type='model',name=part['name']);m=ET.SubElement(obj,'{'+ns+'}mesh');verts=ET.SubElement(m,'{'+ns+'}vertices');tri=ET.SubElement(m,'{'+ns+'}triangles')
 for v in mesh.vertices:ET.SubElement(verts,'{'+ns+'}vertex',**dict(zip('xyz',[str(float(n)) for n in v])))
 for f in mesh.faces:ET.SubElement(tri,'{'+ns+'}triangle',**{f'v{k+1}':str(n) for k,n in enumerate(f)})
 ET.SubElement(build,'{'+ns+'}item',objectid=str(i))
compound=cq.Compound.makeCompound([a['shape'] for a in parts]);cq.exporters.export(compound,str(OUT/'cabinet.step'));cq.exporters.export(compound,str(OUT/'cabinet.stl'))
with zipfile.ZipFile(OUT/'cabinet.3mf','w',zipfile.ZIP_DEFLATED) as out:
 out.writestr('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>');out.writestr('_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>');out.writestr('3D/3dmodel.model',ET.tostring(root,encoding='utf-8',xml_declaration=True))
assert cq.importers.importStep(str(OUT/'cabinet.step')).val().isValid()
bb=exact_bounds(compound);assert all(abs(a-b)<1e-4 for a,b in zip([bb.xlen,bb.ylen,bb.zlen],[W,H,p['overall_depth']]))
v=dict(envelope_mm=[bb.xlen,bb.ylen,bb.zlen],part_count=len(parts),all_watertight=True,step_reimport_valid=True,intersections=collisions,tail_boards='vertical sides',tails_per_corner=3,slope='1:6',interior_pin_narrow_mm=pin,outside_half_pin_mm=old_pin/2,reveals_mm=R,door_mm=[dw,dh],drawers=drawers,cupboard_clear_width=DX-S,side_niche_clear_mm=[W-S-DX-S,H-S-p['right_niche_floor'],D-S],divider_setback_from_door_mm=p['divider_setback_from_door'],door_setback_from_case_mm=p['depth_step'],rail_setback_from_stiles_mm=p['depth_step'],panel_setback_from_rails_mm=p['depth_step'],case_depth_mm=D,pull_projection_beyond_case_mm=p['overall_depth']-D,flag_back_wall_fixed=True,mount_lift_samples_mm=mount_checks,upper_niche_clear_depth_mm=p['upper_niche_clear_depth'],upper_cupboard_backed=True,lower_cupboard_open=True,cupboard_shelf_usable_depth_mm=p['cupboard_shelf_usable_depth'],drawer_fit_clearance_mm=FIT,drawer_boards_equal_height=True,full_width_drawer_blade=True,center_divider_split=True,drawer_blade_remaining_web_mm=p['drawer_blade_remaining_web'],drawer_joinery='3 half-blind tails per corner, all 20 corners; 1:6; sides are tail boards',door_stop_lips=False,door_swing_sample_degrees=swing_samples,hardware='Two provisional brass butt hinges and mortised 1/4-inch hinge strip. Sampled CAD swing checked; actual hardware dimensions, screws, strip fixing, bullet catch, wall fasteners and physical fitting remain unspecified')
(OUT/'model-data.js').write_text('export const MODEL = '+json.dumps(dict(parameters=p,parts=meshes,validation=v,cuts=cuts),separators=(',',':'))+';\n');(OUT/'validation.json').write_text(json.dumps(v,indent=2));(OUT/'components.json').write_text(json.dumps(cuts,indent=2));(OUT/'parameters.json').write_text(json.dumps(p,indent=2));print(json.dumps(v,indent=2))

if args.eighths==4 and args.rail_eighths==12:
 (ROOT/"models/base.js").write_bytes((OUT/"model-data.js").read_bytes())
 (ROOT/"models/base-parameters.json").write_bytes((OUT/"parameters.json").read_bytes())
