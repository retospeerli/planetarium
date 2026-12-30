import {ruggedMonitor} from './moon-hardware226.js';
import {labTable as anchoredBench,issMaterials} from './iss-interior228.js';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
import {THREE,box} from './engine.js?v=5.25';
import {panel} from './astro-room.js?v=1.68';
import {pairTrial,FALL_HEIGHT,EARTH_G} from './fall-physics.js?v=1.22';
import {startModelLoading} from './model-loader.js?v=1.15';
import {showLocalVideo,DROP_VIDEO} from './local-video.js?v=1.33';
import {createMoonPCScreen} from './moon-pc-screen.js?v=1.33';
import {createImpactDust} from './lunar-dust.js?v=1.39';
import {vacuumImpacts,HAMMER_SETTLE_TIME} from './lunar-motion.js?v=1.33';
const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const mat=(color,more={})=>new THREE.MeshStandardMaterial({color,roughness:.62,...more});
function cyl(r,h,m,x=0,y=0,z=0,r2=r){const o=new THREE.Mesh(new THREE.CylinderGeometry(r2,r,h,18),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o;}
function label(root,w,h,text,x,y,z,yaw=0){const p=panel(w,h,text);p.mesh.position.set(x,y,z);p.mesh.rotation.y=yaw;root.add(p.mesh);return p;}
function collider(engine,o){o.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(o));}

// Uploaded original GLBs. The atlas contains eleven feathers; node 5 is
// feather_002, an asymmetrically barred, falcon-like flight feather. Each
// pivot is aligned upright and its lowest point is the common drop datum.
export const DROP_MODELS=Object.freeze({
 hammer:{file:'./assets/models/fall-experiment/hammer.glb',size:.33,rotateY:Math.PI/2},
 feather:{file:'./assets/models/fall-experiment/bird_feathers_atlas.glb',detailNode:5,size:.29,rotateY:Math.PI/2}
});
export function makeDropPair(parent,{notice=()=>{}}={}){
 const pair={pickable:true,errors:[]},entries=[];
 for(const [key,meta] of Object.entries(DROP_MODELS)){
  const pivot=new THREE.Group(),name=key==='hammer'?'Hammer':'Feder';pivot.name=name;parent.add(pivot);pair[key]=pivot;
  const ex={meta:{...meta,name,lifeSize:true,fit:'height',groundModel:true},pivot,loaded:false,status:{refresh(msg,error=false){if(error){pair.errors.push(msg);notice(msg);}}},onModelLoaded(){
   // Drop the other atlas specimens from the scene; the selected texture and
   // mesh are unchanged. This also keeps the raycast bounds to one feather.
   const hidden=[];ex.modelHolder.traverse(o=>{if(!o.visible&&o.parent?.visible)hidden.push(o);});for(const o of hidden){o.traverse(n=>n.geometry?.dispose());o.removeFromParent();}
   pivot.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.raycast=pair.pickable?THREE.Mesh.prototype.raycast:()=>{};if(key==='feather'){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.side=THREE.DoubleSide;m.alphaTest=.18;m.transparent=false;m.depthWrite=true;m.needsUpdate=true;}}}});
  }};
  entries.push(ex);
 }
 const loading=startModelLoading(entries);
 Object.defineProperty(pair,'ready',{get:()=>entries.every(ex=>ex.loaded)&&!pair.errors.length});
 pair.entries=entries;pair.loading=loading;pair.dispose=()=>loading.stop();return pair;
}
const names=['hammer','feather'];
function movePair(pair,positions,yaw=0){names.forEach((k,i)=>{pair[k].position.copy(positions[i]);pair[k].rotation.set(0,yaw,0);});}
function pickable(pair,on){pair.pickable=on;for(const k of names)pair[k].traverse(o=>{if(o.isMesh)o.raycast=on?THREE.Mesh.prototype.raycast:()=>{};});}

