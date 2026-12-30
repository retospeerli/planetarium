import {aerospaceMaterials,cube,line,ruggedMonitor} from './moon-hardware226.js';
import {labTable as anchoredBench} from './iss-interior232.js';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
import {LUNAR_CRATERS,BONUS_CHEST,SOLAR_SITES,LAUNCH} from './lunar-expedition.js?v=1.26';
// Lunar-only glovebox experiments. These are qualitative simulations, not
// measured chemistry or spectroscopy of the supplied photogrammetric models.
import {THREE,box} from './engine.js?v=5.25';
import {panel} from './astro-room.js?v=1.68';
import {showLocalVideo} from './local-video.js?v=1.33';
import {createFineDustMaterial} from './lunar-dust.js?v=1.39';
import {createSoftGlove} from './soft-glove232.js';
import {buildGloveHardware} from './glovebox-hardware232.js';
import {mergeStaticMeshes,freezeStaticTree,freezeLocal} from './render-budget232.js';

export const MOON_VIDEO='./assets/video4a.mp4';
export const MOON_REPORT=[
 'Der Mond besteht vor allem aus Gestein. Viele seiner Minerale enthalten Sauerstoff und Silicium sowie Aluminium, Calcium, Magnesium und Eisen. Unter der festen Kruste liegen ein Gesteinsmantel und ein kleiner, eisenreicher Kern.',
 'Die hellen Hochländer bestehen vor allem aus aluminiumreichen Gesteinen; die dunklen Ebenen sind erstarrte Lava (Basalt). Einschläge haben die Oberfläche zu feinem Staub und Gesteinstrümmern zerkleinert.',
 'Erde und Mond haben eine gemeinsame Geschichte. Nach der heute führenden Erklärung stiess vor rund 4,5 Milliarden Jahren ein etwa marsgrosser Urplanet, Theia, mit der jungen Erde zusammen. Aus dem ins All geschleuderten Material entstand der Mond. Ähnlichkeiten im Gestein von Erde und Mond stützen diese Erklärung; Einzelheiten werden noch erforscht.'
];
export const EXPERIMENTS=[
 {title:'1 · BOHRPROBE',hint:'Maus: Bohrer zur Probe führen · Rechtsklick: bohren',result:'Eine Bohrung bringt Material aus dem Innern zu Tage. Im echten Labor lässt sich dieses Pulver genauer untersuchen.'},
 {title:'2 · SÄURETEST',hint:'Maus: Pipette zur Probe führen · Rechtsklick: Tropfen abgeben',result:'Säure kann bei carbonathaltigem Gestein Gasblasen erzeugen. Ein Foto oder 3D-Modell verrät nicht, ob diese Probe so reagiert.'},
 {title:'3 · UV-LICHT',hint:'Maus: Handschuh an die Probe führen · Rechtsklick: Probenschlitten greifen',result:'Einige Minerale leuchten unter UV-Licht. Die violette Beleuchtung hier zeigt den Versuchsaufbau; eine echte Fluoreszenz oder Mineralbestimmung wird nicht gemessen.'}
];
const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.5,...opts});
const clamp=THREE.MathUtils.clamp;
function cyl(r,h,m,x=0,y=0,z=0,r2=r){const o=new THREE.Mesh(new THREE.CylinderGeometry(r2,r,h,20),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o;}
function ellipsoid(m,x,y,z,sx,sy,sz){const o=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;return o;}
function ring(r,t,m,x,y,z){const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,12,48),m);o.position.set(x,y,z);o.castShadow=true;return o;}
function noiseSound(ctx,kind){
 if(!ctx||ctx.state!=='running')return ()=>{};
 const t=ctx.currentTime,master=ctx.createGain();master.gain.setValueAtTime(.0001,t);master.gain.exponentialRampToValueAtTime(.18,t+.08);master.connect(ctx.destination);const nodes=[];
 const addOsc=(f,volume,type='sine')=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.value=volume;o.connect(g).connect(master);o.start();nodes.push([o,g]);return o;};
 if(kind==='drill'){
  const o=addOsc(165,.27,'sawtooth');o.frequency.linearRampToValueAtTime(235,t+.6);const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=buffer.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=buffer;src.loop=true;f.type='bandpass';f.frequency.value=1100;gain.gain.value=.55;src.connect(f).connect(gain).connect(master);src.start();nodes.push([src,f,gain]);
 }else if(kind==='pipette'){addOsc(470,.13,'sine');}
 else if(kind==='uv'){addOsc(105,.18,'triangle');}
 else{
  addOsc(82,.32,'triangle');const beep=addOsc(820,.11);beep.frequency.setValueAtTime(1040,t+.35);beep.frequency.setValueAtTime(785,t+.65);
 }
 let stopped=false;return ()=>{if(stopped)return;stopped=true;const at=ctx.currentTime;master.gain.cancelScheduledValues(at);master.gain.setTargetAtTime(.0001,at,.035);for(const [o,...rest] of nodes){try{o.stop(at+.12);}catch{}o.onended=()=>{o.disconnect();rest.forEach(n=>n.disconnect());};}setTimeout(()=>master.disconnect(),180);};
}
function ping(ctx){if(!ctx||ctx.state!=='running')return;const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.frequency.setValueAtTime(710,t);o.frequency.setValueAtTime(1040,t+.11);g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.36);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.38);o.onended=()=>{o.disconnect();g.disconnect();};}

