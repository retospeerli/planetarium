import {marsSoilType} from './mars-geology.js?v=1.67';
import {EYE} from './engine.js?v=5.25';
import {FOOT_LENGTH,FOOT_WIDTH,createFootstepTracker} from './lunar-footprint-geometry.js?v=1.46';

// Identical left/right sole and grounded-movement logic to the lunar EVA.
// No marks on the pressure habitat, greenhouse, platform, lift or during a jump.
export function installMarsFootprints(engine,{world,physics,worn,floorAt,excluded,rockModelAt=()=>false}){
 let count=0,disposed=false;
 function exposed(x,z){return !excluded(x,z)&&Math.abs(floorAt(x,z)-world.height(x,z))<.025;}
 function append(foot){
  // A sole including its small pushed-up rim must not intersect a stone.
  const radius=Math.hypot(FOOT_WIDTH,FOOT_LENGTH)*.68;
  if(!exposed(foot.x,foot.z)||marsSoilType(foot.x,foot.z)==='stone'||world.rockAt?.(foot.x,foot.z,radius)||rockModelAt(foot.x,foot.z,radius))return;
  for(const f of [-1,1])for(const s of [-1,1]){
   const x=foot.x+foot.dx*f*FOOT_LENGTH/2-foot.dz*s*FOOT_WIDTH/2,z=foot.z+foot.dz*f*FOOT_LENGTH/2+foot.dx*s*FOOT_WIDTH/2;
   if(!exposed(x,z)||marsSoilType(x,z)==='stone')return;
  }
  if(world.regolith?.stamp(foot.x,foot.z,foot.dx,foot.dz,{depth:.0045,width:FOOT_WIDTH,length:FOOT_LENGTH}))count++;
 }
 const tracker=createFootstepTracker(append),movement=engine.surfaceMovement;
 function eligible(){return worn()&&!engine.dialogOpen&&!engine.labWork&&(engine.state==='playing'||engine.state==='escaping');}
 function soilContact(p){return exposed(p.x,p.z)&&Math.abs(physics.velocity)<1e-6&&Math.abs(physics.feet-world.height(p.x,p.z))<=.025&&Math.abs(p.y-EYE-physics.feet)<.04;}
 function move(dt){
  const start=engine.camera.position.clone(),allowed=eligible(),fromContact=allowed&&soilContact(start),airborne=allowed&&exposed(start.x,start.z)&&!fromContact&&Math.abs(physics.velocity)>1e-6;
  movement?.(dt);
  if(!allowed||!eligible()){tracker.reset();return;}
  const end=engine.camera.position,toContact=soilContact(end);
  tracker.advance(start,end,{fromContact,toContact,landing:airborne&&toContact,fallbackHeading:{x:-Math.sin(engine.yaw),z:-Math.cos(engine.yaw)}});
 }
 engine.surfaceMovement=move;
 return {get count(){return count;},dispose(){if(disposed)return;disposed=true;if(engine.surfaceMovement===move)engine.surfaceMovement=movement;tracker.reset();}};
}
