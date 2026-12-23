import {THREE} from './engine.js?v=5.25';
import {createMastAnimation} from './perseverance-mast.js?v=1.16';
import {MARS_EXHIBITS} from './exhibits.js?v=1.09';
import {wheelTracks} from './surface-world.js?v=1.17';
import {buildHabitatLevel} from './habitat-level.js?v=1.17';
export const INSTRUCTIONS='Verlasse die Marsbasis durch die Luftschleuse. Erkunde die Rover und den Helikopter. Klicke Perseverance an, um seinen Kameramast zu bewegen. Sammle Gesteinsproben für das Labor. Leertaste: Mars-Sprung.';
export const PLACEHOLDER=false;
export const MARS_HALF=60;
// Wheel centres, tyre widths and rear axle Z positions in the original GLBs.
// These measured geometries match the tracks to the model's wheel contacts.
export const ROVER_LAYOUT=[
 {name:'Perseverance',x:0,z:0,yaw:.43,worldScale:1,clearRadius:2.5,
  track:{gauge:1.14,width:.42,rear:-1.02,pitch:.09,length:11,curve:.7,style:'perseverance'}},
 {name:'Mars Exploration Rover',x:-7.5,z:-2.5,worldScale:1,clearRadius:2.0,
  track:{gauge:.535,width:.165,rear:-.524,pitch:.105,length:8.6,curve:.42,style:'mer'}},
 {name:'Opportunity (MER-B)',x:7.5,z:-2.5,lifeSize:true,size:2.3,fit:'horizontal',clearRadius:2.0,
  track:{gauge:.371,width:.11,rear:-.35,pitch:.075,length:8.6,curve:-.42,style:'mer'}},
 {name:'Sojourner',x:-7.5,z:6.2,worldScale:1,clearRadius:1.3,
  track:{gauge:.215,width:.084,rear:-.22,pitch:.036,length:4.8,curve:-.25,style:'sojourner'}},
 // Ingenuity has landing legs and no wheels, hence deliberately no wheel tracks.
 {name:'Ingenuity',x:6.5,z:6.2,lifeSize:true,size:1.2,fit:'horizontal',clearRadius:1.2}
];
// Existing non-vehicle exhibits remain available, separate from the rover field.
const names=new Set(ROVER_LAYOUT.map(m=>m.name));
const secondary=MARS_EXHIBITS.filter(m=>!names.has(m.name));
export function buildLevel(engine){
 const ground=ROVER_LAYOUT.map(layout=>{
  const original=MARS_EXHIBITS.find(m=>m.name===layout.name);
  return {...original,...layout,yaw:layout.yaw??0,kind:original.kind+' · Originalgrösse (Modell)',onLoaded(ex,gltf,world){
   if(layout.track)wheelTracks(world,ex,layout.track);
   if(ex.meta.name!=='Perseverance')return;
   try{ex.animation=createMastAnimation(THREE,gltf,()=>{});}
   catch(error){console.error('Perseverance · Mastanimation',error);}
  }};
 });
 return buildHabitatLevel(engine,{kind:'mars',half:MARS_HALF,ground,secondary,
  excluded:(x,z)=>ROVER_LAYOUT.some(m=>{if(!m.track)return false;const a=m.yaw??0,dx=x-m.x,dz=z-m.z,lx=dx*Math.cos(a)-dz*Math.sin(a),lz=dx*Math.sin(a)+dz*Math.cos(a);return lz>=-m.track.length-2&&lz<=1&&Math.abs(lx)<3.1;}),
  exitTask:{prompt:'Welches Fahrzeug erforscht den Mars?',answers:['Saturn V','Perseverance'],correct:1}});
}
