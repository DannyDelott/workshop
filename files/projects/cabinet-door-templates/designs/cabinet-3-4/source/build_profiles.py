from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import json, trimesh
from door import make_door, exact_bounds
ROOT=Path(__file__).resolve().parents[1]
def build(rail):
 results={}
 for arch in range(min(12,rail-3)+1):
  parts,p=make_door(round(arch*3.175,3),round(rail*3.175,3));meshes=[];cuts=[]
  for i,a in enumerate(parts):
   for b in parts[i+1:]:assert a['shape'].intersect(b['shape']).Volume()<1e-4,(arch,rail,a['name'],b['name'])
   vs,fs=a['shape'].tessellate(.06,.08);m=trimesh.Trimesh([[v.x,v.y,v.z] for v in vs],fs,process=True);m.fix_normals();assert m.is_watertight
   bb=exact_bounds(a['shape']);bounds=[bb.xmin,bb.ymin,bb.zmin,bb.xmax,bb.ymax,bb.zmax]
   meshes.append({k:v for k,v in a.items() if k!='shape'}|dict(vertices=m.vertices.tolist(),triangles=m.faces.tolist(),bounds=bounds))
   cuts.append(dict(name=a['name'],xyz_mm=[bb.xlen,bb.ylen,bb.zlen],note=a['note']))
  results[str(arch)]=dict(parts=meshes,cuts=cuts,parameters=p,validation=dict(door_solids_valid=True,door_meshes_watertight=True,door_intersections=[]))
 (ROOT/'models'/f'rail-{rail:02d}.json').write_text(json.dumps(results,separators=(',',':')))
 print(f'Rail {rail}/8: {len(results)} checked profiles',flush=True)
if __name__=='__main__':
 with ProcessPoolExecutor(max_workers=2) as pool:list(pool.map(build,range(9,19)))
