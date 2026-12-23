export const SIDEREAL_SECONDS=86164.0905, SOLAR_SECONDS=86400, YEAR_DAYS=365.25636;
export const EARTH_ORBIT_STEP=2*Math.PI/YEAR_DAYS;
export const EARTH_DAY_DURATION=48;
export function earthDayState(t){
 // 36 s for first complete rotation, 5 s to observe the mismatch, then
 // deliberately slow down the remaining 3m56s so it can be observed.
 const seconds=t<=36?Math.max(0,t)/36*SIDEREAL_SECONDS:t<=41?SIDEREAL_SECONDS:SIDEREAL_SECONDS+(SOLAR_SECONDS-SIDEREAL_SECONDS)*Math.min(1,(t-41)/7);
 return {...earthPose(seconds),phase:t<36?'Siderischer Tag':t<41?'Eine volle Drehung · die Sonne steht noch nicht wieder gleich':t<48?'Die fehlende Drehung bis zum Sonnentag':'Sonnentag · 24 Stunden'};
}
// A fixed inclined axis. Choose the starting orbital phase so that, in this
// ideal circular model, a full 24 h also ends at true local noon. The pin
// points along the Sun-facing meridian, not to the zenith of Switzerland.
export const EARTH_OBLIQUITY=23.439*Math.PI/180;
const TAU=2*Math.PI;
const solarAngle=(theta,az)=>Math.atan2(Math.cos(EARTH_OBLIQUITY)*Math.sin(theta-az),Math.cos(theta-az));
const target=TAU*(SOLAR_SECONDS/SIDEREAL_SECONDS-1);
let lo=0,hi=Math.PI/2;
for(let i=0;i<60;i++){
 const mid=(lo+hi)/2,advance=solarAngle(EARTH_ORBIT_STEP,mid)-solarAngle(0,mid);
 if(advance<target)lo=mid;else hi=mid;
}
export const EARTH_AXIS_AZIMUTH=(lo+hi)/2;
export const INITIAL_SOLAR_ANGLE=solarAngle(0,EARTH_AXIS_AZIMUTH);
export function earthPose(seconds){
 const spin=TAU*seconds/SIDEREAL_SECONDS,orbit=EARTH_ORBIT_STEP*seconds/SOLAR_SECONDS;
 const az=solarAngle(orbit,EARTH_AXIS_AZIMUTH);
 const solarElapsed=(spin-(az-INITIAL_SOLAR_ANGLE))/TAU*SOLAR_SECONDS;
 return {seconds,spin,orbit,solarElapsed,spinAngle:spin+INITIAL_SOLAR_ANGLE-SWISS_LON};
}
export function woz(seconds){
 const minutes=((Math.round((12*3600+earthPose(seconds).solarElapsed)/60)%1440)+1440)%1440;
 return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
// Invert apparent solar time so every ghost is placed at the actual local
// whole hour, regardless of render frame rate or the animation's pause.
function secondsAtHour(hour){
 let a=0,b=SOLAR_SECONDS;
 for(let i=0;i<52;i++){const m=(a+b)/2;if(earthPose(m).solarElapsed<hour*3600)a=m;else b=m;}
 return (a+b)/2;
}
// True length scale: mean Earth diameter 12,742 km becomes 0.10 m.
// Circular mean orbit, not a magnified inset; the centre lies outside the room.
export const MODEL_EARTH_DIAMETER=.10;
export const MODEL_ORBIT_RADIUS=149597870.7/12742*MODEL_EARTH_DIAMETER;
export const MODEL_ORBIT_LENGTH=MODEL_ORBIT_RADIUS*EARTH_ORBIT_STEP;
export const SWISS_LAT=46.8182*Math.PI/180,SWISS_LON=8.2275*Math.PI/180;
export function earthTrack(theta){
 // Stable evaluation of R(1-cos(theta)) for a very shallow arc.
 return {x:2*MODEL_ORBIT_RADIUS*Math.sin(theta/2)**2,z:MODEL_ORBIT_RADIUS*Math.sin(theta),distance:MODEL_ORBIT_RADIUS*theta};
}
export function swissNormal(){return [Math.cos(SWISS_LAT)*Math.cos(SWISS_LON),Math.sin(SWISS_LAT),-Math.cos(SWISS_LAT)*Math.sin(SWISS_LON)];}

export const EARTH_DAY_MARKS=Object.freeze([
 ...Array.from({length:24},(_,hour)=>Object.freeze({kind:'hour',seconds:hour===0?0:secondsAtHour(hour),clock:woz(hour===0?0:secondsAtHour(hour))})),
 Object.freeze({kind:'sidereal',seconds:SIDEREAL_SECONDS,clock:woz(SIDEREAL_SECONDS)}),
 Object.freeze({kind:'solar',seconds:SOLAR_SECONDS,clock:woz(SOLAR_SECONDS)})
]);
