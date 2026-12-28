// Dedicated decoder only for the two instances of the new Oumuamua GLB.
// All other models still use the untouched project loader.
import {fitModel,disposeModel,THREE_ADDONS} from './model-loader.js?v=1.54';
import {MeshoptDecoder} from './meshopt-decoder188.mjs';
export function loadOumuamua(entry){
 let alive=true,loaded=null;const abort=new AbortController();
 const settled=(async()=>{try{
  const [{GLTFLoader}]=await Promise.all([import(THREE_ADDONS+'loaders/GLTFLoader.js'),MeshoptDecoder.ready]);
  if(!alive)return;
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),url=new URL(entry.meta.file,document.baseURI);
  const res=await fetch(url,{signal:abort.signal});if(!res.ok)throw Error('HTTP '+res.status);
  const buffer=await res.arrayBuffer();if(!alive)return;
  const gltf=await loader.parseAsync(buffer,new URL('.',url).href);loaded=gltf.scene;
  if(!alive){disposeModel(loaded);loaded=null;return;}
  fitModel(entry,gltf);
 }catch(error){if(alive){entry.status.refresh(error.message,true);console.error('[Oumuamua GLB]',error);}if(loaded&&!entry.loaded)disposeModel(loaded);}})();
 return {settled,stop(){alive=false;abort.abort();}};
}
