import {freezeLocal} from './render-budget232.js?v=2.37';
// Floor material and guide geometry are imported unchanged from V2.26.
import {stationBatch as floorBatch,stationFloor,floorGuides} from './station-interior226.js';
import {issBatch as stationBatch,issWall as rackWall,issLiner as stationLiner,issCeiling as cabinCeiling} from './iss-interior232.js';
import {pressureHatch,CLEAR_CENTER} from './iss-pressure237.js';
import {anchoredBench,ruggedMonitor,compartmentBulkhead,pressureDoor,createECLSSConsole} from './moon-console232.js?v=2.37';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
// Shared pressure-habitat architecture, furniture, real doors and planetary movement.
// One unit = metre. The shell is a set of actual wall/roof panels, not a solid cylinder.
import {THREE,box,EYE,WALK_SPEED} from './engine.js?v=5.25';
import {panel} from './astro-room.js?v=1.68';
import {roundWindowWall} from './moon-base.js?v=1.68';
import {lunarAirlockState} from './moon-airlock.js?v=1.48';
import {buildDoorButton,buildPressureLever} from './moon-airlock-hardware.js?v=1.99';
import {createMoonPCScreen} from './moon-pc-screen236.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI;
export const BASE=Object.freeze({front:20,back:34,airlock:16,floor:.36,half:9.45,mid:3.15,exit:35.7});
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.72,...extra});
function canvasTex(w,h,paint,linear=false){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace;return t;}
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
function coatedTexture(mars){return canvasTex(512,512,(c,w,h)=>{const r=rng(31);c.fillStyle=mars?'#c9b7a3':'#dddeda';c.fillRect(0,0,w,h);
 for(let i=0;i<17000;i++){const a=r(),b=r();c.fillStyle=a>.5?'rgba(255,255,255,.10)':'rgba(55,43,32,.10)';c.fillRect(r()*w,r()*h,1+b*3,1+b*3);}
 for(let y=0;y<h;y+=128){c.fillStyle='#8b8d8b';c.fillRect(0,y,w,1);c.fillStyle='#f2f1e9';c.fillRect(0,y+2,w,2);}
 if(mars)for(let i=0;i<100;i++){let x=r()*w,y=r()*h,rad=5+r()*55;const g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,'rgba(148,85,43,.14)');g.addColorStop(1,'rgba(148,85,43,0)');c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2);}
 });}
function floorTexture(){return canvasTex(512,512,(c,w,h)=>{const r=rng(17);c.fillStyle='#414d55';c.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=128){for(let x=0;x<w;x+=128){c.fillStyle='#263339';c.fillRect(x,y,128,3);c.fillRect(x,y,3,128);for(const a of [9,119])for(const b of [9,119]){c.fillStyle='#aab8bc';c.beginPath();c.arc(x+a,y+b,2,0,2*PI);c.fill();}}}
 for(let i=0;i<18000;i++){c.fillStyle=i%2?'rgba(255,255,255,.045)':'rgba(0,0,0,.07)';c.fillRect(r()*w,r()*h,1,1);}
 });}
