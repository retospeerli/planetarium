// Three-stage, optional reward after all eight game levels.
// All point positions, vertex colours and collision morph animation come
// from the two supplied GLBs. The existing Schwarzschild model is preserved.
import {THREE,box} from './engine.js?v=5.25';
import {room,mat} from './astro-room.js?v=1.68';
import {createBlackHoleReward,rewardSkyMaterial} from './black-hole-reward.js?v=1.72';
import {startModelLoading} from './model-loader.js?v=1.54';
export const INSTRUCTIONS='Deine Belohnung: Erkunde die Galaxie, das Schwarze Loch und die Galaxienkollision. Mit N wechselst du zur nächsten Station.';
export const PLACEHOLDER=false;
export const FINALE_STAGES=Object.freeze([
 {title:'Galaxie',file:'./assets/models/finale/need_some_space.glb',size:9.2},
 {title:'Schwarzes Loch'},
 {title:'Galaxienkollision · Milchstrasse und Andromeda',file:'./assets/models/finale/galaxy_collision_1-_milky_way_x_andromeda.glb',size:9.6}
]);
const CENTER=new THREE.Vector3(0,4.5,0);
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
 holder.scale.setScalar(k);holder.position.copy(c).multiplyScalar(-k);holder.updateMatrixWorld(true);ex.modelScale=k;ex.originalBounds=b;
 gltf.scene.traverse(o=>{
  if(o.isPoints){
   const old=o.material;
   o.material=new THREE.PointsMaterial({map:sprite,color:0xffffff,vertexColors:!!o.geometry.attributes.color,size:ex.index===0?.034:.043,sizeAttenuation:true,transparent:true,opacity:.84,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:false});
   o.frustumCulled=false;old?.dispose?.();
  }
 });
 if(ex.index===2&&gltf.animations?.length){
  ex.mixer=new THREE.AnimationMixer(gltf.scene);
  const clip=gltf.animations.find(a=>a.name==='Collision')??gltf.animations[0];
  ex.clip=clip;ex.action=ex.mixer.clipAction(clip);ex.action.setLoop(THREE.LoopOnce,1);ex.action.clampWhenFinished=true;
 }
}
export function buildLevel(engine,{loadModels=startModelLoading}={}){
 const {root,restore}=room(engine,10,180);
 const portal=engine.portalParts.map(({object})=>[object,object.visible]);portal.forEach(([o])=>o.visible=false);
 root.add(box(3,.85,.14,mat(0x303a43,{metalness:.4,emissive:0x17202a,emissiveIntensity:.35}),0,.425,-9.95));
 const dome=root.children[0],oldMaterial=dome.material,skyTexture=oldMaterial.map;
 dome.material=rewardSkyMaterial(skyTexture);oldMaterial.dispose();
 const reward=createBlackHoleReward({skyTexture,radius:3.2,position:CENTER.clone()});root.add(reward.mesh);
 const sprite=makeStarSprite(),stageModels=new Map();
 let current=0,elapsed=0,disposed=false,loading=null;
 for(const index of [0,2]){
  const spec=FINALE_STAGES[index],pivot=new THREE.Group();pivot.name=spec.title;pivot.position.copy(CENTER);root.add(pivot);pivot.visible=false;
  const ex={index,spec,pivot,loaded:false,failed:false,meta:{name:spec.title,file:spec.file,size:spec.size,lifeSize:true,miniature:true},
   status:{refresh(message,failed){if(failed){ex.failed=true;ex.error=message;if(current===index)updateTask();}}},
   onModelLoaded(gltf){fitFinaleModel(ex,gltf,sprite);ex.loaded=true;if(current===index){if(index===2)restartCollision();updateTask();}}};
  stageModels.set(index,ex);
 }
 function restartCollision(){
  const ex=stageModels.get(2);if(ex?.action){ex.mixer.stopAllAction();ex.action.reset();ex.action.play();ex.mixer.update(0);}
 }
 function updateTask(){
  const ex=stageModels.get(current),spec=FINALE_STAGES[current],next=FINALE_STAGES[(current+1)%3].title;
  const status=ex&&!ex.loaded?(ex.failed?' · Modell nicht verfügbar':' · Modell wird geladen …'):'';
  engine.setTask('lab',`${current+1}/3 · ${spec.title}${status} · N: ${next}`);
 }
 function show(index){
  if(disposed)return;
  current=(index+3)%3;elapsed=0;
  for(const [i,ex] of stageModels){ex.pivot.visible=i===current;if(i!==current)ex.mixer?.stopAllAction();}
  reward.mesh.visible=current===1;
  if(current===1){reward.reveal();reward.update(0);}
  if(current===0)stageModels.get(0).pivot.rotation.set(0,0,0);
  if(current===2)restartCollision();
  // Retain ordinary free exploration controls and the original initial view.
  engine.camera.position.set(0,1.7,8);engine.yaw=0;engine.pitch=.32;engine.applyView();
  updateTask();
 }
 function next(){show(current+1);}
 function keydown(e){if(e.code==='KeyN'&&!e.repeat&&engine.state==='playing'&&!engine.dialogOpen){e.preventDefault();next();}}
 window.addEventListener('keydown',keydown);show(0);
 loading=loadModels([...stageModels.values()],{concurrency:1,decoderWorkers:1});
 engine.setUpdate(dt=>{
  elapsed+=dt;
  if(current===1)reward.update(elapsed);
  else if(current===0)stageModels.get(0).pivot.rotation.y=elapsed*.045;
  else stageModels.get(2).mixer?.update(dt);
 });
 engine.setCleanup(()=>{
  disposed=true;window.removeEventListener('keydown',keydown);loading?.stop();
  for(const ex of stageModels.values()){ex.mixer?.stopAllAction();if(ex.clip)ex.mixer?.uncacheClip(ex.clip);}
  sprite.dispose();skyTexture.dispose();portal.forEach(([o,visible])=>o.visible=visible);restore();
 });
 return {root,reward,stageModels,next,show,get stage(){return current;}};
}
