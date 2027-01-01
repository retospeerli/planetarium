import {createMoonInfo} from './moon-info207.js?v=2.09';
import {buildMoonOrbitSystems,advanceMoonClock} from './moon-orbits239.js';
import {bodyMaterial,ringMaterial,createRingState,moonLightState,applyMoonModel} from './level3-light239.js';
import {buildEarthMoonEstimate} from './earth-moon-estimate190.js?v=1.90';
import {tableQuestionButton} from './table-buttons182.js';
import {createEarthTextures} from './earth-textures-v168.js';
import {createSolarScopePC} from './solar-scope-pc.js?v=1.59';
import {deskPlanetRadius,ROW_SUN_DEFAULT_RADIUS,ROW_SUN_TRUE_RADIUS,ROW_SUN_DEFAULT_POSITION,ROW_SUN_TRUE_POSITION,createSunPreview} from './planet-exhibit-scale.js?v=1.82';
import {nearestTask} from './task-guidance.js?v=1.59';
import {createFlightCollision,installJetpack} from './planet-jetpack175.js?v=1.82';
import {createPlanetAudio} from './planet-audio.js?v=1.75';
import {buildEarthDayModel} from './earth-day-model252.js';
import {createEarthDaySequence} from './earth-day-sequence251.js';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.59';
import {installWallVideo} from './wall-video.js?v=1.59';
import {EARTH_DESK,QUIZ_DESKS,VIDEO_SCREEN,FALL_STATION,EARTH_MOON_DIAMETER,EARTH_MOON_DISTANCE,EARTH_MOON_MOON_DIAMETER,ROW_LOWER_EDGE,ORBIT_PLANE_Y,SIDEREAL_DESK,SIDEREAL_TRACK,REAR_JETPACK_DOCK,DISTANCE_DESK,DISTANCE_TABLE_LENGTH,DISTANCE_TABLE_DEPTH} from './level3-layout.js?v=1.90';
import {MODEL_ORBIT_LENGTH} from './earth-day-physics.js?v=1.59';
import {startModelLoading} from './model-loader.js?v=1.59';
import {THREE,box} from './engine.js?v=5.25';
import {PLANET_INFO} from './astro.js?v=1.65';
import {V,TAU,texture,mat,room,panel,display,button,solarVisual,orientBody} from './astro-room.js?v=2.27';
import {buildDropChambers} from './drop-experiment.js?v=1.68';
import {PLANETS,DAY,SOLAR_MAX,historicalDate,historicalFields,historicalText,validSolarDate,advanceSolar,longPlanetPosition} from './solar-long-ephemeris.js?v=1.59';
import {RADII,AXES,HALF,HALF_DEPTH,ROW_Z,ROW_Y,SIZE_SCALE,shapeFactors,LINE_X,ORBIT_RADII,ORBIT_MODEL_RADII,ORBIT_CENTER,BELT_RADII,LABEL_START_Z,LABEL_SLOT_Z,labelOrder,createSolarMission,QUIZZES,shuffledOptions,STATION_KEYS,REAL_SPEED,spinSpeed} from './solar-mission.js?v=1.82';
export {RADII,AXES} from './solar-mission.js?v=1.82';
export const INSTRUCTIONS='Ordne die acht Planetennamen zu und löse die neun Hörquiz. Klicke auf die Gesteinsplaneten, um sie während des Hörtexts gross zu sehen. Mit dem Jetpack hinten rechts kannst du die grossen Planeten frei erkunden. F bringt dich zurück zur Ablage. Erkunde auch den Erdtag. Schätze den Erde-Mond-Abstand, indem du den Mond am Messband absetzt und ✓ drückst. Zum Schluss folgt der Fallversuch.';
export const PLACEHOLDER=false;
// Keep the exact earlier, compressed motion-view distances and body sizes.
export const ORBIT_VIEWS=Object.freeze({
 scale:Object.freeze({radii:ORBIT_RADII,models:ORBIT_MODEL_RADII,belt:BELT_RADII,sunRadius:.105}),
 motion:Object.freeze({radii:Object.freeze([1.55,2.35,3.10,4.10,6.0,7.7,9.35,11.2]),models:Object.freeze([.115,.20,.21,.15,.41,.35,.26,.25]),belt:Object.freeze([4.68,5.25]),sunRadius:.65})
});

