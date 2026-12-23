import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {ALL_EXHIBITS} from '../exhibits.js';
import {createVisitProgress} from '../puzzle.js';
import {isMasterPassword,DEV_MODE_ENABLED} from '../developer-mode.js';
const root=new URL('../',import.meta.url);
const progress=createVisitProgress(6);
for(const i of [-1,6,1.2,NaN])assert.deepEqual(progress.visit(i),{added:false,complete:false});
for(const i of [3,0,5,2,1]){assert.deepEqual(progress.visit(i),{added:true,complete:false});assert.deepEqual(progress.visit(i),{added:false,complete:false});}
assert.equal(progress.count,5);assert.deepEqual(progress.visit(4),{added:true,complete:true});assert.equal(progress.count,6);assert.deepEqual(progress.visit(4),{added:false,complete:false});
assert.equal(isMasterPassword('ASTROMASTER'),DEV_MODE_ENABLED);assert.equal(isMasterPassword('wrong'),false);
for(const f of readdirSync(root).filter(f=>f.endsWith('.js'))){const path=fileURLToPath(new URL(f,root));const r=spawnSync(process.execPath,['--check',path],{encoding:'utf8'});assert.equal(r.status,0,`${f}: ${r.stderr}`);}
const checked=['level0.js','level1.js','level3.js','level4.js','level5.js','level6.js','astro.js','astro-room.js','museum.js','exhibits.js'];
let paths=new Set();for(const f of checked){const src=readFileSync(new URL(f,root),'utf8');for(const m of src.matchAll(/['"](\.\/assets\/[^'"]+)['"]/g)){if(m[1]==='./assets/komet.jpg'||(f==='level1.js'&&['./assets/kometen.jpg','./assets/meteor.jpg'].includes(m[1])))continue; // optional, sichtbarer Fallback
assert(existsSync(new URL(m[1],root)),`${f}: ${m[1]}`);paths.add(m[1]);}}
for(const name of ['zarya','quest','columbus','cupola','ams','elc','atv','htv'])assert(existsSync(new URL(`assets/iss/${name}.glb`,root)));
for(const {file} of ALL_EXHIBITS)if(file)assert(existsSync(new URL(file,root)),file);
for(const f of ['level0.js','level1.js']){const src=readFileSync(new URL(f,root),'utf8');assert(!/engine\.request(?:Quiz|Code)\s*\(/.test(src));assert(!/\bresearch\(engine/.test(src));}
console.log(`PASS V1.06: sechs eindeutige Tafelbesuche, Mehrfachklicks, Masterzugang, Modulsyntax, ${paths.size} statische Assetpfade und ISS-Modelle, keine alten Quiz-/PIN-Aufrufe in Level 0/1.`);
