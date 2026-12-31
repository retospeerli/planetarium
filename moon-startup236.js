// Level 4 startup only. Native loaders still own their resources and callbacks.
// Progress counts actual completed jobs (not simulated time/byte percentages).
export function captureTextureLoads(manager,build){
 const pending=new Map(),jobs=[],original={start:manager.itemStart,end:manager.itemEnd,error:manager.itemError};
 let closed=false;
 const release=()=>{
  if(manager.itemStart===start)manager.itemStart=original.start;
  if(manager.itemEnd===end)manager.itemEnd=original.end;
  if(manager.itemError===error)manager.itemError=original.error;
 };
 function start(url){
  let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  promise.catch(()=>{});
  const job={label:String(url),promise,resolve,reject,failed:false};
  jobs.push(job);const list=pending.get(url)??[];list.push(job);pending.set(url,list);
  return original.start.call(manager,url);
 }
 function end(url){
  const list=pending.get(url),job=list?.shift();
  if(job){if(!job.failed)job.resolve();if(!list.length)pending.delete(url);}
  try{return original.end.call(manager,url);}finally{if(closed&&!pending.size)release();}
 }
 function error(url){
  const job=pending.get(url)?.[0];
  if(job){job.failed=true;job.reject(new Error('Textur konnte nicht geladen werden: '+url));}
  return original.error.call(manager,url);
 }
 manager.itemStart=start;manager.itemEnd=end;manager.itemError=error;
 let value;
 try{value=build();}catch(e){for(const list of pending.values())for(const job of list)job.reject(e);release();throw e;}
 finally{closed=true;if(manager.itemStart===start)manager.itemStart=original.start;if(!pending.size)release();}
 return {value,jobs,dispose(){for(const list of pending.values())for(const job of list)job.resolve();pending.clear();release();}};
}

export function muteMoonStartup(audio){
 const original={play:audio.play,tone:audio.tone,unlock:audio.unlock};
 const noop=()=>{};let released=false;
 audio.play=audio.tone=audio.unlock=noop;
 // Pause existing WebAudio sources, including any previous short sound cue.
 // Decoding does not require a running context.
 const ctx=audio.ctx;
 if(ctx&&ctx.state!=='closed')try{ctx.suspend?.()?.catch(()=>{});}catch{}
 return {release(){
  if(released)return;released=true;
  for(const key of Object.keys(original))if(audio[key]===noop)audio[key]=original[key];
  original.unlock?.call(audio);
 }};
}

export function watchModel(ex){
 const status=ex.status,previous=status.refresh;
 let failure=null,done=false,resolve,reject;
 const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});promise.catch(()=>{});
 // Model-loader sets loaded just before the material/placement callback.
 // The actual job is resolved after the loader queue itself settles below.
 status.refresh=function(message,error=false){
  if(error)failure=message;
  return previous.call(this,message,error);
 };
 const originalLoaded=ex.onModelLoaded;
 ex.onModelLoaded=function(...args){
  const result=originalLoaded?.apply(this,args);
  if(!done){done=true;resolve();}
  return result;
 };
 if(ex.loaded&&!status.failed){done=true;resolve();}
 return {label:ex.meta.file,promise,finish(cancelled){
  if(cancelled){resolve();return;}
  if(failure||status.failed||!ex.loaded){reject(new Error('3D-Modell nicht bereit: '+ex.meta.name+' · '+ex.meta.file+(failure?' · '+failure:'')));return;}
  resolve();
 }};
}

export function startMoonAudio(ctx,paths){
 const controller=new AbortController(),assets=new Map();
 if(ctx)for(const path of paths){
  const promise=(async()=>{
   const response=await fetch(path,{signal:controller.signal});
   if(!response.ok)throw new Error('Audio konnte nicht geladen werden: '+path+' (HTTP '+response.status+')');
   return ctx.decodeAudioData(await response.arrayBuffer());
  })();
  promise.catch(()=>{});assets.set(path,promise);
 }
 return {jobs:[...assets].map(([label,promise])=>({label,promise})),load:(_ctx,path)=>assets.get(path),dispose(){controller.abort();assets.clear();}};
}

export async function awaitMoonAssets(jobs,queues,report,cancelled){
 let completed=0;
 report(12,'Lade Mond-Terrain, 3D-Modelle, Texturen und Funkaufnahmen …',completed,jobs.length);
 // Queue promises also cover asynchronous GLTF parse callbacks and embedded
 // images. Per-item promises only report progress; the barrier waits for all.
 const watched=jobs.map(({label,promise})=>Promise.resolve(promise).then(()=>{
  completed++;if(!cancelled())report(12+Math.floor(72*completed/Math.max(1,jobs.length)),'Geladen: '+label.split('/').pop(),completed,jobs.length);
 }));
 try{await Promise.all([...watched,...queues]);}
 catch(error){if(cancelled())return false;throw error;}
 return !cancelled();
}
