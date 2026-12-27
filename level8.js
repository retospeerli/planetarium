// Two-stage, optional reward after all eight game levels.
// All point positions, vertex colours and collision morph animation come
// from the two supplied GLBs. The existing Schwarzschild model is preserved.
import {THREE} from './engine.js?v=5.25';
import {sky} from './astro-room.js?v=1.68';
import {createBlackHoleReward,rewardSkyMaterial} from './black-hole-reward.js?v=1.76';
import {startModelLoading} from './model-loader.js?v=1.54';
export const INSTRUCTIONS='Deine Belohnung: Erkunde die Galaxie mit dem Schwarzen Loch in ihrem Zentrum und die Galaxienkollision. Fliege frei durch den Weltraum. W/S vor und zurück, A/D seitlich, R/F auf und ab, Q/E rollen, Shift beschleunigen. N wechselt zur nächsten Station.';
export const PLACEHOLDER=false;
export const FINALE_STAGES=Object.freeze([
 {title:'Galaxie mit zentralem Schwarzen Loch',file:'./assets/models/finale/need_some_space.glb',size:1800},
 {title:'Galaxienkollision · Milchstrasse und Andromeda',file:'./assets/models/finale/galaxy_collision_1-_milky_way_x_andromeda.glb',size:2400}
]);
const CENTER=new THREE.Vector3();
export const BLACK_HOLE_RADIUS=260;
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
 for(const o of sourcePoints){
  {
   const old=o.material;
   o.material=new THREE.PointsMaterial({map:sprite,color:0xffffff,vertexColors:!!o.geometry.attributes.color,size:ex.index===0?5.4:7.4,sizeAttenuation:true,transparent:true,opacity:.84,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:false});
   // Keep distant points luminous but individual nearby stars never fill the view.
   o.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <logdepthbuf_vertex>','gl_PointSize = clamp(gl_PointSize, 1.0, 24.0);\n#include <logdepthbuf_vertex>');
   };
   o.frustumCulled=false;old?.dispose?.();
   if(ex.index===0){
    const foreground=new THREE.Points(o.geometry,o.material.clone());foreground.name='Galaxie · Vordergrundsterne';foreground.frustumCulled=false;foreground.renderOrder=3;o.add(foreground);o.renderOrder=1;
    for(const [obj,front] of [[o,false],[foreground,true]]){
     obj.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 vGalaxyWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGalaxyWorld=(modelMatrix*vec4(position,1.0)).xyz;').replace('#include <logdepthbuf_vertex>','gl_PointSize=clamp(gl_PointSize,1.0,24.0);\n#include <logdepthbuf_vertex>');
      shader.fragmentShader='varying vec3 vGalaxyWorld;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
       vec3 d=normalize(vGalaxyWorld-cameraPosition);
       float t=length(vGalaxyWorld-cameraPosition), b=dot(cameraPosition,d);
       float disc=b*b-dot(cameraPosition,cameraPosition)+${BLACK_HOLE_RADIUS.toFixed(1)}*${BLACK_HOLE_RADIUS.toFixed(1)};
       bool front=disc>0.0&&t<(-b-sqrt(max(disc,0.0)));
       if(front!=${front?'true':'false'})discard;
       diffuseColor.a*=smoothstep(${(BLACK_HOLE_RADIUS*.80).toFixed(1)},${(BLACK_HOLE_RADIUS*1.10).toFixed(1)},length(vGalaxyWorld));
       #include <alphatest_fragment>`);
     };
     obj.material.customProgramCacheKey=()=>front?'galaxy-front-176':'galaxy-back-176';
    }
   }
  }
 }
 if(ex.index===1&&gltf.animations?.length){
  ex.mixer=new THREE.AnimationMixer(gltf.scene);
  const clip=gltf.animations.find(a=>a.name==='Collision')??gltf.animations[0];
  ex.clip=clip;ex.action=ex.mixer.clipAction(clip);ex.action.setLoop(THREE.LoopOnce,1);ex.action.clampWhenFinished=true;
 }
}
export function buildLevel(engine,{loadModels=startModelLoading}={}){
 const scene=engine.scene,camera=engine.camera,portal=engine.portalParts.map(({object})=>[object,object.visible]);
 const old={bg:scene.background,fog:scene.fog,near:camera.near,far:camera.far,a:engine.ambientLight.intensity,m:engine.mainLight.intensity,f:engine.fillLight.intensity};
 engine.setPlanetariumMode(true);engine.setMainTableVisible(false);portal.forEach(([o])=>o.visible=false);
 scene.background=new THREE.Color(0);scene.fog=null;
 camera.near=.12;camera.far=48000;camera.updateProjectionMatrix();
 engine.ambientLight.intensity=engine.mainLight.intensity=engine.fillLight.intensity=0;
 const root=new THREE.Group();root.name='Finale · freier Weltraumflug';engine.add(root,{solid:false});
 const dome=sky(32000);root.add(dome);
 const oldMaterial=dome.material,skyTexture=oldMaterial.map;
 dome.material=rewardSkyMaterial(skyTexture);oldMaterial.dispose();
 const reward=createBlackHoleReward({skyTexture,radius:BLACK_HOLE_RADIUS,position:CENTER.clone(),embedded:true});root.add(reward.mesh);
 const sprite=makeStarSprite(),stageModels=new Map();
 let current=0,elapsed=0,disposed=false,loading=null;
 for(const index of [0,1]){
  const spec=FINALE_STAGES[index],pivot=new THREE.Group();pivot.name=spec.title;pivot.position.copy(CENTER);root.add(pivot);pivot.visible=false;
  const ex={index,spec,pivot,loaded:false,failed:false,meta:{name:spec.title,file:spec.file,size:spec.size,lifeSize:true,miniature:true},
   status:{refresh(message,failed){if(failed){ex.failed=true;ex.error=message;if(current===index)updateTask();}}},
   onModelLoaded(gltf){fitFinaleModel(ex,gltf,sprite);ex.loaded=true;if(current===index){if(index===1)restartCollision();updateTask();}}};
  stageModels.set(index,ex);
 }
 function restartCollision(){
  const ex=stageModels.get(1);if(ex?.action){ex.mixer.stopAllAction();ex.action.reset();ex.action.play();ex.mixer.update(0);}
 }
 function updateTask(){
  const ex=stageModels.get(current),spec=FINALE_STAGES[current],next=FINALE_STAGES[(current+1)%FINALE_STAGES.length].title;
  const status=(ex&&!ex.loaded?(ex.failed?' · Modell nicht verfügbar':' · Modell wird geladen …'):'')+(current===0?' · Ereignishorizont nicht passierbar':'');
  engine.setTask('lab',`${current+1}/${FINALE_STAGES.length} · ${spec.title}${status} · N: ${next} · WASD / R/F · Q/E · Shift: schneller`);
 }
 function show(index){
  if(disposed)return;
  current=(index+FINALE_STAGES.length)%FINALE_STAGES.length;elapsed=0;
  for(const [i,ex] of stageModels){ex.pivot.visible=i===current;if(i!==current)ex.mixer?.stopAllAction();}
  reward.mesh.visible=current===0;
  if(current===0){reward.reveal();reward.update(0);}
  if(current===0)stageModels.get(0).pivot.rotation.set(0,0,0);
  if(current===1)restartCollision();
  // Distant, oblique starting view; then unrestricted six-axis flight.
  engine.keys.clear();
  if(current===0)camera.position.set(0,780,1700);
  else camera.position.set(0,950,2350);
  camera.lookAt(CENTER);camera.updateMatrixWorld(true);dome.position.copy(camera.position);
  updateTask();
 }
 function next(){show(current+1);}
 function keydown(e){if(e.code==='KeyN'&&!e.repeat&&engine.state==='playing'&&!engine.dialogOpen){e.preventDefault();next();}}
 // Free flight uses the same quaternion camera convention as the ISS.
 engine.spaceFlight={
  look(dx,dy){camera.rotateY(-dx*.0022);camera.rotateX(-dy*.0022);camera.quaternion.normalize();camera.updateMatrixWorld(true);},
  keyDown(e){if(MOVEMENT_KEYS.has(e.code)){engine.keys.add(e.code);return true;}return false;}
 };
 const velocity=new THREE.Vector3(),proposed=new THREE.Vector3();
 engine.surfaceMovement=dt=>{
  const k=(...a)=>a.some(c=>engine.keys.has(c));
  const roll=Number(k('KeyQ'))-Number(k('KeyE'));
  if(roll)camera.rotateZ(roll*dt*1.25);
  const f=Number(k('KeyW','ArrowUp'))-Number(k('KeyS','ArrowDown')),r=Number(k('KeyD','ArrowRight'))-Number(k('KeyA','ArrowLeft')),u=Number(k('KeyR','Space'))-Number(k('KeyF','KeyC'));
  velocity.set(r,u,-f);
  if(velocity.lengthSq()){
   const boost=k('ShiftLeft','ShiftRight'),speed=current===0&&camera.position.length()<BLACK_HOLE_RADIUS*1.6?(boost?260:85):(boost?520:160);
   velocity.normalize().applyQuaternion(camera.quaternion).multiplyScalar(dt*speed);
   // Do not pass through the mathematical event horizon; galaxy stars have no collision.
   proposed.copy(camera.position).add(velocity);
   const safe=BLACK_HOLE_RADIUS*.12;
   if(current===0){
    const t=THREE.MathUtils.clamp(-camera.position.dot(velocity)/velocity.lengthSq(),0,1);
    if(camera.position.clone().addScaledVector(velocity,t).length()<safe){
     if(proposed.length()<safe)proposed.normalize().multiplyScalar(safe);
     else proposed.copy(camera.position);
    }
   }
   camera.position.copy(proposed);
  }
  camera.quaternion.normalize();camera.updateMatrixWorld(true);dome.position.copy(camera.position);
 };
 engine.surfaceJump=()=>{};engine.surfaceAirborne=()=>false;
 window.addEventListener('keydown',keydown);show(0);
 loading=loadModels([...stageModels.values()],{concurrency:1,decoderWorkers:1});
 engine.setUpdate(dt=>{
  elapsed+=dt;dome.position.copy(camera.position);
  if(current===0){reward.update(elapsed);stageModels.get(0).pivot.rotation.y=elapsed*.045;}
  else stageModels.get(1).mixer?.update(dt);
 });
 engine.setCleanup(()=>{
  disposed=true;window.removeEventListener('keydown',keydown);loading?.stop();
  for(const ex of stageModels.values()){ex.mixer?.stopAllAction();if(ex.clip)ex.mixer?.uncacheClip(ex.clip);}
  sprite.dispose();skyTexture.dispose();portal.forEach(([o,visible])=>o.visible=visible);
  engine.spaceFlight=null;engine.surfaceMovement=null;engine.surfaceJump=null;engine.surfaceAirborne=null;
  scene.background=old.bg;scene.fog=old.fog;camera.near=old.near;camera.far=old.far;camera.updateProjectionMatrix();
  engine.ambientLight.intensity=old.a;engine.mainLight.intensity=old.m;engine.fillLight.intensity=old.f;
  engine.setPlanetariumMode(false);engine.setMainTableVisible(true);
 });
 return {root,reward,stageModels,next,show,get stage(){return current;}};
}
