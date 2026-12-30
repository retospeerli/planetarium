// V2.27: retain the single common gameplay door pivot; restore V2.25 visual
// presentation in the five requested rooms. Other chapters keep V2.26 art.
import * as THREE from 'three';
import {createSpacecraftAirlockDoor as previous} from './spacecraft-airlock224.js';
import {createSpacecraftAirlockDoor as current,chapterTitle} from './spacecraft-airlock226.js';
export {chapterTitle};
const restore=new Set([1,2,3,5,6]);
export function installChapterDoors(engine){
 const old=engine.portalParts,hinge=engine.door,room=hinge.parent;
 if(old.length!==12||old[8].object!==hinge)throw new Error('Unerwartete Struktur der Labor-Ausgangstür');
 const opts={width:2.65,height:3.65},z=old[8].z;
 const visibleFrame=new THREE.Group();visibleFrame.position.set(0,hinge.position.y,z);room.add(visibleFrame);
 const variants=[current(0,1,opts),previous(0,1,opts)];
 hinge.clear();
 for(const a of variants){visibleFrame.add(a.frame);a.leaves[0].position.x=2.65/2;hinge.add(a.leaves[0]);}
 for(const i of [5,6,7,9,10,11])old[i].object.removeFromParent();
 engine.portalParts=[...old.slice(0,5),old[8],{object:visibleFrame,z}];
 engine.roomStatus.draw=()=>{};engine.sign.draw=()=>{};
 let active=variants[0];
 function setRoute(level,next,transit=false){
  active=variants[!transit&&restore.has(level)?1:0];
  for(const a of variants){a.frame.visible=a===active;a.leaves[0].visible=a===active;}
  active.setRoute(level,next,transit);
 }
 setRoute(0,1);
 const original=engine.frame;
 engine.frame=function(now){
  const ready=this.lockMaterial.emissive.getHex()===0x1dff87;
  const p=ready?THREE.MathUtils.clamp((now-this.transitionAt)/180,0,1):0;
  active.setState(ready,this.doorOpen?1:p);
  return original.call(this,now);
 };
 return {setRoute};
}
