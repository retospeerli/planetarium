// Level 0 only. Original textured models, a physical exhibition and the actual
// carry / label / jetpack mechanics used by the subsequent levels.
import {THREE,TABLE,EYE,box} from './engine.js?v=5.25';
import {ORBIT_MODELS} from './level7-iss229.js?v=2.29';
import {graniteMaterial,plasterMaterialFactory,acousticCeilingMaterial,circularCeilingLight,createGoalMonitor,technicalImage} from './museum-display255.js';
import {V,mat} from './astro-room.js?v=2.27';
import {createEarthTextures,preloadEarthImages} from './earth-textures-v168.js';
import {buildPlanet} from './level3-252.js?v=2.52';
import {bodyMaterial} from './level3-light239.js';
import {PLANET_INFO} from './astro.js?v=1.65';
import {startModelLoading,THREE_ADDONS} from './model-loader.js?v=1.59';
import {colorShuttleExternalTank} from './shuttle-tank179.js?v=1.79';
import {createFlightCollision,installJetpack} from './planet-jetpack175.js?v=1.82';
import {nearestTask} from './task-guidance.js?v=1.59';

export const INSTRUCTIONS='Entdecke die Ausstellung, lies die acht Lernzieltafeln und übe am grossen Tisch: Raketen beschriften, Erde, Mond und Mars transportieren. Übe danach den Flug mit dem Jetpack. Linksklick: aufnehmen und absetzen. WASD: gehen, Maus: umschauen.';
export const LEARNING_GOALS=[
 {title:'Level 1 · Erde und Himmelskörper',lines:['Du kannst die Erdrotation, Tag und Nacht sowie die Ortszeit erklären.','Du kannst die Sonne, Planeten, Monde, Sterne und kleine Himmelskörper unterscheiden.','Du kannst die Grösse von Erde und Mond vergleichen und Mondkrater erkennen.']},
 {title:'Level 2 · Erde, Sonne und Mond',lines:['Du kannst Tag, Monat und Jahr durch die Bewegungen der Himmelskörper erklären.','Du kannst die Jahreszeiten und die Mondphasen erklären.','Du kannst Sonnen- und Mondfinsternisse am Modell erklären.']},
 {title:'Level 3 · Unser Sonnensystem',lines:['Du kennst die acht Planeten, ihre Reihenfolge, Grössen und Besonderheiten.','Du kannst Entfernungen, Umlaufbahnen und die Unterschiede zwischen Sonnen- und Sterntag erklären.','Du kannst die Wirkung der Schwerkraft auf verschiedenen Himmelskörpern vergleichen.']},
 {title:'Level 4 · Apollo und der Mond',lines:['Du kennst die wichtigsten Teile der Saturn V und der Mondlandefähre.','Du kannst den Ablauf einer Mondmission und die Gefahren auf dem Mond erklären.','Du kannst Experimente durchführen und Mondgestein untersuchen.']},
 {title:'Level 5 · Meteoriten und Himmelskörper',lines:['Du kannst Asteroiden, Kometen, Meteoroiden, Meteore und Meteoriten unterscheiden.','Du kannst Gesteins- und Eisenmeteoriten erkennen und Grössen vergleichen.','Du kannst Einschlagkrater auf Erde und Mond und ihre Veränderung erklären.']},
 {title:'Level 6 · Mars',lines:['Du kennst die Bedingungen auf dem Mars und die Aufgaben der Rover.','Du kannst erklären, was Menschen auf dem Mars zum Überleben brauchen.','Du kannst Aufgaben zu Energie, Treibhäusern, Lebensraum und Funk lösen.']},
 {title:'Level 7 · Raumstation und Raumfahrt',lines:['Du kannst die ISS und ihre wichtigsten Aufgaben erklären.','Du kannst Raumfahrzeuge, Satelliten und Weltraumteleskope unterscheiden.','Du kannst im freien Raum fliegen, dich ausrichten und Forschungsobjekte untersuchen.']},
 {title:'Level 8 · Galaxien und das Universum',lines:['Du kannst Sonnensystem, Milchstrasse und andere Galaxien unterscheiden.','Du kannst ein Schwarzes Loch als extrem kompaktes Objekt mit starker Gravitation erklären.','Du kannst beschreiben, wie sich Galaxien über lange Zeiträume verändern.']}
];
export const ROCKETS=[
 {name:'Saturn V',file:'./assets/models/apollo/saturn_v_-_nasa.glb',height:110.6},
 {name:'Langer Marsch 5',file:'./assets/models/lunar-base/long_march_5_rocket.glb',height:57},
 {name:'SLS Artemis',file:'./assets/models/orbit/artemis-ii-sls249.glb',height:98.2,rotateY:Math.PI/2},
 {name:'Falcon Heavy',file:'./assets/models/mars-base/spacex_falcon_heavy.glb',height:70},
 {name:'Space Shuttle',file:'./assets/models/shuttle/space_shuttle.glb',height:56.1,rotateY:-Math.PI/2},
 {name:'SpaceX Starship',file:'./assets/models/starship/starship_rocket_by_space_x.glb',height:124.4}
];
const ORBIT_ISS=ORBIT_MODELS.find(m=>m.name==='ISS'),ORBIT_HUBBLE=ORBIT_MODELS.find(m=>m.name==='Hubble');
export const WALL_MODELS=[
 {name:'Saturn V',file:ROCKETS[0].file,size:1.48,fit:'height'},
 {name:'Mondlandefähre · LEM',file:'./assets/models/apollo/Apollo Lunar Module.glb',size:1.35},
 {name:'Barringer-Krater',file:'./assets/models/meteorites/barringer_meteorite_crater.glb',size:2.15,fit:'horizontal',rotateY:-Math.atan2(.711,.703)},
 {name:'Hraschina · Eisenmeteorit',file:'./assets/models/meteorites/hraschina_meteorite_nhmw-min-a2.glb',size:.65},
 {name:'Sojourner',file:'./assets/mars/mars-sojourner-rover-model.glb',size:.68,fit:'horizontal'},
 {name:'Perseverance',file:'./assets/mars/mars-2020-perseverance-rover.glb',size:1.65,fit:'horizontal'},
 {name:'Internationale Raumstation ISS',file:ORBIT_ISS.file,size:2.72,fit:'horizontal',orbitSpec:ORBIT_ISS},
 {name:'Hubble',file:ORBIT_HUBBLE.file,size:1.82,fit:'horizontal',orbitSpec:ORBIT_HUBBLE}
];
const HALF=14, H=7.5, TOP=TABLE.y, PI=Math.PI;
const WALL_W=6.1,WALL_D=1.90,ISLAND_W=13.8,ISLAND_D=2.65;
const rocketX=i=>-6.0+1.58*i;
const padX=[3.45,4.80,6.15];
const ROCKET_SLOT_Z=.10, LABEL_TRAY_Z=.91;
const palette={wall:0xd5d9da,trim:0x8b999f,dark:0x273944,top:0xc3cacf,edge:0x667780,cyan:0x97c2cf};
const font='system-ui, sans-serif';
const texPaths={Moon:'./assets/level1/lroc_color_poles_2k.webp',Sun:'./assets/level3-sun.jpg',Mars:PLANET_INFO.Mars.texture,Jupiter:PLANET_INFO.Jupiter.texture,Saturn:PLANET_INFO.Saturn.texture,Ring:PLANET_INFO.Saturn.ring,Hubble0:'./assets/models/orbit/materials/hubble-metal-0.webp',Hubble1:'./assets/models/orbit/materials/hubble-metal-1.webp'};
function textFace(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=Math.max(128,Math.round(1536*h/w));
 const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
 function refresh(state){paint(ctx,canvas.width,canvas.height,state);texture.needsUpdate=true;}
 refresh(false);return {mesh,refresh};
}
function labelFace(name,w,h,{dark=false}={}){
 return textFace(w,h,(c,W,H,done)=>{
  c.fillStyle=done?'#285a46':dark?'#233741':'#eef1ef';c.fillRect(0,0,W,H);
  c.strokeStyle=done?'#8ad0a9':dark?'#7a9da8':'#8a9a9f';c.lineWidth=8;c.strokeRect(5,5,W-10,H-10);
  c.fillStyle=done||dark?'#f3f8f6':'#20313b';c.textBaseline='middle';c.textAlign='center';
  let size=Math.min(H*.51,80);do{c.font='600 '+size+'px '+font;if(c.measureText(name).width<W-72)break;size-=2;}while(size>18);
  c.fillText(name,W/2,H/2);
 });
}
function flatFace(parent,face,x,z,y=TOP+.009){
 face.mesh.rotation.x=-PI/2;face.mesh.position.set(x,y,z);parent.add(face.mesh);return face;
}
function room(engine,root){
 const prev={ambient:engine.ambientLight.intensity,main:engine.mainLight?.intensity,fill:engine.fillLight?.intensity,far:engine.camera.far,environment:engine.scene.environment,envIntensity:engine.scene.environmentIntensity};
 engine.roomHalf=HALF;engine.roomHalfX=null;engine.doorShiftZ=8.5-HALF;
 engine.roomShell.forEach(o=>o.visible=false);for(const {object,z} of engine.portalParts)object.position.z=z+engine.doorShiftZ;
 engine.camera.far=Math.max(prev.far,HALF*5);engine.camera.updateProjectionMatrix();
 // The original laboratory lights were intended for a small room. Turn
 // them off only here so they cannot bleach white surfaces and GLB maps.
 engine.ambientLight.intensity=.70;if(engine.mainLight)engine.mainLight.intensity=0;if(engine.fillLight)engine.fillLight.intensity=0;
 engine.setMainTableVisible(false);engine.interactionReach=3.05;
 const floor=graniteMaterial(),plaster=plasterMaterialFactory(),ceiling=acousticCeilingMaterial();
 const skirting=mat(0x252c35,{roughness:.8,metalness:.05}),trim=mat(0x8c9da8,{roughness:.65,metalness:.25});
 const base=box(HALF*2,.22,HALF*2,floor,0,-.11,0),roof=box(HALF*2,.18,HALF*2,ceiling,0,H+.09,0);
 base.name='Schwarze polierte Granitplatten';roof.name='Blaue Akustikdämmplatten';base.castShadow=roof.castShadow=false;root.add(base,roof);
 function wallRun(x,z,yaw,width,height=H,base=0){
  const g=new THREE.Group();g.position.set(x,base,z);g.rotation.y=yaw;root.add(g);
  const wall=box(width,height,.22,plaster(width,height),0,height/2,-.11);wall.name='Weisser rauer Verputz';wall.castShadow=false;g.add(wall);
  if(base===0){g.add(box(width,.17,.045,skirting,0,.085,.025),box(width,.012,.04,trim,0,.174,.028));}
 }
 wallRun(-HALF,0,PI/2,2*HALF);wallRun(HALF,0,-PI/2,2*HALF);wallRun(0,HALF,PI,2*HALF);
 const opening=2.95,wing=HALF-opening/2,lintel=3.91;
 for(const s of [-1,1])wallRun(s*(opening/2+wing/2),-HALF,0,wing);
 wallRun(0,-HALF,0,opening,H-lintel,lintel);
 // Real circular fixtures with matte diffusers; the acoustic ceiling grid
 // is a continuous PBR surface, not white strips or unstructured plaster.
 for(const x of [-10.5,-3.5,3.5,10.5])for(const z of [-10.5,-3.5,3.5,10.5]){
  const fixture=circularCeilingLight(.53);fixture.position.set(x,H-.065,z);root.add(fixture);
 }
 const hemi=new THREE.HemisphereLight(0xf1f5ff,0x5c6672,.43);root.add(hemi);
 for(const [color,intensity,x,z] of [[0xfff8f0,1.25,2,7],[0xe5f0ff,.58,-8,-5]]){
  const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,H+3,z);root.add(l);
 }
 let env=null,active=true;
 const ready=(async()=>{
  const {RoomEnvironment}=await import(THREE_ADDONS+'environments/RoomEnvironment.js');
  if(!active)return;
  const gen=new THREE.PMREMGenerator(engine.renderer),r=new RoomEnvironment();
  try{env=gen.fromScene(r,.04);if(active){engine.scene.environment=env.texture;engine.scene.environmentIntensity=.72;}}
  finally{r.dispose();gen.dispose();}
 })();
 return {ready,dispose(){active=false;if(env){if(engine.scene.environment===env.texture){engine.scene.environment=prev.environment;engine.scene.environmentIntensity=prev.envIntensity;}env.dispose();}
  engine.ambientLight.intensity=prev.ambient;if(engine.mainLight)engine.mainLight.intensity=prev.main;if(engine.fillLight)engine.fillLight.intensity=prev.fill;
  engine.camera.far=prev.far;engine.camera.updateProjectionMatrix();engine.setPlanetariumMode(false);
 }};
}
function furniture(engine,x,z,yaw,w,d){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;
 const dark=mat(palette.dark,{roughness:.66,metalness:.12}),top=mat(palette.top,{roughness:.65,metalness:.12}),edge=mat(palette.edge,{roughness:.64,metalness:.22});
 g.add(box(w-.15,.10,d-.15,dark,0,.05,0),box(w-.22,TOP-.18,d-.23,dark,0,.10+(TOP-.18)/2,0));
 g.add(box(w,.08,d,top,0,TOP-.04,0));
 for(const s of [-1,1]){
  g.add(box(w-.025,.027,.025,edge,0,TOP-.071,s*(d/2+.003)));
  g.add(box(.025,.027,d-.025,edge,s*(w/2+.003),TOP-.071,0));
 }
 // Only the crisp tabletop and pedestal are part of the physics support.
 g.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(g);bounds.max.y=TOP;
 engine.addFurniture(g,bounds);return g;
}
function placard(g,name,x,w=1.25,z=WALL_D/2-.18){flatFace(g,labelFace(name,w,.24,{dark:true}),x,z);}
function makePad(g,x,z,w,d,title){
 const m=mat(0x647f87,{roughness:.82,metalness:0});
 const pad=box(w,.006,d,m,x,TOP+.003,z);g.add(pad);
 const titleFace=flatFace(g,labelFace(title,w-.08,.22,{dark:true}),x,z+d/2-.13,TOP+.010);
 return {pad,done(){m.color.setHex(0x42806a);titleFace.refresh(true);}};
}
function contactTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
 const gradient=ctx.createRadialGradient(64,64,4,64,64,63);gradient.addColorStop(0,'rgba(21,28,32,0.34)');gradient.addColorStop(.47,'rgba(21,28,32,0.24)');gradient.addColorStop(1,'rgba(21,28,32,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function boundsOf(obj){obj.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(obj);}
function putOn(parent,obj,x,z){parent.add(obj);obj.position.set(x,0,z);parent.updateWorldMatrix(true,true);const b=boundsOf(obj);obj.position.y=TOP-b.min.y;obj.updateWorldMatrix(true,true);return obj;}
function modelEntry(parent,meta,x,z,{size=meta.size,fit=meta.fit,width=2.5,depth=1.6,onLoaded}={}){
 const pivot=new THREE.Group();pivot.name=meta.name;pivot.position.set(x,TOP,z);parent.add(pivot);
 const status={message:'',failed:false,refresh(message,failed=false){this.message=String(message);this.failed=failed;}};
 return {pivot,meta:{...meta,size,fit,width,depth,height:TOP,groundModel:false},status,loaded:false,onModelLoaded(gltf){onLoaded?.(gltf);}};
}
function makeModelCard(parent,name,x,z){
 const g=new THREE.Group();g.name='Namensschild · '+name;g.position.set(x,TOP+.023,z);
 g.add(box(1.29,.046,.37,mat(0x748791,{roughness:.75})));
 const face=labelFace(name,1.26,.35);face.mesh.rotation.x=-PI/2;face.mesh.position.y=.024;g.add(face.mesh);parent.add(g);
 return {g,face};
}
function isPlaced(engine,obj,x,z,tolX,tolZ){
 const b=engine.bounds(obj),p=b.getCenter(V());
 return Math.abs(b.min.y-TOP)<.035&&Math.abs(p.x-x)<=tolX&&Math.abs(p.z-z)<=tolZ;
}
function loadTextures(renderer){
 const loader=new THREE.TextureLoader(),max=Math.min(16,renderer.capabilities.getMaxAnisotropy());
 return Promise.all(Object.entries(texPaths).map(async([key,path])=>{
  try{const t=await loader.loadAsync(path);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=max;if(key.startsWith('Hubble'))t.flipY=false;t.needsUpdate=true;return [key,t];}
  catch(e){throw new Error('Level 0: Planetentextur fehlt – '+path,{cause:e});}
 })).then(Object.fromEntries);
}
export async function preloadLevel(){await preloadEarthImages();}
export function buildLevel(engine,{loadModels=startModelLoading,loadMaps=loadTextures,makeRoom=room}={}){
 const root=new THREE.Group();root.name='Planetarium · Eingangsausstellung';engine.add(root,{solid:false});
 const architecture=makeRoom(engine,root);engine.setMainTableVisible(false);engine.interactionReach=3.05;
 engine.camera.position.set(0,EYE,4.65);engine.yaw=0;engine.pitch=-.12;engine.applyView();engine.sign.draw('ASTRONOMIE · AUSSTELLUNG');
 let active=true,readyFlag=false,completed=false;let maps=null,earthBank=null;
 const readGoals=new Set(),rocketDone=new Set(),planetDone=new Set(),objects=[],planetExhibits=[],staticBodies=[];
 const tables=[],boardEntries=[],cards=[],portable=[],monitors=[],stationModels=[],retiredMaps=new Set();
 let flightStep=0,flightPrev=null,forwardDistance=0,sideDistance=0,rollTime=0,flightPeak=EYE;
 const complete=()=>{if(!completed&&readyFlag&&readGoals.size===8&&rocketDone.size===6&&planetDone.size===3&&flightStep===5&&jetpack.mode==='docked'){completed=engine.completeLevel();}};
 function acknowledge(){engine.audio.play('confirm');complete();}
 function goalAt(parent,i,x,y,z,w=4.8){
  const monitor=createGoalMonitor(LEARNING_GOALS[i],i,{width:w}),g=monitor.group;
  g.position.set(x,y,z);parent.add(g);g.updateWorldMatrix(true,true);monitors[i]=monitor;
  const p=g.getWorldPosition(V());boardEntries.push({x:p.x,z:p.z,i});
  engine.register(g,{interactive:true,solid:false,hoverHint:'Lernziele lesen und bestätigen',onClick(){if(!readGoals.has(i)){readGoals.add(i);monitor.refresh(true);acknowledge();}}});
 }
 // The two rear boards have no irrelevant models. Six physical stations have
 // only the requested objects copied from the current game.
 const order=[{i:0,x:-12.8,z:8.65},{i:2,x:-12.8,z:0},{i:3,x:-12.8,z:-8.65},{i:4,x:12.8,z:-8.65},{i:5,x:12.8,z:0},{i:6,x:12.8,z:8.65}];
 for(const {i,x,z} of order){
  const g=furniture(engine,x,z,x<0?PI/2:-PI/2,WALL_W,WALL_D);tables[i]=g;
  goalAt(g,i,0,i===3?3.52:3.10,-.99);
 }
 const exitBoards=new THREE.Group();root.add(exitBoards);
 goalAt(exitBoards,1,-6.2,2.35,-HALF+.19);
 goalAt(exitBoards,7,6.2,2.35,-HALF+.19);
 const title=labelFace('PLANETARIUM · ASTRONOMIE UND RAUMFAHRT',10,.56,{dark:true});title.mesh.position.set(0,5.55,-HALF+.12);root.add(title.mesh);
 const reception=labelFace('LERNZIELE UND FLUGTRAINING',8,.45,{dark:true});reception.mesh.position.set(0,4.05,HALF-.12);reception.mesh.rotation.y=PI;root.add(reception.mesh);
 const modelTable=furniture(engine,0,0,0,ISLAND_W,ISLAND_D);
 const rocketTitle=labelFace('RAUMFAHRT · Ordne die sechs Raketenbeschriftungen zu',8.9,.29,{dark:true});
 flatFace(modelTable,rocketTitle,-2.04,-1.14);
 flatFace(modelTable,labelFace('ERDE · MOND · MARS',3.9,.28,{dark:true}),4.78,-1.13);
 // Rocket references are the exact game GLBs. One shared Saturn model is
 // cloned for the wall display, with its original textures and geometry.
 let saturnWall=null;
 for(let i=0;i<ROCKETS.length;i++){
  const meta=ROCKETS[i],x=rocketX(i);
  const ex=modelEntry(modelTable,meta,x,-.66,{size:meta.height/124.4*1.95,fit:'height',width:1.35,depth:1.0,onLoaded(gltf){
   if(meta.name==='Space Shuttle')colorShuttleExternalTank(gltf);
   if(i===0&&saturnWall){
    const clone=ex.modelHolder.clone(true),base=ex.modelBounds.getSize(V()).y*ex.modelScale;
    const scale=1.48/base;
    clone.scale.multiplyScalar(scale);clone.position.multiplyScalar(scale);saturnWall.pivot.add(clone);saturnWall.loaded=true;
   }
  }});
  objects.push(ex);
  makePad(modelTable,x,ROCKET_SLOT_Z,1.38,.53,'Namensschild');
 }
 // Nonmatching order (no answer key printed under the rockets).
 const shuffle=[4,2,5,0,3,1];
 for(let k=0;k<shuffle.length;k++){
  const i=shuffle[k],meta=ROCKETS[i],card=makeModelCard(modelTable,meta.name,rocketX(k),LABEL_TRAY_Z);cards.push(card.g);
  engine.register(card.g,{draggable:true,rotatable:false,surface:'both',radius:.62,lift:.20,hoverHint:'Linksklick: Namensschild aufnehmen',onDrop(obj){
   const slot=ROCKETS.findIndex((_,j)=>isPlaced(engine,obj,rocketX(j),ROCKET_SLOT_Z,.34,.22));
   if(slot===i){rocketDone.add(i);card.face.refresh(true);engine.objects.get(obj).draggable=false;engine.objects.get(obj).rotatable=false;acknowledge();}
   else if(slot>=0){engine.showInteractionNotice?.('Dieses Namensschild passt nicht zu dieser Rakete. Versuche es nochmals.');}
  }});
 }
 const targetPads=['Erde','Mond','Mars'].map((name,i)=>makePad(modelTable,padX[i],.15,1.19,1.49,name));
 // A fixed, clean support surface under the physically movable globes.
 const stations=[
  [3,[WALL_MODELS[0],WALL_MODELS[1]],[-1.65,1.45]],
  [4,[WALL_MODELS[2],WALL_MODELS[3]],[-1.47,1.55]],
  [5,[WALL_MODELS[4],WALL_MODELS[5]],[-1.55,1.45]],
  [6,[WALL_MODELS[6],WALL_MODELS[7]],[-1.35,1.72]]
 ];
 for(const [i,metas,xs] of stations)for(let k=0;k<metas.length;k++){
  const meta=metas[k],g=tables[i],x=xs[k];placard(g,meta.name,x,i===6&&k===0?2.5:2.05);
  const e=modelEntry(g,meta,x,-.10,{width:i===6&&k===0?2.95:2.45,depth:i===6?1.60:1.32});
  (stationModels[i]??=[]).push(e);
  if(i===3&&k===0)saturnWall=e;else objects.push(e);
 }
 function prepareOrbitExhibit(ex){
  const spec=ex.meta.orbitSpec;if(!spec)return;
  const raw=ex.modelBounds,size=raw.getSize(V()),center=raw.getCenter(V()),holder=ex.modelHolder;
  // Level 7's original horizontal axis and shape, sized to the actual shelf.
  // The old generic fit capped wide ISS models by their short shelf depth.
  const k=Math.min(ex.meta.size/size[spec.axis],(ex.meta.width-.10)/Math.max(size.x,.0001),(ex.meta.depth-.10)/Math.max(size.z,.0001),1.55/Math.max(size.y,.0001));
  holder.scale.setScalar(k);holder.position.set(-center.x*k,-raw.min.y*k,-center.z*k);ex.modelScale=k;holder.updateWorldMatrix(true,true);
  const all=new Set();holder.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.isMeshStandardMaterial)all.add(m);});
  for(const m of all){
   // Identical optical material correction to orbit-lighting.js.
   m.envMapIntensity=1.25;if(m.metalness>.55)m.roughness=Math.max(.22,m.roughness);
   if(spec.name==='Hubble'){
    m.envMapIntensity=1.55;m.metalness=Math.max(.68,m.metalness);
    const n=Number(m.name.match(/^material_(\d+)$/)?.[1]),t=Number.isInteger(n)?maps[n<13||n===24?'Hubble0':'Hubble1']:null;
    if(t&&m.map&&m.map!==t){retiredMaps.add(m.map);m.map=t;}
   }
   m.needsUpdate=true;
  }
 }
 // The actual Level-3 globe materials, seasonal Earth photo and Saturn rings.
 function addPortable(name,obj,index,r){
  obj.name=name+' · bewegliches Modell';portable.push({obj,r});
  engine.register(obj,{draggable:true,rotatable:true,rotationStep:15,surface:'both',radius:r,lift:.20,hoverHint:'Linksklick: '+name+' aufnehmen / absetzen',onDrop(o){
   if(isPlaced(engine,o,padX[index],.15,.35,.49)){planetDone.add(index);targetPads[index].done();const opts=engine.objects.get(o);opts.draggable=false;opts.rotatable=false;acknowledge();}
  }});
 }
 function makePlanets(tex){
  maps=tex;earthBank=createEarthTextures({renderer:engine.renderer});
  const now=new Date(),view=engine.camera.position;
  function planet(key,r,parent,x,z){
   const img={day:key==='Earth'?earthBank.get(now):tex[key],...(key==='Earth'?{seasons:earthBank,cloud:earthBank.clouds()}:{}),...(key==='Saturn'?{ring:tex.Ring}:{})};
   const p=buildPlanet(parent,key,r,img,{exhibit:true});
   // Exposition globes rest on their surface, not on the decorative axis.
   for(const o of [...p.body.children])if(o.isLine){o.removeFromParent();o.geometry.dispose();o.material.dispose();}
   p.update(now,V(.48,.72,.50).normalize(),view);putOn(parent,p.anchor,x,z);p.setLight(V(.48,.72,.50).normalize());
   planetExhibits.push(p);return p.anchor;
  }
  const earth=planet('Earth',.35,tables[0],-1.40,-.03);placard(tables[0],'Erde',-1.40);
  addPortable('Erde',earth,0,.35);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(.22,64,48),bodyMaterial(tex.Moon,{key:'Moon'}));moon.material.uniforms.sunDir.value.set(.48,.72,.50).normalize();
  putOn(tables[0],moon,1.40,-.03);placard(tables[0],'Mond',1.40);addPortable('Mond',moon,1,.22);
  const g=tables[2];
  const sun=new THREE.Mesh(new THREE.SphereGeometry(.44,64,48),new THREE.MeshBasicMaterial({map:tex.Sun,toneMapped:false}));putOn(g,sun,-2.18,-.05);placard(g,'Sonne',-2.18,1.1);staticBodies.push({obj:sun,r:.44});engine.register(sun,{solid:true,interactive:false});
  const mars=planet('Mars',.26,g,-.85,-.05);placard(g,'Mars',-.85,1.1);addPortable('Mars',mars,2,.26);
  engine.register(planet('Jupiter',.45,g,.60,-.05),{solid:true,interactive:false});placard(g,'Jupiter',.60,1.1);
  engine.register(planet('Saturn',.34,g,2.08,-.05),{solid:true,interactive:false});placard(g,'Saturn',2.08,1.1);
 }
 const dock={x:9.6,z:11.3,yaw:PI},collision=createFlightCollision({engine,planets:planetExhibits,extraBodies:()=>{
  const results=staticBodies.map(({obj,r})=>({center:obj.getWorldPosition(V()),r}));
  const moon=portable.find(p=>p.obj.name.startsWith('Mond'));if(moon)results.push({center:moon.obj.getWorldPosition(V()),r:moon.r});
  return results;
 }});
 const jetpack=installJetpack(engine,root,collision,{halfX:HALF,halfZ:HALF,dock,ceiling:6.65,cruise:6.05});
 const jetSign=labelFace('JETPACK · Flugtraining',3.75,.42,{dark:true});jetSign.mesh.position.set(9.6,3.2,HALF-.12);jetSign.mesh.rotation.y=PI;root.add(jetSign.mesh);
 function nextTask(pos){
  if(!readyFlag)return 'Die Ausstellung wird vollständig geladen …';
  if(jetpack.mode==='returning')return 'Der Jetpack kehrt zur Ablage zurück.';
  if(jetpack.mode==='flying'){
   return ['Steige mit R oder Leertaste mindestens 1,5 m auf.','Fliege mit W/S vor oder zurück UND mit A/D seitwärts.','Rolle mit Q oder E um die Längsachse.','Sinke mit C wieder ein Stück ab.','Kehre mit F zur Ablage zurück.','Kehre mit F zur Ablage zurück.'][flightStep];
  }
  const tasks=[];
  if(rocketDone.size<6)tasks.push({x:-2,z:1.6,text:'Ordne die sechs Raketennamen zu. '+rocketDone.size+'/6 richtig.',done:()=>false});
  if(planetDone.size<3)tasks.push({x:4.8,z:1.6,text:'Hole Erde, Mond und Mars von den Seitentischen und stelle sie auf die Namensfelder. '+planetDone.size+'/3.',done:()=>false});
  if(flightStep<5)tasks.push({x:dock.x,z:dock.z,text:'Lege den Jetpack an und übe Aufstieg, Flug, Rollen, Sinkflug und Rückkehr.',done:()=>false});
  for(const b of boardEntries)if(!readGoals.has(b.i))tasks.push({x:b.x,z:b.z,text:'Lies und bestätige: '+LEARNING_GOALS[b.i].title+' · '+readGoals.size+'/8',done:()=>false});
  return nearestTask(pos,tasks,'Gehe durch die Ausgangstür.');
 }
 engine.setTaskProvider(nextTask);
 engine.setTask('lab','Ordne die Raketennamen am mittleren Tisch zu.');
 engine.surfaceFrame=dt=>jetpack.update(dt);
 let previousMode='docked';
 engine.setUpdate(dt=>{
  const mode=jetpack.mode,p=engine.camera.position;
  if(mode==='flying'){
   if(previousMode!=='flying'){flightPrev=p.clone();if(flightStep===1){forwardDistance=0;sideDistance=0;}if(flightStep===2)rollTime=0;flightPeak=p.y;}
   flightPeak=Math.max(flightPeak,p.y);
   if(flightStep===0&&p.y>=EYE+1.5){flightStep=1;forwardDistance=0;sideDistance=0;engine.audio.play('confirm');}
   if(flightStep===1){
    const keys=engine.keys,dist=Math.hypot(p.x-flightPrev.x,p.z-flightPrev.z);
    if(['KeyW','KeyS','ArrowUp','ArrowDown'].some(k=>keys.has(k)))forwardDistance+=dist;
    if(['KeyA','KeyD','ArrowLeft','ArrowRight'].some(k=>keys.has(k)))sideDistance+=dist;
    if(forwardDistance>1.1&&sideDistance>1.1){flightStep=2;rollTime=0;engine.audio.play('confirm');}
   }
   if(flightStep===2){if(engine.keys.has('KeyQ')||engine.keys.has('KeyE'))rollTime+=dt;if(rollTime>.45){flightStep=3;flightPeak=p.y;engine.audio.play('confirm');}}
   if(flightStep===3&&engine.keys.has('KeyC')&&flightPeak-p.y>=.65){flightStep=4;engine.audio.play('confirm');}
   flightPrev.copy(p);
  }
  if(mode==='docked'&&previousMode==='returning'){if(flightStep===4){flightStep=5;acknowledge();}else if(flightStep<4)flightStep=0;}
  previousMode=mode;complete();
 });
 // No playable frame until every original GLB, every planet map, the room
 // environment and GPU upload/compilation have completed.
 const loading=loadModels(objects,{concurrency:2,decoderWorkers:2});
 const ready=(async()=>{
  const planetPromise=loadMaps(engine.renderer).then(t=>{if(active)makePlanets(t);else Object.values(t).forEach(tex=>tex.dispose());});
  await Promise.all([loading.settled,planetPromise,architecture.ready]);
  if(!active)return false;
  const failed=[...objects,saturnWall].filter(e=>!e?.loaded||e.status.failed);
  if(failed.length)throw new Error('Level 0: Modelle konnten nicht vollständig geladen werden:\n'+failed.map(e=>e.meta.name+' – '+e.meta.file+'\n'+e.status.message).join('\n'));
  for(const ex of stationModels[6])prepareOrbitExhibit(ex);
  // Orthographic illustrations based on each exact original GLB. The
  // astronomical motion diagrams are independently drawn technical schemata.
  for(const i of [3,4,5,6]){
   const drawings=stationModels[i].map((ex,j)=>({
    name:i===6&&j===0?'ISS · Raumstation':ex.meta.name,
    image:technicalImage(engine.renderer,ex.modelHolder??ex.pivot,{view:i===4&&j===0?[.35,3.4,1.4]:i===6?[.5,1.15,3.6]:[2.0,1.2,3.7]})
   }));
   monitors[i].setDrawings(drawings);
  }
  // Register the final real display envelopes for collision, after loading.
  // Independent soft contact shadows on the tabletop: no geometry or texture
  // modifications to the GLBs, and no high-poly shadow-map render passes.
  const shadowMap=contactTexture();
  const shadowMat=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
  for(const e of [...objects,saturnWall]){
   const b=boundsOf(e.pivot);if(b.isEmpty())continue;
   engine.register(e.pivot,{solid:true,interactive:false});
   engine.furniture.push(b.clone()); // also block the original jetpack collision checks
   const size=b.getSize(V()),center=b.getCenter(V());
   const shadow=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.20,size.x*1.12),Math.max(.20,size.z*1.12)),shadowMat);
   shadow.rotation.x=-PI/2;shadow.position.set(center.x,TOP+.0015,center.z);shadow.raycast=()=>{};root.add(shadow);
  }
  engine.scene.updateMatrixWorld(true);
  // GPU-upload every decoded model/planet texture before the player enters,
  // including exhibits outside the first camera frustum.
  const textures=new Set();
  root.parent.traverse(o=>{
   for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
    for(const t of Object.values(m))if(t?.isTexture)textures.add(t);
    for(const uniform of Object.values(m.uniforms||{}))if(uniform.value?.isTexture)textures.add(uniform.value);
   }
  });
  if(engine.renderer.initTexture)for(const t of textures)if(t.image&&!t.isRenderTargetTexture)engine.renderer.initTexture(t);
  if(engine.renderer.compileAsync)await engine.renderer.compileAsync(engine.scene,engine.camera);else engine.renderer.compile(engine.scene,engine.camera);
  if(!active)return false;
  engine.renderer.render(engine.scene,engine.camera);readyFlag=true;return true;
 })();
 engine.setCleanup(()=>{
  active=false;loading.stop();jetpack.dispose();earthBank?.dispose();
  if(maps)Object.values(maps).forEach(t=>t.dispose());retiredMaps.forEach(t=>t.dispose());
  architecture.dispose();
 });
 return {ready,objects,portable,cards,readGoals,rocketDone,planetDone,monitors,jetpack,get flightStep(){return flightStep;}};
}
