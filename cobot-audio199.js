// One original, isolated motor recording per independently moving actuator.
// Sources are allocated only on motion onset; sustained moves loop a short
// mid-operation region rather than repeatedly replaying the attack.
const FILES=Array.from({length:10},(_,i)=>new URL('./assets/audio/cobot/motor-'+String(i+1).padStart(2,'0')+'.wav',import.meta.url).href);
export function createCobotSamples(engine){
 let context=null,buffers=null,loading=false,disposed=false,cursor=0;const voices=new Map();
 function load(){
  const c=engine.audio.ctx;if(!c||c.state!=='running'||loading||buffers||disposed)return;
  context=c;loading=true;Promise.all(FILES.map(async url=>{const r=await fetch(url);if(!r.ok)throw Error(r.status+' '+url);return c.decodeAudioData(await r.arrayBuffer());})).then(b=>{if(!disposed)buffers=b;}).catch(e=>console.warn('Cobot: WAV nicht verfügbar, bisheriger Motorsound bleibt aktiv.',e));
 }
 function end(i){const v=voices.get(i);if(!v)return;voices.delete(i);const t=context.currentTime;v.gain.gain.cancelScheduledValues(t);v.gain.gain.setTargetAtTime(0,t,.026);try{v.source.stop(t+.13);}catch{}}
 function begin(i,level){
  const c=context,source=c.createBufferSource(),gain=c.createGain(),pan=c.createStereoPanner?.(),sample=buffers[cursor++%buffers.length];
  source.buffer=sample;source.loop=true;source.loopStart=sample.duration*.28;source.loopEnd=sample.duration*.72;source.playbackRate.value=.96+(i%4)*.035;
  gain.gain.value=0;source.connect(gain);if(pan)gain.connect(pan).connect(c.destination);else gain.connect(c.destination);
  source.onended=()=>{source.disconnect();gain.disconnect();pan?.disconnect();};source.start();voices.set(i,{source,gain,pan,silence:0});
 }
 return {get ready(){return !!buffers;},update(axes,position,active,dt){
  load();if(!buffers||disposed)return;
  const c=context;if(!active||c.state!=='running'){for(const i of voices.keys())end(i);return;}
  const p=engine.camera.position,d=p.distanceTo(position),att=1/(1+(d/3.5)**2),dx=position.x-p.x,dz=position.z-p.z,pan= Math.max(-1,Math.min(1,(Math.cos(engine.yaw)*dx-Math.sin(engine.yaw)*dz)/Math.max(1,d)));
  for(let i=0;i<Math.max(axes.length,...Array.from(voices.keys(),k=>k+1),0);i++){
   const speed=axes[i]??0;let voice=voices.get(i);
   if(speed>.015&&!voice){begin(i,speed);voice=voices.get(i);}
   if(!voice)continue;
   if(speed<.005){voice.silence+=dt;if(voice.silence>.065){end(i);continue;}}else voice.silence=0;
   voice.gain.gain.setTargetAtTime(.15*att*Math.min(1,.48+speed*.55),c.currentTime,.025);voice.pan?.pan.setTargetAtTime(pan,c.currentTime,.045);
  }
 },dispose(){disposed=true;for(const i of voices.keys())end(i);}};
}
