// Original uploaded skinned astronaut; reveal only after the second departure quiz.
import {THREE} from './engine.js?v=5.25';
import {LAUNCH} from './lunar-expedition.js?v=1.26';
// South/sunward side of the raised east-west pressure tunnel; out of the
// base's long shadow and clear of its walls, pylons and the rocket platform.
export const FAREWELL_SITE=Object.freeze({x:21.5,z:37.5,r:1.6,height:1.85});
export const FAREWELL_FILE='./assets/models/lunar-base/animated_astronaut_in_space_suit_loop.glb';
export const WAVE_START=8.4,WAVE_END=12.25,WAVE_SPEED=.60,WAVE_DISTANCE=26;
export function buildLunarFarewell(world,camera,notice=()=>{},isUnlocked=()=>false){
 const site=FAREWELL_SITE,pivot=new THREE.Group();
 pivot.name='Astronaut · winkt dem Spieler zu';pivot.position.set(site.x,world.height(site.x,site.z),site.z);
 pivot.rotation.y=Math.atan2(0,LAUNCH.centerZ-site.z);pivot.visible=false;world.root.add(pivot);
 let mixer=null,action=null,root=null,time=0,loaded=false,pose=0;
 const skinned=[];
 const entry={pivot,meta:{name:pivot.name,file:FAREWELL_FILE,lifeSize:true,fit:'height',size:site.height,groundModel:true},
  status:{refresh(message,failed){if(failed){console.error('Astronaut · Abschied:',message);notice('Astronaut',message);}}},
  onModelLoaded(gltf){
   root=gltf.scene;root.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.userData.lunarShadowPose=0;skinned.push(o);}});
   const clip=gltf.animations.find(c=>c.duration>=WAVE_END);
   if(clip){
    mixer=new THREE.AnimationMixer(root);action=mixer.clipAction(clip);action.play();action.paused=true;action.time=WAVE_START;mixer.update(0);
   }else{console.error('Astronaut: Original-Winkanimation fehlt.');notice('Astronaut','Winkanimation fehlt im Originalmodell.');}
   // Fit the actual posed skinned geometry on the terrain, not its bind pose.
   const holder=entry.modelHolder;pivot.updateMatrixWorld(true);
   let bounds=new THREE.Box3().setFromObject(holder,true),h=bounds.max.y-bounds.min.y;
   if(!bounds.isEmpty()&&Number.isFinite(h)&&h>.05){
    const factor=site.height/h;holder.scale.multiplyScalar(factor);holder.position.multiplyScalar(factor);pivot.updateMatrixWorld(true);
    bounds=new THREE.Box3().setFromObject(holder,true);holder.position.y+=pivot.position.y-bounds.min.y;pivot.updateMatrixWorld(true);
   }
   loaded=true;pivot.visible=!!isUnlocked();
  }};
 return {entry,root:pivot,
  update(dt,active){
   pivot.visible=loaded&&!!isUnlocked();
   if(!pivot.visible||!active)return;
   const p=camera?.position;if(!p)return;const dx=p.x-site.x,dz=p.z-site.z;
   if(Math.hypot(dx,dz)>WAVE_DISTANCE)return;
   // Model front is +Z. Turn smoothly to the player, even when observed
   // through the raised corridor's windows.
   const target=Math.atan2(dx,dz);let delta=Math.atan2(Math.sin(target-pivot.rotation.y),Math.cos(target-pivot.rotation.y));
   pivot.rotation.y+=delta*Math.min(1,dt*3.0);
   if(action){const duration=(WAVE_END-WAVE_START)/WAVE_SPEED;
    time=(time+dt)%(duration+.85);action.time=WAVE_START+Math.min(time,duration)*WAVE_SPEED;mixer.update(0);
    skinned.forEach(o=>o.userData.lunarShadowPose=++pose);
   }
  },
  dispose(){if(mixer){mixer.stopAllAction();mixer.uncacheRoot(root);}pivot.visible=false;loaded=false;},
  get loaded(){return loaded;}
 };
}
