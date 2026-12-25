// Historical Apollo recordings, local MP3s. The existing user-unlocked
// LabAudio context is shared; no separate autoplay permission is needed.
export const MOON_AUDIO=Object.freeze({
 kennedy:'./assets/audio/586447main_JFKwechoosemoonspeech.mp3',
 armstrong:'./assets/audio/590331main_ringtone_smallStep.mp3',
 eagle:'./assets/audio/590333main_ringtone_eagleHasLanded_extended.mp3'
});

// Trigger on soil contact, not when opening the hatch or standing on the ramp.
// Thresholds follow the existing BASE geometry in habitat-base.js.
export function touchesMoonSoil(pos,feet,ground,airlockZ=16){
 return pos.z<airlockZ&&(pos.z<=13.25||Math.abs(pos.x)>=1.31)&&Math.abs(feet-ground)<=.025;
}

async function loadClip(ctx,path,signal){
 const response=await fetch(path,{signal});
 if(!response.ok)throw new Error(`HTTP ${response.status}: ${path}`);
 return ctx.decodeAudioData(await response.arrayBuffer());
}

// Each recording has its own lifetime. Kennedy belongs to the Saturn V
// ride; Armstrong belongs only to the first contact with lunar soil.
function createNarration(ctx,path,load){
 if(!ctx)return {get ready(){return true;},update(){},dispose(){}};
 const aborter=new AbortController();
 let disposed=false,failed=false,buffer=null,requested=false,pending=false,current=null;
 const stopCurrent=()=>{
  if(!current)return;
  const source=current;current=null;source.onended=null;
  try{source.stop();}catch{/* Already ended. */}
  source.disconnect();
 };
 Promise.resolve().then(()=>load(ctx,path,aborter.signal)).then(value=>{
  if(!disposed)buffer=value;
 }).catch(error=>{
  if(!disposed){failed=true;console.error('Apollo-Aufnahme konnte nicht geladen werden:',path,error);}
 });
 return {
  get ready(){return !!buffer||failed||disposed;},
  update(active,trigger){
   if(disposed)return;
   if(!active){pending=false;stopCurrent();return;}
   if(trigger&&!requested){requested=true;pending=true;}
   if(!pending)return;
   if(failed){pending=false;return;}
   // Retry a suspended context, using the engine's existing audio unlock.
   if(ctx.state!=='running'||!buffer)return;
   pending=false;
   try{
    const source=ctx.createBufferSource();source.buffer=buffer;
    source.connect(ctx.destination);current=source;
    source.onended=()=>{if(current===source)current=null;source.disconnect();};
    source.start();
   }catch(error){stopCurrent();console.error('Apollo-Aufnahme konnte nicht abgespielt werden:',path,error);}
  },
  dispose(){
   if(disposed)return;disposed=true;pending=false;aborter.abort();stopCurrent();buffer=null;
  }
 };
}

export function createMoonNarration(ctx,{load=loadClip}={}){
 return createNarration(ctx,MOON_AUDIO.armstrong,load);
}
export function createKennedyNarration(ctx,{load=loadClip}={}){
 return createNarration(ctx,MOON_AUDIO.kennedy,load);
}

export function createArrivalNarration(ctx,{load=loadClip}={}){
 return createNarration(ctx,MOON_AUDIO.eagle,load);
}
