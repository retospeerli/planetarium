// Exterior-only station refit. Old pressure hull, doorway and collision volumes
// stay in place. Added hardware is attached to the existing structure.
import * as THREE from 'three';
import {panelMaps,disposeMaps} from './moon-pbr214.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI;
function projected(m,scale,dust){
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHullP;varying vec3 vHullN;').replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 hullP=modelMatrix*vec4(position,1.);
   vHullP=hullP.xyz;vHullN=normalize(mat3(modelMatrix)*normal);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vHullP;varying vec3 vHullN;
   vec3 hullWeights(){vec3 w=pow(abs(normalize(vHullN)),vec3(8.));return w/max(dot(w,vec3(1.)),.0001);}
   vec4 hullSample(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}`)
   .replace('#include <map_fragment>',`vec3 hullW=hullWeights();vec3 hullP=vHullP*${scale.toFixed(5)};
   vec4 hullColor=hullSample(map,hullP,hullW);
   diffuseColor*=hullColor;
   ${dust?'float hullDust=(1.-smoothstep(.25,1.65,vHullP.y))*(.70+.30*hullColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.205,.194),hullDust*.43);':''}`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness*hullSample(roughnessMap,hullP,hullW).g;`)
   .replace('#include <normal_fragment_maps>',`
    vec3 hn=normal;
    vec3 nx=texture2D(normalMap,hullP.zy).xyz*2.-1.,ny=texture2D(normalMap,hullP.xz).xyz*2.-1.,nz=texture2D(normalMap,hullP.xy).xyz*2.-1.;
    nx.xy*=normalScale;ny.xy*=normalScale;nz.xy*=normalScale;
    normal=normalize(getTangentFrame(-vViewPosition,hn,hullP.zy)*nx*hullW.x+getTangentFrame(-vViewPosition,hn,hullP.xz)*ny*hullW.y+getTangentFrame(-vViewPosition,hn,hullP.xy)*nz*hullW.z);`);
 };
 m.customProgramCacheKey=()=>`moon214-hull-${scale}-${dust}`;
}
function plate(w,h,r=.04){
 const x=w/2,y=h/2,s=new THREE.Shape();
 s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s;
}
export function upgradeMoonStation(level,renderer,envMap){
 const {base,departure,transfers,moonProgress}=level;
 const maps={panel:panelMaps(renderer,'panel'),mli:panelMaps(renderer,'mli'),metal:panelMaps(renderer,'metal')};
 const materialSet=new Set(),texSet=new Set(),geoSet=new Set(),groups=[],changes=[],hatchStates=[];
 function makeMat(color,metalness,roughness,extra={}){
  const m=new THREE.MeshStandardMaterial({color,metalness,roughness,envMap,envMapIntensity:1,...extra});materialSet.add(m);return m;
 }
 const pbrCache=new Map();
 function skin(kind,side=THREE.FrontSide){
  const key=kind+'-'+side;if(pbrCache.has(key))return pbrCache.get(key);
  const m=makeMat(0xffffff,kind==='metal'?.85:kind==='mli'?.35:.63,kind==='metal'?.54:kind==='mli'?.72:.76,{...maps[kind],normalScale:new THREE.Vector2(kind==='mli'?.58:.75,kind==='mli'?.58:.75),side});
  m.name='Artemis · '+kind;projected(m,kind==='metal'?.92:.70,kind!=='metal');pbrCache.set(key,m);return m;
 }
 const steel=makeMat(0xaeb8bc,.85,.30),dark=makeMat(0x253237,.63,.59),rubber=makeMat(0x171b1d,.03,.89),brushed=skin('metal'),gold=makeMat(0xb28d48,.79,.45),white=makeMat(0xd7dbd7,.27,.72),amber=makeMat(0xd49a33,.25,.55);
 const lens=makeMat(0x9ad1d7,.16,.17,{transparent:true,opacity:.29,depthWrite:false,side:THREE.DoubleSide});
 function mesh(parent,geo,mat,x=0,y=0,z=0,rotate=null,click=false){
  geoSet.add(geo);const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);if(rotate)o.rotation.set(...rotate);o.castShadow=true;o.receiveShadow=true;
  if(!click)o.raycast=()=>{};parent.add(o);return o;
 }
 const box=(p,w,h,d,m,x=0,y=0,z=0,click=false)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z,null,click);
 const torus=(p,r,t,m,x,y,z,click=false)=>mesh(p,new THREE.TorusGeometry(r,t,10,48),m,x,y,z,null,click);
 const cyl=(p,r,len,m,x,y,z,rot=[PI/2,0,0],click=false)=>mesh(p,new THREE.CylinderGeometry(r,r,len,24),m,x,y,z,rot,click);
 function line(p,a,b,r,m){const av=V(...a),bv=V(...b),d=bv.clone().sub(av),o=mesh(p,new THREE.CylinderGeometry(r,r,d.length(),14),m);o.position.copy(av).lerp(bv,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;}
 function batch(p,geo,mat,positions){
  geoSet.add(geo);const o=new THREE.InstancedMesh(geo,mat,positions.length),m=new THREE.Matrix4();
  positions.forEach((v,i)=>o.setMatrixAt(i,m.makeTranslation(...v)));o.instanceMatrix.needsUpdate=true;o.castShadow=o.receiveShadow=true;o.raycast=()=>{};p.add(o);return o;
 }
 function group(p,x=0,y=0,z=0,yaw=0){const g=new THREE.Group();g.name='Artemis · externe Hardware';g.position.set(x,y,z);g.rotation.y=yaw;p.add(g);groups.push(g);return g;}
 function setMat(o,m){changes.push([o,'material',o.material]);o.material=m;}
 function hide(o){changes.push([o,'visible',o.visible]);o.visible=false;}
 function faces(o,indices,kind='panel'){
  if(o.geometry?.type!=='BoxGeometry'||!indices.length)return;
  const materials=Array.isArray(o.material)?o.material.slice():Array(6).fill(o.material);
  for(const i of indices)materials[i]=skin(kind,materials[i].side);
  setMat(o,materials);
 }
 function extrudeFace(o,sign,kind='panel'){
  // Only the actual exterior triangles of the existing cut-out wall receive
  // the new metal skin. The interior face and window holes remain identical.
  const original=o.geometry,geo=original.clone(),n=geo.attributes.normal;
  if(geo.index||!n){geo.dispose();return;}
  geo.clearGroups();let start=0,last=-1;
  for(let i=0;i<n.count;i+=3){
   const slot=n.getZ(i)*sign>.85?1:0;
   if(last!==slot){if(i>start)geo.addGroup(start,i-start,last);start=i;last=slot;}
  }
  geo.addGroup(start,n.count-start,last);changes.push([o,'geometry',original]);geoSet.add(geo);o.geometry=geo;
  setMat(o,[o.material,skin(kind,o.material.side)]);
 }
 function label(p,w,h,x,y,z,title,sub='',type='normal'){
  const c=document.createElement('canvas');c.width=1024;c.height=Math.max(128,Math.round(1024*h/w));const ctx=c.getContext('2d'),W=c.width,H=c.height;
  ctx.fillStyle=type==='warning'?'#e4b84a':'#d6dcda';ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='#38484b';ctx.lineWidth=12;ctx.strokeRect(6,6,W-12,H-12);
  ctx.fillStyle=type==='warning'?'#20262a':'#243740';
  ctx.font='bold '+Math.round(H*(sub?.40:.66))+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,W*.5,H*(sub?.36:.5),W*.94);
  if(sub){ctx.font='600 '+Math.round(H*.25)+'px monospace';ctx.fillText(sub,W*.5,H*.76,W*.93);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;texSet.add(t);
  const m=makeMat(0xffffff,.12,.78,{map:t});const o=mesh(p,new THREE.PlaneGeometry(w,h),m,x,y,z);o.castShadow=false;return o;
 }
 function marking(p,w,h,x,y,z){
  const c=document.createElement('canvas');c.width=512;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#d4a439';ctx.fillRect(0,0,512,64);ctx.fillStyle='#242b2b';for(let i=-64;i<560;i+=56){ctx.beginPath();ctx.moveTo(i,64);ctx.lineTo(i+25,64);ctx.lineTo(i+75,0);ctx.lineTo(i+50,0);ctx.fill();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;texSet.add(t);const m=makeMat(0xffffff,.1,.8,{map:t});const o=mesh(p,new THREE.PlaneGeometry(w,h),m,x,y,z);o.castShadow=false;return o;
 }
 function fasteners(p,w,h,z=.05,n=5){
  const a=[];for(let i=0;i<n;i++){const x=-w/2+.05+i*(w-.1)/(n-1);a.push([x,-h/2+.048,z],[x,h/2-.048,z]);}
  for(let i=1;i<4;i++)for(const s of [-1,1])a.push([s*(w/2-.05),-h/2+h*i/4,z]);
  const geo=new THREE.CylinderGeometry(.022,.022,.014,6);geo.rotateX(PI/2);batch(p,geo,steel,a);
 }
 function radiator(p,w,h,x,y,z){
  const g=group(p,x,y,z);box(g,w+.08,h+.08,.075,dark);box(g,w,h,.06,white,0,0,.06);
  const positions=[];for(let i=0;i<Math.round(w/.065);i++)positions.push([-w/2+.03+i*.065,0,.10]);
  batch(g,new THREE.BoxGeometry(.020,h-.10,.095),steel,positions);
  for(const s of [-1,1])box(g,w+.04,.045,.13,brushed,0,s*(h/2-.025),.09);
  fasteners(g,w,h,.11,6);return g;
 }
 function cabinet(p,w,h,x,y,z,id){
  const g=group(p,x,y,z);box(g,w,h,.085,dark);box(g,w-.045,h-.045,.065,brushed,0,0,.067);
  fasteners(g,w,h,.11,5);box(g,.17,.032,.065,dark,w*.25,0,.133);
  box(g,.04,.09,.035,steel,w*.25-.07,0,.15);box(g,.04,.09,.035,steel,w*.25+.07,0,.15);
  label(g,w*.66,.105,-w*.09,h*.27,.104,id,'THERMAL / POWER');
  marking(g,w*.80,.045,0,-h*.37,.106);return g;
 }
 function pipeRun(p,x0,x1,y,r,material){
  const z=.16;line(p,[x0,y,z],[x1,y,z],r,material);
  const flanges=[],brackets=[];
  for(let x=x0+.18;x<x1-.08;x+=.63){flanges.push([x,y,z]);brackets.push([x,y,.062]);}
  if(flanges.length){
   batch(p,new THREE.CylinderGeometry(r*1.43,r*1.43,.047,16).rotateZ(PI/2),steel,flanges);
   batch(p,new THREE.BoxGeometry(.065,r*3,.13),dark,brackets);
  }
  for(const [x,sign] of [[x0,1],[x1,-1]]){
   const path=new THREE.CatmullRomCurve3([V(x+sign*.14,y,z),V(x,y,z),V(x-sign*.05,y+.055,z),V(x-sign*.05,y+.16,z),V(x-sign*.05,y+.16,.03)]);
   mesh(p,new THREE.TubeGeometry(path,16,r,12,false),material);
  }
 }
 function positionLamp(p,x,y,z){
  const m=makeMat(0xf1c581,.15,.35,{emissive:0xffc76a,emissiveIntensity:.65});
  box(p,.14,.13,.08,dark,x,y,z);cyl(p,.053,.042,m,x,y,z+.045);
  // Emissive lens only: never add a new light or alter vacuum illumination.
 }
 const B=base.root,F=.36;
 // Pressure module shells: marked outside faces only; retain all internal
 // structural material references and physically cut round windows.
 for(const o of B.children.slice()){
  if(o.isMesh){
   const mark=o.userData.lunarExterior,par=o.geometry?.parameters??{},x=o.position.x,z=o.position.z;
   if(Array.isArray(mark)&&!(z>19.25&&z<19.4&&x>1.3&&x<3.2))faces(o,mark);
   else if(mark===true&&o.geometry.type==='BufferGeometry'&&o.material?.map)setMat(o,skin('mli',o.material.side));
   else if(mark===true&&o.geometry.type==='SphereGeometry'&&o.material?.map)setMat(o,skin('mli',o.material.side));
   else if(mark===true&&par.height===.23&&z<20)faces(o,[2],'mli');
   else if(Math.abs(x-3.07)<.015&&Math.abs(z-18)<.03&&par.width===.20&&par.height>2.3)faces(o,[0]);
   else if(Math.abs(x-2.19)<.015&&Math.abs(z-16.68)<.03&&par.depth===.20)faces(o,[5]);
  }else if(o.name==='Druckwand mit Bullaugen'){
   const sign=Math.abs(o.rotation.y)>1?Math.sign(o.position.x):(o.position.z<27?-1:1);
   for(const child of o.children)if(child.isMesh&&child.geometry.type==='ExtrudeGeometry')extrudeFace(child,sign);
  }
 }
 const outer=base.airGates?.[0]?.round;
 if(outer){
  // Only the outward-facing door inset travels with the original hinge.
  for(const o of outer.leaf.children)if(o.isMesh&&o.geometry.type==='CylinderGeometry'&&o.position.z<-.09&&o.geometry.parameters.radiusTop>.8)setMat(o,skin('metal'));
  const g=group(outer.leaf,0,0,-.15,PI);
  label(g,.86,.16,0,.67,.015,'AIRLOCK 01','VACUUM / PRESSURE');
  marking(g,.96,.055,0,-.70,.015);
  for(const o of base.airGates[0].group.children)if(o.isMesh&&o.geometry.type==='ExtrudeGeometry')extrudeFace(o,-1);
 }
 // Front module hull plates sit between the existing round windows.
 for(const cx of [-6.30,6.30]){
  const g=group(B,cx,F,19.878,PI);
  label(g,1.14,.35,0,1.90,.02,cx<0?'NASA  /  ARTEMIS':'ESA  /  LUNAR LAB',cx<0?'HABITAT 01':'HABITAT 03');
  cabinet(g,.78,.56,0,.83,.04,'ECLSS');
  pipeRun(g,-2.62,2.62,.27,.042,gold);pipeRun(g,-2.55,2.55,.43,.033,brushed);
  for(const x of [-2.75,2.75])positionLamp(g,x,2.14,.03);
  // Rim-protected thermal blanket upper fascia, away from window openings.
  label(g,1.40,.13,0,2.29,.015,'MICROMETEOROID SHIELD');
  // Low-profile Whipple shield plate on the opaque bay, bolted to standoffs.
  const shield=group(g,0,1.48,.045);
  box(shield,1.05,.37,.038,dark);
  box(shield,1.00,.33,.04,skin('mli'),0,0,.047);
  fasteners(shield,.99,.33,.071,4);
 }
 // Main airlock recess: hazard and technical markings do not encroach on
 // the moving door, pressure lever, button or the ramp.
 const lock=group(B,2.19,F,16.556,PI);
 cabinet(lock,1.16,.67,0,1.05,.04,'O₂ / N₂');
 label(lock,1.53,.35,0,2.02,.015,'CAUTION · AIRLOCK','PRESSURE VESSEL','warning');
 marking(lock,1.45,.075,0,.32,.015);
 positionLamp(lock,.68,2.31,.02);
 // Side utility services only across the existing opaque equipment bays.
 for(const sign of [-1,1]){
  const side=group(B,sign*9.56,F,26.65,sign*PI/2);
  radiator(side,2.62,1.07,0,1.34,.29);
  for(const x of [-1.20,1.20])for(const y of [.90,1.78])box(side,.13,.12,.35,steel,x,y,.165);
  for(const x of [-1.48,1.48])positionLamp(side,x,2.18,.025);
  cabinet(side,.68,.44,-3.18,.77,.025,'COOLANT');
  cabinet(side,.68,.44,3.39,.77,.025,'DATA BUS');
  pipeRun(side,-5.7,5.7,.54,.043,brushed);
  pipeRun(side,-5.45,5.45,.37,.050,gold);
 }
 // Back of habitat. Keep entire sample door operating envelopes and central
 // transfer entrance clear; services are above/between and on opposite bay.
 const rear=group(B,6.30,F,34.125,0);
 radiator(rear,2.65,1.05,-.82,1.48,.045);
 cabinet(rear,1.04,.80,1.62,1.46,.045,'SAMPLE LAB');
 pipeRun(rear,-2.60,2.60,.32,.05,brushed);
 label(rear,2.15,.25,0,2.23,.025,'LUNAR RESEARCH MODULE','THERMAL CONTROL');
 const samples=group(B,-6.70,F,34.14,0);
 label(samples,4.96,.28,.03,2.09,.025,'SAMPLE TRANSFER  /  GEOLOGY','VACUUM SIDE · SEALED CHAMBERS');
 // The large pressure/stairway block and raised transfer tunnel.
 const D=departure.root,U=departure.upper,roof=U+2.68,zw=44.8,h=1.35;
 for(const o of D.children.slice()){
  if(!o.isMesh||o.userData.lunarExterior!==true||o.material?.transparent)continue;
  const p=o.geometry?.parameters??{},x=o.position.x,z=o.position.z,y=o.position.y;
  if(o.geometry.type==='BufferGeometry'){setMat(o,skin('mli',o.material.side));continue;}
  if(o.geometry.type!=='BoxGeometry')continue;
  if(p.height>2.6&&p.width<.30&&p.depth>3&&Math.abs(x)>1.3&&Math.abs(x)<1.6)faces(o,[x<0?1:0]);
  else if(p.height>2.6&&p.depth<.30&&z>45.9)faces(o,[4]);
  else if(p.height>1&&p.depth<.30&&z>33.9&&z<34.25)faces(o,[5]);
  else if(p.height<.25&&y>roof-.05&&p.width>2)faces(o,[2],'mli');
  else if(p.depth<.30&&x>1.6&&Math.abs(z-zw)>1.3&&Math.abs(z-zw)<1.6&&p.width>1)faces(o,[z<zw?5:4]);
  else if(p.width<.30&&x>27.5)faces(o,[0]);
 }
 // Massive empty block gains genuine services, mounted supports, shields
 // and radiators. Nothing protrudes into a walkable corridor or the doors.
 for(const sign of [-1,1]){
  const length=sign<0?12.15:9.35,center=34+length/2;
  const flank=group(D,sign*1.57,0,center,sign*PI/2);
  for(const x of [-length*.35,-length*.05,length*.23]){
   cabinet(flank,1.05,1.20,x,1.42,.03,'SERVICE');
   box(flank,1.12,1.20,.065,skin('mli'),x,3.68,.035);
   fasteners(group(flank,x,3.68,.035),1.12,1.2,.04,5);
  }
  radiator(flank,2.05,1.55,length*.23,4.0,.10);
  pipeRun(flank,-length*.43,length*.43,.49,.063,brushed);pipeRun(flank,-length*.39,length*.39,.72,.057,gold);
  for(const x of [-length*.40,length*.40]){
   line(flank,[x,.28,.025],[x+.34,2.7,.065],.065,steel);
   positionLamp(flank,x,roof-.21,.03);
  }
  label(flank,2.66,.45,0,roof-.52,.025,'ARTEMIS  /  TRANSFER','PRESSURIZED ACCESS · SERVICE');
 }
 const end=group(D,0,0,46.357,0);
 radiator(end,2.12,1.48,0,3.83,.065);cabinet(end,1.35,1.20,0,1.52,.055,'CRYO CONTROL');
 pipeRun(end,-1.12,1.12,.54,.055,brushed);
 label(end,2.54,.39,0,roof-.48,.025,'TRANSFER MODULE','CAUTION · PRESSURE','warning');positionLamp(end,-1.18,roof-.25,.04);positionLamp(end,1.18,roof-.25,.04);
 // The raised corridor lower band receives the existing material upgrade and
 // subtle physical cabling. Do not obscure its actual transparent windows.
 for(const sign of [-1,1]){
  const g=group(D,14.3,U,zw+sign*1.57,sign>0?0:PI);
  pipeRun(g,-12.0,12.0,.21,.048,gold);
  for(const x of [-8,-2,4,10]){label(g,.88,.14,x,.70,.015,'PRESSURE LINE');positionLamp(g,x,.47,.035);}
 }

 // Sample chamber visual-only rebuild. Original chamber and click target
 // remain registered; existing animation continues rotating the same hinge.
 for(const [i,hatch] of transfers.entries()){
  const g=hatch.root,hinge=hatch.door,door=hinge.children.find(o=>o.isGroup),chamber=g.children.find(o=>o.isGroup&&o!==hinge);
  if(!door||!chamber)continue;
  for(const o of chamber.children)if(o.isMesh)setMat(o,o.geometry.parameters?.depth>.1?brushed:dark);
  for(const o of door.children.slice())hide(o);
  for(const o of g.children.slice())if(o.isMesh&&o.geometry?.parameters?.width===.16&&o.geometry.parameters.height===.045)hide(o);
  // New leaf has a genuine cutout through its metal face.
  const frame=group(door);const shape=plate(.99,.65,.065),hole=new THREE.Path();hole.absarc(-.285,.07,.117,0,2*PI,true);shape.holes.push(hole);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.085,bevelEnabled:true,bevelSize:.009,bevelThickness:.008,bevelSegments:2,curveSegments:32});geo.translate(0,0,-.04);
  mesh(frame,geo,brushed,0,0,0,null,true);
  torus(frame,.133,.023,steel,-.285,.07,.061,true);torus(frame,.112,.010,rubber,-.285,.07,.073,true);
  const glass=mesh(frame,new THREE.CircleGeometry(.111,48),lens,-.285,.07,.074,null,true);glass.castShadow=false;
  // O-ring seated on the chamber's fixed rim and hinge pins on the leaf.
  const stationary=group(g);
  const rimShape=plate(1.19,.79,.07),rimHole=plate(1.05,.65,.055);rimShape.holes.push(rimHole);
  const rimGeo=new THREE.ExtrudeGeometry(rimShape,{depth:.035,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2,curveSegments:12});mesh(stationary,rimGeo,brushed,0,0,.268);
  fasteners(group(stationary,0,0,.305),1.18,.77,.015,7);
  const sealShape=plate(1.05,.69,.065),sealHole=plate(.99,.63,.055);sealShape.holes.push(sealHole);
  const gasket=new THREE.ExtrudeGeometry(sealShape,{depth:.020,bevelEnabled:false,curveSegments:10});mesh(stationary,gasket,rubber,0,0,.293);
  for(const x of [-.47,.47])cyl(stationary,.045,.12,steel,x,.335,.337,[0,0,PI/2]);
  const f=group(frame,0,0,.061);fasteners(f,.91,.60,.012,7);
  // Physical handwheel, radial spokes and locking spindle. All move with leaf.
  const wheel=group(frame,-.245,-.164,.101);
  cyl(wheel,.048,.10,dark,0,0,.02);torus(wheel,.093,.016,steel,0,0,.060,true);
  for(let j=0;j<5;j++){const a=j*PI*2/5,o=box(wheel,.023,.087,.018,steel,Math.sin(a)*.042,Math.cos(a)*.042,.060,true);o.rotation.z=-a;}
  cyl(wheel,.023,.023,steel,0,0,.080);
  // Flush LCD, readable at the player's existing interaction distance.
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const ctx=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;texSet.add(tex);
  const monitor=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});materialSet.add(monitor);
  box(frame,.45,.245,.035,dark,.225,.10,.068,true);
  const screen=mesh(frame,new THREE.PlaneGeometry(.415,.208),monitor,.225,.10,.089,null,true);screen.castShadow=false;
  marking(frame,.40,.048,.22,-.13,.058);label(frame,.40,.088,.22,-.23,.058,'CAUTION','PRESSURE LOCK','warning');
  const ledMat=makeMat(0x4bbd88,.18,.34,{emissive:0x2caf76,emissiveIntensity:.9});
  cyl(frame,.023,.022,ledMat,.415,.262,.069);cyl(frame,.013,.025,amber,.355,.262,.068);
  let last='';
  hatchStates.push(()=>{const phase=hatch.phase,count=moonProgress.sampleAt(i)===null?0:1,state=phase==='idle'?'VACUUM SEALED':phase==='sealed'?'PRESSURIZED':phase==='closing'?'CLOSING / SEALING':phase==='opening'?'OPENING':'TRANSFER';
   const key=state+count;if(key===last)return;last=key;const ok=phase==='idle',col=ok?'#7cf2bb':'#ffd37e';
   ctx.fillStyle='#101c23';ctx.fillRect(0,0,1024,512);ctx.strokeStyle='#647f87';ctx.lineWidth=8;ctx.strokeRect(6,6,1012,500);
   ctx.fillStyle='#95a9b1';ctx.textBaseline='middle';ctx.font='bold 85px monospace';ctx.fillText('CHAMBER '+(i+1),49,75);
   ctx.fillStyle='#e9fcff';ctx.font='bold 153px monospace';ctx.fillText(count+'/1',50,246);
   ctx.fillStyle=col;ctx.font='bold 63px monospace';ctx.fillText(state,48,417,930);ctx.fillRect(48,335,928,5);tex.needsUpdate=true;
   ledMat.color.setHex(ok?0x45c58c:0xe7a64c);ledMat.emissive.setHex(ok?0x2bba78:0xe79a32);
  });
 }
 hatchStates.forEach(f=>f());
 return {update(){hatchStates.forEach(f=>f());},dispose(){
  for(let i=changes.length-1;i>=0;i--){const [o,k,v]=changes[i];o[k]=v;}
  for(const g of groups)g.removeFromParent();
  for(const g of geoSet)g.dispose();for(const m of materialSet)m.dispose();for(const t of texSet)t.dispose();for(const m of Object.values(maps))disposeMaps(m);
 }};
}
