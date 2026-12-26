// Circular reference orbits in metres and seconds; not live spacecraft telemetry.
export const EARTH_RADIUS=6371000, MU=3.986004418e14, SIDEREAL_DAY=86164.0905;
export const ORBITS=Object.freeze([
 {name:'ISS',altitude:420000,inclination:51.6},
 {name:'Hubble',altitude:483000,inclination:28.5},
 {name:'James Webb',altitude:1500000000,inclination:0,solar:true},
 {name:'Satellit',altitude:700000,inclination:98.2,illustrative:true},
 {name:'Sputnik 1',altitude:580000,inclination:65.1,historic:true,illustrative:true},
 {name:'Voyager',altitude:150*149597870700,inclination:0,solar:true,deepSpace:true,illustrative:true}
]);
const rad=Math.PI/180, dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function orbitalPeriod(altitude){return 2*Math.PI*Math.sqrt((EARTH_RADIUS+altitude)**3/MU);}
export function angularEarthDiameter(distance){return 2*Math.asin(EARTH_RADIUS/distance);}
export function orbitFrame(site,seconds){
 const distance=site.solar?site.altitude:EARTH_RADIUS+site.altitude;
 if(site.deepSpace)return {distance,period:Infinity,speed:null,x:[1,0,0],y:[0,1,0],z:[0,0,1],sun:[0,-1,0],rotation:seconds*2*Math.PI/SIDEREAL_DAY,sunRadius:.00465/150};
 const period=site.solar?365.25*86400:orbitalPeriod(site.altitude);
 const theta=seconds*2*Math.PI/period+.42, i=site.inclination*rad;
 const y=[Math.cos(theta),Math.sin(theta)*Math.sin(i),-Math.sin(theta)*Math.cos(i)];
 const z=[Math.sin(theta),-Math.cos(theta)*Math.sin(i),Math.cos(theta)*Math.cos(i)];
 const x=cross(y,z);
 // A distant fixed Sun for LEO, and near the Earth direction for the L2 scene.
 const solar=site.solar?y.map((v,k)=>-v*Math.cos(.035)+x[k]*Math.sin(.035)):[.909137,.172,.379];
 const sun= [dot(solar,x),dot(solar,y),dot(solar,z)];
 const length=Math.hypot(...sun);
 return {distance,period,x,y,z,sun:sun.map(v=>v/length),rotation:seconds*2*Math.PI/SIDEREAL_DAY,speed:site.solar?null:Math.sqrt(MU/distance)};
}
