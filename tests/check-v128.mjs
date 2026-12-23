import assert from 'node:assert/strict';
import {createLunarSound} from '../lunar-sound.js';

// Mock the Web Audio nodes, but exercise the actual sound controller with
// time, real camera displacement, and the same sound synthesis entry point.
function run(speed,vacuum,frameRate=60){
 const dt=1/frameRate,events=[];
 const node=()=>({connect(){return this},disconnect(){},start(){},stop(){},frequency:{},Q:{},pan:{},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}});
 const ctx={sampleRate:8000,state:'running',currentTime:0,createBuffer:(c,n)=>({sampleRate:8000,getChannelData:()=>new Float32Array(n)}),createBufferSource:node,createBiquadFilter:node,createGain:node,createStereoPanner:node,destination:node()};
 const position={x:0,z:0,clone(){return {x:this.x,z:this.z}}};
 let ground=true;
 const engine={camera:{position},audio:{ctx,tone(...args){events.push({time:ctx.currentTime,args})}}};
 const sound=createLunarSound(engine,{isVacuum:()=>vacuum,isGrounded:()=>ground});
 sound.update(true,false,dt);
 function advance(seconds,velocity,active=true,climbing=false){
  for(let n=0;n<Math.round(seconds*frameRate);n++){ctx.currentTime+=dt;position.x+=velocity*dt;sound.update(active,climbing,dt);}
 }
 advance(10,speed);
 const walk=events.slice();
 assert(Math.abs(walk.length-Math.floor(10/((vacuum?.75:.69)/1.55)))<=1);
 advance(2,0);assert.equal(events.length,walk.length,'no steps at rest');
 ground=false;advance(2,speed);assert.equal(events.length,walk.length,'no steps in air');
 ground=true;advance(2,speed,true,true);assert.equal(events.length,walk.length,'no steps on ladder');
 advance(2,speed,false);assert.equal(events.length,walk.length,'no steps when inactive');
 sound.dispose();
 return walk;
}
for(const rate of [30,60,120])for(const vacuum of [false,true]){
 const slow=run(1.55,vacuum,rate),fast=run(4,vacuum,rate);
 assert.deepEqual(slow,fast,'speed must not change footstep sound or cadence');
}
console.log('PASS V1.28: 4 m/s Gehgeschwindigkeit; unveränderter Schrittklang und Rhythmus (innen/aussen, 30/60/120 Hz); keine Schritte im Stand, Sprung, auf der Leiter oder bei Pause.');
