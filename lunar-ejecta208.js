// Moon-only helpers: the surveyed main crater, original regolith and
// Earth experiment are never replaced. Coordinates refer to the field.
import {FIELD_SIZE,IMPACT_R,scaledGravity,smooth} from './impact-physics.js?v=1.88';
import {travelLimit} from './impact-motion205.js';
const H=FIELD_SIZE/2;
export const onMoonField=(x,z)=>Math.abs(x)<=H&&Math.abs(z)<=H;
// Choose a launch energy, not a runtime fence. The only horizontal limit
// is the actual room's walls, and the sample never piles up on a boundary.
export function lunarRange(start,dx,dz,bounds,angle,u,near=1.25,maxFraction=.94){
 const margin=.48;
 const limitX=dx>0?bounds.maxX-margin:bounds.minX+margin;
 const limitZ=dz>0?bounds.maxZ-margin:bounds.minZ+margin;
 const wall=Math.min(dx===0?Infinity:(limitX-start.x)/dx,dz===0?Infinity:(limitZ-start.z)/dz);
 // Leave the ceiling clear at steep launch angles. Keep the long shallow arcs.
 const limit=Math.max(.1,Math.min(wall*maxFraction,4*5.7/Math.tan(angle)));
 const min=Math.min(near,limit*.26);
 return min+(limit-min)*(.05+.91*Math.pow(u,.78));
}
export function lunarLaunch(start,dx,dz,range,angle,endHeight){
 // Exact vacuum parabola for a chosen launch azimuth, elevation and target.
 const g=scaledGravity('moon');
 const rise=range*Math.tan(angle)-(endHeight-start.y);
 const horizontal=Math.sqrt(g*range*range/(2*Math.max(.04,rise)));
 return {x:dx*horizontal,y:horizontal*Math.tan(angle),z:dz*horizontal};
}
export function lunarGround(x,z,size,terrain,floorY){
 return (onMoonField(x,z)?terrain(x,z):floorY)+size;
}
// Off-field material gradually shrinks away; neither reset nor weathering
// can resurrect a retired instance. All in-field material remains in place.
export const offFieldLife=(restAge,delay=3,duration=4)=>1-smooth(delay,delay+duration,restAge);
export function createSecondaries(geo,heights,segments){
 const p=geo.attributes.position,c=geo.attributes.color;
 const offset=new Float32Array(p.count),rim=new Float32Array(p.count);
 const marks=[],step=FIELD_SIZE/segments,stride=segments+1;
 let dirty=false;
 function add(x,z,size,seed){
  // Preserve the original measured central bowl and its actual crest.
  if(size<.014||marks.length>=128)return false;
  const radius=.074+Math.min(.079,(size-.014)*5.1);
  if(Math.hypot(x,z)<IMPACT_R*1.17+radius*1.4||Math.max(Math.abs(x),Math.abs(z))>H-radius*1.5)return false;
  if(marks.some(m=>Math.hypot(x-m.x,z-m.z)<(radius+m.radius)*.86))return false;
  const depth=radius*.185;marks.push({x,z,radius,depth});
  const loX=Math.max(0,Math.floor((x-radius*1.5+H)/step)),hiX=Math.min(segments,Math.ceil((x+radius*1.5+H)/step));
  const loZ=Math.max(0,Math.floor((z-radius*1.5+H)/step)),hiZ=Math.min(segments,Math.ceil((z+radius*1.5+H)/step));
  for(let j=loZ;j<=hiZ;j++)for(let i=loX;i<=hiX;i++){
   const k=j*stride+i,dx=p.getX(k)-x,dz=p.getZ(k)-z,a=Math.atan2(dz,dx);
   const r=Math.hypot(dx,dz)/(radius*(1+.055*Math.sin(a*5+seed)+.032*Math.cos(a*9-seed)));
   if(r>1.42)continue;
   const bowl=-depth*Math.max(0,1-r*r)**1.32;
   const wall=depth*.37*Math.exp(-((r-1.02)**2)/.024)*(1-smooth(1.25,1.42,r));
   const delta=bowl+wall;offset[k]+=delta;p.setY(k,p.getY(k)+delta);
   if(heights)heights.image.data[k]=p.getY(k);
   const tint=.21*Math.exp(-((r-1.06)**2)/.041)*(1-smooth(1.25,1.42,r));
   const old=rim[k];rim[k]=1-(1-old)*(1-tint);
   // Slightly lighter freshly excavated ejecta rim, no texture replacement.
   const a2=(rim[k]-old)/Math.max(.001,1-old);
   c.setXYZ(k,c.getX(k)+(0.58-c.getX(k))*a2,c.getY(k)+(0.565-c.getY(k))*a2,c.getZ(k)+(0.54-c.getZ(k))*a2);
  }
  dirty=true;return true;
 }
 function flush(){
  if(!dirty)return;dirty=false;p.needsUpdate=true;c.needsUpdate=true;
  if(heights)heights.needsUpdate=true;
  geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 }
 function reset(){offset.fill(0);rim.fill(0);marks.length=0;dirty=false;}
 return {offset,rim,marks,add,flush,reset};
}