function ringGeometry(inner,outer){
 const g=new THREE.RingGeometry(inner,outer,160,8),pos=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,(Math.hypot(pos.getX(i),pos.getY(i))-inner)/(outer-inner),.5);
 uv.needsUpdate=true;g.rotateX(-Math.PI/2);return g;
}
function sphere(r,m){return new THREE.Mesh(new THREE.SphereGeometry(r,64,44),m);}
function line(points,color,opacity=1){return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity}));}
export function buildPlanet(parent,key,r,images,{exhibit=false}={}){
 const anchor=new THREE.Group(),body=new THREE.Group();anchor.name=PLANET_INFO[key].name;anchor.add(body);parent.add(anchor);
 const factors=shapeFactors(key),shape=m=>{const o=sphere(r,m);o.geometry.scale(...factors);return o;};
 const ringState=images.ring&&(key==='Saturn'||key==='Uranus')?createRingState(r,factors,r*1.24,r*2.32,images.ring):null;
 const material=bodyMaterial(images.day,{key,cloud:images.cloud,earth:key==='Earth',night:images.night,ringState});
 const mesh=shape(material);body.add(mesh);
 let atmosphere=null,ring=null;
 const orientation=new THREE.Quaternion();
 if(key==='Venus'){const m=bodyMaterial(images.atmosphere,{key});m.transparent=true;m.depthWrite=false;atmosphere=sphere(r*1.018,m);atmosphere.renderOrder=2;body.add(atmosphere);}
 if(ringState){ring=new THREE.Mesh(ringGeometry(r*1.24,r*2.32),ringMaterial(images.ring,ringState));body.add(ring);}
 const axis=line([V(0,-r*1.22,0),V(0,r*1.22,0)],0x8aa4b9,.60);body.add(axis);
 // The ring shader uses the same direction as the planet surface, converted
 // into its rotating body frame. Venus' atmosphere shares the world vector.
 function setLight(light){
  material.uniforms.sunDir.value.copy(light);
  if(ringState)ringState.localSun.value.copy(light).applyQuaternion(body.getWorldQuaternion(orientation).invert()).normalize();
  if(atmosphere)atmosphere.material.uniforms.sunDir.value.copy(light);
 }
 function update(date,light,viewer,seasonDate=date){
  orientBody(body,key,date);
  // The orbit exhibit still supplies its original direction. Other exhibits
  // update light after all model transformations in the render-frame hook.
  if(light)setLight(light);
  if(key==='Earth')material.uniforms.day.value=images.seasons.get(seasonDate);
  if(atmosphere){
   const d=exhibit?Math.hypot(viewer.x-anchor.position.x,viewer.z-anchor.position.z)-r:viewer.distanceTo(anchor.getWorldPosition(V()))-r;
   const a=exhibit&&r<.31&&anchor.parent?.parent?.name?.startsWith("Hörstation")?1:THREE.MathUtils.smoothstep(d,1.05,2.45);
   atmosphere.material.uniforms.alpha.value=a;atmosphere.visible=a>.01;
  }
 }
 return {key,anchor,body,mesh,r,ring,atmosphere,update,setLight};
}
// Main asteroid belt: very sparse, independently moving rocky bodies.
// Visually enlarged so pupils can see the objects, with Kepler-period ordering.
export function buildAsteroidBelt(parent,{scaleFactor=1,count=220}={}){
 let seed=3715901;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:.04,flatShading:true});
 const groups=[],dummy=new THREE.Object3D(),color=new THREE.Color(),origin=Date.UTC(2000,0,1,12);
 for(let k=0;k<4;k++){
  const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;
  for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),a=1+.17*Math.sin(6*x+7*y+5*z+k)+.09*Math.cos(x*13-z*9+k);p.setXYZ(j,x*a,y*a*(.72+.08*k),z*a);}
  g.computeVertexNormals();const m=new THREE.InstancedMesh(g,material,count),items=[];
  for(let j=0;j<count;j++){
   const u=.07+.86*rand(),r=THREE.MathUtils.lerp(...BELT_RADII,u)*scaleFactor,a=rand()*TAU,au=2.1+1.18*u;
   const scale=(.006+.017*rand()**2)*scaleFactor,inc=0;
   items.push({r,u,a,period:365.256*au**1.5,scale,inc,tilt:rand()*TAU,speed:(rand()-.5)*.4});
   color.set([0x6d665d,0x9a8c79,0xb7a59a,0x655c54,0x7f8283][Math.floor(rand()*5)]);
   m.setColorAt(j,color);
  }
  m.name='Asteroidengürtel · Felsbrocken';m.frustumCulled=false;m.raycast=()=>{};m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);parent.add(m);groups.push({m,items});
 }
 return {setRadii(radii){
  for(const {items} of groups)for(const q of items)q.r=THREE.MathUtils.lerp(...radii,q.u)*scaleFactor;
 },update(date,spinDate){
  const days=(+date-origin)/DAY,spin=(+spinDate-origin)/DAY;
  for(const {m,items} of groups){
   for(let j=0;j<items.length;j++){const q=items[j],a=q.a+TAU*(days%q.period)/q.period;
    dummy.position.set(Math.cos(a)*q.r,0,-Math.sin(a)*q.r);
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

export function buildLevel(engine,{loadMoonModels=startModelLoading}={}){
 const {root,restore}=room(engine,HALF_DEPTH,90,{halfX:HALF});
 engine.interactionReach=2.4;engine.walkSpeed=5.2;engine.camera.position.set(-16.4,1.7,EARTH_DESK.z);engine.yaw=Math.PI/2;engine.pitch=.06;engine.applyView();
 // One wall for the full-scale Earth-day experiment, opposite wall for the
 // listening desks; a rear wall behind the suspended planets. Preserve the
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
 const mission=createSolarMission(),now=new Date(),state={date:now,spinDate:now,running:true,speed:REAL_SPEED,orbitMode:'scale'};
 let orbitClock=+now,spinClock=+now,moonClock=+now;
 const earthTextures=createEarthTextures({renderer:engine.renderer,initialDate:now,preload:true});
 const images=Object.fromEntries(PLANETS.map(key=>{
  const info=PLANET_INFO[key];return [key,{day:key==='Earth'?earthTextures.get(now):texture(info.texture),...(key==='Earth'?{seasons:earthTextures,cloud:earthTextures.clouds()}:{}),...(key==='Venus'?{atmosphere:texture(info.atmosphere)}:{}),...(info.ring?{ring:texture(info.ring)}:{})}];
 }));
 const moonTex=texture('./assets/level1/lroc_color_poles_2k.webp'),moonModels=[];
 // Original photographic maps are distinct from the terrestrial Moon map.
 // Load each once; the magnified exhibit uses the very same material.
 const giantMoonSpecs={
  Jupiter:[['Io','io',3643.2],['Europa','europa',3121.6],['Ganymed','ganymed',5268.2],['Kallisto','kallisto',4820.6]],
  Saturn:[['Mimas','mimas',396.4],['Enceladus','enceladus',504.2],['Tethys','tethys',1062.2],['Dione','dione',1122.8],['Rhea','rhea',1527.6],['Titan','titan',5149.5],['Iapetus','iapetus',1468.6]],
  Neptune:[['Triton','triton',2706.8]]
 };
 const giantMoonTextures=Object.fromEntries(Object.values(giantMoonSpecs).flat().map(([,id])=>[id,texture('./assets/level3/moons/'+id+'.webp')]));
 const sunTex=texture('./assets/level3-sun.jpg'),row=new THREE.Group();row.name='Massstäbliche Planetengrössen';root.add(row);
 const planets=PLANETS.map((key,i)=>{
  const b=buildPlanet(row,key,RADII[key]*SIZE_SCALE,images[key],{exhibit:true});
  orientBody(b.body,key,now);b.body.updateMatrixWorld(true);
  // All large planet bodies remain above the head, not at common centre height.
  const local=new THREE.Box3().setFromObject(b.mesh,true);
  b.anchor.position.set(LINE_X[i],ROW_LOWER_EDGE-local.min.y,ROW_Z);return b;
 });
 // Toggle the true 51.75-m-diameter Sun, outside the west wall, while
 // every planet remains at its existing common scale and position.
 const rowSun=sphere(ROW_SUN_DEFAULT_RADIUS,new THREE.MeshBasicMaterial({map:sunTex,toneMapped:false}));
 rowSun.name='Sonne · Grössenvergleich';row.add(rowSun);
 const sunState=createSunPreview();
 const compareGroup=new THREE.Group();compareGroup.name='Planeten · Sonnenrand im selben Massstab';row.add(compareGroup);compareGroup.visible=false;
 const comparePlanets=PLANETS.map(key=>buildPlanet(compareGroup,key,RADII[key]*SIZE_SCALE,images[key],{exhibit:true}));
 // Always derive the direction from the centre of the actual visible Sun and
 // the current centre of each model. World space includes every parent
 // rotation/translation (especially the desk's -90° yaw and Saturn's tilt).
 const rowSunWorld=V(),deskSunWorld=V(),exhibitDirection=V();
 function towardSun(object,sunCenter,target=exhibitDirection){
  object.getWorldPosition(target);return target.subVectors(sunCenter,target).normalize();
 }
 function syncRowLighting(){
  rowSun.getWorldPosition(rowSunWorld);
  for(const p of planets)p.setLight(towardSun(p.anchor,rowSunWorld));
  if(compareGroup.visible)for(const p of comparePlanets)p.setLight(towardSun(p.anchor,rowSunWorld));
 }

 // Put the comparison objects outside the actual apparent solar limb. The
 // tangent plane is kept centre-facing and the planets retain their real scale.
 function layoutSunComparison(date){
  if(!sunState.expanded)return;
  const camera=engine.camera.position,center=rowSun.position,view=camera.clone().sub(center),distance=view.length();
  if(distance<=ROW_SUN_TRUE_RADIUS+.25)return;
  view.normalize();const right=V().crossVectors(V(0,1,0),view).normalize();
  if(right.lengthSq()<.01)right.set(1,0,0);const up=V().crossVectors(view,right).normalize();
  const R=ROW_SUN_TRUE_RADIUS,limbCenter=center.clone().addScaledVector(view,R*R/distance),limbRadius=R*Math.sqrt(1-(R/distance)**2),tangentCos=limbRadius/R;
  const extents=comparePlanets.map(p=>p.r*shapeFactors(p.key)[0]*(p.key==='Saturn'?2.32:1.02));
  let arc=.08; // upper, unobstructed solar limb above the side wall
  comparePlanets.forEach((p,i)=>{
   const extent=extents[i],angleStep=Math.asin(Math.min(.92,(extent+.28)/limbRadius));
   arc+=angleStep;
   p.anchor.position.copy(limbCenter).addScaledVector(right,Math.cos(arc)*(limbRadius+(extent+.48)/Math.max(.12,tangentCos))).addScaledVector(up,Math.sin(arc)*(limbRadius+(extent+.48)/Math.max(.12,tangentCos)));
   p.update(date,null,camera,new Date());arc+=angleStep+.035;
  });
 }
 const sunHint=tableQuestionButton(engine,row,{x:ROW_SUN_DEFAULT_POSITION[0],y:.035,z:ROW_Z-.82,title:'Sonne im Grössenvergleich',icon:'!',hoverHint:'Grössenvergleich anzeigen',action:()=>engine.showInteractionNotice('Klicke auf die Sonne: Für 20 Sekunden erscheinen alle acht Planeten am Sonnenrand im gleichen Grössenmassstab. Erneut klicken zum Verkleinern.')});

 function syncRowSun(){
  const large=sunState.expanded;
  rowSun.scale.setScalar(large?ROW_SUN_TRUE_RADIUS/ROW_SUN_DEFAULT_RADIUS:1);
  rowSun.position.set(...(large?ROW_SUN_TRUE_POSITION:ROW_SUN_DEFAULT_POSITION));rowSun.position.y+=ROW_LOWER_EDGE-ROW_Y;
  engine.objects.get(rowSun).hoverHint=large?'Sonne · erneut klicken zum Verkleinern':'Sonne · 20 Sekunden im Planetenmassstab';
  rowSun.updateMatrixWorld(true);compareGroup.visible=large;if(large)layoutSunComparison(new Date());syncRowLighting();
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
 // No gallery, stairs, podium, or gallery collision geometry. The player can fly around all bodies.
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

 // Independent orbital exhibit, switchable between true relative orbital distances
 // and the earlier compressed movement view with enlarged models.
 // Floor tracks project the real ellipses into the common, eye-level exhibition plane.
 const orbitGroup=new THREE.Group();orbitGroup.name='Sonnensystem · Umlaufmodell';orbitGroup.position.set(ORBIT_CENTER[0],ORBIT_PLANE_Y,ORBIT_CENTER[2]);orbitGroup.visible=true;root.add(orbitGroup);
 const sun=solarVisual(ORBIT_VIEWS.scale.sunRadius,sunTex);sun.filter(true);orbitGroup.add(sun.root);
 const orbiters=PLANETS.map((key,i)=>{
  const b=buildPlanet(orbitGroup,key,ORBIT_MODEL_RADII[i],images[key]);
  const track=line([],0x8ba1b3,.76),marker=new THREE.Mesh(new THREE.RingGeometry(.075,.14,24),new THREE.MeshBasicMaterial({color:0xc0e1e9,side:THREE.DoubleSide,toneMapped:false}));marker.rotation.x=-Math.PI/2;
  const connector=line([V(),V()],0x9fb7c7,.42);orbitGroup.add(track,marker,connector);return {...b,track,marker,connector,scale:ORBIT_RADII[i]/AXES[key]};
 });
 const moonOrbits=buildMoonOrbitSystems(orbitGroup,orbiters,{earthMoon:moonTex,...giantMoonTextures});
 const asteroidBelt=buildAsteroidBelt(orbitGroup);
 const orbitControl=makeDesk(engine,root,6.7,-HALF_DEPTH+1.05,0,3.6,1.35),screen=angledScreen(orbitControl,3.36,1.59,1.39,-.12);
 screen.rotation.x=-Math.PI/4;
 const header=display(screen,0,.62,3.19,.22,['Umlaufmodell bis Neptun','Asteroidengürtel · gemeinsame Bahnebene auf Augenhöhe']);
 const dateDisplay=display(screen,0,.105,3.19,.19,'');
 const buttonGroup=new THREE.Group();screen.add(buttonGroup);buttonGroup.visible=true;
 const speeds=[REAL_SPEED,1/24,1,10,100,365,3650],speedNames=['Echtgeschwindigkeit','1 h/s','1 T/s','10 T/s','100 T/s','365 T/s','3650 T/s'],speedButtons=[];
 const compactButton=(x,y,label,fn,w,h)=>{const b=button(engine,buttonGroup,x,y,label,fn,{w,h});b.mesh.parent.position.z=.035;return b;};
 const modeButtons=[
  compactButton(-.80,.37,'Massstäbliche Umlaufbahnen',()=>setOrbitMode('scale'),1.53,.23),
  compactButton(.80,.37,'Bewegungsansicht',()=>setOrbitMode('motion'),1.53,.23)
 ];
 function setOrbitMode(mode){
  if(!Object.hasOwn(ORBIT_VIEWS,mode)||mode===state.orbitMode)return;
  const view=ORBIT_VIEWS[mode];state.orbitMode=mode;
  header.refresh(mode==='motion'?['Umlaufmodell bis Neptun','Mondbahnneigungen berücksichtigt · Zeitlupe bei hohem Tempo']:['Umlaufmodell bis Neptun','Asteroidengürtel · gemeinsame Bahnebene auf Augenhöhe']);
  orbiters.forEach((o,i)=>{
   o.scale=view.radii[i]/AXES[o.key];
   o.anchor.scale.setScalar(view.models[i]/o.r);
  });
  sun.root.scale.setScalar(view.sunRadius/ORBIT_VIEWS.scale.sunRadius);
  asteroidBelt.setRadii(view.belt);
  // Force the orbit curves, markers and models to update immediately. Do not
  // reset either clock, the date, the playback speed or the angular phases.
  lastOrbit=NaN;refresh(false);
 }
 speeds.forEach((n,i)=>speedButtons.push(compactButton(i===0?.94:-1.03+((i-1)%3)*1.03,i===0?-.135:i<=3?-.395:-.635,speedNames[i],()=>{state.speed=n;state.running=true;refresh(false);},i===0?1.34:.96,.20)));
 // Date actions remain available at every time scale, with no stop button.
 const dateButton=compactButton(-1.12,-.135,'Heute',()=>{state.date=new Date();state.spinDate=state.date;refresh(true);},.78,.19);
 const chooseDate=compactButton(-.28,-.135,'Datum',()=>historicalDateDialog(engine,state,refresh),.78,.19);
 let lastOrbit=NaN;
 function layoutOrbit(force=false){
  const date=state.date,redo=force||!Number.isFinite(lastOrbit)||Math.abs(+date-lastOrbit)>DAY*90;
  for(const o of orbiters){
   const p=longPlanetPosition(o.key,date);o.anchor.position.set(p.x*o.scale,0,-p.y*o.scale);
   const projected=V(o.anchor.position.x,-ORBIT_PLANE_Y+.018,o.anchor.position.z);o.marker.position.copy(projected);
   const pos=o.connector.geometry.attributes.position;pos.setXYZ(0,projected.x,projected.y,projected.z);pos.setXYZ(1,o.anchor.position.x,o.anchor.position.y,o.anchor.position.z);pos.needsUpdate=true;o.connector.geometry.computeBoundingSphere();
   if(redo){const pts=[];for(let j=0;j<=192;j++){const pp=longPlanetPosition(o.key,date,TAU*j/192);pts.push(V(pp.x*o.scale,-ORBIT_PLANE_Y+.012,-pp.y*o.scale));}o.track.geometry.dispose();o.track.geometry=new THREE.BufferGeometry().setFromPoints(pts);}
   o.update(state.spinDate,o.anchor.position.clone().negate().normalize(),engine.camera.position,date);
  }
  moonOrbits.update(moonClock,state.orbitMode==='motion');
  asteroidBelt.update(date,state.spinDate);orientBody(sun.surface,'Sun',state.spinDate);if(redo)lastOrbit=+date;
 }
 function refresh(force=false){
  if(force){orbitClock=+state.date;spinClock=+state.spinDate;moonClock=+state.date;}
  layoutOrbit(force);dateDisplay.refresh(historicalText(state.date));
  speedButtons.forEach((b,i)=>b.refresh(speedNames[i],state.speed===speeds[i]?'#1c493c':'#101e28'));
  modeButtons.forEach((b,i)=>b.refresh(i===0?'Massstäbliche Umlaufbahnen':'Bewegungsansicht',state.orbitMode===(i===0?'scale':'motion')?'#1c493c':'#101e28'));
 }
 // Nine listening desks together in solar order, plus the original Earth-day wall.
 const audio=createPlanetAudio(),earthSequence=createEarthDaySequence();let pulse=0;
 const earthDemo=buildEarthDayModel(root,{...images.Earth,day:earthTextures.get(new Date(2004,2,21,12))},SIDEREAL_TRACK);
 function earthStart(){moonInfo.close();audio.pause();earthDemo.start();earthSequence.start();}
 engine.register(earthDemo.earth,{interactive:true,solid:false,hoverHint:'Erdtag · Start am 21. März (Tagundnachtgleiche)',onClick:earthStart});
 function wallName(key,x,z,yaw,y=2.10){
  const label=panel(1.36,.35,QUIZZES[key].name);label.refresh(QUIZZES[key].name,'#26343e','#e9f3f7');label.mesh.position.set(x,y,z);label.mesh.rotation.y=yaw;label.mesh.visible=mission.named;root.add(label.mesh);return label.mesh;
 }
 // A real round push-button, glowing blue until its quiz is solved.
 function questionButton(parent,key,i,{x=.58,y=.805,z=.19}={}){
  return tableQuestionButton(engine,parent,{x,y,z,title:QUIZZES[key].name,hoverHint:'Hörquiz öffnen',action(question){
   const q=QUIZZES[key];engine.requestQuiz({title:q.name,description:'Hast du gut zugehört?',items:shuffledOptions(q.items),source:question,completed:mission.quizzes[i]?{ok:true,message:q.fact}:null,check:answers=>{
    if(!mission.quiz(i,answers,q.items))return {ok:false,message:'Noch nicht richtig. Höre den Steckbrief nochmals.'};
    updateTask();return {ok:true,message:q.fact};
   }});
  }});
 }
 // Independent Earth–Moon distance demonstration in the opposite front corner.
 // The listening globe at the Earth quiz desk remains separate.
 let activeMoon=null;
 const moonInfo=createMoonInfo(engine,{onClose(){activeMoon=null;}});
 const distanceDesk=makeDesk(engine,root,DISTANCE_DESK.x,DISTANCE_DESK.z,DISTANCE_DESK.yaw,DISTANCE_TABLE_LENGTH,DISTANCE_TABLE_DEPTH);
 distanceDesk.name='Erde–Mond · Schätzaufgabe';
 const distanceMoonDesk=distanceDesk;
 const distanceEarth=buildPlanet(distanceDesk,'Earth',EARTH_MOON_DIAMETER/2,images.Earth,{exhibit:true});
 const distanceTask=buildEarthMoonEstimate(engine,distanceDesk,{earth:distanceEarth,moonTexture:moonTex,length:DISTANCE_TABLE_LENGTH,depth:DISTANCE_TABLE_DEPTH,
  earthRadius:EARTH_MOON_DIAMETER/2,moonRadius:EARTH_MOON_MOON_DIAMETER/2,distance:EARTH_MOON_DISTANCE,onCheck:updateTask});
 const distanceMoon=distanceTask.moon;
 const distanceMoonMap=distanceMoon.material.map;distanceMoon.material.dispose();distanceMoon.material=bodyMaterial(distanceMoonMap);
 const distanceTitle=panel(2.7,.33,'Erde–Mond · Abstand schätzen');distanceTitle.mesh.position.set(-HALF+.09,2.05,DISTANCE_DESK.z);distanceTitle.mesh.rotation.y=Math.PI/2;root.add(distanceTitle.mesh);
 function addEarthDayButton(desk){
   const control=new THREE.Group();control.name='Erdtag starten';control.position.set(-.43,1.28,.04);control.rotation.x=Math.PI/2;desk.add(control);
   const rim=new THREE.Mesh(new THREE.CylinderGeometry(.105,.115,.036,40),mat(0x314953,{metalness:.75,roughness:.32}));control.add(rim);
   const face=new THREE.Mesh(new THREE.CylinderGeometry(.087,.087,.018,40),mat(0x236b9a,{emissive:0x143f61,emissiveIntensity:.5,roughness:.34}));face.position.y=.025;control.add(face);
   const tri=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-.030,.036,-.038,-.030,.036,.038,.046,.036,0],3));tri.computeVertexNormals();control.add(new THREE.Mesh(tri,new THREE.MeshBasicMaterial({color:0xe6f5ff,side:THREE.DoubleSide,toneMapped:false})));
   const label=panel(.57,.12,'Erdtag starten');label.mesh.position.set(-.43,1.56,.045);desk.add(label.mesh);
   engine.register(control,{interactive:true,solid:false,hoverHint:'Erdtag-Animation starten',onClick:earthStart});return control;
 }
 const siderealDesk=new THREE.Group();siderealDesk.position.set(SIDEREAL_DESK.x,0,SIDEREAL_DESK.z);siderealDesk.rotation.y=SIDEREAL_DESK.yaw;root.add(siderealDesk);
 siderealDesk.name='Siderischer Tag · Wandbedienung';
 const siderealTitle=panel(1.96,.33,['Siderischer Tag und Sonnentag','Vergleiche Erdrotation und Umlaufbahn']);
 siderealTitle.mesh.position.set(0,1.96,.035);siderealDesk.add(siderealTitle.mesh);
 const earthDayButton=addEarthDayButton(siderealDesk);
 let siderealSolved=false;
 const siderealItems=[
  {type:'choice',prompt:'Wie lange dauert eine Drehung der Erde relativ zu den fernen Sternen?',options:[{id:'a',label:'23 h 56 min'},{id:'b',label:'24 h'},{id:'c',label:'24 h 4 min'}],answer:'a'},
  {type:'choice',prompt:'Warum dauert ein Sonnentag etwas länger?',options:[{id:'a',label:'Die Erde bewegt sich auf ihrer Bahn weiter.'},{id:'b',label:'Die Erdachse ändert ihre Neigung jeden Tag.'},{id:'c',label:'Die Sonne dreht sich in die entgegengesetzte Richtung.'}],answer:'a'},
  {type:'choice',prompt:'Was zeigt die rote Linie an der Erdoberfläche im Versuch?',options:[{id:'a',label:'Eine feste Richtung, die sich mit der Erde dreht.'},{id:'b',label:'Die Bewegungsrichtung der Erde auf ihrer Umlaufbahn.'},{id:'c',label:'Die Richtung der Erdachse.'}],answer:'a'}
 ];
 const siderealQuiz=tableQuestionButton(engine,siderealDesk,{x:.42,y:1.28,z:.04,title:'Siderischer Tag',action:(source,mark)=>engine.requestQuiz({title:'Siderischer Tag und Sonnentag',source,items:shuffledOptions(siderealItems),check:answers=>{const ok=siderealItems.every((q,i)=>String(answers?.[i]?.id??answers?.[i])===q.answer);if(ok){siderealSolved=true;mark();}return {ok,message:ok?'Richtig: Der Sonnentag dauert länger als eine Drehung relativ zu den Sternen.':'Beobachte den roten Zeiger beim Versuch nochmals.'};}})});
 siderealQuiz.question.rotation.x=Math.PI/2;
 const ROCKY=new Set(['Mercury','Venus','Earth','Mars']),moonDisplays=[];
 const quizTables=STATION_KEYS.map((key,i)=>{
  const loc=QUIZ_DESKS.find(q=>q.key===key),saturn=key==='Saturn',jupiter=key==='Jupiter';
  // Saturn's full ring system needs a deeper worktop, not a smaller,
  // incorrectly scaled planet. Keep all station centre lines in order.
  const desk=makeDesk(engine,root,saturn?HALF-1.43:jupiter?HALF-1.10:loc.x,loc.z,loc.yaw,saturn?3.45:jupiter?3.00:2.55,saturn?2.55:jupiter?1.70:1.15);
  desk.name='Hörstation '+QUIZZES[key].name;const wallLabel=wallName(key,HALF-.13,loc.z,loc.yaw);
  const globeRoot=new THREE.Group();globeRoot.name=QUIZZES[key].name+' · Hörtext';desk.add(globeRoot);
  const radius=deskPlanetRadius(key);let globe;
  if(key==='Sun'){globe=sphere(radius,new THREE.MeshBasicMaterial({map:sunTex,toneMapped:false}));globeRoot.add(globe);}
  else{globe=buildPlanet(globeRoot,key,radius,images[key],{exhibit:true});orientBody(globe.body,key,now);}
  const modelX=saturn?-.60:jupiter?-.74:(key==='Earth'||key==='Mars')?-.69:-.55,modelZ=saturn?-.12:jupiter?-.14:key==='Sun'?0:-.08;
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
  const preview={baseY:globeRoot.position.y,scale:1,angle:0,target:ROCKY.has(key)?Math.max(1,.48/radius):1};
  engine.register(globeRoot,{interactive:true,solid:false,hoverHint:ROCKY.has(key)?'Hörtext und Grossansicht':'Hörtext abspielen / pausieren',onClick(){moonInfo.close();earthSequence.cancel();audio.toggle(key,QUIZZES[key].name);}});
  // Earth/Moon use a true mutual diameter scale; the tiny Martian moons
  // are enlarged together for inspection, explicitly marked on the worktop.
  function moonStand(name,x,z,diameter,file,map=moonTex){
   const stand=new THREE.Group();stand.name=name;stand.position.set(x,0,z);desk.add(stand);
   const r=diameter/2,foot=new THREE.Mesh(new THREE.CylinderGeometry(.048,.057,.018,24),supportMat);
   foot.position.y=.814;stand.add(foot);
   const height=.085,stem=new THREE.Mesh(new THREE.CylinderGeometry(.008,.012,height,18),supportMat);
   stem.position.y=.823+height/2;stand.add(stem);
   const pivot=new THREE.Group();pivot.name=name+' · Grossansicht';stand.add(pivot);
   const label=panel(key==='Earth'?.26:.27,.095,name);label.mesh.rotation.x=-Math.PI/2;label.mesh.position.set(0,.808,.15);stand.add(label.mesh);
   label.refresh(name,'#eef4f6','#26343e');
   const item={name,pivot,stand,baseY:.823+height+r,r,scale:1,angle:0,target:.35/r,loaded:!file,lightState:moonLightState()};
   pivot.position.y=item.baseY;moonDisplays.push(item);
   // Moon models remain permanently clickable after their preview is closed.
   const inspect=()=>{
    if(!item.loaded||engine.dialogOpen)return;
    if(moonInfo.active===item){moonInfo.close();return;}
    earthSequence.cancel();audio.pause();if(moonInfo.open(item))activeMoon=item;
   };
   engine.register(pivot,{interactive:true,solid:false,hoverHint:name+' · Anklicken: Grossansicht / zurück',onClick:inspect});
   // Even tiny moons can be selected precisely via their flat name cards.
   engine.register(label.mesh,{interactive:true,solid:false,hoverHint:name+' · Anklicken: Grossansicht / zurück',onClick:inspect});
   if(!file)pivot.add(sphere(r,bodyMaterial(map,{key:name,state:item.lightState})));
   else moonModels.push({meta:{name,file,size:diameter,miniature:true,lifeSize:true},pivot,loaded:false,status:{refresh(message,error){if(error)label.refresh(name+' · fehlt','#ffd9d9','#572b29');}},onModelLoaded(){
     const holder=pivot.children[0];if(holder){pivot.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(holder,true);const center=bounds.getCenter(V());pivot.worldToLocal(center);holder.position.sub(center);item.baseY=.823+height+bounds.getSize(V()).y/2;pivot.position.y=item.baseY;
      applyMoonModel(holder,item.lightState);holder.traverse(o=>{if(o.isMesh)o.raycast=THREE.Mesh.prototype.raycast;});}
     item.loaded=true;moonOrbits.useMarsModel(name,pivot.children[0]);
   }});
  }
  if(key==='Earth')moonStand('Mond',.18,-.25,.30*3474.8/12742);
  if(key==='Mars'){
   moonStand('Phobos',.10,-.25,.105,'./assets/mars/24878_Phobos_1_1000.glb');
   moonStand('Deimos',.48,-.25,.058,'./assets/mars/24879_Deimos_1_1000.glb');
   const scale=panel(.65,.08,'Marsmonde vergrössert');scale.mesh.rotation.x=-Math.PI/2;scale.mesh.position.set(.28,.809,-.44);desk.add(scale.mesh);
  }
  if(giantMoonSpecs[key]){
   // Common scale for the largest moons, with a minimum display size for
   // the small icy satellites. Deliberately separate from the planet scale.
   const positions=saturn?[[.56,-.69],[.88,-.69],[1.20,-.69],[1.52,-.69],[.78,.25],[.20,.43],[1.39,.25]]:key==='Neptune'?[[.40,-.25]]:[[.15,-.16],[.53,-.16],[.91,-.16],[1.29,-.16]];
   giantMoonSpecs[key].forEach(([name,id,km],j)=>moonStand(name,...positions[j],Math.max(.095,.30*km/5268.2),null,giantMoonTextures[id]));
   const note=panel(saturn?1.02:key==='Neptune'?.77:1.15,.105,key==='Neptune'?'Mond vergrössert':'Monde vergrössert');note.mesh.rotation.x=-Math.PI/2;note.mesh.position.set(saturn?1.05:key==='Neptune'?.25:.39,.809,saturn?.79:key==='Neptune'?.44:.58);desk.add(note.mesh);
   note.refresh(key==='Neptune'?'Mond vergrössert':'Monde vergrössert','#eef4f6','#26343e');
  }
  return {key,desk,wallLabel,globe,globeRoot,preview,...questionButton(desk,key,i,saturn?{x:1.47,z:1.03}:jupiter?{x:1.30,z:.66}:undefined)};
 });
 const deskSun=quizTables.find(q=>q.key==='Sun').globe;
 function syncDeskLighting(){
  deskSun.getWorldPosition(deskSunWorld);
  for(const q of quizTables)if(q.key!=='Sun')q.globe.setLight(towardSun(q.globe.anchor,deskSunWorld));
  for(const m of moonDisplays)towardSun(m.pivot,deskSunWorld,m.lightState.sunDir.value);
  // The draggable distance experiment uses the same table Sun, including
  // while the Moon is carried or is snapped to a new place on the tape.
  distanceEarth.setLight(towardSun(distanceEarth.anchor,deskSunWorld));
  towardSun(distanceMoon,deskSunWorld,distanceMoon.material.uniforms.sunDir.value);
 }
 const moonLoading=loadMoonModels(moonModels,{concurrency:1,decoderWorkers:1});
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
 const fall=buildDropChambers(engine,root,{...FALL_STATION,lockedMessage:'Ordne die acht Namensschilder zu, löse die neun Hörquiz und prüfe deine Erde-Mond-Schätzung.',onComplete:()=>engine.completeLevel()});
 const flightBodies=[...planets,...orbiters,distanceEarth,...quizTables.filter(q=>q.key!=='Sun').map(q=>q.globe)];
 const collision=createFlightCollision({engine,planets:flightBodies,sunObjects:[rowSun,sun.surface,quizTables.find(q=>q.key==='Sun').globe],extraBodies:()=>{
  const entries=engine.held===distanceTask.carrier?[]:[{center:distanceMoon.getWorldPosition(V()),r:EARTH_MOON_MOON_DIAMETER/2}];
  if(compareGroup.visible)for(const p of comparePlanets)entries.push({center:p.anchor.getWorldPosition(V()),r:p.r*shapeFactors(p.key)[0]});
  for(const m of moonDisplays)if(m.loaded)entries.push({center:m.pivot.getWorldPosition(V()),r:m.r*m.scale});
  entries.push(...moonOrbits.collisionBodies());
  return entries;
 }});
 const jetpack=installJetpack(engine,root,collision,{halfX:HALF,halfZ:HALF_DEPTH,dock:REAR_JETPACK_DOCK});
 const levelReady=()=>mission.ready&&distanceTask.state.checked;
 function updateTask(){if(levelReady())fall.enable();}
 function reveal(){
  for(const plate of plates){const o=engine.objects.get(plate);o.draggable=false;o.hoverHint='';o.solid=false;engine.solids.delete(plate);}
  for(const q of quizTables){q.wallLabel.visible=true;engine.objects.get(q.globeRoot).hoverHint=QUIZZES[q.key].name+' · '+(ROCKY.has(q.key)?'Hörtext und Grossansicht':'Hörtext abspielen / pausieren');}
  engine.audio.play('confirm');updateTask();
 }
 engine.setTaskProvider(p=>{
  if(jetpack.mode!=='docked')return jetpack.mode==='returning'?'Jetpack · Rückkehr zur Ablage.':'Jetpack · Erkunden der Planeten · F: zurück zur Ablage';
  if(audio.message&&!earthSequence.active)return audio.message;
  if(Math.hypot(p.x-orbitControl.position.x,p.z-orbitControl.position.z)<2.3&&!mission.ready)return "Umlaufmodell: Wähle massstäbliche Umlaufbahnen oder Bewegungsansicht. Datum und Geschwindigkeit sind frei einstellbar. Die Mondbahnneigungen sind berücksichtigt, die Abstände schematisch. Bei hohem Tempo laufen die Monde in Zeitlupe.";
  const trackLocal=earthDemo.group.worldToLocal(V(p.x,p.y,p.z));
  if((trackLocal.x>-.6&&trackLocal.x<3.2&&trackLocal.z>-2.3&&trackLocal.z<MODEL_ORBIT_LENGTH+2)||Math.hypot(p.x-SIDEREAL_DESK.x,p.z-SIDEREAL_DESK.z)<2.6){
   if(earthSequence.error)return earthSequence.error;
   if(earthSequence.active)return earthDemo.info;
   if(!siderealSolved)return 'Siderischer Tag: Starte den Erdtag-Versuch und löse das Quiz an der Wand.';
  }
  const distanceLocal=distanceDesk.worldToLocal(V(p.x,p.y,p.z));
  if(Math.abs(distanceLocal.z)<2.5&&Math.abs(distanceLocal.x)<DISTANCE_TABLE_LENGTH/2+1.2&&!distanceTask.state.checked)return distanceTask.state.placed?'Erde–Mond: Drücke ✓, um deine Schätzung zu prüfen.':'Erde–Mond: Nimm den Mond per Linksklick auf und setze ihn am Messband ab. Schätze den Abstand von Mitte zu Mitte.';
  const tasks=[{x:0,z:ROW_Z,done:()=>mission.named,text:()=>`Lege die acht Namensschilder unter die passenden Planeten · ${mission.placed}/8`},
   {x:distanceDesk.position.x,z:distanceDesk.position.z,done:()=>distanceTask.state.checked,text:()=>distanceTask.state.placed?'Erde–Mond: Drücke ✓, um deine Schätzung zu prüfen.':'Erde–Mond: Schätze den Abstand am Messband.'},
   ...quizTables.map((q,i)=>({x:q.desk.position.x,z:q.desk.position.z,done:()=>mission.quizzes[i],text:!mission.named?'Hörstation: Beschrifte zuerst die grossen Planeten, damit die Stationsnamen erscheinen.':q.key==='Earth'?'Erde: Klicke den Globus für Hörtext und Grossansicht, danach das Fragezeichen. Der Erdtag-Versuch befindet sich hinten links.':`${QUIZZES[q.key].name}: Klicke den Globus für den Hörtext und danach auf das blaue Fragezeichen.`}))];
  return nearestTask(p,tasks,fall.state.air?'Schalte die Vakuumpumpe ein und wiederhole den Fallversuch.':'Führe zum Schluss den Fallversuch mit Luft und im Vakuum durch.');
 });
 let exhibitTime=+now,clock=0;
 function updatePreviews(dt){
  for(const q of quizTables){
   const p=q.preview,active=ROCKY.has(q.key)&&audio.key===q.key&&audio.playing;
   p.scale=THREE.MathUtils.damp(p.scale,active?p.target:1,8,dt);
   if(!active&&Math.abs(p.scale-1)<.002)p.scale=1;
   q.globeRoot.scale.setScalar(p.scale);q.globeRoot.position.y=p.baseY+deskPlanetRadius(q.key)*(p.scale-1);
   if(active)p.angle=(p.angle+dt*.35)%TAU;
  }
  for(const m of moonDisplays){
   const active=m===activeMoon&&m.loaded;m.scale=THREE.MathUtils.damp(m.scale,active?m.target:1,8,dt);
   if(!active&&Math.abs(m.scale-1)<.002)m.scale=1;
   m.pivot.scale.setScalar(m.scale);m.pivot.position.y=m.baseY+m.r*(m.scale-1);m.pivot.position.z=.18*THREE.MathUtils.clamp((m.scale-1)/(m.target-1),0,1);m.angle=(m.angle+dt*(active?.43:.085))%TAU;m.pivot.rotation.y=m.angle;
  }
 }
 // Always advance preview rotation and audio synchronization even while a quiz
 // dialogue is open. Audio pause/end and level transition restore the model.
 engine.surfaceFrame=dt=>{
  previousSurfaceFrame?.(dt);sunPreview.update();
  if(engine.state==='playing')earthDemo.update(earthSequence.update(dt));else if(earthSequence.active)earthSequence.cancel();
  if(moonInfo.active&&(engine.dialogOpen||engine.state!=='playing'))moonInfo.close();
  updatePreviews(dt);jetpack.update(dt);
  if(engine.dialogOpen){for(const q of quizTables)if(ROCKY.has(q.key)&&audio.key===q.key&&audio.playing){q.globe.body.rotateY(dt*.35);}}
  syncRowLighting();syncDeskLighting();
 };
 function update(dt){
  fall.update(dt);exhibitTime+=dt*900000;pulse+=dt;
  const exDate=new Date(exhibitTime);
  for(const p of planets)p.update(exDate,null,engine.camera.position,new Date());
  orientBody(rowSun,'Sun',exDate);layoutSunComparison(exDate);sunHint.update(pulse);siderealQuiz.update(pulse,siderealSolved);distanceEarth.update(exDate,null,engine.camera.position,new Date());distanceTask.update(dt);
  for(const [i,q] of quizTables.entries()){
   if(q.key==='Sun')orientBody(q.globe,'Sun',exDate);else {q.globe?.update(exDate,null,engine.camera.position,new Date());if(ROCKY.has(q.key))q.globe.body.rotateY(q.preview.angle);}
   const solved=mission.quizzes[i],value=solved?1:.62+.38*Math.sin(pulse*3.5);q.markMat.color.setHex(solved?0x4de88a:0x55b7ff).multiplyScalar(value);q.halo.color.setHex(solved?0x38e987:0x3e9fff);q.halo.intensity=solved?.18:.24*value;q.capMat.emissive.setHex(solved?0x38e987:0x3e9fff);q.capMat.emissiveIntensity=solved?.55:.6*value;
  }
  if(state.running){moonClock=advanceMoonClock(moonClock,dt,state.speed);orbitClock=Math.min(SOLAR_MAX,orbitClock+dt*state.speed*DAY);spinClock=Math.min(SOLAR_MAX,spinClock+dt*spinSpeed(state.speed)*DAY);state.date=new Date(orbitClock);state.spinDate=new Date(spinClock);layoutOrbit();clock+=dt;if(clock>.18){clock=0;dateDisplay.refresh(historicalText(state.date));}}
 }
 refresh(true);updateTask();planets.forEach(p=>p.update(now,null,engine.camera.position));syncRowLighting();syncDeskLighting();engine.setUpdate(update);
  engine.setCleanup(()=>{moonInfo.dispose();jetpack.dispose();moonLoading.stop();distanceTask.dispose();moonTex.dispose();Object.values(giantMoonTextures).forEach(t=>t.dispose());scopePC.dispose();audio.dispose();earthSequence.dispose();earthDemo.dispose();media.dispose();fall.dispose();sunTex.dispose();earthTextures.dispose();Object.entries(images).forEach(([key,o])=>Object.entries(o).forEach(([prop,t])=>{if(t.isTexture&&!(key==='Earth'&&['day','cloud'].includes(prop)))t.dispose();}));restore();});
 return {scopePC,scopeDesk,media,fall,state,mission,planets,plates,slots,quizTables,orbitGroup,orbiters,asteroidBelt,orbitControl,modeButtons,setOrbitMode,siderealDesk,compareGroup,comparePlanets,sunHint,refresh,update,rowSun,sunPreview,earthDemo,earthDayButton,distanceEarth,distanceMoon,distanceDesk,distanceMoonDesk,distanceTask,moonDisplays,moonInfo,moonOrbits,get moonClock(){return moonClock;},jetpack,collision,audio};
}
