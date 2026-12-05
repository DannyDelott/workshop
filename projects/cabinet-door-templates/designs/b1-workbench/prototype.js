import {createSchematic} from './schematic.js?v=1';
import {createOpeningView} from './openings.js?v=2';
import * as THREE from '../elliptical/assembly/revisions/r10/vendor/three.module.js';
import {OrbitControls} from '../elliptical/assembly/revisions/r10/vendor/OrbitControls.js';
import {wood} from './materials.js?panel=2';
import {MODEL as BASE} from './models/base.js?workbench=4';
import {createCutList} from './parts-list.js?workbench=6';
import {export3mf,download} from './export-3mf.js';
const PROFILES=Object.fromEntries(await Promise.all(Array.from({length:10},(_,i)=>i+9).map(async i=>[i,await(await fetch(`./models/rail-${String(i).padStart(2,'0')}.json?hinges=3`)).json()])));
const query=new URLSearchParams(location.search);
let panelFinish=['beech','maple'].includes(query.get('panel'))?query.get('panel'):'beech';
let currentRail=Math.max(9,Math.min(18,Math.round((Number(query.get('rail'))||1.5)*8))),currentRise=Math.max(0,Math.min(12,currentRail-3,Math.round((query.has('rise')?Number(query.get('rise'))||0:0.5)*8)));
function compose(){const d=PROFILES[currentRail][currentRise],parts=BASE.parts.map(p=>d.parts.find(x=>x.name===p.name)||p),cuts=BASE.cuts.map(p=>d.cuts.find(x=>x.name===p.name)||p);return {parts,cuts,panelFinish,parameters:{...d.parameters,...BASE.parameters,arch_rise:d.parameters.arch_rise,arch_radius:d.parameters.arch_radius,top_rail_min_height:d.parameters.top_rail_min_height,top_rail_shoulder_height:d.parameters.top_rail_shoulder_height,top_rail_wood_above_groove:d.parameters.top_rail_wood_above_groove},validation:d.validation};}
let MODEL=compose();
const W=457.2,H=685.8,D=MODEL.parameters.depth;
function setup(canvas,thumb=false){const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;const scene=new THREE.Scene();scene.background=new THREE.Color('#e9e6df');scene.add(new THREE.HemisphereLight(0xffffff,0xb9afa0,2));const key=new THREE.DirectionalLight(0xfff7e8,2.8);key.position.set(-400,1050,850);key.target.position.set(W/2,H/2,0);key.castShadow=true;Object.assign(key.shadow.camera,{left:-650,right:650,top:800,bottom:-800,near:1,far:2400});key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.45;scene.add(key,key.target);scene.add(new THREE.AmbientLight(0xffffff,.5));const wall=new THREE.Mesh(new THREE.PlaneGeometry(3500,3500),new THREE.MeshStandardMaterial({color:0xe4e0d6,roughness:1}));wall.position.set(W/2,H/2,-2);wall.receiveShadow=true;scene.add(wall);const camera=new THREE.PerspectiveCamera(33,1,1,6000);camera.position.set(W/2+660,H/2+360,1550);camera.lookAt(W/2,H/2,75);return{scene,camera,renderer,canvas,thumb};}
const $=id=>document.getElementById(id),main=setup($('view'));const controls=new OrbitControls(main.camera,main.canvas);controls.target.set(W/2,H/2,75);controls.enableDamping=true;controls.minDistance=160;controls.maxDistance=2600;controls.update();
const hingeLight=new THREE.PointLight(0xfff1d7,1.5,0,0);hingeLight.visible=false;main.scene.add(hingeLight);
const group=new THREE.Group(),meshes=[];main.scene.add(group);
MODEL.parts.forEach((p,i)=>{let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p.vertices.flat(),3));geo.setIndex(p.triangles.flat());geo=geo.toNonIndexed();geo.computeVertexNormals();const material=p.material==='brass'?new THREE.MeshStandardMaterial({color:0xbda25b,metalness:.72,roughness:.3}):wood(p.grain==='z'?'y':p.grain,i,p.material);material.side=THREE.FrontSide;if(p.material==='maple')material.userData.panelChoice.value=['beech','maple'].indexOf(panelFinish);if(p.grain==='z'){const shader=material.onBeforeCompile;material.onBeforeCompile=s=>{shader(s);s.vertexShader=s.vertexShader.replace('vTimberPos=position; vTimberNormal=normal;','vTimberPos=position.xzy; vTimberNormal=normal.xzy;');};material.customProgramCacheKey=()=>`wood-z-${i}`;}
 const m=new THREE.Mesh(geo,material);m.name=p.name;m.userData.part=p;m.castShadow=m.receiveShadow=true;group.add(m);meshes.push(m);
});
const contents=new THREE.Group();main.scene.add(contents);const bottleMat=new THREE.MeshStandardMaterial({color:0xa9b9ad,roughness:.6}),paperMat=new THREE.MeshStandardMaterial({color:0xf3f0e7,roughness:1}),capMat=new THREE.MeshStandardMaterial({color:0x535a52,roughness:.6});
function item(geo,mat){const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;contents.add(m);return m;}
function bottle(x,y,height=254,r=30){const z=80;item(new THREE.CylinderGeometry(r*.85,r,height-28,28).translate(x,y+(height-28)/2,z),bottleMat);item(new THREE.CylinderGeometry(r*.48,r*.48,28,24).translate(x,y+height-14,z),capMat);}
function roll(x,y){item(new THREE.CylinderGeometry(63.5,63.5,114.3,48).rotateX(Math.PI/2).translate(x,y+63.5,69.85),paperMat);item(new THREE.CylinderGeometry(18,18,1,32).rotateX(Math.PI/2).translate(x,y+63.5,127.5),capMat);}
function supply(x,y,w=65,drawerKey=null){const m=item(new THREE.BoxGeometry(w,31.75,76.2).translate(x+w/2,y+15.875,drawerKey?80:70),paperMat);m.userData.drawer=drawerKey||(x<285.75?'left':'right');}
// Spare rolls are entirely behind the maple door; open storage is for daily use.
for(const x of [85.725,219.075])for(const y of [133.35,260.35])roll(x,y);
bottle(75,419.1,241.3,30);bottle(163,419.1,215,28);bottle(243,419.1,185,24);
// Former lower open niche replaced by two drawers.
const towelMat=new THREE.MeshStandardMaterial({color:0xd2c7b5,roughness:1});
function towel(y){const s=new THREE.Shape(),w=108,h=28,r=5;s.moveTo(r,0);s.lineTo(w-r,0);s.quadraticCurveTo(w,0,w,r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(r,h);s.quadraticCurveTo(0,h,0,h-r);s.lineTo(0,r);s.quadraticCurveTo(0,0,r,0);item(new THREE.ExtrudeGeometry(s,{depth:92,bevelEnabled:false,curveSegments:8}).translate(317.475,y,28),towelMat);}
for(let i=0;i<3;i++)towel(MODEL.parameters.right_niche_floor+i*28);
const drawerFloor=MODEL.parameters.stock+MODEL.parameters.drawer_fit_clearance+9.525;
supply(50,drawerFloor,75);supply(150,drawerFloor,95);supply(328,drawerFloor,65);
supply(328,MODEL.parameters.right_middle_floor+MODEL.parameters.drawer_fit_clearance+9.525,65,'rightMiddle');
supply(328,MODEL.parameters.right_upper_floor+MODEL.parameters.drawer_fit_clearance+9.525,65,'rightUpper');
supply(328,MODEL.parameters.right_top_floor+MODEL.parameters.drawer_fit_clearance+9.525,65,'rightTop');
const catchMarker=new THREE.Group();main.scene.add(catchMarker);
const cp=MODEL.parameters,catchPoint=new THREE.Vector3(cp.partition_x-cp.reveal-cp.door_frame_width/2,cp.height-cp.stock-cp.reveal,cp.door_front_z-cp.stock/2);
const ring=new THREE.Mesh(new THREE.TorusGeometry(5,.65,8,32),new THREE.MeshBasicMaterial({color:0xd6b764}));ring.position.copy(catchPoint);ring.rotation.x=Math.PI/2;catchMarker.add(ring);
const leader=new THREE.Line(new THREE.BufferGeometry().setFromPoints([catchPoint,catchPoint.clone().add(new THREE.Vector3(0,38,0))]),new THREE.LineBasicMaterial({color:0x765922}));catchMarker.add(leader);
const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=64;const lc=labelCanvas.getContext('2d');lc.fillStyle='#f5f0e5';lc.fillRect(0,0,512,64);lc.fillStyle='#503d22';lc.font='24px sans-serif';lc.textAlign='center';lc.fillText('Bullet catch · location only',256,40);
const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(labelCanvas),depthTest:false,toneMapped:false}));label.position.copy(catchPoint).add(new THREE.Vector3(0,46,0));label.scale.set(150,18.75,1);catchMarker.add(label);
const wall=main.scene.children.find(o=>o.geometry?.type==='PlaneGeometry');let mode='perspective',selected=null,isolatedNames=null;
const panelMaterial=meshes.find(m=>m.userData.part.material==='maple').material;
const schematic=createSchematic({scene:main.scene,renderer:main.renderer,meshes,contents,wall});
function setAppearance(value){
 const enabled=value==='schematic';schematic.set(enabled);$('appearance').value=enabled?'schematic':'wood';
 document.querySelector('.viewer').classList.toggle('schematic',enabled);
 $('panelOptions').hidden=enabled;
 const u=new URL(location);if(enabled)u.searchParams.set('style','schematic');else u.searchParams.set('style','wood');history.replaceState({},'',u);
}
$('appearance').onchange=e=>setAppearance(e.target.value);
setAppearance(query.get('style')||'schematic');
const formats=new Intl.NumberFormat('en-US',{maximumFractionDigits:3});const inchNumber=n=>{const sign=n<0?'-':'',v=Math.abs(n),ticks=Math.round(v*64);if(Math.abs(v-ticks/64)>1e-6)return formats.format(n);const whole=Math.floor(ticks/64);let num=ticks%64,den=64;while(num&&num%2===0){num/=2;den/=2;}return sign+(whole?String(whole):num?'':'0')+(num?(whole?' ':'')+num+'/'+den:'');};
const openingView=createOpeningView({root:$('openingView'),model:MODEL,format:inchNumber});
function showOpenings(show){$('openingDimensions').checked=show;$('openingView').hidden=!show;document.querySelector('.viewer').classList.toggle('show-openings',show);const u=new URL(location);if(show)u.searchParams.set('openings','1');else u.searchParams.delete('openings');history.replaceState({},'',u);}
$('openingDimensions').onchange=e=>showOpenings(e.target.checked);
showOpenings(query.get('openings')==='1');
const cutlist=createCutList({root:$('cuts'),search:$('partSearch'),filter:$('partGroup'),count:$('partCount'),format:inchNumber,onSelect:name=>selectPart(name),onInspect:inspectParts});
function setPanelFinish(value){
 panelFinish=['beech','maple'].includes(value)?value:'beech';
 MODEL.panelFinish=panelFinish;$('panelFinish').value=panelFinish;
 panelMaterial.userData.panelChoice.value=['beech','maple'].indexOf(panelFinish);
 panelMaterial.color.setHex(panelFinish==='maple'?0xd8c4a3:0xac7136);
 cutlist.update(MODEL);
 const u=new URL(location);u.searchParams.set('panel',panelFinish);history.replaceState({},'',u);
}
$('panelFinish').onchange=e=>setPanelFinish(e.target.value);
setPanelFinish(panelFinish);
function selectPart(name,fromModel=false){
 if(selected)selected.material.emissive.setHex(0);
 selected=meshes.find(m=>m.name===name)||null;
 if(selected){selected.material.emissive.setHex(0x17381c);$('selected').textContent=selected.userData.part.material==='maple'?'Door panel':selected.name.replace('Shaped maple-door pull','Door pull');cutlist.select(name,fromModel);}
}
function inspectParts(names){
 showOpenings(false);
 isolatedNames=new Set(names);state();group.updateMatrixWorld(true);
 const bounds=new THREE.Box3();for(const m of meshes.filter(m=>isolatedNames.has(m.name)))bounds.union(new THREE.Box3().setFromObject(m));
 const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),radius=Math.max(size.length()/2,2);
 const direction=new THREE.Vector3(.8,.4,1).normalize();const distance=radius/Math.sin(main.camera.fov*Math.PI/360)*1.2;
 controls.enableDamping=false;controls.minDistance=2;controls.target.copy(center);main.camera.position.copy(center).addScaledVector(direction,distance);controls.update();controls.enableDamping=true;
 $('stamp').textContent='Isolated part';hingeLight.visible=true;hingeLight.position.copy(main.camera.position);
}
$('showAssembly').onclick=()=>view('perspective');
$('resetView').onclick=()=>{if(selected)selected.material.emissive.setHex(0);selected=null;$('selected').textContent='Select a part in the model or list';view('perspective');};
$('printCutlist').onclick=()=>window.print();
$('downloadCutlist').onclick=e=>{e.preventDefault();download(new Blob([cutlist.csv()],{type:'text/csv;charset=utf-8'}),'cabinet-cut-list.csv');};
function offset(p,t){const n=p.name;if(mode==='mounting')return p.group==='wallFlag'?[0,0,0]:[0,Math.min(1,t*2)*25.4,Math.max(0,t*2-1)*160];if(p.group==='wallFlag')return[0,0,-110*t];if(mode==='drawerJoinery'){if(p.group==='drawerFront')return[0,0,100*t];if(n.endsWith('left side'))return[-35*t,0,0];if(n.endsWith('right side'))return[35*t,0,0];if(n.endsWith('back'))return[0,0,-70*t];if(n.endsWith('bottom'))return[0,-45*t,0];return[0,0,0];}if(mode==='dados'){if(p.group==='hingeFixed')return[-70*t,0,0];if(n==='Left tail board')return[-100*t,0,0];if(n==='Right tail board')return[100*t,0,0];if(n==='Top pin board')return[0,90*t,0];if(n==='Bottom pin board')return[0,-90*t,0];if(/shelf|drawer blade/.test(n))return[0,0,450*t];if(n==='Upper center divider')return[0,65*t,0];if(n==='Lower drawer divider')return[0,-45*t,0];return[0,0,0];}if(p.group==='hingeFixed')return[-70*t,0,0];if(n==='Left tail board')return[-100*t,0,0];if(n==='Right tail board')return[100*t,0,0];if(n==='Top pin board')return[0,110*t,0];if(n==='Bottom pin board')return[0,-110*t,0];if(p.group==='front')return[0,0,110*t];if(p.group==='drawerFront')return[0,0,110*t];if(p.group==='drawer')return[0,-25*t,55*t];if(p.group==='cleat')return[0,0,-65*t];if(p.group==='tray')return[0,0,85*t];return[0,0,0];}
function state(){
 const e=Number($('explode').value)/100,parked=!!isolatedNames||e>0||['dados','joinery','drawerJoinery','storage','mounting'].includes(mode)||$('cutaway').checked;
 const angle=parked?0:Number($('doorAngle').value),left=parked?0:Number($('leftDrawer').value),right=parked?0:Number($('rightDrawer').value),rightMiddle=parked?0:Number($('rightMiddle').value),rightUpper=parked?0:Number($('rightUpper').value),rightTop=parked?0:Number($('rightTop').value);
 const travel={left,right,rightMiddle,rightUpper,rightTop};
 const pivot=new THREE.Vector3(MODEL.parameters.hinge_axis_x,0,MODEL.parameters.hinge_axis_z),rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-angle*Math.PI/180);
 for(const m of meshes){const p=m.userData.part;m.quaternion.identity();m.position.set(...offset(p,e));
  if(p.group==='front'&&!parked){m.quaternion.copy(rotation);m.position.copy(pivot).sub(pivot.clone().applyQuaternion(rotation));}
  if(['drawer','drawerFront'].includes(p.group)&&!parked)m.position.z+=p.name.startsWith('Left')?left:p.name.startsWith('Right middle')?rightMiddle:p.name.startsWith('Right upper')?rightUpper:p.name.startsWith('Right top')?rightTop:right;
  m.visible=(p.group==='wallFlag'&&$('hideCubbyBack').checked)?false:mode==='drawerJoinery'?['drawer','drawerFront'].includes(p.group):mode==='dados'?['case','wallFlag','cleat','hingeFixed'].includes(p.group):mode==='joinery'?/tail board|pin board/.test(p.name):!($('cutaway').checked&&(p.group==='front'||p.group==='drawerFront'));
 }
 if(isolatedNames)for(const m of meshes)m.visible=isolatedNames.has(m.name);
 $('showAssembly').hidden=!isolatedNames;
 catchMarker.visible=$('catchLocation').checked&&!parked;catchMarker.quaternion.copy(rotation);catchMarker.position.copy(pivot).sub(pivot.clone().applyQuaternion(rotation));
 for(const m of contents.children)m.position.z=travel[m.userData.drawer]||0;
 contents.visible=!isolatedNames&&$('contents').checked&&!['joinery','dados','drawerJoinery','mounting','hinges'].includes(mode)&&e===0;wall.visible=!isolatedNames&&!['back','joinery','dados','drawerJoinery','mounting','hinges'].includes(mode)&&e===0;$('measure').hidden=!$('dimensions').checked;
 $('doorAngleValue').textContent=angle+'°';$('leftDrawerValue').textContent=left?inchNumber(left/25.4)+'″':'Closed';$('rightDrawerValue').textContent=right?inchNumber(right/25.4)+'″':'Closed';$('rightMiddleValue').textContent=rightMiddle?inchNumber(rightMiddle/25.4)+'″':'Closed';$('rightUpperValue').textContent=rightUpper?inchNumber(rightUpper/25.4)+'″':'Closed';$('rightTopValue').textContent=rightTop?inchNumber(rightTop/25.4)+'″':'Closed';
 for(const id of ['doorAngle','leftDrawer','rightDrawer','rightMiddle','rightUpper','rightTop']){$(id).disabled=parked;$(id).setAttribute('aria-valuetext',$(id+'Value').textContent);}
 const u=new URL(location);u.searchParams.set('door',$('doorAngle').value);u.searchParams.set('left',$('leftDrawer').value);u.searchParams.set('right',$('rightDrawer').value);u.searchParams.set('rightMiddle',$('rightMiddle').value);u.searchParams.set('rightUpper',$('rightUpper').value);u.searchParams.set('rightTop',$('rightTop').value);history.replaceState({},'',u);
}
for(const [id,key,max] of [['doorAngle','door',110],['leftDrawer','left',76.2],['rightDrawer','right',76.2],['rightMiddle','rightMiddle',76.2],['rightUpper','rightUpper',76.2],['rightTop','rightTop',76.2]]){$(id).value=Math.max(0,Math.min(max,Number(query.get(key))||0));$(id).oninput=state;}
$('openCabinet').onclick=()=>{view('perspective');$('doorAngle').value=100;$('leftDrawer').value=50.8;$('rightDrawer').value=50.8;$('rightMiddle').value=50.8;$('rightUpper').value=50.8;$('rightTop').value=50.8;state();};
$('closeCabinet').onclick=()=>{for(const id of ['doorAngle','leftDrawer','rightDrawer','rightMiddle','rightUpper','rightTop'])$(id).value=0;state();};
function view(next){showOpenings(false);isolatedNames=null;controls.minDistance=160;mode=next;controls.enableDamping=false;controls.update();controls.target.set(W/2,H/2,75);main.camera.position.set(W/2+(mode==='perspective'||mode==='storage'?660:0),H/2+(mode==='perspective'||mode==='storage'?360:0),mode==='back'?-1500:1550);
 if(mode==='hinges'){controls.target.set(MODEL.parameters.hinge_axis_x,602,MODEL.parameters.hinge_axis_z);main.camera.position.set(140,602,35);$('explode').value=0;$('cutaway').checked=false;$('doorAngle').value=65;}else if(mode==='joinery'||mode==='dados'){controls.target.set(W/2,H/2,D/2);main.camera.position.set(W/2+760,H/2+560,1570);$('explode').value=45;}
 else if(mode==='mounting'){controls.target.set(W/2,H/2,70);main.camera.position.set(W/2-700,H/2+300,-1300);$('explode').value=75;}else if(mode==='drawerJoinery'){controls.target.set(W/2,220,85);main.camera.position.set(W/2+650,500,1200);$('explode').value=65;}else $('explode').value=0;
 if(mode==='storage')$('cutaway').checked=true;else if(mode==='perspective'||mode==='front')$('cutaway').checked=false;
 hingeLight.visible=mode==='hinges';hingeLight.position.copy(main.camera.position);controls.update();controls.enableDamping=true;$('viewMode').value=mode;$('stamp').textContent=mode==='hinges'?'¼″ strip · two brass butt hinges · provisional hardware':mode==='mounting'?'Wall-fixed upper back · lift cabinet 1″ then pull forward':mode==='drawerJoinery'?'3 half-blind tails per corner · all twenty corners':mode==='dados'?'Stopped shelf dados and divider-end housings':mode==='joinery'?'Three tails per corner · vertical tail boards · 1:6':mode==='storage'?'Fronts removed · direct-access cupboard':'Assembled cabinet';state();const u=new URL(location);u.searchParams.set('view',mode);history.replaceState({},'',u);}
