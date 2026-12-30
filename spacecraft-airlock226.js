// V2.26: visual-only pressure bulkhead kit. No collision, trigger or progression code.
import * as THREE from 'three';

export const CHAPTERS=Object.freeze([
 '1. Die Erde und das Weltall','2. Erde, Sonne und Mond','3. Das Sonnensystem',
 '4. Der Mond','5. Meteoriten und Asteroiden','6. Der Mars','7. Weltraumforschung','8. Das Finale'
]);
export const chapterTitle=n=>CHAPTERS[n-1]??(n===0?'Einführung':'');
const clamp=THREE.MathUtils.clamp,PI=Math.PI;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function texture(c,srgb=false){const t=new THREE.CanvasTexture(c);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
let maps;
function steelMaps(){
 if(maps)return maps;
 const N=1024,h=new Float32Array(N*N),r=rng(224),lines=Float32Array.from({length:N},()=>r()-.5);
 const normal=canvas(N,N),rough=canvas(N,N),nc=normal.getContext('2d'),rc=rough.getContext('2d'),ni=nc.createImageData(N,N),ri=rc.createImageData(N,N);
 // Anisotropic brushed machining marks, fine panel edge relief and tiny stamped fasteners.
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const sx=Math.min(x,N-1-x),sy=Math.min(y,N-1-y),edge=Math.min(sx,sy);
  const seam=Math.exp(-Math.pow((edge-18)/2.8,2)),rib=Math.exp(-Math.pow((edge-32)/7,2));
  const a=Math.min(Math.abs((x+48)%96-48),48),b=Math.min(Math.abs((y+48)%96-48),48);
  const rivet=Math.max(Math.exp(-(a*a+(sy-11)**2)/17),Math.exp(-(b*b+(sx-11)**2)/17));
  const v=.018*lines[y]+.007*Math.sin(y*1.53+x*.008)+.004*Math.sin(y*3.1+x*.023)+.006*(r()-.5);
  h[y*N+x]=v-.026*seam+.038*rib+.036*rivet;
  const q=(y*N+x)*4,c=clamp(Math.round(214+lines[y]*22+r()*13-18*rivet+12*seam),0,255);
  ri.data[q]=ri.data[q+1]=ri.data[q+2]=c;ri.data[q+3]=255;
 }
 const get=(x,y)=>h[((y+N)%N)*N+(x+N)%N];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const dx=(get(x-1,y-1)+2*get(x-1,y)+get(x-1,y+1)-get(x+1,y-1)-2*get(x+1,y)-get(x+1,y+1))*2.8;
  const dy=(get(x-1,y+1)+2*get(x,y+1)+get(x+1,y+1)-get(x-1,y-1)-2*get(x,y-1)-get(x+1,y-1))*2.8;
  const l=Math.hypot(dx,dy,1),i=(y*N+x)*4;
  ni.data[i]=Math.round((.5+.5*dx/l)*255);ni.data[i+1]=Math.round((.5+.5*dy/l)*255);ni.data[i+2]=Math.round((.5+.5/l)*255);ni.data[i+3]=255;
 }
 nc.putImageData(ni,0,0);rc.putImageData(ri,0,0);
 const normalMap=texture(normal),roughnessMap=texture(rough);
 normalMap.wrapS=normalMap.wrapT=roughnessMap.wrapS=roughnessMap.wrapT=THREE.RepeatWrapping;
 // Local reflection environment: only metal on this door, never the scene or other exhibits.
 const e=canvas(1024,512),ctx=e.getContext('2d'),g=ctx.createLinearGradient(0,0,0,512);
 g.addColorStop(0,'#b9c9d4');g.addColorStop(.28,'#768694');g.addColorStop(.5,'#39434c');g.addColorStop(1,'#65737e');ctx.fillStyle=g;ctx.fillRect(0,0,1024,512);
 for(const [x,y,w,h] of [[75,50,150,100],[435,64,200,76],[785,135,85,135]]){
  const s=ctx.createRadialGradient(x+w/2,y+h/2,0,x+w/2,y+h/2,Math.max(w,h)*.85);s.addColorStop(0,'#ffffff');s.addColorStop(.35,'#e4ecf2');s.addColorStop(1,'#b9c9d400');ctx.fillStyle=s;ctx.fillRect(x-w,y-h,w*3,h*3);
 }
 const envMap=texture(e,true);envMap.mapping=THREE.EquirectangularReflectionMapping;
 return maps={normalMap,roughnessMap,envMap};
}
function materials(){
 const m=steelMaps(),base={envMap:m.envMap,envMapIntensity:1.5};
 return {
  metal:new THREE.MeshPhysicalMaterial({color:0xd8dde4,metalness:.92,roughness:.22,clearcoat:.4,...base,normalMap:m.normalMap,roughnessMap:m.roughnessMap,normalScale:new THREE.Vector2(.42,.42)}),
  trim:new THREE.MeshPhysicalMaterial({color:0xadb9c3,metalness:.9,roughness:.29,clearcoat:.2,...base}),
  bright:new THREE.MeshPhysicalMaterial({color:0xe1e8ef,metalness:.94,roughness:.20,...base}),
  dark:new THREE.MeshStandardMaterial({color:0x242d34,metalness:.4,roughness:.47}),
  yellow:new THREE.MeshStandardMaterial({color:0xe8b838,metalness:.55,roughness:.38}),
  blue:new THREE.MeshStandardMaterial({color:0x277cab,metalness:.6,roughness:.35}),
  white:new THREE.MeshBasicMaterial({color:0xe1f5ff,toneMapped:false}),
  rubber:new THREE.MeshStandardMaterial({color:0x101619,roughness:.87}),
  glass:new THREE.MeshPhysicalMaterial({color:0xb6e2e6,metalness:0,transmission:0,roughness:.10,ior:1.5,thickness:.06,transparent:true,opacity:.16,depthWrite:false,...base})
 };
}
function mesh(parent,geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=false;parent.add(o);return o;}
const box=(p,w,h,d,m,x=0,y=0,z=0)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
function group(p,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);p?.add(g);return g;}
function cylinder(p,r,h,m,x,y,z,axis='y',segments=32){const o=mesh(p,new THREE.CylinderGeometry(r,r,h,segments),m,x,y,z);if(axis==='z')o.rotation.x=PI/2;if(axis==='x')o.rotation.z=PI/2;return o;}
function ring(p,r,t,m,x,y,z){return mesh(p,new THREE.TorusGeometry(r,t,12,64),m,x,y,z);}
function chamfer(w,h,c){
 const s=new THREE.Shape(),x=w/2,y=h/2,r=Math.min(c,x*.7,y*.7);
 s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);s.closePath();return s;
}
function extrude(s,depth,bevel=.015){const g=new THREE.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:48,steps:1});g.translate(0,0,-depth/2+bevel);return g;}
function bevelRail(p,w,h,d,m,x,y,z){const bevel=Math.min(.014,w*.045,h*.045);return mesh(p,extrude(chamfer(w-2*bevel,h-2*bevel,Math.min(.045,w*.14,h*.14)),d,bevel),m,x,y,z);}
function hexBolts(parent,points,m,r=.022,depth=.018){
 const o=new THREE.InstancedMesh(new THREE.CylinderGeometry(r,r,depth,6),m,points.length);
 const dummy=new THREE.Object3D();points.forEach(([x,y,z,face=1],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(face*PI/2,0,i*.43);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);});o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();o.castShadow=o.receiveShadow=false;parent.add(o);return o;
}
function display(parent,w,h,mat,x,y,z,face=1){
 const g=group(parent,x,y,z);g.rotation.y=face===1?0:PI;
 box(g,w+.035,h+.035,.045,mat.trim);
 box(g,w,h,.048,mat.dark,0,0,.014);
 const c=canvas(1024,256),ctx=c.getContext('2d'),tex=texture(c,true);
 const plane=mesh(g,new THREE.PlaneGeometry(w-.028,h-.026),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),0,0,.040);plane.castShadow=plane.receiveShadow=false;
 function set(kicker,title){
  ctx.fillStyle='#08131b';ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#526c7d';ctx.lineWidth=3;ctx.strokeRect(8,8,1008,240);
  // Compensate for each real display aspect ratio; text is not distorted
  // when a narrow corridor needs an especially low header.
  const scale=4*(h-.026)/(w-.028);ctx.save();ctx.translate(512,0);ctx.scale(scale,1);ctx.textAlign='center';ctx.textBaseline='middle';
  const fit=(text,max,start,min,weight)=>{let size=start;for(;size>min;size-=2){ctx.font=weight+' '+size+'px Arial, sans-serif';if(ctx.measureText(text).width<max/scale)break;}return size;};
  if(w/h>7){
   const line=kicker+' '+title;fit(line,940,154,40,'700');ctx.fillStyle='#f0f6fa';ctx.fillText(line,0,128);
  }else{
   fit(kicker,940,36,18,'700');ctx.fillStyle='#90d2df';ctx.fillText(kicker,0,65);
   fit(title,942,76,20,'700');ctx.fillStyle='#f0f6fa';ctx.fillText(title,0,161);
  }
  ctx.restore();
  tex.needsUpdate=true;g.userData.label=kicker+' '+title;
 }
 return {g,set};
}
function wheel(parent,x,y,z,face,m,r){
 const base=group(parent,x,y,z);base.rotation.y=face===1?0:PI;
 cylinder(base,r*.39,.045,m.dark,0,0,.006,'z');cylinder(base,r*.29,.09,m.trim,0,0,.05,'z');
 const rotor=group(base,0,0,.08);
 ring(rotor,r,.020,m.bright,0,0,0);cylinder(rotor,r*.23,.055,m.bright,0,0,0,'z');
 for(let i=0;i<5;i++){const a=i*2*PI/5;const b=box(rotor,r*.80,.027,.029,m.trim,Math.cos(a)*r*.47,Math.sin(a)*r*.47,0);b.rotation.z=a;}
 cylinder(rotor,.044,.075,m.bright,r*.76,r*.46,.046,'z',12);
 return rotor;
}
function leaf(parent,w,h,m,{face=1,label=true}={}){
 const g=group(parent),depth=.18,z=.09,eye=Math.min(1.68,h*.69),r=Math.min(w*.25,.34,h*.16),center=0;
 const s=chamfer(w-.035,h-.04,Math.min(.17,w*.12)),hole=new THREE.Path();hole.absarc(center,eye-h/2,r,0,2*PI,true);s.holes.push(hole);
 const panel=mesh(g,extrude(s,depth,.018),m.metal,0,h/2,0);panel.name='Druckschott · echtes Bullaugen-Loch';panel.castShadow=true;panel.receiveShadow=true;
 const points=[];
 for(const side of [-1,1]){
  const f=side;ring(g,r+.023,.042,m.yellow,center,eye,f*(z+.006));ring(g,r-.009,.014,m.bright,center,eye,f*(z+.035));ring(g,r-.037,.012,m.rubber,center,eye,f*(z+.032));
  for(let i=0;i<12;i++){const a=i*2*PI/12;points.push([center+(r+.037)*Math.cos(a),eye+(r+.037)*Math.sin(a),f*(z+.048),f]);}
  for(let y=.17;y<h-.12;y+=.25)for(const q of [-1,1])points.push([q*(w/2-.075),y,f*(z+.015),f]);
  for(let x=-w/2+.16;x<w/2-.1;x+=.25)for(const y of [.075,h-.075])points.push([x,y,f*(z+.015),f]);
  for(const y of [.20,h-.18])bevelRail(g,w-.20,.085,.045,m.trim,0,y,f*(z+.016));
  // Structural asymmetric pressed ribs below sight window; visual relief, not painted triangles.
  for(const sign of [-1,1]){
   const bar=bevelRail(g,w*.37,.075,.044,m.trim,sign*w*.23,h*.29,f*(z+.028));bar.rotation.z=sign*.58;
   const foot=bevelRail(g,w*.19,.17,.04,m.dark,sign*w*.31,h*.14,f*(z+.033));
   for(let i=0;i<4;i++){const stripe=box(g,.032,.115,.009,m.yellow,sign*w*.31+(i-1.5)*.042,h*.14,f*(z+.059));stripe.rotation.z=-.55;}
  }
 }
 hexBolts(g,points,m.bright,Math.min(.019,w*.018),.016);
 const glass=cylinder(g,r-.026,.055,m.glass,center,eye,0,'z',64);glass.castShadow=false;glass.name='Transparentes Druckfenster';
 const displays=[],wheels=[],bolts=[];
 const fy=Math.max(.63,eye-r-.38),ph=Math.min(.35,h*.16),pw=Math.min(w-.21,w>1.4?w*.57:1.73);
 for(const side of [face,-face]){
  if(label)displays.push(display(g,pw,ph,m,0,fy,side*(z+.042),side));
  const rw=Math.min(.17,w*.15);
  if(w>1.4)wheels.push(wheel(g,side*(w/2-.24),Math.min(1.12,eye-.36),side*(z+.025),side,m,rw));
  else if(!label)wheels.push(wheel(g,0,1.01,side*(z+.025),side,m,rw));
 }
 for(const q of [-1,1])for(const y of [.43,h-.46]){
  const b=cylinder(g,.046,.115,m.bright,q*(w/2-.047),y,0,'x',20);bolts.push([b,b.position.x,q]);
 }
 return {g,displays,wheels,bolts};
}
function batchDoorDetails(root,dynamic=new Set()){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),batches=new Map(),unitBox=new THREE.BoxGeometry(1,1,1),unitCyl=new THREE.CylinderGeometry(.5,.5,1,20);
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.material.transparent||Array.isArray(o.material)||o.castShadow)return;
  for(let p=o;p&&p!==root;p=p.parent)if(dynamic.has(p))return;
  const p=o.geometry.parameters,t=o.geometry.type;let g,scale;
  if(t==='BoxGeometry'){g=unitBox;scale=new THREE.Matrix4().makeScale(p.width,p.height,p.depth);}
  else if(t==='CylinderGeometry'&&p.radiusTop===p.radiusBottom&&p.radialSegments>=12){g=unitCyl;scale=new THREE.Matrix4().makeScale(p.radiusTop*2,p.height,p.radiusTop*2);}
  else return;
  const key=g.uuid+o.material.uuid;
  if(!batches.has(key))batches.set(key,{g,m:o.material,list:[]});
  batches.get(key).list.push({o,matrix:new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld).multiply(scale)});
 });
 for(const {g,m,list} of batches.values()){
  if(list.length<2)continue;
  const instance=new THREE.InstancedMesh(g,m,list.length);list.forEach(({o,matrix},i)=>{instance.setMatrixAt(i,matrix);o.removeFromParent();});
  instance.castShadow=instance.receiveShadow=false;instance.instanceMatrix.needsUpdate=true;instance.computeBoundingSphere();instance.raycast=()=>{};root.add(instance);
 }
}
// The returned groups are presentation only. The caller attaches them to its existing movement pivots.
export function createSpacecraftAirlockDoor(currentLevelIndex,nextLevelIndex,{width=2.65,height=3.65,split=false,face=1,headerHeight=.60,headerWidth=width+.12,headerY=height+.49,frameWidth=.24,transit=false,localLabel=null}={}){
 split=false;const m=materials(),frame=group(null),parts=[],allDisplays=[],leds=[];
 frame.name='Raumfahrt-Druckschott · Rahmen';
 const outer=width+frameWidth*2,top=height+.13;
 // Existing doorway stays open; frame is three separate rails, not an invisible slab.
 for(const s of [-1,1]){
  const x=s*(width/2+frameWidth/2-.018);
  bevelRail(frame,frameWidth,height+.20,.29,m.trim,x,(height+.20)/2,0);
  bevelRail(frame,frameWidth*.63,height+.16,.065,m.metal,x,(height+.16)/2,.105);
  box(frame,.038,height-.02,.055,m.rubber,s*(width/2+.011),height/2,.084);
  box(frame,.038,height-.02,.055,m.rubber,s*(width/2+.011),height/2,-.084);
 }
 bevelRail(frame,outer,.20,.29,m.trim,0,top,0);bevelRail(frame,outer-.07,.121,.062,m.metal,0,top,.105);
 box(frame,width,.038,.047,m.rubber,0,height+.013,.086);
 const fp=[];
 for(const side of [-1,1])for(const s of [-1,1])for(let y=.15;y<height;y+=.25)fp.push([s*(width/2+frameWidth*.5-.018),y,side*.15,side]);
 for(const side of [-1,1])for(let x=-width/2;x<=width/2;x+=.24)fp.push([x,top,side*.15,side]);
 hexBolts(frame,fp,m.bright,.023,.022);
 if(true)for(const y of [.46,height*.50,height-.45]){
  const x=-width/2-.015; cylinder(frame,.087,.29,m.trim,x,y,0);cylinder(frame,.045,.37,m.bright,x,y,0);for(const s of [-1,1])cylinder(frame,.096,.035,m.bright,x,y+s*.125,0);
 }
 else for(const s of [-1,1])for(const y of [.34,height-.34])cylinder(frame,.06,.17,m.bright,s*(width/2+.05),y,0,'x');
 // Layered tapered shoulders, hydraulic actuator, handrails and safety catches.
 for(const side of [-1,1])for(const f of [-1,1]){
  const x=side*(width/2+frameWidth*.53);
  const shape=new THREE.Shape(),ww=frameWidth*.81,hh=height*.80;
  shape.moveTo(-ww*.35,-hh*.5);shape.lineTo(ww*.50,-hh*.5);shape.lineTo(ww*.36,hh*.5);shape.lineTo(-ww*.47,hh*.5);shape.closePath();
  mesh(frame,extrude(shape,.062,.009),m.dark,x,height*.51,f*.171);
  for(const y of [.29,height*.77]){
   bevelRail(frame,frameWidth*.84,.15,.085,m.trim,x,y,f*.205);
   box(frame,frameWidth*.68,.04,.08,m.yellow,x,y+.035,f*.251);
  }
  cylinder(frame,.045,height*.27,m.dark,x,height*.39,f*.23);cylinder(frame,.025,height*.24,m.bright,x,height*.60,f*.23);
  for(const y of [height*.25,height*.52,height*.72])cylinder(frame,.059,.045,m.trim,x,y,f*.23);
  const handle=group(frame,x,height*.61,f*.30);cylinder(handle,.021,height*.22,m.blue,0,0,0);
  for(const y of [-height*.11,height*.11])cylinder(handle,.020,.085,m.blue,0,y,-f*.043,'z');
  const vent=group(frame,x,height*.88,f*.215);
  for(let i=0;i<6;i++)box(vent,frameWidth*.64,.025,.012,m.rubber,0,(i-2.5)*.032,0);
 }
 for(const f of [-1,1]){box(frame,width*.68,.042,.037,m.white,0,height+.065,f*.17);}
 const hDisplay=display(frame,headerWidth,headerHeight,m,0,headerY,face*.21,face);
 // Red/green status in the upper rail, not an extra sign.
 for(const s of [-1,1])for(const f of [-1,1]){
  const lm=new THREE.MeshStandardMaterial({color:0xb92a24,emissive:0xff251e,emissiveIntensity:1.25,roughness:.30});
  ring(frame,.075,.014,m.bright,s*(width/2-.13),top,f*.17);cylinder(frame,.048,.035,m.dark,s*(width/2-.13),top,f*.145,'z');const lamp=cylinder(frame,.030,.041,lm,s*(width/2-.13),top,f*.165,'z');lamp.castShadow=false;leds.push(lm);
 }
 const n=1;
 for(let i=0;i<n;i++){
  const p=leaf(null,width/n,height,m,{face,label:true});p.g.name='Raumfahrt-Druckschott · Türblatt '+(i+1);parts.push(p);allDisplays.push(...p.displays);
 }
 function setRoute(current,next,isTransit=false){
  if(localLabel){hDisplay.set('DRUCKSCHOTT',localLabel);for(const d of allDisplays)d.set('PRESSURE BULKHEAD','ISOLATION / MANUAL OVERRIDE');return;}
  hDisplay.set(isTransit?'TRANSIT · NACH:':current===0?'EINFÜHRUNG':'AKTUELLES KAPITEL:',chapterTitle(isTransit?next:current));
  for(const d of allDisplays)d.set(next>=1&&next<=8?'NÄCHSTES KAPITEL:':'MISSION',chapterTitle(next)||'Abgeschlossen');
  frame.userData.currentChapter=current;frame.userData.nextChapter=next;
 }
 let lastReady=null;
 function setState(ready,progress=0){
  const change=!!ready;if(lastReady!==change){for(const lm of leds){lm.color.setHex(change?0x24a86d:0xb92a24);lm.emissive.setHex(change?0x29ff87:0xff251e);}lastReady=change;}
  const q=clamp(progress,0,1),s=q*q*(3-2*q);
  for(const p of parts){for(const w of p.wheels)w.rotation.z=-s*PI*1.35;for(const [b,x,sign] of p.bolts)b.position.x=x-sign*s*.055;}
 }
 batchDoorDetails(frame);for(const p of parts)batchDoorDetails(p.g,new Set([...p.wheels,...p.bolts.map(b=>b[0])]));
 setRoute(currentLevelIndex,nextLevelIndex,transit);setState(false,0);
 return {frame,leaves:parts.map(p=>p.g),setRoute,setState,header:hDisplay.g};
}
// Standard lab exit: retain its exact original hinge pivot, tunnel geometry,
// shifted portal reference positions, collision constants and timing.
export function installChapterDoors(engine){
 const old=engine.portalParts,hinge=engine.door,room=hinge.parent;
 if(old.length!==12||old[8].object!==hinge)throw new Error('Unerwartete Struktur der Labor-Ausgangstür');
 const art=createSpacecraftAirlockDoor(0,1,{width:2.65,height:3.65});
 const z=old[8].z;art.frame.position.set(0,hinge.position.y,z);room.add(art.frame);
 hinge.clear();art.leaves[0].position.x=2.65/2;hinge.add(art.leaves[0]);
 for(const i of [5,6,7,9,10,11])old[i].object.removeFromParent();
 engine.portalParts=[...old.slice(0,5),old[8],{object:art.frame,z}];
 // The original engine still issues status/label draw calls; old duplicate panels
 // are detached, so only the centrally controlled chapter displays are visible.
 engine.roomStatus.draw=()=>{};engine.sign.draw=()=>{};
 const original=engine.frame;
 engine.frame=function(now){
  const ready=this.lockMaterial.emissive.getHex()===0x1dff87;
  const p=ready?clamp((now-this.transitionAt)/180,0,1):0;
  art.setState(ready,this.doorOpen?1:p);
  return original.call(this,now);
 };
 return art;
}

// Single blade; preserve gate progress and the existing collision checks. A
// fully open leaf lies along its jamb, never across the traversable aperture.
export function pressureHatch(parent,{width=2.20,height=2.30,frameWidth=.19,label='AIRLOCK',face=1,direction=1,open=false,route=null}={}){
 const art=createSpacecraftAirlockDoor(route?.[0]??0,route?.[1]??0,{width,height,frameWidth,face,headerWidth:width+frameWidth*.7,headerHeight:.19,headerY:height+.25,localLabel:route?null:label});
 parent.add(art.frame);const hinge=new THREE.Group();hinge.position.x=-width/2;parent.add(hinge);art.leaves[0].position.x=width/2;hinge.add(art.leaves[0]);
 function update(progress,ready=progress>0){
  if(open){hinge.position.x=-width/2-width+.045;hinge.rotation.y=0;}
  else hinge.rotation.y=direction*PI*.5*progress;
  art.setState(ready,Math.min(1,progress*7));
 }
 update(open?1:0,open);return {...art,hinge,update};
}