function makeSupportPose(pair){
 const contactCorners=new Map();
 function corners(k){
  if(contactCorners.has(k))return contactCorners.get(k);
  const pivot=pair[k],points=[];pivot.updateWorldMatrix(true,true);const inverse=pivot.matrixWorld.clone().invert();
  pivot.traverse(o=>{if(!o.isMesh||!o.visible)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox,m=inverse.clone().multiply(o.matrixWorld);
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])points.push(v(x,y,z).applyMatrix4(m));
  });contactCorners.set(k,points);return points;
 }
 function pose(k,position,yaw,tilt,roll=0){
  const pivot=pair[k];pivot.rotation.set(tilt,yaw,roll,'YXZ');
  const b=new THREE.Box3();for(const c of corners(k))b.expandByPoint(c.clone().applyQuaternion(pivot.quaternion));
  const center=b.getCenter(v());pivot.position.copy(position).sub(v(center.x,b.min.y,center.z));
 }
 return pose;
}

// Level 3: Earth laboratory, one sealed transparent tube. First release
// under ambient pressure, then evacuate the tube with the physical pump.
// Gravity and release height remain identical throughout the experiment.
export function buildDropChambers(engine,parent,{x=-3.9,z=-17.55,lockedMessage='Beantworte zuerst die Frage am Ausgang.',onComplete}){
 const g=new THREE.Group();g.name='Fallröhre und Vakuumpumpe';g.position.set(x,0,z);parent.add(g);
 const steel=mat(0x80939e,{metalness:.55}),dark=mat(0x24343d),glass=mat(0x9bcade,{side:THREE.DoubleSide,transparent:true,opacity:.08,depthWrite:false}),lamp=mat(0xb1d8e5,{emissive:0x6baabb,emissiveIntensity:.8});
 const podium=box(2.76,.24,1.20,dark,0,.12,0);g.add(podium);collider(engine,podium);
 const tube=new THREE.Group();tube.name='Fallröhre · Hammer und Feder';tube.position.set(-.56,.24,0);g.add(tube);
 tube.add(cyl(.70,.10,steel,0,.05),cyl(.70,.10,steel,0,1.99),cyl(.62,.045,dark,0,.10));
 const shell=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,1.85,80,1,true),glass);shell.position.y=1.03;shell.castShadow=false;tube.add(shell);
 for(const y of [.13,1.94]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.025,10,80),steel);ring.rotation.x=Math.PI/2;ring.position.y=y;tube.add(ring);}
 for(const xx of [-.66,.66])tube.add(cyl(.023,1.9,steel,xx,1.04,-.12));
 tube.add(box(1.12,.035,.10,lamp,0,1.91,0));
 const pair=makeDropPair(tube,{notice:msg=>engine.showInteractionNotice(msg)}),base=.125,pose=makeSupportPose(pair);
 const title=label(tube,1.40,.24,['FALLRÖHRE','g = 9,81 m/s²'],0,2.18,.35);
 const data=label(tube,1.44,.25,'GESPERRT',0,.22,.69);
 const pump=new THREE.Group();pump.name='Vakuumpumpe';pump.position.set(.82,.24,0);g.add(pump);
 pump.add(box(.86,.14,.86,dark,0,.07),box(.72,.52,.65,steel,0,.40),cyl(.24,.56,dark,0,.65,0));
 for(let i=0;i<5;i++)pump.add(box(.52,.035,.045,dark,0,.30+i*.08,.35));
 const hose=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-.35,.53,-.14),v(-.49,.72,-.35),v(-.69,.73,-.48),v(-.92,.45,-.45)]),24,.035,10,false),dark);pump.add(hose);
 const pressure=label(pump,.87,.28,['DRUCK','1013 hPa'],0,1.20,.31);
 const switchBase=box(.37,.16,.12,dark,0,.90,.32),switchButton=box(.25,.12,.09,mat(0xb83d2c,{emissive:0x803020,emissiveIntensity:.12}),0,.90,.40);pump.add(switchBase,switchButton);
 const pumpLabel=label(pump,.88,.16,'PUMPE EINSCHALTEN',0,.75,.38);
 const state={enabled:false,air:false,vacuum:false,evacuating:false,evacuated:false,pressure:1013};
 let t=0,pumpTime=0,nextHum=0,running=false,hit=false,notified=false,trial=null,lastLabel='GESPERRT',lastPressure=1013;
 let initialized=false,tipSound=false;
 const ready=()=>{if(!pair.ready){movePair(pair,[v(-.32,base+FALL_HEIGHT,0),v(.32,base+FALL_HEIGHT,0)]);return;}initialized=true;names.forEach((k,i)=>pose(k,v(i?.32:-.32,base+FALL_HEIGHT,0),0,k==='feather'?Math.PI/2:0));};
 function readyLabel(){return !state.enabled?'GESPERRT':!state.air?'ANKLICKEN · MIT LUFT':!state.evacuated?'PUMPE EINSCHALTEN':'ANKLICKEN · VAKUUM';}
 const setData=(next)=>{data.refresh(next);lastLabel=Array.isArray(next)?next.join('|'):next;};
 ready();
 function begin(){
  if(!state.enabled){engine.showInteractionNotice(lockedMessage);return;}
  if(!pair.ready){engine.showInteractionNotice(pair.errors[0]??'Hammer und Feder werden geladen.');return;}
  if(running||state.evacuating)return;
  if(state.air&&!state.evacuated){engine.showInteractionNotice('Evakuiere die Fallröhre mit der Vakuumpumpe.');return;}
  if(state.vacuum)return;
  trial=pairTrial({air:!state.evacuated,g:EARTH_G});t=0;running=true;hit=false;tipSound=false;ready();setData('FALLVERSUCH LÄUFT');
 }
 function evacuate(){
  if(!state.enabled||!state.air||running){engine.showInteractionNotice('Führe zuerst den Fallversuch mit Luft durch.');return;}
  if(state.evacuated||state.evacuating)return;
  pumpTime=0;nextHum=.4;state.evacuating=true;switchButton.material.color.setHex(0x279a55);switchButton.material.emissive.setHex(0x186a36);pumpLabel.refresh('PUMPE LÄUFT');setData('EVAKUIEREN …');
  engine.audio.tone(110,80,.40,.075,'triangle');
 }
 engine.register(tube,{solid:false,interactive:true,hoverHint:'Hammer und Feder fallen lassen',onClick:begin});
 engine.register(pump,{solid:false,interactive:true,hoverHint:'Vakuumpumpe einschalten',onClick:evacuate});
 collider(engine,tube);collider(engine,pump);
 return {root:g,state,tube,pump,pair,begin,evacuate,dispose(){pair.dispose();},enable(){state.enabled=true;},update(dt){
  if(state.evacuating){
   pumpTime+=dt;if(pumpTime>=nextHum&&pumpTime<4){nextHum+=.4;engine.audio.tone(100,95,.39,.045,'triangle');}state.pressure=pumpTime>=4?0:Math.round(1013*Math.exp(-2.1*pumpTime));
   if(state.pressure!==lastPressure){lastPressure=state.pressure;pressure.refresh(['DRUCK',state.pressure===0?'≈ 0 hPa':state.pressure+' hPa']);}
   if(pumpTime>=4){state.evacuating=false;state.evacuated=true;pumpLabel.refresh('VAKUUM BEREIT');ready();setData('ANKLICKEN · VAKUUM');}return;
  }
  if(!running){if(pair.ready&&!initialized)ready();if(state.enabled&&!state.air&&lastLabel!==readyLabel())setData(readyLabel());return;}
  t+=dt;
  for(const [i,k] of names.entries()){
   const end=trial.times[k],settle=THREE.MathUtils.smoothstep(Math.max(0,t-end),0,HAMMER_SETTLE_TIME),p=v(i?.32:-.32,base+trial.at(t,k),0);
   let tilt=k==='feather'?Math.PI/2:Math.PI/2*settle,roll=0,yaw=0;
   if(k==='feather'&&!state.evacuated){const time=Math.min(t,end),fade=1-settle;p.x+=.095*Math.sin(time*4.7);p.z+=.08*Math.sin(time*2.6);tilt+=fade*.65*Math.sin(time*4.4);roll=fade*.5*Math.sin(time*5.7);yaw=fade*.6*Math.sin(time*2.7);}
   pose(k,p,yaw,tilt,roll);
  }
  // The tube transmits impact vibration to the air in the laboratory.
  if(!hit&&t>=trial.times.hammer){hit=true;engine.audio.play('drop');}
  if(!tipSound&&t>=trial.times.hammer+HAMMER_SETTLE_TIME){tipSound=true;engine.audio.tone(142,80,.10,.075,'triangle');}
  if(trial.complete(t)&&t>=Math.max(trial.times.hammer,trial.times.feather)+HAMMER_SETTLE_TIME){running=false;state[state.evacuated?'vacuum':'air']=true;setData(['Hammer '+trial.times.hammer.toFixed(2)+' s','Feder '+trial.times.feather.toFixed(2)+' s']);if(state.vacuum&&!notified){notified=true;onComplete();}}
 }};
}

