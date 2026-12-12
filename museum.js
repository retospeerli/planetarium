// Shared museum display machinery. No changes to the original engine.
import {THREE,box,createDarkLabFloorMaterial} from './engine.js?v=5.23';
import {mat,panel,button,display,simpleExit} from './astro-room.js?v=1.06';
const CDN='https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/';
function disposeObject(obj){const g=new Set(),m=new Set(),t=new Set();obj.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const a of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){m.add(a);for(const v of Object.values(a))if(v?.isTexture)t.add(v);}});for(const a of t)a.dispose();for(const a of m)a.dispose();for(const a of g)a.dispose();}
function put(parent,p,x,y,z){p.mesh.position.set(x,y,z);parent.add(p.mesh);return p;}
export function wallPhoto(root,x,z,file,label){const g=new THREE.Group();g.position.set(x,3.65,z);root.add(g);g.add(box(5.35,4.05,.12,mat(0x26343c)));const t=new THREE.TextureLoader().load(file);t.colorSpace=THREE.SRGBColorSpace;const pic=new THREE.Mesh(new THREE.PlaneGeometry(5.10,3.825),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));pic.position.z=.07;g.add(pic);put(g,panel(5.15,.26,label),0,-2.18,.08);}
function hall(engine,half,root){
 const prev={ambient:engine.ambientLight.intensity};engine.ambientLight.intensity=2.1;engine.setMainTableVisible(false);engine.interactionReach=1.8;
 if(half!==8.5){engine.roomHalf=half;engine.doorShiftZ=8.5-half;engine.roomShell.forEach(o=>o.visible=false);for(const {object,z} of engine.portalParts)object.position.z=z+engine.doorShiftZ;
  const w=mat(0x66757e,{roughness:.9}),h=7.5;const floor=box(half*2,.22,half*2,createDarkLabFloorMaterial(),0,-.11,0);root.add(floor,box(half*2,.18,half*2,w,0,h+.09,0),box(half*2,h,.22,w,0,h/2,half));
  const opening=2.95,wing=half-opening/2,lintel=3.91;for(const sign of [-1,1])root.add(box(wing,h,.22,w,sign*(opening/2+wing/2),h/2,-half),box(.22,h,half*2,w,sign*half,h/2,0));root.add(box(opening,h-lintel,.22,w,0,(h+lintel)/2,-half));
  const lm=mat(0xe4faff,{emissive:0xd9f5ff,emissiveIntensity:1.3});for(const x of [-half*.55,half*.55])for(const z of [-half*.60,0,half*.60]){root.add(box(4.4,.09,.30,lm,x,h-.25,z));const light=new THREE.PointLight(0xe5f5ff,65,18,2);light.position.set(x,h-.45,z);root.add(light);}
 }
 return ()=>{engine.ambientLight.intensity=prev.ambient;engine.setPlanetariumMode(false);};
}
function makeGlobe(meta){const t=new THREE.TextureLoader().load(meta.texture);t.colorSpace=THREE.SRGBColorSpace;return new THREE.Mesh(new THREE.SphereGeometry(.5,96,64),mat(0xffffff,{map:t}));}
// Externes Exponat: erst nach bewusstem Klick laden, nie als lokale GLB ausgeben.
function openExternalExhibit(engine,meta){
 if(engine.state!=='playing'||engine.dialogOpen)return;
 engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
 const d=document.createElement('dialog');d.setAttribute('aria-label',meta.name+' – 3D-Viewer');
 d.style.cssText='width:min(92vw,1120px);height:min(86vh,780px);max-width:none;max-height:none;padding:12px;background:#192b35;color:#edf6f7;border:1px solid #607780;border-radius:8px;overflow:hidden';
 const wrap=document.createElement('div');wrap.style.cssText='height:100%;display:flex;flex-direction:column;gap:8px';
 const bar=document.createElement('div');bar.style.cssText='display:flex;align-items:center;gap:12px;flex-wrap:wrap';
 const title=document.createElement('strong');title.textContent=meta.name+' · '+meta.credit;
 const link=document.createElement('a');link.href=meta.external;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Auf Sketchfab öffnen';link.style.color='#a6dcff';
 const back=document.createElement('button');back.type='button';back.textContent='Zurück ins Museum';back.style.marginLeft='auto';
 bar.append(title,link,back);const frame=document.createElement('iframe');frame.title=meta.name;frame.style.cssText='flex:1;width:100%;min-height:0;border:0';frame.allow='autoplay; fullscreen; xr-spatial-tracking';frame.allowFullscreen=true;frame.src=meta.embed;
 wrap.append(bar,frame);d.append(wrap);document.body.append(d);
 const close=(resume=true)=>{if(engine.researchClose!==close)return;engine.researchClose=null;frame.remove();d.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();};
 engine.researchClose=close;back.addEventListener('click',()=>close());d.addEventListener('cancel',e=>{e.preventDefault();close();});
 try{d.showModal();back.focus();}catch(e){close(false);console.error(e);}
}
export function buildMuseum(engine,{title,half=8.5,exhibits,decorate,exitTask}){
 engine.setTask(null,'');const root=new THREE.Group();engine.add(root,{solid:false});const restore=hall(engine,half,root);let alive=true,decoder=null;let done=false;
 put(root,panel(7,.52,title),0,6.16,-half+.18);decorate?.(root,half);
 const objects=[];
 for(const meta of exhibits){
  const {x,z,yaw=0,width=2.8,depth=2.7,height=.80,size=2.2}=meta;
  const stand=new THREE.Group();stand.position.set(x,0,z);stand.rotation.y=yaw;
  stand.add(box(width-.08,height-.10,depth-.08,mat(0x26343c,{metalness:.25}),0,(height-.10)/2,0),box(width,.10,depth,mat(0x89969b),0,height-.05,0));
  stand.updateWorldMatrix(true,true);engine.addFurniture(stand,new THREE.Box3().setFromObject(stand));
  const pivot=new THREE.Group();pivot.position.y=height+.035;stand.add(pivot);
  const signY=Math.min(.54,height*.68);put(stand,panel(width*.93,.25,[meta.name+' · '+meta.kind]),0,signY,depth/2+.012);
  const control=new THREE.Group();control.position.z=depth/2+.012;stand.add(control);
  const status=put(control,panel(Math.min(width*.88,2.4),.21,'Modell wird geladen …'),0,height+.34,.01);
  if(meta.embed){status.refresh(meta.credit);button(engine,control,0,height+.63,'3D-Viewer öffnen',()=>openExternalExhibit(engine,meta),{w:2.1,h:.25});continue;}
  const ex={meta,pivot,status,loaded:false,rotating:false};objects.push(ex);
  const ctl=button(engine,control,0,height+.63,'Drehen',()=>{if(!ex.loaded)return;ex.rotating=!ex.rotating;ctl.refresh(ex.rotating?'Stopp':'Drehen');},{w:1.20,h:.25});
  // No transparent collision boxes on the models. Pedestal only; model click controls on front.
  const light=new THREE.PointLight(0xffffff,26,8,2);light.position.set(0,Math.min(6.7,height+size+1.15),depth/2+.4);stand.add(light);
 }
 if(exitTask)simpleExit(engine,{half,...exitTask});

 function fit(ex,model){
  const {meta,pivot,status}=ex;const axis=new THREE.Group();axis.add(model);if(meta.rotateX)axis.rotation.x=meta.rotateX;if(meta.rotateY)axis.rotation.y=meta.rotateY;
  axis.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(axis);const s=bounds.getSize(new THREE.Vector3()),c=bounds.getCenter(new THREE.Vector3());
  const max=meta.fit==='horizontal'?Math.max(s.x,s.z):meta.fit==='height'?s.y:Math.max(s.y,Math.hypot(s.x,s.z));
  if(!Number.isFinite(max)||max<=0)throw new Error('Ungültige Modellgrösse');
  const wanted=meta.size??2.2;const scale=wanted/max;const safe=Math.min(scale,Math.min(meta.width??2.8,meta.depth??2.7)*.96/Math.max(.001,Math.hypot(s.x,s.z)),(7.0-(meta.height??.8))/Math.max(.001,s.y));
  const holder=new THREE.Group();holder.scale.setScalar(safe);holder.add(axis);holder.position.set(-c.x*safe,-bounds.min.y*safe,-c.z*safe);pivot.add(holder);
  model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});ex.loaded=true;status.refresh(meta.credit??'3D-Modell · hochgeladen');
 }
 async function load(){
  // Lazy loading preserves the science levels and lets models without Draco load even if its decoder fails.
  let loader;try{const {GLTFLoader}=await import(CDN+'loaders/GLTFLoader.js');loader=new GLTFLoader();}catch(e){if(alive)for(const ex of objects)if(ex.meta.texture)fit(ex,makeGlobe(ex.meta));else ex.status.refresh('3D-Loader nicht verfügbar');console.error(e);return;}
  try{const {DRACOLoader}=await import(CDN+'loaders/DRACOLoader.js');if(!alive)return;decoder=new DRACOLoader();decoder.setDecoderPath(CDN+'libs/draco/gltf/');decoder.setWorkerLimit(2);loader.setDRACOLoader(decoder);}catch(e){console.warn('Draco-Decoder nicht verfügbar',e);}
  let next=0;
  async function worker(){while(alive&&next<objects.length){const ex=objects[next++];let model;try{model=ex.meta.texture?makeGlobe(ex.meta):(await loader.loadAsync(ex.meta.file)).scene;if(!alive){disposeObject(model);return;}fit(ex,model);}catch(e){if(model)disposeObject(model);if(alive)ex.status.refresh('Modell nicht verfügbar');console.error(ex.meta.name,e);}}}
  await Promise.all([worker(),worker()]);
 }
 void load().finally(()=>{done=true;decoder?.dispose();});
 engine.setUpdate(dt=>{for(const ex of objects)if(ex.loaded&&ex.rotating)ex.pivot.rotation.y+=dt*.55;});
 engine.setCleanup(()=>{alive=false;restore();if(done)decoder?.dispose();});
}
