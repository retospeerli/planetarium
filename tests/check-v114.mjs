import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MAST_CLIPS,MAST_END,mastTimeline,createMastAnimation} from '../perseverance-mast.js';
import {MARS_EXHIBITS} from '../exhibits.js';
const meta=MARS_EXHIBITS.find(x=>x.name==='Perseverance');
const b=readFileSync(new URL('../'+meta.file,import.meta.url));
const len=b.readUInt32LE(12), glb=JSON.parse(b.subarray(20,20+len));
const bin=28+len;
function readAccessor(i){const a=glb.accessors[i],v=glb.bufferViews[a.bufferView];assert.equal(a.componentType,5126);const stride={SCALAR:1,VEC3:3,VEC4:4}[a.type];return Array.from({length:a.count},(_,n)=>Array.from({length:stride},(_,k)=>b.readFloatLE(bin+(v.byteOffset||0)+(a.byteOffset||0)+n*(v.byteStride||stride*4)+k*4)));}
const clips=MAST_CLIPS.map(name=>{const a=glb.animations.find(x=>x.name===name);assert(a,name);const duration=Math.max(...a.samplers.map(s=>glb.accessors[s.input].max[0]));assert(duration>MAST_END);return {name,duration};});
const mast=glb.animations.find(a=>a.name==='CylinderAction');const channel=mast.channels[0];assert.equal(glb.nodes[channel.target.node].name,'Mars_2020_Perseverance_Rover_Part06');assert.equal(channel.target.path,'rotation');
const sampler=mast.samplers[channel.sampler];const times=readAccessor(sampler.input).flat(),rot=readAccessor(sampler.output);const nearest=t=>times.reduce((a,v,i)=>Math.abs(v-t)<Math.abs(times[a]-t)?i:a,0);const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((s,v,i)=>s+v*b[i],0))/(Math.hypot(...a)*Math.hypot(...b))));assert(angle(rot[0],rot[nearest(MAST_END)])>1);assert(angle(rot[nearest(MAST_END)],rot[nearest(6)])<1e-5);
let samples=[],labels=[];const timeline=mastTimeline(t=>samples.push(t),s=>labels.push(s));assert.equal(timeline.time,0);assert.equal(labels.at(-1),'Mast aufrichten');timeline.toggle();timeline.update(1);assert.equal(timeline.time,1);timeline.toggle();timeline.update(.4);assert.equal(timeline.time,.6);timeline.toggle();timeline.update(10);assert.equal(timeline.time,MAST_END);timeline.update(10);assert.equal(timeline.time,MAST_END);timeline.toggle();timeline.update(10);assert.equal(timeline.time,0);assert(samples.every(t=>t>=0&&t<=MAST_END));
// Verify the mixer contract without requiring WebGL or the CDN.
let played=[],evaluated=[],stopped=false,uncached=false;const scene={};class Mixer{constructor(root){assert.equal(root,scene);}clipAction(c){return {play(){played.push(c.name);}};}setTime(t){evaluated.push(t);}stopAllAction(){stopped=true;}uncacheRoot(root){assert.equal(root,scene);uncached=true;}}
const a=createMastAnimation({AnimationMixer:Mixer},{scene,animations:clips},()=>{});assert.deepEqual(played,MAST_CLIPS);a.toggle();a.update(MAST_END);assert.equal(evaluated.at(-1),MAST_END);a.toggle();a.update(MAST_END);assert.equal(evaluated.at(-1),0);a.dispose();assert(stopped&&uncached);assert.throws(()=>createMastAnimation({AnimationMixer:Mixer},{scene,animations:[]}),/Animationsspur fehlt/);
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');assert(src('level5.js').includes("if(ex.meta.name!=='Perseverance')return;"));assert(src('surface-world.js').includes('ex.animation?.update(dt)'));assert(src('surface-world.js').includes('ex.animation?.dispose()'));assert(src('model-loader.js').includes('ex.onModelLoaded?.(gltf)'));
console.log('PASS V1.14: Original-GLB-Mast-Keyframes, fünf Animationsspuren, Vorwärts/Rückwärts, Umkehr während Bewegung, Endanschläge, Mixer-Schnittstelle und Cleanup.');
