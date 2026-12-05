import * as THREE from '../elliptical/assembly/revisions/r10/vendor/three.module.js';

// Keep original materials intact; edge children inherit part motion and visibility.
export function createSchematic({scene,renderer,meshes,contents,wall}) {
  let enabled=false;
  const originals=new Map(),faces=new Map(),edges=new Map();
  const background=scene.background.clone(),wallMaterial=wall.material;
  const paper=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const ink=new THREE.LineBasicMaterial({color:0x333333,toneMapped:false});
  for(const mesh of [...meshes,...contents.children]) {
    originals.set(mesh,mesh.material);
    faces.set(mesh,new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
  }
  function refresh(mesh) {
    const old=edges.get(mesh);
    if(old){mesh.remove(old);old.geometry.dispose();}
    const lines=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,25),ink);
    lines.visible=enabled;
    lines.raycast=()=>{};
    mesh.add(lines);edges.set(mesh,lines);
  }
  function set(value) {
    enabled=value;
    for(const [mesh,original] of originals) {
      const active=mesh.material;
      mesh.material=enabled?faces.get(mesh):original;
      mesh.material.emissive.copy(active.emissive);
      if(enabled&&!edges.has(mesh))refresh(mesh);
      if(edges.has(mesh))edges.get(mesh).visible=enabled;
    }
    scene.background=enabled?new THREE.Color(0xffffff):background;
    wall.material=enabled?paper:wallMaterial;
    renderer.shadowMap.enabled=!enabled;
  }
  return {set,refresh:mesh=>{if(edges.has(mesh))refresh(mesh);}};
}
