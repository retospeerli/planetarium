// All distances in metres; +z is the hillside behind the habitat.
export const MARS_HALF=94;
export const FLOOR=.32,CEILING=3.02;
// Rear utility-room station: back edge at z=31.645, inner wall at 31.825.
export const MARS_WORKBENCH=Object.freeze({x:-3.15,z:31.00,width:2.75,depth:1.42,dockY:.982,boardZ:31.75});
export const LOCK={outer:10,inner:14,half:1.31,ramp:7.2};
export const SUIT_NICHE=Object.freeze({x:1.78,z:12,depth:.45,wall:2.19});
export const ROOMS=Object.freeze([
 {id:'command',x0:-5,x1:5,z0:14,z1:27},
 {id:'living',x0:-15,x1:-5,z0:16,z1:25},
 {id:'bio',x0:5,x1:15,z0:16,z1:25},
 {id:'utility',x0:-6,x1:6,z0:27,z1:32},
 {id:'airlock',x0:-1.31,x1:1.31,z0:10,z1:14},
 {id:'suit',x0:1.31,x1:SUIT_NICHE.wall,z0:10.68,z1:13.32}
]);
export const inRect=(x,z,r,p=0)=>x>=r.x0-p&&x<=r.x1+p&&z>=r.z0-p&&z<=r.z1+p;
export const roomAt=(x,z)=>ROOMS.find(r=>inRect(x,z,r));
export const inLock=(x,z)=>{const r=roomAt(x,z);return r?.id==='airlock'||r?.id==='suit';};
export const indoors=(x,z)=>!!roomAt(x,z);
export const inRamp=(x,z)=>Math.abs(x)<=LOCK.half&&z>=LOCK.ramp&&z<LOCK.outer;
export function floorAt(height,x,z){if(indoors(x,z))return FLOOR;if(inRamp(x,z))return Math.max(height(x,z),FLOOR*(z-LOCK.ramp)/(LOCK.outer-LOCK.ramp));return height(x,z);}
// Shared elevated infrastructure plateau to the west of the habitat.
export const SOLAR_HILL=Object.freeze({x:-36,z:24,height:5.2,top:17,foot:28});
export const SOLAR_SITES=[{x:-30,z:17,yaw:1.8},{x:-42,z:18,yaw:-.7},{x:-30,z:31,yaw:2.7}];
export const RADIO_SITE=Object.freeze({x:-53,z:42,r:13,height:55.72,diameter:34,yaw:0,file:'./assets/models/mars-base/satellite__radio_telescope_from_votv.glb'});
// 34 m reference dish and the accessible service platform (all metres).
export const RADIO_TARGET={az:125,el:42};
export const RADIO_INITIAL={az:80,el:27};
export const RADIO_STAIR={x:13.1,z0:0,z1:8.4,width:1.65,rise:4.8,steps:24};
export function radioFloor(x,z,ground){
 const lx=x-RADIO_SITE.x,lz=z-RADIO_SITE.z,s=RADIO_STAIR;
 if(lx>=9.6&&lx<=14.0&&lz>=-2.65&&lz<=0)return Math.max(ground,5.2+s.rise);
 if(Math.abs(lx-s.x)<=s.width/2&&lz>=s.z0&&lz<=s.z1){const k=Math.min(s.steps,Math.max(0,Math.ceil((s.z1-lz)/(s.z1-s.z0)*s.steps-1e-8)));return Math.max(ground,5.2+k*s.rise/s.steps);}
 return ground;
}
export function alignment(az,el,target=RADIO_TARGET){const da=((target.az-az+540)%360)-180,de=target.el-el;return {da,de,ok:Math.abs(da)<=2&&Math.abs(de)<=2};}
// Exact crop composition per greenhouse, one type per raised bed.
export const DOME_CROPS=[['potato','corn','corn','tomato'],['potato','tomato','tomato','corn']];
export const MARS_PALETTE=Object.freeze({sand:[193,171,140],rocks:[0xc4b7a3,0xa9a59d,0xc8b292,0xb7aa98,0x918e87],rockGlow:0xb5a991,normalScale:.45,emissiveIntensity:.12});
export const DOMES=[{x:26,z:19,r:5.2},{x:39,z:26,r:4.6}];
export const LAUNCH={x:49,z:-48,r:12,height:70,gateX:49,gateZ:-37};
export const SOJOURNER_RETURN=Object.freeze({x:7.5,z:5.5,r:1.6});
export const LANDER={x:-47,z:-29,r:10};
export const ROCKS=[
 {name:'Blockiger Sandstein',file:'./assets/samples/block_sand_rock.glb',x:-12,z:-16,size:.72,rotateX:Math.PI/2,info:'Vergleichsmodell: Die kantige Form und Schichtung können Hinweise auf die Entstehung eines Gesteins geben.'},
 {name:'Wüstengestein',file:'./assets/samples/desert_rock_base.glb',x:22,z:-9,size:1.0,rotateY:.4,info:'Vergleichsgestein mit verwitterter Oberfläche. Aus einer 3D-Ansicht allein lässt sich die Zusammensetzung nicht sicher feststellen.'},
 {name:'Betty’s Rock · Sol 498',file:'./assets/samples/m2020_zcam_--_bettys_rock_sol_498.glb',x:-31,z:-40,size:2.25,fixed:true,terrainScan:true,info:'Dieses Modell stammt von einer Mastcam-Z-Aufnahme der Perseverance-Mission (Sol 498); es verbindet den Felsen mit dem umgebenden Boden.'}
 ];
