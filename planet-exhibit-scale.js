// Model dimensions in metres. The two table families use separate scales;
// within each family, mean planetary diameters retain their true proportions.
import {RADII,SIZE_SCALE,HALF,ROW_Y,ROW_Z} from './solar-mission.js?v=1.32';
export const ROCKY_EARTH_DIAMETER=.30;
export const GIANT_JUPITER_DIAMETER=1.05;
const rocky=new Set(['Mercury','Venus','Earth','Mars']);
export function deskPlanetRadius(key){
 if(rocky.has(key))return ROCKY_EARTH_DIAMETER/2*RADII[key]/RADII.Earth;
 if(['Jupiter','Saturn','Uranus','Neptune'].includes(key))return GIANT_JUPITER_DIAMETER/2*RADII[key]/RADII.Jupiter;
 return .32; // the separate Sun listening globe is unchanged
}
export const SATURN_DESK=Object.freeze({width:2.55,depth:2.20,wallOffset:1.24,modelX:-.18,modelZ:0,quizX:1.085});
export const ROW_SUN_DEFAULT_RADIUS=1.10;
export const ROW_SUN_TRUE_RADIUS=RADII.Sun*SIZE_SCALE;
export const ROW_SUN_DEFAULT_POSITION=Object.freeze([-16.65,ROW_Y+ROW_SUN_DEFAULT_RADIUS,ROW_Z]);
// The whole true-size Sun stands beyond the west wall, at the row's z and
// same lower-edge height as the planets. It cannot engulf the walkways,
// Earth-day experiment or any other model. Distances remain demonstrative.
export const ROW_SUN_TRUE_POSITION=Object.freeze([-HALF-ROW_SUN_TRUE_RADIUS-.45,ROW_Y+ROW_SUN_TRUE_RADIUS,ROW_Z]);
export const SUN_PREVIEW_MS=20_000;
export function createSunPreview(){
 let deadline=null;
 return {
  get expanded(){return deadline!==null;},
  toggle(now){deadline=deadline===null?now+SUN_PREVIEW_MS:null;return true;},
  update(now){if(deadline!==null&&now>=deadline){deadline=null;return true;}return false;},
  get deadline(){return deadline;}
 };
}