function solarTexture(){return canvasTex(512,512,(c,w,h)=>{c.fillStyle='#151d32';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=64)for(let x=0;x<w;x+=64){const g=c.createLinearGradient(x,y,x+64,y+64);g.addColorStop(0,'#293e68');g.addColorStop(.6,'#101d38');g.addColorStop(1,'#344575');c.fillStyle=g;c.fillRect(x+2,y+2,60,60);c.strokeStyle='#8493ae';c.lineWidth=.5;for(let i=8;i<64;i+=8){c.beginPath();c.moveTo(x+i,y+2);c.lineTo(x+i,y+62);c.stroke();}}});}
function monitorTexture(title,lines,seed=38){return canvasTex(768,432,(c,w,h)=>{const r=rng(seed);c.fillStyle='#091a24';c.fillRect(0,0,w,h);c.fillStyle='#53d6dd';c.font='bold 30px monospace';c.fillText(title,28,45);
 c.strokeStyle='#284952';c.strokeRect(18,60,w-36,h-80);for(let x=22;x<w;x+=42){c.beginPath();c.moveTo(x,65);c.lineTo(x,h-22);c.stroke();}for(let y=75;y<h;y+=37){c.beginPath();c.moveTo(20,y);c.lineTo(w-20,y);c.stroke();}
 c.strokeStyle='#b0dfc8';c.lineWidth=3;c.beginPath();for(let i=0;i<70;i++){let x=26+i*10,y=280+Math.sin(i*.16)*27+r()*32;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 c.font='22px monospace';lines.forEach((v,i)=>{c.fillStyle=i===0?'#98e9ac':'#c4e2e6';c.fillText(v,35,100+i*38);});c.fillStyle='#91aeb8';c.font='16px monospace';c.fillText('SIMULATION · LERNMODELL',35,h-32);});}
function screen(title,lines,w=.8,h=.48){const t=monitorTexture(title,lines),geometry=new THREE.PlaneGeometry(w,h,24,1);const attr=geometry.attributes.position;for(let i=0;i<attr.count;i++)attr.setZ(i,.045*(attr.getX(i)/(w*.5))**2);geometry.computeVertexNormals();return new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.8,roughness:.45,side:THREE.DoubleSide}));}
function cylinder(r,h,m,x,y,z,r2=r){const q=new THREE.Mesh(new THREE.CylinderGeometry(r2,r,h,24),m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;return q;}
function beam(root,a,b,r,m){const av=V(...a),bv=V(...b),d=bv.clone().sub(av),q=cylinder(r,d.length(),m,0,0,0);q.position.copy(av).lerp(bv,.5);q.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());root.add(q);return q;}
function torus(root,r,t,m,x,y,z){const q=new THREE.Mesh(new THREE.TorusGeometry(r,t,10,48),m);q.position.set(x,y,z);q.castShadow=true;root.add(q);return q;}
function plaque(root,w,h,text,x,y,z,yaw=0){const p=panel(w,h,text);p.mesh.position.set(x,y,z);p.mesh.rotation.y=yaw;root.add(p.mesh);return p;}
function furniture(engine,root,o){root.add(o);o.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(o);engine.furniture.push(b);engine.furnitureParts.push(...engine.meshBounds(o));return o;}
function rectBox(engine,root,w,h,d,m,x,y,z,collide=false){const q=box(w,h,d,m,x,y,z);root.add(q);if(collide){q.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(q));}return q;}
const blockedDoor=(door)=>door.open<.92;
export function airlockState(){
 const doors=[{open:0,target:0},{open:0,target:0}];let pending=-1;
 return {doors,request(i){if(i!==0&&i!==1)return;const a=doors[i],b=doors[1-i];if(a.target===1){a.target=0;pending=-1;}else if(b.open>.001||b.target===1){b.target=0;pending=i;}else{a.target=1;pending=-1;}},
 update(dt,occupied=()=>false){for(let i=0;i<2;i++){const d=doors[i];if(d.target<d.open&&occupied(i))continue;d.open+=Math.sign(d.target-d.open)*Math.min(Math.abs(d.target-d.open),dt*.85);}
 if(pending>=0&&doors[1-pending].open<.001){doors[pending].target=1;pending=-1;}},
 get pending(){return pending;}};
}
export function buildHabitat(engine,world,{kind,notice,deposit,exitTask,moonMission=null,textureManager}){
 const mars=kind==='mars',root=new THREE.Group();root.name=mars?'Marsbasis':'Mondbasis';world.root.add(root);
 const B=BASE,F=B.floor,steel=mat(0x7c8b95,{metalness:.65,roughness:.43}),dark=mat(0x26333c,{metalness:.35}),foam=mat(0xe1e5e3,{roughness:.92}),shell=mat(0xffffff,{map:coatedTexture(mars),metalness:.12,roughness:.8}),gold=mat(0xc6a055,{metalness:.73,roughness:.37}),floorMap=floorTexture(),floor=mat(0xffffff,{map:floorMap,roughness:.85}),blue=mat(0x6c92ab,{metalness:.35}),glass=new THREE.MeshStandardMaterial({color:0x83b3ca,metalness:.05,roughness:.1,transparent:true,opacity:.075,side:THREE.DoubleSide,depthWrite:false}),em=mat(0xeefaff,{emissive:0xc9e8ff,emissiveIntensity:2.3}),warm=mat(0xf3d5a0,{emissive:0xffb76a,emissiveIntensity:1.6});
 floorMap.wrapS=floorMap.wrapT=THREE.RepeatWrapping;floorMap.repeat.set(3,7);const newFloor=moonMission?stationFloor():null;
 // Outer thermal skins are weathered; the interior faces of the same panels stay clean.
 const interiorLights=[];
 if(moonMission){
  const hemi=new THREE.HemisphereLight(0xdce6f5,0x3a404a,1.1);
  const fill=new THREE.DirectionalLight(0xf0f6ff,2.35);
  hemi.name='Mondbasis · Streulicht';fill.name='Mondbasis · Arbeitslicht';
  fill.position.set(-5,7,24);fill.target.position.set(1,0,29);
  hemi.castShadow=fill.castShadow=false;hemi.visible=fill.visible=false;
  world.root.add(hemi,fill,fill.target);interiorLights.push(hemi,fill);
  em.emissiveIntensity=warm.emissiveIntensity=1.5;
 }
 // Tag only exterior structural geometry for the level-local regolith bounce.
 // Shared material arrays (inner/outer wall faces) retain their inner finish.
 const exterior=(o,mark=true)=>{if(!mars)o.userData.lunarExterior=mark;return o;};
 const outerSince=i=>{if(!mars)root.children.slice(i).forEach(o=>exterior(o));};
 const wall=(x,z,w,d,h=2.45,y=F+h/2)=>{
  const face=[foam,foam,foam,foam,foam,foam];
  if(x>9.2||x>1.15&&x<1.5&&z<20)face[0]=shell;
  if(x< -9.2||x< -1.15&&x> -1.5&&z<20)face[1]=shell;
  if(z<=20.01&&d<.3)face[5]=shell;
  if(z>=33.99&&d<.3)face[4]=shell;
  const mesh=rectBox(engine,root,w,h,d,face,x,y,z,true);
  const faces=face.map((m,i)=>m===shell?i:-1).filter(i=>i>=0);
  mesh.userData.zoneCommon=true;mesh.userData.hullShadow=faces.length>0;
  if(faces.length)exterior(mesh,faces);
  return mesh;
 };
 const details=(x,z,w,d,h,y,m=steel)=>rectBox(engine,root,w,h,d,m,x,y,z,false);
 const floorSlab=(cx,z,w,d)=>{const slab=details(cx,z,w,d,.32,F-.16,newFloor??floor);slab.userData.zoneCommon=true;slab.userData.floorShadow=true;details(cx,z,w+.12,d+.12,.09,F-.348,dark).userData.zoneCommon=true;};
 // Window openings cut into wall geometry; glass is a separate collision plane.
 function endWall(cx,z,w,opening=false,window=true){
  if(opening){const side=(w-2.4)/2;for(const s of [-1,1])endWall(cx+s*(1.2+side/2),z,side,false,window&&(mars||s<0));wall(cx,z,2.4,.20,.34,F+2.45-.17);return;}
  if(!window){wall(cx,z,w,.20);return;}
  if(!mars){const g=exterior(roundWindowWall(engine,root,{x:cx,z,width:w,floor:F,foam,steel,glass}));g.children[0].userData.hullShadow=true;return;}
  const ww=w-.95,wy=F+1.47,wh=1.04;wall(cx,z,w,.20,.94,F+.47);wall(cx,z,w,.20,.45,F+2.225);
  for(const s of [-1,1])wall(cx+s*(ww/2+(w-ww)/4),z,(w-ww)/2,.20,1.06,wy);
  const g=details(cx,z,ww,.10,wh,wy,glass);g.castShadow=false;g.raycast=()=>{};g.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(g));
  for(const x of [cx-ww/2,cx,cx+ww/2])details(x,z,.10,.29,wh+.18,wy);
  for(const y of [wy-wh/2,wy+wh/2])details(cx,z,ww+.12,.28,.09,y); 
 }
 function sideWall(x,z0,z1,window=false){
  const d=z1-z0,c=(z0+z1)/2;
  if(!window){wall(x,c,.20,d);return;}
  if(!mars){const g=exterior(roundWindowWall(engine,root,{x,z:c,width:d,yaw:PI/2,floor:F,foam,steel,glass}));g.children[0].userData.hullShadow=true;return;}
  const L=d-1,wy=F+1.47,wh=1.04;wall(x,c,.20,d,.94,F+.47);wall(x,c,.20,d,.45,F+2.225);
  for(const z of [z0+.25,z1-.25])wall(x,z,.20,.50,1.06,wy);
  const g=details(x,c,.095,L,wh,wy,glass);g.castShadow=false;g.raycast=()=>{};g.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(g));
  for(const z of [c-L/2,c,c+L/2])details(x,z,.29,.10,wh+.18,wy);
  for(const y of [wy-wh/2,wy+wh/2])details(x,c,.28,L+.12,.09,y); 
 }
 // Three longitudinal pressure shells. Elliptical curved roof and end caps.
 const roofBase=F+2.45,roofRise=1.40;
 for(const cx of [-6.30,0,6.30]){
  floorSlab(cx,27,6.28,14);
  const p=[],uv=[],idx=[],count=36;
  for(let i=0;i<=count;i++){const a=PI*i/count,x=cx+3.15*Math.cos(a),y=roofBase+roofRise*Math.sin(a);for(const z of [20,34]){p.push(x,y,z);uv.push(i/count,(z-20)/14);}if(i<count){const a=2*i;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  const roof=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:shell.map,color:0xffffff,roughness:.8,side:THREE.BackSide}));roof.castShadow=roof.receiveShadow=true;roof.userData.hullShadow=true;root.add(exterior(roof));
  const liner=new THREE.Mesh(geo,moonMission?stationLiner():new THREE.MeshStandardMaterial({color:0xe2e6e5,roughness:.92,side:THREE.FrontSide}));liner.receiveShadow=true;
  // The opaque inner roof is structural, not optional cabin furniture.
  if(moonMission){liner.userData.zoneCommon=true;liner.name='Mondbasis · Dachinnenhaut';}
  root.add(liner);
  for(const z of [20,34]){const p=[cx,roofBase,z],uv=[.5,0],idx=[];for(let i=0;i<=count;i++){const a=PI*i/count;p.push(cx+3.15*Math.cos(a),roofBase+roofRise*Math.sin(a),z);uv.push((Math.cos(a)+1)/2,Math.sin(a));if(i<count)idx.push(0,i+1,i+2);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const outside=new THREE.MeshStandardMaterial({map:shell.map,color:0xffffff,roughness:.8,side:z===20?THREE.BackSide:THREE.FrontSide});const inside=new THREE.MeshStandardMaterial({color:0xe2e6e5,roughness:.92,side:z===20?THREE.FrontSide:THREE.BackSide});const e=new THREE.Mesh(g,outside),lining=new THREE.Mesh(g,inside);e.castShadow=e.receiveShadow=lining.receiveShadow=true;e.userData.hullShadow=true;if(moonMission){lining.userData.zoneCommon=true;lining.name='Mondbasis · Dachstirnwand innen';}root.add(exterior(e),lining);}
  for(const z of moonMission?[]:[20.10,22.4,25,27.5,30,32.5,33.9]){const curve=new THREE.CatmullRomCurve3(Array.from({length:19},(_,i)=>{const a=PI*i/18;return V(cx+3.10*Math.cos(a),roofBase+roofRise*Math.sin(a),z);}));
   const rib=new THREE.Mesh(new THREE.TubeGeometry(curve,32,.045,8,false),steel);rib.castShadow=true;root.add(rib);}
  endWall(cx,20,6.30,cx===0,true);endWall(cx,34,6.30,cx===0,false);
  // Interior ceiling light strip and a limited number of local luminaires.
  for(const z of [22,27,32]){details(cx,z,1.8,.24,.075,roofBase+1.02,dark);details(cx,z,1.68,.17,.04,roofBase+.96,em);if(!moonMission){const l=new THREE.PointLight(0xe9f5ff,30,7,2);l.position.set(cx,roofBase+.86,z);root.add(l);interiorLights.push(l);}}
  for(const x of moonMission?[]:[cx-2.84,cx+2.84]){details(x,27,.11,13.8,.10,F+.08,steel);details(x,27,.08,13.8,.10,F+2.3,steel);if(mars||Math.abs(x)<8)for(const z of [21,24,30,33])details(x,z,.11,.11,2.23,F+1.15,steel);}
 }
 // Visible outer ribs, corner reinforcement, insulated utility runs and end ring.
 const outerRibsStart=root.children.length;
 for(const cx of [-6.30,0,6.30]){
  for(const z of [19.93,23.65,27.1,30.55,34.07]){
   const curve=new THREE.CatmullRomCurve3(Array.from({length:25},(_,i)=>{const a=PI*i/24;return V(cx+3.18*Math.cos(a),roofBase+1.435*Math.sin(a),z);}));
   const rib=new THREE.Mesh(new THREE.TubeGeometry(curve,36,.07,10,false),steel);rib.castShadow=true;root.add(rib);
  }
  for(const sx of [-1,1]){
   const x=cx+sx*3.15;
   for(const z of [19.90,34.10]){details(x,z,.16,.28,2.49,F+1.23,steel);for(let i=0;i<7;i++)details(x,z+(z<20?-.16:.16),.12,.06,.05,F+.25+i*.33,dark);}
   for(const z of [19.88,34.12]){details(cx,z,6.22,.17,.13,F+.13,steel);details(cx,z,6.22,.16,.12,F+2.43,steel);}
  }
  for(const z of [21.6,32.7]){const x=cx;beam(root,[x-.53,F+3.65,z],[x+.53,F+3.65,z],.065,gold);}
 }
 // An insulated equipment pod atop the command module, with a rounded pressure cap.
 const pod=new THREE.Mesh(new THREE.SphereGeometry(1.0,32,20,0,2*PI,0,PI/2),shell);pod.scale.y=.65;pod.position.set(0,F+3.78,31.1);pod.castShadow=true;root.add(pod);outerSince(outerRibsStart);
 for(const x of [-B.half,B.half]){sideWall(x,20,24.7,true);sideWall(x,24.7,28.7,false);sideWall(x,28.7,34,true);}
 for(const x of [-B.mid,B.mid]){sideWall(x,20,25.7);sideWall(x,28.3,34);wall(x,27,.20,2.6,.32,F+2.29);if(moonMission)compartmentBulkhead(root,x,27,F,engine);else{for(const z of [25.65,28.35])details(x,z,.34,.13,2.4,F+1.2,steel);details(x,27,.34,2.7,.12,F+2.12,steel);}}
 // Original rear staircase access: fixed-open one-piece bulkhead.
 if(moonMission){
  const g=new THREE.Group();g.name='Offenes Treppen-Druckschott';g.position.set(0,F,34);root.add(g);
  const art=pressureHatch(g,{width:2.40,height:2.10,frameWidth:.17,label:'TRANSFER / TREPPE',open:true,direction:-1});
  g.updateWorldMatrix(true,true);for(const b of art.sideFills)engine.furniture.push(b.clone().applyMatrix4(g.matrixWorld));
 }
 const outerSideStart=root.children.length;
 for(const x of [-9.58,9.58]){
  for(const z of [20.3,24.7,28.7,33.7]){if(mars)beam(root,[x,.16,z],[x,F+2.49,z],.069,steel);for(const y of [F+.19,F+2.28])details(x,z,.21,.26,.10,y,dark);}
  beam(root,[x,F+.32,20.2],[x,F+.32,33.8],.048,gold);beam(root,[x,F+.47,20.2],[x,F+.47,33.8],.037,steel);
  // Side service tank and external radiator, low enough not to obscure windows.
  const tank=cylinder(.19,2.65,gold,x+(x<0?-.27:.27),F+.53,26.6);tank.rotation.x=PI/2;root.add(tank);
  const panelX=x+(x<0?-.18:.18);details(panelX,26.6,.10,2.75,1.13,F+1.55,dark);for(let k=0;k<12;k++)details(panelX+(x<0?-.08:.08),25.39+k*.22,.07,.12,1.02,F+1.55,steel);
 }
 outerSince(outerSideStart);
 // Airlock, floor and traversable ramp. No external control buttons or labels.
 const airlockStart=root.children.length;
 floorSlab(0,18,2.62,4);
 if(mars){for(const x of [-1.31,1.31]){wall(x,18,.19,4);details(x,18,.13,4,.09,F+.1,steel);}}
 else{
  // Pressure-tight side recess *within* the airlock. No opening to the main cabin or vacuum.
  wall(-1.31,18,.19,4);details(-1.31,18,.13,4,.09,F+.1,steel);
  for(const z of [16.34,19.66])wall(1.31,z,.19,.68);
  floorSlab(2.19,18,1.76,2.64);
  wall(3.07,18,.20,2.84);for(const z of [16.68,19.32])wall(2.19,z,1.96,.20);
  exterior(details(2.19,18,1.96,2.84,.23,F+2.52,shell));
 }
 exterior(details(0,18,2.8,4.15,.23,F+2.52,shell));
 for(const x of [-1.20,1.20])for(const z of [16.1,19.9])details(x,z,.15,.22,2.48,F+1.24,steel);
 // Chamber-only trim must not be culled together with the main cabin.
 if(moonMission)for(let i=airlockStart;i<root.children.length;i++)root.children[i].userData.airlockDetail=true;
 const rampStart=root.children.length;
 const ramp=box(2.55,.12,2.75,steel,0,F/2-.075,14.64);ramp.rotation.x=-Math.atan2(F,2.75);root.add(ramp);
 for(let i=0;i<11;i++){const z=13.35+i*.25;details(0,z,2.48,.045,.028,(z-13.25)/2.75*F+.008,dark);}
 for(const x of [-1.27,1.27]){beam(root,[x,.09,13.31],[x,F+.09,16],.045,steel);for(const z of [13.5,14.7,15.9])beam(root,[x,(z-13.25)/2.75*F,z],[x,(z-13.25)/2.75*F+.77,z],.032,steel);beam(root,[x,.83,13.5],[x,F+.79,16],.035,steel);}
 outerSince(rampStart);
 const air=moonMission?lunarAirlockState():airlockState(),airGates=[];let pressureLever=null;
 function hatch(z,id,label){
  const group=new THREE.Group();group.name=label;group.position.set(0,F,z);root.add(id===0?exterior(group):group);
  if(!moonMission){group.add(box(2.68,.13,.27,steel,0,2.48,0));for(const s of [-1,1])group.add(box(.14,2.45,.27,steel,s*1.25,1.225,0));}
  const round=null,pressureVisual=moonMission?pressureDoor(group,id):null;
  const leaf=[];if(!pressureVisual&&!round)for(const s of [-1,1]){const g=new THREE.Group();g.position.set(s*.57,0,0);group.add(g);g.add(box(1.14,2.37,.20,foam,0,1.185,0),box(.09,2.28,.24,steel,-s*.48,1.19,0));
   for(const face of [-1,1]){g.add(box(.15,.36,.10,dark,-s*.40,1.05,face*.14));g.add(box(.05,.26,.12,steel,-s*.40,1.05,face*.21));}
   g.add(box(1.07,.04,.23,blue,0,.22,0),box(1.07,.04,.23,blue,0,2.13,0));leaf.push(g);}
  const status=mat(0x3aad70,{emissive:0x38df78,emissiveIntensity:1.1});group.add(box(.33,.075,.29,status,0,2.56,0));
  const action=()=>{if(moonMission&&!moonMission.allowGate(id,air.doors[id]))return;const result=air.request(id);
   if(moonMission){if(!result.ok)notice('Luftschleuse',result.reason);return;}
   notice('Luftschleuse',air.pending>=0?'Die andere Tür wird zuerst geschlossen.':'Tür wird bewegt. Innen- und Aussentür sind gegeneinander verriegelt.');
  };
  const buttons=[];
  if(moonMission){
   // One physical pushbutton on each side of each door. The outer entry
   // button is the only necessary outdoor control and makes no air sound.
   const positions=id===0?[[1.19,F+1.20,z-.20,PI],[-1.18,F+1.24,z+.53,PI/2]]:[[1.48,F+1.23,z+.15,0],[-1.18,F+1.24,z-.42,PI/2]];
   for(const [x,y,bz,yaw] of positions)buttons.push(buildDoorButton(engine,root,{x,y,z:bz,yaw,label:label+' · Taster',action:()=>{if(id===1||air.pressure>.001)engine.audio.play('click');else moonMission.contact?.();action();},door:air.doors[id],allowed:()=>air.doors[id].target===1||!air.cycle&&air.doors[1-id].open<.001&&air.doors[1-id].target===0&&(id===0?air.pressure<.001:air.pressure>.999)}));
  }else engine.register(group,{solid:false,interactive:true,hoverHint:'Luftschleusentür',onClick:action});
  if(id===0&&buttons[0])exterior(buttons[0].root);
  airGates.push({z,leaf,status,group,round,pressureVisual,buttons});
 }
 hatch(16,0,'Äussere Luftschleusentür');hatch(20,1,'Innere Luftschleusentür');
 if(moonMission)pressureLever=buildPressureLever(engine,root,{floor:F,air,action(){const result=air.togglePressure({inside:moonMission.inLock(),worn:moonMission.worn()});if(!result.ok)notice('Luftschleuse',result.reason);}});
 if(pressureLever)pressureLever.root.userData.airlockDetail=true;
 const airlight=moonMission?null:new THREE.PointLight(0xebf6ff,19,4,2);if(airlight){airlight.position.set(0,F+2.2,18);root.add(airlight);}
 if(moonMission){for(const g of airGates)for(const b of g.buttons)engine.objects.get(b.root).allowAfterComplete=true;engine.objects.get(pressureLever.root).allowAfterComplete=true;}
 // Exit hatch inside the habitat, replacing the standard room portal. It uses
 // the existing engine's completion and transition state, not a second game.
 const exitLeaves=[];if(mars){
 floorSlab(0,35.4,2.65,2.8);for(const x of [-1.33,1.33])wall(x,35.4,.18,2.8);
 details(0,35.4,2.86,2.9,.20,F+2.52,shell);
 for(const s of [-1,1]){const q=box(1.17,2.4,.20,foam,s*.59,F+1.2,34);root.add(q);exitLeaves.push(q);}
 for(const s of [-1,1])details(s*1.27,34,.17,.28,2.44,F+1.22,steel);
 details(0,34,2.72,.25,.13,F+2.47,steel);
 plaque(root,1.8,.22,'AUSGANG',0,F+2.64,33.87,PI);}
 const terminal=new THREE.Group();terminal.position.set(2.05,F+1.43,33.12);terminal.rotation.y=PI;root.add(terminal);
 terminal.add(box(1.54,.78,.13,moonMission?foam:dark));
 let missionStatus=null,missionInfo=null;
 if(moonMission){
  plaque(terminal,1.45,.19,'MONDMISSION',0,.24,.077);
  missionStatus=plaque(terminal,1.43,.19,'PROBEN 0/3 · LUKEN 0/3',0,0,.077);
  missionInfo=plaque(terminal,1.43,.16,'ANALYSIERT 0/3',0,-.26,.077);
 }else{
  const status=plaque(terminal,1.45,.19,exitTask.prompt,0,.24,.077);
  const msg=plaque(terminal,1.43,.16,'Antwort wählen',0,-.28,.077);
  exitTask.answers.forEach((a,i)=>{const g=new THREE.Group();g.position.set((i-.5)*.72,0,.08);terminal.add(g);g.add(box(.70,.25,.075,blue));plaque(g,.66,.21,a,0,0,.05);engine.register(g,{interactive:true,solid:false,onClick(){if(exitTask.ready&&!exitTask.ready()){notice("Abschlussaufgabe","Erledige zuerst die Forschungsaufgaben.");return;}if(i===exitTask.correct){msg.refresh('Entriegelt');engine.completeLevel();}else{msg.refresh('Noch einmal versuchen');engine.audio.play('error');}}});});
 }
 // Exterior support framework, thermal blankets and rooftop solar wings.
 const rooftopStart=root.children.length;
 const solar=mat(0xffffff,{map:solarTexture(),metalness:.48,roughness:.39});
 for(const x of [-6.3,6.3]){for(const z of [21.4,32.6]){details(x,z,5.8,1.25,.24,.13,dark);for(const a of [-1,1])beam(root,[x+a*2.49,.04,z],[x+a*2.8,.6,z],.083,steel);}
  for(const z of [24,30]){const wing=new THREE.Group();wing.position.set(x,F+4.32,z);wing.rotation.z=mars?-.16:.18;root.add(wing);wing.add(box(4.78,.095,3.65,steel),box(4.60,.04,3.47,solar,0,.065,0));for(const sx of [-1,1])beam(root,[x+sx*1.6,F+3.23,z],[x+sx*1.6,F+4.27,z],.07,steel);}
  if(!moonMission)for(const z of [23,31]){const blanket=details(x+(x<0?-2.72:2.72),z,.14,1.45,.70,F+.52,gold);blanket.castShadow=true;}
 }
 // Communications dish and meteorology mast: no user-facing exterior controls.
 const antenna=cylinder(.07,1.55,steel,0,F+4.10,29);root.add(antenna);const dish=new THREE.Mesh(new THREE.SphereGeometry(.74,32,16,0,2*PI,0,PI*.33),new THREE.MeshStandardMaterial({color:0xc8d1d4,metalness:.6,roughness:.4,side:THREE.DoubleSide}));dish.rotation.x=1.9;dish.position.set(0,F+4.8,29);root.add(dish);
 if(mars){const wx=12.2,wz=19.6,gy=world.height(wx,wz);beam(root,[wx,gy,wz],[wx,gy+2.1,wz],.045,steel);for(const s of [-1,1])beam(root,[wx+s*.55,gy,wz+.45],[wx,gy+1.01,wz],.035,steel);beam(root,[wx-.51,gy+2.0,wz],[wx+.51,gy+2.0,wz],.025,steel);root.add(cylinder(.10,.35,foam,wx+.48,gy+2,wz));}
 outerSince(rooftopStart);
 // Clean utility panels, cable ducts, vents and quiet amber work lights.
 for(const sx of [-1,1]){
  for(const z of moonMission?[]:[23.9,30.3]){
   const x=sx*3.015;details(x,z,.13,.73,.64,F+1.60,steel);
   for(let k=0;k<8;k++)details(x-sx*.076,z,.045,.61,.022,F+1.35+k*.068,dark);
   for(const y of [F+.36,F+2.13])details(x,z,.11,1.27,.073,y,blue);
  }
  if(!moonMission){const warmLight=new THREE.PointLight(0xffc384,9,3.5,2);warmLight.position.set(sx*2.65,F+2.35,29.5);root.add(warmLight);interiorLights.push(warmLight);}
  details(sx*2.95,29.5,.14,.53,.10,F+2.27,warm);
 }
 // Interior furnishing. All worktops, controls, displays and study equipment
 // use local geometry and procedural texture maps.
 function desk(x,z,w,d,yaw=0){const g=new THREE.Group();g.position.set(x,F,z);g.rotation.y=yaw;g.add(moonMission?anchoredBench(w,d,.8375):tableFrame(w,d,.8375,{topMaterial:foam,frameMaterial:steel}));return furniture(engine,root,g);}
 function chair(x,z,yaw=0){const g=new THREE.Group();g.position.set(x,F,z);g.rotation.y=yaw;g.add(cylinder(.055,.40,steel,0,.25,0));const cushion=mat(0x384b57,{roughness:.92});
  const seat=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),cushion);seat.scale.set(.26,.085,.26);seat.position.set(0,.50,.015);g.add(seat);
  const back=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),cushion);back.scale.set(.245,.29,.083);back.rotation.x=-.13;back.position.set(0,.78,-.19);g.add(back);
  for(const s of [-1,1]){g.add(box(.045,.17,.05,steel,s*.22,.62,.01));const arm=new THREE.Mesh(new THREE.SphereGeometry(1,16,8),dark);arm.scale.set(.05,.028,.15);arm.position.set(s*.22,.71,.01);g.add(arm);}for(let i=0;i<5;i++){const a=i*2*PI/5;beam(g,[0,.12,0],[.27*Math.cos(a),.12,.27*Math.sin(a)],.035,steel);g.add(cylinder(.054,.045,dark,.27*Math.cos(a),.065,.27*Math.sin(a)));}return furniture(engine,root,g);}
 function addMonitor(g,title,lines,x,y,z,yaw=0,w=.76,h=.46,status=null){const holder=new THREE.Group();holder.position.set(x,y,z);holder.rotation.y=yaw;g.add(holder);holder.add(box(w+.05,h+.05,.065,dark),box(.07,.20,.08,steel,0,-h/2-.10,-.03),box(.29,.035,.18,steel,0,-h/2-.20,.03));const m=status?.mesh??screen(title,lines,w,h);m.position.z=.04;holder.add(m);if(moonMission)ruggedMonitor(holder,w,h);return holder;}
 function hardware(g,x,z,type,action){const control=new THREE.Group();control.position.set(x,.85,z);g.add(control);control.add(box(.22,.035,.20,dark));let moving;
  if(type==='lever'){moving=new THREE.Group();moving.position.y=.025;moving.add(box(.035,.16,.035,steel,0,.08,0),box(.11,.05,.055,blue,0,.17,0));control.add(moving);}
  else if(type==='toggle'){moving=box(.038,.095,.04,steel,0,.065,0);control.add(moving);}
  else {moving=cylinder(.057,.043,mat(0x2dd3bb,{emissive:0x15786c,emissiveIntensity:.8}),0,.039,0);control.add(moving);}
  let state=false;engine.register(control,{solid:false,interactive:true,hoverHint:type==='lever'?'Hebel':type==='toggle'?'Kippschalter':'Bedienknopf',onClick(){state=!state;if(type==='button')moving.material.emissiveIntensity=state?2:.6;else moving.rotation.x=state?.55:-.35;action(state);}});return control;}
 const command=moonMission?new THREE.Group():desk(-2.04,22.05,1.62,1.10,PI/2);if(moonMission){command.position.set(-2.86,F,22.05);command.rotation.y=PI/2;root.add(command);}if(!moonMission)addMonitor(command,'BASISSTATUS',[mars?'AUSSEN: ~6 mbar':'AUSSEN: VAKUUM','DRUCKKABINE: BEREIT'],0,1.24,-.24,0,1.08,.57);
 const secondary=desk(2.06,mars?22.05:23.45,1.62,1.1,-PI/2);addMonitor(secondary,'TELEMETRIE',[mars?'STAUB / WIND':'VAKUUM','SYSTEME: OK'],0,1.24,-.24,0,1.08,.57);
 let eclss=null;if(moonMission){eclss=createECLSSConsole(engine,command,interiorLights,[em,warm],notice);hardware(secondary,0,.32,'button',s=>eclss.setMode(s?2:0));}else{hardware(command,-.48,.32,'lever',s=>{airlight.color.setHex(s?0xffbb80:0xebf6ff);interiorLights.slice(3,6).forEach(l=>l.color.setHex(s?0xffc996:0xe9f5ff));notice('Beleuchtung',s?'Warmer Arbeitslichtmodus.':'Kühler Arbeitslichtmodus.');});
 hardware(command,0,.32,'toggle',s=>{em.emissiveIntensity=s?1.0:2.3;interiorLights.forEach(l=>l.intensity=s?12:30);notice('Innenlicht',s?'Nachtbetrieb.':'Arbeitsbetrieb.');});
 hardware(command,.48,.32,'button',s=>{notice('Drucksystem',s?'Drucküberwachung aktiv.':'Drucküberwachung im Standby.');});
 hardware(secondary,0,.32,'button',s=>{airlight.color.setHex(s?0xff4e37:0xebf6ff);notice('Alarmtest',s?'Übungsalarm aktiviert.':'Übungsalarm quittiert.');});
 chair(-.90,22.05,PI/2);chair(.90,mars?22.05:23.45,-PI/2);}
 // PC workbench with three angled curved monitor panels, keyboard and hologram.
 const pc=moonMission?desk(-8.38,22.35,2.65,1.05,PI/2):desk(7.55,22.0,2.65,1.05,0);
 const moonMonitors=[];
 if(mars){for(const [x,yaw] of [[-.77,.20],[0,0],[.77,-.20]]){const m=addMonitor(pc,'MARS / SOL',['OBERFLÄCHENKARTE','DATENMODELL'],x,1.25,-.29,yaw,.72,.46);engine.register(m,{solid:false,interactive:true,hoverHint:'PC-Lernstation',onClick(){notice('PC-Lernstation','Der Mars hat eine dünne CO₂-Atmosphäre. Der bläuliche Sonnenuntergang entsteht durch die Streuung an feinem Staub.');}});}}
 else{for(const [i,title] of ['MONDBERICHT','LERNVIDEO','SOLARPANELE'].entries()){
  const status=createMoonPCScreen(.80,.56,i===2?[title,'0/3 REPARIERT']:[],{mode:i===0?'report':i===1?'play':'text'});
  const m=addMonitor(pc,title,[],(i-1)*.85,1.28,-.27,0,.80,.56,status);
  moonMonitors.push(status);engine.register(m,{solid:false,interactive:true,allowAfterComplete:true,hoverHint:title,onClick(){moonMission.openPC(i);}});
 }}
 const kb=box(.76,.045,.28,dark,0,.86,.18);pc.add(kb);for(let i=0;i<12;i++)for(let j=0;j<4;j++)pc.add(box(.045,.015,.045,foam,(i-5.5)*.057,.89,.07+j*.055));
 if(!moonMission)chair(7.55,23.1,0);const holo=new THREE.Group();holo.position.set(4.9,F,22.25);root.add(holo);holo.add(cylinder(.23,.78,steel,0,.40,0),cylinder(.32,.09,dark,0,.79,0));const orb=new THREE.Mesh(new THREE.SphereGeometry(.32,40,24),new THREE.MeshBasicMaterial({map:new THREE.TextureLoader(textureManager).load(mars?'./assets/mars.webp':'./assets/level1/lroc_color_poles_2k.webp'),transparent:true,opacity:.8}));orb.material.map.colorSpace=THREE.SRGBColorSpace;orb.position.y=1.27;holo.add(orb);const projection=new THREE.Mesh(new THREE.CylinderGeometry(.31,.13,.43,32,1,true),new THREE.MeshBasicMaterial({color:0x72c6df,transparent:true,opacity:.11,depthWrite:false,side:THREE.DoubleSide}));projection.position.y=1.04;projection.raycast=()=>{};holo.add(projection);const halo=torus(holo,.39,.012,blue,0,1.05,0);halo.rotation.x=PI/2;
 // Left module: rock science, glovebox, microscope, illuminated sample tray.
 let analyzer=null,glove=null;
 if(mars){
 const lab=desk(-8.30,25.0,3.55,1.22,PI/2);plaque(root,2.25,.29,mars?'Gesteinslabor · Mars':'Gesteinslabor · Mond',-9.31,F+2.14,25,PI/2);
 glove=new THREE.Group();glove.position.set(-.67,.86,-.04);lab.add(glove);glove.add(box(1.30,.09,.68,steel,0,.05,0),box(1.30,.07,.68,steel,0,.76,0),box(1.30,.64,.035,glass,0,.40,.33),box(1.30,.64,.035,glass,0,.40,-.33),box(.035,.64,.68,glass,.64,.40,0),box(.035,.64,.68,glass,-.64,.40,0));for(const x of [-.33,.33]){torus(glove,.13,.033,dark,x,.36,.36);const hand=cylinder(.082,.24,dark,x,.36,.22);hand.rotation.x=PI/2;glove.add(hand);}glove.add(box(1.05,.035,.15,em,0,.71,0));glove.traverse(o=>{if(o.isMesh&&o.material===glass){o.raycast=()=>{};o.castShadow=false;}});engine.register(glove,{solid:false,interactive:true,hoverHint:'Handschuhkasten · Proben ablegen',onClick:()=>deposit('glovebox')});
 const micro=new THREE.Group();micro.position.set(1.05,.85,.10);lab.add(micro);micro.add(box(.42,.06,.34,dark),box(.085,.39,.13,steel,-.12,.22,-.04),box(.28,.055,.22,steel,.015,.16,0));const tube=cylinder(.063,.28,foam,.07,.35,0);tube.rotation.z=-.45;micro.add(tube);micro.add(cylinder(.071,.09,dark,.125,.48,0));
 const station=desk(-8.15,29.2,2.15,1.23,PI/2);analyzer=new THREE.Group();analyzer.position.set(0,.85,0);station.add(analyzer);analyzer.add(box(1.72,.075,.77,steel,0,.035,0),box(1.72,.11,.10,dark,0,.09,-.38),box(1.68,.025,.38,mat(0xd4ddd9),0,.085,-.08));for(let i=0;i<4;i++)analyzer.add(box(.008,.025,.38,dark,(i-1.5)*.40,.106,-.08));const aScreen=addMonitor(station,'PROBENANALYSE',mars?['PROBEN SAMMELN','ABLAGE ANKLICKEN']:['PROBENLUKE AUSSEN','GEOLOGIE'],0,1.20,-.37,0,.92,.45);
 if(mars){const tray=plaque(analyzer,1.54,.19,'PROBEN ABLEGEN',0,.093,.04);tray.mesh.rotation.x=-PI/2;tray.mesh.position.z=.24;}
 engine.register(analyzer,{solid:false,interactive:true,hoverHint:mars?'Gesammelte Proben im Labor ablegen':'Probenanalyse',onClick:()=>deposit()});
 engine.register(aScreen,{solid:false,interactive:true,hoverHint:'Analysegerät',onClick:()=>deposit()});
 const vitrine=new THREE.Group();vitrine.position.set(-4.9,F,31.9);vitrine.add(box(1.5,.85,1.0,dark,0,.425,0),box(1.51,.08,1.01,foam,0,.88,0),box(1.50,.52,.035,glass,0,1.15,.5),box(1.5,.52,.035,glass,0,1.15,-.5),box(.035,.52,1.,glass,.75,1.15,0),box(.035,.52,1.,glass,-.75,1.15,0),box(1.5,.035,1.,glass,0,1.42,0),box(1.35,.05,.14,em,0,1.38,-.25));furniture(engine,root,vitrine);
 if(mars){const core=mat(0xbecaca,{roughness:.38});for(const x of [-.38,0,.38])vitrine.add(cylinder(.078,.43,core,x,1.14,-.09));}
 } else{const samplePic=new THREE.Mesh(new THREE.PlaneGeometry(.75,.75),new THREE.MeshBasicMaterial({map:new THREE.TextureLoader(textureManager).load('./assets/samples/apollo11-bootprint.webp'),toneMapped:false}));samplePic.material.map.colorSpace=THREE.SRGBColorSpace;samplePic.position.set(-9.30,F+1.65,31.55);samplePic.rotation.y=PI/2;root.add(samplePic);}

 if(!mars)plaque(root,2.25,.29,'Gesteinslabor · Mond',-9.31,F+2.14,25,PI/2);
 const displaySites=moonMission?[[7.85,22.0,-PI/2],[-8.0,25.9,PI/2],[4.85,24.0,-PI/2],[4.85,24.0,-PI/2],[7.9,26.0,-PI/2],[7.9,28.6,-PI/2],[7.9,31.5,-PI/2]]:[[-4.9,22.0,PI/2],[-8.0,mars?32.4:25.9,PI/2],[-5.0,24.1,PI/2],[4.85,24.0,-PI/2],[7.9,26.0,-PI/2],[7.9,28.6,-PI/2],[7.9,31.5,-PI/2]];
 if(moonMission){
  const b=stationBatch(root),fb=floorBatch(root),H=2.45;const wallOptions=(x,z,yaw,w,windows=[],reserve=[],seed=0,depth=.15)=>rackWall(b,{x,y:F,z,yaw,width:w,height:H,windows,reserve,seed,depth});
  const win=(w)=>Array.from({length:Math.max(1,Math.floor(w/2.4))},(_,i)=>({x:w*((i+.5)/Math.max(1,Math.floor(w/2.4))-.5),y:1.51,r:.46}));
  for(const side of [-1,1]){
   const yaw=-side*PI/2;
   for(const [a,c,has] of [[20,24.7,true],[24.7,28.7,false],[28.7,34,true]]){
    const w=c-a;const reserves=[];if(side<0&&a===24.7)reserves.push({x:-(25-(a+c)/2),y:2.14,w:2.40,h:.40});if(side<0&&a===28.7)reserves.push({x:-(31.55-(a+c)/2),y:1.65,w:.86,h:.86});wallOptions(side*9.345,(a+c)/2,yaw,w,has?win(w):[],reserves,side>0?2:0,.14);
   }
   for(const [a,c] of [[20,25.7],[28.3,34]]){
    const w=c-a,mid=(a+c)/2;
    // Flush ECLSS rack, other existing controls, and all room openings retained.
    const reserve=side<0&&a===20?[{x:side*(22.05-mid),y:1.18,w:2.56,h:2.35}]:[];
    wallOptions(side*3.045,mid,yaw,w,[],reserve,side>0?3:1,.16);
    wallOptions(side*3.255,mid,-yaw,w,[],[],4,.13);
   }
  }
  for(const cx of [-6.3,0,6.3]){
   for(const zz of [20,34]){
    const yaw=zz===20?0:PI;
    if(cx===0){for(const s of [-1,1]){const w=(6.3-2.4)/2;wallOptions(s*(1.2+w/2),zz+(zz===20?.105:-.105),yaw,w,zz===20&&s<0?win(w):[],[{x:0,y:1.45,w:w,h:.9}],2,.11);}}
    else wallOptions(cx,zz+(zz===20?.105:-.105),yaw,6.28,zz===20?win(6.30):[],zz===34&&cx===6.3?[{x:0,y:1.225,w:5.26,h:2.45}]:zz===34&&cx===-6.3?[{x:0,y:1.32,w:6.28,h:2.13}]:[],cx<0?1:4,.14);
   }
   cabinCeiling(b,cx,20,34,F);floorGuides(fb,cx,27,6.09,13.6,F);
  }
  wallOptions(-1.208,18,PI/2,3.90,[],[{x:0,y:1.40,w:3.8,h:1.45}],2,.08);
  b.flush();fb.flush();eclss?.addLights([],[b.m.led,fb.m.led]);
 }
 if(moonMission)for(const o of root.children)if(o.isMesh&&!engine.objects.has(o))freezeLocal(o);
 // Rendering reads the real interlock state, never changes the door timing.
 // Include the full chamber, suit recess and the inside lip of an open hatch.
 const doorExposed=i=>air.doors[i].open>=.001||air.doors[i].target===1;
 const renderAirlock={
  contains(p){
   const central=p.x>=-1.35&&p.x<=1.35&&p.z>=B.airlock&&p.z<=B.front;
   const recess=!mars&&p.x>=1.31&&p.x<=3.07&&p.z>=16.68&&p.z<=19.32;
   const innerLip=Math.abs(p.x)<=1.35&&p.z>B.front&&p.z<=B.front+.20&&doorExposed(1);
   return central||recess||innerLip;
  },
  get innerExposed(){return doorExposed(1);},
  get outerExposed(){return doorExposed(0);},
  get outerClosed(){return !doorExposed(0);},
  get pressureCycling(){return !!air.cycle;}
 };
 const gatePositions=airGates.map(g=>g.z);let lastDelivered=-1,lastUsed=-1,lastAnalysed=-1,lastComplete=null;
 return {root,interiorLights,air,airGates,renderAirlock,eclss,pressureLever,exitLeaves,analyzer,glovebox:glove,displaySites,orb,moonMonitors, floorAt(x,z){
  if(Math.abs(x)<B.half&&z>=20&&z<=34||Math.abs(x)<1.31&&z>=16&&z<=(mars?36.8:34)||!mars&&x>=1.31&&x<3.07&&z>16.68&&z<19.32)return F;
  if(Math.abs(x)<1.31&&z>13.25&&z<16)return Math.max(world.height(x,z),F*(z-13.25)/2.75);
  return world.height(x,z);
 },
 ceilingAt(x,z){if(Math.abs(x)<B.half&&z>20&&z<34)return F+2.73;if(Math.abs(x)<1.35&&z>=16&&z<=(mars?36.8:34)||!mars&&x>=1.31&&x<3.07&&z>16.68&&z<19.32)return F+2.45;return Infinity;},
 blocked(x,z,feet){const r=.22;if(Math.abs(x)<1.39){for(let i=0;i<2;i++)if((blockedDoor(air.doors[i])||moonMission?.blockGate(i)||moonMission&&Math.abs(x)>CLEAR_CENTER)&&Math.abs(z-airGates[i].z)<r+.14)return true;if(mars&&!engine.doorOpen&&Math.abs(z-34)<r+.13)return true;}return false;},
 update(dt){const pos=engine.camera.position,oldInner=air.doors[1].open;air.update(dt,i=>Math.abs(pos.x)<1.40&&Math.abs(pos.z-airGates[i].z)<.55,pos,gatePositions);
  pressureLever?.update(dt);moonMission?.ventMotion(air.cycle,air.pressure);
  moonMission?.innerMotion(air.doors[1].open-oldInner);
  if(moonMission){const p=moonMission.progress;if(p.delivered!==lastDelivered||p.usedHatches!==lastUsed){lastDelivered=p.delivered;lastUsed=p.usedHatches;missionStatus.refresh('PROBEN '+p.delivered+'/3 · LUKEN '+p.usedHatches+'/3');}if(p.complete!==lastComplete||p.analyses!==lastAnalysed){lastComplete=p.complete;lastAnalysed=p.analyses;missionInfo.refresh(p.complete?'ANALYSEN ABGESCHLOSSEN':'ANALYSIERT '+p.analyses+'/3');}}
  airGates.forEach(({leaf,status,round,pressureVisual,buttons},i)=>{const d=air.doors[i];round?.update(d.open);pressureVisual?.update(d.open,d.target===1||d.open>.92||!air.cycle&&air.doors[1-i].open<.001&&(i===0?air.pressure<.001:air.pressure>.999));buttons.forEach(b=>b.update(dt));leaf.forEach((g,j)=>g.position.x=(j?1:-1)*(.57+1.15*d.open));status.color.setHex(d.open>.92?0x48c783:0xc76530);status.emissive.setHex(d.open>.92?0x38df78:0xff782f);});
  const q=engine.door.rotation.y/(PI/2);exitLeaves.forEach((g,i)=>g.position.x=(i?1:-1)*(.59+1.17*q));orb.rotation.y+=dt*.18;
 }};
}
// Kinematic player capsule projected against actual wall/furniture AABBs.
// Jump acceleration equals local surface gravity; collision checks include feet
// height and caps at the interior ceiling. Default dimensions retain the
// existing 1.70 m eye height; individual launch experiences may override both.
export function installPlanetPhysics(engine,world,base,{gravity,half,eyeHeight=EYE,bodyHeight=eyeHeight+.12}){
 let feet=base.floorAt(engine.camera.position.x,engine.camera.position.z,engine.camera.position.y-eyeHeight),velocity=0,onGround=true;
 // A raised passage and the lunar surface can share x/z. The feet height
 // selects the physically reachable layer at each movement and landing query.
 const floorAt=base.floorAt,playerRadius=.22,airStep=V(),moveVec=V(),rightVec=V(),old=V(),f=V(),r=V(),step=V(),delta=V();
 const grid=new Map(),cell=2,empty=[],moving=new Set(base.dynamicCollisionBoxes??[]);let gridLength=-1;
 function candidates(x,z){
  if(base.collisionCandidates)return base.collisionCandidates(x,z,playerRadius);
  if(gridLength!==engine.furniture.length){
   gridLength=engine.furniture.length;grid.clear();
   const dynamic=engine.furniture.filter(b=>moving.has(b));
   for(const b of engine.furniture){if(moving.has(b))continue;const x0=Math.floor((b.min.x-playerRadius)/cell),x1=Math.floor((b.max.x+playerRadius)/cell),z0=Math.floor((b.min.z-playerRadius)/cell),z1=Math.floor((b.max.z+playerRadius)/cell);
    if(!Number.isFinite(x0+x1+z0+z1))continue;
    for(let ix=x0;ix<=x1;ix++)for(let iz=z0;iz<=z1;iz++){const key=ix+100000*iz;if(!grid.has(key))grid.set(key,dynamic.slice());grid.get(key).push(b);}
   }
   empty.length=0;empty.push(...dynamic);
  }
  return grid.get(Math.floor(x/cell)+100000*Math.floor(z/cell))??empty;
 }
 function movementVector(){
  const has=(...codes)=>codes.some(c=>engine.keys.has(c));
  return moveVec.set(-Math.sin(engine.yaw),0,-Math.cos(engine.yaw)).multiplyScalar(Number(has('KeyW','ArrowUp'))-Number(has('KeyS','ArrowDown')))
   .addScaledVector(rightVec.set(Math.cos(engine.yaw),0,-Math.sin(engine.yaw)),Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft'))).normalize().multiplyScalar(engine.walkSpeed??WALK_SPEED);
 }
 function blocked(x,z,y){
  if(Math.hypot(x,z)>half-playerRadius||base.blocked(x,z,y))return true;
  if(floorAt(x,z,y)>y+.36)return true;
  return candidates(x,z).some(b=>{
   if(b.max.y<=y+.065||b.min.y>=y+bodyHeight)return false;
   const dx=x-THREE.MathUtils.clamp(x,b.min.x,b.max.x),dz=z-THREE.MathUtils.clamp(z,b.min.z,b.max.z);return dx*dx+dz*dz<playerRadius*playerRadius;
  });
 }
 engine.surfaceAirborne=()=>!onGround;
 engine.surfaceJump=()=>{if(onGround){airStep.copy(movementVector());velocity=2.15;onGround=false;}};
 engine.surfaceMovement=dt=>{
  const pos=engine.camera.position,keys=engine.keys,has=(...codes)=>codes.some(c=>keys.has(c));
  const fw=Number(has('KeyW','ArrowUp'))-Number(has('KeyS','ArrowDown')),st=Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft'));
  old.copy(pos);f.set(-Math.sin(engine.yaw),0,-Math.cos(engine.yaw));r.set(Math.cos(engine.yaw),0,-Math.sin(engine.yaw));step.copy(f).multiplyScalar(fw).addScaledVector(r,st);
  if(step.lengthSq())step.normalize().multiplyScalar((engine.walkSpeed??WALK_SPEED)*dt);
  const ground=floorAt(pos.x,pos.z,pos.y-eyeHeight); // external teleports and stacked levels
  if(Math.abs(pos.y-(feet+eyeHeight))>.5){feet=pos.y-eyeHeight;velocity=0;onGround=feet<=ground+.03;}
  if(!onGround){step.copy(airStep).multiplyScalar(dt);if(!blocked(pos.x+step.x,pos.z+step.z,feet)){pos.x+=step.x;pos.z+=step.z;}else airStep.set(0,0,0);}
  else {if(!blocked(pos.x+step.x,pos.z,feet))pos.x+=step.x;if(!blocked(pos.x,pos.z+step.z,feet))pos.z+=step.z;}
  let newGround=floorAt(pos.x,pos.z,feet);
  for(const b of candidates(pos.x,pos.z)){if(b.max.y<=feet+.065&&b.max.y>newGround&&pos.x>b.min.x-playerRadius&&pos.x<b.max.x+playerRadius&&pos.z>b.min.z-playerRadius&&pos.z<b.max.z+playerRadius)newGround=b.max.y;}
  if(onGround){if(newGround>=feet-.24){feet=newGround;velocity=0;}else {onGround=false;airStep.copy(movementVector());}}
  if(!onGround){feet+=velocity*dt-.5*gravity*dt*dt;velocity-=gravity*dt;if(feet<=newGround){feet=newGround;velocity=0;onGround=true;}}
  const cap=base.ceilingAt(pos.x,pos.z,feet)-bodyHeight;if(feet>cap){feet=Math.max(newGround,cap);velocity=Math.min(0,velocity);}
  pos.y=feet+eyeHeight;delta.copy(pos).sub(old);delta.y=0;const df=delta.dot(f),ds=delta.dot(r);
  if(fw>0)engine.motion.forward+=Math.max(0,df);if(fw<0)engine.motion.back+=Math.max(0,-df);if(st>0)engine.motion.right+=Math.max(0,ds);if(st<0)engine.motion.left+=Math.max(0,-ds);
  engine.applyView();
  if(!base.departure&&engine.state==='escaping'&&engine.doorOpen&&Math.abs(pos.x)<1.02&&old.z<=BASE.exit&&pos.z>BASE.exit)engine.beginExit();
 };
 return {blocked,get feet(){return feet;},get velocity(){return velocity;}};
}
