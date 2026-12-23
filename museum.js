import {nearestTask,observationTasks} from './task-guidance.js?v=1.29';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
// Shared museum display machinery. No changes to the original engine.
import {THREE,box,createDarkLabFloorMaterial} from './engine.js?v=5.25';
import {mat,panel,button,display,simpleExit} from './astro-room.js?v=1.29';
import {exhibitionLighting,modelStatus,startModelLoading} from './model-loader.js?v=1.15';
function put(parent,p,x,y,z){p.mesh.position.set(x,y,z);parent.add(p.mesh);return p;}
export function wallPhoto(root,x,z,file,label){const g=new THREE.Group();g.position.set(x,3.65,z);root.add(g);g.add(box(5.35,4.05,.12,mat(0x26343c)));const t=new THREE.TextureLoader().load(file);t.colorSpace=THREE.SRGBColorSpace;const pic=new THREE.Mesh(new THREE.PlaneGeometry(5.10,3.825),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));pic.position.z=.07;g.add(pic);put(g,panel(5.15,.26,label),0,-2.18,.08);}
export function hall(engine,half,root){
 const prev={ambient:engine.ambientLight.intensity,far:engine.camera.far};engine.camera.far=Math.max(prev.far,half*4);engine.camera.updateProjectionMatrix();engine.ambientLight.intensity=2.1;engine.setMainTableVisible(false);engine.interactionReach=1.8;
 if(half!==8.5){engine.roomHalf=half;engine.doorShiftZ=8.5-half;engine.roomShell.forEach(o=>o.visible=false);for(const {object,z} of engine.portalParts)object.position.z=z+engine.doorShiftZ;
  const w=mat(0x66757e,{roughness:.9}),h=7.5;const floor=box(half*2,.22,half*2,createDarkLabFloorMaterial(),0,-.11,0);root.add(floor,box(half*2,.18,half*2,w,0,h+.09,0),box(half*2,h,.22,w,0,h/2,half));
  const opening=2.95,wing=half-opening/2,lintel=3.91;for(const sign of [-1,1])root.add(box(wing,h,.22,w,sign*(opening/2+wing/2),h/2,-half),box(.22,h,half*2,w,sign*half,h/2,0));root.add(box(opening,h-lintel,.22,w,0,(h+lintel)/2,-half));
  const lm=mat(0xe4faff,{emissive:0xd9f5ff,emissiveIntensity:1.3});for(const x of [-half*.55,half*.55])for(const z of [-half*.60,0,half*.60]){root.add(box(4.4,.09,.30,lm,x,h-.25,z));const light=new THREE.PointLight(0xe5f5ff,65,18,2);light.position.set(x,h-.45,z);root.add(light);}
 }
 return ()=>{engine.ambientLight.intensity=prev.ambient;engine.camera.far=prev.far;engine.camera.updateProjectionMatrix();engine.setPlanetariumMode(false);};
}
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
// Eine physische Ausstellungseinheit pro Modell. Nur Sockel kollidiert mit Spielern.
export function addExhibit(engine,meta){
 const {x,z,yaw=0,width=2.8,depth=2.7,height=.80,size=2.2}=meta;
 const stand=new THREE.Group();stand.position.set(x,0,z);stand.rotation.y=yaw;
 const body=roundedSlab(width-.12,height-.09,depth-.12,mat(0x26343c,{metalness:.25}),.10);body.position.y=(height-.09)/2+.025;const top=roundedSlab(width,.045,depth,mat(0x89969b),.075);top.position.y=height-.0225;stand.add(body,top);
 stand.updateWorldMatrix(true,true);engine.addFurniture(stand,new THREE.Box3().setFromObject(stand));
 const pivot=new THREE.Group();pivot.position.y=height+(meta.miniature?0:.035);stand.add(pivot);
 const control=new THREE.Group();control.position.z=depth/2+.035;stand.add(control);
 // Die Tafel ist vor dem Sockel und nicht im Modell. Fehler werden mehrzeilig dargestellt.
 const status=modelStatus(width*.94,.52,meta.name);status.mesh.position.set(0,Math.max(.30,height-.29),.035);control.add(status.mesh);
 const statusGroup=new THREE.Group();statusGroup.name=meta.name+' · Modellstatus';statusGroup.position.copy(status.mesh.position);control.add(statusGroup);status.mesh.position.set(0,0,0);statusGroup.add(status.mesh);
 engine.register(statusGroup,{interactive:true,solid:false,hoverHint:'Modellinformationen / Fehler anzeigen',onClick(){engine.showInteractionNotice(meta.name+' — '+meta.kind+'\n'+status.message);}});
 const ex={meta,pivot,status,control,loaded:false,rotating:false};
 if(meta.embed){status.refresh(meta.credit+' · externer Viewer');button(engine,control,0,height+.14,'3D-Viewer öffnen',()=>openExternalExhibit(engine,meta),{w:Math.min(width*.9,2.1),h:.24});return null;}
 const ctl=button(engine,control,0,height+.14,'Drehen',()=>{if(!ex.loaded)return;ex.rotating=!ex.rotating;ctl.refresh(ex.rotating?'Stopp':'Drehen');},{w:1.10,h:.24});
 return ex;
}
export function buildMuseum(engine,{title,half=8.5,exhibits,decorate,exitTask,configureExhibit}){
 engine.setTask(null,'');const root=new THREE.Group();engine.add(root,{solid:false});const restore=hall(engine,half,root);const restoreLighting=exhibitionLighting(engine,root);
 put(root,panel(7,.52,title),0,6.16,-half+.18);decorate?.(root,half);
 const objects=exhibits.map(meta=>addExhibit(engine,meta)).filter(Boolean);
 const visits=observationTasks(engine,exhibits.map(m=>({x:m.x,z:m.z,radius:Math.max(2.6,(m.width??2.8)/2+1.1),text:'Betrachte '+m.name+' und erkunde das Modell.'})),2);
 if(exitTask)simpleExit(engine,{half,...exitTask,ready:()=>visits.complete});
 engine.setTaskProvider(p=>{visits.update();return nearestTask(p,visits.tasks,'Beantworte am Ausgang die Abschlussfrage.');});
 for(const ex of objects)configureExhibit?.(ex,engine);
 const loading=startModelLoading(objects);
 engine.setUpdate(dt=>{for(const ex of objects){if(ex.loaded&&ex.rotating)ex.pivot.rotation.y+=dt*.55;ex.animation?.update(dt);}});
 engine.setCleanup(()=>{loading.stop();for(const ex of objects)ex.animation?.dispose();restoreLighting();restore();});
}
