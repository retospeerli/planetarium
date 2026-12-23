export const SIDEREAL_SECONDS=86164.0905, SOLAR_SECONDS=86400, YEAR_DAYS=365.25636;
export const EARTH_ORBIT_STEP=2*Math.PI/YEAR_DAYS;
export const EARTH_DAY_DURATION=48;
export function earthDayState(t){
 // 36 s for first complete rotation, 5 s to observe the mismatch, then
 // deliberately slow down the remaining 3m56s so it can be observed.
 const seconds=t<=36?Math.max(0,t)/36*SIDEREAL_SECONDS:t<=41?SIDEREAL_SECONDS:SIDEREAL_SECONDS+(SOLAR_SECONDS-SIDEREAL_SECONDS)*Math.min(1,(t-41)/7);
 return {seconds,spin:2*Math.PI*seconds/SIDEREAL_SECONDS,orbit:EARTH_ORBIT_STEP*seconds/SOLAR_SECONDS,phase:t<36?'Siderischer Tag':t<41?'Eine volle Drehung · die Sonne steht noch nicht wieder gleich':t<48?'Die fehlende Drehung bis zum Sonnentag':'Sonnentag · 24 Stunden'};
}
// Approximate narration cues, scaled to the duration of the supplied MP3.
export function narrationTime(p){
 if(p<=.30)return 0;
 if(p<=.64)return 36*(p-.30)/.34;
 if(p<=.80)return 36+5*(p-.64)/.16;
 return 41+7*Math.min(1,(p-.80)/.17);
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