// Level 4: actual portable objects, interior drop, vacuum-safe staging in
// the existing airlock, then a second release on the real lunar ground.
export function buildLunarDrop(engine,world,base,{inCabin,inAirlock,isVacuum,wearingSuit,notice,onComplete,impact,canPlace,canSetDown}){
 const dust=createImpactDust(engine,world);let impactEvents=[];
 const parent=base.root,F=base.floorAt(0,25),steel=mat(0x84949c,{metalness:.48}),dark=mat(0x273b44),white=mat(0xe0e5e5);
 const desk=new THREE.Group();desk.name='Fallversuch · Labor';desk.position.set(-8.45,F,28.65);desk.rotation.y=Math.PI/2;parent.add(desk);
 const bench=anchoredBench(1.86,.96,.85);desk.add(bench);collider(engine,bench);
 const computer=new THREE.Group();computer.name='Video · Hammer und Feder';computer.position.set(0,1.30,-.30);desk.add(computer);computer.add(box(1.25,.68,.08,dark),box(.12,.16,.08,steel,0,-.40,0));const screen=createMoonPCScreen(1.19,.62,['HAMMER UND FEDER','VIDEO · FREIWILLIG'],{curved:false});screen.mesh.position.z=.041;computer.add(screen.mesh);ruggedMonitor(computer,1.19,.62);
 const tray=new THREE.Group();tray.position.set(0,.86,.15);desk.add(tray);tray.add(box(1.36,.045,.47,dark,0,.022,0));
 const pair=makeDropPair(world.root,{notice:msg=>notice('Fallversuch',msg)});const p0=tray.localToWorld(v(-.34,.052,0)),p1=tray.localToWorld(v(.34,.052,0));movePair(pair,[p0,p1],Math.PI/2);
 // Narrow staging shelf on the opposite side to the suit niche, inside lock.
 const shelf=new THREE.Group();shelf.name='Ablage · Schleuse';shelf.position.set(-.98,F,18.05);parent.add(shelf);const cupboard=box(.43,.73,.94,issMaterials().silver,0,.365,0);shelf.add(cupboard,box(.48,.055,.96,steel,0,.75,0));collider(engine,cupboard);
 const pulseMaterial=new THREE.MeshBasicMaterial({color:0x82d9f5,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
 const shelfPulse=new THREE.Mesh(new THREE.PlaneGeometry(.44,.91),pulseMaterial);
 shelfPulse.rotation.x=-Math.PI/2;shelfPulse.position.y=.781;shelfPulse.visible=false;shelf.add(shelfPulse);
 let pulseTime=0;
 const stagingPositions=[shelf.localToWorld(v(0,.785,-.26)),shelf.localToWorld(v(0,.785,.26))];
 let releaseY=0;
 let stage='table',watched=false,insideDone=false,outsideDone=false,stagedForSuit=false,trial=null,elapsed=0,landed=false,video=null,origins=null,dropYaw=0,placement=null,restInitialized=false,trialAir=false,trialQualifies=false,notified=false;
 // The GLBs were fitted upright for the Earth fall tube. In this level use
 // a centred pose with the exact support face on the chosen horizontal surface.
 const pose=makeSupportPose(pair);
 function flatPair(positions,yaw=0){names.forEach((k,i)=>pose(k,positions[i],yaw,Math.PI/2));}
 function placePair(positions,destination){
  placement={positions:positions.map(p=>p.clone()),from:names.map(k=>{const b=new THREE.Box3().setFromObject(pair[k]);const c=b.getCenter(v());c.y=b.min.y;return c;}),destination,time:0,yaw:engine.yaw};
  stage='placing';pickable(pair,false);syncShelf();
 }
 
 const hint=document.createElement('aside');hint.style.cssText='position:fixed;left:18px;bottom:22px;z-index:12;max-width:min(430px,46vw);background:rgba(12,25,34,.9);color:#eef6fa;border:1px solid #698594;border-radius:8px;padding:9px 12px;font:14px/1.4 system-ui;pointer-events:none;display:none';document.body.append(hint);
 function openVideo(){
  if(engine.dialogOpen||video)return;engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
  video=showLocalVideo({src:DROP_VIDEO,title:'Hammer und Feder · Lernvideo',fullscreen:true,requireWatched:false,onWatched(){watched=true;screen.refresh(['VIDEO ANGESEHEN','HAMMER UND FEDER']);},onClose(complete){video=null;engine.dialogOpen=false;engine.syncHUD();if(engine.canMove)engine.captureMouse();}});
 }
 engine.register(computer,{solid:false,interactive:true,hoverHint:'Lernvideo Hammer und Feder',onClick:openVideo});
 function pick(){
  if(!pair.ready){notice('Fallversuch',pair.errors[0]??'Hammer und Feder werden geladen.');return;}
  if(stage==='falling'||stage==='placing'||stage==='held')return;
  if(!restInitialized){restInitialized=true;flatPair([p0,p1],Math.PI/2);}
  if(stage==='table'&&!inCabin()||stage==='staged'&&!inAirlock())return;
  stage='held';stagedForSuit=wearingSuit();pickable(pair,false);engine.select(null);syncShelf();notice('Fallversuch','Hammer und Feder aufgenommen.');
 }
 for(const k of names)engine.register(pair[k],{solid:false,interactive:true,allowAfterComplete:true,hoverHint:'Hammer und Feder aufnehmen',onClick:pick});
 function stash(){
  if(!needsStaging()||!inAirlock())return;
  placePair(stagingPositions,'staged');notice('Fallversuch','Hammer und Feder werden abgelegt.');
 }
 function needsStaging(){return stage==='held'&&inAirlock();}
 engine.register(tray,{solid:false,interactive:false,hoverHint:'Hammer und Feder ablegen',onClick(){if(stage==='held'&&inCabin())placePair([p0,p1],'table');}});
 engine.objects.get(tray).allowAfterComplete=true;
 engine.register(shelf,{solid:false,interactive:false,allowAfterComplete:true,hoverHint:'',onClick:stash});
 function syncShelf(active=engine.canMove){
  const needed=needsStaging();
  shelfPulse.visible=needed&&active;
  engine.objects.get(shelf).interactive=needed;engine.objects.get(tray).interactive=stage==='held'&&inCabin();
  pulseMaterial.opacity=shelfPulse.visible?.25+.22*(1+Math.sin(pulseTime*4))/2:0;
 }
 function onEquip(value){stagedForSuit=false; /* Gegenstände bleiben liegen, bis der Spieler sie erneut aufnimmt. */}
 function allowEquip(value){if(stage==='placing'||stage==='held'){notice('Fallversuch','Lege Hammer und Feder zuerst ab. Nimm sie nach dem Anziehen wieder auf.');return false;}return true;}
 function allowOutside(){return true;}
 function points(distance){
  const p=engine.camera.position,yaw=engine.yaw,forward=v(-Math.sin(yaw),0,-Math.cos(yaw)),right=v(Math.cos(yaw),0,-Math.sin(yaw));
  return [-.34,.34].map(s=>p.clone().addScaledVector(forward,distance).addScaledVector(right,s));
 }
 function setDown(){
  if(stage!=='held')return false;
  // Set down on the first free floor position, including the airlock.
  // An aimed-at piece of furniture may also be used as a horizontal support.
  const cam=engine.camera,ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(),cam);
  const dir=ray.ray.direction,origin=ray.ray.origin;
  if(dir.y<-.08){for(const b of engine.furniture){const t=(b.max.y-origin.y)/dir.y;if(t<.45||t>2.4||b.max.y-base.floorAt(origin.x,origin.z)>1.45)continue;
   const q=origin.clone().addScaledVector(dir,t),r=v(Math.cos(engine.yaw),0,-Math.sin(engine.yaw));
   const positions=[q.clone().addScaledVector(r,-.34),q.clone().addScaledVector(r,.34)];
   if(positions.every(p=>p.x>b.min.x+.07&&p.x<b.max.x-.07&&p.z>b.min.z+.07&&p.z<b.max.z-.07&&(canSetDown?.(p,b.max.y)??true))){placePair(positions,'floor');return true;}
  }}
  for(const distance of [1.05,.80,1.35,1.60]){const pos=points(distance);
   if(pos.every(p=>canSetDown?.(p)??canPlace(p,inCabin()))){pos.forEach(p=>p.y=base.floorAt(p.x,p.z));placePair(pos,'floor');return true;}
  }
  notice('Fallversuch','Suche eine freie Ablagefläche oder eine freie Stelle am Boden.');return true;
 }
 function release(){
  if(stage!=='held')return false;
  // The mouse button never selects a different physical model. The
  // laboratory has breathable air; the outdoor surface is vacuum. Staging
  // in the lock is deliberate placement, not a completed experiment.
  const air=inCabin(),vacuum=isVacuum();
  if(!air&&!vacuum)return setDown();
  let pos=null,uneven=null;
  for(const distance of [1.48,1.38,1.58,1.28,1.68,1.18,1.78]){
   const candidate=points(distance);
   if(!candidate.every(p=>canPlace(p,air)))continue;
   if(!uneven)uneven=candidate;
   if(Math.abs(base.floorAt(candidate[0].x,candidate[0].z)-base.floorAt(candidate[1].x,candidate[1].z))<.006){pos=candidate;break;}
  }
  pos??=uneven;
  if(!pos){notice('Fallversuch','Suche eine ebene freie Stelle mit ausreichend Platz vor dir.');return true;}
  
  dropYaw=engine.yaw;origins=pos.map(p=>{p.y=base.floorAt(p.x,p.z);return p;});
  releaseY=Math.max(...origins.map(p=>p.y))+FALL_HEIGHT;
  // Equal absolute starting height; each object follows the same gravity
  // law. Tiny unevenness of the ground is accounted for physically.
  const runs=Object.fromEntries(names.map((k,i)=>[k,pairTrial({air,height:releaseY-origins[i].y})]));
  trial={times:Object.fromEntries(names.map(k=>[k,runs[k].times[k]])),at:(t,k)=>runs[k].at(t,k),complete(t){return names.every(k=>t>=this.times[k]);}};
  trialAir=air;trialQualifies=air||wearingSuit();
  elapsed=0;landed=false;impactEvents=air?[]:vacuumImpacts(trial);stage='falling';pickable(pair,false);
  names.forEach((k,i)=>pose(k,v(origins[i].x,releaseY,origins[i].z),dropYaw,k==='feather'?Math.PI/2:0));engine.pitch=-.46;engine.applyView();return true;
 }
 const oldInput=engine.levelInput;engine.levelInput=e=>{
  if(stage==='held'&&(e.button===0||e.button===2)){
   // Preserve targeted tray/shelf placement and allow door controls while
   // carrying. All non-targeted releases invoke the same fall simulation.
   const target=engine.pick();
   if(target===tray&&inCabin()){placePair([p0,p1],'table');return true;}
   if(target===shelf&&inAirlock()){stash();return true;}
   const control=base.airGates.some(g=>g.buttons.some(b=>b.root===target))||base.pressureLever?.root===target;
   if(control&&inAirlock())return oldInput?.(e)===true;
   if(control)return oldInput?.(e)===true;
   return release();
  }
  return oldInput?.(e)===true;
 };
 function update(dt,active){ 
  pulseTime+=dt;syncShelf(active);if(active)dust.update(dt);
  if(pair.ready&&!restInitialized){restInitialized=true;flatPair([p0,p1],Math.PI/2);}
  if(stage==='placing'&&active){
   placement.time+=dt;const u=THREE.MathUtils.clamp(placement.time/.65,0,1),q=u*u*(3-2*u);
   names.forEach((k,i)=>{const p=placement.from[i].clone().lerp(placement.positions[i],q);p.y+=.055*Math.sin(Math.PI*u);pose(k,p,placement.yaw,k==='feather'?Math.PI/2:Math.PI/2*q,k==='feather'?.12*Math.sin(Math.PI*u):0);});
   if(u===1){stage=placement.destination;flatPair(placement.positions,placement.yaw);placement=null;pickable(pair,true);}
  }
  hint.style.display=stage==='held'&&active&&!engine.dialogOpen&&!engine.labWork?'block':'none';
  if(stage==='held'&&active){
   const poses=points(.98);for(const p of poses)p.y=engine.camera.position.y-.55;names.forEach((k,i)=>pose(k,poses[i],engine.yaw,k==='feather'?Math.PI/2:0));hint.textContent='Hammer und Feder · Links- oder Rechtsklick: fallen lassen · Ablage direkt anklicken';
  }
  if(stage!=='falling'||!active)return;elapsed+=dt;
  const air=trialAir;
  names.forEach((k,i)=>{
   const height=trial.at(elapsed,k),impactTime=trial.times[k],after=Math.max(0,elapsed-impactTime),settle=THREE.MathUtils.smoothstep(after,0,HAMMER_SETTLE_TIME);
   const p=origins[i].clone();p.y+=height;
   let tilt=k==='feather'?Math.PI/2:0,roll=0,yaw=dropYaw;
   if(k==='feather'&&air){
    const t=Math.min(elapsed,impactTime),fade=1-settle;
    // Rock, yaw and tumble in air, with continuous sideways drift.
    const drift=Math.sin(t*2.3)*.11+.09*Math.sin(t*4.7);p.x+=drift;p.z+=.10*Math.sin(t*2.6);
    tilt+=fade*.78*Math.sin(t*4.4);roll=fade*.58*Math.sin(t*5.7);yaw+=.65*Math.sin(t*2.7)*fade;
   }
   if(k==='hammer')tilt=Math.PI/2*settle;
   pose(k,p,yaw,tilt,roll);
  });
  if(!landed&&elapsed>=trial.times.hammer){landed=true;if(air)impact();}
  // On level ground the vacuum impacts have identical simulated times.
  // Each impact uses its own timestamp even at variable frame rates.
  while(impactEvents.length&&elapsed>=impactEvents[0].time){
   const ev=impactEvents.shift(),point=origins[ev.kind==='feather'?1:0].clone();
   if(ev.kind==='hammer-settle'){
    // Second contact is the head of the now-flat original hammer GLB.
    const head=pair.hammer.getObjectByName('Boek__0');
    if(head)new THREE.Box3().setFromObject(head,true).getCenter(point);
   }
   point.y=origins[ev.kind==='feather'?1:0].y;dust.emit(point,ev.kind,elapsed-ev.time);
  }
  if(trial.complete(elapsed)&&elapsed>=Math.max(trial.times.hammer,trial.times.feather)+HAMMER_SETTLE_TIME){
   stage='floor';pickable(pair,true);
   if(air){const first=!insideDone;insideDone=true;stagedForSuit=false;notice('Fallversuch',first?(outsideDone?'Beide Fallversuche abgeschlossen.':'Innenversuch beendet. Nimm Hammer und Feder für den Aussenversuch mit.'):'Innenversuch wiederholt.');}
   else if(trialQualifies){const first=!outsideDone;outsideDone=true;notice('Fallversuch',first?(insideDone?'Beide Fallversuche abgeschlossen.':'Aussenversuch beendet. Nimm Hammer und Feder mit zurück ins Labor.'):'Aussenversuch wiederholt.');}
   else notice('Fallversuch','Für den Aussenversuch brauchst du den Raumanzug.');
   if(insideDone&&outsideDone&&!notified){notified=true;onComplete();}
  }
 }
 return {root:desk,pair,dust,shelf,shelfPulse,computer,openVideo,pick,stash,release,onEquip,allowEquip,allowOutside,update,get watched(){return watched;},get insideDone(){return insideDone;},get outsideDone(){return outsideDone;},get complete(){return insideDone&&outsideDone;},get stage(){return stage;},get position(){return pair.hammer.getWorldPosition(v()).lerp(pair.feather.getWorldPosition(v()),.5);},
 dispose(){dust.dispose();pair.dispose();if(video){video.dispose();video=null;engine.dialogOpen=false;}hint.remove();if(engine.levelInput)engine.levelInput=oldInput;}};
}
