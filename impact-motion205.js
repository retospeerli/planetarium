// One observation clock for the approach, shock, ejecta and afterglow.
// Countdown and geological weathering retain real seconds.
import {scaledGravity,ballistic,clamp} from './impact-physics.js?v=1.88';
export const NORMAL_RATE=.50,SLOW_RATE=.15;
export const impactRate=slow=>slow?SLOW_RATE:NORMAL_RATE;
export const impactRateLabel=slow=>impactRate(slow).toFixed(2)+'×';

// Analytic gravitational trajectories in the existing tabletop scale.
// Atmospheric drag is linear; the Moon is a vacuum.
export function flightVelocity(kind,t,v,drag=0){
 const g=scaledGravity(kind),d=Math.exp(-drag*t);
 return {x:v.x*d,y:drag?(v.y+g/drag)*d-g/drag:v.y-g*t,z:v.z*d};
}
export function apexTime(kind,vy,drag=0){
 const g=scaledGravity(kind);
 return vy<=0?0:drag?Math.log1p(vy*drag/g)/drag:vy/g;
}
export function launchVelocity(kind,start,target,duration,drag=0){
 const g=scaledGravity(kind),h=drag?-Math.expm1(-drag*duration)/drag:duration;
 return {x:(target.x-start.x)/h,z:(target.z-start.z)/h,
  y:drag?(target.y-start.y+g*duration/drag)/h-g/drag:(target.y-start.y+.5*g*duration*duration)/duration};
}
// A controlled mixture of broad excavation arcs and steep, near-vertical
// ejecta. The launch azimuth never changes; there is no positional easing.
export function ejectaAngle(u,lower=.58){
 return u<.73?lower+(1.065-lower)*u/.73:1.065+.305*(u-.73)/.27;
}
export function travelLimit(start,dx,dz,limit){
 const x=dx>1e-8?(limit-start.x)/dx:dx< -1e-8?(-limit-start.x)/dx:Infinity;
 const z=dz>1e-8?(limit-start.z)/dz:dz< -1e-8?(-limit-start.z)/dz:Infinity;
 return Math.max(.05,Math.min(x,z));
}
// Limit trajectories to the lab's viewing volume, not by clipping a moving
// fragment but by choosing a compatible launch speed from the outset.
export function boundedRange(range,angle,maxTravel,maxRise=4.9){
 return Math.max(.05,Math.min(range,maxTravel,4*maxRise/Math.tan(angle)));
}
// First descending intersection between two sampled times. Exact contact
// stops the particle at the terrain, even with a variable frame interval.
export function descendingContact(kind,start,vel,drag,from,to,height){
 const apex=apexTime(kind,vel.y,drag);
 if(to<apex)return null;
 const y=t=>{const p=ballistic(kind,t,start,vel,{airDrag:drag});return p.y-height(p.x,p.z);};
 if(y(to)>1e-7)return null;
 let lo=Math.max(apex,Math.min(from,to)),hi=to;
 if(y(lo)<=0)hi=lo;
 else for(let i=0;i<15;i++){const m=(lo+hi)*.5;if(y(m)>0)lo=m;else hi=m;}
 const p=ballistic(kind,hi,start,vel,{airDrag:drag});p.y=height(p.x,p.z);
 return {time:hi,point:p};
}
