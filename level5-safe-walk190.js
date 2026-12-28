// Level 5 only. Prevent initialisation, a late-loading exhibit or leaving
// miniature mode from stranding the player inside a collision box.
// Normal walking, jumping, furniture collision and the exit remain unchanged.
import {THREE,EYE} from './engine.js?v=5.25';
const BODY_RADIUS=.22; // same horizontal player radius as the existing engine
export const PREFERRED_SPAWN=Object.freeze({x:0,z:-5.65});
export function isClearWalkPosition(engine,x,z,margin=BODY_RADIUS){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 if(engine.walkBlocker?.(x,z,x,z))return false;
 return !(engine.furniture||[]).some(b=>{
  if(!b||b.isEmpty?.())return false;
  const dx=x-THREE.MathUtils.clamp(x,b.min.x,b.max.x),dz=z-THREE.MathUtils.clamp(z,b.min.z,b.max.z);
  return dx*dx+dz*dz<margin*margin;
 });
}
function inRoom(engine,x,z){return Math.abs(x)<(engine.roomHalfX??engine.roomHalf??15)-.50&&Math.abs(z)<(engine.roomHalf??14.4)-.50;}
export function nearestClearWalkPosition(engine,x,z,margin=.34){
 const clear=(a,b)=>inRoom(engine,a,b)&&isClearWalkPosition(engine,a,b,margin);
 if(clear(x,z))return new THREE.Vector3(x,EYE,z);
 // Try the nearest rings first so a newly loaded object never causes a
 // needless room reset. Search in the actual collision map, not model names.
 if(!Number.isFinite(x)||!Number.isFinite(z)){x=PREFERRED_SPAWN.x;z=PREFERRED_SPAWN.z;}
 for(let r=.20;r<=32;r+=.20){
  const count=Math.max(16,Math.ceil(2*Math.PI*r/.20));
  for(let j=0;j<count;j++){
   const angle=2*Math.PI*j/count,a=x+r*Math.cos(angle),b=z+r*Math.sin(angle);
   if(clear(a,b))return new THREE.Vector3(a,EYE,b);
  }
 }
 return null;
}
export function createSafeWalk(engine,{isMiniature=()=>false}={}){
 let lastClear=null;
 function relocate(pos,initial=false){
  if(!pos)return false;
  engine.camera.position.copy(pos);engine.jumpTime=null;engine.jumpBlocked=false;engine.pendingAirExit=false;
  if(initial){engine.yaw=Math.PI;engine.pitch=0;}
  engine.applyView();lastClear=pos.clone();return true;
 }
 function spawn(){
  const p=nearestClearWalkPosition(engine,PREFERRED_SPAWN.x,PREFERRED_SPAWN.z,.40);
  return relocate(p??nearestClearWalkPosition(engine,0,5.6,.30),true);
 }
 function ensure(){
  if(isMiniature()||!['playing','escaping'].includes(engine.state))return false;
  const p=engine.camera.position;
  // A released exit door is deliberately outside the normal room rectangle.
  if(isClearWalkPosition(engine,p.x,p.z)){
   if(inRoom(engine,p.x,p.z)&&isClearWalkPosition(engine,p.x,p.z,.34))lastClear=new THREE.Vector3(p.x,EYE,p.z);
   return false;
  }
  if(lastClear&&Math.hypot(lastClear.x-p.x,lastClear.z-p.z)<2.0&&isClearWalkPosition(engine,lastClear.x,lastClear.z,.34))
   return relocate(lastClear);
  return relocate(nearestClearWalkPosition(engine,p.x,p.z)??nearestClearWalkPosition(engine,PREFERRED_SPAWN.x,PREFERRED_SPAWN.z,.30));
 }
 return {spawn,ensure,get lastClear(){return lastClear?.clone()??null;}};
}
