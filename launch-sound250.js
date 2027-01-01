// Local procedural launch Foley, synchronised to the simulation clock.
// Low pressure waves, broadband crackling combustion and a thrust ramp.
import {IGNITION_SECONDS,LIFTOFF_SECONDS,LAUNCH_END_SECONDS} from './launch-plume.js?v=1.62';
export function createLaunchSound(engine){
 let ctx,buffer,master,bass,roar,crackle,started=false,lifted=false,disposed=false;
 const nodes=[],sources=[];
 const wire=(a,b)=>{a.connect(b);return b;};
 function setup(){
  if(disposed)return false;const c=engine.audio?.ctx;if(!c||c.state!=='running')return false;if(ctx)return true;ctx=c;
  const n=c.sampleRate*7;buffer=c.createBuffer(2,n,c.sampleRate);
  let seed=0x162c4c;
  for(let ch=0;ch<2;ch++){
   const data=buffer.getChannelData(ch);let brown=0,slow=0;
   for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const w=seed/2147483648-1;brown=(brown+.12*w)*.93;slow=(slow+.03*w)*.986;data[i]=.56*brown+.47*slow+.39*w;}
   const blend=Math.min(4096,n>>2);for(let i=0;i<blend;i++){data[i]=data[i]*(i/blend)+data[n-blend+i]*(1-i/blend);}
  }
  master=c.createGain();master.gain.value=0;const comp=c.createDynamicsCompressor?.();if(comp){comp.threshold.value=-14;comp.ratio.value=5;wire(master,comp);wire(comp,c.destination);nodes.push(comp);}else wire(master,c.destination);nodes.push(master);
  function bed(type,hz,gain){
   const src=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain();src.buffer=buffer;src.loop=true;filter.type=type;filter.frequency.value=hz;filter.Q.value=.65;amp.gain.value=gain;
   wire(wire(wire(src,filter),amp),master);src.start();nodes.push(src,filter,amp);sources.push(src);return {filter,amp};
  }
  bass=bed('lowpass',110,0);roar=bed('lowpass',700,0);crackle=bed('bandpass',1250,0);return true;
 }
 function impact(level){
  const t=ctx.currentTime,src=ctx.createBufferSource(),lp=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buffer;lp.type='lowpass';lp.frequency.setValueAtTime(level>1?330:190,t);lp.frequency.exponentialRampToValueAtTime(52,t+1.4);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.69*level,t+.038);g.gain.exponentialRampToValueAtTime(.001,t+1.55);wire(wire(wire(src,lp),g),master);src.start(t,2.3);src.stop(t+1.6);nodes.push(src,lp,g);src.onended=()=>[src,lp,g].forEach(o=>o.disconnect());sources.push(src);
 }
 function update(t,playing=true){
  if(t<IGNITION_SECONDS&&!ctx)return;if(!setup())return;
  const now=ctx.currentTime,on=playing&&t>=IGNITION_SECONDS;
  master.gain.setTargetAtTime(on?.82:0,now,.065);
  if(!on)return;
  if(!started){started=true;impact(.72);}
  if(t>=LIFTOFF_SECONDS&&!lifted){lifted=true;impact(1.15);}
  const f=Math.min(1,Math.max(0,(t-IGNITION_SECONDS)/7)),flight=Math.max(0,t-LIFTOFF_SECONDS),distance=1/(1+flight*.025);
  const throttle=.42+.58*f,flutter=1+.07*Math.sin(t*23)+.045*Math.sin(t*47);
  bass.amp.gain.setTargetAtTime(.94*throttle*distance,now,.085);
  roar.amp.gain.setTargetAtTime(.57*throttle*distance,now,.085);
  crackle.amp.gain.setTargetAtTime(.30*throttle*distance*flutter,now,.035);
  roar.filter.frequency.setTargetAtTime(420+f*650,now,.13);
  crackle.filter.frequency.setTargetAtTime(900+f*900+120*Math.sin(t*13),now,.09);
 }
 function dispose(){disposed=true;for(const s of sources)try{s.stop();}catch{}for(const n of nodes)try{n.disconnect();}catch{}}
 return {prepare:setup,update,dispose};
}

// Uploaded Artemis launch recording. Decode during the 30 s approach rather
// than making the cinematic wait. The original file is retained unchanged.
export const ROCKET_START_AUDIO='./assets/audio/rocket-start-up.mp3';
export const ARTEMIS_AUDIO='./assets/audio/artemis-ii-liftoff.mp3';
export function createArtemisLaunchSound(engine,{recordingName='Artemis',allowFallback=true,ignition=IGNITION_SECONDS,load=async(ctx)=>{
 const response=await fetch(ARTEMIS_AUDIO);
 if(!response.ok)throw new Error('HTTP '+response.status);
 return ctx.decodeAudioData(await response.arrayBuffer());
}}={}){
 const fallback=createLaunchSound(engine);
 let ctx=null,loading=null,clip=null,choice=null,source=null,gain=null,startClock=0,startOffset=0,disposed=false,finished=false;
 function prepare(){
  if(disposed)return false;
  const c=engine.audio?.ctx;if(!c||c.state!=='running')return false;
  ctx=c;if(!loading)loading=Promise.resolve().then(()=>load(c)).then(b=>{if(!disposed)clip=b;}).catch(e=>{if(!disposed)console.warn(recordingName+'-Aufnahme nicht verfügbar:',e);});
  return !!clip;
 }
 function stop(){
  if(source){source.onended=null;try{source.stop();}catch{}try{source.disconnect();}catch{}source=null;}
  if(gain){try{gain.disconnect();}catch{}gain=null;}
 }
 function update(t,playing=true){
  if(disposed)return;prepare();
  if(!playing){stop();if(choice==='fallback')fallback.update(t,false);return;}
  if(t<ignition)return;
  if(!choice&&ctx?.state==='running'){if(clip)choice='recording';else if(allowFallback)choice='fallback';}
  if(choice==='fallback'){fallback.update(t,playing);return;}
  if(!clip||!ctx||finished)return;
  const offset=Math.max(0,t-ignition);
  if(offset>=clip.duration){stop();finished=true;return;}
  // Follow the real cinematic clock even after tab suspension or a slow GPU.
  const drift=source?Math.abs(startOffset+(ctx.currentTime-startClock)-offset):Infinity;
  if(!source||drift>.45){
   stop();source=ctx.createBufferSource();gain=ctx.createGain();source.buffer=clip;
   gain.gain.value=.95;source.connect(gain);gain.connect(ctx.destination);
   startClock=ctx.currentTime;startOffset=offset;
   source.start(0,offset);source.onended=()=>{stop();finished=true;};
  }
  // Fade only the final fraction of a second before the destination level.
  gain.gain.setTargetAtTime(.95*Math.max(0,Math.min(1,(LAUNCH_END_SECONDS-t)/.45)),ctx.currentTime,.035);
 }
 return {prepare,update,dispose(){disposed=true;stop();fallback.dispose();},get usingRecording(){return choice==='recording';}};
}

// The supplied recording is the only soundtrack for these three launch
// cinematics. Its audible engine onset starts at T+8; approach stays silent.
export function createRecordedRocketStartSound(engine,{load=async(ctx)=>{
 const response=await fetch(ROCKET_START_AUDIO);if(!response.ok)throw new Error('HTTP '+response.status);return ctx.decodeAudioData(await response.arrayBuffer());
}}={}){
 return createArtemisLaunchSound(engine,{recordingName:'Rocket start-up',allowFallback:false,load});
}
