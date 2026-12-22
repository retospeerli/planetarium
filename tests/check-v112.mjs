import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRewardProgress,canEnterReward,nextRoom,FINAL_REWARD} from '../reward-progress.js';
import {isMasterPassword,DEV_MODE_ENABLED} from '../developer-mode.js';
import {LEVEL_COUNT,codeForLevel} from '../crypto.js';
assert.equal(FINAL_REWARD,LEVEL_COUNT+1);
const p=createRewardProgress(LEVEL_COUNT);
assert(!canEnterReward(p));assert(canEnterReward(p,true));
for(let i=0;i<=LEVEL_COUNT;i++){p.record(i,true);assert(!p.ready);assert.equal(nextRoom(i,LEVEL_COUNT,p,true),i+1);}
assert.deepEqual(p.snapshot(),[]);
for(const i of [null,-1,7,1.5,'2'])p.record(i);
assert.deepEqual(p.snapshot(),[]);
p.record(6);assert.equal(nextRoom(6,LEVEL_COUNT,p),0);assert(!canEnterReward(p));
for(let i=0;i<5;i++){p.record(i);p.record(i);assert(!p.ready);}
assert.deepEqual(p.missing,[5]);assert.equal(nextRoom(6,LEVEL_COUNT,p),5);
const resumed=createRewardProgress(LEVEL_COUNT,JSON.parse(JSON.stringify(p.snapshot())));assert(!resumed.ready);resumed.record(5);assert(resumed.ready);assert.equal(nextRoom(5,LEVEL_COUNT,resumed),FINAL_REWARD);assert(canEnterReward(resumed));
assert.throws(()=>codeForLevel(FINAL_REWARD,'RETOABC'));assert.equal(isMasterPassword('ASTROMASTER'),DEV_MODE_ENABLED);
const source=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const index=source('index.html');assert(index.includes('progress.record(level);saveProgress()'));assert(index.includes('if(masterActive){level=nextRoom'));assert(index.includes("e.code==='F8'"));assert(index.includes('level===FINAL_REWARD&&!canEnterReward(progress,masterActive)'));assert(index.includes('if(engine.state!==\'won\')return;'));assert(/import\('\.\/level7\.js\?v=1\.\d+'\)/.test(index));assert(index.includes('restoreProgress(player,true)'));
const engine=source('engine.js');assert(engine.includes("this.state='won';this.onWin()"));assert(engine.includes('this.beginExit()'));
const reward=source('level7.js');assert(reward.includes('reward.reveal()'));assert(reward.includes('reward.update(elapsed)'));assert(reward.includes('skyTexture.dispose()'));assert(!reward.includes('completeLevel('));
const shader=source('black-hole-reward.js');assert(shader.includes('nearT=max(0.0,-b-sqrt'));assert(shader.includes('starColor(normalize(vel))'));assert(shader.includes('h0/(h0-h1)'));assert(shader.includes('side:THREE.BackSide'));assert(shader.includes('doppler'));
console.log('PASS V1.12: Abschluss aller sieben Levels, keine Admin-Erfolge, Wiederaufnahme, übersprungene Räume, Finale und F8-Ablauf; Shader-Quelltext und Freigabe/Animation.');
