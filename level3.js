import {createEarthTextures} from './earth-textures.js?v=1.63';
import {createSolarScopePC} from './solar-scope-pc.js?v=1.59';
import {deskPlanetRadius,SATURN_DESK,ROW_SUN_DEFAULT_RADIUS,ROW_SUN_TRUE_RADIUS,ROW_SUN_DEFAULT_POSITION,ROW_SUN_TRUE_POSITION,createSunPreview} from './planet-exhibit-scale.js?v=1.59';
import {nearestTask} from './task-guidance.js?v=1.59';
import {buildPlanetPodium} from './planet-podium.js?v=1.59';
import {createPlanetAudio} from './planet-audio.js?v=1.59';
import {buildEarthDayModel} from './earth-day-model.js?v=1.63';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.59';
import {installWallVideo} from './wall-video.js?v=1.59';
import {EARTH_TRACK_X,EARTH_TRACK_Y,EARTH_TRACK_Z,EARTH_DESK,QUIZ_DESKS,VIDEO_SCREEN,FALL_STATION} from './level3-layout.js?v=1.59';
import {MODEL_ORBIT_LENGTH} from './earth-day-physics.js?v=1.59';
import {startModelLoading} from './model-loader.js?v=1.59';
import {THREE,box} from './engine.js?v=5.25';
import {PLANET_INFO} from './astro.js?v=1.63';
import {V,TAU,texture,mat,room,panel,display,button,solarVisual,litMaterial,orientBody} from './astro-room.js?v=1.63';
import {buildDropChambers} from './drop-experiment.js?v=1.59';
import {PLANETS,DAY,SOLAR_MAX,historicalDate,historicalFields,historicalText,validSolarDate,advanceSolar,longPlanetPosition} from './solar-long-ephemeris.js?v=1.59';
import {RADII,AXES,HALF,HALF_DEPTH,ROW_Z,ROW_Y,SIZE_SCALE,shapeFactors,LINE_X,ORBIT_RADII,ORBIT_MODEL_RADII,ORBIT_CENTER,BELT_RADII,LABEL_START_Z,LABEL_SLOT_Z,labelOrder,createSolarMission,QUIZZES,shuffledOptions,STATION_KEYS,REAL_SPEED,spinSpeed} from './solar-mission.js?v=1.59';
export {RADII,AXES} from './solar-mission.js?v=1.59';
export const INSTRUCTIONS='Ordne die acht Planetennamen zu und löse die neun Hörquiz in beliebiger Reihenfolge. Erkunde das Umlaufmodell und den Erdtag. Zum Schluss folgt der Fallversuch.';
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
 const flat=map=>new THREE.MeshBasicMaterial({map,toneMapped:false});
 const material=key==='Earth'?litMaterial(images.day,{night:images.night,earth:true,earthExhibit:exhibit}):exhibit?flat(images.day):litMaterial(images.day,{night:images.night});
 if(!exhibit)material.uniforms.earthshine.value=.10;
 const factors=shapeFactors(key),shape=m=>{const o=sphere(r,m);o.geometry.scale(...factors);return o;};
 const mesh=shape(material);body.add(mesh);
 let atmosphere=null,cloudMat=null,ring=null;
 if(key==='Venus'){const m=exhibit?flat(images.atmosphere):litMaterial(images.atmosphere);m.transparent=true;m.depthWrite=false;if(!exhibit)m.uniforms.earthshine.value=.10;atmosphere=sphere(r*1.018,m);atmosphere.renderOrder=2;body.add(atmosphere);}
 if(key==='Earth'&&!exhibit){cloudMat=litMaterial(images.day,{cloud:images.cloud,cloudOnly:true});const cloud=shape(cloudMat);cloud.geometry.scale(1.012,1.012,1.012);body.add(cloud);}
 if(key==='Earth'&&exhibit){const clouds=shape(new THREE.MeshBasicMaterial({map:images.cloud,color:0xffffff,opacity:.9,transparent:true,depthWrite:false,toneMapped:false}));clouds.geometry.scale(1.012,1.012,1.012);body.add(clouds);}
 if(key==='Saturn'){ring=new THREE.Mesh(ringGeometry(r*1.24,r*2.32),new THREE.MeshBasicMaterial({map:images.ring,transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));body.add(ring);}
 const axis=line([V(0,-r*1.22,0),V(0,r*1.22,0)],0x8aa4b9,.60);body.add(axis);
 // Visible axes map the actual rotations; the large exhibition has a neutral
 // directional inspection light, the small orbital exhibit is sun-lit.
 function update(date,light,viewer,seasonDate=date){
  orientBody(body,key,date);
  if(!exhibit||key==='Earth')material.uniforms.sunDir.value.copy(light);
  if(key==='Earth')material.uniforms.day.value=images.seasons.get(seasonDate);
  if(cloudMat)cloudMat.uniforms.sunDir.value.copy(light);
  if(atmosphere){
   if(!exhibit)atmosphere.material.uniforms.sunDir.value.copy(light);
   const d=exhibit?Math.hypot(viewer.x-anchor.position.x,viewer.z-anchor.position.z)-r:viewer.distanceTo(anchor.getWorldPosition(V()))-r;
   const a=exhibit&&r<.31&&anchor.parent?.parent?.name?.startsWith("Hörstation")?1:THREE.MathUtils.smoothstep(d,1.05,2.45);
   if(exhibit)atmosphere.material.opacity=a;else atmosphere.material.uniforms.alpha.value=a;atmosphere.visible=a>.01;
  }
 }
 return {key,anchor,body,mesh,r,ring,atmosphere,update};
}
// Main asteroid belt: very sparse, independently moving rocky bodies.
// Visually enlarged so pupils can see the objects, with Kepler-period ordering.
function buildAsteroidBelt(parent){
 let seed=3715901;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:.04,flatShading:true});
 const groups=[],dummy=new THREE.Object3D(),color=new THREE.Color(),origin=Date.UTC(2000,0,1,12);
 for(let k=0;k<4;k++){
  const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;
  for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),a=1+.17*Math.sin(6*x+7*y+5*z+k)+.09*Math.cos(x*13-z*9+k);p.setXYZ(j,x*a,y*a*(.72+.08*k),z*a);}
  g.computeVertexNormals();const m=new THREE.InstancedMesh(g,material,220),items=[];
  for(let j=0;j<220;j++){
   const u=.07+.86*rand(),r=THREE.MathUtils.lerp(...BELT_RADII,u),a=rand()*TAU,au=2.1+1.18*u;
   const scale=.006+.017*rand()**2,inc=(rand()-.5)*.16;
   items.push({r,a,period:365.256*au**1.5,scale,inc,tilt:rand()*TAU,speed:(rand()-.5)*.4});
   color.set([0x6d665d,0x9a8c79,0xb7a59a,0x655c54,0x7f8283][Math.floor(rand()*5)]);
   m.setColorAt(j,color);
  }
  m.name='Asteroidengürtel · Felsbrocken';m.frustumCulled=false;m.raycast=()=>{};m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);parent.add(m);groups.push({m,items});
 }
 return {update(date,spinDate){
  const days=(+date-origin)/DAY,spin=(+spinDate-origin)/DAY;
  for(const {m,items} of groups){
   for(let j=0;j<items.length;j++){const q=items[j],a=q.a+TAU*(days%q.period)/q.period;
    dummy.position.set(Math.cos(a)*q.r,(2.00-ORBIT_CENTER[1])+Math.sin(a+q.tilt)*q.inc,-Math.sin(a)*q.r);
    dummy.rotation.set(q.tilt+spin*q.speed, a+q.tilt, q.tilt*.6);
    dummy.scale.set(q.scale,q.scale*(.83+.15*Math.sin(q.tilt)),q.scale);dummy.updateMatrix();m.setMatrixAt(j,dummy.matrix);
   }m.instanceMatrix.needsUpdate=true;
  }
 }};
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
  state.date=date;state.spinDate=date;refresh(true);close();};
 d.showModal();year.focus();
}

