// Lunar hardware and vacuum particle timing, independent of the renderer.
import {LUNAR_G} from './fall-physics.js';
export const SOLAR_YAW_TIME=2.5, SOLAR_TRACK_TIME=5, SMALL_SERVICE_OFFSET=2.62;
export const HAMMER_SETTLE_TIME=.48;
// Shortest azimuth turn about the world vertical. Yaw is measured from +Z.
export function azimuthTurn(normal,sun){
 const d=Math.atan2(sun.x,sun.z)-Math.atan2(normal.x,normal.z);
 return Math.atan2(Math.sin(d),Math.cos(d));
}
export function vacuumImpacts(trial){
 return [{kind:'hammer',time:trial.times.hammer},{kind:'feather',time:trial.times.feather},
  {kind:'hammer-settle',time:trial.times.hammer+HAMMER_SETTLE_TIME}].sort((a,b)=>a.time-b.time);
}
export function ballisticHeight(t,vy){return vy*t-.5*LUNAR_G*t*t;}
