// Pure mission layout, with metres as world units. Only the two near craters
// of surface-world.js are accessible inside the 56 m exploration radius.
export const LUNAR_CRATERS=Object.freeze([{x:36,z:-39,r:11},{x:-42,z:28,r:14}]);
export const FIELD_RADIUS=56;
export const SOLAR_SITES=Object.freeze([{x:16,z:10,size:3.8},{x:25,z:14,size:8.3},{x:-17,z:12,size:3.8}]);
export const BONUS_CHEST=Object.freeze({x:5.0,z:2.4});
export const LAUNCH=Object.freeze({x:39,z:44.8,height:57,deck:1.30,centerZ:44.8,stairStart:34.8,stairEnd:39.70,riser:.18,steps:14,gateA:40.4,gateB:43.25,tubeStart:1.35,tubeEnd:24.6,boardingEnd:27.5,halfWidth:1.35});
const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const LAUNCH_ZONES=Object.freeze([{x:39,z:44.8,r:17},{x:11,z:44.8,r:4},{x:0,z:40,r:4},...SOLAR_SITES.map(p=>({...p,r:p.size*.60+1})),{...BONUS_CHEST,r:1.5}]);
export function samplePositions(rng=Math.random){
 // Radius at most 54 m for all three compulsory rocks: safely within the
 // movement boundary and below the top of each crater's wall.
 const result=LUNAR_CRATERS.map(c=>{
  for(let i=0;i<100;i++){const a=rng()*Math.PI*2,r=Math.sqrt(rng())*c.r*.38,p={x:c.x+Math.cos(a)*r,z:c.z+Math.sin(a)*r};if(Math.hypot(p.x,p.z)<=54&&length(p,{x:0,z:26})<79)return {...p,preserveRelief:true};}
  return {x:c.x,z:c.z,preserveRelief:true};
 });
 // A third normal rock on traversable terrain clear of the base, LEM, arrays,
 // launch installation and crater rocks.
 for(let i=0;i<300;i++){
  const a=rng()*Math.PI*2,r=15+23*rng(),p={x:r*Math.cos(a),z:r*Math.sin(a)};
  if(length(p,{x:0,z:26})<20||length(p,{x:0,z:0})<12||(p.z>3.5&&p.z<14&&Math.abs(p.x)<4)||LAUNCH_ZONES.some(q=>length(p,q)<q.r+3)||LUNAR_CRATERS.some(q=>length(p,q)<q.r+2))continue;
  result.push(p);break;
 }
 if(result.length<3)result.push({x:-20,z:-15});
 // Farthest safe region from the base at (0,26), just inside the circular
 // field edge, on the opposite side; small random azimuth each new game.
 const a=-Math.PI/2+(rng()-.5)*.16,r=55.05;
 result.push({x:r*Math.cos(a),z:r*Math.sin(a),bonus:true});
 return result;
}
export function departureFloor(z,floor=.36){
 return floor+LAUNCH.riser*Math.max(0,Math.min(LAUNCH.steps,Math.floor((z-LAUNCH.stairStart)/(.35)+1e-8)+1));
}
export const upperFloor=floor=>floor+LAUNCH.riser*LAUNCH.steps;
export function departureContains(x,z){
 return Math.abs(x)<LAUNCH.halfWidth&&z>=34&&z<=LAUNCH.centerZ+LAUNCH.halfWidth ||
 x>=0&&x<=LAUNCH.boardingEnd&&Math.abs(z-LAUNCH.centerZ)<LAUNCH.halfWidth;
}
// The two pressure compartments are at the same breathable pressure. The
// transfer lock never exposes either to lunar vacuum.
export function transferLock(){
 const doors=[{open:0,target:0},{open:0,target:0},{open:0,target:0}];
 function request(i,authorized){const d=doors[i];if(!d)return false;if(d.target){d.target=0;return true;}
  if(!authorized||doors.some((o,j)=>j!==i&&(o.open>.001||o.target)))return false;d.target=1;return true;}
 function tick(dt,occupied){doors.forEach((d,i)=>{if(d.target<d.open&&occupied(i))return;d.open+=Math.sign(d.target-d.open)*Math.min(Math.abs(d.target-d.open),dt*.8);});}
 return {doors,request,tick};
}
