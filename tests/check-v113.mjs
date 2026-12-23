import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url),src=readFileSync(new URL('level1.js',root),'utf8');
const assets={day:'./assets/level3-earth.jpg',clouds:'./assets/level3-clouds.jpg',night:'./assets/earth_night.webp',moon:'./assets/level3-moon.jpg',sun:'./assets/level3-sun.jpg',bennu:'./assets/models/Asteroid 101955 Bennu.stl',comet:'./assets/kometen.jpg',meteor:'./assets/meteor.jpg'};
const manifest=Function('return '+src.slice(src.indexOf('export const LEVEL1_ASSETS=Object.freeze(')+'export const LEVEL1_ASSETS=Object.freeze('.length,src.indexOf('\n});')+2))();
assert.deepEqual(manifest,assets);
function exact(path){let dir=root;for(const seg of path.slice(2).split('/')){assert(readdirSync(dir).includes(seg),'Falsche Gross-/Kleinschreibung oder fehlende Datei: '+path);dir=new URL(encodeURIComponent(seg)+'/',dir);}return readFileSync(new URL(path,root));}
const missing=[];
for(const [key,path] of Object.entries(assets)){
 if(['comet','meteor'].includes(key)&&!existsSync(new URL(path,root))){missing.push(path);continue;}
 const b=exact(path);assert(b.length>0,path);
 if(path.endsWith('.jpg'))assert.equal(b.readUInt16BE(0),0xffd8,path);
 if(path.endsWith('.webp')){assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');}
 if(path.endsWith('.stl')){assert(b.readUInt32LE(80)>0);assert.equal(b.length,84+50*b.readUInt32LE(80));}
}
assert(src.includes('STLLoader')&&src.includes('new THREE.Box3().setFromObject(mesh)')&&src.includes('.45/max'));
assert(src.includes("texture2D(cloud,vUv).r")&&src.includes('R*1.007'));
assert(!/earth_day\.webp|earth_map|clouds\.png|cometModel|meteorGroup|filterUsed|state\.map|requestQuiz|requestCode/.test(src));
assert.equal((src.match(/engine\.completeLevel\(/g)||[]).length,1);assert(src.includes("'Tür öffnen',()=>engine.completeLevel()"));
// Geometry footprints from explicit console calls: all remain in the outer 1.4m band.
const half=8.5;
for(const m of src.matchAll(/edgeConsole\(engine,(-?[\d.]+),(-?[\d.]+),([\d.]+),([^;]+?)\)/g)){
 const [x,z,w]=m.slice(1,4).map(Number);const side=Math.abs(x)>Math.abs(z);
 assert((side?Math.abs(x):Math.abs(z))-.30>=half-1.4,'Konsole nicht am Rand');
 assert((side?Math.abs(z):Math.abs(x))+w/2<half,'Konsole ausserhalb der Plattform');
}
assert(src.includes('g.position.set(-7.68,0,4.05)'));assert(7.68-1.05/2>=half-1.4);
for(const label of ['Erde · Unser Heimatplanet','Mond','Sonne · Unser Stern','Asteroid Bennu','Komet','Meteor · Sternschnuppe','Fernrohr','Datum und Zeit · Erdrotation','Sonnenbeobachtungsbrille','Ausgang · Level 2'])assert(src.includes(label),label);
assert(src.includes('Bild fehlt')&&src.includes('console.error')&&src.includes('abort.abort()'));
if(missing.length){console.warn('V1.13 – BILDER FEHLEN (sichtbarer Dateihinweis, keine Ersatzbilder): '+missing.join(', '));if(process.env.REQUIRE_LEVEL1_PHOTOS==='1')assert.fail('Fehlende Pflichtbilder: '+missing.join(', '));}
console.log('PASS V1.13: verbindliche Textur-/STL-Pfade, Bilddiagnose, Randpositionen, Beschriftungen, Türschalter, keine alten Aufgaben. Fehlende Fotos: '+missing.length);
