// Einheitlicher GLB-Loader für alle Ausstellungen, Three.js r170.
import {THREE} from './engine.js?v=5.25';
export const THREE_ADDONS=new URL('./vendor/three-r170/examples/jsm/',import.meta.url).href;
// DRACOLoader hängt Dateinamen an den Pfad an. Deshalb vollständiges Verzeichnis mit /,
// NICHT die Domain https://jsdelivr.net ohne Decoder-Dateien.
export const DRACO_PATH=THREE_ADDONS+'libs/draco/gltf/';
export function disposeModel(obj){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 obj?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});
 textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());
}
export function errorText(error){return error?.message || String(error);}
function diagnostic(file,stage,error){return new Error(`${stage}: ${file}\n${errorText(error)}`,{cause:error});}
// Texturierte und metallische PBR-Materialien brauchen ein reflektierbares Umfeld.
// Keine Manipulation der originalen Materialien oder Texturen.
export function exhibitionLighting(engine,root){
 const prior=engine.scene.environment,priorIntensity=engine.scene.environmentIntensity;
 const hemi=new THREE.HemisphereLight(0xf5fbff,0x9ba0aa,1.65);root.add(hemi);
 const key=new THREE.DirectionalLight(0xfff5e7,2.5);key.position.set(-8,15,9);root.add(key);
 const fill=new THREE.DirectionalLight(0xdceaff,1.3);fill.position.set(10,9,-8);root.add(fill);
 let active=true,target=null;
 void (async()=>{let generator,room;try{
  const {RoomEnvironment}=await import(THREE_ADDONS+'environments/RoomEnvironment.js');if(!active)return;
  generator=new THREE.PMREMGenerator(engine.renderer);room=new RoomEnvironment();
  target=generator.fromScene(room,.04);engine.scene.environment=target.texture;engine.scene.environmentIntensity=1.0;
 }catch(error){console.error('Ausstellungsbeleuchtung: RoomEnvironment/PMREM fehlgeschlagen:',error);}
 finally{room?.dispose?.();generator?.dispose();}})();
 return ()=>{active=false;if(target){if(engine.scene.environment===target.texture){engine.scene.environment=prior;engine.scene.environmentIntensity=priorIntensity;}target.dispose();target=null;}};
}
// Mehrzeilige, dynamische Diagnose auf dem Sockel; keine Ersatzgeometrie.
export function modelStatus(width,height,name){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=Math.max(240,Math.round(1536*height/width));
 const ctx=canvas.getContext('2d'),tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
 let message='',failed=false;
 function wrap(text,max){const lines=[];for(const para of text.split('\n')){let line='';for(const word of para.split(/\s+/)){if(!word)continue;if(ctx.measureText(word).width>max){if(line){lines.push(line);line='';}for(const char of word){if(ctx.measureText(line+char).width>max){lines.push(line);line='';}line+=char;}}else{const next=line?line+' '+word:word;if(ctx.measureText(next).width>max){lines.push(line);line=word;}else line=next;}}if(line)lines.push(line);}return lines;}
 function refresh(text,isError=false){message=String(text);failed=isError;const W=canvas.width,H=canvas.height;ctx.fillStyle=isError?'#471f24':'#142b34';ctx.fillRect(0,0,W,H);ctx.strokeStyle=isError?'#ffb2ad':'#739eaf';ctx.lineWidth=7;ctx.strokeRect(5,5,W-10,H-10);ctx.fillStyle='#f4f9ff';ctx.textAlign='left';ctx.textBaseline='top';const title=Math.min(56,H*.19);ctx.font=`bold ${title}px system-ui`;ctx.fillText(name,25,15,W-50);let size=Math.min(44,H*.16),lines;for(;size>8;size-=2){ctx.font=`${size}px system-ui`;lines=wrap(message,W-50);if(lines.length*size*1.20<=H-title-45)break;}ctx.font=`${size}px system-ui`;lines=wrap(message,W-50);ctx.fillStyle=isError?'#ffd7d2':'#b8e2ef';lines.forEach((s,i)=>ctx.fillText(s,25,title+27+i*size*1.20));tex.needsUpdate=true;}
 refresh('Modell wird geladen …');
 return {mesh,refresh,get message(){return message;},get failed(){return failed;}};
}
// Render-only detail view of a part of an existing model; the GLB is not edited.
function selectDetail(gltf,index){if(index==null)return gltf.scene;let node=null;gltf.scene.traverse(o=>{if(gltf.parser.associations.get(o)?.nodes===index)node=o;});if(!node){const name=gltf.parser.json.nodes[index]?.name;if(name)node=gltf.scene.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name));}if(!node)throw new Error(`GLB-Detailknoten ${index} nicht gefunden`);const keep=new Set();node.traverse(o=>keep.add(o));for(let p=node;p;p=p.parent)keep.add(p);gltf.scene.traverse(o=>{if(!keep.has(o))o.visible=false;});return node;}
export function fitModel(ex,gltf){
 const {meta,pivot}=ex,model=gltf.scene,axis=new THREE.Group();axis.add(model);
 if(meta.rotateX)axis.rotation.x=meta.rotateX;if(meta.rotateY)axis.rotation.y=meta.rotateY;
 const detail=selectDetail(gltf,meta.detailNode);axis.updateWorldMatrix(true,true);
 const bounds=new THREE.Box3().setFromObject(detail),s=bounds.getSize(new THREE.Vector3()),c=bounds.getCenter(new THREE.Vector3());
 const span=Math.hypot(s.x,s.z),max=meta.miniature?Math.max(s.x,s.y,s.z):meta.fit==='horizontal'?Math.max(s.x,s.z):meta.fit==='height'?s.y:Math.max(s.y,span);
 if(bounds.isEmpty()||!Number.isFinite(max)||max<=0||![c.x,c.y,c.z].every(Number.isFinite))throw new Error('GLB enthält keine darstellbare Geometrie oder ungültige Bounding Box');
 const k=meta.worldScale??(meta.lifeSize?meta.size/max:Math.min((meta.size??2.2)/max,Math.min(meta.width??2.8,meta.depth??2.7)*.94/Math.max(.000001,span),(6.9-(meta.height??.8))/Math.max(.000001,s.y)));
 if(!Number.isFinite(k)||k<=0)throw new Error('Ungültiger Modellmassstab');
 const holder=new THREE.Group();holder.add(axis);holder.scale.setScalar(k);holder.position.set(-c.x*k,-bounds.min.y*k,-c.z*k);pivot.add(holder);
 model.traverse(o=>{if(o.isMesh){o.castShadow=!!meta.groundModel;o.receiveShadow=!!meta.groundModel;o.raycast=()=>{};}});
 ex.modelHolder=holder;ex.modelScale=k;ex.modelBounds=bounds.clone();
 ex.loaded=true;ex.status.refresh(meta.credit??'3D-Modell · hochgeladen');
 // Optionaler, levelbezogener Zugriff auf die eingebetteten Originalanimationen.
 ex.onModelLoaded?.(gltf);
}
// A staged queue keeps deferred GLBs out of the network/decoder entirely.
// Waiting workers share the same decoder and resume when the next stage is
// released. No second pool, duplicate request or hidden pre-decoding.
export function createModelLoadQueue(initial,deferred=[]){
 const ready=[...initial],later=[...deferred],waiters=new Set();
 let stopped=false,released=later.length===0;
 const wake=()=>{for(const resolve of waiters)resolve();waiters.clear();};
 return {
  async take(){
   while(!stopped){
    if(ready.length)return ready.shift();
    if(released)return null;
    await new Promise(resolve=>waiters.add(resolve));
   }
   return null;
  },
  releaseDeferred(){
   if(stopped||released)return false;
   released=true;ready.unshift(...later);later.length=0;wake();return true;
  },
  stop(){stopped=true;ready.length=later.length=0;wake();},
  get released(){return released;}
 };
}
export function startModelLoading(objects,{deferred=[],concurrency=2,decoderWorkers=2,prefetch=false}={}){
 const all=[...objects,...deferred],queue=createModelLoadQueue(objects,deferred);
 let alive=true,decoder=null;const abort=new AbortController();
 function fail(ex,error){if(!alive)return;ex.status.refresh(errorText(error),true);console.error('[GLB]',ex.meta.name,ex.meta.file,error);}
 async function run(){
  if(location.protocol==='file:'){for(const ex of all)fail(ex,diagnostic(ex.meta.file,'file:// / CORS','Über GitHub Pages oder einen lokalen HTTP-Server öffnen.'));return;}
  let loader;
  try{const {GLTFLoader}=await import(THREE_ADDONS+'loaders/GLTFLoader.js');if(!alive)return;loader=new GLTFLoader();}catch(e){for(const ex of all)fail(ex,diagnostic(ex.meta.file,'GLTFLoader-Import',e));return;}
  try{const {DRACOLoader}=await import(THREE_ADDONS+'loaders/DRACOLoader.js');if(!alive)return;decoder=new DRACOLoader();decoder.setDecoderPath(DRACO_PATH);decoder.setWorkerLimit(decoderWorkers);loader.setDRACOLoader(decoder);}catch(e){for(const ex of all)fail(ex,diagnostic(ex.meta.file,'DRACOLoader-Import / '+DRACO_PATH,e));return;}
  // Pipeline one download ahead of parsing. At most two complete GLB
  // buffers are resident; all scene placement is still serial for Mars.
  async function downloadNext(){
   const ex=await queue.take();if(!alive||!ex)return null;
   const file=ex.meta.file,url=new URL(file,document.baseURI);
   try{
    const response=await fetch(url,{signal:abort.signal,cache:'default'});
    if(!response.ok)throw new Error(`HTTP ${response.status} ${response.statusText} · ${url.href}`);
    const buffer=await response.arrayBuffer();
    return {ex,file,url,buffer,type:response.headers.get('content-type')};
   }catch(error){return {ex,file,url,error};}
  }
  async function worker(){
   let pending=downloadNext();
   while(alive){
    const item=await pending;if(!alive||!item)return;
    const {ex,file,url,buffer,type,error}=item;
    if(prefetch)pending=downloadNext();
    let model=null,stage='HTTP-Abruf';
    try{
     if(error)throw error;
     stage='GLB-Header';const data=new DataView(buffer);if(buffer.byteLength<20||data.getUint32(0,true)!==0x46546c67||data.getUint32(4,true)!==2||data.getUint32(8,true)!==buffer.byteLength)throw new Error(`Keine gültige GLB-2-Datei (${buffer.byteLength} Bytes). Serverantwort: ${type||'unbekannt'}`);
     const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,data.getUint32(12,true))));
     stage=json.extensionsRequired?.includes('KHR_draco_mesh_compression')?`GLTFLoader / Draco-Dekodierung (${DRACO_PATH})`:'GLTFLoader / Modell-Dekodierung';
     // Yield the UI between models; Draco decodes compressed meshes off-thread.
     if(prefetch)await new Promise(resolve=>setTimeout(resolve,0));
     if(!alive)return;
     const gltf=await loader.parseAsync(buffer,new URL('.',url).href);model=gltf.scene;if(!alive){disposeModel(model);return;}
     stage='Modellplatzierung';fitModel(ex,gltf);
    }catch(e){if(model)disposeModel(model);if(alive)fail(ex,diagnostic(file,stage,e));}
    if(!prefetch)pending=downloadNext();
   }
  }
  await Promise.all(Array.from({length:Math.max(1,Math.floor(concurrency))},()=>worker()));
 }
 const settled=run().catch(e=>{if(alive)for(const ex of all.filter(o=>!o.loaded))fail(ex,e);}).finally(()=>{decoder?.dispose();decoder=null;});
 return {releaseDeferred:()=>alive&&queue.releaseDeferred(),get deferredReleased(){return queue.released;},stop(){alive=false;queue.stop();abort.abort();},settled};
}
