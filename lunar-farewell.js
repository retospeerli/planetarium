// Original uploaded skinned astronaut. No prop, label or interaction:
// the farewell only becomes visible once the departure quizzes unlock.
import {THREE} from './engine.js?v=5.25';
import {LAUNCH} from './lunar-expedition.js?v=1.26';
export const FAREWELL_SITE=Object.freeze({x:13.5,z:37.8,r:1.1,height:1.85});
export const FAREWELL_FILE='./assets/models/lunar-base/animated_astronaut_in_space_suit_loop.glb';
// The 33.858-second clip includes a right-hand wave around seconds 9–12.
// Sample just that original section; do not play the unrelated gestures.
export const WAVE_START=8.4,WAVE_END=12.65;
export function buildLunarFarewell(world,missionReady){
 const site=FAREWELL_SITE,pivot=new THREE.Group();
 pivot.name='Astronaut · Abschied';
 pivot.position.set(site.x,world.height(site.x,site.z),site.z);
 pivot.rotation.y=Math.atan2(15-site.x,LAUNCH.centerZ-site.z);
 pivot.visible=false;world.root.add(pivot);
 let mixer=null,action=null,root=null,revealed=false,time=0,loaded=false;
 const entry={pivot,meta:{name:pivot.name,file:FAREWELL_FILE,lifeSize:true,fit:'height',size:site.height,groundModel:true},
  status:{refresh(message,failed){if(failed)console.error('Astronaut · Abschied:',message);}},
  onModelLoaded(gltf){
   const clip=gltf.animations.find(c=>c.duration>=WAVE_END);
   if(!clip){console.error('Astronaut · Abschied: Original-Winkanimation fehlt.');return;}
   root=gltf.scene;mixer=new THREE.AnimationMixer(root);
   root.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false;});
   action=mixer.clipAction(clip);action.play();action.paused=true;
   action.time=WAVE_START;mixer.update(0);
   // Ground the posed, skinned model, not its unanimated bind pose.
   const holder=entry.modelHolder;holder.updateWorldMatrix(true,true);
   const bounds=new THREE.Box3().setFromObject(holder,true);
   if(!bounds.isEmpty()&&Number.isFinite(bounds.min.y))holder.position.y+=pivot.position.y-bounds.min.y;
   loaded=true;
  }};
 return {entry,
  update(dt,active){
   if(active&&missionReady())revealed=true;
   if(!revealed||!loaded)return;
   pivot.visible=true;
   if(!active)return;
   time=(time+dt*.68)%(WAVE_END-WAVE_START);
   action.time=WAVE_START+time;mixer.update(0);
  },
  dispose(){if(mixer){mixer.stopAllAction();mixer.uncacheRoot(root);}pivot.visible=false;}
 };
}
