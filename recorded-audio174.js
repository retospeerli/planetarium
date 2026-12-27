// Original user-supplied recordings; no external sound service or music.
// Decode only when the relevant mission is active, never at application boot.
export const SERVO_FILE='./assets/audio/mars-cobot-servo.wav';
export const SPUTNIK_FILE='./assets/audio/sputnik-beep.mp3';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function localRecording(engine,path,transform){
 let alive=true,pending=null,buffer=null,failed=false,context=null;
 const abort=new AbortController();
 function ensure(){
  const c=engine.audio?.ctx;if(!alive||!c||c.state!=='running')return null;
  if(context!==c){context=c;buffer=null;pending=null;failed=false;}
  if(!buffer&&!pending&&!failed){
   pending=fetch(path,{signal:abort.signal}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer();}).then(bytes=>c.decodeAudioData(bytes)).then(decoded=>{if(alive&&context===c)buffer=transform?transform(c,decoded):decoded;}).catch(err=>{if(alive&&context===c&&err.name!=='AbortError'){failed=true;console.warn('Tondatei konnte nicht geladen werden:',path,err);}}).finally(()=>{if(context===c)pending=null;});
  }
  return buffer;
 }
 return {ensure,get buffer(){return buffer;},get failed(){return failed;},dispose(){alive=false;abort.abort();buffer=null;}};
}
// The original attack is retained, with a 45 ms crossfade into an original
// middle section. That middle section can sustain any real joint trajectory.
export function servoLoopBuffer(c,decoded){
 const rate=decoded.sampleRate,start=Math.min(.17,decoded.duration*.24),end=Math.min(.68,decoded.duration*.82),fade=Math.min(.045,start*.5);
 if(end<=start+.06)return {buffer:decoded,start:0,end:decoded.duration};
 const n=Math.floor(end*rate),iStart=Math.floor(start*rate),nFade=Math.max(1,Math.floor(fade*rate));
 const b=c.createBuffer(decoded.numberOfChannels,n,rate);
 for(let ch=0;ch<decoded.numberOfChannels;ch++){
  const original=decoded.getChannelData(ch),out=b.getChannelData(ch);out.set(original.subarray(0,n));
  for(let i=0;i<nFade;i++){const t=(i+1)/nFade,w=.5-.5*Math.cos(Math.PI*t);out[n-nFade+i]=out[n-nFade+i]*(1-w)+original[iStart-nFade+i]*w;}
 }
 return {buffer:b,start:iStart/rate,end:n/rate};
}
function fadeStop(voice,c,seconds=.10){if(!voice)return;const t=c.currentTime;try{voice.g.gain.setTargetAtTime(0,t,.018);voice.src.stop(t+seconds);}catch{}}
function disposeVoice(voice){if(!voice)return;try{voice.src.stop();}catch{}for(const n of voice.nodes)n.disconnect();}
export function createRecordedServo(engine){
 const rec=localRecording(engine,SERVO_FILE,servoLoopBuffer);let voice=null,context=null;const tails=new Set();
 function update(moving,strength,gain,pressure){
  const c=engine.audio?.ctx;if(!c||c.state!=='running')return false;
  if(context!==c){disposeVoice(voice);voice=null;context=c;}
  // Prime just this small file during the Mars mission so the first movement
  // does not wait for a download.
  const recording=rec.ensure();
  if(!recording)return false;
  if(!moving||gain<.0005){
   if(voice){const tail=voice;voice=null;tails.add(tail);tail.src.onended=()=>{tail.nodes.forEach(n=>n.disconnect());tails.delete(tail);};fadeStop(tail,c);}
   return true;
  }
  const t=c.currentTime;
  if(!voice){
   const src=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();
   src.buffer=recording.buffer;src.loop=true;src.loopStart=recording.start;src.loopEnd=recording.end;
   filter.type='lowpass';filter.frequency.value=2800;g.gain.value=0;
   src.connect(filter).connect(g).connect(c.destination);voice={src,filter,g,nodes:[src,filter,g]};src.start();
  }
  const speed=clamp(strength,.08,1.8);
  voice.src.playbackRate.setTargetAtTime(.83+.24*Math.sqrt(speed),t,.045);
  voice.filter.frequency.setTargetAtTime(700+3400*pressure,t,.08);
  voice.g.gain.setTargetAtTime(gain*(.56+.40*Math.min(1,speed)),t,.028);
  return true;
 }
 return {update,dispose(){rec.dispose();disposeVoice(voice);voice=null;for(const tail of tails)disposeVoice(tail);tails.clear();}};
}
export function createSputnikRadio(engine){
 const rec=localRecording(engine,SPUTNIK_FILE);let voice=null,context=null,staticBuffer=null;
 function stop(){if(!voice)return;const v=voice;voice=null;const c=context;if(!c){disposeVoice(v);return;}v.src.onended=()=>v.nodes.forEach(n=>n.disconnect());fadeStop(v,c,.15);try{v.noise.stop(c.currentTime+.15);}catch{}}
 function update(active){
  const c=engine.audio?.ctx;if(!c||c.state!=='running'){stop();return;}
  if(context!==c){stop();context=c;staticBuffer=null;}
  if(!active||(typeof document!=='undefined'&&document.hidden)){stop();return;}
  const b=rec.ensure();if(!b||voice)return;
  const src=c.createBufferSource(),noise=c.createBufferSource(),bp=c.createBiquadFilter(),radio=c.createGain(),staticGain=c.createGain(),g=c.createGain();
  src.buffer=b;src.loop=true;radio.gain.value=.065;
  if(!staticBuffer){staticBuffer=c.createBuffer(1,Math.round(c.sampleRate*2.5),c.sampleRate);const data=staticBuffer.getChannelData(0);let seed=1957;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=(seed/2147483648-1)*(.67+.33*Math.sin(i*.00063));}}
  noise.buffer=staticBuffer;noise.loop=true;bp.type='bandpass';bp.frequency.value=1700;bp.Q.value=.58;staticGain.gain.value=.010;
  src.connect(radio).connect(g);noise.connect(bp).connect(staticGain).connect(g);g.gain.value=0;g.connect(c.destination);
  voice={src,noise,g,nodes:[src,noise,bp,radio,staticGain,g]};src.start();noise.start();g.gain.setTargetAtTime(1,c.currentTime,.055);
 }
 return {update,dispose(){rec.dispose();stop();staticBuffer=null;}};
}
