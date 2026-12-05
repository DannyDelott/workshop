import * as THREE from '../elliptical/assembly/revisions/r10/vendor/three.module.js';
const panelFigure='quilted';
const loader=new THREE.TextureLoader();
const quiltTexture=loader.load('../elliptical/assembly/revisions/r10/textures/quilted-maple-reference.png');
const beechTexture=loader.load('../elliptical/assembly/revisions/r10/textures/beech-board-scan.png');
for(const t of [quiltTexture,beechTexture]){t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=8;}
export function wood(axis,index=0,species='wood'){
 const mat=new THREE.MeshStandardMaterial({color:0xac7136,roughness:.48,metalness:0,side:THREE.DoubleSide});
 const panelChoice={value:0};mat.userData.panelChoice=panelChoice;
 mat.onBeforeCompile=s=>{s.uniforms.beechMap={value:beechTexture};s.uniforms.quiltMap={value:quiltTexture};s.uniforms.useQuilt={value:species==='maple'&&panelFigure==='quilted'?1:0};s.uniforms.grainAxis={value:axis==='x'?0:1};s.uniforms.grainSeed={value:species==='maple'?31:index*13.8};s.uniforms.panelChoice=panelChoice;s.uniforms.timberMaple={value:species==='maple'?1:0};s.uniforms.timberBeech={value:species==='wood'?1:0};
 s.vertexShader='varying vec3 vTimberPos; varying vec3 vTimberNormal;\n'+s.vertexShader;
 s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTimberPos=position; vTimberNormal=normal;');
 s.fragmentShader=`varying vec3 vTimberPos; varying vec3 vTimberNormal;
 uniform sampler2D beechMap; uniform sampler2D quiltMap; uniform float useQuilt; uniform float grainAxis; uniform float grainSeed; uniform float timberBeech; uniform float timberMaple; uniform float panelChoice;
 float timberHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float timberNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(timberHash(i),timberHash(i+vec2(1,0)),f.x),mix(timberHash(i+vec2(0,1)),timberHash(i+vec2(1,1)),f.x),f.y);}
 `+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float isMaple=timberMaple*step(1.5,panelChoice);
 float isBeech=max(timberBeech,timberMaple*(1.0-step(1.5,panelChoice)));
 vec3 a=abs(vTimberNormal); float across=grainAxis<0.5?vTimberPos.y:vTimberPos.x;
 float along=grainAxis<0.5?vTimberPos.x:vTimberPos.y;
 if(a.x>0.7 && grainAxis>0.5) across=vTimberPos.z;
 if(a.y>0.7 && grainAxis<0.5) across=vTimberPos.z;
 // Multiscale, stretched noise avoids the previous regular woven pattern.
 float slow=timberNoise(vec2(across*.07+grainSeed,along*.008));
 float drift=(slow-.5)*2.8+.16*sin(along*.025+grainSeed);
 float broad=timberNoise(vec2((across+drift)*.18+grainSeed,along*.016));
 float fiber=timberNoise(vec2((across+drift)*2.3+grainSeed,along*.22));
 float lines=(broad-.5)*.23+(fiber-.5)*.12;
 float ringPhase=(across+drift)*2.0+grainSeed;
 lines+=sin(ringPhase)*.035*(1.0-smoothstep(.5,2.0,fwidth(ringPhase)));
 vec2 rayUV=vec2(across*.38+grainSeed,along*1.2);
 float fleck=smoothstep(.65,.86,timberNoise(rayUV))*isBeech;
 fleck*=1.0-smoothstep(.7,2.0,max(fwidth(rayUV.x),fwidth(rayUV.y)));
 // Cut ends are perpendicular to the board's longitudinal grain. Keep the
 // pattern in board coordinates so it follows each member when exploded/opened.
 float endness=smoothstep(.75,.96,grainAxis<.5?a.x:a.y);
 vec2 crossSection=vec2(grainAxis<.5?vTimberPos.y:vTimberPos.x,vTimberPos.z);
 vec2 ringCenter=vec2(-90.0-grainSeed*.7,-170.0-grainSeed*.3);
 vec2 radial=crossSection-ringCenter;
 float radius=length(radial);
 float rings=radius*2.65+.18*sin(atan(radial.y,radial.x)*12.0+grainSeed);
 float ringAA=1.0-smoothstep(.45,1.8,fwidth(rings));
 float latewood=pow(.5+.5*sin(rings),8.0)*ringAA;
 vec2 poreCell=crossSection*2.5;
 float poreHash=fract(sin(dot(floor(poreCell),vec2(127.1,311.7)))*43758.5453);
 vec2 poreUV=fract(poreCell)-.5;
 poreUV-=vec2(poreHash-.5,timberHash(floor(poreCell)+12.8)-.5)*.5;
 float pores=(1.0-smoothstep(.07,.19,length(poreUV)))*step(.32,poreHash);
 pores*=1.0-smoothstep(.3,1.0,max(fwidth(poreCell.x),fwidth(poreCell.y)));
 float rayPhase=atan(radial.y,radial.x)*radius*.95;
 float rays=pow(.5+.5*sin(rayPhase),18.0)*(1.0-smoothstep(.4,1.6,fwidth(rayPhase)));
 float endTone=.88-.12*latewood-.06*pores+.045*rays;
 // Curly maple has transverse figure over longitudinal grain, not stripes
 // running down the board. Shared coordinates keep the figure quiet at seams.
 float curlPhase=along*.53+.8*sin(across*.035)+3.5*timberNoise(vec2(across*.045,along*.035));
 float curl=sin(curlPhase)*(.075+.035*timberNoise(vec2(across*.022,along*.013)));
 float mapleTone=1.0+curl+(fiber-.5)*.065+(broad-.5)*.055;
 diffuseColor.rgb*=mix(mix(1.0+lines-.18*fleck,mapleTone,isMaple),endTone,endness);
 // Photograph on the broad faces only; original aspect ratio retained.
 // 350 mm sample width is an illustrative figure scale, not measured stock.
 vec2 quiltUV=vec2((vTimberPos.x-57.15)/350.0,vTimberPos.y/(350.0*5567.0/595.0)+.18);
 vec3 quiltColor=texture2D(quiltMap,quiltUV).rgb;
 diffuseColor.rgb=mix(diffuseColor.rgb,quiltColor*.76,useQuilt*isMaple*smoothstep(.7,.98,a.z));
 // Ray-flecked left strip (2–38% width) of the supplied full-board scan.
 // Its color is matched to the supplied finished sample in linear RGB.
 // Mirrored strip sampling preserves fine grain scale across wider members.
 // Keep the procedural end-grain anatomy on the actual cut ends.
 float strip=1.0-abs(mod(across/75.0+grainSeed*.037,2.0)-1.0);
 vec2 beechUV=vec2(.02+.36*strip,along/764.54+grainSeed*.009);
 vec3 beechColor=texture2D(beechMap,beechUV).rgb*vec3(.73244324,.46000360,.10876189);
 diffuseColor.rgb=mix(diffuseColor.rgb,beechColor*.76,isBeech*(1.0-endness));
 // Flush marquetry study: one 3 by 3/4 inch tapered leaf, on the front only.
 // Object coordinates keep the accent attached during opening and explosion.
 vec2 leaf=vTimberPos.xy-vec2(196.85,320.675);
 leaf=mat2(.978148,-.207912,.207912,.978148)*leaf;
 float t=clamp(leaf.y/76.2+.5,0.0,1.0);
 float leafWidth=9.525*pow(max(0.0,sin(t*3.14159265)),.85);
 float leafEdge=max(abs(leaf.x+3.0*sin(t*3.14159265))-leafWidth,abs(leaf.y)-38.1);
 float aa=max(fwidth(leafEdge),.08);
 float mask=(1.0-smoothstep(-aa,aa,leafEdge))*step(.8,vTimberNormal.z);
 mask*=timberMaple*step(.5,panelChoice)*(1.0-step(1.5,panelChoice));
 vec3 curlyMaple=vec3(.687,.552,.366)*mapleTone;
 diffuseColor.rgb=mix(diffuseColor.rgb,curlyMaple,mask);
 `);};mat.customProgramCacheKey=()=>`timber-${species}-${axis}-${index}-${panelFigure}`;return mat;
}
export function tigerEye(){
 const mat=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.42,metalness:.05,clearcoat:.12,clearcoatRoughness:.3});
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vStonePos;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStonePos=position;');
  s.fragmentShader='varying vec3 vStonePos;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float u=vStonePos.x+vStonePos.y*.26;
   float wave=u*.5+1.8*sin(vStonePos.y*.11)+.5*sin(vStonePos.y*.31);
   float band=.5+.5*sin(wave);
   vec3 amber=mix(vec3(.018,.005,.001),vec3(.30,.105,.012),smoothstep(.15,.8,band));
   float silk=pow(.5+.5*sin(wave*6.0+sin(vStonePos.y*.7)),8.0);
   amber=mix(amber,vec3(.48,.24,.035),silk*.32);
   diffuseColor.rgb*=amber;
  `);
 };mat.customProgramCacheKey=()=> 'tiger-eye-cabochon';return mat;
}