export const ROVER_LAYOUT=[
 {name:'Perseverance',x:54,z:-25,yaw:.43,worldScale:1,clearRadius:3,
  track:{gauge:1.14,width:.42,rear:-1.02,pitch:.09,length:13,curve:.7,style:'perseverance'}},
 {name:'Mars Exploration Rover',x:-75,z:-1,yaw:.5,worldScale:1,clearRadius:2.5,
  track:{gauge:.535,width:.165,rear:-.524,pitch:.105,length:10,curve:.42,style:'mer'}},
 {name:'Opportunity (MER-B)',x:71,z:16,yaw:-.9,lifeSize:true,size:2.3,fit:'horizontal',clearRadius:3,
  track:{gauge:.371,width:.11,rear:-.35,pitch:.075,length:12,curve:-.42,style:'mer'}},
 {name:'Sojourner',x:-21,z:-49,yaw:-.4,worldScale:1,clearRadius:2,
  track:{gauge:.215,width:.084,rear:-.22,pitch:.036,length:6,curve:-.25,style:'sojourner'}},
 {name:'Ingenuity',x:19,z:-73,lifeSize:true,size:1.2,fit:'horizontal',clearRadius:2},
 {name:'Curiosity',file:'./assets/models/mars-base/curiosity_mars_rover.glb',x:-68,z:-48,yaw:0,worldScale:1,clearRadius:4,
  kind:'2012 · Mars Science Laboratory',credit:'Hochgeladenes Modell',track:{gauge:1.12,width:.40,rear:-1.15,pitch:.09,length:15,curve:.62,style:'mer'}}
];
export const FACTS={
 'Perseverance':'Seit 2021 untersucht Perseverance Gesteine und sammelt Proben. Ein Radioisotopen-Generator wandelt Wärme aus radioaktivem Zerfall in Strom um. Sein Kameramast lässt sich hier bewegen.',
 'Curiosity':'Curiosity landete 2012 im Gale-Krater und untersucht, ob auf dem Mars früher lebensfreundliche Bedingungen herrschten. Er erhält seinen Strom aus einem Radioisotopen-Generator, nicht aus Solarpanelen.',
 'Mars Exploration Rover':'Spirit und Opportunity landeten 2004 und untersuchten Gesteine und Spuren von Wasser. Beide benutzten Solarpanele und wiederaufladbare Batterien.',
 'Opportunity (MER-B)':'Opportunity fand Hinweise auf frühere feuchte Umgebungen. Seine Solarpanele sammelten Sonnenenergie; Staub konnte die Stromproduktion vermindern.',
 'Sojourner':'Sojourner war 1997 der erste Marsrover. Die Solarzellen erzeugten Strom für die kurze Fahrt in der Nähe der Pathfinder-Landestation.',
 'Ingenuity':'Ingenuity bewies 2021, dass ein Helikopter in der dünnen Marsluft fliegen kann. Solarzellen laden seine Batterie.'
};
export const ENERGY_ITEMS=[
 {prompt:'Welche beiden grossen Rover nutzen Radioisotopen-Generatoren?',options:['Curiosity und Perseverance','Spirit und Opportunity','Sojourner und Curiosity'],correct:0},
 {prompt:'Welche Energiequelle nutzten Spirit und Opportunity?',options:['Wärme eines Radioisotopen-Generators','Sonnenlicht über Solarzellen','Strom über ein Kabel zur Landestation'],correct:1},
 {prompt:'Weshalb ist das Entfernen von Staub auf einem Solarpanel wichtig?',options:['Damit das Panel weniger Wärme abgibt','Damit der Motor des Panels weniger Reibung hat','Damit mehr Sonnenlicht die Solarzellen erreicht'],correct:2},
 {prompt:'Weshalb dreht sich die Anlage zur Sonne?',options:['Damit möglichst viel Licht auf die Solarzellen trifft','Damit die Batterie in Richtung Sonne zeigt','Damit der Staub auf dem Panel mehr Wärme erhält'],correct:0}
].map(q=>({type:'choice',prompt:q.prompt,options:q.options.map((label,i)=>({id:String(i),label})),correct:String(q.correct)}));
export function createMarsMission(roverNames=ROVER_LAYOUT.map(r=>r.name),solarCount=SOLAR_SITES.length){
 const seen=new Set(),solar=Array(solarCount).fill(false);let reviewed=false;
 return {seen,solar,visit(name){if(roverNames.includes(name))seen.add(name);},repair(i){if(i>=0&&i<solar.length)solar[i]=true;},
  get fieldReady(){return roverNames.every(n=>seen.has(n))&&solar.every(Boolean);},get complete(){return this.fieldReady&&reviewed;},
  review(answers){if(!this.fieldReady||answers.length!==ENERGY_ITEMS.length||!ENERGY_ITEMS.every((q,i)=>answers[i]===q.correct))return false;reviewed=true;return true;}
 };
}
// Height of a sharply eroded sandstone escarpment. The pressure shell sits
// inside the excavated flat footprint, a separate continuous cap covers it.
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
// A broad, walkable rise. Equipment foundations sit on one continuous level
// crown; unlike the previous site clearing, the elevation is never multiplied
// down to zero at the solar panels or antenna.
export function solarHillHeight(x,z){
 const d=Math.hypot(x-SOLAR_HILL.x,z-SOLAR_HILL.z);
 const radio=Math.hypot(x-RADIO_SITE.x,z-RADIO_SITE.z);
 return SOLAR_HILL.height*Math.max(1-smooth(SOLAR_HILL.top,SOLAR_HILL.foot,d),1-smooth(20,31,radio))*(1-smooth(-19.0,-16.5,x));
}
const MESAS=[[-61,7,16,6.5],[48,48,18,10],[-56,-63,18,8.3],[64,-3,13,5.7],[-4,64,24,13],[3,-70,18,6.7],[32,-6,11,5.8],[-10,-30,10,4.9],[55,6,10,5.2]];
export function marsRelief(base,zones,x,z){
 let h=base;
 // Max radial perturbation 1+.09+.052; beyond 1.38*r the old formula
 // returned exactly zero. Avoid expensive trig for distant mesas.
 for(const [cx,cz,r,y] of MESAS){const dx=x-cx,dz=z-cz;if(dx*dx+dz*dz>(r*1.38)**2)continue;const a=Math.atan2(z-cz,x-cx),d=Math.hypot(x-cx,z-cz)/(r*(1+.09*Math.sin(5*a)+.052*Math.cos(9*a)));h+=y*(1-smooth(.54,1.20,d))*(.94+.06*Math.sin(14*d));}
 h+=.28*Math.sin(x*.14+z*.21)*Math.sin(x*.29-z*.08)+.095*Math.sin(x*1.65+z*.84);
 // Behind the habitat, the slope meets the buried roof; no mound interrupts the floor.
 const ridge=smooth(31.4,36,z)*(1-smooth(49,63,z))*(1-smooth(15,26,Math.abs(x)));
 h+=6.4*ridge*(.92+.08*Math.sin(x*.62+z*.2));
 let flat=inRamp(x,z)?1:0;
 for(const r of ROOMS){
  if(flat===1)break;
  const dx=Math.max(r.x0-x,0,x-r.x1),dz=Math.max(r.z0-z,0,z-r.z1);
  if(dx>=1.8||dz>=1.8)continue;
  flat=Math.max(flat,1-smooth(0,1.8,Math.hypot(dx,dz)));
 }
 h*=1-flat;
 // Backfilled foundations and approach apron meet the actual shell,
 // not the underside of a floating slab. Keep the pressure chamber floor clear.
 if(!indoors(x,z)&&!inRamp(x,z)){
  let d=99;for(const r of ROOMS)d=Math.min(d,Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.z0-z,0,z-r.z1)));
  if(d<2.2)h=Math.max(h,(FLOOR-.09)*(1-smooth(.18,2.2,d)));
 }

 for(const q of zones)h*=smooth(q.r,q.r+2.5,Math.hypot(x-q.x,z-q.z));
 return h;
}

export function marsEntranceClear(x,z){return (Math.abs(x)<3.8&&z>3.0&&z<15.5)||DOMES.some(d=>Math.abs(x-d.x)<2.25&&z>d.z-d.r-6.2&&z<d.z-d.r+.8);}