$('viewMode').onchange=e=>view(e.target.value);for(const n of ['cutaway','contents','dimensions','catchLocation','hideCubbyBack'])$(n).onchange=state;$('explode').oninput=state;
let down=null;main.canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);main.canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const rect=main.canvas.getBoundingClientRect(),pointer=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),ray=new THREE.Raycaster();ray.setFromCamera(pointer,main.camera);const hit=ray.intersectObjects(meshes.filter(m=>m.visible))[0];if(hit)selectPart(hit.object.name,true);});
function resize(){const w=main.canvas.clientWidth,h=main.canvas.clientHeight;main.renderer.setSize(w,h,false);main.camera.aspect=w/h;main.camera.updateProjectionMatrix();}window.addEventListener('resize',resize);new ResizeObserver(resize).observe(main.canvas.parentElement);function draw(){requestAnimationFrame(draw);controls.update();main.renderer.render(main.scene,main.camera);}resize();const initial=new URLSearchParams(location.search).get('view');view(['front','perspective','back','joinery','storage','dados','drawerJoinery','mounting','hinges'].includes(initial)?initial:'front');draw();showOpenings(query.get('openings')==='1');window.cabinetStudy={main,controls,get MODEL(){return MODEL},meshes,contents,view,state,selectPart,inspectParts,setArch:chooseArch,setRail:chooseRail};


