// Cinematic and interactive finale. The stellar journey is a fictional
// compression: the real planet separations and model scales are not represented.
// All point positions, vertex colours and collision morph animation come
// from the two supplied GLBs. The existing Schwarzschild model is preserved.
import {buildGalaxyDust} from './galaxy-dust187.js?v=2.03';
import {colourOriginalStars,setGalaxyAppearance} from './galaxy-style189.js?v=2.03';
import {THREE} from './engine.js?v=5.25';
import {sky} from './astro-room.js?v=1.68';
import {createBlackHoleReward,rewardSkyMaterial} from './black-hole-reward189.js?v=1.96';
import {startModelLoading} from './model-loader.js?v=1.54';
import {buildCinematic,FLIGHT_SECONDS,GALAXY_REVEAL,GALAXY_OFFSET,preloadLevel,cinematicPose,cinematicOrientation} from './finale-flight177.js?v=2.03';
import {finalePresentation,COUNTER_SECONDS} from './finale-presentation177.js?v=2.07';
export {preloadLevel};
export const INSTRUCTIONS='Schau dir zuerst die einminütige Reise aus dem Sonnensystem an. Suche dann im freien Flug durch die Galaxie das Schwarze Loch und nähere dich seinem Ereignishorizont. Nach dem Zeitsprung beobachtest du die Galaxienkollision. W/S vor und zurück, A/D seitlich, R/F auf und ab, Q/E rollen, Shift beschleunigen.';
export const PLACEHOLDER=false;
export const FINALE_STAGES=Object.freeze([
 {title:'Milchstrasse · frei befliegbare Galaxie',file:'./assets/models/finale/need_some_space.glb',size:1800},
 {title:'Galaxienkollision · Milchstrasse und Andromeda',file:'./assets/models/finale/galaxy_collision_1-_milky_way_x_andromeda.glb',size:2400}
]);
const CENTER=new THREE.Vector3();
export const BLACK_HOLE_RADIUS=130;
export const HORIZON_RADIUS=BLACK_HOLE_RADIUS*.105;
// The flight in the transfer scene keeps its established apparent view.
// At the handoff, the galaxy AND camera offsets are scaled together once.
// From then on the galaxy and black hole genuinely share one coordinate system.
export const GALAXY_SCALE=128;
export const GALAXY_DIAMETER=FINALE_STAGES[0].size*GALAXY_SCALE;
// No marked target during the cinematic or on entering free flight. The
// small embedded black hole becomes visible only after approaching the
// inner galaxy, without moving it or changing its scale with distance.
export const BLACK_HOLE_REVEAL_FAR=GALAXY_DIAMETER*.25;
export const BLACK_HOLE_REVEAL_NEAR=GALAXY_DIAMETER*.15;
export function blackHoleVisibility(distance){
 return 1-THREE.MathUtils.smoothstep(distance,BLACK_HOLE_REVEAL_NEAR,BLACK_HOLE_REVEAL_FAR);
}
export const FADE_START=.20,FADE_END=.56;
const OUTER_ACCRETION=.83;
export function blackHoleScreenFraction(distance,fov=75,zoom=1){
 const r=BLACK_HOLE_RADIUS*OUTER_ACCRETION;
 if(distance<=r)return Infinity;
 const tan=Math.tan(THREE.MathUtils.degToRad(fov)*.5)/zoom;
 return r/Math.sqrt(distance*distance-r*r)/tan;
}
export function galaxyVisibility(distance,fov=75,zoom=1){
 return 1-THREE.MathUtils.smoothstep(blackHoleScreenFraction(distance,fov,zoom),FADE_START,FADE_END);
}
export const BLACK_HOLE_ENTRY=BLACK_HOLE_RADIUS*.83/Math.sin(Math.atan(FADE_START*Math.tan(THREE.MathUtils.degToRad(75)*.5)));
export function galaxyFlightSpeed(distance,boost=false){
 return (70+50000*(-Math.expm1(-Math.max(0,distance)/270000)))*(boost?3.25:1);
}
export function blackHoleFlightSpeed(distance,boost=false){return galaxyFlightSpeed(distance,boost);}
export function rebaseBlackHole(position){return position.clone();} // same world coordinates
export function sphereEntry(from,to,radius){
 if(from.lengthSq()<=radius*radius)return from.clone();
 const d=to.clone().sub(from),a=d.lengthSq(),b=from.dot(d),c=from.lengthSq()-radius*radius,disc=b*b-a*c;
 if(a===0||disc<0)return null;const t=(-b-Math.sqrt(disc))/a;
 return t>=0&&t<=1?from.clone().addScaledVector(d,t):null;
}
const MOVEMENT_KEYS=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyR','KeyF','KeyC','Space','KeyQ','KeyE','ShiftLeft','ShiftRight']);
function makeStarSprite(){
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
 const g=x.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.90)');g.addColorStop(.36,'rgba(255,255,255,.38)');g.addColorStop(.65,'rgba(255,255,255,.09)');g.addColorStop(1,'rgba(255,255,255,0)');
 x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);
}
// GLTF's morph accessors are relative. The collision clip uses interpolated
// one-hot weights, so the union of all real target poses encloses its motion;
// summing all 44 target deltas, as a generic bound may do, grossly overfits it.
export function originalPointBounds(holder){
 holder.updateWorldMatrix(true,true);
 const inverse=holder.matrixWorld.clone().invert(),b=new THREE.Box3(),p=new THREE.Vector3(),v=new THREE.Vector3(),matrix=new THREE.Matrix4();
 holder.traverse(o=>{
  if(!o.isPoints&&!o.isMesh)return;
  const pos=o.geometry?.attributes?.position;if(!pos)return;
  matrix.multiplyMatrices(inverse,o.matrixWorld);
  const morph=o.geometry.morphAttributes.position||[],relative=o.geometry.morphTargetsRelative;
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i);b.expandByPoint(p.clone().applyMatrix4(matrix));
   for(const target of morph){
    v.fromBufferAttribute(target,i);if(relative)v.add(p);b.expandByPoint(v.applyMatrix4(matrix));
   }
  }
 });
 return b;
}
export function fitFinaleModel(ex,gltf,sprite){
 const holder=ex.modelHolder;holder.scale.setScalar(1);holder.position.set(0,0,0);
 const b=originalPointBounds(holder);if(b.isEmpty())throw Error('Leeres Galaxienmodell');
 const c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),k=ex.spec.size/Math.max(s.x,s.y,s.z);
 // The density centre, rather than the asymmetrical outer spiral-arm
 // bounding-box midpoint, aligns the original galactic nucleus to (0,0,0).
 if(ex.index===0){
  const inverse=holder.matrixWorld.clone().invert(),sum=new THREE.Vector3(),v=new THREE.Vector3(),m=new THREE.Matrix4();let count=0;
  holder.traverse(o=>{if(!o.isPoints)return;const a=o.geometry.attributes.position;m.multiplyMatrices(inverse,o.matrixWorld);for(let i=0;i<a.count;i++){sum.add(v.fromBufferAttribute(a,i).applyMatrix4(m));count++;}});
  if(count)c.copy(sum).divideScalar(count);
 }
 holder.scale.setScalar(k);holder.position.copy(c).multiplyScalar(-k);holder.updateMatrixWorld(true);ex.modelScale=k;ex.originalBounds=b;
 const sourcePoints=[];gltf.scene.traverse(o=>{if(o.isPoints)sourcePoints.push(o);});
 ex.galaxyVisuals=[];
 for(const o of sourcePoints){
  const old=o.material;
  if(ex.index===0)colourOriginalStars(o,holder,b,c);
  o.material=new THREE.PointsMaterial({map:sprite,color:0xffffff,vertexColors:!!o.geometry.attributes.color,size:ex.index===0?5.4:7.4,sizeAttenuation:true,transparent:true,opacity:.84,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:false});
  if(ex.index===0){
   o.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float aStarSize;\n'+shader.vertexShader.replace('#include <logdepthbuf_vertex>','gl_PointSize = clamp(gl_PointSize*aStarSize, .85, 8.5);\n#include <logdepthbuf_vertex>');
   };
   o.material.customProgramCacheKey=()=> 'galaxy-colours189';
   ex.galaxyVisuals.push({material:o.material,size:4.8,opacity:.78});
  }else{
   o.material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <logdepthbuf_vertex>','gl_PointSize = clamp(gl_PointSize, 1.0, 24.0);\n#include <logdepthbuf_vertex>');};
  }
  o.frustumCulled=false;old?.dispose?.();
 }
 if(ex.index===1&&gltf.animations?.length){
  ex.mixer=new THREE.AnimationMixer(gltf.scene);
  const clip=gltf.animations.find(a=>a.name==='Collision')??gltf.animations[0];
  ex.clip=clip;ex.action=ex.mixer.clipAction(clip);ex.action.setLoop(THREE.LoopOnce,1);ex.action.clampWhenFinished=true;
 }
}
// Segment-sphere test detects entry even when a slow frame or boost crosses
// the complete central trigger in one frame.
export function segmentTouchesSphere(from,to,radius){
 const d=to.clone().sub(from),l=d.lengthSq();const t=l?THREE.MathUtils.clamp(-from.dot(d)/l,0,1):0;
 return from.clone().addScaledVector(d,t).lengthSq()<=radius*radius;
}
export function buildLevel(engine,{loadModels=startModelLoading,createCinematic=buildCinematic,createPresentation=finalePresentation}={}){
 const scene=engine.scene,camera=engine.camera,portal=engine.portalParts.map(({object})=>[object,object.visible]);
 const old={bg:scene.background,fog:scene.fog,near:camera.near,far:camera.far,a:engine.ambientLight.intensity,m:engine.mainLight.intensity,f:engine.fillLight.intensity};
 engine.setPlanetariumMode(true);engine.setMainTableVisible(false);portal.forEach(([o])=>o.visible=false);
 scene.background=new THREE.Color(0);scene.fog=null;camera.near=.12;camera.far=1600000;camera.updateProjectionMatrix();
 engine.ambientLight.intensity=engine.mainLight.intensity=engine.fillLight.intensity=0;
 const root=new THREE.Group();root.name='Finale · Reise durch Raum und Zeit';engine.add(root,{solid:false});
 const dome=sky(32000);root.add(dome);
 const oldMaterial=dome.material,skyTexture=oldMaterial.map;dome.material=rewardSkyMaterial(skyTexture);oldMaterial.dispose();
 const reward=createBlackHoleReward({skyTexture,radius:BLACK_HOLE_RADIUS,position:CENTER.clone(),embedded:true});root.add(reward.mesh);
 const sprite=makeStarSprite(),stageModels=new Map();
 const cinematic=createCinematic(root,engine,sprite),presentation=createPresentation(engine);
 let phase='transfer',elapsed=0,disposed=false,loading=null,stamp=null,collisionWatch=0,blackHoleClock=0,galaxyOpacity=1;
 let task='';
 function setTask(text){if(text!==task){task=text;engine.setTask('lab',text);}}
 const free=()=>phase==='galaxy'||phase==='blackhole'||phase==='collision';
 const controls='WASD / R/F · Q/E · Shift: schneller';
 for(const index of [0,1]){
  const spec=FINALE_STAGES[index],pivot=new THREE.Group();pivot.name=spec.title;root.add(pivot);pivot.visible=false;
  const ex={index,spec,pivot,loaded:false,failed:false,meta:{name:spec.title,file:spec.file,size:spec.size,lifeSize:true,miniature:true},
   status:{refresh(message,failed){if(failed){ex.failed=true;ex.error=message;}}},
   onModelLoaded(gltf){if(disposed)return;fitFinaleModel(ex,gltf,sprite);if(index===0)ex.dust=buildGalaxyDust(ex.pivot,ex.originalBounds,sprite);ex.loaded=true;if(phase==='collision'&&index===1)restartCollision();}};
  stageModels.set(index,ex);
 }
 function restartCollision(){const ex=stageModels.get(1);collisionWatch=0;if(ex?.action){ex.mixer.stopAllAction();ex.action.reset();ex.action.play();ex.mixer.update(0);}}
 function resetInput(){engine.keys.clear();}
 function updateGalaxyLook(){
  const ex=stageModels.get(0);
  const distance=camera.position.length(),fade=galaxyVisibility(distance,camera.fov,camera.zoom),visibility=blackHoleVisibility(distance);
  galaxyOpacity=fade;
  setGalaxyAppearance(ex,GALAXY_SCALE,fade);
  reward.mesh.position.copy(CENTER);reward.setAppearance({galaxy:fade,visibility});
  reward.mesh.visible=visibility>.0001;
  if(reward.mesh.visible)reward.update(blackHoleClock);
  return fade;
 }
 function show(next,{continuous=false}={}){
  if(disposed)return;
  const previous=phase,previousPosition=camera.position.clone(),previousHeading=camera.quaternion.clone(),rot=stageModels.get(0).pivot.rotation.y;
  phase=next;elapsed=0;stamp=null;if(!continuous||previous==='transfer')resetInput();presentation.clear();
  cinematic.group.visible=phase==='transfer';reward.mesh.visible=phase==='galaxy'||phase==='blackhole';
  for(const [i,ex] of stageModels){ex.pivot.visible=(phase==='galaxy'&&i===0)||(phase==='collision'&&i===1);ex.pivot.position.copy(CENTER);if(i!==1||phase!=='collision')ex.mixer?.stopAllAction();}
  if(phase==='transfer'){
   blackHoleClock=0;galaxyOpacity=1;stageModels.get(0).pivot.scale.setScalar(1);
   camera.position.copy(CENTER);cinematic.update(0);setTask('Reise ins Universum · 60 Sekunden · nur zuschauen');
  }
  if(phase==='galaxy'){
   // Identical angular positions before and after the cinematic cutover.
   // The actual galaxy is now 128 times wider and the black hole has its
   // full radius; both the camera and every star use the same metric.
   camera.position.copy(continuous&&previous==='transfer'?previousPosition:cinematicPose(FLIGHT_SECONDS));
   camera.position.z-=GALAXY_OFFSET;camera.position.multiplyScalar(GALAXY_SCALE);
   camera.quaternion.copy(continuous&&previous==='transfer'?previousHeading:cinematicOrientation(FLIGHT_SECONDS));
   stageModels.get(0).pivot.rotation.y=rot;
   dome.material.uniforms.uBrightness.value=1;updateGalaxyLook();
   setTask('Suche das Schwarze Loch · '+controls);
  }
  if(phase==='blackhole'){
   // No teleport, no rescale and no restart of the animated accretion disk.
   // The galaxy has already faded to zero before this logical stage changes.
   if(!continuous||previous!=='galaxy'){camera.position.set(0,BLACK_HOLE_ENTRY*.22,BLACK_HOLE_ENTRY*Math.sqrt(1-.22*.22));camera.lookAt(CENTER);}
   else{camera.position.copy(previousPosition);camera.quaternion.copy(previousHeading);}
   galaxyOpacity=0;setGalaxyAppearance(stageModels.get(0),GALAXY_SCALE,0);
   reward.mesh.position.copy(CENTER);reward.setAppearance({galaxy:0,visibility:1});reward.reveal();reward.update(blackHoleClock);
   dome.material.uniforms.uBrightness.value=1;setTask('Das Schwarze Loch · nähere dich dem Ereignishorizont · '+controls);
  }
  if(phase==='counter'){presentation.startCounter();presentation.updateCounter(0);setTask('Zeitsprung in die Zukunft');}
  if(phase==='collision'){camera.position.set(0,720,1800);camera.lookAt(CENTER);restartCollision();setTask('Galaxienkollision · Milchstrasse und Andromeda · '+controls);}
  if(phase==='credits'){task='';engine.setTask(null,'');presentation.startCredits();engine.releaseMouse?.();}
  camera.updateMatrixWorld(true);dome.position.copy(camera.position);
 }
 function next(){
  const sequence=['transfer','galaxy','blackhole','counter','collision','credits'],i=sequence.indexOf(phase);if(i>=0&&i<sequence.length-1)show(sequence[i+1]);
 }
 function keydown(e){
  if(e.code!=='KeyN'||e.repeat||engine.state!=='playing'||engine.dialogOpen)return;
  // Existing developer shortcut, but pupils must actually fly to their goal.
  if(phase==='transfer'&&stageModels.get(0).failed&&elapsed>=FLIGHT_SECONDS){e.preventDefault();show('blackhole');return;}
  if(engine.finaleAdmin||phase==='collision'&&(collisionWatch>=(stageModels.get(1).clip?.duration??20)||stageModels.get(1).failed)){e.preventDefault();next();}
 }
 engine.spaceFlight={
  look(dx,dy){if(!free())return;camera.rotateY(-dx*.0022);camera.rotateX(-dy*.0022);camera.quaternion.normalize();camera.updateMatrixWorld(true);},
  keyDown(e){if(MOVEMENT_KEYS.has(e.code)){if(free())engine.keys.add(e.code);return true;}return false;}
 };
 const velocity=new THREE.Vector3(),proposed=new THREE.Vector3();
 engine.surfaceMovement=dt=>{
  if(!free())return;
  const k=(...a)=>a.some(c=>engine.keys.has(c));
  const roll=Number(k('KeyQ'))-Number(k('KeyE'));if(roll)camera.rotateZ(roll*dt*1.25);
  const f=Number(k('KeyW','ArrowUp'))-Number(k('KeyS','ArrowDown')),r=Number(k('KeyD','ArrowRight'))-Number(k('KeyA','ArrowLeft')),u=Number(k('KeyR','Space'))-Number(k('KeyF','KeyC'));
  velocity.set(r,u,-f);
  if(velocity.lengthSq()){
   const boost=k('ShiftLeft','ShiftRight'),distance=camera.position.length(),speed=phase==='galaxy'?galaxyFlightSpeed(distance,boost):phase==='blackhole'?blackHoleFlightSpeed(distance,boost):(boost?520:160);
   velocity.normalize().applyQuaternion(camera.quaternion).multiplyScalar(dt*speed);proposed.copy(camera.position).add(velocity);
   if((phase==='galaxy'||phase==='blackhole')&&segmentTouchesSphere(camera.position,proposed,HORIZON_RADIUS)){show('counter');return;}
   camera.position.copy(proposed);
  }
  camera.quaternion.normalize();camera.updateMatrixWorld(true);dome.position.copy(camera.position);
 };
 engine.surfaceJump=()=>{};engine.surfaceAirborne=()=>false;engine.surfaceFrame=()=>{const active=engine.state==='playing';presentation.updateAudio(active);if(!active)stamp=null;};
 const visibilityChanged=()=>{stamp=null;};document.addEventListener?.('visibilitychange',visibilityChanged);
 window.addEventListener('keydown',keydown);show('transfer');
 loading=loadModels([stageModels.get(0),stageModels.get(1)],{concurrency:1,decoderWorkers:1});
 engine.setUpdate(dt=>{
  // Use true elapsed frame time for the cinematic/counter, not the engine's
  // 50 ms movement cap. Freeze when the tab is hidden.
  const now=engine.lastFrame,delta=Number.isFinite(now)&&stamp!==null?Math.max(0,(now-stamp)/1000):dt;
  stamp=Number.isFinite(now)?now:null;
  if(typeof document!=='undefined'&&document.hidden)return;
  const step=Number.isFinite(delta)?delta:dt;elapsed+=step;
  if(phase==='transfer'){
   const t=Math.min(FLIGHT_SECONDS,elapsed),label=cinematic.update(t),ex=stageModels.get(0);
   dome.material.uniforms.uBrightness.value=1-.80*THREE.MathUtils.smoothstep(t,23,29)+.80*THREE.MathUtils.smoothstep(t,40,FLIGHT_SECONDS);
   if(t>=GALAXY_REVEAL&&ex.loaded){
    const fade=THREE.MathUtils.smoothstep(t,GALAXY_REVEAL,GALAXY_REVEAL+2.4);
    ex.pivot.position.set(0,0,GALAXY_OFFSET);ex.pivot.rotation.y=t*.018;
    setGalaxyAppearance(ex,1,fade);
    // Keep the galaxy reveal and its motion unchanged; do not give away
    // the tiny black hole before the pupil can fly and search for it.
    reward.mesh.visible=false;blackHoleClock+=Math.min(step,.25);
   }
   const ready=ex.loaded;
   setTask(label+' · '+Math.floor(t)+' / '+FLIGHT_SECONDS+' s'+(t===FLIGHT_SECONDS&&!ready?(ex.failed?' · Galaxie konnte nicht geladen werden · N: weiter':' · Galaxie wird geladen …'):''));
   if(t>=FLIGHT_SECONDS&&ready)show('galaxy',{continuous:true});
  }else if(phase==='galaxy'){
   blackHoleClock+=step;
   const fade=updateGalaxyLook();
   stageModels.get(0).pivot.rotation.y+=step*(.003+.015*THREE.MathUtils.smoothstep(camera.position.length(),BLACK_HOLE_ENTRY,GALAXY_DIAMETER));
   if(fade<=.0001)show('blackhole',{continuous:true});
  }else if(phase==='blackhole'){blackHoleClock+=step;reward.update(blackHoleClock);}
  else if(phase==='counter'){presentation.updateCounter(Math.min(elapsed,COUNTER_SECONDS));if(elapsed>=COUNTER_SECONDS+.65)show('collision');}
  else if(phase==='collision'){
   const ex=stageModels.get(1);
   if(ex.loaded){const duration=ex.clip?.duration??20;collisionWatch+=step*.25;ex.mixer?.update(step*.25);
    if(collisionWatch>=duration){setTask('Galaxienkollision · weiter frei fliegen · N: Abspann');if(collisionWatch>=duration+3.5)show('credits');}
   }else setTask(ex.failed?'Galaxienkollision nicht verfügbar · N: Abspann':'Galaxienkollision wird geladen …');
  }else if(phase==='credits')presentation.updateCredits(elapsed,Math.min(step,.12));
  dome.position.copy(camera.position);
 });
 engine.setCleanup(()=>{
  disposed=true;document.removeEventListener?.('visibilitychange',visibilityChanged);window.removeEventListener('keydown',keydown);loading?.stop();presentation.dispose();cinematic.dispose();
  for(const ex of stageModels.values()){ex.dust?.dispose();ex.mixer?.stopAllAction();if(ex.clip)ex.mixer?.uncacheClip(ex.clip);}
  sprite.dispose();skyTexture.dispose();portal.forEach(([o,visible])=>o.visible=visible);
  engine.spaceFlight=null;engine.surfaceMovement=null;engine.surfaceJump=null;engine.surfaceAirborne=null;engine.surfaceFrame=null;
  scene.background=old.bg;scene.fog=old.fog;camera.near=old.near;camera.far=old.far;camera.updateProjectionMatrix();
  engine.ambientLight.intensity=old.a;engine.mainLight.intensity=old.m;engine.fillLight.intensity=old.f;
  engine.setPlanetariumMode(false);engine.setMainTableVisible(true);
 });
 return {root,reward,stageModels,next,show,get stage(){return phase;},get elapsed(){return elapsed;},get galaxyOpacity(){return galaxyOpacity;},get collisionWatch(){return collisionWatch;}};
}