export function buildLevel(engine){
 const {root,restore}=room(engine,HALF_DEPTH,90,{halfX:HALF});
 engine.interactionReach=2.4;engine.walkSpeed=5.2;engine.camera.position.set(-16.4,1.7,EARTH_DESK.z);engine.yaw=Math.PI/2;engine.pitch=.06;engine.applyView();
 // One wall for the full-scale Earth-day experiment, opposite wall for the
 // listening desks; a rear wall behind the open steel galleries. Preserve the
 // star field above the side walls and the existing free central floor.
 const wallMat=mat(0x26343e,{roughness:.88,metalness:.05,emissive:0x101a24,emissiveIntensity:.45});
 for(const side of [-1,1])root.add(box(.12,3.1,2*HALF_DEPTH,wallMat,side*(HALF-.06),1.55,0));
 root.add(box(2*HALF,7.5,.12,wallMat,0,3.75,HALF_DEPTH-.06));
 // Front wall sections leave the existing portal and its mechanism untouched.
 for(const side of [-1,1])root.add(box(HALF-1.55,3.7,.12,wallMat,side*(HALF+1.55)/2,1.85,-HALF_DEPTH+.06));
 // Keep the large platform readable without adding any standing displays.
 engine.ambientLight.intensity=1.1;
 const light=new THREE.DirectionalLight(0xdbeaff,1.25);light.position.set(18,27,25);root.add(light);
 const floor=root.children.find(o=>o.isMesh&&o.geometry.type==='BoxGeometry');
 for(const t of [floor?.material.map,floor?.material.bumpMap])if(t)t.repeat.set(21,22);
 const mission=createSolarMission(),now=new Date(),state={date:now,spinDate:now,running:true,speed:REAL_SPEED};
 let orbitClock=+now,spinClock=+now;
 const earthTextures=createEarthTextures({renderer:engine.renderer,initialDate:now,preload:true});
 const images=Object.fromEntries(PLANETS.map(key=>{
  const info=PLANET_INFO[key];return [key,{day:key==='Earth'?earthTextures.get(now):texture(info.texture),...(key==='Earth'?{seasons:earthTextures,night:texture(info.night),cloud:texture(info.clouds,true)}:{}),...(key==='Venus'?{atmosphere:texture(info.atmosphere)}:{}),...(key==='Saturn'?{ring:texture(info.ring)}:{})}];
 }));
 const moonTex=texture('./assets/level3-moon.jpg'),moonModels=[];
 const sunTex=texture('./assets/level3-sun.jpg'),row=new THREE.Group();row.name='Massstäbliche Planetengrössen';root.add(row);
 const planets=PLANETS.map((key,i)=>{
  const b=buildPlanet(row,key,RADII[key]*SIZE_SCALE,images[key],{exhibit:true});
  orientBody(b.body,key,now);b.body.updateMatrixWorld(true);
  // All planet bodies start at eye level, not at common centre height.
  const local=new THREE.Box3().setFromObject(b.mesh,true);
  b.anchor.position.set(LINE_X[i],ROW_Y-local.min.y,ROW_Z);return b;
 });
 // Toggle the true 51.75-m-diameter Sun, outside the west wall, while
 // every planet remains at its existing common scale and position.
 const rowSun=sphere(ROW_SUN_DEFAULT_RADIUS,new THREE.MeshBasicMaterial({map:sunTex,toneMapped:false}));
 rowSun.name='Sonne · Grössenvergleich';row.add(rowSun);
 const sunState=createSunPreview();
 function syncRowSun(){
  const large=sunState.expanded;
  rowSun.scale.setScalar(large?ROW_SUN_TRUE_RADIUS/ROW_SUN_DEFAULT_RADIUS:1);
  rowSun.position.set(...(large?ROW_SUN_TRUE_POSITION:ROW_SUN_DEFAULT_POSITION));
  engine.objects.get(rowSun).hoverHint=large?'Sonne · erneut klicken zum Verkleinern':'Sonne · 20 Sekunden im Planetenmassstab';
  rowSun.updateMatrixWorld(true);
 }
 const sunPreview={get expanded(){return sunState.expanded;},get deadline(){return sunState.deadline;},
  toggle(now=performance.now()){sunState.toggle(now);syncRowSun();},
  update(now=performance.now()){if(sunState.update(now))syncRowSun();}
 };
 engine.register(rowSun,{interactive:true,solid:false,interactionReach:130,onClick:()=>sunPreview.toggle()});syncRowSun();
 // Wall-clock duration is independent of the planet simulation speed and
 // continues while dialogs are open. The per-level frame hook is reset on exit.
 const previousSurfaceFrame=engine.surfaceFrame;engine.surfaceFrame=dt=>{previousSurfaceFrame?.(dt);sunPreview.update();};
 // Turn the fixed exhibition reference frame of Saturn toward the rear
 // galleries; preserve the physical obliquity, ring plane and spin rate.
 const rowSaturn=planets.find(p=>p.key==='Saturn');
 const north=V(0,1,0).applyQuaternion(rowSaturn.body.quaternion);
 rowSaturn.anchor.rotation.y=-Math.atan2(north.x,north.z);
 const podium=buildPlanetPodium(engine,root,planets);
 // A thin floor axis and eight identical, unlettered receiving areas.
 row.add(line([V(LINE_X[0]-2,.009,ROW_Z),V(LINE_X.at(-1)+2,.009,ROW_Z)],0x647d8c,.5));
 const slots=LINE_X.map(x=>{
  const g=new THREE.Group();g.position.set(x,.005,LABEL_SLOT_Z);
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
   const pt=ray.at(t,V()),idx=LINE_X.findIndex(x=>Math.abs(x-pt.x)<.97&&Math.abs(LABEL_SLOT_Z-pt.z)<.80);
   if(idx<0)return;
   if(mission.slots[idx]&&mission.slots[idx]!==key)return false;
   if(!mission.place(key,idx))return false;
   obj.position.set(LINE_X[idx],0,LABEL_SLOT_Z);
   if(mission.named)reveal();else updateTask();
   return true;
  }});
 });

 // Independent orbital exhibit, with compressed distance and separate body scale.
 // Floor tracks project each tilted ellipse; the actual spheres retain its 3D y.
 const orbitGroup=new THREE.Group();orbitGroup.name='Sonnensystem · Umlaufmodell';orbitGroup.position.set(...ORBIT_CENTER);orbitGroup.visible=true;root.add(orbitGroup);
 const sun=solarVisual(.80,sunTex);sun.filter(true);orbitGroup.add(sun.root);
 const orbiters=PLANETS.map((key,i)=>{
  const b=buildPlanet(orbitGroup,key,ORBIT_MODEL_RADII[i],images[key]);
  const track=line([],0x8ba1b3,.76),marker=new THREE.Mesh(new THREE.RingGeometry(.075,.14,24),new THREE.MeshBasicMaterial({color:0xc0e1e9,side:THREE.DoubleSide,toneMapped:false}));marker.rotation.x=-Math.PI/2;
  const connector=line([V(),V()],0x9fb7c7,.42);orbitGroup.add(track,marker,connector);return {...b,track,marker,connector,scale:ORBIT_RADII[i]/AXES[key]};
 });
 const asteroidBelt=buildAsteroidBelt(orbitGroup);
 const orbitControl=makeDesk(engine,root,6.7,-HALF_DEPTH+1.05,0,3.6,1.35),screen=angledScreen(orbitControl,3.36,1.29,1.28,-.12);
 screen.rotation.x=-Math.PI/4;
 const header=display(screen,0,.45,3.19,.28,['Umlaufmodell bis Neptun','Asteroidengürtel zwischen Mars und Jupiter']);
 const dateDisplay=display(screen,0,.15,3.19,.24,'');
 const buttonGroup=new THREE.Group();screen.add(buttonGroup);buttonGroup.visible=true;
 const speeds=[REAL_SPEED,1/24,1,10,100,365,3650],speedNames=['Echtgeschwindigkeit','1 h/s','1 T/s','10 T/s','100 T/s','365 T/s','3650 T/s'],speedButtons=[];
 const compactButton=(x,y,label,fn,w,h)=>{const b=button(engine,buttonGroup,x,y,label,fn,{w,h});b.mesh.parent.position.z=.035;return b;};
 speeds.forEach((n,i)=>speedButtons.push(compactButton(i===0?.94:-1.03+((i-1)%3)*1.03,i===0?.03:i<=3?-.24:-.48,speedNames[i],()=>{state.speed=n;state.running=true;refresh(false);},i===0?1.34:.96,.20)));
 // Date actions remain available at every time scale, with no stop button.
 const dateButton=compactButton(-1.12,.03,'Heute',()=>{state.date=new Date();state.spinDate=state.date;refresh(true);},.78,.19);
 const chooseDate=compactButton(-.28,.03,'Datum',()=>historicalDateDialog(engine,state,refresh),.78,.19);
 dateDisplay.mesh.position.y=.23;
  let lastOrbit=NaN;
 function layoutOrbit(force=false){
  const date=state.date,redo=force||!Number.isFinite(lastOrbit)||Math.abs(+date-lastOrbit)>DAY*90;
  for(const o of orbiters){
   const p=longPlanetPosition(o.key,date);o.anchor.position.set(p.x*o.scale,p.z*o.scale,-p.y*o.scale);
   const projected=V(o.anchor.position.x,-ORBIT_CENTER[1]+.018,o.anchor.position.z);o.marker.position.copy(projected);
   const pos=o.connector.geometry.attributes.position;pos.setXYZ(0,projected.x,projected.y,projected.z);pos.setXYZ(1,o.anchor.position.x,o.anchor.position.y,o.anchor.position.z);pos.needsUpdate=true;o.connector.geometry.computeBoundingSphere();
   if(redo){const pts=[];for(let j=0;j<=192;j++){const pp=longPlanetPosition(o.key,date,TAU*j/192);pts.push(V(pp.x*o.scale,-ORBIT_CENTER[1]+.012,-pp.y*o.scale));}o.track.geometry.dispose();o.track.geometry=new THREE.BufferGeometry().setFromPoints(pts);}
   o.update(state.spinDate,o.anchor.position.clone().negate().normalize(),engine.camera.position,date);
  }
  asteroidBelt.update(date,state.spinDate);orientBody(sun.surface,'Sun',state.spinDate);if(redo)lastOrbit=+date;
 }
 function refresh(force=false){
  if(force){orbitClock=+state.date;spinClock=+state.spinDate;}
  layoutOrbit(force);dateDisplay.refresh(historicalText(state.date));
  speedButtons.forEach((b,i)=>b.refresh(speedNames[i],state.speed===speeds[i]?'#1c493c':'#101e28'));
 }
 // Eight listening desks together, directly opposite the dedicated Earth wall.
 const audio=createPlanetAudio();let pulse=0;
 const earthDemo=buildEarthDayModel(root,{...images.Earth,day:earthTextures.get(new Date(2004,2,21,12))});
 function earthStart(){earthDemo.start();audio.startEarthDay();}
 engine.register(earthDemo.earth,{interactive:true,solid:false,hoverHint:'Erdtag · Start am 21. März (Tagundnachtgleiche)',onClick:earthStart});
 function wallName(key,x,z,yaw,y=2.10){
  const label=panel(1.36,.35,QUIZZES[key].name);label.refresh(QUIZZES[key].name,'#26343e','#e9f3f7');label.mesh.position.set(x,y,z);label.mesh.rotation.y=yaw;root.add(label.mesh);return label.mesh;
 }
 // A real round push-button, glowing blue until its quiz is solved.
 function questionButton(parent,key,i,{x=.58,y=.805,z=.19}={}){
  const question=new THREE.Group();question.position.set(x,y,z);question.name='Quiz · '+QUIZZES[key].name;parent.add(question);
  const metal=mat(0x364b59,{metalness:.55,roughness:.35});
  const housing=new THREE.Mesh(new THREE.CylinderGeometry(.174,.184,.045,48),metal);housing.position.y=.0225;question.add(housing);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 184px system-ui';ctx.fillStyle='#132c40';ctx.fillText('?',128,134);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const markMat=new THREE.MeshBasicMaterial({map:tex,color:0x62bfff,toneMapped:false});
  const capMat=mat(0x55b7ff,{emissive:0x55b7ff,emissiveIntensity:.44,roughness:.35});
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.149,.149,.027,48),capMat);cap.position.y=.050;question.add(cap);
  const mark=new THREE.Mesh(new THREE.CircleGeometry(.142,48),markMat);mark.rotation.x=-Math.PI/2;mark.position.y=.064;question.add(mark);
  const halo=new THREE.PointLight(0x3e9fff,.18,.75,2);halo.position.y=.18;question.add(halo);
  engine.register(question,{interactive:true,solid:false,hoverHint:'Hörquiz öffnen',onClick(){
   const q=QUIZZES[key];engine.requestQuiz({title:q.name,description:'Hast du gut zugehört?',items:shuffledOptions(q.items),source:question,completed:mission.quizzes[i]?{ok:true,message:q.fact}:null,check:answers=>{
    if(!mission.quiz(i,answers,q.items))return {ok:false,message:'Noch nicht richtig. Höre den Steckbrief nochmals.'};
    if(mission.ready)fall.enable();return {ok:true,message:q.fact};
   }});
  }});
  return {question,markMat,capMat,halo};
 }
 // The Earth listening desk stands just before the start of the track.
 // Its audio globe, quiz and physical animation button are independent.
 const quizTables=STATION_KEYS.map((key,i)=>{
  const loc=key==='Earth'?EARTH_DESK:QUIZ_DESKS.find(q=>q.key===key),saturn=key==='Saturn';
  // Saturn's full ring system needs a deeper worktop, not a smaller,
  // incorrectly scaled planet. Keep all station centre lines in order.
  const desk=makeDesk(engine,root,saturn?HALF-SATURN_DESK.wallOffset:loc.x,loc.z,loc.yaw,saturn?SATURN_DESK.width:2.55,saturn?SATURN_DESK.depth:1.15);
  desk.name='Hörstation '+QUIZZES[key].name;wallName(key,key==='Earth'?-HALF+.13:HALF-.13,loc.z,loc.yaw);
  const globeRoot=new THREE.Group();globeRoot.name=QUIZZES[key].name+' · Hörtext';desk.add(globeRoot);
  const radius=deskPlanetRadius(key);let globe;
  if(key==='Sun'){globe=sphere(radius,new THREE.MeshBasicMaterial({map:sunTex,toneMapped:false}));globeRoot.add(globe);}
  else{globe=buildPlanet(globeRoot,key,radius,images[key],{exhibit:true});orientBody(globe.body,key,now);}
  const modelX=saturn?SATURN_DESK.modelX:-.55,modelZ=saturn?SATURN_DESK.modelZ:(key==='Jupiter'||key==='Sun')?0:-.08;
  globeRoot.position.set(modelX,0,modelZ);globeRoot.updateWorldMatrix(true,true);
  const bodyBottom=new THREE.Box3().setFromObject(key==='Sun'?globe:globe.mesh,true).min.y;
  const ringBottom=saturn?new THREE.Box3().setFromObject(globe.ring,true).min.y:0;
  const footTop=.8305,stemMin=.18;
  // Actual lower surface determines contact height; ring clearance is
  // independent of the body's diameter. The thin stem touches the globe.
  globeRoot.position.y=Math.max(footTop+stemMin-bodyBottom,saturn?.905-ringBottom:0);
  const stemHeight=globeRoot.position.y+bodyBottom-footTop;
  const supportMat=mat(0x718390,{metalness:.68,roughness:.33});
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(.13,.16,.023,32),supportMat);foot.position.set(modelX,.819,modelZ);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,stemHeight,24),supportMat);stem.position.set(modelX,footTop+stemHeight/2,modelZ);desk.add(foot,stem);
  engine.register(globeRoot,{interactive:true,solid:false,hoverHint:QUIZZES[key].name+' · Hörtext abspielen / pausieren',onClick(){audio.toggle(key,QUIZZES[key].name);}});
  // Earth/Moon use a true mutual diameter scale; the tiny Martian moons
  // are enlarged together for inspection, explicitly marked on the worktop.
  function moonStand(name,x,z,diameter,file){
   const stand=new THREE.Group();stand.name=name;stand.position.set(x,0,z);desk.add(stand);
   const r=diameter/2,foot=new THREE.Mesh(new THREE.CylinderGeometry(.048,.057,.018,24),supportMat);
   foot.position.y=.814;stand.add(foot);
   const height=.085,stem=new THREE.Mesh(new THREE.CylinderGeometry(.008,.012,height,18),supportMat);
   stem.position.y=.823+height/2;stand.add(stem);
   const pivot=new THREE.Group();pivot.position.y=.823+height;stand.add(pivot);
   const label=panel(key==='Earth'?.26:.27,.095,name);label.mesh.rotation.x=-Math.PI/2;label.mesh.position.set(0,.808,.15);stand.add(label.mesh);
   label.refresh(name,'#eef4f6','#26343e');
   if(!file){
    const moon=sphere(r,new THREE.MeshBasicMaterial({map:moonTex,toneMapped:false}));moon.position.y=r;pivot.add(moon);
   }else moonModels.push({meta:{name,file,size:diameter,miniature:true,lifeSize:true},pivot,loaded:false,status:{refresh(message,error){if(error)label.refresh(name+' · fehlt','#ffd9d9','#572b29');}}});
  }
  if(key==='Earth')moonStand('Mond',-.06,-.22,.30*3474.8/12742);
  if(key==='Mars'){
   moonStand('Phobos',-.08,-.25,.105,'./assets/mars/24878_Phobos_1_1000.glb');
   moonStand('Deimos',.29,-.25,.058,'./assets/mars/24879_Deimos_1_1000.glb');
   const scale=panel(.65,.08,'Marsmonde vergrössert');scale.mesh.rotation.x=-Math.PI/2;scale.mesh.position.set(.105,.809,-.44);desk.add(scale.mesh);
  }
  let animationButton=null;
  if(key==='Earth'){
   const control=new THREE.Group();control.name='Erdtag starten';control.position.set(.46,.833,-.26);desk.add(control);
   const rim=new THREE.Mesh(new THREE.CylinderGeometry(.105,.115,.036,40),mat(0x314953,{metalness:.75,roughness:.32}));control.add(rim);
   const face=new THREE.Mesh(new THREE.CylinderGeometry(.087,.087,.018,40),mat(0x236b9a,{emissive:0x143f61,emissiveIntensity:.5,roughness:.34}));face.position.y=.025;control.add(face);
   const tri=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-.030,.036,-.038,-.030,.036,.038,.046,.036,0],3));tri.computeVertexNormals();
   control.add(new THREE.Mesh(tri,new THREE.MeshBasicMaterial({color:0xe6f5ff,side:THREE.DoubleSide,toneMapped:false})));
   engine.register(control,{interactive:true,solid:false,hoverHint:'Erdtag-Animation starten',onClick:earthStart});animationButton=control;
  }
  return {key,desk,globe,globeRoot,animationButton,...questionButton(desk,key,i,saturn?{x:SATURN_DESK.quizX}:undefined)};
 });
 const moonLoading=startModelLoading(moonModels,{concurrency:1,decoderWorkers:1});
 // Optional research PC on the front wall, left of the existing beamer.
 // Leave the planetary row, Earth-day exhibit and all nine quiz desks intact.
 const scopeDesk=makeDesk(engine,root,-12.2,-HALF_DEPTH+1.10,0,1.8,1.12);
 scopeDesk.name='Lern-PC · Solar System Scope';
 const scopeMonitor=new THREE.Group();scopeMonitor.name='Solar System Scope';scopeMonitor.position.set(0,1.36,-.22);scopeDesk.add(scopeMonitor);
 const scopeCase=mat(0x27343e,{metalness:.36,roughness:.44}),scopeTrim=mat(0x657b89,{metalness:.5,roughness:.37});
 scopeMonitor.add(box(1.38,.83,.085,scopeCase,0,0,-.025));
 scopeDesk.add(box(.46,.045,.30,scopeCase,0,.83,-.21),box(.115,.18,.085,scopeTrim,0,.94,-.22));
 const scopeDisplay=panel(1.29,.68,'Solar System Scope');
 scopeDisplay.refresh('Solar System Scope','#0c2636','#e6f6ff');
 scopeDisplay.mesh.position.set(0,.035,.028);scopeMonitor.add(scopeDisplay.mesh);
 const scopeHint=panel(1.18,.12,'Vollbild öffnen');scopeHint.refresh('Vollbild öffnen','#0c2636','#95d2ef');
 scopeHint.mesh.position.set(0,-.335,.029);scopeMonitor.add(scopeHint.mesh);
 scopeDesk.add(box(.65,.035,.23,scopeCase,-.12,.83,.28),box(.13,.045,.20,scopeCase,.53,.84,.27));
 for(let row=0;row<4;row++)for(let col=0;col<12;col++)scopeDesk.add(box(.040,.009,.036,scopeTrim,-.12+(col-5.5)*.049,.852,.28+(row-1.5)*.047));
 const scopePC=createSolarScopePC(engine,scopeMonitor);
 engine.register(scopeMonitor,{interactive:true,solid:false,allowAfterComplete:true,hoverHint:'Solar System Scope · Lern-PC im Vollbild öffnen',onClick:()=>scopePC.open()});
 const media=installWallVideo(engine,{videoSrc:'./assets/video3a.mp4',videoTitle:'VIDEO 3a',wallZ:VIDEO_SCREEN.z,wallX:VIDEO_SCREEN.x,wallYaw:VIDEO_SCREEN.yaw});
 const fall=buildDropChambers(engine,root,{...FALL_STATION,lockedMessage:'Ordne zuerst die acht Namensschilder zu und löse die neun Hörquiz.',onComplete:()=>engine.completeLevel()});
 function updateTask(){if(mission.ready)fall.enable();}
 function reveal(){
  for(const plate of plates){const o=engine.objects.get(plate);o.draggable=false;o.hoverHint='';o.solid=false;engine.solids.delete(plate);}
  engine.audio.play('confirm');updateTask();
 }
 engine.setTaskProvider(p=>{
  if(audio.message)return audio.message;
  if(Math.hypot(p.x-orbitControl.position.x,p.z-orbitControl.position.z)<2.3&&!mission.ready)return "Umlaufmodell: Stelle Datum oder Geschwindigkeit ein. Echtgeschwindigkeit ist die langsamste Einstellung.";
  if(p.x<EARTH_TRACK_X+3.2&&p.z>EARTH_TRACK_Z-2&&p.z<EARTH_TRACK_Z+MODEL_ORBIT_LENGTH+2){
   if(earthDemo.started&&(earthDemo.waiting||earthDemo.running))return earthDemo.info;
   if(!mission.quizzes[STATION_KEYS.indexOf('Earth')])return 'Erde: Am Erdtisch kannst du die Animation starten, den Hörtext separat abspielen und das Quiz öffnen.';
  }
  const tasks=[{x:0,z:ROW_Z,done:()=>mission.named,text:()=>`Lege die acht Namensschilder unter die passenden Planeten · ${mission.placed}/8`},
   ...quizTables.map((q,i)=>({x:q.desk.position.x,z:q.desk.position.z,done:()=>mission.quizzes[i],text:q.key==='Earth'?'Erde: Starte die Erdtag-Animation am Tisch. Klicke den Globus für den Hörtext und danach auf das Fragezeichen.':`${QUIZZES[q.key].name}: Klicke den Globus für den Hörtext und danach auf das blaue Fragezeichen.`}))];
  return nearestTask(p,tasks,fall.state.air?'Schalte die Vakuumpumpe ein und wiederhole den Fallversuch.':'Führe zum Schluss den Fallversuch mit Luft und im Vakuum durch.');
 });
 const lightDir=V(.30,.48,1).normalize();let exhibitTime=+now,clock=0;
 function update(dt){
  fall.update(dt);earthDemo.update(audio.earthDayTime,dt,audio.earthDayEnded);exhibitTime+=dt*900000;pulse+=dt;
  const exDate=new Date(exhibitTime);
  for(const p of planets)p.update(exDate,lightDir,engine.camera.position,new Date());
  orientBody(rowSun,'Sun',exDate);
  for(const [i,q] of quizTables.entries()){
   if(q.key==='Sun')orientBody(q.globe,'Sun',exDate);else q.globe?.update(exDate,lightDir,engine.camera.position,new Date());
   const solved=mission.quizzes[i],value=solved?1:.62+.38*Math.sin(pulse*3.5);q.markMat.color.setHex(solved?0x4de88a:0x55b7ff).multiplyScalar(value);q.halo.color.setHex(solved?0x38e987:0x3e9fff);q.halo.intensity=solved?.18:.24*value;q.capMat.emissive.setHex(solved?0x38e987:0x3e9fff);q.capMat.emissiveIntensity=solved?.55:.6*value;
  }
  if(state.running){orbitClock=Math.min(SOLAR_MAX,orbitClock+dt*state.speed*DAY);spinClock=Math.min(SOLAR_MAX,spinClock+dt*spinSpeed(state.speed)*DAY);state.date=new Date(orbitClock);state.spinDate=new Date(spinClock);layoutOrbit();clock+=dt;if(clock>.18){clock=0;dateDisplay.refresh(historicalText(state.date));}}
 }
 refresh(true);updateTask();planets.forEach(p=>p.update(now,lightDir,engine.camera.position));engine.setUpdate(update);
  engine.setCleanup(()=>{moonLoading.stop();moonTex.dispose();scopePC.dispose();audio.dispose();earthDemo.dispose();media.dispose();fall.dispose();sunTex.dispose();earthTextures.dispose();Object.entries(images).forEach(([key,o])=>Object.entries(o).forEach(([prop,t])=>{if(t.isTexture&&!(key==='Earth'&&prop==='day'))t.dispose();}));restore();});
 return {scopePC,scopeDesk,media,fall,state,mission,planets,plates,slots,quizTables,orbitGroup,orbiters,asteroidBelt,orbitControl,refresh,update,podium,rowSun,sunPreview,earthDemo};
}
