import {conceptTarget,conceptQuiz,openConcept} from './astronomy-concepts187.js';
import {buildCometExhibit} from './comet-exhibit183.js';
import {BENNU_FILE} from './asteroid-model182.js';
import {tableQuestionButton} from './table-buttons182.js';
import {buildMiniSystem,buildObjectStations} from './level1-stations182.js?v=1.87';
import {createEarthTextures,EARTH_TEXTURES,EARTH_CLOUDS} from './earth-textures-v168.js';
import {stationTitle,approachPoint,createStationGuide} from './station-guide184.js';
import {tableFrame} from './lab-furniture.js?v=1.27';
import {installWallVideo} from './wall-video.js?v=1.25';
import {THREE,box} from './engine.js?v=5.25';
import {ephemeris,EARTH_KM,MOON_KM,eclToWorld,advance,MAX_DATE} from './ephemeris.js';
import {V,texture,mat,room,panel,button,litMaterial,orientBody,changeDate} from './astro-room.js?v=2.27';
import {EARTH_RADIUS,EARTH_CENTER_Y,SUN_DISPLAY,MOON_DISPLAY,NIGHT_IMAGE,preloadNightImage,nightTexture,softenTerminator,swissParts,installSwissClocks,buildObservationWalls,buildCityPins,buildMoonExhibit,buildTimeConsole} from './level1-exhibit169.js?v=1.79';
import {exhibitTable as makeTable,exhibitLabel,singleQuiz} from './exhibit-controls174.js?v=2.27';
import {buildStandingSolarFilter,FILTER} from './solar-filter177.js?v=1.79';
import {buildDobsonian,buildStarsExhibit,DOBSONIAN_SITE} from './level1-extras178.js?v=1.87';
import {createFlightCollision,installJetpack} from './planet-jetpack175.js?v=1.82';
export const INSTRUCTIONS='Löse die Aufgaben an allen Stationen in beliebiger Reihenfolge. Oben siehst du stets die nächstgelegene noch ungelöste Station. Vier Uhren zeigen die simulierte Ortszeit. Mit dem Jetpack kannst du die Erde aus der Luft betrachten (F: zurück zur Ablage). Nach allen Aufgaben öffnet sich der Ausgang, sobald du dich ihm näherst.';
export const PLACEHOLDER=false;
const R=EARTH_RADIUS,KM=R/EARTH_KM;
export const preloadLevel=preloadNightImage;
function meshSphere(r,m){return new THREE.Mesh(new THREE.SphereGeometry(r,128,96),m);}
// Ausschliesslich die vorgeschriebenen Texturen; keine Ersatzkarten.
export const LEVEL1_ASSETS=Object.freeze({
 day:EARTH_TEXTURES.winter,clouds:EARTH_CLOUDS,night:NIGHT_IMAGE,
 moon:'./assets/level1/lroc_color_poles_2k.webp',sun:'./assets/level3-sun.jpg',
 bennu:BENNU_FILE,comet:'./assets/level1/Halebopp031197.webp',meteor:'./assets/level1/Meteor,_8.5.2016.webp'
});
function exhibitTable(engine){
 const g=new THREE.Group();g.name='Ausstellungstisch · Komet und Meteor';g.position.set(-7.68,0,3.80);g.rotation.y=Math.PI/2;
 const base=tableFrame(2.95,1.05,.80,{topColor:0x9baab2});
 g.add(base);g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(base));return g;
}
// Bilder werden lokal geladen, Seitenverhältnis bleibt erhalten. Bei fehlender
// Datei nur ein lesbarer Dateihinweis, niemals ein erfundenes Ersatzbild.
function pictureFrame(parent,x,file,alive){
 const g=new THREE.Group();g.position.set(x,1.16,-.03);parent.add(g);
 const w=1.24,h=.65;g.add(box(w+.07,h+.07,.06,mat(0x48545b),0,0,-.025));
 const status=panel(w,h,['Bild wird geladen …']);status.mesh.position.z=.009;g.add(status.mesh);
 parent.add(box(.33,.04,.46,mat(0x48545b),x,.82,-.04));
 new THREE.TextureLoader().load(new URL(file,document.baseURI).href,t=>{
  if(!alive()){t.dispose();return;}t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  const aspect=t.image.width/t.image.height,iw=Math.min(w,h*aspect),ih=iw/aspect;
  const image=new THREE.Mesh(new THREE.PlaneGeometry(iw,ih),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));image.position.z=.021;g.add(image);status.mesh.visible=false;
 },undefined,error=>{if(alive()){status.refresh(['Bild fehlt',file.replace('./','')],'#482b25','#ffe3d6');console.error('Level 1: Bild fehlt oder kann nicht geladen werden:',file,error);}});
 return g;
}
export function buildLevel(engine,{loadModels}={}){
 const {root,restore}=room(engine,8.5,310);engine.interactionReach=1.8;engine.camera.position.set(0,1.7,6.8);engine.yaw=0;engine.pitch=.035;engine.applyView();
 buildObservationWalls(root);const clocks=installSwissClocks(root);
 const earthCenter=V(0,EARTH_CENTER_Y,0);const state={date:new Date(),running:true,live:true,speed:1/86400};
 let alive=true;const abort=new AbortController();
 const earthTextures=createEarthTextures({renderer:engine.renderer,initialDate:state.date,preload:true});
 const earthDay=earthTextures.get(state.date),cloudMap=earthTextures.clouds(),moonTex=texture(LEVEL1_ASSETS.moon),sunTex=texture(LEVEL1_ASSETS.sun),night=nightTexture();
 for(const t of [earthDay,cloudMap,moonTex,sunTex,night]){t.anisotropy=Math.min(16,engine.renderer.capabilities.getMaxAnisotropy());t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;}
 const earth=new THREE.Group();earth.name='Erde';earth.position.copy(earthCenter);root.add(earth);
 const earthMat=softenTerminator(litMaterial(earthDay,{earth:true,night}));
 const cloudMat=softenTerminator(litMaterial(earthDay,{cloud:cloudMap,cloudOnly:true}));
 cloudMat.uniforms.alpha.value=.85;
 const globe=meshSphere(R,earthMat),clouds=meshSphere(R*1.007,cloudMat);clouds.renderOrder=1;globe.castShadow=true;earth.add(globe,clouds);const axis=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,2*R+.64,16),new THREE.MeshBasicMaterial({color:0xef2929,toneMapped:false}));axis.name='Erdachse · rot';axis.raycast=()=>{};earth.add(axis);const pins=buildCityPins(earth);conceptTarget(engine,earth,'Tag und Nacht','Erde',4);
 // The Moon is a real textured globe at the same diameter ratio as Earth.
 const moonExhibitMat=new THREE.MeshStandardMaterial({map:moonTex,roughness:.92,metalness:0,emissive:0x666666,emissiveMap:moonTex,emissiveIntensity:.24});
 const moonExhibit=meshSphere(MOON_KM*KM,moonExhibitMat);moonExhibit.name='Mondglobus · gleicher Durchmessermassstab';
 const moonTable=makeTable(engine,-7.56,-6.55,Math.PI/2,3.50,1.34);moonTable.name='Mond · Globus und Fernrohr';
 const moonGroup=buildMoonExhibit(moonTable,moonExhibit,2*MOON_KM*KM);moonGroup.position.x=-.87;conceptTarget(engine,moonExhibit,'Mond','Erdmond');
 exhibitLabel(moonTable,'MOND · 3’475 km',-.98,.81,.49,1.18,.18);
 // The Sun NEVER orbits Earth in this room. It is a stationary illustrative
 // light source; the Earth's astronomical orientation is expressed in its
 // fixed-light reference frame, preserving seasons and local solar time.
 const sunPos=V(SUN_DISPLAY.x,SUN_DISPLAY.y,SUN_DISPLAY.z);
 const fixedDir=sunPos.clone().sub(earthCenter).normalize();
 const align=new THREE.Quaternion();
 const light=new THREE.DirectionalLight(0xfff2dd,1.45);root.add(light,light.target);light.target.position.copy(earthCenter);light.position.copy(sunPos);
 const guide=createStationGuide(),byTable=new Map();
 function stationFor(table){
  if(byTable.has(table))return byTable.get(table);
  const title=table.name.startsWith('Ausstellungstisch')?'Komet & Meteor':table.name==='Sonnensystem · Tischmodell'?'Sonnensystem':table.name;
  const front=table.name==='Sonnensystem · Tischmodell'?2.80:1.15;
  const width=table.name==='Sonnensystem · Tischmodell'?3.7:table===moonTable?3.24:table.name.startsWith('Ausstellungstisch')?2.75:table.name==='Erde · Tag und Nacht'?2.36:table.name==='Sterne · unsere Sonne'?1.72:2.00;
  stationTitle(table,title,{width,y:table.name.startsWith('Ausstellungstisch')?3.02:2.77});
  const station=guide.add(table,{...approachPoint(table,front),title});byTable.set(table,station);return station;
 }
 const timeStation=guide.add('zeit',{x:7.0,z:-1.25,title:'Erdrotation & Ortszeit'});
 const setTimeDone=guide.task(timeStation,'Verändere an der Zeitkonsole die Zeit und beobachte die Erdrotation.');
 const filterStation=guide.add('filter',{x:FILTER.x-.7,z:FILTER.z+.7,title:'Sonnenfilter'});
 const setFilterDone=guide.task(filterStation,'Betrachte die Sonne durch den freistehenden Filter.');
 const solar=buildStandingSolarFilter(root,engine,SUN_DISPLAY.radius,sunPos,sunTex,setFilterDone);conceptTarget(engine,solar.surface,'Sterne – unsere Sonne','Sonne',4);
 const refresh=()=>{setTimeDone();apply();};
 const control=buildTimeConsole(engine,state,refresh,ms=>{state.live=false;changeDate(state,ms);});stationTitle(control.root,'Erdrotation & Ortszeit',{width:3.42});
 const moonStation=stationFor(moonTable);
 const markScope=guide.task(moonStation,'Betrachte die Apollo-11-Aufnahme durch das Mondfernrohr.');
 const scope=buildDobsonian(engine,{onOpen:markScope,loadModels,table:moonTable,localX:.85});
 const quizzes=[];
 function questionAt(table,x,z,title,prompt,options,correct,explain,onCorrect){
  const station=stationFor(table),solved=guide.task(station,'Löse das Quiz: '+title+'.');
  const q=tableQuestionButton(engine,table,{x,y:.805,z,title,action:(source,mark)=>conceptQuiz(engine,title,source,mark,()=>{solved();onCorrect?.();})});
  quizzes.push(q);return q;
 }
 questionAt(moonTable,-.17,.45,'Mond','Wie gross ist der Mond im Vergleich zur Erde?',['Durchmesser etwa halb so gross wie die Erde','Durchmesser etwa ein Viertel der Erde','Durchmesser etwa ein Zehntel der Erde'],1,'Der Mond hat rund 27 % des Erddurchmessers.');
 // The freestanding physical filter remains; its redundant furniture is removed.
 const earthSign=makeTable(engine,-4.50,-7.70,0,2.52,1.15);earthSign.name='Erde · Tag und Nacht';
 exhibitLabel(earthSign,'ERDE · TAG UND NACHT',-.29,.81,.42,1.65,.18);
 questionAt(earthSign,.89,.40,'Tag und Nacht','Warum wandert die Grenze zwischen Tag und Nacht über die Kontinente?',['Weil sich die Erde um ihre Achse dreht','Weil sich die Erdumlaufbahn innerhalb eines Tages stark verändert','Weil die Sonne ihre Leuchtkraft im Tagesverlauf verändert'],0,'Immer ungefähr eine Hälfte der Erde wird von der Sonne beleuchtet.');
 const miniMat=softenTerminator(litMaterial(earthTextures.get(new Date()),{earth:true,night}));
 const miniEarth=meshSphere(.31,miniMat);miniEarth.name='Erde · wolkenlos · aktuelles Browserdatum';miniEarth.position.set(-.25,1.19,-.12);earthSign.add(miniEarth);conceptTarget(engine,miniEarth,'Tag und Nacht','Erde');
 const miniBase=new THREE.Mesh(new THREE.CylinderGeometry(.23,.26,.055,48),mat(0x46545d,{metalness:.38}));miniBase.position.set(-.25,.828,-.12);earthSign.add(miniBase);
 const table=exhibitTable(engine);
 exhibitLabel(table,'Komet · Hale-Bopp',-.79,.81,.36,1.10,.18);const cometPhoto=pictureFrame(table,-.75,LEVEL1_ASSETS.comet,()=>alive);conceptTarget(engine,cometPhoto,'Komet','Hale-Bopp');
 exhibitLabel(table,'Meteor · 8. Mai 2016',.81,.81,.36,1.12,.18);const meteorPhoto=pictureFrame(table,.75,LEVEL1_ASSETS.meteor,()=>alive);conceptTarget(engine,meteorPhoto,'Meteor','Meteor · 8. Mai 2016');
 const comet=buildCometExhibit(engine,table,{loadModels});
 const cometPick=new THREE.Mesh(new THREE.SphereGeometry(.19,16,12),new THREE.MeshBasicMaterial({visible:false}));comet.pivot.add(cometPick);conceptTarget(engine,cometPick,'Komet','67P/Churyumov–Gerasimenko',4);
 questionAt(table,-.36,.36,'Komet');
 questionAt(table,.36,.36,'Meteor');
 questionAt(moonTable,1.47,.45,'Fernrohr','Was erkennst du auf dem Apollo-Foto?',['Wolken und Meere aus Wasser','Krater und dunkle erstarrte Lavaebenen','Dunkle Waldgebiete und Gebirge'],1,'Die Mondmeere sind grosse dunkle Basaltebenen.');
 let markStars=()=>{};const stars=buildStarsExhibit(engine,sunTex,()=>markStars());
 markStars=guide.task(stationFor(stars.table),'Löse das Quiz über Sterne und unsere Sonne.');
 let markSwitch=()=>{};const miniSystem=buildMiniSystem(engine,earthTextures,sunTex,{onSwitch:()=>markSwitch()});
 markSwitch=guide.task(stationFor(miniSystem.table),'Schalte beim Sonnensystem auf «Planeten & Bewegung» um.');
 questionAt(miniSystem.table,1.67,2.13,'Sonnensystem','Was gehört zu unserem Sonnensystem?',['Die Sonne, acht Planeten, ihre Monde und weitere kleine Körper','Alle Sterne, die wir am Nachthimmel sehen','Alle Galaxien, die um die Sonne kreisen'],0,'Das Sonnensystem ist die Sonne mit den Körpern, die sie durch ihre Schwerkraft bindet.');
 const objects=buildObjectStations(engine,questionAt,loadModels);
 conceptTarget(engine,miniSystem.group,'Sonnensystem','Sonnensystem');conceptTarget(engine,miniSystem.sun.surface,'Sterne – unsere Sonne','Sonne');
 for(const b of miniSystem.bodies)conceptTarget(engine,b.anchor,'Planet',new Map([['Mercury','Merkur'],['Venus','Venus'],['Earth','Erde'],['Mars','Mars'],['Jupiter','Jupiter'],['Saturn','Saturn'],['Uranus','Uranus'],['Neptune','Neptun']]).get(b.key),4);
 function updateMiniEarth(){const actual=new Date();miniMat.uniforms.day.value=earthTextures.get(actual);orientBody(miniEarth,'Earth',actual);miniMat.uniforms.sunDir.value.copy(V(...eclToWorld(ephemeris(actual).sun)).normalize());}
 updateMiniEarth();
 const collision=createFlightCollision({engine,planets:[{anchor:earth,r:R,key:'Earth'},{anchor:moonExhibit,r:MOON_KM*KM,key:'Moon'}],sunObjects:[solar.surface]});
 const jetpack=installJetpack(engine,root,collision,{halfX:8.5,halfZ:8.5,dock:{x:6.95,z:7.48,yaw:Math.PI},ceiling:5.65,cruise:5.10});
 let previousFrameStamp=null;const previousFrame=engine.surfaceFrame;engine.surfaceFrame=dt=>{previousFrame?.(dt);jetpack.update(dt);previousFrameStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;};
 const media=installWallVideo(engine,{videoSrc:'./assets/video1.mp4',videoTitle:'VIDEO 1',wallZ:8.30,mountOnRail:false});
 let pinTime=0,miniClock=0;
 function apply(){
  earthMat.uniforms.day.value=earthTextures.get(state.date);
  const eph=ephemeris(state.date),dir=V(...eclToWorld(eph.sun)).normalize();
  orientBody(earth,'Earth',state.date);
  // Rigid change of frame: preserve true solar illumination and axial tilt
  // in Earth-local coordinates while the visible Sun stays fixed.
  align.setFromUnitVectors(dir,fixedDir);earth.quaternion.premultiply(align);
  earthMat.uniforms.sunDir.value.copy(fixedDir);cloudMat.uniforms.sunDir.value.copy(fixedDir);
  for(const material of [earthMat,cloudMat]){material.uniforms.sunCenter.value.copy(solar.root.position);material.uniforms.sunRadius.value=0;material.uniforms.occRadius.value=0;}
  const swiss=swissParts(state.date);clocks.update(state.date);control.refresh(swiss);
 }
 engine.setTaskProvider(p=>{if(guide.complete&&jetpack.mode==='docked'&&Math.abs(p.x)<1.65&&p.z<-6.55){engine.completeLevel();return null;}return guide.summary(p,jetpack.mode==='docked'?'Gehe zur Ausgangstür. Sie öffnet sich automatisch.':'F: Lege das Jetpack ab, dann gehe zur Ausgangstür.');});
 apply();engine.setUpdate(dt=>{pinTime+=dt;miniClock+=dt;if(miniClock>.5){miniClock=0;updateMiniEarth();}miniSystem.update(dt);objects.update(dt);comet.update(dt);pins.forEach(pin=>pin.update(pinTime));solar.update();scope.update(dt);stars.update(dt,pinTime);quizzes.forEach(q=>q.update(pinTime));moonExhibit.rotation.y+=dt*.06;if(state.running){const elapsed=Number.isFinite(engine.lastFrame)&&previousFrameStamp!==null?Math.max(0,(engine.lastFrame-previousFrameStamp)/1000):dt;state.date=state.live?new Date():advance(state.date,elapsed,state.speed);if(+state.date>=MAX_DATE)state.running=false;apply();}});
 engine.setCleanup(()=>{engine.surfaceFrame=previousFrame;jetpack.dispose();media.dispose();scope.dispose();miniSystem.dispose();objects.dispose();comet.dispose();alive=false;abort.abort();earthTextures.dispose();[moonTex,sunTex,night].forEach(t=>t.dispose());restore();});
 return {earth,moonTable,scope,miniEarth,miniSystem,objects,comet,quizzes,jetpack,collision,guide,earthSign};
}