// One clean-room workstation aligned directly with each exterior hatch.
// Local +Z is towards the seated user; the rock and tools remain inside the box.
export function buildGloveStation(engine,root,{id,x,z,floor,progress,notice,finished,inCabin,canSit,hatchX=x,hatchWallZ=z+.95}){
 const spec=EXPERIMENTS[id],g=new THREE.Group();g.name='Reinraum-Arbeitsplatz '+spec.title;g.position.set(x,floor,z);g.rotation.y=Math.PI;root.add(g);
 const boxRoot=new THREE.Group();boxRoot.position.y=.90;g.add(boxRoot);
 const hw=buildGloveHardware(g,boxRoot,{x,z,hatchX,hatchWallZ});const {steel,white,dark,rubber,seal,glass,em,bench,handPorts}=hw;
 const led=mat(0xc29346,{emissive:0x92712a,emissiveIntensity:.6});g.add(box(.042,.042,.021,led,.64,.83,.514));
 const card=panel(1.40,.17,[spec.title,'PROBE FEHLT']);card.mesh.position.set(0,1.82,.51);g.add(card.mesh);
 const workLights=[];
 bench.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(bench));
 const art=aerospaceMaterials();
 // Tray has a genuine moving sample mount. Transfer preserves the original GLB.
 const tray=new THREE.Group();tray.position.set(-.10,.055,-.03);boxRoot.add(tray);tray.add(box(.44,.045,.40,dark,0,.023,0),box(.38,.014,.34,steel,0,.048,0));
 const disk=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.012,48),art.satin);disk.position.y=.055;tray.add(disk);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;cube(tray,.013,.004,.013,art.dark,.18*Math.cos(a),.057,.18*Math.sin(a));}
 if(id===0)for(const x of [-.15,.15])cube(tray,.022,.040,.18,art.dark,x,.072,0);
 mergeStaticMeshes(tray,{min:2,local:true});for(const o of tray.children)freezeStaticTree(o);
 if(id===2)boxRoot.add(box(1.16,.022,.055,steel,0,.045,-.03),box(1.16,.022,.055,steel,0,.045,.15));
 // The interior transfer slot is normally sealed. Only after the exterior
 // hatch has closed does the tray advance inside the clean work chamber.
 const receiveDoor=cyl(.206,.045,steel,-.10,.29,-.475);receiveDoor.rotation.x=Math.PI/2;receiveDoor.name='Innere Transferschleuse';boxRoot.add(receiveDoor);
 const lampTarget=new THREE.Vector3(.43,.055,-.03),switchTarget=new THREE.Vector2(.57,.25);
 let lampFace=null,switchLever=null;
 if(id===2){
  const housing=new THREE.Group();housing.position.set(.43,.69,-.03);boxRoot.add(housing);housing.add(box(.46,.095,.40,dark),box(.43,.035,.36,steel,0,-.055,0));lampFace=mat(0x524764,{emissive:0x000000});housing.add(box(.37,.02,.29,lampFace,0,-.076,0));
  boxRoot.add(box(.16,.10,.13,dark,switchTarget.x,.095,switchTarget.y));switchLever=box(.034,.075,.035,steel,switchTarget.x,.17,switchTarget.y);switchLever.rotation.x=-.45;boxRoot.add(switchLever);
 }
 // One anatomically constrained human arm per sealed glove port.
 const gloves=handPorts.map((xx,i)=>createSoftGlove(boxRoot,rubber,new THREE.Vector3(xx,.34,.49),i?1:-1));
 let bit=null,nozzle=null;
 const active=gloves[1].hand;
 const tool=new THREE.Group();tool.position.set(0,-.005,-.08);tool.scale.setScalar(id===0?.65:.72);active.add(tool);
 if(id===0){
  // Compact drill motor, grip, rotating chuck and fluted bit.
  const blue=mat(0x5282a5),shaft=mat(0xcad1d4,{metalness:.85,roughness:.24});
  tool.add(cyl(.061,.155,blue,0,.015,0),box(.057,.12,.085,dark,.02,.035,.06),cyl(.042,.045,dark,0,-.074,0));
  bit=new THREE.Group();bit.position.y=-.097;tool.add(bit);bit.add(cyl(.016,.095,shaft,0,-.047,0));const curve=new THREE.CatmullRomCurve3(Array.from({length:29},(_,i)=>new THREE.Vector3(.017*Math.cos(i*.70),-.008-i*.0032,.017*Math.sin(i*.70))));bit.add(new THREE.Mesh(new THREE.TubeGeometry(curve,28,.003,6,false),dark));
 }else if(id===1){
  const fluid=mat(0x84c2de,{transparent:true,opacity:.72});tool.add(cyl(.031,.145,white,0,.016,0),cyl(.038,.045,dark,0,.106,0),cyl(.020,.09,fluid,0,-.079,0),cyl(.005,.043,white,0,-.144,0,.013));
  nozzle=new THREE.Object3D();nozzle.position.set(0,-.1655,0);tool.add(nozzle);
 }
 const drops=new THREE.Group();drops.name='Säure · Oberflächenkontakt';boxRoot.add(drops);
 const drop=ellipsoid(mat(0xa0def3,{transparent:true,opacity:.85,roughness:.14,depthWrite:false}),0,0,0,.006,.009,.006);drop.name='Säuretropfen';drop.visible=false;drops.add(drop);
 // The wet film is a small projected mesh, not an ellipsoid at the bounding-box height.
 const wet=new THREE.Mesh(new THREE.BufferGeometry(),mat(0x46525b,{transparent:true,opacity:.46,roughness:.24,depthWrite:false,side:THREE.DoubleSide}));wet.name='Benetzte Gesteinsoberfläche';wet.visible=false;drops.add(wet);
 const rockOrigin=new THREE.Vector3(),rockDirection=new THREE.Vector3(),rayHits=[],nozzlePosition=new THREE.Vector3(),raycaster=new THREE.Raycaster(),dustCount=1700,positions=new Float32Array(dustCount*3),speeds=new Float32Array(dustCount*3),life=new Float32Array(dustCount),sizes=new Float32Array(dustCount),alphas=new Float32Array(dustCount),shades=new Float32Array(dustCount),viewport=new THREE.Vector2();
 positions.fill(-5);const dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));dustGeo.setAttribute('grainSize',new THREE.BufferAttribute(sizes,1));dustGeo.setAttribute('grainAlpha',new THREE.BufferAttribute(alphas,1));dustGeo.setAttribute('grainShade',new THREE.BufferAttribute(shades,1));
 const dust=new THREE.Points(dustGeo,createFineDustMaterial());dust.name='Feiner Bohrstaub';dustGeo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.4,0),1.1);dust.frustumCulled=true;dust.visible=false;boxRoot.add(dust);
 let contactPoint=null,dropOrigin=null,bubbleContacts=[],dustFraction=0,contactAttempted=false;
 // The generic GLB loader disables normal raycasting to use click proxies.
 // For the laboratory only, intersect the original visible triangles directly.
 function rockSurface(x,z){
  if(!sample?.modelHolder)return null;
  boxRoot.updateWorldMatrix(true,true);
  const origin=boxRoot.localToWorld(rockOrigin.set(x,.78,z)),direction=boxRoot.localToWorld(rockDirection.set(x,.10,z)).sub(origin).normalize(),hits=rayHits;hits.length=0;
  raycaster.set(origin,direction);raycaster.near=0;raycaster.far=.70;
  sample.modelHolder.traverseVisible(mesh=>{if(mesh.isMesh)THREE.Mesh.prototype.raycast.call(mesh,raycaster,hits);});
  if(!hits.length)return null;
  let hit=hits[0];for(const h of hits)if(h.distance<hit.distance)hit=h;
  return boxRoot.worldToLocal(hit.point.clone());
 }
 function findRockSurface(x,z){
  const direct=rockSurface(x,z);if(direct)return direct;
  for(const r of [.012,.025,.045,.070])for(let j=0;j<8;j++){const a=j*Math.PI/4,p=rockSurface(x+r*Math.cos(a),z+r*Math.sin(a));if(p)return p;}
  return rockSurface(tray.position.x,tray.position.z);
 }
 function prepareAcidContact(){
  const p=boxRoot.worldToLocal(nozzle.getWorldPosition(nozzlePosition));
  contactPoint=findRockSurface(p.x,p.z)||findRockSurface(tray.position.x,tray.position.z);
  if(!contactPoint)return;
  dropOrigin=p.clone();dropOrigin.y=Math.max(dropOrigin.y,contactPoint.y+.018);
  // Project a compact, triangulated film onto the real irregular surface.
  // Reject long vertical edges instead of bridging pits or overhanging edges.
  const N=12,pts=[contactPoint.clone()],verts=[];
  for(let ringIndex=1;ringIndex<=3;ringIndex++)for(let j=0;j<N;j++){
   const a=2*Math.PI*j/N,r=.0075*ringIndex;pts.push(rockSurface(contactPoint.x+r*Math.cos(a),contactPoint.z+r*Math.sin(a)));
  }
  const triangle=(a,b,c)=>{const ps=[pts[a],pts[b],pts[c]];if(ps.some(v=>!v)||Math.max(...ps.map(v=>v.y))-Math.min(...ps.map(v=>v.y))>.008)return;for(const v of ps)verts.push(v.x,v.y+.00065,v.z);};
  for(let j=0;j<N;j++){const k=(j+1)%N;triangle(0,1+j,1+k);for(let r=1;r<3;r++){const a=1+(r-1)*N,b=a+N;triangle(a+j,b+j,b+k);triangle(a+j,b+k,a+k);}}
  wet.geometry.dispose();wet.geometry=new THREE.BufferGeometry();wet.geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));wet.geometry.computeVertexNormals();
  // Each bubble has its own contact with the topmost rock triangle. It grows
  // and pops in the liquid film, rather than rising through the empty air.
  bubbleContacts=Array.from({length:32},(_,i)=>{const a=i*2.399963,r=.020*Math.sqrt((i+.5)/32),v=rockSurface(contactPoint.x+r*Math.cos(a),contactPoint.z+r*Math.sin(a));return v&&Math.abs(v.y-contactPoint.y)<.018?v:null;});
 }
 // Wired measuring head, instrument and live, explicitly simulated readout.
 const sensorMat=mat(0x7a979f,{metalness:.7,roughness:.3}),cableMat=mat(0x20272c),sensorLed=mat(0x65d8a4,{emissive:0x2e8d59,emissiveIntensity:1.2});
 const sensorX=id===2?.56:.44;
 boxRoot.add(box(.20,.14,.17,dark,sensorX,.57,-.31),cyl(.045,.12,sensorMat,sensorX,.47,-.28),cyl(.025,.03,sensorLed,sensorX,.397,-.28));
 const instrument=new THREE.Group();instrument.position.set(-.48,.49,-.425);boxRoot.add(instrument);
 instrument.add(box(.40,.26,.105,dark),box(.36,.22,.015,steel,0,0,.057));
 const displayCanvas=document.createElement('canvas');displayCanvas.width=512;displayCanvas.height=300;
 const dc=displayCanvas.getContext('2d'),displayTexture=new THREE.CanvasTexture(displayCanvas);displayTexture.colorSpace=THREE.SRGBColorSpace;
 const display=new THREE.Mesh(new THREE.PlaneGeometry(.348,.202),new THREE.MeshBasicMaterial({map:displayTexture,toneMapped:false}));display.position.z=.068;instrument.add(display);
 for(const [j,color] of [[0,0x34383c],[1,0xb87b36],[2,0x445e79]]){
  const wire=new THREE.CatmullRomCurve3([new THREE.Vector3(-.64+j*.055,.35,-.38),new THREE.Vector3(-.65+j*.055,.19,-.45),new THREE.Vector3(sensorX+j*.025,.17,-.43),new THREE.Vector3(sensorX+j*.025,.48,-.40),new THREE.Vector3(sensorX+j*.025,.55,-.33)]);
  boxRoot.add(new THREE.Mesh(new THREE.TubeGeometry(wire,30,.008,8,false),mat(color,{roughness:.85})));
 }
 const bubbles=Array.from({length:32},(_,i)=>{
  const o=ellipsoid(mat(0xc2ebf5,{transparent:true,opacity:.68,roughness:.14,metalness:.05,depthWrite:false}),0,0,0,1,1,1);o.name='Reaktionsbläschen';o.visible=false;drops.add(o);return o;
 });
 let measurement=0,displayClock=0;
 let lastMeasurement='';
 function drawMeasurement(value){const key=value.toFixed(1);if(key===lastMeasurement)return;lastMeasurement=key;
  dc.fillStyle='#06171d';dc.fillRect(0,0,512,300);dc.font='bold 25px monospace';dc.fillStyle='#81c9d0';dc.fillText(['BOHRTIEFE','SÄURETEST','UV-SPEKTRUM'][id]+'  SIM',18,36);
  dc.fillStyle='#a6f9b4';dc.font='bold 62px monospace';dc.fillText(value.toFixed(1)+(id===0?' mm':id===1?' u':' %'),18,106);
  dc.strokeStyle='#21464c';dc.lineWidth=2;for(let i=0;i<6;i++){dc.beginPath();dc.moveTo(18,136+i*26);dc.lineTo(494,136+i*26);dc.stroke();}
  const ratio=value/[8.4,76.2,100][id];dc.beginPath();dc.strokeStyle='#75d9f0';dc.lineWidth=4;
  for(let i=0;i<=120;i++){const f=i/120,v=id===2?(.08+.75*Math.exp(-(((f-.22)/.085)**2))+.54*Math.exp(-(((f-.54)/.105)**2))+.28*Math.exp(-(((f-.80)/.06)**2))):(.06+.72*f+.05*Math.sin(i*.30));
   const y=280-140*ratio*v;i?dc.lineTo(18+476*f,y):dc.moveTo(18,y);}
  dc.stroke();displayTexture.needsUpdate=true;
 }
 drawMeasurement(0);
 let sample=null,top=.30,target=new THREE.Vector2(.25,.06),phase='empty',t=0,sound=()=>{},seated=null,workHint=null,workCrosshair=null,grabbing=false,uvPlaced=false,dustIndex=0,done=false,receipt=0;
 const height=()=>id===2?.205:Math.min(.61,Math.max(.27,top+(id===0?.149:.142)));
 const rightPose=new THREE.Vector3(),leftPose=new THREE.Vector3(),toolOffset=new THREE.Vector3(.009,0,-.019),dropEnd=new THREE.Vector3(),upAxis=new THREE.Vector3(0,1,0);
 function placeGloves(dt=.016,press=0,initial=false){
  if(!seated&&!initial)return;
  const flex=id<2?(seated||phase==='run'||phase==='analysis'?.81:.28):grabbing?.72:uvPlaced?.15:.10;
  const arm=gloves[1].pose(rightPose.set(target.x,height()-press,target.y),{flex,dt,twist:-target.x*.22});
  // The raycast point is the target; never feed a smoothed or clamped tip back into it.
  const supportX=THREE.MathUtils.clamp(-.38+(target.x+.10)*.18,-.59,-.16),supportZ=THREE.MathUtils.clamp(target.y+.09,-.25,.33);
  gloves[0].pose(leftPose.set(supportX,.24+(phase==='run'?.025:0),supportZ),{flex:phase==='run'?.49:.20,dt,twist:.12});
  // Keep the tool just beneath the real gripping fingers, aligned to the
  // selected contact point. The fingers curl around the handle.
  if(id<2)tool.position.copy(gloves[1].tipLocal).add(toolOffset);
 }
 function status(lines,color=0xc29346){card.refresh([spec.title,...lines]);led.color.setHex(color);led.emissive.setHex(color);}
 function mount(ex){
  sample=ex;tray.add(ex.pivot);ex.pivot.rotation.set(0,0,0);const original=ex.modelBounds.getSize(new THREE.Vector3()).multiplyScalar(ex.modelScale);
  const scale=Math.min(1,.30/Math.max(original.x,original.z),.25/Math.max(.001,original.y));ex.pivot.scale.setScalar(scale);ex.pivot.position.set(0,.055,0);ex.pivot.visible=false;ex.state='lab';
  top=tray.position.y+.055+original.y*scale;phase='receiving';receipt=0;tray.position.z=-.42;ex.pivot.visible=false;status(['PROBENÜBERGABE'],0xc29346);placeGloves();
 }
 function finishReceipt(){phase='ready';status(['PROBE '+String.fromCharCode(65+progress.sampleAt(id))+' · BEREIT'],0x76cf9e);placeGloves();
 }
 const cursor=new THREE.Vector2(),pointerRay=new THREE.Raycaster(),workPlane=new THREE.Plane(),planeHit=new THREE.Vector3(),planeNormal=new THREE.Vector3(),planeOrigin=new THREE.Vector3(),localHit=new THREE.Vector3();
 let hint=()=>phase==='done'?'Analyse abgeschlossen · ESC / WASD: verlassen':phase==='run'||phase==='analysis'?'Analyse läuft · ESC / WASD: verlassen':id===2?(uvPlaced?'Maus: zum Kippschalter führen · Rechtsklick: UV einschalten':grabbing?'Maus: Probe unter die Lampe schieben · Rechtsklick: absetzen':spec.hint):spec.hint;
 function enter(){
  if(done){notice(spec.title,spec.result);return;}
  if(!sample||phase==='receiving'){notice(spec.title,'Schleuse zuerst eine Gesteinsprobe über die zugehörige Aussenluke ein.');return;}
  if(!inCabin()||engine.labWork||engine.state!=='playing'||engine.dialogOpen)return;
  if(!canSit()){notice(spec.title,'Lege den Raumanzug in der Luftschleuse ab.');return;}
  seated={pos:engine.camera.position.clone(),yaw:engine.yaw,pitch:engine.pitch,near:engine.camera.near,fov:engine.camera.fov};
  engine.keys.clear();engine.select(null);
  // The fixed work view leans close to the chamber with no office chair.
  // This magnifies the actual 3D laboratory workspace without cutting away
  // the rock, instrument or walls. Mouse moves the raycast work-plane cursor.
  const pos=boxRoot.localToWorld(new THREE.Vector3(0,.745,.490));
  engine.camera.position.copy(pos);engine.camera.near=.023;engine.camera.fov=76;engine.camera.updateProjectionMatrix();
  engine.labWork={move,click,leave,hint};gloves.forEach(g=>g.setActive(true));placeGloves(.1);
  const aim=boxRoot.localToWorld(new THREE.Vector3(0,.23,-.07)),dir=aim.sub(engine.camera.position).normalize();engine.yaw=Math.atan2(-dir.x,-dir.z);engine.pitch=Math.asin(dir.y);engine.applyView();engine.camera.updateMatrixWorld(true);
  const point=boxRoot.localToWorld(new THREE.Vector3(target.x,height(),target.y)).project(engine.camera);cursor.set(point.x,point.y);
  workCrosshair=document.createElement('div');workCrosshair.setAttribute('aria-hidden','true');workCrosshair.style.cssText='position:fixed;z-index:13;left:50%;top:50%;width:12px;height:12px;border:1.5px solid #fff;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 2px #000,inset 0 0 2px #000';document.body.append(workCrosshair);drawCursor();
  workHint=document.createElement('aside');workHint.style.cssText='position:fixed;left:18px;bottom:22px;z-index:12;max-width:min(480px,48vw);background:rgba(12,25,34,.90);border:1px solid #698594;border-radius:8px;color:#e8f2f4;padding:10px 13px;font:14px/1.45 system-ui;pointer-events:none';document.body.append(workHint);
  workHint.textContent=hint()+' · ESC / WASD: verlassen';engine.syncHUD();engine.setReachHint();
 }
 function leave(){
  if(!seated)return;
  if(id===1&&phase==='run'&&!contactAttempted){placeGloves(.016,.037*Math.sin(Math.PI*.45/1.1));prepareAcidContact();contactAttempted=true;}
  const s=seated;seated=null;gloves.forEach(g=>g.setActive(false));engine.labWork=null;workHint?.remove();workHint=null;workCrosshair?.remove();workCrosshair=null;engine.camera.near=s.near;engine.camera.fov=s.fov;engine.camera.updateProjectionMatrix();engine.camera.position.copy(s.pos);engine.yaw=s.yaw;engine.pitch=s.pitch;engine.keys.clear();engine.applyView();engine.setReachHint();engine.syncHUD();
 }
 function drawCursor(){if(!workCrosshair)return;const rect=engine.canvas.getBoundingClientRect();workCrosshair.style.left=(rect.left+(cursor.x+1)*rect.width/2)+'px';workCrosshair.style.top=(rect.top+(1-cursor.y)*rect.height/2)+'px';}
 function move(dx,dy){
  if(!seated||phase!=='ready')return;
  const rect=engine.canvas.getBoundingClientRect();
  // Under Pointer Lock the virtual cursor moves one screen pixel per mouse pixel.
  cursor.set(clamp(cursor.x+2*dx/rect.width,-.98,.98),clamp(cursor.y-2*dy/rect.height,-.98,.98));drawCursor();
  engine.camera.updateMatrixWorld(true);boxRoot.updateWorldMatrix(true,false);
  pointerRay.setFromCamera(cursor,engine.camera);
  const normal=planeNormal.set(0,1,0).transformDirection(boxRoot.matrixWorld);
  workPlane.setFromNormalAndCoplanarPoint(normal,boxRoot.localToWorld(planeOrigin.set(0,height(),0)));
  if(!pointerRay.ray.intersectPlane(workPlane,planeHit))return;
  const q=boxRoot.worldToLocal(localHit.copy(planeHit));target.set(clamp(q.x,-.32,.65),clamp(q.z,-.24,.30));
  if(grabbing){tray.position.x=clamp(target.x,-.43,.43);tray.position.z=-.03;}placeGloves();
 }
 function near(x,z,r=.15){return Math.hypot(target.x-x,target.y-z)<r;}
 function start(){
  phase='run';t=0;contactPoint=null;dropOrigin=null;contactAttempted=false;dustFraction=0;if(id===0)contactPoint=findRockSurface(tray.position.x,tray.position.z);measurement=0;drawMeasurement(0);status(['VERSUCH LÄUFT'],0x70b0e5);sound();sound=noiseSound(engine.audio.ctx,id===0?'drill':id===1?'pipette':'uv');
 }
 function click(button){
  if(button!==2||phase!=='ready')return;
  if(id===2){
   if(uvPlaced){if(near(switchTarget.x,switchTarget.y,.18)){switchLever.rotation.x=.45;lampFace.emissive.setHex(0x7962ff);lampFace.emissiveIntensity=1.5;sample?.modelHolder?.traverse(o=>{if(!o.isMesh)return;const tint=m=>{if(!m?.emissive)return m;const n=m.clone();n.emissive.setHex(0x9261ff);n.emissiveIntensity=.35;return n;};o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material);});start();}else engine.audio.play('error');return;}
   if(grabbing){if(Math.abs(tray.position.x-lampTarget.x)<.13){tray.position.x=lampTarget.x;grabbing=false;uvPlaced=true;status(['PROBE UNTER UV-LAMPE'],0x70b0e5);}else{engine.audio.play('error');}return;}
   if(near(tray.position.x,tray.position.z,.23)){grabbing=true;status(['PROBENSCHLITTEN'],0x70b0e5);}else engine.audio.play('error');return;
  }
  if(near(tray.position.x,tray.position.z,.17)){target.set(tray.position.x,tray.position.z);placeGloves();start();}else engine.audio.play('error');
 }
 function spawnDust(){
  if(!contactPoint)return;
  const i=dustIndex++%dustCount,j=i*3;positions[j]=contactPoint.x+(Math.random()-.5)*.012;positions[j+1]=contactPoint.y+.003;positions[j+2]=contactPoint.z+(Math.random()-.5)*.012;
  speeds[j]=(Math.random()-.5)*.18;speeds[j+1]=.10+Math.random()*.21;speeds[j+2]=(Math.random()-.5)*.18;life[i]=.45+Math.random()*.4;sizes[i]=.00065+Math.random()*.0021;alphas[i]=.50+Math.random()*.35;shades[i]=.75+Math.random()*.4;
 }
 function update(dt){
  if(!seated&&phase!=='receiving'&&phase!=='run'&&phase!=='analysis'&&!dust.visible)return;
  if(phase==='receiving'){receipt+=dt;const q=THREE.MathUtils.smoothstep(receipt,0,.45);receiveDoor.position.y=.29+.40*q;if(receipt>.45){sample.pivot.visible=true;tray.position.z=THREE.MathUtils.lerp(-.42,-.03,THREE.MathUtils.smoothstep(receipt,.45,1.25));}if(receipt>1.25)receiveDoor.position.y=.69-.40*THREE.MathUtils.smoothstep(receipt,1.25,1.65);if(receipt>=1.65){receiveDoor.position.y=.29;tray.position.z=-.03;finishReceipt();}}
  // Cursor move updates the actual IK target immediately; stationary ready hands need no GPU upload.
  if(workHint){const text=hint()+(phase==='ready'?' · ESC / WASD: verlassen':'');if(workHint.textContent!==text)workHint.textContent=text;}
  if(phase==='run'){
   t+=dt;
   measurement=[8.4,76.2,100][id]*THREE.MathUtils.clamp((t-(id===1?.95:id===0?.4:0))/(2.8-(id===1?.95:id===0?.4:0)),0,1);
   if(id===0){
    const contact=Math.min(1,t/.45)*Math.min(1,Math.max(0,(2.8-t)/.42));
    placeGloves(dt,.025*contact);bit.rotation.y+=dt*45;dust.visible=true;
    if(t>.4&&t<2.42){dustFraction+=dt*1100;while(dustFraction>=1){spawnDust();dustFraction--;}}
   }else if(id===1){
    placeGloves(dt,.037*Math.sin(Math.PI*Math.min(1,t/1.1)));
    if(t>=.45&&!contactAttempted){contactAttempted=true;prepareAcidContact();}
    if(t>=.45&&dropOrigin&&contactPoint){
     if(t<.95){const f=clamp((t-.45)/.50,0,1);drop.visible=true;drop.position.copy(dropOrigin).lerp(dropEnd.copy(contactPoint).addScaledVector(upAxis,.009),f*f);}
     else{drop.visible=false;wet.visible=wet.geometry.attributes.position?.count>0;}
     for(const [i,o] of bubbles.entries()){
      const p=bubbleContacts[i],age=t-.95-i*.032,cycle=.42+(i%5)*.08,f=age%cycle/cycle,rad=.0008+.0030*Math.sin(Math.PI*f);
      o.visible=!!p&&age>=0&&f<.93&&t<2.8;
      if(o.visible){o.position.set(p.x,p.y+rad*.65,p.z);o.scale.set(rad,rad*.85,rad);o.material.opacity=.75*(1-f*f);}
     }
    }

   }
   if(id===2)placeGloves(dt);
   if(t>=2.8){bubbles.forEach(o=>o.visible=false);measurement=[8.4,76.2,100][id];drawMeasurement(measurement);phase='analysis';t=0;sound();sound=noiseSound(engine.audio.ctx,'analysis');status(['ANALYSE LÄUFT'],0x70b0e5);placeGloves();}
  }else if(phase==='analysis'){
   t+=dt;if(t>=2.3){phase='done';done=true;sound();ping(engine.audio.ctx);status(['ANALYSE ABGESCHLOSSEN'],0x76cf9e);if(progress.analyze(id)){notice(spec.title,spec.result);finished();}}
  }
  displayClock+=dt;if(phase==='run'&&displayClock>.065){displayClock=0;drawMeasurement(measurement);}
  if(dust.visible){let alive=false;dust.material.uniforms.viewport.value=engine.renderer.getDrawingBufferSize(viewport).y;for(let i=0;i<dustCount;i++){if(life[i]<=0)continue;alive=true;const j=i*3;life[i]-=dt;
   // Fine powder in the sealed chamber is damped slightly by the air.
   speeds[j+1]-=1.62*dt;for(let k=0;k<3;k++){speeds[j+k]*=Math.exp(-1.8*dt);positions[j+k]+=speeds[j+k]*dt;}
   if(positions[j+1]<.12)life[i]=0;if(life[i]<=0){positions[j+1]=-5;alphas[i]=0;}else alphas[i]=Math.min(alphas[i],life[i]*1.8);
  }for(const k of ['position','grainAlpha','grainSize','grainShade'])dustGeo.attributes[k].needsUpdate=true;if(!alive&&phase!=='run')dust.visible=false;}

 }
 gloves.forEach(g=>g.setActive(true));placeGloves(.016,0,true);gloves.forEach(g=>g.setActive(false));for(const o of boxRoot.children){if(o.isMesh&&o!==receiveDoor&&o!==switchLever&&o!==tool)freezeLocal(o);}
 g.traverse(o=>{if(o.isMesh&&(!o.geometry.parameters||!(o.geometry.parameters.height>.5&&o.geometry.parameters.width>.8))){o.castShadow=false;o.receiveShadow=false;}if(o.isMesh)o.frustumCulled=true;});g.updateWorldMatrix(true,true);
 engine.register(g,{solid:false,interactive:true,hoverHint:spec.title+' · Arbeiten',onClick:enter});
 return {root:g,boxRoot,hardware:hw,workLights,lampMaterial:em,mount,update,enter,leave,move,click,get phase(){return phase;},get target(){return target.clone();},get sample(){return sample;},get fingertip(){return gloves[1].tipWorld;},get acidContact(){return contactPoint?.clone()??null;},dispose(){leave();sound();gloves.forEach(g=>g.dispose());}};
}

