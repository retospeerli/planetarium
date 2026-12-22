import {APOLLO_EXHIBITS} from './exhibits.js?v=1.09';
import {buildSurfaceLevel,lunarFootprints} from './surface-world.js?v=1.15';
export const INSTRUCTIONS='Erkunde die Mondoberfläche und die Apollo-Mondlandefähre in Originalgrösse. Die weiteren Apollo-Modelle findest du am Rand. Beantworte die einfache Frage am Ausgang.';
export const PLACEHOLDER=false;
export const MOON_HALF=20;
// Apollo 11 press kit: 22 ft 11 in (6.985 m) tall with landing gear.
// Uniform scaling preserves the original GLB's geometry and proportions.
export const LUNAR_MODULE_HEIGHT=22*.3048+11*.0254;
const lander=APOLLO_EXHIBITS.find(m=>m.name==='Apollo-Mondlandefähre');
const secondaryPositions=[[-11,8,Math.PI/2],[-10,13,Math.PI],[-5,16,Math.PI],[5,16,Math.PI],[10,13,Math.PI],[14,9,-Math.PI/2],[0,17.1,Math.PI]];
const secondary=APOLLO_EXHIBITS.filter(m=>m!==lander).map((m,i)=>({...m,x:secondaryPositions[i][0],z:secondaryPositions[i][1],yaw:secondaryPositions[i][2]}));
export function buildLevel(engine){
 buildSurfaceLevel(engine,{kind:'moon',half:MOON_HALF,spawn:[0,12.2,.16],
  ground:[{...lander,x:0,z:0,yaw:0,lifeSize:true,fit:'height',size:LUNAR_MODULE_HEIGHT,clearRadius:5.2,collisionCore:[4.6,4.6],signOffset:[5.2,3.0],kind:'Apollo-Mondlandefähre · Originalgrösse nach Höhe',credit:'Courtesy: NASA · Höhe rund 7 m'}],
  secondary,decorate:lunarFootprints,
  excluded:(x,z)=>z>3.5&&z<14&&Math.abs(x)<4,
  exitTask:{prompt:'Womit landeten Menschen auf dem Mond?',answers:['Mondlandefähre','Marsrover'],correct:0}});
}
