import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
import {installWallVideo} from './wall-video.js?v=1.25';
import {THREE,box} from './engine.js?v=5.25';
import {PLANET_INFO} from './astro.js';
import {V,TAU,texture,mat,room,panel,display,button,solarVisual,litMaterial,orientBody} from './astro-room.js?v=1.27';
import {buildDropChambers} from './drop-experiment.js?v=1.27';
import {PLANETS,DAY,SOLAR_MAX,historicalDate,historicalFields,historicalText,validSolarDate,advanceSolar,longPlanetPosition} from './solar-long-ephemeris.js?v=1.24';
import {RADII,AXES,HALF,HALF_DEPTH,ROW_Z,ROW_Y,SIZE_SCALE,shapeFactors,LINE_X,ORBIT_RADII,ORBIT_MODEL_RADII,ORBIT_CENTER,LABEL_START_Z,labelOrder,createSolarMission,QUIZZES,shuffledOptions} from './solar-mission.js?v=1.27';
export {RADII,AXES} from './solar-mission.js?v=1.27';
export const INSTRUCTIONS='Lege die acht Namensschilder direkt unter die passenden Planeten. Danach kannst du das zweite Sonnensystem in Bewegung setzen. Löse die acht Planetenquiz an den Tischen am Rand und zum Schluss den Fallversuch.';
export const PLACEHOLDER=false;

