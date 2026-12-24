import {THREE,EYE} from './engine.js?v=5.25';
import {createMastAnimation} from './perseverance-mast.js?v=1.16';
import {MARS_EXHIBITS} from './exhibits.js?v=1.09';
import {surfaceRoom,wheelTracks,random} from './surface-world.js?v=1.42';
import {installPlanetPhysics} from './habitat-base.js?v=1.39';
import {startModelLoading} from './model-loader.js?v=1.15';
import {nearestTask} from './task-guidance.js?v=1.29';
import {shuffledOptions} from './solar-mission.js?v=1.33';
import {MARS_HALF,FLOOR,ROVER_LAYOUT,ROCKS,FACTS,SOLAR_SITES,DOMES,LAUNCH,LANDER,ROOMS,LOCK,indoors,inLock,inRamp,marsRelief,solarHillHeight,RADIO_SITE,MARS_PALETTE,createMarsMission,ENERGY_ITEMS} from './mars-layout.js?v=1.42';
import {createMarsKit,V,PI} from './mars-render.js?v=1.42';
import {buildMarsHabitat} from './mars-habitat.js?v=1.42';
import {buildGreenhouses,buildMarsSolar,buildMarsLaunch} from './mars-field.js?v=1.42';
export {MARS_HALF,ROVER_LAYOUT};
export const INSTRUCTIONS='Verlasse die Marsbasis durch die Druckschleuse im Raumanzug. Untersuche die sechs Raumfahrzeuge und ihre Energieversorgung. Reinige die Solarzellen und repariere die Steckverbindungen der drei Anlagen. Werte die Felddaten am Kommando-PC in der Basis aus. Danach darfst du an der Startrampe die Transferkabine benutzen. Leertaste: Mars-Sprung.';
export const PLACEHOLDER=false;
const PLANT_FILES={
 indoor:'./assets/models/mars-base/indoor_plant.glb',
 rhyzome:'./assets/models/mars-base/rhyzome_plant.glb',
 lupine:'./assets/models/mars-base/lupine_plant.glb',
 potato:'./assets/models/mars-base/potato_plants_collection.glb',
 corn:'./assets/models/mars-base/maize_corn_plant.glb',
 tomato:'./assets/models/mars-base/tomato_plant.glb',
 potted:'./assets/models/mars-base/potted_plant.glb',
 pottedset:'./assets/models/mars-base/optimized_potted_plants.glb'
};
const MARS_MAPS=['./assets/surface/mars-regolith142.webp','./assets/surface/mars-normal142.webp','./assets/surface/mars-rough142.webp'];
function createHud(){
 const el=document.createElement('aside');el.setAttribute('role','status');el.style.cssText='position:fixed;z-index:12;right:18px;bottom:22px;width:min(350px,calc(100vw - 36px));pointer-events:none;background:rgba(17,27,30,.94);color:#e6efec;border:1px solid #708887;border-radius:7px;padding:12px 15px;font:14px/1.45 system-ui;display:none';const title=document.createElement('strong'),body=document.createElement('div');title.style.color='#c2e9e6';el.append(title,body);document.body.append(el);let t=0;
 return {show(a,b){title.textContent=a;body.textContent=b;el.style.display='block';t=9;},update(dt){t-=dt;if(t<0)el.style.display='none';},dispose(){el.remove();}};
}
function cartography(engine,mission,base){
 const cv=document.createElement('canvas');cv.width=300;cv.height=300;cv.setAttribute('aria-label','Mars-Geländekarte');cv.style.cssText='position:fixed;top:86px;left:15px;width:150px;height:150px;z-index:6;border:1px solid #748f92;background:#11232bba;border-radius:8px;pointer-events:none;display:none';document.body.append(cv);
 const c=cv.getContext('2d'),to=(x,z)=>[150+x*1.38,150+z*1.38];let tick=0;
 function dot(x,z,color,r=4){const [u,v]=to(x,z);c.fillStyle=color;c.beginPath();c.arc(u,v,r,0,2*PI);c.fill();}
 return {update(dt){const active=base.worn&&!indoors(engine.camera.position.x,engine.camera.position.z)&&(engine.state==='playing'||engine.state==='escaping');cv.style.display=active?'block':'none';if(!active)return;tick+=dt;if(tick<.12)return;tick=0;
  c.clearRect(0,0,300,300);c.strokeStyle='#a1a2a143';c.lineWidth=1;for(let i=30;i<280;i+=30){c.beginPath();c.moveTo(i,0);c.lineTo(i,300);c.stroke();c.beginPath();c.moveTo(0,i);c.lineTo(300,i);c.stroke();}
  c.fillStyle='#cdd9d8';for(const r of ROOMS){const a=to(r.x0,r.z0),b=to(r.x1,r.z1);c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);}
  DOMES.forEach(d=>dot(d.x,d.z,'#7aafad',d.r*1.38));SOLAR_SITES.forEach((s,i)=>dot(s.x,s.z,mission.solar[i]?'#6fe7a0':'#ffc978',5.5));ROVER_LAYOUT.forEach(r=>dot(r.x,r.z,mission.seen.has(r.name)?'#6fe7a0':'#75c8fd',5.4));
  dot(RADIO_SITE.x,RADIO_SITE.z,'#d5d9df',6);dot(LANDER.x,LANDER.z,'#a4aaae',5);dot(LAUNCH.x,LAUNCH.z,mission.complete?'#6fe7a0':'#d7a1a0',7);
  const p=engine.camera.position,[x,z]=to(p.x,p.z),a=engine.yaw;c.save();c.translate(x,z);c.rotate(-a);c.fillStyle='#fff';c.beginPath();c.moveTo(0,-10);c.lineTo(6,7);c.lineTo(0,4);c.lineTo(-6,7);c.closePath();c.fill();c.restore();
  c.font='bold 16px system-ui';c.fillStyle='#e8efef';c.fillText('N',146,20);c.font='13px system-ui';c.fillText('● Rover',8,281);c.fillStyle='#ffc978';c.fillText('● Solar',110,281);c.fillStyle='#6fe7a0';c.fillText('● Erledigt',207,281);
 },dispose(){cv.remove();}};
}
// Real GLB scan: preserve the central rock, bury the outer skirt and lower
// perimeter vertices smoothly into the adjacent terrain, avoiding a floating
// photogrammetry square. Only the duplicate scene-instance geometry is edited.
function seatScan(ex,world){
 const holder=ex.modelHolder;holder.updateWorldMatrix(true,true);
 const bound=new THREE.Box3().setFromObject(holder),s=bound.getSize(V()),center=bound.getCenter(V());
 ex.pivot.position.y-=s.y*.15;holder.updateWorldMatrix(true,true);
 const oldGeometry=new Set();holder.traverse(o=>{
  if(!o.isMesh)return;oldGeometry.add(o.geometry);const g=o.geometry.clone(),a=g.attributes.position,mat=o.matrixWorld,inv=mat.clone().invert(),p=V();
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(mat);const t=Math.max(Math.abs(p.x-center.x)/(s.x*.5),Math.abs(p.z-center.z)/(s.z*.5));const f=THREE.MathUtils.smoothstep(t,.73,.99);if(f>0){p.y=THREE.MathUtils.lerp(p.y,world.height(p.x,p.z)-.013,f);p.applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z);}}
  a.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;
 });oldGeometry.forEach(g=>g.dispose());
}
export function buildLevel(engine){
 const mission=createMarsMission(),hud=createHud(),notice=(a,b)=>hud.show(a,b),objects=[],samples=new Set();
 const sites=[...ROVER_LAYOUT.map(m=>({x:m.x,z:m.z,r:m.clearRadius})),...ROCKS.map(m=>({x:m.x,z:m.z,r:m.terrainScan?2.2:1.1})),...SOLAR_SITES.map(m=>({...m,r:5.4})),RADIO_SITE,...DOMES.map(m=>({...m,r:m.r+1.2})),{...LAUNCH,r:16},{...LANDER,r:12}];
 // Preserve true wheel contact and a level strip for the tracks without
 // bulldozing the rest of the Martian terrain.
 for(const m of ROVER_LAYOUT){if(!m.track)continue;const a=m.yaw??0;for(let i=1;i<m.track.length+3;i+=2.2)sites.push({x:m.x-Math.sin(a)*i,z:m.z-Math.cos(a)*i,r:2.7});}
 const world=surfaceRoom(engine,{kind:'mars',half:MARS_HALF,zones:sites,habitat:true,excluded:(x,z)=>indoors(x,z)||inRamp(x,z)||z>13&&z<38&&Math.abs(x)<18,terrainOptions:{height:(h,x,z)=>marsRelief(h,[],x,z)*sites.reduce((f,q)=>f*THREE.MathUtils.smoothstep(Math.hypot(x-q.x,z-q.z),q.r,q.r+2),1)+solarHillHeight(x,z),maps:MARS_MAPS,tile:4.6,segments:384,fogColor:0xb59a80,fogDensity:.008,palette:MARS_PALETTE,hemiIntensity:1.15}});
 // Subtle strata on actual sloping rock faces, not a grey lunar texture.
 const c=world.terrain.geometry.attributes.color,p=world.terrain.geometry.attributes.position,n=world.terrain.geometry.attributes.normal;
 for(let i=0;i<c.count;i++){const slope=1-Math.max(0,n.getY(i)),y=p.getY(i),x=p.getX(i),z=p.getZ(i);const band=.065*Math.sin(y*19+x*.12+z*.08)+.030*Math.sin(y*41+x*.25),tone=1+slope*band;c.setXYZ(i,Math.max(.84,c.getX(i)*tone*(1+.038*slope)),Math.max(.84,c.getY(i)*tone),Math.max(.84,c.getZ(i)*tone*(1-.035*slope)));}c.needsUpdate=true;
 engine.portalParts.forEach(({object})=>object.visible=false);engine.interactionReach=2.40;engine.exitInstruction='Gehe im Raumanzug zur Startrampe und durch die Transferkabine.';engine.setTask(null,'');
 const kit=createMarsKit(engine,world);
 function makeModel(meta,{parent=world.root,position=V(meta.x,world.height(meta.x,meta.z),meta.z),onClick,onLoaded,solid=false,interactive=true}={}){
  const pivot=new THREE.Group();pivot.name=meta.name;pivot.position.copy(position);pivot.rotation.y=meta.yaw??0;parent.add(pivot);
  const ex={meta:{...meta,groundModel:true,height:0},pivot,loaded:false,status:{message:'Modell wird geladen …',failed:false,refresh(t,err=false){this.message=t;this.failed=err;if(err)notice(meta.name,t);}}};
  if(interactive)engine.register(pivot,{solid:false,interactive:true,hoverHint:'',allowAfterComplete:true,onClick(){if(ex.loaded)onClick?.(ex);else notice(meta.name,ex.status.message);}});
  ex.onModelLoaded=gltf=>{
   if(meta.terrainScan)seatScan(ex,world);else if(meta.embedGround)ex.pivot.position.y-=meta.embedGround;
   onLoaded?.(ex,gltf);pivot.updateWorldMatrix(true,true);
   const bounds=new THREE.Box3().setFromObject(ex.modelHolder);
   if(interactive){const s=bounds.getSize(V()),center=bounds.getCenter(V()),proxy=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.08,s.x),Math.max(.08,s.y),Math.max(.08,s.z)),new THREE.MeshBasicMaterial({visible:false}));proxy.position.copy(pivot.worldToLocal(center));proxy.rotation.y=-(meta.yaw??0);proxy.name='Modell-Treffvolumen';pivot.add(proxy);}
   if(solid){engine.furniture.push(bounds);ex.collider=bounds;}
  };
  return ex;
 }
 const base=buildMarsHabitat(engine,world,kit,notice,objects,makeModel);
 const solar=buildMarsSolar(engine,world,kit,mission,notice,()=>base.worn);
 const launch=buildMarsLaunch(engine,world,kit,notice,()=>base.worn,()=>mission.complete);
 const plants=[...base.plantSites,...buildGreenhouses(engine,world,kit)];
 // Load every uploaded plant GLB exactly once. Scene-instance clones share
 // immutable model geometry/materials; all crops remain inside pressure glass.
 for(const [model,file] of Object.entries(PLANT_FILES)){
  const targets=plants.filter(x=>x.model===model),first=targets[0];if(!first)continue;
  const ex=makeModel({name:'Biokultur · '+model,file,x:first.position.x,z:first.position.z,size:1,lifeSize:true,fit:'height',yaw:0},{
   position:first.position,interactive:false,onLoaded(ex){
    ex.pivot.updateWorldMatrix(true,true);
    // Collections contain separated alternative models. Pick individual
    // potatoes and pots and normalise their own bounding box, not the width
    // of the entire collection (which used to leave micro-plants in the beds).
    const variantNames=model==='potato'?['Potato_01','Potato_02','Potato_03','Potato_04']:model==='pottedset'?['Pot','Pot_9','Pot_3','Pot_12','Pot_4','Pot_1']:null;
    const variants=variantNames?.map(name=>ex.modelHolder.getObjectByName(name)).filter(Boolean)??[];
    if(!variants.length)variants.push(ex.modelHolder);
    const q=new THREE.Quaternion(),T=new THREE.Matrix4();
    variants.forEach((variant,v)=>{
     const selected=targets.filter((_,i)=>i%variants.length===v);if(!selected.length)return;
     const bounds=new THREE.Box3().setFromObject(variant),dim=bounds.getSize(V()),center=bounds.getCenter(V());
     const origin=new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z);
     const meshes=[];variant.traverse(o=>{if(o.isMesh)meshes.push(o);});
     for(const o of meshes){
      const local=origin.clone().multiply(o.matrixWorld),instances=new THREE.InstancedMesh(o.geometry,o.material,selected.length);
      instances.name='Pflanzen · '+model;instances.castShadow=false;instances.receiveShadow=true;instances.raycast=()=>{};
      selected.forEach((t,i)=>{const f=t.size/(t.fit==='horizontal'?Math.max(dim.x,dim.z):dim.y);q.setFromAxisAngle(V(0,1,0),t.yaw??0);T.compose(t.position,q,V(f,f,f)).multiply(local);instances.setMatrixAt(i,T);});
      instances.instanceMatrix.needsUpdate=true;instances.computeBoundingSphere();world.root.add(instances);
     }
    });
    ex.pivot.visible=false;
   }});objects.push(ex);
 }
 const antenna=makeModel({name:'Parabolantenne · Erde–Mars',file:RADIO_SITE.file,x:RADIO_SITE.x,z:RADIO_SITE.z,lifeSize:true,fit:'height',size:RADIO_SITE.height,yaw:RADIO_SITE.yaw},{onClick(){notice('Mars-Funkstation','Die gerichtete Parabolantenne bündelt Funksignale für die Kommunikation mit der Erde. Je nach Planetenabstand benötigt ein Signal mehrere Minuten für eine Strecke.');}});
 objects.push(antenna);
 kit.aabb(RADIO_SITE.x,world.height(RADIO_SITE.x,RADIO_SITE.z)+1.4,RADIO_SITE.z,3.9,2.8,3.9);
 const names=new Set(ROVER_LAYOUT.map(m=>m.name));
 for(const layout of ROVER_LAYOUT){
  const original=MARS_EXHIBITS.find(m=>m.name===layout.name)??layout,meta={...original,...layout,lifeSize:true,yaw:layout.yaw??0};
  const ex=makeModel(meta,{solid:true,onClick(ex){if(!base.worn)return;mission.visit(layout.name);ex.animation?.toggle();notice(layout.name,FACTS[layout.name]);},
   onLoaded(ex,gltf){if(layout.track)wheelTracks(world,ex,layout.track);if(ex.meta.name!=='Perseverance')return;try{ex.animation=createMastAnimation(THREE,gltf,()=>{});}catch(error){console.error('Perseverance · Mastanimation',error);}}});
  objects.push(ex);
 }
 // Original models continue to be displayed; planetary globes are indoors.
 const secondary=MARS_EXHIBITS.filter(m=>!names.has(m.name));secondary.forEach((m,i)=>{
  const x=-5.05+(i%6)*2.02,z=30.9;
  objects.push(makeModel({...m,x,z,lifeSize:true,fit:'horizontal',size:m.name==='Mars'?1.1:.58,yaw:0},{position:V(x,FLOOR+.91,z),onClick(){notice(m.name,m.kind);}}));
 });
 for(const rock of ROCKS){
  const ex=makeModel({...rock,lifeSize:true,fit:'horizontal',embedGround:rock.terrainScan?0:.032},{solid:true,onClick(ex){
   if(rock.fixed||ex.state==='lab'){notice(rock.name,rock.info);return;}
   if(!base.worn||ex.state==='bag')return;ex.state='bag';ex.pivot.visible=false;samples.add(ex);
   const i=engine.furniture.indexOf(ex.collider);if(i>=0)engine.furniture.splice(i,1);
   notice(rock.name,rock.info+' · In versiegelter Probentasche: '+samples.size);
  }});ex.state='ground';objects.push(ex);
 }
 engine.register(base.sampleTray,{interactive:true,solid:false,hoverHint:'Probenbehälter',onClick(){
  if(!samples.size){notice('Probenbehälter','Hier können die optional gesammelten Gesteine abgelegt werden.');return;}
  let i=0;for(const ex of samples){ex.pivot.position.copy(base.sampleTray.localToWorld(V(-.22+i*.44,.09,0)));ex.pivot.scale.setScalar(.28/ex.meta.size);ex.pivot.rotation.y=0;ex.pivot.visible=true;ex.state='lab';i++;}samples.clear();notice('Biolabor','Die Gesteinsproben befinden sich im geschlossenen Probenbehälter.');
 }});
 objects.push(makeModel({name:'Habitat-Landemodul',file:'./assets/models/mars-base/habitat_lander_pod.glb',x:LANDER.x,z:LANDER.z,lifeSize:true,fit:'height',size:10.08,yaw:.20},{solid:true,onClick(){notice('Habitat-Landemodul','Fiktives Landemodul für eine bemannte Marsmission.');}}));
 objects.push(makeModel({name:'Falcon Heavy',file:'./assets/models/mars-base/spacex_falcon_heavy.glb',x:LAUNCH.x,z:LAUNCH.z,lifeSize:true,fit:'height',size:LAUNCH.height},{position:launch.rocketPosition,solid:true,onClick(){notice('Falcon Heavy','Dieses hochgeladene Modell zeigt die Falcon Heavy (70 m), nicht die Falcon 9. Eine startbereite Falcon Heavy auf dem Mars ist hier ein fiktives Szenario.');}}));
 // A small closed loop of forward dust, limited to the outside. No indoor dust.
 const rnd=random(1418),dustP=new Float32Array(350*3);for(let i=0;i<350;i++){dustP[i*3]=(rnd()-.5)*150;dustP[i*3+2]=(rnd()-.5)*150;}
 const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dustP,3));const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xc7ac92,size:.042,transparent:true,opacity:.19,depthWrite:false}));dust.raycast=()=>{};world.root.add(dust);
 function updateDust(dt){for(let i=0;i<350;i++){let x=dustP[i*3]+dt*.35,z=dustP[i*3+2]+dt*.07;if(x>75)x=-75;if(z>75)z=-75;dustP[i*3]=x;dustP[i*3+2]=z;dustP[i*3+1]=indoors(x,z)||DOMES.some(d=>Math.hypot(x-d.x,z-d.z)<d.r)?-30:world.height(x,z)+.12+(i%19)*.15;}dg.attributes.position.needsUpdate=true;}
 // The reviewed data, not a generic question, unlocks the launch hatch.
 const terminal=base.pc.root;
 engine.register(terminal,{interactive:true,solid:false,hoverHint:'Missionsauswertung',onClick(){
  if(!mission.fieldReady){notice('Missionsauswertung','Erst alle sechs Fahrzeuge untersuchen und die drei Solaranlagen wieder in Betrieb nehmen.');return;}
  engine.requestQuiz({title:'Energieversorgung auf dem Mars',items:shuffledOptions(ENERGY_ITEMS),source:terminal,completed:mission.complete?{ok:true,message:'Missionsauswertung abgeschlossen.'}:null,check:answers=>mission.review(answers)?{ok:true,message:'Auswertung abgeschlossen. Die Transferkabine an der Startrampe ist freigegeben.'}:{ok:false,message:'Überprüfe deine Antworten und die Rover-Felddaten.'}});
 }});
 // The cockpit chair remains usable as a visual seat but leaves a clear
 // passage; the pressure lock uses its own floor/ceiling and gate collider.
 engine.camera.position.set(0,FLOOR+EYE,19.0);engine.yaw=0;engine.pitch=-.025;engine.applyView();
 const physics=installPlanetPhysics(engine,world,{...base,departure:true,blocked(x,z,y){return base.blocked(x,z,y)||launch.blocked(x,z);},
  floorAt(x,z){const h=base.floorAt(x,z),d=Math.hypot(x-LAUNCH.x,z-LAUNCH.z);return d<LAUNCH.r+.7?Math.max(h,world.height(LAUNCH.x,LAUNCH.z)+.24*(1-THREE.MathUtils.smoothstep(d,LAUNCH.r,LAUNCH.r+.7))):h;}},{gravity:3.72,half:MARS_HALF});
 const map=cartography(engine,mission,base),loading=startModelLoading(objects);
 engine.setTaskProvider(p=>{
  if(inLock(p.x,p.z))return base.task();
  if(indoors(p.x,p.z)){if(mission.complete)return 'Ziehe den Raumanzug an und gehe zur Startrampe.';if(mission.fieldReady)return 'Werte die Energieversorgung der Rover am Kommando-PC aus.';return 'Verlasse die Basis durch die Luftschleuse und untersuche die Fahrzeuge und Solaranlagen.';}
  if(mission.complete)return 'Gehe zur Transferkabine an der Startrampe (siehe Karte).';
  const tasks=[...ROVER_LAYOUT.map(r=>({x:r.x,z:r.z,done:()=>mission.seen.has(r.name),text:'Untersuche '+r.name+' und seine Energieversorgung.'})),...solar.units.map((u,i)=>({x:u.site.x,z:u.site.z,done:()=>mission.solar[i],text:()=>u.task()}))];
  return nearestTask(p,tasks,'Kehre über die Luftschleuse zur Missionsauswertung in die Marsbasis zurück.');
 });
 engine.setUpdate(dt=>objects.forEach(ex=>ex.animation?.update(dt)));
 engine.surfaceFrame=dt=>{
  base.update(dt);solar.update(dt);launch.update(dt);hud.update(dt);map.update(dt);updateDust(dt);
  base.pc.set('ROVER · MISSION',['FELDDATEN  '+mission.seen.size+' / 6','SOLAR      '+mission.solar.filter(Boolean).length+' / 3',mission.complete?'TRANSFER FREI':mission.fieldReady?'AUSWERTUNG STARTEN':'DATEN ERFASSEN']);
  base.command.set('BASIS · TELEMETRIE',['ATM  100 %','SOLAR  '+mission.solar.filter(Boolean).length+' / 3',mission.complete?'START FREIGEGEBEN':'STROMNETZ · SIMULATION']);
 };
 engine.setCleanup(()=>{base.dispose();map.dispose();hud.dispose();loading.stop();for(const ex of objects)ex.animation?.dispose();world.restore();engine.portalParts.forEach(({object})=>object.visible=true);});
 return {world,base,solar,launch,mission,objects,loading,physics};
}
