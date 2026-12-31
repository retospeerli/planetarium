import {createMarsHeightProfile,createTerrainWalkability} from './mars-terrain239.js';
import {instancePlantModel} from './mars-plants238.js';
import {marsSoilType} from './mars-geology.js?v=1.67';
import {createMarsLightBudget,createMarsColliderIndex,createMarsHoverBudget} from './mars-performance.js?v=1.67';
import {createMarsSound} from './mars-sound.js?v=1.77';
import {CABIN,atmosphereRows,createMarsAtmosphere} from './mars-atmosphere.js?v=1.46';
import {buildCobot} from './mars-cobot204.js';
import {openProgram} from './mars-editor204.js';
import {createMarsHardwareFinish} from './mars-hardware204.js';
import {THREE,EYE} from './engine.js?v=5.25';
import {createMastAnimation,MAST_END} from './perseverance-mast.js?v=1.43';
import {MARS_EXHIBITS} from './exhibits.js?v=1.09';
import {surfaceRoom,wheelTracks,createSiteFalloff} from './mars-surface239.js';
import {installMarsFootprints} from './mars-footprints.js?v=1.67';
import {installMarsPhysics} from './mars-physics238.js';
import {createCobotSamples} from './cobot-audio199.js';
import {preloadMarsModels} from './mars-preload238.js';
import {nearestTask} from './task-guidance.js?v=1.29';
import {shuffledOptions} from './solar-mission.js?v=1.33';
import {MARS_HALF,FLOOR,CEILING,MARS_WORKBENCH,ROVER_LAYOUT,ROCKS,FACTS,SOLAR_SITES,DOMES,LAUNCH,LANDER,ROOMS,LOCK,indoors,inLock,inRamp,RADIO_SITE,MARS_PALETTE,ENERGY_ITEMS,SOJOURNER_RETURN,marsEntranceClear} from './mars-layout.js?v=1.67';
import {createMarsKit,V,PI} from './mars-render.js?v=1.77';
import {buildMarsHabitat} from './mars-habitat239.js';
import {buildGreenhouses,buildMarsSolar,buildMarsLaunch} from './mars-field238.js';
import {createMarsExpedition,STAGE} from './mars-mission.js?v=1.62';
import {createMarsWeather} from './mars-weather.js?v=1.68';
import {cartography} from './mars-map.js?v=1.62';
import {buildRadioStation} from './mars-radio.js?v=1.62';
export {MARS_HALF,ROVER_LAYOUT};
export const INSTRUCTIONS='Ziehe den Raumanzug in der Schleuse an und gehe zu den Treibhäusern. M öffnet die Geländekarte. Beachte die Funkmeldungen und erledige die Aussenmissionen. Leertaste: Mars-Sprung.';
export const PLACEHOLDER=false;
const PLANT_FILES={
 indoor:'./assets/models/mars-base/indoor_plant.glb',
 rhyzome:'./assets/models/mars-base/rhyzome_plant.glb',
 lupine:'./assets/models/mars-base/lupine_plant.glb',
 potato:'./assets/models/mars-base/potato_plants_collection.glb',
 corn:'./assets/models/mars-base/maize_corn_plant.glb',
 tomato:'./assets/models/mars-base/tomato_plant.glb',
 potted:'./assets/models/mars-base/potted_plant.glb',
 pottedset:'./assets/models/mars-base/optimized_potted_plants.glb'
};
const MARS_MAPS=['./assets/surface/mars-rock161.webp','./assets/surface/mars-surface158-normal.webp','./assets/surface/mars-surface158-rough.webp'];
function createHud(){
 const el=document.createElement('aside');el.setAttribute('role','status');el.style.cssText='position:fixed;z-index:12;right:18px;bottom:22px;width:min(350px,calc(100vw - 36px));pointer-events:none;background:rgba(17,27,30,.94);color:#e6efec;border:1px solid #708887;border-radius:7px;padding:12px 15px;font:14px/1.45 system-ui;display:none';const title=document.createElement('strong'),body=document.createElement('div');title.style.color='#c2e9e6';el.append(title,body);document.body.append(el);let t=0;
 return {show(a,b){title.textContent=a;body.textContent=b;el.style.display='block';t=9;},update(dt){t-=dt;if(t<0)el.style.display='none';},dispose(){el.remove();}};
}
// Real GLB scan: preserve the central rock, bury the outer skirt and lower
// perimeter vertices smoothly into the adjacent terrain, avoiding a floating
// photogrammetry square. Only the duplicate scene-instance geometry is edited.
function seatScan(ex,world){
 const holder=ex.modelHolder;holder.updateWorldMatrix(true,true);
 const bound=new THREE.Box3().setFromObject(holder),s=bound.getSize(V()),center=bound.getCenter(V());
 ex.pivot.position.y-=s.y*.15;holder.updateWorldMatrix(true,true);
 const oldGeometry=new Set();holder.traverse(o=>{
  if(!o.isMesh)return;oldGeometry.add(o.geometry);const g=o.geometry.clone(),a=g.attributes.position,mat=o.matrixWorld,inv=mat.clone().invert(),p=V();
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(mat);const t=Math.max(Math.abs(p.x-center.x)/(s.x*.5),Math.abs(p.z-center.z)/(s.z*.5));const f=THREE.MathUtils.smoothstep(t,.73,.99);if(f>0){p.y=THREE.MathUtils.lerp(p.y,world.height(p.x,p.z)-.013,f);p.applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z);}}
  a.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;
 });oldGeometry.forEach(g=>g.dispose());
}
export function buildLevel(engine,{onProgress=()=>{}}={}){
 let disposed=false;
 const mission=createMarsExpedition(),hud=createHud(),notice=(a,b)=>hud.show(a,b),objects=[],deferredRovers=[],samples=new Set();
 const sites=[{...SOJOURNER_RETURN,r:2.2},...ROVER_LAYOUT.map(m=>({x:m.x,z:m.z,r:m.clearRadius})),...ROCKS.map(m=>({x:m.x,z:m.z,r:m.terrainScan?2.2:1.1})),...SOLAR_SITES.map(m=>({...m,r:5.4})),RADIO_SITE,{x:RADIO_SITE.x+13,z:RADIO_SITE.z+3,r:7.8},...DOMES.flatMap(m=>[{...m,r:m.r+1.2},{x:m.x,z:m.z-m.r-1.8,r:3.5}]),{...LAUNCH,r:16},{x:LAUNCH.x,z:LAUNCH.z+13,r:5},{...LANDER,r:12}];
 // Preserve true wheel contact and a level strip for the tracks without
 // bulldozing the rest of the Martian terrain.
 for(const m of ROVER_LAYOUT){if(!m.track)continue;const a=m.yaw??0;for(let i=1;i<m.track.length+3;i+=2.2)sites.push({x:m.x-Math.sin(a)*i,z:m.z-Math.cos(a)*i,r:2.7});}
 const siteMask=createSiteFalloff(sites,2);
 const world=surfaceRoom(engine,{kind:'mars',half:MARS_HALF,zones:sites,habitat:true,excluded:(x,z)=>marsEntranceClear(x,z)||indoors(x,z)||inRamp(x,z)||z>13&&z<38&&Math.abs(x)<18,terrainOptions:{height:createMarsHeightProfile(siteMask,sites),maps:MARS_MAPS,tile:7.8,segments:256,broadMars:true,fogColor:0xc1ab8f,fogDensity:.012,palette:MARS_PALETTE,hemiIntensity:1.15}});
 // The Mars atlas already shades exposed strata in world space. Skip the
 // obsolete per-vertex legacy tint pass on level entry.
 engine.portalParts.forEach(({object})=>object.visible=false);engine.interactionReach=2.40;engine.exitInstruction='Gehe im Raumanzug zur Startrampe, fahre mit dem Aufzug zur Einstiegsebene.';engine.setTask(null,'');
 const kit=createMarsKit(engine,world),hardwareFinish=createMarsHardwareFinish();
 function makeModel(meta,{parent=world.root,position=V(meta.x,world.height(meta.x,meta.z),meta.z),onClick,onLoaded,solid=false,interactive=true}={}){
  const pivot=new THREE.Group();pivot.name=meta.name;pivot.userData.noMarsWeathering=!!meta.noWeathering;pivot.position.copy(position);pivot.rotation.y=meta.yaw??0;parent.add(pivot);
  const ex={meta:{...meta,groundModel:true,height:0},pivot,loaded:false,status:{message:'Modell wird geladen …',failed:false,refresh(t,err=false){this.message=t;this.failed=err;if(err)notice(meta.name,t);}}};
  if(interactive)engine.register(pivot,{solid:false,interactive:true,hoverHint:'',allowAfterComplete:true,silentClick:true,onClick(){engine.audio.play('click');if(ex.loaded)onClick?.(ex);else notice(meta.name,ex.status.message);}});
  ex.onModelLoaded=gltf=>{
   if(meta.hardwareWeathering)hardwareFinish.group(ex.modelHolder);
   else if(!meta.noWeathering&&!indoors(meta.x,meta.z)&&!meta.name.startsWith('Biokultur')&&!ROCKS.some(r=>r.name===meta.name))kit.exterior.group(ex.modelHolder,'selective');
   if(meta.terrainScan)seatScan(ex,world);else if(meta.embedGround)ex.pivot.position.y-=meta.embedGround;
   onLoaded?.(ex,gltf);if(meta.hardwareWeathering)hardwareFinish.group(ex.modelHolder);pivot.updateWorldMatrix(true,true);
   const bounds=new THREE.Box3().setFromObject(ex.modelHolder);
   if(interactive){const s=bounds.getSize(V()),center=bounds.getCenter(V()),proxy=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.08,s.x),Math.max(.08,s.y),Math.max(.08,s.z)),new THREE.MeshBasicMaterial({visible:false}));proxy.position.copy(pivot.worldToLocal(center));proxy.rotation.y=-(meta.yaw??0);proxy.name='Modell-Treffvolumen';pivot.add(proxy);ex.proxy=proxy;}
   if(solid){ex.collider=bounds;if(!ex.deferred||mission.field||mission.phase===STAGE.RETURN)engine.furniture.push(bounds);}
  };
  return ex;
 }
 const base=buildMarsHabitat(engine,world,kit,notice,objects,makeModel);
 const solar=buildMarsSolar(engine,world,kit,mission,notice,()=>base.worn,()=>mission.field);
 const launch=buildMarsLaunch(engine,world,kit,notice,()=>base.worn,()=>mission.complete,()=>mission.solar.every(Boolean));
 const greenhouses=buildGreenhouses(engine,world,kit,mission,notice,()=>base.worn);
 const plants=[...base.plantSites,...greenhouses.plantSites];
 // Load each GLB once; normalise the actual variants and batch static
 // primitives by material/attribute format without cloning scene graphs.
 for(const [model,file] of Object.entries(PLANT_FILES)){
  const targets=plants.filter(x=>x.model===model),first=targets[0];if(!first)continue;
  const ex=makeModel({name:'Biokultur · '+model,file,x:first.position.x,z:first.position.z,size:1,lifeSize:true,fit:'height',yaw:0},{
   position:first.position,interactive:false,onLoaded(ex){instancePlantModel(ex,model,targets,world.root);}
  });objects.push(ex);
 }
 // Antenna's original fixed base, azimuth assembly and dish remain separate.
 const radio=buildRadioStation(engine,world,kit,mission,notice,()=>base.worn);
 const antenna=makeModel({name:'Parabolantenne · Erde–Mars',hardwareWeathering:true,file:RADIO_SITE.file,x:RADIO_SITE.x,z:RADIO_SITE.z,lifeSize:true,fit:'height',size:RADIO_SITE.height,yaw:RADIO_SITE.yaw},{interactive:false,onLoaded(ex){radio.attach(ex);}});
 objects.push(antenna);
 // Genuine rover repair bench inside the narrow equipment bay.
 const station=MARS_WORKBENCH,bench=kit.table(base.root,station.width,station.depth,station.x,FLOOR,station.z);
 bench.name='Rover-Werkbank · Rückwand';
 const tray=kit.group(bench,0,.91,0);kit.slab(tray,1.14,.045,.78,kit.mat.dark,0,.025,0,.035);
 bench.updateWorldMatrix(true,true);
 const dock=bench.localToWorld(V(0,station.dockY,0)),status=kit.screen(bench,.73,.40,-1.00,1.28,.62,'ROVER · SERVICE',['SOJOURNER']);
 status.root.rotation.y=PI;
 // A real support bracket links the rear-facing screen casing to the
 // toolboard; it remains outside the rover/robot sweep.
 kit.rod(bench,V(-1.00,1.28,.66),V(-1.00,1.28,station.boardZ-station.z-.05),.032,kit.mat.steel);
 kit.b(bench,.16,.16,.028,kit.mat.edge,-1.00,1.28,station.boardZ-station.z-.06);
 const lampMat=kit.M(0x874b29,{emissive:0x6b2608,emissiveIntensity:.7});kit.cyl(bench,.035,.036,lampMat,.71,.95,-.24);
 const cobot=buildCobot(kit,bench,status);
 const returnMark=kit.mesh(world.root,new THREE.RingGeometry(.82,1.0,64),new THREE.MeshBasicMaterial({color:0x3da9ff,transparent:true,opacity:.82,side:THREE.DoubleSide}),SOJOURNER_RETURN.x,world.height(SOJOURNER_RETURN.x,SOJOURNER_RETURN.z)+.035,SOJOURNER_RETURN.z);returnMark.rotation.x=-PI/2;returnMark.visible=false;returnMark.raycast=()=>{};
 let sojournerEx=null,carryStart=null,carryTime=0,dropStart=null,dropTime=0,groundDrop=null,programClose=null,lastProgram={};
 function restoreCollider(ex){if(ex.proxy?.userData.savedRaycast)ex.proxy.raycast=ex.proxy.userData.savedRaycast;ex.pivot.updateWorldMatrix(true,true);ex.collider=new THREE.Box3().setFromObject(ex.modelHolder);engine.furniture.push(ex.collider);collisionIndex?.invalidate();}
 function openRepair(){if(programClose)return;sound.typing();programClose=openProgram(engine,lastProgram,program=>{
   lastProgram=program;if(mission.sojourner!=='bench')return;const ok=cobot.start(program,sojournerEx.modelHolder,()=>{mission.finishRepair();lampMat.color.setHex(0x46b783);lampMat.emissive.setHex(0x4bcf83);lampMat.emissiveIntensity=1.2;status.set('ROVER · SERVICE',['REPARATUR OK','STROMVERSORGUNG OK']);notice('Sojourner','Wieder einsatzbereit. Bringe ihn zurück zum blauen Ablageort auf der Karte.');});if(ok)mission.startRepair();else notice('Cobot','Sicherheitsabstand nicht gewährleistet. Der Rover muss korrekt in der Ablage liegen.');
  },program=>{lastProgram=program;programClose=null;});}
 function releaseRover(){
  if(mission.sojourner!=='carried'||!sojournerEx?.loaded)return false;
  const p=engine.camera.position,dir=engine.camera.getWorldDirection(V());dir.y=0;if(dir.lengthSq()<.001)dir.set(-Math.sin(engine.yaw),0,-Math.cos(engine.yaw));dir.normalize();
  const target=p.clone().addScaledVector(dir,1.02);const h=base.floorAt(target.x,target.z);target.y=launch.floorAt(target.x,target.z,greenhouses.floorAt(target.x,target.z,radio.floorAt(target.x,target.z,h)));
  const box=new THREE.Box3().setFromCenterAndSize(target.clone().add(V(0,.25,0)),V(.58,.48,.65));
  if(Math.hypot(target.x,target.z)>MARS_HALF-.55||base.blocked(target.x,target.z,target.y)||radio.blocked(target.x,target.z,target.y)||launch.blocked(target.x,target.z,target.y)||greenhouses.blocked(target.x,target.z,target.y)||engine.furniture.some(b=>b.intersectsBox(box))){notice('Sojourner','Hier ist kein freier Boden. Drehe dich zum Absetzen zu einer freien Fläche.');return true;}
  if(!mission.release(target))return true;groundDrop={from:sojournerEx.pivot.position.clone(),to:target,t:0};notice('Sojourner',mission.sojourner==='returned'?'Reparierter Rover am vorgesehenen Einsatzort abgelegt.':'Rover abgesetzt. Klicke ihn zum erneuten Aufnehmen an.');return true;
 }
 engine.levelInput=e=>{if(e.button===2&&mission.sojourner==='carried')return releaseRover();return false;};
 const serviceClick=()=>{
  if(!base.inCabin()||base.worn)return;
  if(mission.sojourner==='carried'&&mission.deposit(true)){
   dropStart=sojournerEx.pivot.position.clone();dropTime=0;notice('Sojourner','Rover auf der Werkbank absetzen. Öffne danach das Cobot-Programm am Bildschirm.');
  }else if(mission.sojourner==='bench'&&dropTime>=.55){openRepair();}
  else if(mission.sojourner==='repaired')takeRover(sojournerEx);
  else if(mission.sojourner==='ground')notice('Werkbank','Bringe Sojourner aus dem Gelände hierher.');
 };
 engine.register(bench,{interactive:true,solid:false,hoverHint:'Rover-Werkbank',onClick:serviceClick});
 function takeRover(ex){
  if(!mission.recover())return false;carryStart=ex.pivot.position.clone();carryTime=0;
  const i=engine.furniture.indexOf(ex.collider);if(i>=0)engine.furniture.splice(i,1);ex.collider=null;collisionIndex.invalidate();
  if(ex.proxy){if(!ex.proxy.userData.savedRaycast)ex.proxy.userData.savedRaycast=ex.proxy.raycast;ex.proxy.raycast=()=>{};}
  notice('Sojourner',mission.repaired?'Rover aufgenommen. Bringe ihn zum blauen Ablageort im Freien. Rechtsklick zum Absetzen.':'Rover aufgenommen. Rechtsklick: ablegen. Bringe ihn zur Werkbank.');return true;
 }
 let mastEx=null;
 for(const layout of ROVER_LAYOUT){
  const original=MARS_EXHIBITS.find(m=>m.name===layout.name)??layout,meta={...original,...layout,lifeSize:true,yaw:layout.yaw??0};
  const ex=makeModel(meta,{solid:true,onClick(ex){
   if(layout.name==='Sojourner'&&groundDrop)return;
   if(layout.name==='Sojourner'&&mission.sojourner!=='ground'){if(mission.sojourner==='returned')notice('Sojourner','Wieder im Einsatz.');else if(mission.sojourner!=='carried')serviceClick();return;}
   if(!base.worn&&!(layout.name==='Sojourner'&&base.inCabin()))return;
   if(!mission.field){notice(layout.name,'Die Feldmissionen beginnen nach dem Sandsturm.');return;}
   mission.visit(layout.name);ex.animation?.toggle();
   if(layout.name==='Sojourner'&&takeRover(ex))return;
   notice(layout.name,FACTS[layout.name]);
  },onLoaded(ex,gltf){if(layout.track)ex.showTracks=()=>wheelTracks(world,ex,layout.track);if(ex.meta.name!=='Perseverance')return;try{ex.animation=createMastAnimation(THREE,gltf,()=>{});}catch(error){console.error('Perseverance · Mastanimation',error);notice('Perseverance','Mastanimation nicht verfügbar: '+error.message);}}});
  if(layout.name==='Sojourner')sojournerEx=ex;if(layout.name==='Perseverance')mastEx=ex;
  ex.deferred=true;ex.pivot.visible=false;deferredRovers.push(ex);objects.push(ex);
 }
 let cobotMoving=false,cobotSpeed=0,cobotAxes=[];
 function updateSojourner(dt){
  cobotMoving=false;cobotSpeed=0;cobotAxes=[];
  if(!sojournerEx?.loaded||!sojournerEx.shown)return;const rover=sojournerEx.pivot;
  if(groundDrop){groundDrop.t+=dt;rover.position.copy(groundDrop.from).lerp(groundDrop.to,THREE.MathUtils.smoothstep(groundDrop.t,0,.55));if(groundDrop.t>=.55){sound.contact('drop');groundDrop=null;restoreCollider(sojournerEx);mission.roverPosition={x:rover.position.x,z:rover.position.z};}return;}
  if(programClose&&!engine.dialogOpen)programClose=null;
  if(mission.sojourner==='carried'){
   carryTime+=dt;const f=engine.camera.getWorldDirection(V()),held=engine.camera.position.clone().addScaledVector(f,.95).add(V(0,-.42,0));held.y=Math.max(held.y,base.floorAt(held.x,held.z)+.18);
   rover.position.copy(carryTime<.55?carryStart.clone().lerp(held,THREE.MathUtils.smoothstep(carryTime,0,.55)):held);rover.rotation.y=engine.yaw;
  }
  if(['bench','repaired'].includes(mission.sojourner)&&dropStart){
   dropTime=Math.min(.55,dropTime+dt);rover.position.copy(dropStart).lerp(dock,THREE.MathUtils.smoothstep(dropTime,0,.55));rover.rotation.y=PI;
   if(dropTime>=.55){sound.contact('drop');dropStart=null;if(sojournerEx.proxy?.userData.savedRaycast)sojournerEx.proxy.raycast=sojournerEx.proxy.userData.savedRaycast;}
  }
  if(mission.sojourner==='repairing'){const before=(cobot.actuatorPose??cobot.angles??[]).slice();cobot.update(dt);const change=(cobot.actuatorPose??cobot.angles??[]).map((a,i)=>Math.abs(a-(before[i]??a)));cobotAxes=change.map(a=>a/Math.max(.001,dt));cobotSpeed=Math.max(0,...change)/Math.max(.001,dt);cobotMoving=change.some(a=>a>1e-5);lampMat.emissiveIntensity=1.0+.6*Math.sin(performance.now()/100);}
  else if(mission.sojourner!=='repaired')status.set('ROVER · SERVICE',[mission.sojourner==='bench'?'COBOT PROGRAMMIEREN':'SOJOURNER','SERVICEBEREITSCHAFT']);

 }
 // Preserve the Mars globe. The nonmission asteroid and moon exhibits
 // are intentionally no longer loaded in this level.
 for(const rock of ROCKS){
  const ex=makeModel({...rock,lifeSize:true,fit:'horizontal',embedGround:rock.terrainScan?0:.032},{solid:true,onClick(ex){
   if(rock.fixed||ex.state==='lab'){notice(rock.name,rock.info);return;}
   if(!base.worn||ex.state==='bag')return;ex.state='bag';ex.pivot.visible=false;samples.add(ex);
   const i=engine.furniture.indexOf(ex.collider);if(i>=0)engine.furniture.splice(i,1);collisionIndex.invalidate();
   notice(rock.name,rock.info+' · In versiegelter Probentasche: '+samples.size);
  }});ex.state='ground';objects.push(ex);
 }
 engine.register(base.sampleTray,{interactive:true,solid:false,hoverHint:'Probenbehälter',onClick(){
  if(!samples.size){notice('Probenbehälter','Hier können die optional gesammelten Gesteine abgelegt werden.');return;}
  let i=0;for(const ex of samples){ex.pivot.position.copy(base.sampleTray.localToWorld(V(-.22+i*.44,.09,0)));ex.pivot.scale.setScalar(.28/ex.meta.size);ex.pivot.rotation.y=0;ex.pivot.visible=true;ex.state='lab';i++;}samples.clear();notice('Biolabor','Die Gesteinsproben befinden sich im geschlossenen Probenbehälter.');
 }});
 objects.push(makeModel({name:'Habitat-Landemodul',hardwareWeathering:true,file:'./assets/models/mars-base/habitat_lander_pod.glb',x:LANDER.x,z:LANDER.z,lifeSize:true,fit:'height',size:10.08,yaw:.20},{solid:true,onClick(){notice('Habitat-Landemodul','Fiktives Landemodul für eine bemannte Marsmission.');}}));
 objects.push(makeModel({name:'Falcon Heavy',noWeathering:true,file:'./assets/models/mars-base/spacex_falcon_heavy.glb',x:LAUNCH.x,z:LAUNCH.z,lifeSize:true,fit:'height',size:LAUNCH.height},{position:launch.rocketPosition,solid:true,onClick(){notice('Falcon Heavy','Dieses hochgeladene Modell zeigt die Falcon Heavy (70 m), nicht die Falcon 9. Eine startbereite Falcon Heavy auf dem Mars ist hier ein fiktives Szenario.');}}));
 // Outdoor material instances receive the atmospheric fog. Interior finishes
 // are shared by the kit; clone only exterior instances to keep cabins clear.
 // Weather & atmospheric attenuation on exterior infrastructure, not cabin furniture.
 for(const node of world.root.children){
  if(node===base.root||node===world.terrain||node.name==='Planetarischer Himmel'||node.isInstancedMesh||node.isLight)continue;
  kit.exterior.group(node);
 }
 const weather=createMarsWeather(engine,world,mission,base);
 // The reviewed data, not a generic question, unlocks the launch hatch.
 const terminal=base.pc.root;
 function reviewPC(){
  sound.typing();
  if(!mission.fieldReady){notice('Missionsauswertung','Die Felddaten fehlen noch: Rover, Kameramast, Sojourner-Reparatur, Solarstationen, Bewässerung und Funkverbindung.');return;}
  engine.requestQuiz({title:'Energieversorgung auf dem Mars',items:shuffledOptions(ENERGY_ITEMS),source:terminal,completed:mission.complete?{ok:true,message:'Missionsauswertung abgeschlossen.'}:null,check:answers=>mission.review(answers)?{ok:true,message:'Auswertung abgeschlossen. Die Startkontrolle an der Startrampe ist freigegeben.'}:{ok:false,message:'Überprüfe deine Antworten und die Rover-Felddaten.'}});
 }
 engine.register(terminal,{interactive:true,solid:false,hoverHint:'Missionsauswertung',onClick:reviewPC});
 engine.register(base.pc.keyboard,{interactive:true,solid:false,hoverHint:'Missions-PC · Tastatur',onClick:reviewPC});
 engine.register(base.command.keyboard,{interactive:true,solid:false,hoverHint:'Telemetrie · Tastatur',onClick(){sound.typing();}});
 
 // The cockpit chair remains usable as a visual seat but leaves a clear
 // passage; the pressure lock uses its own floor/ceiling and gate collider.
 engine.camera.position.set(0,FLOOR+EYE,19.0);engine.yaw=0;engine.pitch=-.025;engine.applyView();
 const exposedFloor=(x,z)=>{const h=launch.floorAt(x,z,greenhouses.floorAt(x,z,radio.floorAt(x,z,base.floorAt(x,z)))),d=Math.hypot(x-LAUNCH.x,z-LAUNCH.z);return d<LAUNCH.r+.7?Math.max(h,world.height(LAUNCH.x,LAUNCH.z)+.24*(1-THREE.MathUtils.smoothstep(d,LAUNCH.r,LAUNCH.r+.7))):h;};
 const collisionIndex=createMarsColliderIndex(engine.furniture);
 const lights=createMarsLightBudget(world.root,engine.camera);
 const restoreHover=createMarsHoverBudget(engine);
 const walkTerrain=createTerrainWalkability(world.height);
 const terrainWalkable=(x,z,fromX,fromZ,feet,radius)=>{
  if(indoors(x,z)||inRamp(x,z)||greenhouses.zone(x,z))return true;
  const h=world.height(x,z),floor=exposedFloor(x,z);
  if(floor>h+.035&&feet>=floor-.36)return true;
  return walkTerrain(x,z,fromX,fromZ,radius);
 };
 const physics=installMarsPhysics(engine,world,{...base,departure:true,collisionCandidates:(x,z,r)=>collisionIndex.query(x,z,r),blocked(x,z,y){return base.blocked(x,z,y)||launch.blocked(x,z,y)||radio.blocked(x,z,y)||greenhouses.blocked(x,z,y);},floorAt:exposedFloor,ceilingAt(x,z,y){return Math.min(indoors(x,z)&&y<FLOOR+CEILING-.07?base.ceilingAt(x,z):Infinity,...greenhouses.access.map(a=>a.ceilingAt?.(x,z,y)??Infinity));}},{gravity:3.72,half:MARS_HALF,terrainWalkable});
 const cobotAudio=createCobotSamples(engine);let missionSeconds=0;
 const sound=createMarsSound(engine,{
  pressure(){const p=engine.camera.position;return base.lockNow()?base.air.pressure:base.inCabin()?1:(greenhouses.zone(p.x,p.z)?.pressure??0);},
  grounded:()=>!engine.surfaceAirborne?.(),
  surface(){const p=engine.camera.position,x=p.x,z=p.z;
   // The exterior regolith cap is soil, even though it is a raised
   // walkable collider. The pressure shell and real metal accessways stay metal.
   const soil=base.soil.soilAt(x,z),feet=p.y-EYE;
   if(!base.inCabin()&&!base.lockNow()&&((soil&&feet>=soil.top-.36&&soil.top>world.height(x,z)-.01)||indoors(x,z)))return world.rockAt(x,z,.12)?'stone':marsSoilType(x,z);
   if(base.inCabin()||base.lockNow()||inRamp(x,z)||greenhouses.zone(x,z)||DOMES.some(d=>Math.abs(x-d.x)<1.0&&z>=d.z-d.r-3.9&&z<=d.z-d.r-2.8)||exposedFloor(x,z)>world.height(x,z)+.045)return 'metal';
   return world.rockAt(x,z,.12)?'stone':marsSoilType(x,z);
  },
  doors:()=>[...base.air.doors.map((door,i)=>({door,position:V(0,FLOOR+1.35,i?LOCK.inner:LOCK.outer),inner:!!i,cycle:base.air.cycle})),...greenhouses.access.flatMap(a=>a.air.doors.map((door,i)=>({door,position:a.doorPositions[i],inner:!!i,cycle:a.air.cycle})))],
  motors:()=>[
   {id:'cobot',type:'cobot',moving:cobotMoving&&!cobotAudio.ready,strength:cobotSpeed,position:V(station.x,FLOOR+1.0,station.z)},
   ...solar.motorStates(),radio.motorState(),...launch.motorStates(),...greenhouses.access.map(a=>a.motorState()),
   {id:'perseverance-mast',type:'mast',moving:!!mastEx?.animation&&Math.abs(mastEx.animation.target-mastEx.animation.time)>1e-6,position:mastEx?.pivot.position.clone().add(V(0,1.6,0))??V()},
   {id:'base-pressure-pump',type:'pump',moving:!!base.air.cycle,position:V(0,FLOOR+1,12)},
   ...greenhouses.access.map((a,i)=>({id:'dome-pressure-'+i,type:'pump',moving:!!a.air.cycle,position:a.doorPositions[0]}))
  ],storm:()=>mission.stormStrength
 });
 
 // All assets decode before the loader overlay is dismissed; rover
 // visibility, collider activation and wheel tracks still follow the storm.
 const map=cartography(engine,world,mission,base);
 deferredRovers.sort((a,b)=>Math.hypot(a.meta.x,a.meta.z-LOCK.outer)-Math.hypot(b.meta.x,b.meta.z-LOCK.outer));
 const priority=ex=>ex.meta.name==='Raumanzug'?0:/Biokultur · (potato|corn|tomato)/.test(ex.meta.name)?1:/Biokultur/.test(ex.meta.name)?2:/Parabolantenne|Falcon|Landemodul/.test(ex.meta.name)?3:4;
 const initialModels=[...objects].sort((a,b)=>priority(a)-priority(b));
 onProgress(8,'3D-Modelle werden geladen und dekodiert …',0,initialModels.length);
 const loading=preloadMarsModels(initialModels,{concurrency:1,decoderWorkers:2,prefetch:true},(done,total)=>{
  if(!disposed)onProgress(Math.round(8+82*done/Math.max(1,total)),'3D-Modelle werden geladen und dekodiert …',done,total);
 });
 const atmosphere=createMarsAtmosphere(THREE,engine,world,base,greenhouses,mission);
 const regolith=world.enableMarsRegolith();
 // Same world-space geological material, independent of the floor's
 // deformation cutouts. This removes the mismatched smooth roof cover.
 const roofMaterial=regolith.surfaceMaterial();for(const o of base.roofMeshes)o.material=roofMaterial;
 // Actual GLB rocks are also excluded, independently of scattered basalt.
 const rockModelAt=(x,z,r)=>objects.some(ex=>ex.state==='ground'&&ex.collider&&
  Math.hypot(Math.max(ex.collider.min.x-x,0,x-ex.collider.max.x),Math.max(ex.collider.min.z-z,0,z-ex.collider.max.z))<=r);
 const footprints=installMarsFootprints(engine,{world,physics,rockModelAt,worn:()=>base.worn,floorAt:exposedFloor,excluded:(x,z)=>indoors(x,z)||inRamp(x,z)||!!greenhouses.zone(x,z)||Math.hypot(x-LAUNCH.x,z-LAUNCH.z)<LAUNCH.r+.7});
 engine.setTaskProvider(p=>{
  const phase=mission.phase,inside=base.inCabin()||base.lockNow();
  if(base.lockNow())return base.task();
  if(phase===STAGE.OUTBOUND)return inside?'Ziehe den Raumanzug in der Schleuse an und gehe zu den Treibhäusern.':'Gehe zu den beiden Treibhäusern. M öffnet die Karte.';
  if(phase===STAGE.WARNING||phase===STAGE.STORM)return inside?'Bleibe in der Basis, bis der Sandsturm vorüber ist.':'Sandsturm! Kehre SOFORT zur Basis zurück. M öffnet die Karte.';
  if(phase===STAGE.CLEAR)return 'Warte auf die Entwarnung.';
  if(phase===STAGE.RETURN)return 'Ziehe den Raumanzug an und verlasse die Basis erneut.';
  const localTask=greenhouses.task(p.x,p.z)||launch.task(p.x,p.z);if(localTask)return localTask;
  if(inside){
   if(mission.sojourner==='ground'&&mission.roverPosition&&indoors(mission.roverPosition.x,mission.roverPosition.z))return 'Nimm den abgelegten Sojourner wieder auf.';
   if(mission.complete)return 'Ziehe den Raumanzug an und gehe zur Startrampe.';
   if(mission.sojourner==='carried')return mission.repaired?'Ziehe den Raumanzug an und bringe Sojourner zum blauen Ablageort.':'Lege Sojourner auf die Rover-Werkbank im hinteren Technikraum.';
   if(mission.sojourner==='repaired')return 'Nimm den reparierten Sojourner von der Werkbank und bringe ihn nach draussen.';
   if(['bench','repairing'].includes(mission.sojourner))return mission.sojourner==='bench'?'Öffne das Cobot-Programm und setze die Befehlsblöcke zusammen.':'Warte, bis Sojourner repariert ist.';
   if(mission.fieldReady)return 'Werte die Energieversorgung der Rover am Kommando-PC aus.';
   return 'Verlasse die Basis und setze die Feldmission fort. M öffnet die Karte.';
  }
  if(mission.complete)return 'Gehe zur Startkontrolle an der Startrampe (siehe Karte).';
  if(mission.sojourner==='carried')return mission.repaired?'Lege Sojourner am blauen Ablageort ab (M: Karte).':'Bringe Sojourner durch die Schleuse zur Rover-Werkbank.';
  const tasks=[...ROVER_LAYOUT.map(r=>({x:r.name==='Sojourner'?(mission.roverPosition?.x??r.x):r.x,z:r.name==='Sojourner'?(mission.roverPosition?.z??r.z):r.z,done:()=>mission.seen.has(r.name)&&(r.name!=='Perseverance'||mission.mastRaised)&&(r.name!=='Sojourner'||mission.sojourner!=='ground'),text:()=>{const ex=deferredRovers.find(o=>o.meta.name===r.name);if(ex&&!ex.loaded)return ex.status.failed?r.name+' konnte nicht geladen werden. Prüfe die Verbindung.':r.name+' wird geladen. Andere Feldaufgaben bleiben möglich.';return r.name==='Perseverance'?'Suche Perseverance und richte seinen Kameramast per Klick auf.':r.name==='Sojourner'?(mission.repaired?'Nimm Sojourner wieder auf und bringe ihn zum blauen Ablageort.':'Suche Sojourner und bringe ihn zur Reparatur in die Basis.'):'Suche '+r.name+' und untersuche seine Energieversorgung.';}})),...DOMES.map((d,i)=>({x:d.x,z:d.z-d.r-2.8,done:()=>mission.irrigation[i],text:'Betritt Gewächshaus '+(i+1)+' durch die Schleuse und prüfe die Bewässerung.'})),...solar.units.map((u,i)=>({x:u.site.x,z:u.site.z,done:()=>mission.solar[i],text:()=>u.task()})),{...radio.controller,done:()=>mission.radioReady,text:'Steige zur Funkstation hinauf, richte die Antenne auf das Erdsignal aus und aktiviere AUTO.'}];
  return nearestTask(p,tasks,'Kehre zur Missionsauswertung in die Basis zurück.');
 });
 engine.setUpdate(dt=>{objects.forEach(ex=>{if(!ex.deferred||ex.shown)ex.animation?.update(dt);});if(mastEx?.shown&&mastEx.animation?.time>=MAST_END-.001)mission.setMast(true);});
 engine.surfaceFrame=dt=>{
  const p=engine.camera.position,active=engine.state==='playing'||engine.state==='escaping';
  base.update(dt);returnMark.visible=mission.repaired&&mission.sojourner!=='returned';
  if(active)mission.update(dt,{outside:!base.inCabin()&&!base.lockNow(),worn:base.worn,greenhouse:DOMES.some(d=>Math.hypot(p.x-d.x,p.z-d.z)<d.r+3.2),safe:base.inCabin()&&!base.worn&&base.air.doors.every(d=>d.open<.05)});
  if(mission.phase===STAGE.RETURN||mission.field)for(const ex of deferredRovers){
   if(ex.loaded&&!ex.shown){ex.shown=true;ex.pivot.visible=true;if(ex.collider&&!engine.furniture.includes(ex.collider))engine.furniture.push(ex.collider);ex.showTracks?.();}
  }
  if(active){world.regolith?.wind(dt,mission.stormStrength);world.updateMarsRendering(dt);}
  lights.update(dt);solar.update(dt);launch.update(dt);greenhouses.update(dt);hud.update(dt);map.update(dt);weather.update(dt);radio.update(dt);updateSojourner(dt);cobotAudio.update(cobotAxes,V(station.x,FLOOR+1.0,station.z),active,dt);atmosphere.update(dt);sound.update(dt);
  const phase=mission.phase,report=phase===STAGE.WARNING||phase===STAGE.STORM?'SANDSTURM · ALARM':phase===STAGE.CLEAR?'ENTWARNUNG':phase===STAGE.OUTBOUND?'TREIBHÄUSER PRÜFEN':phase===STAGE.RETURN?'AUSSENMISSION FREI':mission.complete?'TRANSFER FREI':mission.fieldReady?'AUSWERTUNG STARTEN':'FELDMISSION AKTIV';
  base.pc.set('ROVER · MISSION',['ROVER '+mission.seen.size+' / 6 · MAST '+(mission.mastRaised?'OK':'–'),'SOLAR '+mission.solar.filter(Boolean).length+' / 3 · FUNK '+(mission.radioReady?'OK':'–'),'SOJOURNER '+(mission.sojourner==='repaired'?'REPARIERT':mission.sojourner.toUpperCase()),'WASSER '+mission.irrigation.filter(Boolean).length+' / 2 · '+report]);
  if(active)missionSeconds+=dt;base.command.setTelemetry(mission,missionSeconds,report);base.command.atmosphere.set('KABINE · ATMOSPHÄRE',atmosphereRows(CABIN));
 };
 engine.setCleanup(()=>{disposed=true;programClose?.();restoreHover();lights.dispose();sound.dispose();cobotAudio.dispose();footprints.dispose();atmosphere.dispose();base.dispose();map.dispose();hud.dispose();weather.dispose();loading.stop();kit.exterior.dispose();hardwareFinish.dispose();for(const ex of objects)ex.animation?.dispose();world.restore();engine.portalParts.forEach(({object})=>object.visible=true);});
 const ready=(async()=>{
  const total=initialModels.length;
  await loading.ready;
  if(disposed)return false;
  const failed=initialModels.filter(ex=>!ex.loaded||ex.status.failed);
  if(failed.length)throw new Error('Marsstation: '+failed.map(ex=>ex.meta.name+' – '+ex.status.message).join('\n'));
  onProgress(92,'GPU-Shader werden vorbereitet …',total,total);
  const renderer=engine.renderer,camera=engine.camera,visibility=deferredRovers.map(ex=>ex.pivot.visible);
  // Compile the already decoded rover meshes without revealing them to the player.
  try{
   for(const ex of deferredRovers)ex.pivot.visible=true;
   // GLTFLoader has decoded the embedded images; upload each shared GLB
   // texture once before showing the scene. No replacement of the maps.
   if(renderer.initTexture){
    const uploaded=new Set();
    for(const ex of initialModels)ex.modelHolder?.traverse(o=>{
     for(const material of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
      for(const texture of Object.values(material)){
       if(texture?.isTexture&&!texture.isRenderTargetTexture&&!uploaded.has(texture)){
        uploaded.add(texture);renderer.initTexture(texture);
       }
      }
     }
    });
   }
   engine.scene.updateMatrixWorld(true);
   if(renderer.compileAsync)await renderer.compileAsync(engine.scene,camera);else renderer.compile(engine.scene,camera);
   if(disposed)return false;
   // Upload vertex/index buffers as well as shader programs. Keep the
   // real view and light state; force visibility only for this hidden pass.
   const culling=[];
   const warm=o=>{if(o.isMesh&&o.visible&&o.frustumCulled){culling.push(o);o.frustumCulled=false;}};
   for(const ex of initialModels)if(ex.pivot.visible)ex.modelHolder?.traverseVisible(warm);
   for(const o of world.root.children)if(o.isInstancedMesh&&o.name.startsWith('Pflanzen · '))warm(o);
   onProgress(96,'GPU-Puffer werden vorbereitet …',total,total);
   try{renderer.render(engine.scene,camera);}finally{for(const o of culling)o.frustumCulled=true;}
  }finally{deferredRovers.forEach((ex,i)=>ex.pivot.visible=visibility[i]);}
  // Restore shadow content for the actual initial mission state; never
  // display pre-warmed rover shadows before their original reveal.
  world.sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
  renderer.render(engine.scene,camera);
  onProgress(100,'Marsstation bereit',total,total);return true;
 })();
 return {world,base,solar,radio,launch,greenhouses,mission,objects,loading,physics,footprints,ready};
}
