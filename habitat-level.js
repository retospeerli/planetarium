// Two complete planetary field levels sharing the pressure-base lifecycle.
// No outdoor placards, platforms or switches: click the actual exhibit.
import {THREE,EYE,box} from './engine.js?v=5.25';
import {surfaceRoom,random} from './surface-world.js?v=1.17';
import {BASE,buildHabitat,installPlanetPhysics} from './habitat-base.js?v=1.20';
import {startModelLoading} from './model-loader.js?v=1.15';
import {addExhibit} from './museum.js?v=1.15';
import {panel} from './astro-room.js?v=1.15';
import {buildSuitNiche,buildSampleHatch,createPressureSound,createVisor} from './moon-base.js?v=1.20';
import {createLunarMission,LUNAR_HATCH_CAPACITIES} from './moon-mission.js?v=1.20';

export const SAMPLE_MODELS={
 moon:[
  {name:'Mondgestein · Probe A',file:'./assets/samples/apollo_lunar_sample_120387.glb',x:-19,z:1,size:.37,info:'3D-Modell einer Apollo-Gesteinsprobe. Das Gestein kann für die Untersuchung mitgenommen werden.'},
  {name:'Mondgestein · Probe B',file:'./assets/samples/apollo_lunar_sample_1002253.glb',x:24,z:9,size:.29,info:'3D-Modell einer Apollo-Gesteinsprobe. Im Labor kannst du Form, Farbe und Oberfläche vergleichen.'},
  {name:'Mondgestein · Probe C',file:'./assets/samples/moon_rock_2.glb',x:-42,z:28,preserveRelief:true,size:.42,info:'Gesteinsmodell. Vergleiche die unregelmässige Oberfläche mit feinem Mondstaub.'},
  {name:'Mondgestein · Probe D',file:'./assets/samples/moon_rock_2 (1).glb',x:12,z:-24,size:.35,info:'Gesteinsmodell. Seine Herkunft und Zusammensetzung sind nicht bestimmt.'}
 ],
 mars:[
  {name:'Blockiger Sandstein',file:'./assets/samples/block_sand_rock.glb',x:-4.0,z:9.0,size:.45,info:'Texturiertes Gesteinsmodell; eine Form- und Oberflächenprobe, keine chemisch identifizierte Marsprobe.'},
  {name:'Wüstengestein',file:'./assets/samples/desert_rock_base.glb',x:4.5,z:10.5,size:.38,info:'Texturiertes Vergleichsgestein. Eine Untersuchung im Labor kann die Oberfläche und Körnung beschreiben.'},
  {name:'Betty’s Rock · Sol 498',file:'./assets/samples/m2020_zcam_--_bettys_rock_sol_498.glb',x:11.6,z:10.1,size:1.5,fixed:true,info:'Mastcam-Z-3D-Modell von Betty’s Rock, Sol 498. Dieser Felsen bleibt vor Ort und kann nicht eingesammelt werden.'}
 ]
};
const info={
 'Apollo-Mondlandefähre':'Mit der Mondlandefähre landeten je zwei Astronauten auf dem Mond. Die obere Stufe brachte sie zurück zur Umlaufbahn.',
 'Perseverance':'Seit 2021 untersucht Perseverance den Mars und sammelt Proben. Der Kameramast trägt Kameras und Messgeräte.',
 'Mars Exploration Rover':'Spirit und Opportunity untersuchten Gestein und Gelände mit Kameras und wissenschaftlichen Instrumenten.',
 'Opportunity (MER-B)':'Opportunity landete 2004 auf dem Mars. Er fand Hinweise auf frühere wasserreiche Umgebungen.',
 'Sojourner':'Sojourner war 1997 der erste Rover auf dem Mars. Er untersuchte die Umgebung des Pathfinder-Landeplatzes.',
 'Ingenuity':'Ingenuity war der erste Helikopter, der auf einem anderen Planeten kontrolliert und motorisiert flog.'
};
function hud(engine){
 const el=document.createElement('aside');el.setAttribute('role','status');el.style.cssText='position:fixed;z-index:12;right:18px;bottom:22px;width:min(330px,calc(100vw - 36px));pointer-events:none;background:rgba(12,25,34,.90);color:#e8f2f4;border:1px solid #698594;border-radius:9px;padding:13px 15px;font:14px/1.45 system-ui;box-shadow:0 3px 14px #0004;display:none';
 const title=document.createElement('strong');title.style.cssText='display:block;color:#bce8ed;font-size:15px;margin-bottom:5px';const body=document.createElement('div');el.append(title,body);document.body.append(el);
 let timeout=0;return {show(name,text){title.textContent=name;body.textContent=text;el.style.display='block';timeout=7.5;},update(dt){if(timeout>0){timeout-=dt;if(timeout<=0)el.style.display='none';}},dispose(){el.remove();}};
}
// Raycast proxies use per-exhibit bounding volumes rather than raycasting
// hundreds of thousands of photogrammetry triangles every rendered frame.
function hitProxy(ex){
 ex.pivot.updateWorldMatrix(true,true);
 const b=new THREE.Box3().setFromObject(ex.modelHolder),size=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
 const local=ex.pivot.worldToLocal(c.clone()),g=new THREE.BoxGeometry(Math.max(.10,size.x),Math.max(.10,size.y),Math.max(.10,size.z));
 // World AABB transformed into local coordinates; rotated vehicles have a
 // slightly generous hit box but no visible marker, sign or button.
 const p=new THREE.Mesh(g,new THREE.MeshBasicMaterial({visible:false}));p.position.copy(local);p.rotation.y=-(ex.meta.yaw??0);p.name='Unsichtbare Modell-Trefffläche';p.userData.noCollider=true;ex.pivot.add(p);return b;
}
function statusFor(hud,meta){return {message:'Modell wird geladen …',failed:false,refresh(t,error=false){this.message=t;this.failed=error;if(error)hud.show(meta.name,t);}};}
function makeModel(engine,world,meta,hud,{onClick,onLoaded,parent=world.root,position,solid=false}={}){
 const pivot=new THREE.Group();pivot.name=meta.name;pivot.position.copy(position??new THREE.Vector3(meta.x,world.height(meta.x,meta.z),meta.z));pivot.rotation.y=meta.yaw??0;parent.add(pivot);
 const ex={meta:{...meta,groundModel:true,height:0},pivot,status:statusFor(hud,meta),loaded:false};
 engine.register(pivot,{interactive:true,solid:false,hoverHint:meta.name,onClick(){if(ex.loaded)onClick?.(ex);else hud.show(meta.name,ex.status.message);}});
 ex.onModelLoaded=gltf=>{
  const b=hitProxy(ex);
  if(solid){if(meta.collisionCore){const [w,d]=meta.collisionCore;b.min.x=meta.x-w/2;b.max.x=meta.x+w/2;b.min.z=meta.z-d/2;b.max.z=meta.z+d/2;}engine.furniture.push(b);}
  onLoaded?.(ex,gltf);
 };
 return ex;
}
function marsDust(world,base){
 const count=320,r=random(412),p=new Float32Array(count*3);
 for(let i=0;i<count;i++){let x=(r()-.5)*105,z=(r()-.5)*105;if(z>13&&z<38&&Math.abs(x)<13)z=4;p[i*3]=x;p[i*3+1]=world.height(x,z)+.18+r()*3;p[i*3+2]=z;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.PointsMaterial({color:0xe9bc87,size:.045,transparent:true,opacity:.23,depthWrite:false});const dust=new THREE.Points(g,m);dust.raycast=()=>{};world.root.add(dust);
 return dt=>{for(let i=0;i<count;i++){let x=p[i*3]+dt*.35,z=p[i*3+2]+dt*.08;if(x>53)x=-53;if(z>53)z=-53;p[i*3]=x;p[i*3+2]=z;p[i*3+1]=z>13&&z<38&&Math.abs(x)<12?-10:world.height(x,z)+.15+(i%17)*.14;}g.attributes.position.needsUpdate=true;};
}
export function buildHabitatLevel(engine,{kind,half,ground,secondary,exitTask,decorate,excluded}){
 const mars=kind==='mars',samples=SAMPLE_MODELS[kind],notice=hud(engine),objects=[],bag=new Set(),science=[];
 engine.setTask(null,'');
 const zones=[{x:0,z:26.0,r:17.5},...ground.map(m=>({x:m.x,z:m.z,r:m.clearRadius??3})),...samples.filter(m=>!m.preserveRelief).map(m=>({x:m.x,z:m.z,r:m.fixed?1.1:.45}))];
 const world=surfaceRoom(engine,{kind,half,zones,habitat:true,excluded:(x,z)=> (z>12.5&&z<37.5&&Math.abs(x)<11.5)||samples.some(m=>m.preserveRelief&&Math.hypot(x-m.x,z-m.z)<1.4)||excluded?.(x,z)});
 // Old standard exit is invisible here; the in-base hatch is the only exit.
 engine.portalParts.forEach(({object})=>object.visible=false);engine.interactionReach=2.40;
 let base,transfers=[],suit=null,niche=null,wearingSuit=false;
 const moonProgress=mars?null:createLunarMission(samples.length);
 const visor=mars?null:createVisor(),pressure=mars?null:createPressureSound(()=>engine.audio.ctx);
 const delivered=new Set(),analysisFields=new Map(),lunarMission=mars?null:{
  progress:moonProgress,
  allowGate(id,door){
   // Closing an open door is always allowed. A suit protects the player
   // before the outer hatch can open; material samples stay outside.
   if(door.target===1)return true;
   if(id===0&&!wearingSuit){notice.show('Luftschleuse','Ziehe zuerst den Raumanzug in der Nische neben der inneren Schleusentür an.');return false;}
   if(id===1&&bag.size){notice.show('Probentransfer','Gib die Gesteinsproben zuerst draussen an den drei Probenluken ab.');return false;}
   return true;
  },
  blockGate(id){return id===0?!wearingSuit:bag.size>0;},
  innerMotion(delta){pressure.update(engine.state==='playing'||engine.state==='escaping'?delta:0);}
 };
 const deposit=(target='analyzer')=>{
  if(!mars){
   notice.show('Probenanalyse',delivered.size?delivered.size+' Probe'+(delivered.size===1?'':'n')+' übertragen. Klicke die einzelnen Gesteine zur Untersuchung an.':'Gesteinsproben werden über die drei äusseren Probenluken ins Labor übertragen.');
   return;
  }
  if(!bag.size){notice.show('Probenanalyse','Noch keine Gesteinsproben in der Probentasche. Sammle draussen Gesteine und bringe sie hierher.');return;}
  let count=0;
  for(const ex of bag){
   const i=science.indexOf(ex);
   if(target==='glovebox'){base.glovebox.add(ex.pivot);ex.pivot.position.set((i%2-.5)*.53,.095,(Math.floor(i/2)-.5)*.29);}
   else{base.analyzer.add(ex.pivot);ex.pivot.position.set((i-1.5)*.40,.105,-.08);}
   ex.pivot.rotation.set(0,0,0);ex.pivot.visible=true;ex.state='lab';count++;
  }
  bag.clear();engine.audio.play('confirm');notice.show('Probenanalyse',count+' Probe'+(count===1?'':'n')+' abgelegt. Vergleiche die sichtbaren Oberflächen, Farben und Formen. Die Modelle liefern keine chemischen Messwerte.');
 };
 base=buildHabitat(engine,world,{kind,notice:(a,b)=>notice.show(a,b),deposit,exitTask,moonMission:lunarMission});
 if(!mars){
  niche=buildSuitNiche(engine,base.root,BASE.floor);
  const meta=secondary.find(m=>m.name==='Astronaut');
  if(!meta)throw new Error('Raumanzug-Modell fehlt im Apollo-Katalog.');
  const inCabin=()=>engine.camera.position.z>BASE.front+.15&&engine.camera.position.z<BASE.back&&Math.abs(engine.camera.position.x)<BASE.half;
  function equip(value){
   wearingSuit=value;suit.pivot.visible=!value;visor.show(value);
   notice.show('Raumanzug',value?'Raumanzug angezogen. Du kannst die Luftschleuse verlassen.':'Raumanzug abgelegt.');
  }
  suit=makeModel(engine,world,{...meta,name:'Raumanzug anziehen',x:niche.position.x,z:niche.position.z,yaw:0,lifeSize:true,fit:'height',size:1.85},notice,{parent:base.root,position:niche.position,onClick(){if(inCabin()&&!wearingSuit)equip(true);}});
  objects.push(suit);
  // Clicking the empty locker after returning into the pressure cabin
  // replaces the suit model; the mask stays on until explicitly removed.
  engine.register(niche.root,{interactive:true,solid:false,hoverHint:'Raumanzug-Nische',onClick(){if(wearingSuit&&inCabin())equip(false);else if(!wearingSuit&&!suit.loaded)notice.show('Raumanzug',suit.status.message);}});
  // Rear wall of the geology module: three independently operated,
  // numbered vacuum chambers, one with two slots and two with one.
  transfers=LUNAR_HATCH_CAPACITIES.map((capacity,id)=>buildSampleHatch(engine,base,{floor:BASE.floor,x:-8.60+id*1.90,z:BASE.back+.30,yaw:0,id,capacity,
   canUse(){const p=engine.camera.position;if(p.z<=BASE.back+.16||!wearingSuit){notice.show('Probenluke','Die Probenluken werden nur von aussen mit dem Raumanzug bedient.');return false;}return true;},
   begin(){
    if(moonProgress.count(id)>=capacity){notice.show('Probenluke '+(id+1),'Diese Luke ist voll. Verwende eine andere Probenluke.');return null;}
    if(!bag.size){notice.show('Probenluke '+(id+1),'Die Probentasche ist leer.');return null;}
    const ex=bag.values().next().value,i=science.indexOf(ex);
    if(!moonProgress.reserve(id,i))return null;
    bag.delete(ex);ex.state='transfer';return [ex]; // one rock per sealed transfer cycle
   },
   finish(payload){
    for(const ex of payload){
     const i=science.indexOf(ex);if(!moonProgress.receive(i))continue;
     base.analyzer.add(ex.pivot);ex.pivot.position.set((i-1.5)*.40,.105,-.08);ex.pivot.rotation.set(0,0,0);ex.pivot.visible=true;ex.state='lab';delivered.add(ex);
     const label='Probe '+String.fromCharCode(65+i),location=ex.meta.preserveRelief?'Kraterboden':'Mondoberfläche';
     const field=new THREE.Group();field.name='Analysefeld · '+label;field.position.set((i-1.5)*.40,.120,.255);base.analyzer.add(field);
     field.add(box(.374,.036,.205,new THREE.MeshStandardMaterial({color:0x263740,metalness:.25,roughness:.65})));
     const card=panel(.35,.18,[label.toUpperCase(),location,'ANALYSE']);card.mesh.rotation.x=-Math.PI/2;card.mesh.position.y=.019;field.add(card.mesh);
     engine.register(field,{interactive:true,solid:false,hoverHint:label+' · Analyse',onClick(){
      if(!inCabin())return;
      if(moonProgress.delivered!==samples.length){notice.show('Probenanalyse','Zuerst alle vier Gesteinsproben über die drei Probenluken abgeben.');return;}
      const modelSize=ex.modelBounds.getSize(new THREE.Vector3()).multiplyScalar(ex.modelScale),dims=[modelSize.x,modelSize.y,modelSize.z].map(v=>(v*100).toFixed(0)).join(' × ');
      if(moonProgress.analyze(i)){card.refresh([label.toUpperCase(),location,'ANALYSIERT'],'#174638','#dfffee');engine.audio.play('confirm');}
      notice.show(label+' · '+location,ex.meta.info+' Fundstelle im Spiel: '+location+'. Modellmasse: '+dims+' cm. Untersuche Form, Farbe und Oberflächenstruktur. Chemische Zusammensetzung und Originalgrösse lassen sich nicht aus dem 3D-Modell ablesen.');
      if(moonProgress.complete)engine.completeLevel();
     }});analysisFields.set(ex,field);
    }
    notice.show('Probenluke '+(id+1),moonProgress.delivered+'/4 Proben im Labor · '+moonProgress.usedHatches+'/3 Luken verwendet.');
   }
  }));
 }
 // Vehicles/lander: real GLBs, no outside text or controls, direct click on the model.
 for(const m of ground){
  const ex=makeModel(engine,world,m,notice,{solid:true,onClick(ex){ex.animation?.toggle();notice.show(m.name,(info[m.name]??m.kind)+(ex.animation?' · Kameramast bewegt sich.':''));},onLoaded(ex,gltf){m.onLoaded?.(ex,gltf,world);}});
  objects.push(ex);
 }
 // All other pre-existing exhibits now have their own compact indoor display.
 const standMat=new THREE.MeshStandardMaterial({color:0xb6c3c8,roughness:.64,metalness:.18}),standDark=new THREE.MeshStandardMaterial({color:0x2c3a43,roughness:.7});
 secondary.forEach((m,i)=>{
  if(!mars&&m.name==='Astronaut')return; // existing real model moved to the suit niche
  const [x,z,yaw]=base.displaySites[i];
  if(m.embed){const ex=addExhibit(engine,{...m,x,z,yaw,width:1.28,depth:1.24,height:BASE.floor+.64,size:.90});if(ex)objects.push(ex);return;}
  const stand=new THREE.Group();stand.name=m.name+' · Innenvitrine';stand.position.set(x,BASE.floor,z);base.root.add(stand);
  stand.add(box(1.26,.64,1.18,standDark,0,.32,0),box(1.34,.08,1.24,standMat,0,.68,0));
  stand.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(stand));
  const meta={...m,x,z,yaw,lifeSize:false,worldScale:undefined,width:1.26,depth:1.18,size:Math.min(m.size??1.2, m.fit==='height'?1.25:1.03),height:0};
  objects.push(makeModel(engine,world,meta,notice,{position:new THREE.Vector3(x,BASE.floor+.72,z),onClick(){notice.show(m.name,m.kind+' · '+(m.credit??'3D-Modell'));}}));
 });
 // Samples are movable collection objects, not a geometric imitation. They
 // enter a sample bag, then the actual same fitted GLB is placed on the analyser.
 for(const m of samples){
  const ex=makeModel(engine,world,{...m,lifeSize:true,fit:'horizontal'},notice,{solid:!!m.fixed,onClick(ex){
   if(m.fixed){notice.show(m.name,m.info);return;}
   if(!mars){
    if(ex.state==='lab'){notice.show(m.name,m.info+' · Im Labor: vergleichbare Form, Farbe und Oberfläche; keine chemischen Messwerte.');return;}
    if(!wearingSuit||ex.state!=='ground')return;
   }
   if(ex.state==='bag')return;ex.state='bag';ex.pivot.visible=false;bag.add(ex);engine.audio.play('click');
   notice.show(m.name,m.info+' · Probentasche: '+bag.size+(!mars?' · Abgabe an den drei Luken an der Rückseite der Basis.':''));
  }});ex.state='ground';if(!m.fixed)science.push(ex);objects.push(ex);
 }
 decorate?.(world);
 const updateDust=mars?marsDust(world,base):null;
 engine.camera.position.set(0,BASE.floor+EYE,25.0);engine.yaw=0;engine.pitch=-.02;engine.applyView();
 const physics=installPlanetPhysics(engine,world,base,{gravity:mars?3.72:1.62,half});
 const loading=startModelLoading(objects);
 engine.setUpdate(dt=>{for(const ex of objects){if(ex.loaded&&ex.rotating)ex.pivot.rotation.y+=dt*.55;ex.animation?.update(dt);}});
 engine.surfaceFrame=dt=>{base.update(dt);for(const hatch of transfers)hatch.update(dt);notice.update(dt);updateDust?.(dt);if(!mars)visor.show(wearingSuit&&(engine.state==='playing'||engine.state==='escaping'));};
 engine.setCleanup(()=>{pressure?.dispose();visor?.dispose();loading.stop();notice.dispose();for(const ex of objects)ex.animation?.dispose();world.restore();engine.portalParts.forEach(({object})=>object.visible=true);});
 return {world,base,objects,physics,loading,bag,transfers,suit,niche,delivered,analysisFields,moonProgress,get wearingSuit(){return wearingSuit;}};
}
