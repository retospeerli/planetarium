// Independent launch-site foley. Distance is measured after actual collision-resolved
// movement, not by key duration or vertical elevator travel.
export function createTransferFoley(engine){
 const ctx=engine.audio?.ctx,root='./assets/audio/launch/';
 let distance=0,closed=false,windSource=null,windGain=null,windBuffer=null,windTarget=0,lastIndex={};
 const buffers={concrete:[],plate:[],grate:[]},sources=new Set();
 const fetchAudio=async file=>{const r=await fetch(root+file);if(!r.ok)throw Error(file+' '+r.status);return ctx.decodeAudioData(await r.arrayBuffer());};
 if(ctx){
  for(const kind of Object.keys(buffers))for(let i=1;i<=5;i++)fetchAudio(kind+'-'+i+'.ogg').then(b=>{if(!closed)buffers[kind].push(b);}).catch(()=>{});
  fetchAudio('wind-8.ogg').then(b=>{if(closed)return;
   // Make a real seamless loop from the supplied field recording, ~0.7 s overlap.
   const overlap=Math.min(Math.round(b.sampleRate*.7),Math.floor(b.length/4)),length=b.length-overlap;
   const loop=ctx.createBuffer(b.numberOfChannels,length,b.sampleRate);
   for(let c=0;c<b.numberOfChannels;c++){const a=b.getChannelData(c),o=loop.getChannelData(c);o.set(a.subarray(overlap,b.length));for(let i=0;i<overlap;i++){const f=i/overlap;o[length-overlap+i]=a[b.length-overlap+i]*(1-f)+a[i]*f;}}
   windBuffer=loop;
  }).catch(()=>{});
 }
 function play(kind){
  if(closed||ctx?.state!=='running')return;const pool=buffers[kind];if(!pool?.length)return;
  let i=Math.floor(Math.random()*pool.length);if(pool.length>1&&i===lastIndex[kind])i=(i+1)%pool.length;lastIndex[kind]=i;
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=pool[i];s.playbackRate.value=.96+.08*Math.random();
  g.gain.value=({concrete:.23,plate:.19,grate:.17})[kind]*(.88+.12*Math.random());
  s.connect(g).connect(ctx.destination);sources.add(s);s.onended=()=>{sources.delete(s);s.disconnect();g.disconnect();};s.start();
 }
 function walk(metres,kind){if(closed||!Number.isFinite(metres)||metres<=0)return;if(metres>2){distance=0;return;}distance+=metres;while(distance>=.80){distance-=.80;play(kind);}}
 function wind(height){
  if(closed||!ctx)return;const f=Math.max(0,Math.min(1,(height-50)/75)),target=.060*f*f*(3-2*f);
  if(!windSource&&windBuffer&&target>0&&ctx.state==='running'){windSource=ctx.createBufferSource();windGain=ctx.createGain();windSource.buffer=windBuffer;windSource.loop=true;windGain.gain.value=0;windSource.connect(windGain).connect(ctx.destination);windSource.start();windTarget=-1;}
  if(windGain&&Math.abs(target-windTarget)>.00005){windTarget=target;windGain.gain.setTargetAtTime(target,ctx.currentTime,.45);}
 }
 return {walk,wind,reset(){distance=0;},dispose(){closed=true;for(const s of sources){try{s.stop();}catch{}}sources.clear();if(windSource){try{windSource.stop();}catch{}windSource.disconnect();windGain.disconnect();}}};
}