function inches(n){const whole=Math.floor(n/8),fraction=['','⅛','¼','⅜','½','⅝','¾','⅞'][n%8];return (whole?String(whole):fraction?'':'0')+fraction+'″';}
function updateArchUI(){
 $('archRise').max=Math.min(12,currentRail-3);$('archRise').value=currentRise;$('riseValue').textContent=inches(currentRise);
 $('railWidth').min=Math.max(9,currentRise+3);$('railWidth').value=currentRail;$('railValue').textContent=inches(currentRail);
 $('archRise').setAttribute('aria-valuetext',inches(currentRise)+' arch rise');$('railWidth').setAttribute('aria-valuetext',inches(currentRail)+' rail width at ends');
 const crown=currentRail-currentRise;
 $('arch-joinery').textContent=`Crown ${inches(crown)} · wood above groove ${inches(crown-2)}${crown<4?' · thin crown':''}`;
 cutlist.update(MODEL);
 const u=new URL(location);u.searchParams.set('rise',String(currentRise/8));u.searchParams.set('rail',String(currentRail/8));history.replaceState({},'',u);
}

function choosePair(rise,rail){currentRail=Math.max(9,Math.min(18,rail));currentRise=Math.max(0,Math.min(12,currentRail-3,rise));MODEL=compose();

 MODEL.parts.forEach((p,i)=>{const m=meshes[i];if(m.userData.part===p)return;let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p.vertices.flat(),3));geo.setIndex(p.triangles.flat());geo=geo.toNonIndexed();geo.computeVertexNormals();m.geometry.dispose();m.geometry=geo;schematic.refresh(m);m.name=p.name;m.userData.part=p;});
 if(mode==='joinery'||mode==='storage'||mode==='dados'||mode==='drawerJoinery'||mode==='mounting')view('front');$('cutaway').checked=false;updateArchUI();state();}
