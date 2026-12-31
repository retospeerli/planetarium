import {anchoredBench} from './moon-console232.js?v=2.37';
import {nearestTask} from './task-guidance.js?v=1.29';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
// Two complete planetary field levels sharing the pressure-base lifecycle.
// No outdoor placards, platforms or switches: click the actual exhibit.
import {THREE,EYE,box} from './engine.js?v=5.25';
import {surfaceRoom,random} from './surface-world236.js';
import {BASE,buildHabitat,installPlanetPhysics} from './habitat-base232.js?v=2.37';
import {startModelLoading} from './model-loader.js?v=1.15';
import {addExhibit} from './moon-museum228.js';
import {panel} from './astro-room.js?v=1.68';
import {buildSuitNiche,buildSampleHatch,createPressureSound,createVentSound,createVisor,createSamplePickup} from './moon-base.js?v=1.68';
import {createLunarMission,LUNAR_HATCH_CAPACITIES} from './moon-mission.js?v=1.29';
import {buildLunarDrop} from './drop-experiment236.js';
import {createLunarSound} from './lunar-sound.js?v=1.66';
import {createLemAccess} from './lem-access.js?v=1.22';
import {resetGloveHardwareCache} from './glovebox-hardware232.js';
import {buildGloveStation,createMoonComputers} from './moon-lab236.js';
import {createSampleMap} from './moon-map225.js';

import {samplePositions,LAUNCH,LAUNCH_ZONES} from './lunar-expedition.js?v=1.26';
import {buildBonusCase,buildSolarMission,detailMoonHabitat} from './lunar-expedition-world225.js';
import {buildLunarDeparture,buildLaunchPad} from './lunar-departure232.js?v=2.37';

import {buildLunarFarewell,FAREWELL_SITE} from './lunar-farewell.js?v=1.94';
import {buildLunarFlag,LUNAR_FLAG_SITE} from './lunar-flag170.js';

import {buildApolloGlobe,showApolloExhibit} from './apollo-exhibits236.js';

