// Shared between levels 1 and 3. Original 3-D flight backpack and collision-aware
// first-person flight, using the ISS controls (C down, F automatic return).
import {THREE,EYE} from './engine.js?v=5.25';
import {V} from './astro-room.js?v=1.68';
import {roundedSlab} from './lab-furniture.js?v=1.59';
import {JETPACK_DOCK} from './level3-layout.js?v=1.75';
const UP=V(0,1,0),TAU=Math.PI*2,PLAYER=.31,CEILING=10.7,CRUISE=10.1;
const flightKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','KeyR','KeyC','Space','ShiftLeft','ShiftRight','KeyF']);

// Small material textures are generated once, not per frame. The woven strap
// bump map renders individual warp and weft threads at close range.
function textile(){
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#777';ctx.fillRect(0,0,256,256);
 for(let y=0;y<256;y+=8)for(let x=0;x<256;x+=8){ctx.fillStyle=(x+y)%16===0?'#a2a2a2':'#5c5c5c';ctx.fillRect(x,y,7,7);ctx.fillStyle='#888';ctx.fillRect(x+2,y+1,2,6);}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,12);t.anisotropy=4;return t;
}
function brushed(){
 const c=document.createElement('canvas');c.width=256;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#b9b9b9';ctx.fillRect(0,0,256,256);let s=1701;
 for(let j=0;j<620;j++){s=(Math.imul(s,1664525)+1013904223)>>>0;const y=s%256;const n=142+(s>>>8)%61;ctx.fillStyle='rgb('+n+','+n+','+n+')';ctx.fillRect((s>>>16)%128,y,70+(s%135),.65);}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return t;
}
function reflectionMap(){
 const faces=[];
 for(let i=0;i<6;i++){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
  const g=ctx.createLinearGradient(0,0,128,128);g.addColorStop(0,i===2?'#c3ccd2':'#4e5960');g.addColorStop(1,'#142129');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  if(i!==3){ctx.fillStyle=i===0||i===4?'#ecf3f5':'#aeb8bc';ctx.fillRect(16+i*3,9,29,98);ctx.fillStyle='#a1b2be';ctx.fillRect(85,19,18,71);}
  faces.push(c);
 }
 const t=new THREE.CubeTexture(faces);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;
}
function decal(w,h,paint){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.max(96,Math.round(1024*h/w));const ctx=c.getContext('2d');paint(ctx,c.width,c.height);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:true,toneMapped:false,depthWrite:false}));
}
function tube(parent,points,r,material,segments=32){
 const path=new THREE.CatmullRomCurve3(points.map(p=>V(...p))),o=new THREE.Mesh(new THREE.TubeGeometry(path,segments,r,10,false),material);parent.add(o);o.castShadow=true;return o;
}
// Flat, curved solid-looking webbing rather than tubes pretending to be belts.
// Extruded ribbon front/back with seam edging and stitching.
function ribbon(parent,points,width,material,stitch,edging=true,axis='x'){
 const path=new THREE.CatmullRomCurve3(points.map(p=>V(...p))),pos=[],uv=[],tri=[],left=[],right=[];
 const n=48;
 for(let i=0;i<=n;i++){const t=i/n,p=path.getPoint(t),dir=path.getTangent(t),side=(axis==='y'?V(0,1,0):V(1,0,0)).addScaledVector(dir,-dir[axis]).normalize();if(side.lengthSq()<.2)side.set(0,0,1);const a=p.clone().addScaledVector(side,-width/2),b=p.clone().addScaledVector(side,width/2);left.push(a);right.push(b);pos.push(...a,...b);uv.push(0,t,1,t);if(i<n)tri.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}
 const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(pos,3)).setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(tri);geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,material);parent.add(m);m.castShadow=true;
 if(edging)for(const edge of [left,right]){const path=new THREE.CatmullRomCurve3(edge),seam=new THREE.Mesh(new THREE.TubeGeometry(path,48,.0025,5,false),stitch);parent.add(seam);}
 return m;
}
export function buildJetpackModel(engine,parent,dock=JETPACK_DOCK){
 const stand=new THREE.Group();stand.name='Jetpack · Dockingstation';stand.position.set(dock.x,0,dock.z);stand.rotation.y=dock.yaw;parent.add(stand);
 const cloth=textile(),finish=brushed(),environment=reflectionMap(),M=(color,roughness=.45,metalness=.15,more={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...(metalness>.4?{envMap:environment,envMapIntensity:.85}:{}),...more});
 const steel=M(0xaebbc2,.27,.70,{roughnessMap:finish}),alloy=M(0xd3d8d8,.34,.55,{roughnessMap:finish}),black=M(0x21272d,.56,.25),rubber=M(0x161b1d,.84,0),strap=M(0x29343d,.87,0,{bumpMap:cloth,bumpScale:.006,side:THREE.DoubleSide}),padding=M(0x384447,.90,0,{bumpMap:cloth,bumpScale:.009}),seam=M(0x7f929a,.88,0),orange=M(0xc56e27,.42,.15),green=M(0x60cbaa,.35,.12,{emissive:0x1c7b58,emissiveIntensity:.55}),copper=M(0x9c7751,.36,.7),darkMetal=M(0x515d61,.34,.70);
 const slab=(p,w,h,d,m,x,y,z,r=.026)=>{const o=roundedSlab(w,h,d,m,r);o.position.set(x,y,z);p.add(o);o.castShadow=true;o.receiveShadow=true;return o;};
 const cyl=(p,r1,r2,h,m,x,y,z,axis='y',seg=40)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),m);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;};
 const ball=(p,r,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,32,18),m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);p.add(o);o.castShadow=true;return o;};
 const tor=(p,r,t,m,x,y,z,axis='z')=>{const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,40),m);if(axis==='y')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;o.position.set(x,y,z);p.add(o);return o;};
 // Slim freestanding display frame, bolted base and two hangers.
 slab(stand,.78,.065,.55,black,0,.035,0,.04);
 slab(stand,.065,1.60,.08,darkMetal,-.29,.82,-.13,.018);slab(stand,.065,1.60,.08,darkMetal,.29,.82,-.13,.018);
 slab(stand,.68,.08,.11,steel,0,1.57,-.13,.022);
 for(const x of [-.23,.23])for(const z of [-.17,.17])cyl(stand,.021,.021,.016,steel,x,.075,z,'y',6);
 const pack=new THREE.Group();pack.name='Jetpack · Flugrucksack';pack.position.set(0,1.34,.015);stand.add(pack);
 // Rounded machined chassis, thermal shroud, padded wearer side (+z).
 slab(pack,.48,.72,.16,black,0,0,0,.075);slab(pack,.435,.66,.055,alloy,0,0,-.096,.038);slab(pack,.445,.67,.060,padding,0,0,.10,.045);
 for(const x of [-.14,.14])slab(pack,.145,.55,.06,padding,x,.01,.145,.045);
 slab(pack,.27,.145,.074,black,0,-.24,.16,.032);
 for(const x of [-.195,.195])for(const y of [-.29,.29]){cyl(pack,.015,.015,.019,steel,x,y,-.134,'z',6);cyl(pack,.008,.008,.021,black,x,y,-.146,'z',6);}
 for(const s of [-1,1]){
  const x=s*.32;
  // Twin contoured fuel vessels, protective clamp bands, gimballed nozzles.
  cyl(pack,.124,.124,.44,alloy,x,.035,-.025);
  ball(pack,.124,alloy,x,.255,-.025,1,.67,1);ball(pack,.124,alloy,x,-.185,-.025,1,.75,1);
  for(const y of [-.12,.15]){cyl(pack,.132,.132,.046,black,x,y,-.025);slab(pack,.08,.051,.05,steel,x-s*.105,y,.055,.009);}
  cyl(pack,.091,.110,.085,darkMetal,x,-.29,-.025);cyl(pack,.110,.135,.075,steel,x,-.366,-.025);cyl(pack,.135,.148,.085,darkMetal,x,-.446,-.025);
  cyl(pack,.113,.113,.018,black,x,-.496,-.025);tor(pack,.127,.011,copper,x,-.492,-.025,'y');
  for(let j=0;j<12;j++){const a=j*TAU/12;cyl(pack,.009,.009,.026,steel,x+.113*Math.cos(a),-.367,-.025+.113*Math.sin(a),'y',6);}
  cyl(pack,.038,.043,.05,steel,x,.34,-.025);cyl(pack,.023,.023,.046,copper,x,.38,-.025);tor(pack,.038,.006,orange,x,.408,-.025,'y');
  tube(pack,[[x,.377,-.025],[x,.43,-.04],[s*.19,.43,-.13],[s*.14,.33,-.13]],.016,rubber);
  tube(pack,[[x,.29,.07],[x+s*.045,.12,.12],[x+s*.034,-.08,.12],[x,-.25,.07]],.012,steel);
  // Contoured padded backpack loops. The open gap is physically visible.
  ribbon(pack,[[s*.115,.337,.15],[s*.174,.34,.255],[s*.20,.22,.33],[s*.205,.015,.31],[s*.204,-.16,.25],[s*.21,-.30,.15]],.074,strap,seam);
  ribbon(pack,[[s*.175,.322,.264],[s*.202,.20,.35],[s*.207,.04,.335]],.095,padding,seam);
  slab(pack,.077,.051,.026,black,s*.204,-.095,.307,.009);slab(pack,.050,.031,.028,steel,s*.204,-.095,.321,.006);
  // Waist webbing flares forward; hip pad is a separate padded component.
  const pad=slab(pack,.20,.115,.075,padding,s*.28,-.25,.18,.035);pad.rotation.y=s*.40;
  ribbon(pack,[[s*.21,-.255,.17],[s*.33,-.255,.23],[s*.26,-.255,.38],[s*.08,-.255,.47],[s*.025,-.255,.47]],.075,strap,seam,true,'y');
  // Hand control grips with tactile trigger and cable.
  const handle=new THREE.Group();handle.position.set(s*.43,-.06,.13);handle.rotation.z=s*.20;pack.add(handle);
  cyl(handle,.039,.038,.18,rubber,0,0,0);for(let j=0;j<6;j++)tor(handle,.038,.004,black,0,-.065+j*.024,0,'y');
  slab(handle,.055,.06,.07,black,0,.105,0,.012);slab(handle,.034,.021,.025,orange,0,.143,.023,.006);
  tube(pack,[[s*.43,-.16,.13],[s*.43,-.24,.17],[s*.24,-.13,.18]],.012,rubber);
 }
 // Chest strap and mechanical quick release buckles.
 ribbon(pack,[[-.205,.045,.344],[-.09,.045,.38],[.09,.045,.38],[.205,.045,.344]],.034,strap,seam,true,'y');
 for(const [y,z,w,h] of [[.045,.39,.105,.049],[-.255,.47,.133,.084]]){
  slab(pack,w,h,.042,black,0,y,z,.012);slab(pack,w*.66,h*.65,.044,steel,0,y,z+.018,.009);slab(pack,w*.32,h*.45,.045,orange,0,y,z+.024,.007);
 }
 // Recessed central service panel, gauge dial and engraved identification.
 slab(pack,.24,.22,.045,black,0,.09,-.139,.022);
 const badge=decal(.198,.085,(ctx,W,H)=>{ctx.fillStyle='#c7d0d1';ctx.fillRect(0,0,W,H);ctx.fillStyle='#27343a';ctx.textAlign='center';ctx.font='bold '+Math.round(H*.46)+'px system-ui';ctx.fillText('JETPACK',W/2,H*.52);ctx.font='600 '+Math.round(H*.19)+'px monospace';ctx.fillText('LAB FLIGHT UNIT',W/2,H*.82);});badge.rotation.y=Math.PI;badge.position.set(0,.125,-.165);pack.add(badge);
 const gauge=decal(.072,.072,(ctx,W,H)=>{ctx.fillStyle='#101a1c';ctx.beginPath();ctx.arc(W/2,H/2,W*.48,0,TAU);ctx.fill();ctx.strokeStyle='#d6dfda';ctx.lineWidth=W*.017;for(let j=0;j<13;j++){const a=(j/12*1.5+.75)*Math.PI;ctx.beginPath();ctx.moveTo(W/2+Math.cos(a)*W*.35,H/2+Math.sin(a)*H*.35);ctx.lineTo(W/2+Math.cos(a)*W*.43,H/2+Math.sin(a)*H*.43);ctx.stroke();}ctx.strokeStyle='#66d7af';ctx.lineWidth=W*.026;ctx.beginPath();ctx.moveTo(W/2,H/2);ctx.lineTo(W*.71,H*.25);ctx.stroke();});gauge.position.set(0,.23,.186);pack.add(gauge);tor(pack,.038,.004,steel,0,.23,.19);
 ball(pack,.017,green,0,.16,.185);
 // User's wording, deliberately one neat typographic sign, not multiple boxes.
 const sign=decal(1.56,.46,(ctx,W,H)=>{ctx.fillStyle='#15232e';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#9daab1';ctx.lineWidth=6;ctx.strokeRect(8,8,W-16,H-16);ctx.fillStyle='#f4f7f8';ctx.textAlign='center';ctx.font='700 '+Math.floor(H*.33)+'px system-ui';ctx.fillText('Jetpack',W/2,H*.37);ctx.font='500 '+Math.floor(H*.115)+'px system-ui';ctx.fillText('Nutzung auf eigenes Risiko',W/2,H*.67);ctx.font='400 '+Math.floor(H*.10)+'px system-ui';ctx.fillText('(Haftungsausschluss für heftige Lerneffekte)',W/2,H*.85);});sign.position.set(0,2.20,-.17);stand.add(sign);
 const key=new THREE.SpotLight(0xf6f5ea,44,5,Math.PI/5,.60,1.7);key.position.set(.85,2.8,1.4);key.target=pack;stand.add(key);
 const fill=new THREE.PointLight(0xc7d9ee,10,3,1.5);fill.position.set(-.75,1.82,.65);stand.add(fill);
 stand.updateWorldMatrix(true,true);
 // Only the stand is registered as furniture; the pack can be removed.
 const bounds=new THREE.Box3().setFromCenterAndSize(V(dock.x,.8,dock.z),V(.84,1.6,.57));
 engine.furniture.push(bounds);
 return {stand,pack,sign,dispose(){cloth.dispose();finish.dispose();environment.dispose();}};
}

// A continuous segment test prevents high-speed flight from tunnelling into
// even the tiny rocky planets. Saturn's thin, tilted ring is an annular slab,
// not a giant invisible solid ball. Planets use their maximum physical radius.
export function segmentSphere(a,b,center,r){
 const d=b.clone().sub(a),t=d.lengthSq()>1e-12?THREE.MathUtils.clamp(center.clone().sub(a).dot(d)/d.lengthSq(),0,1):0;
 const start=a.distanceToSquared(center),end=b.distanceToSquared(center);
 if(start<r*r&&end>start&&a.clone().sub(center).dot(d)>=0)return false;
 return a.clone().addScaledVector(d,t).distanceToSquared(center)<r*r-1e-8;
}
function segmentRing(a,b,ring,padding){
 const q=ring.quat.clone().invert(),A=a.clone().sub(ring.center).applyQuaternion(q),B=b.clone().sub(ring.center).applyQuaternion(q),d=B.clone().sub(A);
 const inside=p=>Math.abs(p.y)<padding&&Math.hypot(p.x,p.z)>ring.inner-padding&&Math.hypot(p.x,p.z)<ring.outer+padding;
 const steps=Math.max(1,Math.ceil(d.length()/.10));
 if(inside(A)&&!inside(B))return false;
 for(let i=0;i<=steps;i++)if(inside(A.clone().addScaledVector(d,i/steps)))return true;return false;
}
export function createFlightCollision({engine,planets,sunObjects=[],extraBodies=()=>[]}){
 let spheres=[],rings=[];const ray=new THREE.Ray(),hit=V();
 function refresh(){
  spheres=[];rings=[];
  for(const p of planets){
   if(!p.anchor.visible)continue;
   const scale=p.anchor.getWorldScale(V()),r=p.r*Math.max(scale.x,scale.y,scale.z)*(p.key==='Venus'?1.02:1.07);
   spheres.push({center:p.anchor.getWorldPosition(V()),r});
   if(p.ring){const worldQ=p.ring.getWorldQuaternion(new THREE.Quaternion());rings.push({center:p.anchor.getWorldPosition(V()),quat:worldQ,inner:p.r*1.24*scale.x,outer:p.r*2.32*scale.x});}
  }
  for(const p of sunObjects)if(p.visible){const scale=p.getWorldScale(V());spheres.push({center:p.getWorldPosition(V()),r:p.geometry.parameters.radius*Math.max(scale.x,scale.y,scale.z)});}
  spheres.push(...extraBodies());
 }
 function clear(a,b,{furniture=true,padding=PLAYER}={}){
  const d=b.clone().sub(a),len=d.length();
  if(![b.x,b.y,b.z].every(Number.isFinite))return false;
  for(const s of spheres)if(segmentSphere(a,b,s.center,s.r+padding))return false;
  for(const r of rings)if(segmentRing(a,b,r,padding))return false;
  if(furniture&&len>1e-8){ray.set(a,d.divideScalar(len));for(const raw of engine.furniture){const bb=raw.clone().expandByScalar(padding);if(bb.containsPoint(a)&&!bb.containsPoint(b))continue;const p=ray.intersectBox(bb,hit);if(p&&p.distanceTo(a)<len-1e-5)return false;}}
  return true;
 }
 function pushOut(pos){
  for(const s of spheres){const r=s.r+PLAYER,rel=pos.clone().sub(s.center),d=rel.length();if(d<r){if(d<1e-6)rel.set(0,0,1);else rel.divideScalar(d);pos.copy(s.center).addScaledVector(rel,r+.035);}}
 }
 return {refresh,clear,pushOut,get spheres(){return spheres;},get rings(){return rings;}};
}
export function installJetpack(engine,root,collision,{halfX,halfZ,dock=JETPACK_DOCK,ceiling=CEILING,cruise=Math.min(CRUISE,ceiling-.6)}){
 const model=buildJetpackModel(engine,root,dock),camera=engine.camera;
 const edgeX=halfX-.46,edgeZ=halfZ-.46,landing=V(dock.x,EYE,dock.z-1.30);
 let mode='docked',waypoints=[],lastPlan=0,previous=null,previousWalk=engine.walkBlocker,disposed=false;
 const hud=document.createElement('div');hud.style.cssText='position:fixed;bottom:52px;left:50%;transform:translateX(-50%);max-width:94vw;padding:10px 17px;background:#132431ed;border:1px solid #91c7d3;color:#edf8f9;border-radius:8px;z-index:36;font:600 13px system-ui;text-align:center;white-space:pre-line;pointer-events:none';hud.hidden=true;document.body.append(hud);
 const controls='JETPACK · W/S vor/zurück · A/D seitlich · R/Leertaste hoch · C runter · Q/E rollen · Shift schneller · F ablegen';
 const limit=p=>p.set(THREE.MathUtils.clamp(p.x,-edgeX,edgeX),THREE.MathUtils.clamp(p.y,EYE,ceiling),THREE.MathUtils.clamp(p.z,-edgeZ,edgeZ));
 const stepTo=(from,to,max)=>{const delta=to.clone().sub(from),l=delta.length();return l<=max?to.clone():from.clone().addScaledVector(delta,max/l);};
 function plan(){
  collision.refresh();const from=camera.position.clone();const at=V(landing.x,cruise,landing.z),top=V(from.x,cruise,from.z);
  if(collision.clear(from,top)&&collision.clear(top,at)&&collision.clear(at,landing))return [top,at,landing];
  // If below a planet or ring, find a clear lateral path to an ascent column.
  for(const r of [.55,1.2,2.2,3.5,5.5,8,12])for(let j=0;j<24;j++){
   const a=TAU*j/24,p=limit(from.clone().add(V(r*Math.cos(a),0,r*Math.sin(a)))),up=V(p.x,cruise,p.z);
   if(collision.clear(from,p)&&collision.clear(p,up)&&collision.clear(up,at)&&collision.clear(at,landing))return [p,up,at,landing];
  }
  // Try a direct path closer to the floor first. If an animated body moves
  // across it, the next frame will stop and replan, never teleport.
  if(collision.clear(from,landing))return [landing];
  return [];
 }
 function activate(){
  if(disposed||mode!=='docked'||engine.held||engine.dialogOpen||engine.state!=='playing'||engine.airborne)return false;
  previous={spaceFlight:engine.spaceFlight,surfaceMovement:engine.surfaceMovement,surfaceJump:engine.surfaceJump,surfaceAirborne:engine.surfaceAirborne,levelInput:engine.levelInput};
  engine.keys.clear();engine.jumpTime=null;engine.selected=null;model.pack.visible=false;mode='flying';hud.hidden=false;hud.textContent=controls;
  engine.spaceFlight={look(dx,dy){if(mode!=='flying')return;camera.rotateY(-dx*.0022);camera.rotateX(-dy*.0022);camera.quaternion.normalize();camera.updateMatrixWorld(true);},keyDown(e){
   if(e.code==='KeyF'){if(!e.repeat)beginReturn();return true;}
   if(flightKeys.has(e.code)){if(mode==='flying')engine.keys.add(e.code);return true;}
   return mode==='returning';
  }};
  engine.surfaceMovement=dt=>{
   if(mode!=='flying')return;
   collision.refresh();const k=(...codes)=>codes.some(c=>engine.keys.has(c));
   const roll=Number(k('KeyQ'))-Number(k('KeyE'));if(roll){camera.rotateZ(roll*dt*1.25);camera.quaternion.normalize();}
   const forward=Number(k('KeyW','ArrowUp'))-Number(k('KeyS','ArrowDown')),right=Number(k('KeyD','ArrowRight'))-Number(k('KeyA','ArrowLeft')),up=Number(k('KeyR','Space'))-Number(k('KeyC'));
   const m=V(right,up,-forward);if(m.lengthSq()){
    m.normalize().applyQuaternion(camera.quaternion).multiplyScalar(dt*(k('ShiftLeft','ShiftRight')?12:6));
    const next=limit(camera.position.clone().add(m));
    if(collision.clear(camera.position,next))camera.position.copy(next);
    else for(const axis of ['x','y','z']){const p=limit(camera.position.clone().addScaledVector(V(axis==='x'?1:0,axis==='y'?1:0,axis==='z'?1:0),m[axis]));if(collision.clear(camera.position,p))camera.position.copy(p);}
   }
   camera.updateMatrixWorld(true);
  };
  engine.surfaceJump=()=>{};engine.surfaceAirborne=()=>false;
  // Use the normal reach, picking, quiz and drag handlers while piloting.
  // Only the automatic return manoeuvre blocks further interaction.
  engine.levelInput=e=>mode==='returning'||!!previous?.levelInput?.(e);
  return true;
 }
 function beginReturn(){
  if(mode!=='flying')return false;if(engine.held){engine.showInteractionNotice?.('Lege zuerst den Gegenstand ab.');return false;}mode='returning';engine.keys.clear();waypoints=plan();lastPlan=0;hud.textContent='JETPACK · Autopilot kehrt zur Ablage zurück …';return true;
 }
 function finishReturn(){
  camera.position.copy(landing);camera.rotation.set(0,Math.PI,0,'YXZ');engine.yaw=Math.PI;engine.pitch=0;
  engine.keys.clear();Object.assign(engine,previous);previous=null;mode='docked';model.pack.visible=true;hud.hidden=true;engine.applyView();engine.syncHUD?.();
 }
 function update(dt){
  if(disposed||mode==='docked')return;
  if(mode==='flying'&&engine.state==='escaping')beginReturn();
  if(mode==='flying'){
   // Orbiting bodies remain solid even if a planet moves toward a stationary
   // player. Moving the viewpoint outwards is cheaper than per-mesh physics.
   collision.refresh();const p=camera.position.clone();collision.pushOut(p);camera.position.copy(limit(p));camera.updateMatrixWorld(true);return;
  }
  if(mode!=='returning')return;
  if(!waypoints.length){lastPlan+=dt;if(lastPlan>.22){lastPlan=0;waypoints=plan();}return;}
  collision.refresh();const target=waypoints[0],next=stepTo(camera.position,target,dt*7);
  if(!collision.clear(camera.position,next)){waypoints=plan();return;}
  const direction=target.clone().sub(camera.position);
  if(direction.lengthSq()>.005){const matrix=new THREE.Matrix4().lookAt(camera.position,target,UP),q=new THREE.Quaternion().setFromRotationMatrix(matrix);camera.quaternion.slerp(q,Math.min(1,dt*3.5));}
  camera.position.copy(next);camera.updateMatrixWorld(true);
  if(camera.position.distanceTo(target)<.001){waypoints.shift();if(!waypoints.length)finishReturn();}
 }
 engine.walkBlocker=(x,z,fromX,fromZ)=>{
  if(previousWalk?.(x,z,fromX,fromZ))return true;collision.refresh();
  return !collision.clear(V(fromX,EYE,fromZ),V(x,EYE,z),{furniture:false,padding:.23});
 };
 engine.register(model.pack,{interactive:true,solid:false,hoverHint:'Jetpack anlegen · Linksklick',onClick:activate});
 return {model,activate,beginReturn,update,landing,get mode(){return mode;},dispose(){disposed=true;if(previous){Object.assign(engine,previous);previous=null;}engine.walkBlocker=previousWalk;hud.remove();model.dispose();}};
}
