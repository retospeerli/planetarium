import {installRenderBudget,auditInterior,restoreLunarExteriorShadows,createMoonZones,createThrottledMoonShadows} from './render-budget232.js?v=2.37';
import {installWallVideo222} from './wall-video222.js';
import {APOLLO_EXHIBITS} from './exhibits.js?v=1.09';
import {buildHabitatLevel} from './habitat-level232.js?v=2.37';
import {THREE} from './engine.js?v=5.25';
import {createMoonVacuumLighting} from './moon-light213.js';
import {createApolloLemMaterials} from './lem-material219.js';
import {installSharpMoonSun} from './moon-sun236.js';
import {upgradeMoonRocks} from './moon-rocks232.js?v=2.37';
import {upgradeMoonSolar} from './moon-solar222.js';
import {createSolarWindExperiment} from './moon-swc225.js';
import {upgradeMoonStation} from './moon-station214.js';
import {createLunarExteriorReflection} from './lunar-exterior170.js';
import {installLunarFootprints} from './lunar-footprints.js?v=1.53';
import {BASE} from './habitat-base232.js?v=2.37';
import {createMoonNarration,createArrivalNarration,touchesMoonSoil,MOON_AUDIO} from './moon-audio.js?v=1.53';
import {captureTextureLoads,muteMoonStartup,watchModel,startMoonAudio,awaitMoonAssets} from './moon-startup236.js';
export const INSTRUCTIONS='Du bist auf dem Mond! Oben steht jeweils deine nächste Aufgabe. Darunter siehst du, welche Pflichtaufgaben noch fehlen. Folge der Anleitung und erledige eine Aufgabe nach der anderen. Mit M vergrösserst du die Karte, mit der Leertaste springst du. Die Schweizer Flagge und Probe D sind freiwillige Bonusaufgaben. Das Berner Sonnenwindexperiment und der Mondbericht sind Pflichtaufgaben. Videos sind freiwillig.';
export const PLACEHOLDER=false;
export const MOON_HALF=56;
// Apollo 11 press kit: 22 ft 11 in (6.985 m) tall with landing gear.
// Uniform scaling preserves the original GLB's geometry and proportions.
export const LUNAR_MODULE_HEIGHT=22*.3048+11*.0254;
const lander=APOLLO_EXHIBITS.find(m=>m.name==='Apollo-Mondlandefähre');
const secondary=APOLLO_EXHIBITS.filter(m=>m!==lander);
export function buildLevel(engine,{onProgress=()=>{}}={}){
 const audioGate=muteMoonStartup(engine.audio);let disposed=false,started=false,ready=false;
 const textureManager=new THREE.LoadingManager(),recordings=startMoonAudio(engine.audio.ctx,[MOON_AUDIO.armstrong,MOON_AUDIO.eagle]);let textureLoads;
 try{textureLoads=captureTextureLoads(textureManager,()=>buildHabitatLevel(engine,{textureManager,kind:'moon',half:MOON_HALF,
  ground:[{...lander,x:0,z:0,yaw:0,lifeSize:true,fit:'height',size:LUNAR_MODULE_HEIGHT,clearRadius:5.2,collisionCore:[4.6,4.6],kind:'Apollo-Mondlandefähre · Originalgrösse nach Höhe',credit:'Courtesy: NASA · Höhe rund 7 m'}],
  secondary,
  excluded:(x,z)=>z>3.5&&z<14&&Math.abs(x)<4}));}
 catch(error){recordings.dispose();audioGate.release();throw error;}
 const level=textureLoads.value;
 const baseCleanup=engine.levelCleanup;
 engine.setCleanup(()=>{disposed=true;textureLoads.dispose();recordings.dispose();try{baseCleanup?.();}finally{audioGate.release();}});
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
   const previous=ex.onModelLoaded;ex.onModelLoaded=gltf=>{rocks214.seatSample(ex);previous?.(gltf);auditInterior(ex.pivot);budget?.invalidate();};
   if(ex.loaded)rocks214.seatSample(ex);continue;
  }
  let inside=false;for(let p=ex.pivot;p;p=p.parent)if(p===level.base.root){inside=true;break;}
  // The indoor consoles and exhibits are placed in the cabin's coordinates
  // even when their parent is world.root.
  if(ex!==level.farewell.entry&&ex.meta?.x>=-BASE.half&&ex.meta?.x<=BASE.half&&ex.meta?.z>=BASE.front&&ex.meta?.z<=BASE.back)inside=true;
  if(inside){const previous=ex.onModelLoaded;ex.onModelLoaded=gltf=>{previous?.(gltf);auditInterior(ex.modelHolder??gltf.scene);budget?.invalidate();};if(ex.loaded)auditInterior(ex.modelHolder??ex.pivot);continue;}
  const target=ex.meta?.name===lander.name&&ex.meta?.file===lander.file?lemMaterials:reflection;
  const attachVisual=gltf=>{if(solarVisual.owns(ex))solarVisual.attach(ex);else target.attach(ex.modelHolder??gltf.scene);};
  const previous=ex.onModelLoaded;ex.onModelLoaded=gltf=>{previous?.(gltf);attachVisual(gltf);auditInterior(ex.pivot,{vehicle:ex.meta?.name===lander.name||ex.meta?.name==='Langer Marsch 5'});budget?.invalidate();};
  if(ex.loaded)attachVisual();
 }
 // Armstrong is heard only on first contact with lunar soil. Preserve the habitat's
 // existing per-frame updates and cleanup; other levels need no changes.
 const narration=createMoonNarration(engine.audio.ctx,{load:recordings.load}),arrival=createArrivalNarration(engine.audio.ctx,{load:recordings.load});
 // Preserve all exterior roots and interaction roots. Existing static rack
 // geometry uses room-partitioned InstancedMeshes; batch static cabin trim only.
 auditInterior(level.world.root,{terrain:level.world.terrain});for(const o of videoRoots)auditInterior(o);for(const e of level.objects)if(e.meta?.name===lander.name||e.meta?.name==='Langer Marsch 5')auditInterior(e.pivot,{vehicle:true});
 const originalRayMask=engine.ray.layers.mask;
 const zones=createMoonZones(engine,level,BASE,videoRoots);level.renderZones=zones;
 budget=installRenderBudget(engine,{sun:level.world.sun,zones,shadowTracker:shadowTracking,level,outsideLights:[vacuum.bounce,vacuum.floor],originalRayMask});
 const footprints=installLunarFootprints(engine,level,BASE);level.footprints=footprints;
 const habitatFrame=engine.surfaceFrame,habitatCleanup=baseCleanup;
 // The lighting module only uses this point to classify inside/outside.
 // Begin its existing exposure/bounce transition while the real camera is
 // still in the airlock. Keep the camera, movement and pressure unchanged.
 const prewarmLightPoint=new THREE.Vector3(0,BASE.floor+1.7,BASE.airlock-.65);
 engine.surfaceFrame=dt=>{
  if(!started)return;
  habitatFrame?.(dt);station214.update();reflection.update();
  const p=engine.camera.position,zone=zones.zone(p);
  vacuum.update(zone==='airlock'?prewarmLightPoint:p,dt);
  level.world.regolith?.updateDetail(p.x,p.z,p.y);if(zone!=='inside')rocks214.update();
  solarVisual.update();visibleSun.update();
  const active=engine.state==='playing'||engine.state==='escaping';
  swc.update(dt,active);
  arrival.update(active,active);
  narration.update(active,active&&touchesMoonSoil(p,level.physics.feet,level.world.height(p.x,p.z),BASE.airlock));
 };
 engine.setCleanup(()=>{disposed=true;textureLoads.dispose();recordings.dispose();budget.dispose();shadowTracking.dispose();apolloVideo.dispose();swc.dispose();station214.dispose();solarVisual.dispose();rocks214.dispose();lemMaterials.dispose();visibleSun.dispose();reflection.dispose();vacuum.dispose();footprints.dispose();arrival.dispose();narration.dispose();try{habitatCleanup?.();}finally{audioGate.release();}});
 // Both independent GLB queues must finish, including Hammer and Feder.
 const modelJobs=level.objects.map(watchModel),pairJobs=(level.fall?.pair?.entries??[]).map(watchModel);
 const cancelled=()=>disposed;
 const queues=[level.loading.settled.then(()=>{for(const job of modelJobs)job.finish(disposed);}),level.fall?.pair?.loading?.settled.then(()=>{for(const job of pairJobs)job.finish(disposed);})??Promise.resolve()];
 const jobs=[...modelJobs,...pairJobs,...textureLoads.jobs,...recordings.jobs,{label:'Mond-Regolith-Atlas',promise:level.world.regolith?.ready??Promise.resolve()},{label:'Sonnenoptik',promise:visibleSun.ready??Promise.resolve()}];
 level.ready=(async()=>{
  if(!await awaitMoonAssets(jobs,queues,onProgress,cancelled))return false;
  if(disposed)return false;
  // Initialise existing idle visuals while the audio gate is still closed.
  level.fall?.update(0,false);
  visibleSun.update();zones.collectLateLandmarks();
  rocks214.update();
  restoreLunarExteriorShadows(level,zones);
  if(!await budget.prewarmStartup(onProgress)||disposed)return false;
  ready=true;onProgress(100,'Mondbasis bereit · Mission kann beginnen');
  return true;
 })();
 level.ready.catch(()=>{});
 level.releaseStartup=()=>{
  if(disposed||!ready||!budget.releaseStartup())return false;
  if(!started){started=true;audioGate.release();}
  return true;
 };
 return level;
}
