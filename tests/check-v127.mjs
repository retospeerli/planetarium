import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {solveArm,ARM_LENGTHS} from '../arm-kinematics.js';
import {RADII,HALF,HALF_DEPTH,SIZE_SCALE,LINE_X,shapeFactors,ROW_Z,LABEL_START_Z,ORBIT_CENTER,ORBIT_RADII} from '../solar-mission.js';
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
for(const side of [-1,1]){
 for(let i=0;i<21;i++)for(let j=0;j<17;j++)for(let k=0;k<6;k++){
  const s=[side*.39,.34,.49],w=[-.3+i*.048,.135+k*.085,-.15+j*.04],a=solveArm(s,w,side);
  assert(a.elbow.every(Number.isFinite)&&a.wrist.every(Number.isFinite));
  assert(Math.abs(dist(a.elbow,s)-ARM_LENGTHS.upper)<1e-9);
  assert(Math.abs(dist(a.elbow,a.wrist)-ARM_LENGTHS.forearm)<1e-9);
  assert(dist(s,a.wrist)<=ARM_LENGTHS.upper+ARM_LENGTHS.forearm);
 }
 const a=solveArm([side*.39,.34,.49],[side*.22,.40,.21],side);
 assert(a.elbow[0]*side>a.wrist[0]*side);
}
assert.equal(HALF*2,36);assert.equal(HALF_DEPTH*2,30);assert(HALF_DEPTH-LABEL_START_Z>2);
assert(ROW_Z-ORBIT_CENTER[2]>ORBIT_RADII.at(-1)+RADII.Saturn*SIZE_SCALE*2.32);
for(const [name,node] of [['hammer.glb',null],['bird_feathers_atlas.glb',5]]){
 const b=readFileSync(new URL('../assets/models/fall-experiment/'+name,import.meta.url));
 assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));assert(j.meshes.length>0);
 if(node!==null)assert.equal(j.nodes[node].name,'feather_002');
}
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
assert(read('habitat-base.js').includes('multiplyScalar(WALK_SPEED*dt)')); // V1.28 restores standard speed.
assert(read('lunar-sound.js').includes('const interval=(isVacuum()?.75:.69)/1.55'));
assert(read('drop-experiment.js').includes('detailNode:5')&&read('drop-experiment.js').includes('if(!pair.ready)'));
assert(read('engine.js').includes('edgeX=(this.roomHalfX??this.roomHalf)'));
for(const f of ['engine.js','level0.js','level1.js','level2.js','level3.js','habitat-base.js','moon-lab.js','drop-experiment.js'])assert(read(f).includes('tableFrame('),f);
console.log('PASS V1.27: kompakte rechteckige Galerie, 4284 IK-Posen mit unveränderlichen Ober-/Unterarmlängen, neue Tischrahmen, Mond-Gehtempo und Original-GLBs.');
