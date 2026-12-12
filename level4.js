// Raumfahrtmuseum – originale NASA-Einzelmodelle (historische ISS-Konfiguration 2011).
import {THREE,box} from './engine.js?v=5.23';
import {mat,panel,button,display} from './astro-room.js';
export const INSTRUCTIONS='Besuche das ISS-Museum. Erkunde die NASA-Modelle und betrachte die Gesamtansichten der geplanten Konfiguration von 2011. Mit den Drehknöpfen kannst du die Exponate von allen Seiten betrachten.';
export const EXHIBITS=Object.freeze([
 {id:'zarya',name:'Sarja (Zarya)',kind:'Fracht- und Funktionsmodul'},
 {id:'quest',name:'Quest',kind:'Luftschleuse'},
 {id:'columbus',name:'Columbus',kind:'Europäisches Forschungslabor'},
 {id:'cupola',name:'Cupola',kind:'Beobachtungsmodul'},
 {id:'ams',name:'AMS-02',kind:'Teilchendetektor'},
 {id:'elc',name:'ELC-1',kind:'Externe Nutzlastplattform'},
 {id:'atv',name:'ATV',kind:'Historischer Versorgungsfrachter'},
 {id:'htv',name:'HTV',kind:'Historischer Versorgungsfrachter'}
]);
function disposeObject(obj){const g=new Set(),m=new Set(),t=new Set();obj.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const a of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){m.add(a);for(const v of Object.values(a))if(v?.isTexture)t.add(v);}});for(const a of t)a.dispose();for(const a of m)a.dispose();for(const a of g)a.dispose();}
function putPanel(parent,p,x,y,z,yaw=0){p.mesh.position.set(x,y,z);p.mesh.rotation.y=yaw;parent.add(p.mesh);return p;}
function photo(parent,x,z,file){const group=new THREE.Group();group.position.set(x,3.80,z);group.add(box(5.34,4.06,.12,mat(0x17242e)));const tex=new THREE.TextureLoader().load(file);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const picture=new THREE.Mesh(new THREE.PlaneGeometry(5.10,3.825),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));picture.position.z=.07;group.add(picture);parent.add(group);return group;}
export function buildLevel(engine){
 engine.setTask(null,'');engine.setMainTableVisible(false);engine.interactionReach=1.8;
 const root=new THREE.Group();engine.add(root,{solid:false});let alive=true;
 const prev=engine.ambientLight.intensity;engine.ambientLight.intensity=2.1;
 // The original room shell, tiled floor, camera, door and locomotion remain in use.
 putPanel(root,panel(6.6,.52,'RAUMFAHRTMUSEUM · ISS'),0,6.15,-8.33);
 photo(root,-4.7,-8.33,'./assets/iss/iss-2011-1.jpg');photo(root,4.7,-8.33,'./assets/iss/iss-2011-2.jpg');
 for(const x of [-4.7,4.7])putPanel(root,panel(5.55,.27,'ISS · geplante Konfiguration 2011 · Courtesy: NASA'),x,1.65,-8.24);
 const exhibits=[];
 for(let i=0;i<EXHIBITS.length;i++){
  const meta=EXHIBITS[i],side=i<4?-1:1,row=i%4;
  const stand=new THREE.Group();stand.position.set(side*5.5,0,-5.55+row*3.7);stand.rotation.y=side<0?Math.PI/2:-Math.PI/2;
  const pedestal=mat(0x26343c,{metalness:.28,roughness:.52});stand.add(box(2.96,.70,2.70,pedestal,0,.35,0),box(3.05,.10,2.77,mat(0x89969b),0,.75,0));
  const plinth=box(2.42,.055,2.30,mat(0x17242d),0,.8275,0);stand.add(plinth);
  // Physical collision only with the pedestal. The model rotates above it.
  stand.updateWorldMatrix(true,true);engine.addFurniture(stand,new THREE.Box3().setFromObject(stand));
  const modelPivot=new THREE.Group();modelPivot.position.y=.855;stand.add(modelPivot);
  const label=putPanel(stand,panel(2.65,.25,[meta.name+' · '+meta.kind]),0,.56,1.395);
  const status=putPanel(stand,panel(1.80,.22,'Modell wird geladen …'),0,1.08,1.45);
  const ex={meta,modelPivot,status,loaded:false,rotating:false};exhibits.push(ex);
  // The face is deliberately outside the pedestal so it is reachable and not hidden by geometry.
  const ctl=new THREE.Group();ctl.position.set(0,0,1.45);stand.add(ctl);
  const face=button(engine,ctl,0,1.36,'Drehen / Stopp',()=>{if(!ex.loaded)return;ex.rotating=!ex.rotating;face.refresh(ex.rotating?'Stopp':'Drehen');},{w:1.38,h:.26});
  const light=new THREE.PointLight(0xffffff,34,6,2);light.position.set(0,3.9,1.7);stand.add(light);
 }
 // No invented learning puzzle: this is an explicit provisional museum exit.
 const terminal=new THREE.Group();terminal.position.set(2.05,1.4,-8.03);engine.add(terminal,{solid:false});
 display(terminal,0,.38,1.45,.22,'Museumsausgang');
 button(engine,terminal,0,0,'Weiter',()=>engine.completeLevel(),{w:1.3,h:.29});
 // Lazy loading keeps Level 0–3 independent of this optional loader.
 async function load(){
  let loader;
  try{const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js');loader=new GLTFLoader();}catch(e){if(alive)for(const x of exhibits)x.status.refresh('3D-Loader nicht erreichbar');console.error(e);return;}
  let index=0;
  async function worker(){while(alive&&index<exhibits.length){const x=exhibits[index++];try{
   const gltf=await loader.loadAsync('./assets/iss/'+x.meta.id+'.glb');const model=gltf.scene;if(!alive){disposeObject(model);return;}
   model.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(model);const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
   const max=Math.max(size.y,Math.hypot(size.x,size.z));if(!Number.isFinite(max)||max<=0){disposeObject(model);throw new Error('Ungültige Modellabmessungen');}
   const s=2.26/max;model.scale.multiplyScalar(s);model.position.addScaledVector(center,-s);model.position.y+=size.y*s/2;
   model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});x.modelPivot.add(model);x.loaded=true;x.status.refresh('Courtesy: NASA');
  }catch(e){if(alive)x.status.refresh('Modell nicht verfügbar');console.error(x.meta.name,e);}}}
  await Promise.all([worker(),worker()]);
 }
 void load();engine.setUpdate(dt=>{for(const x of exhibits)if(x.loaded&&x.rotating)x.modelPivot.rotation.y+=dt*.55;});
 engine.setCleanup(()=>{alive=false;engine.ambientLight.intensity=prev;});
}