function chooseArch(rise){choosePair(rise,currentRail);}
function chooseRail(rail){choosePair(currentRise,Math.max(currentRise+3,rail));}
$('archRise').oninput=e=>chooseArch(Number(e.target.value));$('railWidth').oninput=e=>chooseRail(Number(e.target.value));
$('download3mf').onclick=e=>{e.preventDefault();export3mf(MODEL,`cabinet-arch-${currentRise}-rail-${currentRail}.3mf`);};
const unitlessParameters=new Set(['tail_count','dovetail_slope','full_pin_scale','drawer_tails_per_corner','drawer_dovetail_slope']);
function settingsInInches(){return Object.fromEntries(Object.entries(MODEL.parameters).map(([k,v])=>[k,typeof v==='number'&&!unitlessParameters.has(k)?Number((v/25.4).toFixed(6)):v]));}
$('downloadSettings').onclick=e=>{e.preventDefault();download(new Blob([JSON.stringify({arch_eighths:currentRise,rail_eighths:currentRail,dimension_units:'inches',parameters:settingsInInches(),preview:{appearance:$('appearance').value,panel:panelFinish,door_degrees:Number($('doorAngle').value),left_drawer_inches:Number($('leftDrawer').value)/25.4,right_drawer_inches:Number($('rightDrawer').value)/25.4,right_middle_drawer_inches:Number($('rightMiddle').value)/25.4,right_upper_drawer_inches:Number($('rightUpper').value)/25.4,right_top_drawer_inches:Number($('rightTop').value)/25.4}},null,2)],{type:'application/json'}),'cabinet-settings.json');};updateArchUI();
