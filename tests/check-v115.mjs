import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {APOLLO_EXHIBITS,MARS_EXHIBITS,ISS_EXHIBITS} from '../exhibits.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const planet=read('level2.js'),solar=read('level3.js'),moon=read('level4.js'),mars=read('level5.js'),iss=read('level6.js'),world=read('surface-world.js'),loader=read('model-loader.js'),engine=read('engine.js'),index=read('index.html');
assert(planet.includes('PLANETARIUM_HALF=9'));
assert(planet.includes('floorEarthMarker.position.set(earth.position.x,0,earth.position.z)'));
assert(planet.includes('sun,earth,moon,floorEarthMarker,...eclipseStation.bodyRoots'));
assert(solar.includes('HALF=19'));
assert(moon.includes('MOON_HALF=56')&&moon.includes('lifeSize:true,fit:\'height\''));
assert(moon.includes('LUNAR_MODULE_HEIGHT=22*.3048+11*.0254'));
assert(moon.includes('decorate:lunarFootprints'));
assert(mars.includes('MARS_HALF=60')&&mars.includes('worldScale:1'));
assert(iss.includes('ISS_EXHIBITS')&&iss.includes('buildMuseum'));
assert(index.includes('4 · Mond / Apollo')&&index.includes('5 · Mars')&&index.includes('6 · ISS'));
const layout=Function('return '+mars.slice(mars.indexOf('export const ROVER_LAYOUT=')+'export const ROVER_LAYOUT='.length,mars.indexOf(';\n// Existing non-vehicle')))();
assert.deepEqual(layout.map(x=>x.name),['Perseverance','Mars Exploration Rover','Opportunity (MER-B)','Sojourner','Ingenuity']);
assert.equal(layout.filter(x=>x.track).length,4);
assert.equal(layout.find(x=>x.name==='Ingenuity').track,undefined);
assert.equal(layout[0].x,0);assert.equal(layout[0].z,0);assert.equal(layout[0].worldScale,1);
for(let i=0;i<layout.length;i++){
 assert(MARS_EXHIBITS.some(m=>m.name===layout[i].name));
 if(layout[i].track){const {gauge,width,rear,length,pitch}=layout[i].track;assert(gauge>width/2&&rear<0&&length>4&&pitch>0);}
 for(let j=i+1;j<layout.length;j++)assert(Math.hypot(layout[i].x-layout[j].x,layout[i].z-layout[j].z)>5);
}
assert.equal(APOLLO_EXHIBITS.filter(m=>m.name==='Apollo-Mondlandefähre').length,1);assert(ISS_EXHIBITS.length>10);
for(const name of ['moon-regolith','moon-normal','mars-regolith','mars-normal']){
 const b=readFileSync(new URL('../assets/surface/'+name+'.webp',import.meta.url));
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
}
const heightFn=Function(world.slice(world.indexOf('const smooth='),world.indexOf('function texture(')).replaceAll('export ','')+'\nreturn surfaceHeight')();
for(const kind of ['moon','mars']){
 const half=kind==='moon'?20:23,height=heightFn(kind,half,[{x:0,z:0,r:5}]);
 assert.equal(height(0,0),0);assert.equal(height(3,2),0);assert.equal(height(0,-half),0);
 let lo=Infinity,hi=-Infinity;
 for(let x=-100;x<=100;x+=2)for(let z=-100;z<=100;z+=2){
  const h=height(x,z);assert(Number.isFinite(h));lo=Math.min(lo,h);hi=Math.max(hi,h);
  if(Math.hypot(x,z)<=half+2)assert(Math.abs(h)<.06);
 }
 assert(hi-lo>4,'Fernrelief fehlt');
}
assert(world.includes('engine.roomShell.forEach(o=>o.visible=false)')&&world.includes('engine.circularWalk=true'));
assert(world.includes('height(a[0],a[1])+.009')&&read('habitat-level.js').includes('m.onLoaded?.(ex,gltf,world)'));
assert(engine.includes('this.circularWalk=false;this.groundHeight=null')&&engine.includes('Math.hypot(x,z)>edge'));
assert(loader.includes('meta.worldScale??(meta.lifeSize?meta.size/max')&&loader.includes('o.castShadow=!!meta.groundModel'));
assert(mars.includes('createMastAnimation(THREE,gltf')&&mars.includes('wheelTracks(world,ex,layout.track)'));
console.log('PASS V1.15: Levelzuordnung 2–6, Orbitmarker, Raumgrössen, Roverabstände und Radspuren, Terrain-Relief/ebene Modellflächen, Texturheader, lebensgrosse Skalierung, runde Bewegungsgrenze und Mast.');