export const SAMPLE_MODELS={
 moon:[
  {name:'Mondgestein · Probe A',file:'./assets/samples/apollo_lunar_sample_120387.glb',size:.37,info:'3D-Modell einer Apollo-Gesteinsprobe. Das Gestein kann für die Untersuchung mitgenommen werden.'},
  {name:'Mondgestein · Probe B',file:'./assets/samples/apollo_lunar_sample_1002253.glb',size:.29,info:'3D-Modell einer Apollo-Gesteinsprobe. Im Labor kannst du Form, Farbe und Oberfläche vergleichen.'},
  {name:'Mondgestein · Probe C',file:'./assets/samples/moon_rock_2.glb',size:.42,info:'Gesteinsmodell. Vergleiche die unregelmässige Oberfläche mit feinem Mondstaub.'},
  {name:'Mondgestein · Probe D',file:'./assets/samples/moon_rock_2 (1).glb',size:.35,info:'Gesteinsmodell. Seine Herkunft und Zusammensetzung sind nicht bestimmt.'}
 ],
 mars:[
  {name:'Blockiger Sandstein',file:'./assets/samples/block_sand_rock.glb',x:-4.0,z:9.0,size:.45,info:'Texturiertes Gesteinsmodell; eine Form- und Oberflächenprobe, keine chemisch identifizierte Marsprobe.'},
  {name:'Wüstengestein',file:'./assets/samples/desert_rock_base.glb',x:4.5,z:10.5,size:.38,info:'Texturiertes Vergleichsgestein. Eine Untersuchung im Labor kann die Oberfläche und Körnung beschreiben.'},
  {name:'Betty’s Rock · Sol 498',file:'./assets/samples/m2020_zcam_--_bettys_rock_sol_498.glb',x:11.6,z:10.1,size:1.5,fixed:true,info:'Mastcam-Z-3D-Modell von Betty’s Rock, Sol 498. Dieser Felsen bleibt vor Ort und kann nicht eingesammelt werden.'}
 ]
};
const info={
 'Apollo-Mondlandefähre':'Mit der Mondlandefähre landeten je zwei Astronauten auf dem Mond. Die obere Stufe brachte sie zurück zur Umlaufbahn.',
 'Perseverance':'Seit 2021 untersucht Perseverance den Mars und sammelt Proben. Der Kameramast trägt Kameras und Messgeräte.',
 'Mars Exploration Rover':'Spirit und Opportunity untersuchten Gestein und Gelände mit Kameras und wissenschaftlichen Instrumenten.',
 'Opportunity (MER-B)':'Opportunity landete 2004 auf dem Mars. Er fand Hinweise auf frühere wasserreiche Umgebungen.',
 'Sojourner':'Sojourner war 1997 der erste Rover auf dem Mars. Er untersuchte die Umgebung des Pathfinder-Landeplatzes.',
 'Ingenuity':'Ingenuity war der erste Helikopter, der auf einem anderen Planeten kontrolliert und motorisiert flog.'
};
function hud(engine){
 const el=document.createElement('aside');el.setAttribute('role','status');el.style.cssText='position:fixed;z-index:12;right:18px;bottom:22px;width:min(330px,calc(100vw - 36px));pointer-events:none;background:rgba(12,25,34,.90);color:#e8f2f4;border:1px solid #698594;border-radius:9px;padding:13px 15px;font:14px/1.45 system-ui;box-shadow:0 3px 14px #0004;display:none';
 const title=document.createElement('strong');title.style.cssText='display:block;color:#bce8ed;font-size:15px;margin-bottom:5px';const body=document.createElement('div');el.append(title,body);document.body.append(el);
 let timeout=0;return {show(name,text){title.textContent=name;body.textContent=text;el.style.display='block';timeout=7.5;},update(dt){if(timeout>0){timeout-=dt;if(timeout<=0)el.style.display='none';}},dispose(){el.remove();}};
}
// Raycast proxies use per-exhibit bounding volumes rather than raycasting
// hundreds of thousands of photogrammetry triangles every rendered frame.
function hitProxy(ex){
 ex.pivot.updateWorldMatrix(true,true);
 const b=new THREE.Box3();
 if(ex.meta.detailNode!=null){ex.modelHolder.traverse(o=>{if(!o.isMesh)return;for(let n=o;n&&n!==ex.pivot;n=n.parent)if(!n.visible)return;o.geometry.computeBoundingBox();if(o.geometry.boundingBox)b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));});}else b.setFromObject(ex.modelHolder);
 const size=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
 const local=ex.pivot.worldToLocal(c.clone()),g=new THREE.BoxGeometry(Math.max(.10,size.x),Math.max(.10,size.y),Math.max(.10,size.z));
 // World AABB transformed into local coordinates; rotated vehicles have a
 // slightly generous hit box but no visible marker, sign or button.
 const p=new THREE.Mesh(g,new THREE.MeshBasicMaterial({visible:false}));p.position.copy(local);p.rotation.y=-(ex.meta.yaw??0);p.name='Unsichtbare Modell-Trefffläche';p.userData.noCollider=true;ex.pivot.add(p);ex.hitProxy=p;return b;
}
function statusFor(hud,meta){return {message:'Modell wird geladen …',failed:false,refresh(t,error=false){this.message=t;this.failed=error;if(error)hud.show(meta.name,t);}};}
function makeModel(engine,world,meta,hud,{onClick,onLoaded,parent=world.root,position,solid=false}={}){
 const pivot=new THREE.Group();pivot.name=meta.name;pivot.position.copy(position??new THREE.Vector3(meta.x,world.height(meta.x,meta.z),meta.z));pivot.rotation.y=meta.yaw??0;parent.add(pivot);
 const ex={meta:{...meta,groundModel:true,height:0},pivot,status:statusFor(hud,meta),loaded:false};
 engine.register(pivot,{interactive:true,solid:false,hoverHint:meta.name,onClick(){if(ex.loaded)onClick?.(ex);else hud.show(meta.name,ex.status.message);}});
 ex.onModelLoaded=gltf=>{
  const b=hitProxy(ex);if(meta.detailNode!=null)engine.objects.get(pivot).boundsMesh=ex.hitProxy;
  if(solid){if(meta.collisionCore){const [w,d]=meta.collisionCore;b.min.x=meta.x-w/2;b.max.x=meta.x+w/2;b.min.z=meta.z-d/2;b.max.z=meta.z+d/2;}engine.furniture.push(b);}
  onLoaded?.(ex,gltf);
 };
 return ex;
}
function marsDust(world,base){
 const count=320,r=random(412),p=new Float32Array(count*3);
 for(let i=0;i<count;i++){let x=(r()-.5)*105,z=(r()-.5)*105;if(z>13&&z<38&&Math.abs(x)<13)z=4;p[i*3]=x;p[i*3+1]=world.height(x,z)+.18+r()*3;p[i*3+2]=z;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.PointsMaterial({color:0xe9bc87,size:.045,transparent:true,opacity:.23,depthWrite:false});const dust=new THREE.Points(g,m);dust.raycast=()=>{};world.root.add(dust);
 return dt=>{for(let i=0;i<count;i++){let x=p[i*3]+dt*.35,z=p[i*3+2]+dt*.08;if(x>53)x=-53;if(z>53)z=-53;p[i*3]=x;p[i*3+2]=z;p[i*3+1]=z>13&&z<38&&Math.abs(x)<12?-10:world.height(x,z)+.15+(i%17)*.14;}g.attributes.position.needsUpdate=true;};
}
// Rendering only: the physical pressure and mission checks stay untouched.
export function classifyHabitatRenderZone(p,base,departure,lem,mars=false){
 if(!mars&&lem?.mode==='ground'&&base.renderAirlock.contains(p))return 'airlock';
 // The raised, windowed quiz corridor is not an opaque cabin. Preserve
 // the complete exterior and the farewell astronaut from this vantage point.
 if(!mars&&departure?.contains(p.x,p.z,p.y-1.65))return 'departure';
 const cabin=lem?.mode==='ground'&&Math.abs(p.x)<BASE.half&&p.z>=BASE.front&&p.z<=BASE.back;
 return cabin||departure?.contains(p.x,p.z,p.y-1.65)?'inside':'outside';
}
export function buildHabitatLevel(engine,{kind,half,ground,secondary,exitTask,decorate,excluded,textureManager}){
 const mars=kind==='mars',layout=mars?null:samplePositions(),samples=mars?SAMPLE_MODELS.mars:SAMPLE_MODELS.moon.map((m,i)=>({...m,...layout[i]})),notice=hud(engine),objects=[],bag=new Set(),science=[];
 const normalBag=()=>[...bag].filter(ex=>!ex.meta.bonus);
 engine.setTask(null,'');
 if(!mars)engine.exitInstruction="Betätige die Drucktür-Taster und gehe zur Transferkabine an der Startrampe.";
 const zones=[{x:0,z:26.0,r:17.5},...(!mars?[...LAUNCH_ZONES,FAREWELL_SITE,LUNAR_FLAG_SITE]:[]),...ground.map(m=>({x:m.x,z:m.z,r:m.clearRadius??3})),...samples.filter(m=>!m.preserveRelief).map(m=>({x:m.x,z:m.z,r:m.fixed?1.1:.45}))];
 const world=surfaceRoom(engine,{kind,half,zones,habitat:true,excluded:(x,z)=> (z>12.5&&z<37.5&&Math.abs(x)<11.5)||samples.some(m=>m.preserveRelief&&Math.hypot(x-m.x,z-m.z)<1.4)||excluded?.(x,z)});
 // Old standard exit is invisible here; the in-base hatch is the only exit.
 engine.portalParts.forEach(({object})=>object.visible=false);engine.interactionReach=2.40;
 let base,transfers=[],suit=null,niche=null,wearingSuit=false,stations=[],map=null,computer=null,fall=null,lem=null,sound=null,departure=null,solar=null,bonusCase=null,launchPad=null,farewell=null,flag=null,swc=null;
 const moonProgress=mars?null:createLunarMission(3);
 const visor=mars?null:createVisor(),pressure=mars?null:createPressureSound(()=>engine.audio.ctx),vent=mars?null:createVentSound(()=>engine.audio.ctx);
 const pickup=mars?null:createSamplePickup(engine);
 const inCabin=()=>engine.camera.position.z>BASE.front+.15&&engine.camera.position.z<BASE.back&&Math.abs(engine.camera.position.x)<BASE.half;
 const inAirlock=()=>{const p=engine.camera.position;return p.z>BASE.airlock+.20&&p.z<BASE.front-.20&&p.x>-1.2&&p.x<3.07;};
 const outsideAt=(p,feet=p===engine.camera.position?p.y-EYE:p.y)=>!(Math.abs(p.x)<BASE.half&&p.z>=BASE.front&&p.z<=BASE.back||Math.abs(p.x)<1.31&&p.z>=BASE.airlock&&p.z<=(mars?36.8:34)||(!mars&&departure?.contains(p.x,p.z,feet))||p.x>=1.31&&p.x<3.07&&p.z>16.68&&p.z<19.32);
 const isVacuum=()=>outsideAt(engine.camera.position)||(inAirlock()&&base?.air.pressure<.001);
 const notify=(a,b)=>notice.show(a,b);
 // Main missions only unlock the departure quizzes; the level itself
 // completes after all three learning checks, never at this earlier point.
 const missionReady=()=>!!(moonProgress?.complete&&fall?.complete&&solar?.complete&&computer?.readComplete&&swc?.complete&&!wearingSuit);
 let departureAnnounced=false;
 const maybeComplete=()=>{if(missionReady()&&inCabin()&&!departureAnnounced&&engine.state==='playing'){departureAnnounced=true;notify('Mondmission','Alle Pflichtmissionen abgeschlossen. Gehe zur Treppe und löse die drei Quiz im Druckgang.');}};
 const visitedRovers=new Set();let marsDeposited=false;
 const delivered=new Set(),lunarMission=mars?null:{
  progress:moonProgress,openPC(i){if(i===2)solar?.openVideo();else computer?.open(i);},inLock:inAirlock,worn:()=>wearingSuit,contact:()=>sound?.contact('touch',true),
  ventMotion(cycle,p){vent.update(!!cycle&&inAirlock()&&(engine.state==='playing'||engine.state==='escaping'),p,cycle?.to===0);},
  allowGate(id,door){
   // Closing an open door is always allowed. A suit protects the player
   // before the outer hatch can open; material samples stay outside.
   if(door.target===1)return true;
   if(id===0&&fall&&!fall.allowOutside())return false;
   if(id===0&&!wearingSuit){notice.show('Luftschleuse','Ziehe zuerst den Raumanzug in der Nische in der Luftschleuse an.');return false;}
   if(id===1&&(bag.size||pickup.busy||bonusCase?.busy)){notice.show('Probentransfer','Gib Pflichtproben an den drei Luken und die Bonusprobe in der Kiste beim LEM ab.');return false;}
   return true;
  },
  blockGate(id){return id===0?!wearingSuit:bag.size>0||pickup.busy||bonusCase?.busy;},
  innerMotion(delta){pressure.update(engine.state==='playing'||engine.state==='escaping'?delta:0);}
 };
 const deposit=(target='analyzer')=>{
  if(!mars){
   notice.show('Probenanalyse',delivered.size?delivered.size+' Probe'+(delivered.size===1?'':'n')+' übertragen. Klicke die einzelnen Gesteine zur Untersuchung an.':'Gesteinsproben werden über die drei äusseren Probenluken ins Labor übertragen.');
   return;
  }
  if(!bag.size){notice.show('Probenanalyse','Noch keine Gesteinsproben in der Probentasche. Sammle draussen Gesteine und bringe sie hierher.');return;}
  let count=0;
  for(const ex of bag){
   const i=science.indexOf(ex);
   if(target==='glovebox'){base.glovebox.add(ex.pivot);ex.pivot.position.set((i%2-.5)*.53,.095,(Math.floor(i/2)-.5)*.29);}
   else{base.analyzer.add(ex.pivot);ex.pivot.position.set((i-1.5)*.40,.105,-.08);}
   ex.pivot.rotation.set(0,0,0);ex.pivot.visible=true;ex.state='lab';count++;
  }
  bag.clear();marsDeposited=true;engine.audio.play('confirm');notice.show('Probenanalyse',count+' Probe'+(count===1?'':'n')+' abgelegt. Vergleiche die sichtbaren Oberflächen, Farben und Formen. Die Modelle liefern keine chemischen Messwerte.');
 };
 base=buildHabitat(engine,world,{kind,notice:(a,b)=>notice.show(a,b),deposit,exitTask:mars?{...exitTask,ready:()=>marsDeposited&&visitedRovers.size===ground.length}:exitTask,moonMission:lunarMission,textureManager});
 if(!mars){
  launchPad=buildLaunchPad(world,engine);departure=buildLunarDeparture(engine,world,base,{wearingSuit:()=>wearingSuit,notice:notify,missionReady});base.departure=departure;
  // Select a real launch-deck support at the queried position. The physics,
  // carrying and Hammer/Feder routines all consume the same floor query.
  const corridorFloor=base.floorAt;
  base.floorAt=(x,z,feet)=>Math.max(corridorFloor(x,z,feet),launchPad.surfaceAt(x,z));
  // Cabin lining is constructed with the pressure shell in habitat-base226.js.
  objects.push(makeModel(engine,world,{name:'Langer Marsch 5',file:'./assets/models/lunar-base/long_march_5_rocket.glb',x:LAUNCH.x,z:LAUNCH.z,lifeSize:true,fit:'height',size:LAUNCH.height},notice,{position:launchPad.rocketPosition,onClick(){notify('Langer Marsch 5','Modell einer 57 m hohen Trägerrakete. Diese Mond-Startrampe ist ein fiktives Zukunftsszenario.');}}));
  solar=buildSolarMission(engine,world,{makeModel:(meta,options)=>makeModel(engine,world,meta,notice,options),wearingSuit:()=>wearingSuit,notice:notify,monitor:base.moonMonitors[2],onComplete(){departure.setPowered(true);launchPad.setPowered(true);maybeComplete();}});objects.push(...solar.entries);
  bonusCase=buildBonusCase(engine,world,{bag,wearingSuit:()=>wearingSuit,notice:notify,pickup});
  flag=buildLunarFlag(engine,world,{wearingSuit:()=>wearingSuit,notice:notify});
  niche=buildSuitNiche(engine,base.root,BASE.floor);niche.root.userData.airlockDetail=true;
  const meta={...secondary.find(m=>m.name==='Astronaut'),file:'./assets/models/apollo/rust_space_suit.glb',credit:'Homless_Models · Sketchfab · CC BY 4.0'};
  if(!meta)throw new Error('Raumanzug-Modell fehlt im Apollo-Katalog.');
  const safeToRemove=()=>inAirlock()&&base.air.safeToRemove;
  function equip(value){
   if(fall&&!fall.allowEquip(value))return;
   wearingSuit=value;fall?.onEquip(value);suit.pivot.visible=!value;visor.show(value);
   notice.show('Raumanzug',value?'Raumanzug angezogen. Schliesse beide Türen und entlüfte die Schleuse mit dem roten Hebel.':'Raumanzug abgelegt.');
  }
  suit=makeModel(engine,world,{...meta,name:'Raumanzug anziehen',x:niche.position.x,z:niche.position.z,yaw:niche.yaw,lifeSize:true,fit:'height',size:1.85},notice,{parent:base.root,position:niche.position,onClick(){if(inAirlock()&&!wearingSuit)equip(true);}});
  suit.pivot.userData.airlockDetail=true;engine.objects.get(suit.pivot).allowAfterComplete=true;objects.push(suit);
  // Clicking the empty locker after returning into the pressure cabin
  // replaces the suit model; the mask stays on until explicitly removed.
  engine.register(niche.root,{interactive:true,solid:false,allowAfterComplete:true,hoverHint:'Raumanzug-Nische',onClick(){if(wearingSuit&&safeToRemove())equip(false);else if(wearingSuit)notice.show('Raumanzug','Schliesse die Aussentür und belüfte zuerst die Schleuse mit dem roten Hebel.');else if(!wearingSuit&&!suit.loaded)notice.show('Raumanzug',suit.status.message);}});
  // Three aligned laboratory stations on the cabin side of the rear wall.
  resetGloveHardwareCache();
  stations=LUNAR_HATCH_CAPACITIES.map((_,id)=>buildGloveStation(engine,base.root,{
   id,x:-7.76+id*1.46,z:BASE.back-1.30,hatchX:-8.60+id*1.90,hatchWallZ:BASE.back-.10,floor:BASE.floor,progress:moonProgress,inCabin,canSit:()=>!wearingSuit,
   notice:(a,b)=>notice.show(a,b),finished(){
    if(moonProgress.complete){computer?.update();maybeComplete();notice.show('Mondmission','Alle drei Gesteinsuntersuchungen abgeschlossen. Der Mondbericht ist am PC verfügbar.');}
   }
  }));
  computer=createMoonComputers(engine,base.moonMonitors,moonProgress,(a,b)=>notice.show(a,b),maybeComplete);
  base.eclss?.addLights(stations.flatMap(s=>s.workLights),stations.map(s=>s.lampMaterial));
  transfers=LUNAR_HATCH_CAPACITIES.map((capacity,id)=>buildSampleHatch(engine,base,{floor:BASE.floor,x:-8.60+id*1.90,z:BASE.back+.30,yaw:0,id,capacity,
   canUse(){const p=engine.camera.position;if(p.z<=BASE.back+.16||!wearingSuit){notice.show('Probenluke','Die Probenluken werden nur von aussen mit dem Raumanzug bedient.');return false;}return true;},
   begin(){
    if(moonProgress.count(id)>=capacity){notice.show('Probenluke '+(id+1),'Diese Luke ist voll. Verwende eine andere Probenluke.');return null;}
    if(!normalBag().length){notice.show('Probenluke '+(id+1),'Keine Pflichtprobe in der Probentasche. Die Bonusprobe gehört zum LEM.');return null;}
    const ex=normalBag()[0],i=science.indexOf(ex);
    if(!moonProgress.reserve(id,i))return null;
    bag.delete(ex);ex.state='transfer';return [ex];
   },
   finish(payload){
    for(const ex of payload){
     const i=science.indexOf(ex);if(!moonProgress.receive(i))continue;
     stations[id].mount(ex);delivered.add(ex);
    }
    notice.show('Probenluke '+(id+1),moonProgress.delivered+'/3 Proben im Labor · '+moonProgress.usedHatches+'/3 Luken verwendet.');
   }
  }));
 }
 // Vehicles/lander: real GLBs, no outside text or controls, direct click on the model.
 for(const m of ground){
  const ex=makeModel(engine,world,m,notice,{solid:true,onClick(ex){if(mars)visitedRovers.add(m.name);ex.animation?.toggle();notice.show(m.name,(info[m.name]??m.kind)+(ex.animation?' · Kameramast bewegt sich.':''));},onLoaded(ex,gltf){m.onLoaded?.(ex,gltf,world);if(!mars&&m.name==='Apollo-Mondlandefähre')lem?.install(ex,gltf);}});
  objects.push(ex);
 }
 // All other pre-existing exhibits now have their own compact indoor display.
 const standMat=new THREE.MeshStandardMaterial({color:0xb6c3c8,roughness:.64,metalness:.18}),standDark=new THREE.MeshStandardMaterial({color:0x2c3a43,roughness:.7});
 secondary.forEach((m,i)=>{
  if(!mars&&m.name==='Astronaut')return; // existing real model moved to the suit niche
  const [x,z,yaw]=base.displaySites[i];
  if(m.embed){const ex=addExhibit(engine,{...m,x,z,yaw,width:1.28,depth:1.24,height:BASE.floor+.64,size:.90});if(ex)objects.push(ex);return;}
  const stand=new THREE.Group();stand.name=m.name+' · Innenvitrine';stand.position.set(x,BASE.floor,z);base.root.add(stand);
  stand.add(mars?tableFrame(1.34,1.24,.72,{topMaterial:standMat,frameMaterial:standDark}):anchoredBench(1.34,1.24,.72));
  stand.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(stand));
  if(!mars&&m.name==='Mond'){buildApolloGlobe(engine,stand,{x,z,textureManager});return;}
  const meta={...m,x,z,yaw,lifeSize:false,worldScale:undefined,width:1.26,depth:1.18,size:Math.min(m.size??1.2, m.fit==='height'?1.25:1.03),height:0};
  objects.push(makeModel(engine,world,meta,notice,{position:new THREE.Vector3(x,BASE.floor+.72,z),onClick(){if(!mars&&showApolloExhibit(engine,m))return;notice.show(m.name,m.kind+' · '+(m.credit??'3D-Modell'));}}));
 });
 // Samples are movable collection objects, not a geometric imitation. They
 // enter a sample bag, then the actual same fitted GLB is placed on the analyser.
 for(const m of samples){
  const ex=makeModel(engine,world,{...m,lifeSize:true,fit:'horizontal'},notice,{solid:!!m.fixed,onClick(ex){
   if(m.fixed){notice.show(m.name,m.info);return;}
   if(!mars){
    if(ex.state==='lab'){notice.show(m.name,m.info+' · Im Labor: vergleichbare Form, Farbe und Oberfläche; keine chemischen Messwerte.');return;}
    if(!wearingSuit||ex.state!=='ground')return;
    if(pickup.busy)return;
    if(!m.bonus&&normalBag().length+moonProgress.reserved>=moonProgress.required)return;
   }
   if(!mars){pickup.start(ex,()=>{ex.state='bag';bag.add(ex);notice.show(m.name,m.info+(m.bonus?' · Bonusprobe: zum Transportbehälter beim LEM.':' · Probentasche: '+normalBag().length+' · Abgabe an den drei Luken.'));});return;}
   if(ex.state==='bag')return;ex.state='bag';ex.pivot.visible=false;bag.add(ex);engine.audio.play('click');
   notice.show(m.name,m.info+' · Probentasche: '+bag.size);
  }});ex.state='ground';if(m.bonus)engine.objects.get(ex.pivot).allowAfterComplete=true;if(!m.fixed)science.push(ex);objects.push(ex);
 }
 if(!mars)map=createSampleMap(engine,science,moonProgress,bag,{bonusCase,solar,flag});
 decorate?.(world);
 const updateDust=mars?marsDust(world,base):null;
 engine.camera.position.set(0,BASE.floor+EYE,25.0);engine.yaw=0;engine.pitch=-.02;engine.applyView();
 base.dynamicCollisionBoxes=solar?.units.flatMap(u=>[u.boxBounds,u.carrierBounds]).filter(Boolean)??[];
 const physics=installPlanetPhysics(engine,world,base,{gravity:mars?3.72:1.62,half});
 if(!mars){
  sound=createLunarSound(engine,{isVacuum,isGrounded:()=>Math.abs(physics.feet-base.floorAt(engine.camera.position.x,engine.camera.position.z,physics.feet))<.045&&Math.abs(physics.velocity)<.15});
  fall=buildLunarDrop(engine,world,base,{inCabin,inAirlock,isVacuum:()=>outsideAt(engine.camera.position),wearingSuit:()=>wearingSuit,notice:notify,onComplete:maybeComplete,impact:()=>sound.contact('hammer',false),
   canSetDown(p,supportY){const y=supportY??base.floorAt(p.x,p.z);return !physics.blocked(p.x,p.z,y);},
   canPlace(p,air){const y=base.floorAt(p.x,p.z);return lem?.mode!=='ascending'&&lem?.mode!=='descending'&&lem?.mode!=='porch'&&(air?p.z>BASE.front+.30&&p.z<BASE.back-.30&&Math.abs(p.x)<BASE.half-.30:outsideAt(p,engine.camera.position.y-EYE)&&!(Math.abs(p.x)<1.31&&p.z>13.25&&p.z<16))&&!physics.blocked(p.x,p.z,y);}
  });
  fall.shelf.userData.airlockDetail=true;
  lem=createLemAccess(engine,world,{wearingSuit:()=>wearingSuit,canClimb:()=>fall.stage!=='held'&&fall.stage!=='falling',notice:notify,contact:(k,m)=>sound.contact(k,m)});
 }
 let previousZone="inside",lockIntent="out";
 // One actionable step, plus a brief checklist of remaining mission groups.
 // Counters use actual mission state, not location or an assumed task order.
 function remaining(){
  const collected=Math.min(3,normalBag().length+moonProgress.reserved),collect=3-collected,deliver=3-moonProgress.reserved,analyse=3-moonProgress.analyses;
  const fixes=solar?.units.filter(u=>u.phase!=='done').length??3,items=[],rocks=[];
  if(collect)rocks.push(collect+' sammeln');if(deliver)rocks.push(deliver+' abgeben');if(analyse)rocks.push(analyse+' untersuchen');
  if(rocks.length)items.push('Proben: '+rocks.join(', '));
  if(fixes)items.push(fixes+' Solarpanel'+(fixes===1?'':'s'));
  if(!fall?.complete)items.push('Fallversuch: '+[!fall?.insideDone?'drinnen':null,!fall?.outsideDone?'draussen':null].filter(Boolean).join(' & '));
  if(!computer?.readComplete)items.push('Mondbericht lesen');if(!swc?.complete)items.push('Sonnenwindexperiment');
  if(!items.length&&!solar?.complete)items.push('Solarpanels richten sich aus');
  if(!items.length&&wearingSuit)items.push('Raumanzug ablegen');
  if(!items.length){const quizzes=departure?.quiz.solved.filter(s=>!s).length??3;items.push(quizzes?quizzes+' Quiz':'Zur Transferkabine');}
  return 'Noch offen: '+items.join(' · ');
 }
 function moonHint(p){
  const lock=base.air,feet=p.y-EYE;
  const needRocks=moonProgress.reserved<3,needSolar=solar?.units.some(u=>u.phase!=='done')??true,needOutside=needRocks||needSolar||!fall?.outsideDone||!swc?.complete;
  const labHint=['Gehe an Handschuhkasten 1. Bohre die Probe.','Gehe an Handschuhkasten 2. Gib Säure auf die Probe.','Gehe an Handschuhkasten 3. Untersuche die Probe mit UV-Licht.'];
  if(engine.labWork)return engine.labWork.hint?.()||'Untersuche die Probe (Rechtsklick). Mit ESC stehst du auf.';
  const zone=inAirlock()?'lock':outsideAt(p,feet)?'outside':'inside';
  if(zone==='lock'&&previousZone!=='lock')lockIntent=previousZone==='outside'?'in':'out';
  previousZone=zone;
  if(inAirlock()){
   if(lock.cycle)return 'Warte auf den Druckausgleich.';
   if(lockIntent==='in'&&bag.size){
    if(lock.pressure>.01)return 'Schliesse beide Türen und entlüfte die Schleuse mit dem roten Hebel.';
    return normalBag().length?'Gehe wieder hinaus und gib die Proben an den freien Luken ab.':'Gehe wieder hinaus und bringe Bonusprobe D zur Kiste beim LEM.';
   }
   if(fall?.stage==='placing')return 'Warte, bis Hammer und Feder abgelegt sind.';
   if(fall?.stage==='held'&&((wearingSuit&&lockIntent==='in')||(!wearingSuit&&lockIntent==='out')))return 'Klicke die Ablage in der Schleuse an. Lege Hammer und Feder ab.';
   if(lockIntent==='in'){
    if(lock.pressure<.999)return 'Schliesse das Aussentor und belüfte die Schleuse mit dem roten Hebel.';
    if(wearingSuit)return 'Klicke die leere Raumanzug-Nische an und ziehe den Raumanzug aus.';
    if(fall?.stage==='staged')return 'Nimm Hammer und Feder wieder auf.';
    return 'Öffne die Innentür mit dem Taster. Gehe zurück ins Labor.';
   }
   if(!wearingSuit)return 'Klicke den Raumanzug in der Nische an.';
   if(fall?.stage==='staged'&&!fall.outsideDone)return 'Nimm Hammer und Feder wieder von der Ablage auf.';
   return lock.pressure>.01?'Schliesse beide Türen. Lege den roten Druckhebel um.':'Öffne die äussere Drucktür mit dem Taster.';
  }
  // The space under the raised passage is ordinary lunar surface.
  if(departure?.contains(p.x,p.z,feet)){
   if(missionReady())return departure.task();
   return 'Kehr ins Labor zurück. Erledige zuerst die noch offenen Pflichtaufgaben.';
  }
  if(zone==='outside'){
   if(fall?.stage==='falling'&&!fall.complete)return 'Beobachte, wie Hammer und Feder fallen.';
   if(fall?.stage==='held'&&fall.outsideDone&&!fall.insideDone)return 'Bringe Hammer und Feder zurück ins Labor. Lege sie in der Schleuse zuerst auf die Ablage.';
   if(fall?.stage==='held'&&!fall.outsideDone)return 'Lass Hammer und Feder gleichzeitig fallen (Links- oder Rechtsklick).';
   const tasks=[];
   if(normalBag().length)transfers.forEach((h,i)=>tasks.push({x:-8.60+i*1.90,z:BASE.back+.30,done:()=>moonProgress.count(i)>0,text:'Gib eine Gesteinsprobe an der freien Probenluke '+(i+1)+' ab.'}));
   if(normalBag().length+moonProgress.reserved<3)science.filter(ex=>!ex.meta.bonus&&ex.state==='ground').forEach(ex=>tasks.push({x:ex.meta.x,z:ex.meta.z,text:'Sammle '+ex.meta.name.split(' · ').at(-1)+' (siehe Karte).'}));
   solar?.units.forEach((u,i)=>tasks.push({x:u.ex?.meta?.x??u.x??solar.entries[i]?.meta.x??0,z:u.ex?.meta?.z??u.z??solar.entries[i]?.meta.z??0,done:()=>u.phase==='done',text:u.phase==='repair'?'Warte, bis die Reparatur abgeschlossen ist.':'Repariere Solarpanel '+(i+1)+'.'}));
   if(!fall?.complete&&['floor','staged'].includes(fall.stage)&&outsideAt(fall.position))tasks.push({x:fall.position.x,z:fall.position.z,text:'Nimm Hammer und Feder an ihrem Ablageort wieder auf.'});
   if([...bag].some(ex=>ex.meta.bonus))tasks.push({x:0,z:0,text:'Bringe Bonusprobe D zur Transportkiste beim LEM.'});
   if(swc?.site&&!swc.complete)tasks.push({x:swc.site.x,z:swc.site.z,text:swc.phase==='ready'?'Hole das Sonnenwindexperiment aus der Kiste beim LEM.':'Führe das Sonnenwindexperiment zu Ende.'});
   const hint=nearestTask(p,tasks,'');
   if(hint)return hint;
   if(!solar?.complete)return 'Warte, bis die reparierten Solarpanels zur Sonne ausgerichtet sind.';
   if(!fall?.complete)return 'Kehre mit Hammer und Feder durch die Luftschleuse zurück, um den Innenversuch zu machen.';
   if(moonProgress.delivered<3)return 'Warte, bis die Probenluken die Gesteine übertragen haben.';
   // Bonuses remain optional: never pretend they are still compulsory.
   const optional=flag&&!flag.complete&&flag.phase==='ready'&&Math.hypot(p.x-flag.site.x,p.z-flag.site.z)<3.8;
   if(optional)return 'Freiwilliger Bonus: Klicke die Schweizer Flagge an.';
   return 'Kehre durch die Luftschleuse zurück und ziehe den Raumanzug aus.';
  }
  if(missionReady())return 'Gehe zur Treppe am Ende der Basis. Löse die drei Quiz im Druckgang.';
  if(wearingSuit)return 'Gehe in die belüftete Luftschleuse und ziehe den Raumanzug aus.';
  const tasks=[];
  stations.forEach((st,i)=>tasks.push({x:st.root.position.x,z:st.root.position.z,available:()=>!!st.sample&&st.phase!=='receiving',done:()=>moonProgress.isAnalyzed(i),text:labHint[i]}));
  if(!fall?.complete){
   const stage=fall?.stage,position=fall?.position;
   const insidePair=position&&!outsideAt(position);
   if(stage==='falling'||stage==='placing')return stage==='falling'?'Beobachte, wie Hammer und Feder fallen.':'Warte, bis Hammer und Feder abgelegt sind.';
   if(!fall.insideDone){
    if(stage==='held')return 'Lass Hammer und Feder im Labor gleichzeitig fallen (Links- oder Rechtsklick).';
    if(stage==='table'||(stage==='floor'||stage==='staged')&&insidePair)tasks.push({x:position?.x??-8.45,z:position?.z??28.65,text:'Nimm Hammer und Feder auf.'});
   }else if(stage==='table'||stage==='floor'&&insidePair)tasks.push({x:position?.x??-8.45,z:position?.z??28.65,text:'Nimm Hammer und Feder für den Versuch draussen auf.'});
   else if(stage==='held')tasks.push({x:0,z:BASE.front,text:'Gehe mit Hammer und Feder zur Luftschleuse. Lege sie dort auf die Ablage.'});
  }
  if(moonProgress.complete&&!computer?.readComplete)tasks.push({x:-8.38,z:22.35,text:'Lies den Mondbericht am Auswertungs-PC und bestätige ihn.'});
  // Do an available indoor task before sending a child out again. In
  // particular, never ask to go outside simply because analyses are missing.
  const hint=nearestTask(p,tasks,'');if(hint)return hint;
  if(needOutside||normalBag().length||(!fall?.complete&&fall?.position&&outsideAt(fall.position)))return 'Gehe zur Luftschleuse und ziehe den Raumanzug an.';
  if(moonProgress.delivered<3)return 'Warte, bis die Probenluken die Gesteine übertragen haben.';
  if(moonProgress.analyses<3)return 'Gehe zu den Handschuhkästen hinten im Labor. Untersuche die noch offenen Proben.';
  if(!solar?.complete)return 'Warte, bis die Solarpanels zur Sonne ausgerichtet sind.';
  return 'Gehe zur Treppe am Ende der Basis.';
 }
 engine.setTaskProvider(p=>{
  if(mars){
   if(inCabin()&&marsDeposited&&visitedRovers.size===ground.length)return 'Beantworte die Abschlussfrage am Ausgang.';
   if(inCabin()&&bag.size)return 'Klicke das Analysegerät oder den Handschuhkasten an, um die Marsprobe abzulegen.';
   const tasks=[...ground.map(m=>({x:m.x,z:m.z,done:()=>visitedRovers.has(m.name),text:'Gehe zu '+m.name+' und klicke das Modell an.'})),
    ...science.map(ex=>({x:ex.meta.x,z:ex.meta.z,done:()=>marsDeposited||bag.size>0,text:'Sammle eine Marsgesteinsprobe.'})),
    {x:0,z:25,done:()=>marsDeposited||!bag.size,text:'Bringe die Probe zurück zum Analysegerät.'}];
   if(!outsideAt(p)&&!inCabin())return 'Bediene die Luftschleuse: öffne nur die freigegebene Tür.';
   return nearestTask(p,tasks,'Kehre zur Marsbasis zurück und löse die Abschlussfrage.');
  }
  return moonHint(p)+'\n'+remaining();
 });
 if(!mars){farewell=buildLunarFarewell(world,engine.camera,notify,()=>departure?.quiz.solved[1]===true);objects.unshift(farewell.entry);}
 const loading=startModelLoading(objects);
 engine.setUpdate(dt=>{for(const ex of objects){if(ex.loaded&&ex.rotating)ex.pivot.rotation.y+=dt*.55;ex.animation?.update(dt);}});
 engine.surfaceFrame=dt=>{base.update(dt);departure?.update(dt);for(const hatch of transfers)hatch.update(dt);notice.update(dt);updateDust?.(dt);if(!mars){
  const active=engine.state==='playing'||engine.state==='escaping';
  if(active){pickup.update(dt);bonusCase?.update(dt);flag?.update(dt,active);for(const station of stations)station.update(dt);}
  solar?.update(dt,active);
  if(solar)base.eclss?.setPower(solar.units.filter(u=>u.phase==='done').length,solar.units.length);
  fall?.update(dt,active);sound?.update(active,lem?.mode!=='ground',dt);if(active)maybeComplete();farewell?.update(dt,active);
  computer?.update();visor.show(wearingSuit&&active);map?.update(active&&!engine.labWork&&!engine.dialogOpen);
 }};
 engine.setCleanup(()=>{flag?.dispose();farewell?.dispose();solar?.dispose();fall?.dispose();lem?.dispose();sound?.dispose();pressure?.dispose();vent?.dispose();pickup?.dispose();visor?.dispose();map?.dispose();computer?.dispose();stations.forEach(s=>s.dispose());loading.stop();notice.dispose();for(const ex of objects)ex.animation?.dispose();world.restore();engine.portalParts.forEach(({object})=>object.visible=true);});
 // A separate render-only zone includes threshold lips; gameplay keeps its
 // original inAirlock()/outsideAt() boundaries and unmodified pressure cycle.
 function renderZone(p){return classifyHabitatRenderZone(p,base,departure,lem,mars);}
 return {renderZone,setSolarWind(experiment){swc=experiment;map?.setSolarWind(experiment);},world,base,objects,physics,loading,bag,transfers,suit,niche,delivered,stations,computer,moonProgress,fall,lem,pickup,departure,solar,bonusCase,launchPad,science,flag,farewell, get wearingSuit(){return wearingSuit;}};
}