function ringGeometry(inner,outer){
 const g=new THREE.RingGeometry(inner,outer,160,8),pos=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,(Math.hypot(pos.getX(i),pos.getY(i))-inner)/(outer-inner),.5);
 uv.needsUpdate=true;g.rotateX(-Math.PI/2);return g;
}
function sphere(r,m){return new THREE.Mesh(new THREE.SphereGeometry(r,64,44),m);}
function line(points,color,opacity=1){return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity}));}
function buildPlanet(parent,key,r,images,{exhibit=false}={}){
 const anchor=new THREE.Group(),body=new THREE.Group();anchor.name=PLANET_INFO[key].name;anchor.add(body);parent.add(anchor);
 const material=litMaterial(images.day,{night:images.night});material.uniforms.earthshine.value=exhibit?.22:.10;
 const factors=shapeFactors(key),shape=m=>{const o=sphere(r,m);o.geometry.scale(...factors);return o;};
 const mesh=shape(material);body.add(mesh);
 let atmosphere=null,cloudMat=null,ring=null;
 if(key==='Venus'){const m=litMaterial(images.atmosphere);m.transparent=true;m.depthWrite=false;m.uniforms.earthshine.value=exhibit?.22:.10;atmosphere=sphere(r*1.018,m);atmosphere.renderOrder=2;body.add(atmosphere);}
 if(key==='Earth'){cloudMat=litMaterial(images.day,{cloud:images.cloud,cloudOnly:true});const cloud=shape(cloudMat);cloud.geometry.scale(1.012,1.012,1.012);body.add(cloud);}
 if(key==='Saturn'){ring=new THREE.Mesh(ringGeometry(r*1.24,r*2.32),new THREE.MeshBasicMaterial({map:images.ring,transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));body.add(ring);}
 const axis=line([V(0,-r*1.22,0),V(0,r*1.22,0)],0x8aa4b9,.60);body.add(axis);
 // Visible axes map the actual rotations; the large exhibition has a neutral
 // directional inspection light, the small orbital exhibit is sun-lit.
 function update(date,light,viewer){
  orientBody(body,key,date);
  material.uniforms.sunDir.value.copy(light);
  if(cloudMat)cloudMat.uniforms.sunDir.value.copy(light);
  if(atmosphere){
   atmosphere.material.uniforms.sunDir.value.copy(light);
   const d=exhibit?Math.hypot(viewer.x-anchor.position.x,viewer.z-anchor.position.z)-r:viewer.distanceTo(anchor.getWorldPosition(V()))-r;
   const a=THREE.MathUtils.smoothstep(d,1.05,2.45);
   atmosphere.material.uniforms.alpha.value=a;atmosphere.visible=a>.01;
  }
 }
 return {key,anchor,body,mesh,r,ring,atmosphere,update};
}
function makeDesk(engine,root,x,z,yaw,w=2.45,depth=1.12){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;root.add(g);
 g.add(tableFrame(w,depth,.805,{topColor:0xa6b4bd,frameColor:0x657b89}));
 // Collide only with the desk. The angled touchscreen is physically on top.
 g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));
 return g;
}
function angledScreen(desk,w,h,y=1.12,z=-.13){
 const rig=new THREE.Group();rig.position.set(0,y,z);rig.rotation.x=-Math.PI/3;desk.add(rig);
 const back=roundedSlab(w+.07,.065,h+.07,mat(0x28343e,{metalness:.45}),.035);back.rotation.x=Math.PI/2;back.position.z=-.035;rig.add(back);
 return rig;
}
function topPlate(name){
 const g=new THREE.Group();g.name=name;g.add(box(1.42,.052,.61,mat(0x5a7283,{metalness:.68}),0,.026,0));
 const p=panel(1.34,.53,name);p.refresh(name,'#eef4f6','#172a36');p.mesh.rotation.x=-Math.PI/2;p.mesh.position.set(0,.053,0);g.add(p.mesh);
 return g;
}
function historicalDateDialog(engine,state,refresh){
 if(engine.dialogOpen||engine.state!=='playing')return;
 engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
 const d=document.createElement('dialog');d.setAttribute('aria-label','Datum der Planetensimulation');
 d.style.cssText='width:min(92vw,490px);background:#192b35;color:#edf6f7;padding:22px;border:1px solid #607780;border-radius:12px;color-scheme:dark';
 const f=document.createElement('form'),h=document.createElement('h2');h.textContent='Datum und Uhrzeit (UTC)';f.append(h);
 const fields=historicalFields(state.date),inputs={};
 function field(name,label,min,max){
  const l=document.createElement('label');l.textContent=label;const inp=document.createElement('input');inp.type='number';inp.min=min;inp.max=max;inp.step='1';inp.required=true;inp.value=fields[name];inp.name=name;l.append(inp);f.append(l);inputs[name]=inp;return inp;
 }
 const eraLabel=document.createElement('label');eraLabel.textContent='Zeitrechnung';const era=document.createElement('select');era.name='era';era.style.cssText='display:block;width:100%;padding:10px;border-radius:6px;background:#101d26;color:white';
 for(const [value,title] of [['CE','n. Chr.'],['BCE','v. Chr.']]){const o=document.createElement('option');o.value=value;o.textContent=title;era.append(o);}era.value=fields.era;eraLabel.append(era);f.append(eraLabel);
 const year=field('year','Jahr',1,fields.era==='BCE'?100:2050);era.onchange=()=>{year.max=era.value==='BCE'?100:2050;if(+year.value>+year.max)year.value=year.max;};
 field('month','Monat',1,12);field('day','Tag',1,31);field('hour','Stunde',0,23);field('minute','Minute',0,59);
 const error=document.createElement('p');error.setAttribute('role','alert');error.style.cssText='color:#ffb7ab;margin:0';const help=document.createElement('small');help.textContent='100 v. Chr. bis 2050 n. Chr. · proleptischer gregorianischer Kalender';f.append(help,error);
 const ok=document.createElement('button');ok.textContent='Übernehmen';const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary';cancel.textContent='Abbrechen';f.append(ok,cancel);d.append(f);document.body.append(d);
 function close(resume=true){if(engine.researchClose!==close)return;engine.researchClose=null;d.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.canMove)engine.captureMouse();}
 engine.researchClose=close;cancel.onclick=()=>close();d.addEventListener('cancel',e=>{e.preventDefault();close();});
 f.onsubmit=e=>{e.preventDefault();const n=k=>Number(inputs[k].value);const date=historicalDate(n('year'),era.value,n('month'),n('day'),n('hour'),n('minute'));
  if(!validSolarDate(date)){error.textContent='Dieses Datum gibt es nicht oder es liegt ausserhalb des Modellzeitraums.';return;}
  state.date=date;state.running=false;refresh(true);close();};
 d.showModal();year.focus();
}

