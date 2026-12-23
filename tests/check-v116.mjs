import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const files=readdirSync(root).filter(f=>f.endsWith('.js')||f==='index.html');
const entry=read('index.html');
for(let i=0;i<=7;i++)assert(entry.includes(`import('./level${i}.js?v=1.16')`));
assert(entry.includes('Promise.allSettled(['));
assert(entry.includes('levelModules[number]?.INSTRUCTIONS'));
assert(entry.includes("$('fatalHome').hidden=false"));
assert(read('level5.js').includes('./perseverance-mast.js?v=1.16'));
let imports=0;
for(const f of files){
 const src=read(f);
 for(const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"](\.\/[^'"]+\.js)(?:\?[^'"]*)?['"]/g)){
  assert(files.includes(m[1].slice(2)),`${f}: fehlender Modulpfad ${m[1]}`);
  imports++;
 }
 if(f.endsWith('.js')){
  const check=spawnSync(process.execPath,['--check',fileURLToPath(new URL(f,root))],{encoding:'utf8'});
  assert.equal(check.status,0,`${f}: ${check.stderr}`);
 }
}
assert(imports>30);
const src=read('level2.js');
const P=Function('return ('+src.match(/export const ECLIPSE_TABLE=Object\.freeze\((\{[^}]+\})\)/)[1]+')')();
const earthX=P.sunX+P.distance;
assert.equal(P.width,4);
assert.equal(P.depth,1.4);
assert.equal(P.orbit*2,P.depth);
assert(earthX>P.width/4);
assert(earthX+P.orbit+P.moonRadius<P.width/2);
assert(P.sunX-P.sunRadius>-P.width/2);
assert(P.x-P.depth/2>-9+1.5,'Rundgang zur Brüstung');
assert(P.x+P.depth/2<-(3.8+.95)-.8,'Rundgang zum grossen Modell');
assert(P.distance>P.orbit+P.sunRadius+P.moonRadius);
assert(Math.asin(P.moonRadius/P.orbit)>Math.asin(P.sunRadius/P.distance),'Totale Sonnenfinsternis möglich');
assert(Math.asin(P.earthRadius/P.orbit)>Math.asin(P.sunRadius/(P.distance+P.orbit)),'Totale Mondfinsternis möglich');
assert(src.includes('P.distance+P.orbit+.5'));
assert(src.includes('table(engine,x,z,yaw,{w:P.width,d:P.depth})'));
assert(src.includes('root.name="Finsternis-Laborstation"'));
console.log(`PASS V1.16: ${imports} lokale Modulimporte, JS-Syntax, isolierte Level-Ladefehler, 4 × 1,4 m Finsternistisch, Rundgang, Mondbahn und Finsternisgeometrie.`);