// A small terrestrial-style map in the helmet, not a physical sign outside.
export function createSampleMap(engine,science,progress,bag,{bonusCase,solar,flag}={}){
 const wrap=document.createElement('aside');wrap.setAttribute('aria-label','Mondkarte und Probenstatus');wrap.style.cssText='position:fixed;z-index:12;right:17px;top:147px;width:196px;max-width:26vw;pointer-events:none;background:rgba(10,18,26,.85);border:1px solid #8194a3;border-radius:8px;padding:8px;color:#ecf5ff;font:12px/1.4 system-ui;display:none';
 const heading=document.createElement('div');heading.style.cssText='font-weight:700;margin-bottom:4px';heading.textContent='MONDKARTE · M';
 const c=document.createElement('canvas');c.width=c.height=300;c.style.cssText='width:100%;display:block';const label=document.createElement('div');label.style.cssText='margin-top:5px;white-space:pre-line';wrap.append(heading,c,label);document.body.append(wrap);
 const ctx=c.getContext('2d'),s=2.35,X=x=>150+x*s,Z=z=>150-z*s;let last='',visible=true,active=false;
 function toggle(e){if(e.code==='KeyM'&&!e.repeat&&active&&!engine.airborne){visible=!visible;wrap.style.display=visible?'block':'none';}}
 window.addEventListener('keydown',toggle);
 function update(show){
  active=show;wrap.style.display=show&&visible?'block':'none';if(!show||!visible)return;
  const p=engine.camera.position,key=[p.x.toFixed(1),p.z.toFixed(1),engine.yaw.toFixed(2),...science.map(ex=>ex.state),solar?.repaired,bonusCase?.complete,flag?.complete].join();if(key===last)return;last=key;
  ctx.fillStyle='#111e2a';ctx.fillRect(0,0,300,300);ctx.strokeStyle='#314252';ctx.lineWidth=1;
  for(let i=-50;i<=50;i+=10){ctx.beginPath();ctx.moveTo(X(i),Z(-55));ctx.lineTo(X(i),Z(55));ctx.moveTo(X(-55),Z(i));ctx.lineTo(X(55),Z(i));ctx.stroke();}
  ctx.beginPath();ctx.arc(150,150,56*s,0,Math.PI*2);ctx.strokeStyle='#83919d';ctx.stroke();
  ctx.fillStyle='#718395';ctx.fillRect(X(-9.45),Z(34),18.9*s,14*s);ctx.fillRect(X(-1.31),Z(20),2.62*s,4*s);ctx.fillStyle='#fff';ctx.font='14px system-ui';ctx.textAlign='center';ctx.fillText('BASIS',X(0),Z(38));
  ctx.fillStyle='#b5c4cb';ctx.fillRect(X(-3),Z(3),6*s,6*s);ctx.font='12px system-ui';ctx.fillText('LM',X(0),Z(-5));
  for(let i=0;i<3;i++){ctx.fillStyle=progress.count(i)?'#8ee0ac':'#ffc36f';ctx.fillRect(X(-8.60+i*1.90)-2,Z(34.3)-3,5,5);}
  for(const q of LUNAR_CRATERS){ctx.beginPath();ctx.arc(X(q.x),Z(q.z),q.r*s,0,Math.PI*2);ctx.strokeStyle='#8795a3';ctx.lineWidth=1.6;ctx.stroke();}
  for(const [i,q] of SOLAR_SITES.entries()){ctx.fillStyle=solar?.units[i]?.phase==='done'?'#81d8a3':'#8abbff';ctx.fillRect(X(q.x)-5,Z(q.z)-5,10,10);}
  ctx.fillStyle='#e3b9ff';ctx.fillRect(X(BONUS_CHEST.x)-4,Z(BONUS_CHEST.z)-4,8,8);ctx.font='10px system-ui';ctx.fillText('Kiste',X(BONUS_CHEST.x)+14,Z(BONUS_CHEST.z)+12);
  if(flag){const fx=X(flag.site.x),fy=Z(flag.site.z);ctx.strokeStyle=flag.complete?'#81d8a3':'#ef5260';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(fx,fy+7);ctx.lineTo(fx,fy-8);ctx.stroke();ctx.fillStyle=flag.complete?'#81d8a3':'#e33142';ctx.fillRect(fx,fy-8,9,8);ctx.fillStyle='#fff';ctx.fillRect(fx+3.5,fy-7,2,6);ctx.fillRect(fx+1.5,fy-5,6,2);}
  ctx.strokeStyle='#718395';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(X(0),Z(34));ctx.lineTo(X(0),Z(LAUNCH.centerZ));ctx.lineTo(X(LAUNCH.boardingEnd),Z(LAUNCH.centerZ));ctx.stroke();
  for(const [i,ex] of science.entries()){
   const m=ex.meta,x=X(m.x),y=Z(m.z),collected=ex.state!=='ground';
   if(m.preserveRelief){ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.strokeStyle='#88939d';ctx.stroke();}
   ctx.fillStyle=collected?'#81d8a3':m.bonus?'#e3b9ff':'#ffd277';ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#101e28';ctx.font='bold 14px system-ui';ctx.fillText(collected?'✓':String.fromCharCode(65+i),x,y+4.5);
  }
  // Forward is (-sin(yaw),-cos(yaw)) on the world X/Z plane.
  ctx.save();ctx.translate(X(p.x),Z(p.z));ctx.rotate(Math.PI+engine.yaw);ctx.fillStyle='#76dbff';ctx.strokeStyle='#09141e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  const collected=[...bag].filter(ex=>!ex.meta.bonus).length+progress.reserved;
  label.textContent='Gesammelt: '+collected+'/3\nAbgegeben: '+progress.delivered+'/3\nSolarpanele: '+(solar?.repaired??0)+'/3\nBonus: '+(bonusCase?.complete?'verstaut':science.find(e=>e.meta.bonus)?.state==='bag'?'in Tasche':'D → LEM-Kiste')+(flag?'\nFlagge (Bonus): '+(flag.complete?'aufgestellt ✓':'beim LEM'):'');
 }
 return {update,dispose(){window.removeEventListener('keydown',toggle);wrap.remove();}};
}

