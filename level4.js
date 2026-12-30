import {installRenderBudget,auditInterior,createMoonZones,createThrottledMoonShadows,mergeStaticMeshes} from './render-budget231.js';
import {installWallVideo222} from './wall-video222.js';
import {APOLLO_EXHIBITS} from './exhibits.js?v=1.09';
import {buildHabitatLevel} from './habitat-level231.js';
import {THREE} from './engine.js?v=5.25';
import {createMoonVacuumLighting} from './moon-light213.js';
import {createApolloLemMaterials} from './lem-material219.js';
import {installSharpMoonSun} from './moon-sun219.js';
import {upgradeMoonRocks} from './moon-rocks220.js';
import {upgradeMoonSolar} from './moon-solar222.js';
import {createSolarWindExperiment} from './moon-swc225.js';
import {upgradeMoonStation} from './moon-station214.js';
import {createLunarExteriorReflection} from './lunar-exterior170.js';
import {installLunarFootprints} from './lunar-footprints.js?v=1.53';
import {BASE} from './habitat-base.js?v=1.99';
import {createMoonNarration,createArrivalNarration,touchesMoonSoil} from './moon-audio.js?v=1.53';
export const INSTRUCTIONS='Du bist auf dem Mond! Oben steht jeweils deine nächste Aufgabe. Darunter siehst du, welche Pflichtaufgaben noch fehlen. Folge der Anleitung und erledige eine Aufgabe nach der anderen. Mit M vergrösserst du die Karte, mit der Leertaste springst du. Die Schweizer Flagge und Probe D sind freiwillige Bonusaufgaben. Das Berner Sonnenwindexperiment und der Mondbericht sind Pflichtaufgaben. Videos sind freiwillig.';
export const PLACEHOLDER=false;
export const MOON_HALF=56;
// Apollo 11 press kit: 22 ft 11 in (6.985 m) tall with landing gear.
// Uniform scaling preserves the original GLB's geometry and proportions.
export const LUNAR_MODULE_HEIGHT=22*.3048+11*.0254;
const lander=APOLLO_EXHIBITS.find(m=>m.name==='Apollo-Mondlandefähre');
const secondary=APOLLO_EXHIBITS.filter(m=>m!==lander);
export function buildLevel(engine){
 const level=buildHabitatLevel(engine,{kind:'moon',half:MOON_HALF,
  ground:[{...lander,x:0,z:0,yaw:0,lifeSize:true,fit:'height',size:LUNAR_MODULE_HEIGHT,clearRadius:5.2,collisionCore:[4.6,4.6],kind:'Apollo-Mondlandefähre · Originalgrösse nach Höhe',credit:'Courtesy: NASA · Höhe rund 7 m'}],
  secondary,
  excluded:(x,z)=>z>3.5&&z<14&&Math.abs(x)<4});
 // Only exterior lighting and the original Apollo GLB materials are upgraded.
 const vacuum=createMoonVacuumLighting(engine,level,BASE);
 const shadowTracking=createThrottledMoonShadows(engine,level);
 const lemMaterials=createApolloLemMaterials(engine.renderer,vacuum.map);
 const visibleSun=installSharpMoonSun(level.world,engine.camera,engine.renderer);
 const reflection=createLunarExteriorReflection(level.world);
 reflection.attach(level.base.root,{marked:true});
 reflection.attach(level.departure.root,{marked:true});
 for(const outside of [level.launchPad.root,level.bonusCase.root,level.flag.root,...level.transfers.map(t=>t.root)])reflection.attach(outside);
 for(const u of level.solar.units)reflection.attach(u.turntable?.parent??u.root);
 const rocks214=upgradeMoonRocks(level.world,engine.renderer);
 const solarVisual=upgradeMoonSolar(level,engine.renderer,vacuum.map);
 const station214=upgradeMoonStation(level,engine.renderer,reflection.map);
 const swc=createSolarWindExperiment(engine,level,vacuum.map);level.swc=swc;level.setSolarWind(swc);
 const beforeVideo=new Set(engine.levelRoot.children);
 const apolloVideo=installWallVideo222(engine,{videoSrc:"./assets/apollo.mp4",videoTitle:"APOLLO · MONDLANDUNG",wallX:6.30,wallZ:33.76,screenWidth:3.40,centerY:1.67,baseY:.23});
 const videoRoots=engine.levelRoot.children.filter(o=>!beforeVideo.has(o));
 let budget=null;
 // The queue begins asynchronously: attach to each outdoor original GLB
 // as it is fitted, including the LEM, rocket, solar arrays and astronaut.
 // Rock specimens and their indoor exhibition materials stay unchanged.
 const samples=new Set(level.science);
 for(const ex of level.objects){
  if(!ex.pivot)continue;
  if(samples.has(ex)){
   // Only adjust the ground placement of the actual collectible specimen.
   // The existing pickup, hit proxy, bag and lab transfer remain untouched.
   const previous=ex.onModelLoaded;ex.onModelLoaded=gltf=>{rocks214.seatSample(ex);previous?.(gltf);budget?.invalidate();};
   if(ex.loaded)rocks214.seatSample(ex);continue;
  }
  let inside=false;for(let p=ex.pivot;p;p=p.parent)if(p===level.base.root){inside=true;break;}
  // The indoor consoles and exhibits are placed in the cabin's coordinates
  // even when their parent is world.root.
  if(ex!==level.farewell.entry&&ex.meta?.x>=-BASE.half&&ex.meta?.x<=BASE.half&&ex.meta?.z>=BASE.front&&ex.meta?.z<=BASE.back)inside=true;
  if(inside){const previous=ex.onModelLoaded;ex.onModelLoaded=gltf=>{previous?.(gltf);auditInterior(ex.modelHolder??gltf.scene);budget?.invalidate();};if(ex.loaded)auditInterior(ex.modelHolder??ex.pivot);continue;}
  const target=ex.meta?.name===lander.name&&ex.meta?.file===lander.file?lemMaterials:reflection;
  const attachVisual=gltf=>{if(solarVisual.owns(ex))solarVisual.attach(ex);else target.attach(ex.modelHolder??gltf.scene);};
  const previous=ex.onModelLoaded;ex.onModelLoaded=gltf=>{previous?.(gltf);attachVisual(gltf);budget?.invalidate();};
  if(ex.loaded)attachVisual();
 }
 // Armstrong is heard only on first contact with lunar soil. Preserve the habitat's
 // existing per-frame updates and cleanup; other levels need no changes.
 const narration=createMoonNarration(engine.audio.ctx),arrival=createArrivalNarration(engine.audio.ctx);
 // Preserve all exterior roots and interaction roots. Existing static rack
 // geometry uses room-partitioned InstancedMeshes; batch static cabin trim only.
 auditInterior(level.base.root);auditInterior(level.departure.root);for(const o of videoRoots)auditInterior(o);
 // Merge only direct static cabin trim; never touch registered exhibits,
 // moving leaves, pressure-control groups, floor or exterior.
 mergeStaticMeshes(level.base.root,{min:3,detailsOnly:true,exclude:new Set(level.base.root.children.filter(o=>!o.isMesh||o.userData.lunarExterior||o.userData.zoneCommon||engine.objects.has(o)||o.geometry?.parameters?.height===.32))});
 const zones=createMoonZones(engine,level,BASE,videoRoots);level.renderZones=zones;
 const movingGates=[...level.base.air.doors,...(level.departure?.lock.doors??[])],lastGate=new Float64Array(movingGates.length).fill(-1);
 let lastLightMode=-1,lastFinalAngle=-1;

 budget=installRenderBudget(engine,{sun:level.world.sun,zones,shadowTracker:shadowTracking,level});
 const footprints=installLunarFootprints(engine,level,BASE);level.footprints=footprints;
 const habitatFrame=engine.surfaceFrame,habitatCleanup=engine.levelCleanup;
 engine.surfaceFrame=dt=>{
  habitatFrame?.(dt);station214.update();reflection.update();vacuum.update(engine.camera.position,dt);
  const p=engine.camera.position;
  level.world.regolith?.updateDetail(p.x,p.z,p.y);if(!zones.inside(p))rocks214.update();
  let shadowChanged=false;for(let i=0;i<movingGates.length;i++){const x=movingGates[i].open;if(x!==lastGate[i]){if(lastGate[i]===0||lastGate[i]===1||x===0||x===1)budget.invalidateShadow(true);lastGate[i]=x;shadowChanged=true;}}
  const mode=level.base.eclss?.mode??0,angle=engine.door?.rotation.y??0;if(mode!==lastLightMode){lastLightMode=mode;budget.invalidateShadow(true);}if(angle!==lastFinalAngle){if(lastFinalAngle===0||angle===Math.PI/2)budget.invalidateShadow(true);lastFinalAngle=angle;shadowChanged=true;}
  if(shadowChanged)budget.invalidateShadow();
  solarVisual.update();visibleSun.update();
  const active=engine.state==='playing'||engine.state==='escaping';
  swc.update(dt,active);
  arrival.update(active,active);
  narration.update(active,active&&touchesMoonSoil(p,level.physics.feet,level.world.height(p.x,p.z),BASE.airlock));
 };
 engine.setCleanup(()=>{budget.dispose();shadowTracking.dispose();apolloVideo.dispose();swc.dispose();station214.dispose();solarVisual.dispose();rocks214.dispose();lemMaterials.dispose();visibleSun.dispose();reflection.dispose();vacuum.dispose();footprints.dispose();arrival.dispose();narration.dispose();habitatCleanup?.();});
 return level;
}
