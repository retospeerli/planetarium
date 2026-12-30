// Only the 6 -> 7 Shuttle transfer. The submitted countdown's liftoff marker
// is exactly 12 s. Preserve the existing seven-second ignition ramp and the
// existing 17-second ascent; compress only the preceding quiet camera shot.
export const SHUTTLE_IGNITION=5,SHUTTLE_LIFTOFF=12,SHUTTLE_END=29;
export const SHUTTLE_COUNTDOWN='./assets/audio/space_shuttle_countdown_liftt_at_12s.mp3';
export const SHUTTLE_ENGINE='./assets/audio/launch.mp3';
export const shuttleVisualTime=t=>t<SHUTTLE_IGNITION?Math.max(0,t)*8/SHUTTLE_IGNITION:t+3;

export function createShuttleLaunchAudio(engine,{load=async(ctx,url,signal)=>{
 const r=await fetch(url,{signal});if(!r.ok)throw new Error('HTTP '+r.status);
 return ctx.decodeAudioData(await r.arrayBuffer());
}}={}){
 const abort=new AbortController();
 const tracks=[
  {url:SHUTTLE_COUNTDOWN,when:0,loop:false,volume:.82,buffer:null,voice:null,settled:false},
  {url:SHUTTLE_ENGINE,when:SHUTTLE_IGNITION,loop:true,volume:.32,buffer:null,voice:null,settled:false}
 ];
 let ctx=null,master=null,loading=false,disposed=false,anchor=null;
 function prepare(){
  if(disposed||loading)return;
  ctx=engine.audio?.ctx;if(!ctx||ctx.state==='closed')return;
  loading=true;
  // Both small original recordings are decoded long before boarding.
  for(const track of tracks)Promise.resolve().then(()=>load(ctx,track.url,abort.signal))
   .then(b=>{if(!disposed)track.buffer=b;})
   .catch(e=>{if(!disposed)console.warn('Shuttle-Tondatei:',track.url,e);})
   .finally(()=>{track.settled=true;});
 }
 function stop(track){
  const v=track.voice;track.voice=null;
  if(!v)return;v.source.onended=null;
  try{v.source.stop();}catch{}try{v.source.disconnect();v.gain.disconnect();}catch{}
 }
 function stopAll(){for(const tr of tracks)stop(tr);anchor=null;}
 function update(t,playing=true){
  if(disposed)return;
  prepare();if(!playing||ctx?.state!=='running'){stopAll();return;}
  if(!master){master=ctx.createGain();master.gain.value=1;master.connect(ctx.destination);}
  const now=ctx.currentTime;
  // Common Web Audio anchor: both clips are scheduled on the same clock.
  // If the page is suspended or a frame arrives late, seek to animation time.
  if(anchor===null||Math.abs(now-anchor-t)>.22){stopAll();anchor=now-t;}
  for(const tr of tracks){
   const b=tr.buffer;if(!b)continue;
   const offset=Math.max(0,t-tr.when),delay=Math.max(0,tr.when-t);
   if(!tr.loop&&offset>=b.duration){stop(tr);continue;}
   if(!tr.voice){
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=b;source.loop=tr.loop;gain.gain.value=tr.volume;
    source.connect(gain);gain.connect(master);
    source.start(now+delay,tr.loop?offset%b.duration:offset);
    tr.voice={source,gain};
    source.onended=()=>{if(tr.voice?.source===source){tr.voice=null;source.disconnect();gain.disconnect();}};
   }
   // The countdown remains clearly audible over the continuous engine bed.
   // The bed continues after the original 18.97 s clip until the scene ends.
   const fade=Math.max(0,Math.min(1,(SHUTTLE_END-t)/.55));
   const vol=tr.loop&&t>=20.05?.59:tr.volume;
   tr.voice.gain.gain.setTargetAtTime(vol*fade,now,.045);
  }
 }
 prepare();
 return {prepare,update,get settled(){return tracks.every(tr=>tr.settled);},get ready(){return tracks.every(tr=>!!tr.buffer);},
  dispose(){disposed=true;abort.abort();stopAll();master?.disconnect();for(const tr of tracks)tr.buffer=null;}};
}
