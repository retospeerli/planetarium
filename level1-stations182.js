import {conceptTarget} from './astronomy-concepts187.js';
import {THREE,box} from './engine.js?v=5.25';
import {V,TAU,texture,mat,panel,solarVisual,orientBody} from './astro-room.js?v=1.68';
import {PLANET_INFO} from './astro.js?v=1.65';
import {PLANETS,longPlanetPosition,DAY} from './solar-long-ephemeris.js?v=1.59';
import {AXES,ORBIT_RADII,ORBIT_MODEL_RADII} from './solar-mission.js?v=1.82';
import {buildPlanet,buildAsteroidBelt} from './level3.js?v=1.87';
import {exhibitTable,exhibitLabel} from './exhibit-controls174.js?v=1.74';
import {BENNU_FILE,HRASCHINA_FILE,loadBennu} from './asteroid-model182.js';
import {startModelLoading} from './model-loader.js?v=1.54';
export const GALAXY_FILE='./assets/models/finale/need_some_space.glb';
export const STATION_SITES=Object.freeze({system:[5.94,3.48,-Math.PI/2],galaxy:[-7.58,6.85,Math.PI/2],hraschina:[-7.58,-2.55,Math.PI/2],bennu:[-7.58,.45,Math.PI/2]});
function desk(engine,site,w,d,name){
 const t=exhibitTable(engine,...site,w,d);t.name=name;return t;
}
function lamp(table,x=0){const l=new THREE.SpotLight(0xfff4e6,32,4,.55,.6,1.8);l.position.set(x,2.45,.8);l.target.position.set(x,1.05,-.1);table.add(l,l.target);}
export const MINI_ORBIT_MODES=Object.freeze({scale:0,view:1});
export const MINI_COMPRESSED_RADII=Object.freeze([.24,.45,.66,.86,1.11,1.40,1.67,1.90]);
const MINI_VIEW_RADII=[.027,.040,.045,.035,.085,.078,.054,.054];
export function buildMiniSystem(engine,earthTextures,sunTex,{onSwitch=()=>{}}={}){
 // Same planet assets, orbital epochs and periods as Level 3. Mode 1 has
 // exact relative AU distances; mode 2 expands the inner orbits for inspection.
 const table=desk(engine,STATION_SITES.system,4.32,4.68,'Sonnensystem · Tischmodell'),group=new THREE.Group();group.position.set(0,.95,-.235);table.add(group);
 const k=1.90/ORBIT_RADII.at(-1),owned=[],now=new Date(),images=Object.fromEntries(PLANETS.map(key=>{
  const info=PLANET_INFO[key],load=url=>{const t=texture(url);owned.push(t);return t;};
  return [key,{day:key==='Earth'?earthTextures.get(now):load(info.texture),...(key==='Earth'?{seasons:earthTextures,cloud:earthTextures.clouds()}:{}),...(key==='Venus'?{atmosphere:load(info.atmosphere)}:{}),...(key==='Saturn'?{ring:load(info.ring)}:{})}];
 }));
 const base=new THREE.Mesh(new THREE.CylinderGeometry(2.015,2.015,.035,128),mat(0x17232d,{roughness:.9,metalness:.15}));base.position.y=-.134;group.add(base);
 const sun=solarVisual(.105*k,sunTex);sun.filter(true);group.add(sun.root);
 let mode=0;
 const bodies=PLANETS.map((key,i)=>{
  const r=ORBIT_MODEL_RADII[i]*k,p=buildPlanet(group,key,r,images[key]),factor=ORBIT_RADII[i]/AXES[key]*k;
  const points=Array.from({length:129},(_,j)=>{const q=longPlanetPosition(key,now,TAU*j/128);return V(q.x*factor,-.112,-q.y*factor);});
  const track=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x90afc7,transparent:true,opacity:.78}));group.add(track);
  const marker=new THREE.Mesh(new THREE.RingGeometry(.006,.011,24),new THREE.MeshBasicMaterial({color:0xb2e8ff,side:THREE.DoubleSide,toneMapped:false}));marker.rotation.x=-Math.PI/2;group.add(marker);
  const connector=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(),V()]),new THREE.LineBasicMaterial({color:0xa3bdd2,transparent:true,opacity:.5}));group.add(connector);
  return {...p,factor,scaleFactor:factor,viewFactor:MINI_COMPRESSED_RADII[i]/AXES[key],viewRadius:MINI_VIEW_RADII[i],originalRadius:r,track,marker,connector};
 });
 const belts=[new THREE.Group(),new THREE.Group()];group.add(...belts);
 const actualBelt=buildAsteroidBelt(belts[0],{scaleFactor:k,count:88});
 // In the compressed view the belt must stay BETWEEN the new Mars/Jupiter
 // paths, not cover either orbit. Independent instanced rocks and real periods.
 const dust=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),mat(0x898176,{roughness:1,flatShading:true}),280);
 dust.name='Asteroidengürtel · vergrösserte Ansicht';dust.frustumCulled=false;dust.raycast=()=>{};belts[1].add(dust);
 const seed=(i)=>{let x=Math.imul(i+3,1664525)+1013904223;return ((x^(x>>>15))>>>0)/4294967295;};
 const asteroids=Array.from({length:280},(_,i)=>({r:.969+.044*seed(i*193),a:TAU*seed(i*971),period:1050+1050*seed(i*2077),size:.002+seed(i*435)**2*.004}));
 const dummy=new THREE.Object3D();const viewBelt={update(date){const days=(+date-Date.UTC(2000,0,1,12))/DAY;asteroids.forEach((p,i)=>{const a=p.a+TAU*(days%p.period)/p.period;dummy.position.set(Math.cos(a)*p.r,0,-Math.sin(a)*p.r);dummy.rotation.set(a*1.6,a,0);dummy.scale.set(p.size,p.size*.72,p.size*1.2);dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);});dust.instanceMatrix.needsUpdate=true;}};
 const beltModels=[actualBelt,viewBelt];belts[1].visible=false;
 let clock=+now,throttle=0;
 const keys=[];
 function modeKey(x,title,subtitle,index){
  const g=new THREE.Group();g.name=title;g.position.set(x,.806,2.13);table.add(g);
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.25,.036,.30),mat(0x263c4b,{metalness:.38,roughness:.50}));body.position.y=.018;g.add(body);
  const c=document.createElement('canvas');c.width=768;c.height=184;const ctx=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;owned.push(t);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1.20,.263),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));face.rotation.x=-Math.PI/2;face.position.y=.038;g.add(face);
  const sync=()=>{ctx.fillStyle=mode===index?'#245579':'#162a37';ctx.fillRect(0,0,768,184);ctx.fillStyle=mode===index?'#75caff':'#647c8b';ctx.fillRect(0,0,768,6);ctx.fillStyle='#f3f9fe';ctx.font='650 53px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,384,65,720);ctx.fillStyle='#b0ccde';ctx.font='500 31px system-ui';ctx.fillText(subtitle,384,128,720);t.needsUpdate=true;};
  engine.register(g,{solid:false,interactive:true,hoverHint:title,onClick:()=>setMode(index)});keys.push({g,sync});return g;
 }
 function setMode(index){
  if(index!==0&&index!==1)return;
  mode=index;sun.root.scale.setScalar(mode?6.5:1);
  for(const b of bodies){
   b.factor=mode?b.viewFactor:b.scaleFactor;b.anchor.scale.setScalar(mode?b.viewRadius/b.originalRadius:1);
   const s=b.factor/b.scaleFactor;b.track.scale.set(s,1,s);b.marker.scale.setScalar(mode?1.8:1);
  }
  belts.forEach((g,i)=>g.visible=i===mode);keys.forEach(k=>k.sync());update(0);if(mode===1)onSwitch();
 }
 modeKey(-1.38,'Massstäbliche Bahnen','Relative Abstände zur Sonne',0);
 modeKey(.02,'Planeten & Bewegung','Abstände verkürzt · Planeten grösser',1);
 function update(dt){clock+=dt*DAY*(mode===1?12:3);throttle+=dt;if(throttle<.05&&dt!==0)return;throttle=0;const date=new Date(clock),season=new Date();
  for(const b of bodies){const q=longPlanetPosition(b.key,date);b.anchor.position.set(q.x*b.factor,0,-q.y*b.factor);b.marker.position.set(b.anchor.position.x,-.111,b.anchor.position.z);const a=b.connector.geometry.attributes.position;a.setXYZ(0,b.anchor.position.x,-.111,b.anchor.position.z);a.setXYZ(1,b.anchor.position.x,0,b.anchor.position.z);a.needsUpdate=true;b.connector.geometry.computeBoundingSphere();b.update(date,b.anchor.position.clone().negate().applyAxisAngle(V(0,1,0),table.rotation.y).normalize(),engine.camera.position,season);}
  beltModels[mode].update(date,date);orientBody(sun.surface,'Sun',date);
 }
 setMode(0);return {table,group,sun,bodies,keys,setMode,get mode(){return mode;},update,dispose(){owned.forEach(t=>t.dispose());}};
}
export function buildObjectStations(engine,quiz,loadModels=startModelLoading){
 let alive=true;const abort=new AbortController();
 function create(site,name,file,kind,size,quizArgs){
  const table=desk(engine,site,2.08,1.28,name);lamp(table,-.20);
  const pivot=new THREE.Group();pivot.name=name+' · 3D-Modell';pivot.position.set(-.23,.83,-.11);table.add(pivot);
  const plaque=panel(1.38,.20,[kind,name]);const label=plaque.mesh;label.name=kind+' · '+name;label.rotation.x=-Math.PI/2;label.position.set(-.24,.811,.48);table.add(label);
  plaque.refresh([kind,name],'#e4e5de','#20303b');
  conceptTarget(engine,label,quizArgs[0],name);
  const status={refresh(message,error){if(error){console.error(name,message);plaque.refresh([kind,name,'Originalmodell fehlt'],'#eee8db','#382c29');}else plaque.refresh([kind,name],'#e4e5de','#20303b');}};
  quiz(table,.78,.40,...quizArgs);
  const ex={table,pivot,label,status,meta:{file,name,size,width:1.58,depth:.98,height:.8,miniature:true,groundModel:true,credit:'Originalmodell · Benutzerupload'},update(dt){pivot.rotation.y+=dt*.12;},onModelLoaded(gltf){gltf.scene.traverse(o=>{if(o.isMesh)o.raycast=THREE.Mesh.prototype.raycast;});}};
  const pick=new THREE.Mesh(new THREE.BoxGeometry(Math.min(1.36,size),Math.min(.66,size),Math.min(.94,size)),new THREE.MeshBasicMaterial({visible:false}));pick.position.y=Math.min(.66,size)/2;pivot.add(pick);conceptTarget(engine,pick,quizArgs[0],name);
  conceptTarget(engine,pivot,quizArgs[0],name);return ex;
 }
 const galaxy=create(STATION_SITES.galaxy,'Milchstrasse',GALAXY_FILE,'Galaxie',1.30,['Galaxie','Was ist eine Galaxie?',['Ein Stern mit seinen Planeten','Eine riesige Ansammlung von Sternen, Gas und Staub','Ein einzelnes Sternbild aus wenigen benachbarten Sternen'],1,'Eine Galaxie enthält sehr viele Sterne; unser Sonnensystem ist nur ein kleiner Teil der Milchstrasse.']);
 // The original finale model already contains the galaxy material and particles.
 galaxy.onModelLoaded=()=>{galaxy.pivot.position.y=1.03;};
 const black=new THREE.MeshBasicMaterial({color:0x000000,toneMapped:false});
 const surround=new THREE.Group();surround.name='Milchstrasse · lichtschluckender schwarzer Hintergrund';galaxy.table.add(surround);
 surround.add(box(2.04,.008,1.24,black,0,.804,0),box(2.04,1.46,.035,black,0,1.54,-.60));
 for(const side of [-1,1])surround.add(box(.035,.76,1.20,black,side*1.0,1.20,0));
 // The front is a low black rim; the top is completely open.
 surround.add(box(2.04,.085,.025,black,0,.855,.61));
 const hraschina=create(STATION_SITES.hraschina,'Hraschina',HRASCHINA_FILE,'Eisenmeteorit',.64,['Meteorit','Weshalb ist Hraschina ein Meteorit?',['Weil das Objekt die Erdoberfläche erreicht hat','Weil es die Sonne zwischen Mars und Jupiter umkreist','Weil es eine Lichtspur in der Atmosphäre war'],0,'Ein Meteorit ist ein Rest eines Weltraumkörpers, der eine Oberfläche erreicht.']);
 const bennu=create(STATION_SITES.bennu,'Bennu',BENNU_FILE,'Asteroid',.64,['Asteroid','Was unterscheidet Bennu von Hraschina?',['Bennu ist ein Körper im Weltraum, Hraschina ein auf der Erde gefundener Meteorit','Bennu ist ein Mond, Hraschina ein Zwergplanet','Bennu ist eine Lichtspur, Hraschina ein Asteroid im All'],0,'Bennu umkreist die Sonne. Hraschina hat die Erdoberfläche erreicht.']);
 const loading=loadModels([galaxy,hraschina],{concurrency:1,decoderWorkers:1});
 void loadBennu(bennu.pivot,{size:.64,maxDiameter:.83,signal:abort.signal,alive:()=>alive}).then(mesh=>{bennu.loaded=!!mesh;}).catch(e=>{if(alive)bennu.status.refresh(e.message,true);});
 return {galaxy,hraschina,bennu,update(dt){[galaxy,hraschina,bennu].forEach(o=>o.update(dt));},dispose(){alive=false;abort.abort();loading?.stop();}};
}
