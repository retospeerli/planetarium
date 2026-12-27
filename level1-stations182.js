import {THREE} from './engine.js?v=5.25';
import {V,TAU,texture,mat,panel,solarVisual,orientBody} from './astro-room.js?v=1.68';
import {PLANET_INFO} from './astro.js?v=1.65';
import {PLANETS,longPlanetPosition,DAY} from './solar-long-ephemeris.js?v=1.59';
import {AXES,ORBIT_RADII,ORBIT_MODEL_RADII} from './solar-mission.js?v=1.82';
import {buildPlanet,buildAsteroidBelt} from './level3.js?v=1.82';
import {exhibitTable,exhibitLabel} from './exhibit-controls174.js?v=1.74';
import {BENNU_FILE,HRASCHINA_FILE,loadBennu} from './asteroid-model182.js';
import {startModelLoading} from './model-loader.js?v=1.54';
export const GALAXY_FILE='./assets/models/finale/need_some_space.glb';
export const STATION_SITES=Object.freeze({system:[4.85,3.85,0],galaxy:[-7.58,6.85,Math.PI/2],hraschina:[-7.58,-2.55,Math.PI/2],bennu:[-7.58,.45,Math.PI/2]});
function desk(engine,site,w,d,name){
 const t=exhibitTable(engine,...site,w,d);t.name=name;return t;
}
function lamp(table,x=0){const l=new THREE.SpotLight(0xfff4e6,32,4,.55,.6,1.8);l.position.set(x,2.45,.8);l.target.position.set(x,1.05,-.1);table.add(l,l.target);}
export function buildMiniSystem(engine,earthTextures,sunTex){
 // Exact same planets, maps, asteroid belt and AU ratios as Level 3.
 const table=desk(engine,STATION_SITES.system,3.65,3.65,'Sonnensystem · Tischmodell'),group=new THREE.Group();group.position.set(0,1.04,-.10);table.add(group);
 const k=.089,owned=[],now=new Date(),images=Object.fromEntries(PLANETS.map(key=>{
  const info=PLANET_INFO[key],load=url=>{const t=texture(url);owned.push(t);return t;};
  return [key,{day:key==='Earth'?earthTextures.get(now):load(info.texture),...(key==='Earth'?{seasons:earthTextures,cloud:earthTextures.clouds()}:{}),...(key==='Venus'?{atmosphere:load(info.atmosphere)}:{}),...(key==='Saturn'?{ring:load(info.ring)}:{})}];
 }));
 const base=new THREE.Mesh(new THREE.CylinderGeometry(1.60,1.60,.035,128),mat(0x17232d,{roughness:.9,metalness:.15}));base.position.y=-.207;group.add(base);
 const sun=solarVisual(.105*k,sunTex);sun.filter(true);group.add(sun.root);
 const bodies=PLANETS.map((key,i)=>{
  const p=buildPlanet(group,key,ORBIT_MODEL_RADII[i]*k,images[key]);const factor=ORBIT_RADII[i]/AXES[key]*k;
  const points=Array.from({length:129},(_,j)=>{const q=longPlanetPosition(key,now,TAU*j/128);return V(q.x*factor,-.183,-q.y*factor);});
  const track=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x90afc7,transparent:true,opacity:.8}));group.add(track);
  // Fine marker at the orbit plane for the tiny inner bodies.
  const marker=new THREE.Mesh(new THREE.RingGeometry(.006,.011,24),new THREE.MeshBasicMaterial({color:0xb2e8ff,side:THREE.DoubleSide,toneMapped:false}));marker.rotation.x=-Math.PI/2;group.add(marker);
  const connector=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(),V()]),new THREE.LineBasicMaterial({color:0xa3bdd2,transparent:true,opacity:.5}));group.add(connector);
  return {...p,factor,marker,connector};
 });
 const belt=buildAsteroidBelt(group,{scaleFactor:k,count:130});let clock=+now,throttle=0;
 exhibitLabel(table,'SONNENSYSTEM · Bahnabstände im Massstab',-.27,.81,1.65,2.65,.19);
 function update(dt){clock+=dt*DAY*3;throttle+=dt;if(throttle<.05&&dt!==0)return;throttle=0;const date=new Date(clock),season=new Date();
  for(const b of bodies){const q=longPlanetPosition(b.key,date);b.anchor.position.set(q.x*b.factor,0,-q.y*b.factor);b.marker.position.set(b.anchor.position.x,-.18,b.anchor.position.z);const a=b.connector.geometry.attributes.position;a.setXYZ(0,b.anchor.position.x,-.18,b.anchor.position.z);a.setXYZ(1,b.anchor.position.x,0,b.anchor.position.z);a.needsUpdate=true;b.connector.geometry.computeBoundingSphere();b.update(date,b.anchor.position.clone().negate().normalize(),engine.camera.position,season);}
  belt.update(date,date);orientBody(sun.surface,'Sun',date);
 }
 update(0);return {table,group,bodies,update,dispose(){owned.forEach(t=>t.dispose());}};
}
export function buildObjectStations(engine,quiz,loadModels=startModelLoading){
 let alive=true;const abort=new AbortController();
 function create(site,name,file,kind,size,quizArgs){
  const table=desk(engine,site,2.08,1.28,name);lamp(table,-.20);
  const pivot=new THREE.Group();pivot.name=name+' · 3D-Modell';pivot.position.set(-.23,.83,-.11);table.add(pivot);
  const plaque=panel(1.38,.20,[kind,name]);const label=plaque.mesh;label.name=kind+' · '+name;label.rotation.x=-Math.PI/2;label.position.set(-.24,.811,.48);table.add(label);
  plaque.refresh([kind,name],'#e4e5de','#20303b');
  const status={refresh(message,error){if(error){console.error(name,message);plaque.refresh([kind,name,'Originalmodell fehlt'],'#eee8db','#382c29');}else plaque.refresh([kind,name],'#e4e5de','#20303b');}};
  quiz(table,.78,.40,...quizArgs);
  return {table,pivot,label,status,meta:{file,name,size,width:1.58,depth:.98,height:.8,miniature:true,groundModel:true,credit:'Originalmodell · Benutzerupload'},update(dt){pivot.rotation.y+=dt*.12;}};
 }
 const galaxy=create(STATION_SITES.galaxy,'Milchstrasse',GALAXY_FILE,'Galaxie',1.30,['Galaxie','Was ist eine Galaxie?',['Ein Stern mit seinen Planeten','Eine riesige Ansammlung von Sternen, Gas und Staub','Ein einzelnes Sternbild aus wenigen benachbarten Sternen'],1,'Eine Galaxie enthält sehr viele Sterne; unser Sonnensystem ist nur ein kleiner Teil der Milchstrasse.']);
 // The original finale model already contains the galaxy material and particles.
 galaxy.onModelLoaded=()=>{galaxy.pivot.position.y=1.03;};
 const hraschina=create(STATION_SITES.hraschina,'Hraschina',HRASCHINA_FILE,'Eisenmeteorit',.64,['Meteorit','Weshalb ist Hraschina ein Meteorit?',['Weil das Objekt die Erdoberfläche erreicht hat','Weil es die Sonne zwischen Mars und Jupiter umkreist','Weil es eine Lichtspur in der Atmosphäre war'],0,'Ein Meteorit ist ein Rest eines Weltraumkörpers, der eine Oberfläche erreicht.']);
 const bennu=create(STATION_SITES.bennu,'Bennu',BENNU_FILE,'Asteroid',.64,['Asteroid','Was unterscheidet Bennu von Hraschina?',['Bennu ist ein Körper im Weltraum, Hraschina ein auf der Erde gefundener Meteorit','Bennu ist ein Mond, Hraschina ein Zwergplanet','Bennu ist eine Lichtspur, Hraschina ein Asteroid im All'],0,'Bennu umkreist die Sonne. Hraschina hat die Erdoberfläche erreicht.']);
 const loading=loadModels([galaxy,hraschina],{concurrency:1,decoderWorkers:1});
 void loadBennu(bennu.pivot,{size:.64,maxDiameter:.83,signal:abort.signal,alive:()=>alive}).then(mesh=>{bennu.loaded=!!mesh;}).catch(e=>{if(alive)bennu.status.refresh(e.message,true);});
 return {galaxy,hraschina,bennu,update(dt){[galaxy,hraschina,bennu].forEach(o=>o.update(dt));},dispose(){alive=false;abort.abort();loading?.stop();}};
}
