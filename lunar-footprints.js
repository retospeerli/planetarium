import {EYE} from './engine.js?v=5.25';
import {FOOT_LENGTH,FOOT_WIDTH,createFootstepTracker} from './lunar-footprint-geometry.js?v=1.46';

// Existing grounded footfall tracking; each step now deforms the GPU height field.
export function installLunarFootprints(engine,level,BASE){
 const {world,physics,base}=level;

 let count=0,disposed=false;
 function exposed(x,z){
  // The pressure cabin, access ramp, niche, stairway, tubes and boarding
  // platform are not regolith. No footprint is ever deposited on them.
  if(Math.abs(x)<BASE.half&&z>=BASE.front&&z<=BASE.back)return false;
  if(Math.abs(x)<1.31&&z>=13.25&&z<=BASE.back)return false;
  if(x>=1.31&&x<3.07&&z>=16.68&&z<=19.32)return false;
  if(level.departure?.contains(x,z))return false;
  return Math.abs(base.floorAt(x,z)-world.height(x,z))<.025;
 }
 function append(foot){
  if(!exposed(foot.x,foot.z))return;
  // Refuse partial prints that would straddle the ramp or cabin edge.
  for(const f of [-1,1])for(const s of [-1,1]){
   const x=foot.x+foot.dx*f*FOOT_LENGTH/2-foot.dz*s*FOOT_WIDTH/2,z=foot.z+foot.dz*f*FOOT_LENGTH/2+foot.dx*s*FOOT_WIDTH/2;
   if(!exposed(x,z))return;
  }
  if(world.regolith?.stamp(foot.x,foot.z,foot.dx,foot.dz,{depth:.024,width:FOOT_WIDTH,length:FOOT_LENGTH}))count++;
 }
 const tracker=createFootstepTracker(append),movement=engine.surfaceMovement;
 function eligible(){
  return level.wearingSuit&&level.lem?.mode==='ground'&&!engine.labWork&&!engine.dialogOpen&&(engine.state==='playing'||engine.state==='escaping');
 }
 function soilContact(p){
  return exposed(p.x,p.z)&&Math.abs(physics.velocity)<1e-6&&Math.abs(physics.feet-world.height(p.x,p.z))<=.025&&Math.abs(p.y-EYE-physics.feet)<.04;
 }
 function move(dt){
  const start=engine.camera.position.clone(),allowed=eligible(),fromContact=allowed&&soilContact(start);
  const airborne=allowed&&exposed(start.x,start.z)&&!fromContact&&Math.abs(physics.velocity)>1e-6;
  movement?.(dt);
  if(!allowed||!eligible()){tracker.reset();return;}
  const end=engine.camera.position,toContact=soilContact(end);
  tracker.advance(start,end,{fromContact,toContact,landing:airborne&&toContact,fallbackHeading:{x:-Math.sin(engine.yaw),z:-Math.cos(engine.yaw)}});
 }
 engine.surfaceMovement=move;
 return {root:world.regolith?.root,get count(){return count;},dispose(){
  if(disposed)return;disposed=true;if(engine.surfaceMovement===move)engine.surfaceMovement=movement;
  tracker.reset();
 }};
}
