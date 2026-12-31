// Keep the proven HTTP/Draco loader and its bounded memory footprint.
// Expose an actual per-GLB Promise.all barrier after model placement,
// including the model-specific callbacks (plant instancing, rover rigs,
// antenna articulation and collider bounds).
import {startModelLoading} from './model-loader.js?v=1.61';
export function preloadMarsModels(objects,options={},onModelProgress=()=>{}){
 let done=0;
 const resolvers=new Map();
 const promises=objects.map(ex=>new Promise(resolve=>{
  const refresh=ex.status.refresh,loaded=ex.onModelLoaded;
  const finish=()=>{
   if(!resolvers.has(ex))return;
   resolvers.delete(ex);
   ex.status.refresh=refresh;ex.onModelLoaded=loaded;
   done++;resolve(ex);onModelProgress(done,objects.length);
  };
  resolvers.set(ex,finish);
  ex.status.refresh=function(message,failed=false){refresh.call(this,message,failed);if(failed)finish();};
  ex.onModelLoaded=function(...args){loaded?.apply(this,args);finish();};
 }));
 const loading=startModelLoading(objects,options);
 // The worker pool always settles on cancellation or import failure. Never
 // strand an overlay if a requested model could not reach its callback.
 const drained=loading.settled.then(()=>{for(const finish of resolvers.values())finish();});
 const completed=Promise.all(promises);
 const ready=Promise.all([completed,drained]).then(([models])=>models);
 return {stop:()=>loading.stop(),ready,settled:loading.settled};
}
