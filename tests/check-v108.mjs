import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ALL_EXHIBITS,ISS_EXHIBITS,APOLLO_EXHIBITS,MARS_EXHIBITS} from '../exhibits.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);}
function casePath(path){let dir=root;for(const part of path.replace(/^\.\//,'').split('/')){assert(readdirSync(dir).includes(part),`Dateipfad/Grossschreibung: ${path} (${part})`);dir=join(dir,part);}return dir;}
const disk=walk(join(root,'assets')).filter(f=>f.toLowerCase().endsWith('.glb')).map(f=>'./'+f.slice(root.length+1).replaceAll('\\','/')).sort();
const manifest=[...new Set(ALL_EXHIBITS.filter(x=>x.file).map(x=>x.file))].sort();assert.deepEqual(manifest,disk,'Jede GLB-Datei muss im Museumskatalog vorkommen');
assert.equal(disk.length,32);let draco=0,triangles=0;
for(const path of manifest){const b=readFileSync(casePath(path));assert.equal(b.readUInt32LE(0),0x46546c67,path);assert.equal(b.readUInt32LE(4),2,path);assert.equal(b.readUInt32LE(8),b.length,path);const len=b.readUInt32LE(12);assert.equal(b.readUInt32LE(16),0x4e4f534a,path);const j=JSON.parse(b.subarray(20,20+len));assert(j.meshes?.length>0,path);assert(j.scenes?.length>0,path);if(j.extensionsRequired?.includes('KHR_draco_mesh_compression'))draco++;
 for(const a of [...(j.images||[]),...(j.buffers||[])])assert(!a.uri||a.uri.startsWith('data:'),`${path}: externe Ressource ${a.uri}`);
 if(j.buffers?.length){const pos=20+len;assert.equal(b.readUInt32LE(pos+4),0x004e4942,path);assert(b.readUInt32LE(pos)>=j.buffers[0].byteLength,path);}
 for(const view of j.bufferViews||[]){assert((view.byteOffset||0)+view.byteLength<=j.buffers[view.buffer].byteLength,`${path}: bufferView ausserhalb BIN`);}
 for(const mesh of j.meshes)for(const prim of mesh.primitives){assert(Number.isInteger(prim.attributes.POSITION),`${path}: POSITION fehlt`);assert(j.accessors[prim.attributes.POSITION].count>0,path);if(prim.indices!==undefined)assert(j.accessors[prim.indices].count>0,path);}
 for(const meta of ALL_EXHIBITS.filter(x=>x.file===path&&x.detailNode!=null)){assert.equal(j.nodes[meta.detailNode].name,'Apollo Capsule and SM_14');assert(j.nodes[meta.detailNode].children?.length);}
}
assert.equal(draco,9);
const level0=readFileSync(join(root,'level0.js'),'utf8');assert(level0.includes('TABLE_MODELS'));assert(!level0.includes('addExhibit(')); // V1.10: nur sechs Tische, keine Zusatzsockel
assert(!/issFallback|function rover\(|function rocket\(/.test(level0));
const loader=readFileSync(join(root,'model-loader.js'),'utf8');assert(loader.indexOf('setDecoderPath(DRACO_PATH)')<loader.indexOf('setDRACOLoader(decoder)'));assert(loader.includes('three@0.170.0'));assert(loader.includes('PMREMGenerator'));assert(loader.includes('RoomEnvironment'));assert(loader.includes('console.error'));assert(loader.includes('response.ok'));
for(const f of ['index.html','level0.js','level2.js'])assert(!/optik/i.test(readFileSync(join(root,f),'utf8')),f);
for(const f of readdirSync(root).filter(f=>f.endsWith('.js'))){const source=readFileSync(join(root,f),'utf8');for(const m of source.matchAll(/['"](\.\/assets\/[^'"\n]+)['"]/g)){if(!m[1].includes('${')&&!m[1].endsWith('/')){if(['./assets/video3.mp4','./assets/mondphasen.jpg','./assets/komet.jpg'].includes(m[1])||(f==='level1.js'&&['./assets/kometen.jpg','./assets/meteor.jpg'].includes(m[1])))continue; // bekannte optionale Medien, nicht GLB
casePath(m[1]);}}}
console.log(`PASS V1.08: ${manifest.length} unterschiedliche GLB-Dateien, ${draco} Draco-Modelle, ${ALL_EXHIBITS.length} Ausstellungsplätze inkl. CSM-Detail und externem Viewer. Exakte Pfade, GLB-Header/BIN/Accessors, lokale Texturen, Modellkatalog, Loader-Konfiguration, keine Optik-Wiki-Verweise.`);
