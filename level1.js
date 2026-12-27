import {createEarthTextures,EARTH_TEXTURES,EARTH_CLOUDS} from './earth-textures-v168.js';
import {nearestTask,observationTasks} from './task-guidance.js?v=1.29';
import {tableFrame} from './lab-furniture.js?v=1.27';
import {installWallVideo} from './wall-video.js?v=1.25';
import {THREE,box} from './engine.js?v=5.25';
import {ephemeris,EARTH_KM,MOON_KM,eclToWorld,advance,MAX_DATE} from './ephemeris.js';
import {V,texture,mat,room,panel,button,litMaterial,orientBody,changeDate} from './astro-room.js?v=1.68';
import {EARTH_RADIUS,EARTH_CENTER_Y,SUN_DISPLAY,MOON_DISPLAY,NIGHT_IMAGE,preloadNightImage,nightTexture,softenTerminator,swissParts,installSwissClocks,buildObservationWalls,buildCityPins,buildMoonExhibit,buildTimeConsole} from './level1-exhibit169.js?v=1.79';
import {exhibitTable as makeTable,exhibitLabel,quizButton,singleQuiz} from './exhibit-controls174.js?v=1.74';
import {buildStandingSolarFilter,FILTER} from './solar-filter177.js?v=1.79';
import {buildDobsonian,buildStarsExhibit,DOBSONIAN_SITE} from './level1-extras178.js?v=1.79';
import {createFlightCollision,installJetpack} from './planet-jetpack175.js?v=1.79';
export const INSTRUCTIONS='Erkunde die sechs Beobachtungsstationen. Mit dem Jetpack kannst du die Erde aus der Luft betrachten (F: zurück zur Ablage). Vier Uhren zeigen die simulierte Ortszeit in Bern, Sydney, Rio de Janeiro und San Francisco. Die Sonne ist eine feste Lichtquelle in der Raumecke. Betrachte sie durch den Sonnenfilter. Das Mondfernrohr zeigt die Apollo-11-Aufnahme. Das Sternenquiz führt von Sternen allgemein zur Sonne. Nach den sechs Beobachtungen öffnet sich der Ausgang automatisch, sobald du dich ihm näherst.';
export const PLACEHOLDER=false;
const R=EARTH_RADIUS,KM=R/EARTH_KM;
export const preloadLevel=preloadNightImage;
function meshSphere(r,m){return new THREE.Mesh(new THREE.SphereGeometry(r,128,96),m);}
// Ausschliesslich die vorgeschriebenen Texturen; keine Ersatzkarten.
export const LEVEL1_ASSETS=Object.freeze({
 day:EARTH_TEXTURES.winter,clouds:EARTH_CLOUDS,night:NIGHT_IMAGE,
 moon:'./assets/level1/lroc_color_poles_2k.webp',sun:'./assets/level3-sun.jpg',
 bennu:'./assets/models/Asteroid 101955 Bennu.stl',comet:'./assets/kometen.jpg',meteor:'./assets/meteor.jpg'
});
function exhibitTable(engine){
 const g=new THREE.Group();g.name='Ausstellungstisch · Asteroid, Komet, Meteor';g.position.set(-7.68,0,4.05);g.rotation.y=Math.PI/2;
 const base=tableFrame(5.05,1.05,.80,{topColor:0x9baab2});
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
}
async function addBennu(table,alive,signal,status){
 let geo=null;
 try{
  const {STLLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/STLLoader.js');
  if(!alive())return;
  const url=new URL(LEVEL1_ASSETS.bennu,document.baseURI),res=await fetch(url,{signal});
  if(!res.ok)throw new Error(`HTTP ${res.status} ${res.statusText}`);
  const data=await res.arrayBuffer();if(!alive())return;
  geo=new STLLoader().parse(data);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x888888,roughness:.93,metalness:0}));mesh.name='Asteroid Bennu';
  mesh.rotation.x=-Math.PI/2;mesh.updateMatrixWorld(true);
  let b=new THREE.Box3().setFromObject(mesh),size=b.getSize(V()),max=Math.max(size.x,size.y,size.z);
  if(!(max>0&&Number.isFinite(max)))throw new Error('Ungültige Modellabmessungen');
  mesh.scale.setScalar(.45/max);mesh.updateMatrixWorld(true);b=new THREE.Box3().setFromObject(mesh);const c=b.getCenter(V());
  mesh.position.set(-1.67-c.x,.80-b.min.y,-.05-c.z);mesh.castShadow=mesh.receiveShadow=true;table.add(mesh);
  status.refresh(['Asteroid Bennu','Ein kleiner Himmelskörper aus Gestein.']);
 }catch(e){geo?.dispose();if(alive()){status.refresh(['Bennu: Modell fehlt / Ladefehler',String(e.message||e)],'#482b25','#ffe3d6');console.error('Level 1: STLLoader',LEVEL1_ASSETS.bennu,e);}}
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
 const globe=meshSphere(R,earthMat),clouds=meshSphere(R*1.007,cloudMat);clouds.renderOrder=1;globe.castShadow=true;earth.add(globe,clouds);const axis=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,2*R+.64,16),new THREE.MeshBasicMaterial({color:0xef2929,toneMapped:false}));axis.name='Erdachse · rot';axis.raycast=()=>{};earth.add(axis);const pins=buildCityPins(earth);
 // The Moon is a real textured globe at the same diameter ratio as Earth.
 const moonExhibitMat=new THREE.MeshStandardMaterial({map:moonTex,roughness:.92,metalness:0,emissive:0x666666,emissiveMap:moonTex,emissiveIntensity:.24});
 const moonExhibit=meshSphere(MOON_KM*KM,moonExhibitMat);moonExhibit.name='Mondglobus · gleicher Durchmessermassstab';
 const moonTable=makeTable(engine,MOON_DISPLAY.x,MOON_DISPLAY.z,0,1.70,1.28);buildMoonExhibit(moonTable,moonExhibit,2*MOON_KM*KM);
 exhibitLabel(moonTable,'MOND · 3’475 km',0,.81,.47,1.22,.18);
 // The Sun NEVER orbits Earth in this room. It is a stationary illustrative
 // light source; the Earth's astronomical orientation is expressed in its
 // fixed-light reference frame, preserving seasons and local solar time.
 const sunPos=V(SUN_DISPLAY.x,SUN_DISPLAY.y,SUN_DISPLAY.z);
 const fixedDir=sunPos.clone().sub(earthCenter).normalize();
 const align=new THREE.Quaternion();
 const light=new THREE.DirectionalLight(0xfff2dd,1.45);root.add(light,light.target);light.target.position.copy(earthCenter);light.position.copy(sunPos);
 const observations=observationTasks(engine,[{x:7.85,z:-1.25,action:true,text:"Verändere an der Zeitkonsole die Zeit und beobachte die Erdrotation."},{x:FILTER.x,z:FILTER.z,action:true,text:"Betrachte die Sonne durch den freistehenden Filter."},{x:DOBSONIAN_SITE.x,z:DOBSONIAN_SITE.z,action:true,text:"Klicke auf das Fernrohr und betrachte die Apollo-11-Aufnahme."},{x:-7.68,z:4.05,text:"Betrachte Asteroid, Komet und Meteor am Ausstellungstisch."},{x:-4.5,z:-7.70,text:"Betrachte die Erde und ihre Tag- und Nachtseite."},{x:3.05,z:-7.70,action:true,text:"Löse das Quiz über Sterne und unsere Sonne."}]);
 const solar=buildStandingSolarFilter(root,engine,SUN_DISPLAY.radius,sunPos,sunTex,()=>observations.visit(1));
 const refresh=()=>{observations.visit(0);apply();};
 const control=buildTimeConsole(engine,state,refresh,ms=>{state.live=false;changeDate(state,ms);});
 const scope=buildDobsonian(engine,{onOpen:()=>observations.visit(2),loadModels});
 const quizzes=[];
 function questionAt(table,x,z,title,prompt,options,correct,explain,onCorrect){
  quizzes.push(quizButton(engine,table,{x,y:1.10,z,title,action:(source,mark)=>singleQuiz(engine,source,mark,title,prompt,options,correct,explain,onCorrect)}));
 }
 questionAt(moonTable,.57,.46,'Mond','Wie gross ist der Mond im Vergleich zur Erde?',['Ungefähr gleich gross','Durchmesser etwa ein Viertel der Erde','Zehnmal so gross'],1,'Der Mond hat rund 27 % des Erddurchmessers.');
 // The filter itself is the observation station; retain the Sun quiz.
 const stand=makeTable(engine,7.60,4.45,-Math.PI/2,1.9,.97);
 exhibitLabel(stand,'Sonne · Filterbeobachtung',-.20,.81,.33,1.38,.18);
 questionAt(stand,.63,.33,'Sonne','Was bewegt sich im Tagesverlauf wirklich?',['Die Sonne kreist um die Erde','Die Erde dreht sich um ihre eigene Achse','Die Erde bleibt stehen'],1,'Die Erdrotation lässt die Sonne scheinbar am Himmel wandern.');
 // Flat tabletop labels, no bulky freestanding quiz boxes.
 const earthSign=makeTable(engine,-4.50,-7.70,0,2.52,.91);
 exhibitLabel(earthSign,'Erde · Tag und Nacht',-.32,.81,.30,1.65,.18);
 questionAt(earthSign,.85,.30,'Tag und Nacht','Warum gibt es Tag und Nacht?',['Die Erde dreht sich.','Wolken schalten das Sonnenlicht aus.','Die Sonne erlischt jede Nacht.'],0,'Immer ungefähr eine Hälfte der Erde wird von der Sonne beleuchtet.');
 const table=exhibitTable(engine);
 const bennuStatus=panel(1.37,.22,['Asteroid Bennu','Modell wird geladen …']);bennuStatus.mesh.rotation.x=-Math.PI/2;bennuStatus.mesh.position.set(-1.67,.812,.34);table.add(bennuStatus.mesh);
 void addBennu(table,()=>alive,abort.signal,bennuStatus);
 exhibitLabel(table,'Komet',0,.81,.34,1.24,.18);pictureFrame(table,0,LEVEL1_ASSETS.comet,()=>alive);
 exhibitLabel(table,'Meteor · Sternschnuppe',1.67,.81,.34,1.45,.18);pictureFrame(table,1.67,LEVEL1_ASSETS.meteor,()=>alive);
 questionAt(table,-.86,.37,'Kleinkörper','Was ist eine Sternschnuppe?',['Ein kleiner Stern, der herunterfällt','Eine Lichtspur beim Eintritt eines Körpers in die Erdatmosphäre','Ein Mondkrater'],1,'Ein Meteoroid erhitzt beim Atmosphäreneintritt seine Umgebung und erzeugt eine leuchtende Spur.');
 questionAt(scope.table,.78,.39,'Fernrohr','Was erkennst du auf dem Apollo-Foto?',['Wolken und Meere aus Wasser','Krater und dunkle erstarrte Lavaebenen','Eine künstliche Karte'],1,'Die Mondmeere sind grosse dunkle Basaltebenen.');
 const stars=buildStarsExhibit(engine,sunTex,()=>observations.visit(5));
 const collision=createFlightCollision({engine,planets:[{anchor:earth,r:R,key:'Earth'},{anchor:moonExhibit,r:MOON_KM*KM,key:'Moon'}],sunObjects:[solar.surface]});
 const jetpack=installJetpack(engine,root,collision,{halfX:8.5,halfZ:8.5,dock:{x:6.95,z:7.48,yaw:Math.PI},ceiling:5.65,cruise:5.10});
 let previousFrameStamp=null;const previousFrame=engine.surfaceFrame;engine.surfaceFrame=dt=>{previousFrame?.(dt);jetpack.update(dt);previousFrameStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;};
 const media=installWallVideo(engine,{videoSrc:'./assets/video1.mp4',videoTitle:'VIDEO 1',wallZ:8.30,mountOnRail:false});
 let pinTime=0;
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
 engine.setTaskProvider(p=>{if(jetpack.mode!=='docked')return "Erkunde die Erde und den Mond mit dem Jetpack. F: zurück zur Ablage.";observations.update();if(observations.complete&&Math.abs(p.x)<1.65&&p.z<-6.55){engine.completeLevel();return null;}return nearestTask(p,observations.tasks,"Gehe zur Ausgangstür. Sie öffnet sich automatisch.");});
 apply();engine.setUpdate(dt=>{pinTime+=dt;pins.forEach(pin=>pin.update(pinTime));solar.update();scope.update(dt);stars.update(dt,pinTime);quizzes.forEach(q=>q.update(pinTime));moonExhibit.rotation.y+=dt*.06;if(state.running){const elapsed=Number.isFinite(engine.lastFrame)&&previousFrameStamp!==null?Math.max(0,(engine.lastFrame-previousFrameStamp)/1000):dt;state.date=state.live?new Date():advance(state.date,elapsed,state.speed);if(+state.date>=MAX_DATE)state.running=false;apply();}});
 engine.setCleanup(()=>{engine.surfaceFrame=previousFrame;jetpack.dispose();media.dispose();scope.dispose();alive=false;abort.abort();earthTextures.dispose();[moonTex,sunTex,night].forEach(t=>t.dispose());restore();});
}
