import './check-v110.mjs';
import './check-v113.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {ALL_EXHIBITS} from '../exhibits.js';
import {ephemeris,moonFraction,bodyBasis,orientation,MIN_DATE,MAX_DATE,advance,EARTH_KM,MOON_KM,eclToWorld} from '../ephemeris.js';
import {planetHeliocentric,julianDay} from '../astro.js';
import {createResearchProgress} from '../puzzle.js';
import {codeForLevel,levelFromCode,LEVEL_COUNT} from '../crypto.js';
const date=s=>new Date(s),dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0),norm=a=>Math.hypot(...a),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
assert.equal(julianDay(date('2000-01-01T12:00Z')),2451545);
const names=['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune','Moon'];
for(let j=0;j<=1000;j++){
 const d=new Date(MIN_DATE+(MAX_DATE-MIN_DATE)*j/1000),e=ephemeris(d);assert(norm(e.moon)>345000&&norm(e.moon)<410000);assert(norm(e.sun)>145e6&&norm(e.sun)<153e6);assert(moonFraction(d)>=0&&moonFraction(d)<=1);
 for(const name of names){const [x,y,z]=bodyBasis(name,d);for(const v of [x,y,z])assert(Math.abs(norm(v)-1)<1e-10);assert(Math.abs(dot(x,y))<1e-10);assert(dot(cross(x,y),z)>.999999);if(name!=='Moon'){const p=planetHeliocentric(name,d);assert(Number.isFinite(p.x+p.y+p.z));assert(norm([p.x,p.y,p.z])>p.a*(1-p.e)-1e-7&&norm([p.x,p.y,p.z])<p.a*(1+p.e)+1e-7);}}
 const m=bodyBasis('Moon',d)[0],toEarth=eclToWorld(e.moon).map(x=>-x/norm(e.moon));assert(dot(m,toEarth)>.97,'lunar near side');
}
assert(moonFraction(date('2024-04-08T18:00Z'))<.001);assert(moonFraction(date('2024-04-23T23:00Z'))>.999);assert(Math.abs(MOON_KM/EARTH_KM-.2727)<.001);
const p=planetHeliocentric('Mercury',date('2024-01-01'));assert(p.I>6.9*Math.PI/180);assert(orientation('Venus',date('2024-01-02')).w<orientation('Venus',date('2024-01-01')).w);assert(orientation('Uranus',date('2024-01-02')).w<orientation('Uranus',date('2024-01-01')).w);assert(+advance(new Date(MAX_DATE),1,1)===MAX_DATE);
let gate=false;const progress=createResearchProgress([{ready:()=>gate,items:[{correct:'1'}]},{items:[{type:'order',correct:['a','b']}]},{items:[{correct:'2'}]}],['0','7','4']);assert(!progress.verify('074'));assert(!progress.submit(0,['1']).ok);gate=true;assert(!progress.submit(0,['0']).ok);assert(progress.submit(0,['1']).ok);assert(!progress.verify('074'));assert(!progress.submit(1,[['b','a']]).ok);assert(progress.submit(1,[['a','b']]).ok);assert(progress.submit(2,['2']).ok);assert(progress.verify('074'));assert(!progress.verify('740'));assert(!progress.verify(74));assert(progress.completed(0).digit==='0');
for(let n=1;n<=LEVEL_COUNT;n++)assert.equal(levelFromCode(codeForLevel(n,'RETOABC'),'RETOABC'),n);
for(const f of ['level1.js','level3.js','astro-room.js','ephemeris.js','astro.js']){const source=readFileSync(new URL('../'+f,import.meta.url),'utf8');for(const m of source.matchAll(/['"](\.\/assets\/[^'"]+)['"]/g)){if(f==='level1.js'&&['./assets/kometen.jpg','./assets/meteor.jpg'].includes(m[1]))continue;if(['./assets/video1.mp4','./assets/video2.mp4','./assets/video3a.mp4'].includes(m[1]))continue;assert(readFileSync(new URL('../'+m[1],import.meta.url)).length>0,m[1]);}}
for(const {file} of ALL_EXHIBITS){if(!file)continue;let dir=new URL('../',import.meta.url);for(const part of file.replace(/^\.\//,'').split('/')){assert(readdirSync(dir).includes(part),file);dir=new URL(encodeURIComponent(part)+'/',dir);}const b=readFileSync(new URL('../'+file,import.meta.url));assert.equal(b.readUInt32LE(0),0x46546c67,file);}
console.log('PASS: 1001 Zeitpunkte; orthonormale Körperachsen, Mondabstand/Libration, Mondphasen 2024, planetare Ellipsen, retrograde Rotation, Stationssperren/PIN mit führender Null, Zugangscodes, Asset-Pfade.');

import "./check-v112.mjs";

import "./check-v114.mjs";

import "./check-v115.mjs";

import "./check-v116.mjs";

import "./check-v117.mjs";
import "./check-v118.mjs";
import "./check-v119.mjs";
import "./check-v120.mjs";

import "./check-v121.mjs";

import "./check-v122.mjs";

import "./check-v123.mjs";

import "./check-v124.mjs";

import "./check-v125.mjs";
import "./check-v126.mjs";
import "./check-v127.mjs";

import "./check-v128.mjs";

import "./check-v129.mjs";

import "./check-v130.mjs";

import "./check-v131.mjs";
import "./check-v132.mjs";
import "./check-v133.mjs";
import "./check-v134.mjs";
import "./check-v135.mjs";
import "./check-v136.mjs";
import "./check-v137.mjs";

import "./check-v138.mjs";

import "./check-v139.mjs";
