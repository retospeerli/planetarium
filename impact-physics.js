import {barringerHeight} from './impact-terrain164.js?v=1.64';
// Educational crater morphology; not a shock hydrodynamics calculation.
// SI gravity and surveyed diameters define each tabletop scale.
// Time is deliberately accelerated for the slow, observable ejecta phase.
export const IMPACT_R=2.20,FIELD_SIZE=9.60,TIME_FACTOR=12;
export const WORLDS=Object.freeze({
 earth:Object.freeze({name:'Erde',crater:'Barringer-Krater',diameter:1200,gravity:9.81,depth:180,depthModel:.72,rim:.20,seed:15941,air:true}),
 moon:Object.freeze({name:'Mond',crater:'Linné-Krater',diameter:2200,gravity:1.62,depth:null,depthModel:.88,rim:.14,seed:15969,air:false})
});
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a));return x*x*(3-2*x);};
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
export function modelScale(kind){return WORLDS[kind].diameter/(2*IMPACT_R);}
export function scaledGravity(kind){return WORLDS[kind].gravity*TIME_FACTOR**2/modelScale(kind);}
export function groundNoise(x,z,kind){
 const a=.009*Math.sin(x*8.15+Math.sin(z*5.3))+.008*Math.sin(z*7.8+x*4.6)+.004*Math.cos(x*18.4-z*17.1);
 return a+(kind==='earth'?.026:.035)*Math.sin(x*1.54+z*.82)*Math.cos(z*1.18-x*.48);
}
// Crater formation grows outward, with uplifted rim, excavated bowl and
// ejecta blanket. Irregularity is deterministic, not a perfect cylinder.
export function craterSample(kind,x,z,formation=1,age=0){
 const w=WORLDS[kind],f=clamp(formation),e=clamp(age)*(w.air?1:.035);
 const a=Math.atan2(z,x);
 // Linné-like simple bowl: steep, near-circular rim, subtle radial wall texture
 // and bright continuous ejecta apron. No broad terracing or central mountain.
 if(!w.air){
  const circle=1+.010*Math.sin(5*a+.6)+.005*Math.cos(11*a+.9)+.003*Math.sin(23*a);
  const r=Math.hypot(x,z)/(IMPACT_R*circle),rad=.13+.87*smooth(0,1,f),d=r/rad;
  const basin=-w.depthModel*(1-.018*e)*Math.pow(Math.max(0,1-d*d),.68);
  const rim=w.rim*Math.exp(-(((d-1)/(.085+.055*smooth(1,1.22,d)))**2));
  const apron=.042*Math.exp(-Math.max(0,d-1)*3.6)*smooth(.9,1,d)*(1-smooth(1.45,2.1,d));
  const wall=smooth(.31,.71,d)*(1-smooth(.96,1.035,d));
  const cuts=.018*wall*(Math.sin(46*a+2.8*d)+.43*Math.cos(79*a-3*d)+.38*Math.sin(15*a+7*d));
  const base=groundNoise(x,z,kind)*(1-.78*f*(1-smooth(.9,1.3,r)));
  const y=base+(basin+rim+apron+cuts)*smooth(0,.86,f);
  const fresh=f*smooth(.82,1.00,r)*(1-smooth(1.08,1.98,r));
  const rays=(.46+.30*Math.sin(21*a+.5)+.17*Math.cos(43*a+r))*smooth(.96,1.12,r)*(1-smooth(1.28,2.05,r));
  return {y,r,wall:f*wall,fresh:fresh*(1-.1*e),ray:f*Math.max(0,rays)*(1-.1*e),erosion:e};
 }
 const circle=1+.032*Math.sin(5*a+.6)+.019*Math.cos(11*a+.9)+.011*Math.sin(23*a);
 const r=Math.hypot(x,z)/(IMPACT_R*circle),rad=.13+.87*smooth(0,1,f),d=r/rad;
 const angular=Math.sin(a*9+.4)+.45*Math.cos(a*19+1.3);
 const basin=-(w.depthModel*(1-.19*e))*Math.max(0,1-d*d)**(.88+.43*e);
 const rim=w.rim*(1-.24*e)*Math.exp(-(((d-1)/(.125+.07*e))**2));
 const blanket=(d>.67?.048:0)*(1-.75*e)*Math.exp(-Math.max(0,d-1)*2.8)*smooth(.70,1.0,d)*(1-smooth(1.55,2.12,d));
 // Slumped inclined walls and erosion channels; rainfall and runoff
 // carve narrow radial gullies only in the Earth comparison.
 const cuts=-(w.air?.085:.017)*Math.max(0,angular)*smooth(.49,.78,d)*(1-smooth(1.06,1.37,d))*(.18+.82*e);
 const rill=w.air?e*.026*Math.sin(31*a+d*3.1)*smooth(.75,1.02,d)*(1-smooth(1.2,1.74,d)):0;
 const deformation=(basin+rim+blanket+cuts+rill)*smooth(0,.86,f);
 let y=groundNoise(x,z,kind)*(1-.55*f*(1-smooth(.7,1.3,r)))+deformation;
 // Blend toward the original Barringer terrain survey in the weathered state,
 // keeping the surrounding model flat and fine erosional detail procedural.
 if(w.air&&e>0){
  const measured=barringerHeight(x,z),mix=e*.88*(1-smooth(1.35,2.05,r));
  y=y*(1-mix)+(measured+groundNoise(x*2.5,z*2.5,kind)*.25+cuts*.28+rill*.24)*mix;
 }
 const fresh=f*smooth(.67,.91,r)*(1-smooth(1.03,2.02,r))*(1-.80*e);
 const rays=(Math.pow(Math.max(0,.52+.29*Math.sin(9*a+.6)+.19*Math.cos(19*a+r*.7)),3))*(1-smooth(1.04,2.08,r));
 return {y,r,wall:f*smooth(.28,.73,d)*(1-smooth(.94,1.05,d)),fresh,ray:f*rays*smooth(.8,1.02,r)*(1-.96*e),erosion:e};
}
export function ejectaVelocity(kind,range,angle){
 return Math.sqrt(scaledGravity(kind)*range/Math.max(.1,Math.sin(2*angle)));
}
export function ballistic(kind,t,start,vel,{airDrag=0}={}){
 const g=scaledGravity(kind);
 if(!airDrag)return {x:start.x+vel.x*t,y:start.y+vel.y*t-.5*g*t*t,z:start.z+vel.z*t};
 const k=airDrag,decay=1-Math.exp(-k*t),h=decay/k;
 return {x:start.x+vel.x*h,z:start.z+vel.z*h,y:start.y+(vel.y+g/k)*h-g*t/k};
}
export const IMPACT_END=Object.freeze({earth:9.8,moon:11.6});
export const WEATHER_END=14;
export const APPROACH_END=1.4;
// The educational front races across the model, decelerating with radius.
// It is only applied to Earth; it represents air carrying dust/vegetation.
export function shockRadius(t){return t<=0?0:5.5*Math.sqrt(t/.82);}
export function shockArrival(radius){return .82*(radius/5.5)**2;}

export function createImpactMission(){
 const done={earth:false,moon:false},aged={earth:false,moon:false};
 return {done,aged,mark(kind){done[kind]=true;},weather(kind){if(done[kind])aged[kind]=true;},
  get ready(){return done.earth&&done.moon&&aged.earth&&aged.moon;}};
}
