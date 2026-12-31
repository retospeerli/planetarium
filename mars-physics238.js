// Mars only: layered collision heightfield, solid slabs and swept body steps.
// Keep the original walking speed, ballistic jump and movement counters.
import {THREE,EYE,WALK_SPEED} from './engine.js?v=5.25';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function installMarsPhysics(engine,world,base,{gravity,half,eyeHeight=EYE,bodyHeight=eyeHeight+.12,terrainWalkable=()=>true}){
 const pos=engine.camera.position,radius=.22,airStep=V();let feet=pos.y-eyeHeight,velocity=0,onGround=true;
 const has=(...codes)=>codes.some(c=>engine.keys.has(c));
 function input(){return [Number(has('KeyW','ArrowUp'))-Number(has('KeyS','ArrowDown')),Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft'))];}
 function movementVector(){const [fw,st]=input();return V(-Math.sin(engine.yaw),0,-Math.cos(engine.yaw)).multiplyScalar(fw).addScaledVector(V(Math.cos(engine.yaw),0,-Math.sin(engine.yaw)),st).normalize().multiplyScalar(engine.walkSpeed??WALK_SPEED);}
 const boxes=(x,z)=>base.collisionCandidates?.(x,z,radius)??engine.furniture;
 const floorAt=(x,z,y)=>base.soil.floorAt(x,z,y,base.floorAt(x,z),bodyHeight);
 function groundAt(x,z,y){let h=floorAt(x,z,y);for(const b of boxes(x,z))if(b.max.y<=y+.065&&b.max.y>h&&x>b.min.x-radius&&x<b.max.x+radius&&z>b.min.z-radius&&z<b.max.z+radius)h=b.max.y;return h;}
 function ceilingAt(x,z,y){return Math.min(base.soil.ceilingAt(x,z,y),base.ceilingAt?.(x,z,y)??Infinity);}
 function blocked(x,z,y){
  if(Math.hypot(x,z)>half-radius||!terrainWalkable(x,z,pos.x,pos.z,y,radius)||base.blocked(x,z,y)||floorAt(x,z,y)>y+.36)return true;
  // Test the capsule perimeter as well as its centre, so corners cannot
  // pass through a solid soil side or a ceiling edge.
  for(const [dx,dz] of [[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]]){
   const xx=x+dx,zz=z+dz;if(base.soil.intersects(xx,zz,y,bodyHeight,base.floorAt(xx,zz)))return true;
  }
  return boxes(x,z).some(b=>{if(b.max.y<=y+.065||b.min.y>=y+bodyHeight)return false;const dx=x-THREE.MathUtils.clamp(x,b.min.x,b.max.x),dz=z-THREE.MathUtils.clamp(z,b.min.z,b.max.z);return dx*dx+dz*dz<radius*radius;});
 }
 function capAt(x,z,y){let cap=Infinity;for(const [dx,dz] of [[0,0],[radius,0],[-radius,0],[0,radius],[0,-radius]])cap=Math.min(cap,ceilingAt(x+dx,z+dz,y));
  for(const b of boxes(x,z)){if(b.min.y<y+bodyHeight-.04)continue;const dx=x-THREE.MathUtils.clamp(x,b.min.x,b.max.x),dz=z-THREE.MathUtils.clamp(z,b.min.z,b.max.z);if(dx*dx+dz*dz<radius*radius)cap=Math.min(cap,b.min.y);}
  return cap-bodyHeight;
 }
 engine.surfaceAirborne=()=>!onGround;
 engine.surfaceJump=()=>{if(onGround){airStep.copy(movementVector());velocity=2.15;onGround=false;}};
 engine.surfaceMovement=dt=>{
  const old=pos.clone(),[fw,st]=input(),f=V(-Math.sin(engine.yaw),0,-Math.cos(engine.yaw)),r=V(Math.cos(engine.yaw),0,-Math.sin(engine.yaw));
  // Other original systems can move the player (lift, teleport); adopt their
  // vertical position rather than pulling the camera back to the old floor.
  if(Math.abs(pos.y-(feet+eyeHeight))>.5){feet=pos.y-eyeHeight;velocity=0;onGround=feet<=groundAt(pos.x,pos.z,feet)+.04;}
  const distance=(engine.walkSpeed??WALK_SPEED)*Math.max(0,dt),n=Math.max(1,Math.ceil(dt/.016),Math.ceil(distance/.075)),h=dt/n;
  for(let i=0;i<n;i++){
   const step=(onGround?movementVector():airStep.clone()).multiplyScalar(h);
   if(!blocked(pos.x+step.x,pos.z,feet))pos.x+=step.x;else if(!onGround)airStep.x=0;
   if(!blocked(pos.x,pos.z+step.z,feet))pos.z+=step.z;else if(!onGround)airStep.z=0;
   const ground=groundAt(pos.x,pos.z,feet),cap=capAt(pos.x,pos.z,feet);
   if(onGround){if(ground>=feet-.24){feet=ground;velocity=0;}else{onGround=false;airStep.copy(movementVector());}}
   if(!onGround){const next=feet+velocity*h-.5*gravity*h*h;velocity-=gravity*h;if(next<=ground){feet=ground;velocity=0;onGround=true;}else if(next>cap&&velocity>=0){feet=Math.max(ground,cap);velocity=0;}else feet=next;}
   if(feet>cap&&cap>=ground) {feet=cap;velocity=Math.min(0,velocity);}
  }
  pos.y=feet+eyeHeight;const delta=pos.clone().sub(old);delta.y=0;const df=delta.dot(f),ds=delta.dot(r);
  if(fw>0)engine.motion.forward+=Math.max(0,df);if(fw<0)engine.motion.back+=Math.max(0,-df);if(st>0)engine.motion.right+=Math.max(0,ds);if(st<0)engine.motion.left+=Math.max(0,-ds);
  engine.applyView();
 };
 return {blocked,get feet(){return feet;},get velocity(){return velocity;},floorAt};
}