// PC information and optional local video. Missing media never blocks progress.
export function createMoonComputers(engine,monitors,progress,notice,finished=()=>{}){
 let read=false,active=null,last='';
 function close(resume=true){
  if(!active)return;const item=active;active=null;item.player?.dispose();item.d?.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.canMove)engine.captureMouse();
 }
 function open(i){
  if(i===0&&!progress.complete){notice('PC','Der Mondbericht wird nach den drei Untersuchungen freigeschaltet.');return;}
  if(active||engine.dialogOpen)return;
  engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
  if(i===1){
   const item={player:null};active=item;
   item.player=showLocalVideo({src:MOON_VIDEO,title:'Lernvideo · Mond',fullscreen:true,onClose(){if(active!==item)return;active=null;engine.dialogOpen=false;engine.syncHUD();if(engine.canMove)engine.captureMouse();}});
   return;
  }
  const d=document.createElement('dialog');d.style.cssText='max-width:min(760px,90vw);width:min(760px,90vw);max-height:90vh;background:#15242e;color:#eef6f9;border:1px solid #7a97a4;border-radius:9px;padding:24px;font:20px/1.6 system-ui';
  const title=document.createElement('h2');title.style.cssText='margin:0 0 12px;font-size:23px';title.textContent='Der Mond – Gestein und Entstehung';d.append(title);
  for(const spec of EXPERIMENTS){const p=document.createElement('p');const strong=document.createElement('strong');strong.textContent=spec.title+' – ';p.append(strong,document.createTextNode(spec.result));d.append(p);}
  for(const text of MOON_REPORT){const p=document.createElement('p');p.textContent=text;d.append(p);}
  const credit=document.createElement('small');credit.textContent='Grundlage: NASA Science – Moon Composition / Moon Formation.';d.append(credit);
  const ok=document.createElement('button');ok.textContent='Gelesen – weiter';ok.style.cssText='display:block;margin:16px 0 0 auto;padding:8px 18px';ok.onclick=()=>{read=true;update();close();finished();};d.append(ok);
  d.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(d);active={d};try{d.showModal();ok.focus();}catch{close(false);}
 }
 function update(){const key=progress.complete+' '+read;if(last===key)return;last=key;monitors[0].refresh(['MONDBERICHT',progress.complete?(read?'GELESEN · ERNEUT ÖFFNEN':'LESEN · PFLICHTAUFGABE'):'WARTET AUF 3 ANALYSEN']);monitors[1].refresh(['LERNVIDEO','VIDEO ABSPIELEN · FREIWILLIG']);}
 return {open,update,get readComplete(){return read;},dispose(){close(false);}};
}
