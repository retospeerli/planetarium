import {createEarthTextures,EARTH_TEXTURES,EARTH_CLOUDS} from './earth-textures-v168.js';
import {nearestTask,observationTasks} from './task-guidance.js?v=1.29';
import {tableFrame} from './lab-furniture.js?v=1.27';
import {installWallVideo} from './wall-video.js?v=1.25';
import {THREE,box} from './engine.js?v=5.25';
import {ephemeris,EARTH_KM,MOON_KM,eclToWorld,advance,MAX_DATE} from './ephemeris.js';
import {V,texture,mat,room,panel,button,solarVisual,litMaterial,orientBody,changeDate} from './astro-room.js?v=1.68';
import {EARTH_RADIUS,EARTH_CENTER_Y,SUN_DISPLAY,MOON_DISPLAY,NIGHT_IMAGE,preloadNightImage,nightTexture,softenTerminator,swissParts,installSwissClocks,buildObservationWalls,buildObservationPlatform,buildBernPin,buildMoonExhibit,buildTimeConsole} from './level1-exhibit169.js?v=1.74';
import {buildTelescope,exhibitTable as makeTable,exhibitLabel,quizButton,singleQuiz} from './exhibit-controls174.js?v=1.74';
export const INSTRUCTIONS='Erkunde die fünf Beobachtungsstationen. Betritt den Halbkreis-Tritt, um die Erde zu betrachten. Die vier Uhren zeigen die simulierte Schweizer Ortszeit. Die Sonne ist eine feste Lichtquelle in der Raumecke. Das Mondfernrohr zeigt die Apollo-11-Aufnahme. Die Fragezeichen starten kurze Quizfragen. Danach öffnest du die Tür mit dem Schalter.';
export const PLACEHOLDER=false;
const R=EARTH_RADIUS,KM=R/EARTH_KM;
export const preloadLevel=preloadNightImage;
function meshSphere(r,m){return new THREE.Mesh(new THREE.SphereGeometry(r,128,96),m);}
// Ausschliesslich die vorgeschriebenen Texturen; keine Ersatzkarten.
export const LEVEL1_ASSETS=Object.freeze({
 day:EARTH_TEXTURES.winter,clouds:EARTH_CLOUDS,night:NIGHT_IMAGE,
 moon:'./assets/level3-moon.jpg',sun:'./assets/level3-sun.jpg',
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
export function buildLevel(engine){
 const {root,restore}=room(engine,8.5,310);engine.interactionReach=1.8;engine.camera.position.set(0,1.7,6.8);engine.yaw=0;engine.pitch=.035;engine.applyView();
 buildObservationWalls(root);const clocks=installSwissClocks(root);buildObservationPlatform(root,engine);
 const earthCenter=V(0,EARTH_CENTER_Y,0);const state={date:new Date(),running:true,live:true,speed:1/86400,filter:false};
 let alive=true;const abort=new AbortController();
 const earthTextures=createEarthTextures({renderer:engine.renderer,initialDate:state.date,preload:true});
 const earthDay=earthTextures.get(state.date),cloudMap=earthTextures.clouds(),moonTex=texture(LEVEL1_ASSETS.moon),sunTex=texture(LEVEL1_ASSETS.sun),night=nightTexture();
 for(const t of [earthDay,cloudMap,moonTex,sunTex,night]){t.anisotropy=Math.min(16,engine.renderer.capabilities.getMaxAnisotropy());t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;}
 const earth=new THREE.Group();earth.name='Erde';earth.position.copy(earthCenter);root.add(earth);
 const earthMat=softenTerminator(litMaterial(earthDay,{earth:true,night}));
 const cloudMat=softenTerminator(litMaterial(earthDay,{cloud:cloudMap,cloudOnly:true}));
 cloudMat.uniforms.alpha.value=.85;
 const globe=meshSphere(R,earthMat),clouds=meshSphere(R*1.007,cloudMat);clouds.renderOrder=1;globe.castShadow=true;earth.add(globe,clouds);const bern=buildBernPin(earth);
 // The Moon is a real textured globe at the same diameter ratio as Earth.
 const moonExhibitMat=new THREE.MeshStandardMaterial({map:moonTex,roughness:.92,metalness:0,emissive:0x666666,emissiveMap:moonTex,emissiveIntensity:.24});
 const moonExhibit=meshSphere(MOON_KM*KM,moonExhibitMat);moonExhibit.name='Mondglobus · gleicher Durchmessermassstab';
 const moonTable=makeTable(engine,MOON_DISPLAY.x,MOON_DISPLAY.z,0,1.70,1.28);buildMoonExhibit(moonTable,moonExhibit,2*MOON_KM*KM);
 exhibitLabel(moonTable,'MOND · 3’475 km',0,.81,.47,1.22,.18);
 // The Sun NEVER orbits Earth in this room. It is a stationary illustrative
 // light source; the Earth's astronomical orientation is expressed in its
 // fixed-light reference frame, preserving seasons and local solar time.
 const solar=solarVisual(SUN_DISPLAY.radius,sunTex);solar.root.name='Sonne · feste Lichtquelle';
 solar.root.position.set(SUN_DISPLAY.x,SUN_DISPLAY.y,SUN_DISPLAY.z);root.add(solar.root);
 const glow=solar.root.children.find(o=>o.isSprite);glow.scale.set(5.5,5.5,1);glow.material.color.setHex(0xffffff);glow.material.opacity=.85;
 const fixedDir=solar.root.position.clone().sub(earthCenter).normalize();
 const align=new THREE.Quaternion();
 const light=new THREE.DirectionalLight(0xfff2dd,1.45);root.add(light,light.target);light.target.position.copy(earthCenter);light.position.copy(solar.root.position);
 const observations=observationTasks(engine,[{x:7.85,z:-1.25,action:true,text:"Verändere an der Zeitkonsole die Zeit und beobachte die Erdrotation."},{x:7.85,z:4.45,action:true,text:"Klicke die Sonnenbrille an und betrachte die Sonne in der Raumecke."},{x:-7.40,z:-3.65,action:true,text:"Klicke auf das Fernrohr und betrachte die Apollo-11-Aufnahme."},{x:-7.68,z:4.05,text:"Betrachte Asteroid, Komet und Meteor am Ausstellungstisch."},{x:-4.5,z:-7.70,text:"Betrachte die Erde und ihre Tag- und Nachtseite."}]);
 const refresh=()=>{observations.visit(0);apply();};
 const control=buildTimeConsole(engine,state,refresh,ms=>{state.live=false;changeDate(state,ms);});
 const scope=buildTelescope(engine,{x:-7.40,z:-3.65,yaw:Math.PI/2,onOpen:()=>observations.visit(2)});
 const quizzes=[];
 function questionAt(table,x,z,title,prompt,options,correct,explain,onCorrect){
  quizzes.push(quizButton(engine,table,{x,y:1.10,z,title,action:(source,mark)=>singleQuiz(engine,source,mark,title,prompt,options,correct,explain,onCorrect)}));
 }
 questionAt(moonTable,.57,.46,'Mond','Wie gross ist der Mond im Vergleich zur Erde?',['Ungefähr gleich gross','Durchmesser etwa ein Viertel der Erde','Zehnmal so gross'],1,'Der Mond hat rund 27 % des Erddurchmessers.');
 // The glasses are the actual filter control; no simulated movement of the Sun.
 const stand=makeTable(engine,7.60,4.45,-Math.PI/2,1.9,.97);
 const glasses=new THREE.Group();glasses.position.set(-.28,1.04,.04);glasses.name='Sonnenbeobachtungsbrille';
 const frame=mat(0x161b22,{metalness:.1}),lens=mat(0x191e2b,{roughness:.22});
 for(const x of [-.15,.15]){const f=box(.28,.16,.045,frame,x,0,0);glasses.add(f,box(.225,.115,.047,lens,x,0,.014));}
 glasses.add(box(.08,.035,.04,frame));stand.add(glasses);
 engine.register(glasses,{interactive:true,solid:false,hoverHint:'Sonnenbeobachtungsbrille auf-/absetzen',onClick(){state.filter=!state.filter;observations.visit(1);apply();}});
 exhibitLabel(stand,'Sonnenbeobachtungsbrille',-.20,.81,.33,1.38,.18);
 const filterInfo=panel(.87,.18,'Sonnenfilter AUS');filterInfo.mesh.rotation.x=-Math.PI/2;filterInfo.mesh.position.set(-.25,.813,-.32);stand.add(filterInfo.mesh);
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
 questionAt(scope.table,.86,.36,'Fernrohr','Was erkennst du auf dem Apollo-Foto?',['Wolken und Meere aus Wasser','Krater und dunkle erstarrte Lavaebenen','Eine künstliche Karte'],1,'Die Mondmeere sind grosse dunkle Basaltebenen.');
 const exit=makeTable(engine,3.05,-7.70,0,1.50,.82);exhibitLabel(exit,'Ausgang · Level 2',0,.81,.25,1.20,.18);
 button(engine,exit,0,1.02,'Tür öffnen',()=>{if(observations.complete)engine.completeLevel();else engine.showInteractionNotice('Erkunde zuerst die fünf Beobachtungsstationen.');},{w:1.15,h:.23});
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
  solar.filter(state.filter);
  const swiss=swissParts(state.date);clocks.update(swiss);control.refresh(swiss);
  filterInfo.refresh(state.filter?'Sonnenfilter AN':'Sonnenfilter AUS');
 }
 engine.setTaskProvider(p=>{observations.update();return nearestTask(p,observations.tasks,"Zum Ausgang gehen und die Tür öffnen.");});
 apply();engine.setUpdate(dt=>{pinTime+=dt;bern.update(pinTime);scope.update(dt);quizzes.forEach(q=>q.update(pinTime));moonExhibit.rotation.y+=dt*.06;if(state.running){state.date=state.live?new Date():advance(state.date,dt,state.speed);if(+state.date>=MAX_DATE)state.running=false;apply();}});
 engine.setCleanup(()=>{media.dispose();scope.dispose();alive=false;abort.abort();earthTextures.dispose();[moonTex,sunTex,night].forEach(t=>t.dispose());restore();});
}