export function buildLevel(engine){
 const {root,restore}=room(engine,HALF_DEPTH,90,{halfX:HALF});
 engine.interactionReach=2.4;engine.camera.position.set(0,1.7,14.1);engine.yaw=0;engine.pitch=-.18;engine.applyView();
 // Keep the large platform readable without adding any standing displays.
 engine.ambientLight.intensity=1.1;
 const light=new THREE.DirectionalLight(0xdbeaff,1.25);light.position.set(18,27,25);root.add(light);
 const floor=root.children.find(o=>o.isMesh&&o.geometry.type==='BoxGeometry');
 for(const t of [floor?.material.map,floor?.material.bumpMap])if(t)t.repeat.set(21,18);
 const mission=createSolarMission(),now=new Date(),state={date:now,running:false,speed:10};
 const images=Object.fromEntries(PLANETS.map(key=>{
  const info=PLANET_INFO[key];return [key,{day:texture(info.texture),...(key==='Earth'?{night:texture(info.night),cloud:texture(info.clouds,true)}:{}),...(key==='Venus'?{atmosphere:texture(info.atmosphere)}:{}),...(key==='Saturn'?{ring:texture(info.ring)}:{})}];
 }));
 const sunTex=texture('./assets/level3-sun.jpg'),row=new THREE.Group();row.name='Massstäbliche Planetengrössen';root.add(row);
 const planets=PLANETS.map((key,i)=>{
  const b=buildPlanet(row,key,RADII[key]*SIZE_SCALE,images[key],{exhibit:true});
  b.anchor.position.set(LINE_X[i],ROW_Y,ROW_Z);return b;
 });
 // A thin floor axis and eight identical, unlettered receiving areas.
 row.add(line([V(LINE_X[0]-2,.009,ROW_Z),V(LINE_X.at(-1)+2,.009,ROW_Z)],0x647d8c,.5));
 const slots=LINE_X.map(x=>{
  const g=new THREE.Group();g.position.set(x,.005,ROW_Z);
  const edges=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([V(-.83,.013,-.40),V(.83,.013,-.40),V(.83,.013,.40),V(-.83,.013,.40)]),new THREE.LineBasicMaterial({color:0x7f9eac}));g.add(edges);row.add(g);return g;
 });
 // Labels are real draggable objects, not menu choices. All slots accept any
 // name; feedback comes only from the entire row, not individual guesses.
 const shuffled=labelOrder(),plates=[];
 shuffled.forEach((key,i)=>{
  const plate=topPlate(PLANET_INFO[key].name);plate.userData.planet=key;plate.position.set((i-3.5)*1.65,0,LABEL_START_Z);row.add(plate);plates.push(plate);
  engine.register(plate,{draggable:true,solid:true,surface:'floor',lift:.08,hoverHint:'Namensschild aufnehmen',onGrab(){
   if(!mission.remove(key))return false;updateTask();return true;
  },onHeldPlace(obj,e){
   e.setRay();const ray=e.ray.ray;if(ray.direction.y>=-.025)return;
   const t=-ray.origin.y/ray.direction.y;if(t<0||t>e.interactionReach)return;
   const pt=ray.at(t,V()),idx=LINE_X.findIndex(x=>Math.abs(x-pt.x)<.97&&Math.abs(ROW_Z-pt.z)<.80);
   if(idx<0)return;
   if(mission.slots[idx]&&mission.slots[idx]!==key)return false;
   if(!mission.place(key,idx))return false;
   obj.position.set(LINE_X[idx],0,ROW_Z);
   if(mission.named)reveal();else updateTask();
   return true;
  }});
 });

 // Independent orbital exhibit, with compressed distance and separate body scale.
 // Floor tracks project each tilted ellipse; the actual spheres retain its 3D y.
 const orbitGroup=new THREE.Group();orbitGroup.name='Sonnensystem · Umlaufmodell';orbitGroup.position.set(...ORBIT_CENTER);orbitGroup.visible=false;root.add(orbitGroup);
 const sun=solarVisual(.71,sunTex);sun.filter(true);orbitGroup.add(sun.root);
 const orbiters=PLANETS.map((key,i)=>{
  const b=buildPlanet(orbitGroup,key,ORBIT_MODEL_RADII[i],images[key]);
  const track=line([],0x8ba1b3,.76),marker=new THREE.Mesh(new THREE.RingGeometry(.075,.14,24),new THREE.MeshBasicMaterial({color:0xc0e1e9,side:THREE.DoubleSide,toneMapped:false}));marker.rotation.x=-Math.PI/2;
  const connector=line([V(),V()],0x9fb7c7,.42);orbitGroup.add(track,marker,connector);return {...b,track,marker,connector,scale:ORBIT_RADII[i]/AXES[key]};
 });
 const orbitControl=makeDesk(engine,root,6.7,-HALF_DEPTH+1.05,0,3.6,1.35),screen=angledScreen(orbitControl,3.36,1.29,1.28,-.12);
 screen.rotation.x=-Math.PI/4;
 const header=display(screen,0,.45,3.19,.28,['Umlaufmodell','Grössen und Distanzen nicht massstäblich']);
 const dateDisplay=display(screen,0,.15,3.19,.24,'');
 const buttonGroup=new THREE.Group();screen.add(buttonGroup);buttonGroup.visible=false;
 const speeds=[1,10,100,365,3650],speedButtons=[];
 const compactButton=(x,y,label,fn,w,h)=>{const b=button(engine,buttonGroup,x,y,label,fn,{w,h});b.mesh.parent.position.z=.035;return b;};
 speeds.forEach((s,i)=>speedButtons.push(compactButton(-1.25+i*.625,-.45,`${s} T/s`,()=>{if(!mission.named)return;state.speed=s;state.running=true;refresh(false);},.57,.22)));
 const dateButton=compactButton(-1.05,-.15,'Heute',()=>{if(!mission.named)return;state.date=new Date();state.running=false;refresh(true);},.96,.23);
 const chooseDate=compactButton(0,-.15,'Datum',()=>{if(mission.named)historicalDateDialog(engine,state,refresh);},.96,.23);
 const playButton=compactButton(1.05,-.15,'Start',()=>{if(!mission.named)return;state.running=!state.running;refresh(false);},.96,.23);
 dateDisplay.refresh('Noch nicht freigeschaltet');
 let lastOrbit=NaN;
 function layoutOrbit(force=false){
  const date=state.date,redo=force||!Number.isFinite(lastOrbit)||Math.abs(+date-lastOrbit)>DAY*90;
  for(const o of orbiters){
   const p=longPlanetPosition(o.key,date);o.anchor.position.set(p.x*o.scale,p.z*o.scale,-p.y*o.scale);
   const projected=V(o.anchor.position.x,-ORBIT_CENTER[1]+.018,o.anchor.position.z);o.marker.position.copy(projected);
   const pos=o.connector.geometry.attributes.position;pos.setXYZ(0,projected.x,projected.y,projected.z);pos.setXYZ(1,o.anchor.position.x,o.anchor.position.y,o.anchor.position.z);pos.needsUpdate=true;o.connector.geometry.computeBoundingSphere();
   if(redo){const pts=[];for(let j=0;j<=192;j++){const pp=longPlanetPosition(o.key,date,TAU*j/192);pts.push(V(pp.x*o.scale,-ORBIT_CENTER[1]+.012,-pp.y*o.scale));}o.track.geometry.dispose();o.track.geometry=new THREE.BufferGeometry().setFromPoints(pts);}
   o.update(date,o.anchor.position.clone().negate().normalize(),engine.camera.position);
  }
  orientBody(sun.surface,'Sun',date);if(redo)lastOrbit=+date;
 }
 function refresh(force=false){
  if(!mission.named)return;layoutOrbit(force);dateDisplay.refresh(historicalText(state.date));
  const playText=state.running?'Pause':'Start';playButton.refresh(playText,state.running?'#1c493c':'#101e28');playButton.mesh.parent.name=playText;engine.objects.get(playButton.mesh.parent).hoverHint=playText;
  speedButtons.forEach((b,i)=>b.refresh(`${speeds[i]} T/s`,state.speed===speeds[i]?'#1c493c':'#101e28'));
 }

 // Only the eight edge tables carry quiz displays. No separate information
 // boards, no additional question at the exit, and no PIN.
 const quizTables=PLANETS.map((key,i)=>{
  const side=i<4?-1:1,zi=i%4;
  const desk=makeDesk(engine,root,side*(HALF-1.05),[11.7,3.9,-3.9,-11.7][zi],-side*Math.PI/2,2.55,1.15);
  desk.name='Quiztisch '+QUIZZES[key].name;
  const rig=angledScreen(desk,2.20,.92,1.075,-.12);
  const status=display(rig,0,.22,2.05,.30,'Planetenquiz');
  const b=button(engine,rig,0,-.19,'Gesperrt',()=>{
   if(!mission.named){engine.showInteractionNotice('Ordne zuerst die acht Namensschilder zu.');return;}
   const q=QUIZZES[key],source=b.mesh.parent;
   engine.requestQuiz({title:q.name,items:shuffledOptions(q.items),source,completed:mission.quizzes[i]?{ok:true,message:q.fact}:null,check:answers=>{
    if(!mission.quiz(i,answers,q.items))return {ok:false,message:'Noch nicht richtig. Überprüfe deine Antworten.'};
    status.refresh(q.name,'#143d31','#c5ffe5');b.refresh('Quiz gelöst','#143d31');engine.objects.get(b.mesh.parent).hoverHint='Quiz gelöst';
    if(mission.ready)fall.enable();updateTask();return {ok:true,message:q.fact};
   }});
  },{w:2.04,h:.30});
  return {key,desk,rig,status,button:b};
 });
 const media=installWallVideo(engine,{videoSrc:'./assets/video3a.mp4',videoTitle:'VIDEO 3a',wallZ:HALF_DEPTH-.20,mountOnRail:true});
 const fall=buildDropChambers(engine,root,{x:-5.3,z:-HALF_DEPTH+1.45,lockedMessage:'Beschrifte zuerst die Planeten und löse die acht Quiz.',onComplete:()=>engine.completeLevel()});
 function updateTask(){
  if(!mission.named){engine.setTask('lab',`Namensschilder unter die Planeten legen · ${mission.placed}/8 platziert${mission.placed===8?' · Anordnung überprüfen':''}`);}
  else if(!mission.ready){engine.setTask('lab',`Umlaufmodell freigeschaltet · Planetenquiz ${mission.quizCount}/8`);}
  else engine.setTask('lab','Führe zum Schluss den Fallversuch durch: mit Luft und im Vakuum.');
 }
 function reveal(){
  orbitGroup.visible=true;buttonGroup.visible=true;
  for(const plate of plates){const o=engine.objects.get(plate);o.draggable=false;o.hoverHint='';o.solid=false;engine.solids.delete(plate);}
  for(const {key,status,button:b} of quizTables){status.refresh(QUIZZES[key].name);b.refresh('Quiz öffnen');b.mesh.parent.name='Quiz · '+QUIZZES[key].name;engine.objects.get(b.mesh.parent).hoverHint='Quiz öffnen';}
  engine.audio.play('confirm');refresh(true);updateTask();
 }
 const lightDir=V(.30,.48,1).normalize();let exhibitTime=+now,clock=0;
 function update(dt){
  fall.update(dt);exhibitTime+=dt*3600000;
  for(const p of planets)p.update(new Date(exhibitTime),lightDir,engine.camera.position);
  if(!mission.named)return;
  if(state.running){state.date=advanceSolar(state.date,dt,state.speed);if(+state.date>=SOLAR_MAX)state.running=false;layoutOrbit();clock+=dt;if(clock>.13||!state.running){clock=0;dateDisplay.refresh(historicalText(state.date));if(!state.running){playButton.refresh('Start');playButton.mesh.parent.name='Start';engine.objects.get(playButton.mesh.parent).hoverHint='Start';}}}
  else for(const p of orbiters)if(p.key==='Venus')p.update(state.date,p.anchor.position.clone().negate().normalize(),engine.camera.position);
 }
 updateTask();planets.forEach(p=>p.update(now,lightDir,engine.camera.position));engine.setUpdate(update);
 engine.setCleanup(()=>{media.dispose();fall.dispose();sunTex.dispose();Object.values(images).forEach(o=>Object.values(o).forEach(t=>t.dispose()));restore();});
 return {fall,state,mission,planets,plates,slots,quizTables,orbitGroup,orbiters,orbitControl,refresh,update};
}
