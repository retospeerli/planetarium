import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const files=readdirSync(root).filter(f=>f.endsWith('.js')||f==='index.html');
const entry=read('index.html');
for(let i=0;i<=7;i++)assert(entry.includes(`import('./level${i}.js?v=${i===4||i===5?"1.28":i<=6?"1.27":"1.17"}')`));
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
console.log(`PASS Modulprüfung: ${imports} lokale Modulimporte, JS-Syntax, isolierte Level-Ladefehler.`);
