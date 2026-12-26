import {THREE} from './engine.js?v=5.25';
import {startModelLoading} from './model-loader.js?v=1.15';
import {ORBITS,angularEarthDiameter} from './orbit-physics.js?v=1.60';
import {createOrbitSky} from './orbit-sky.js?v=1.60';

export const INSTRUCTIONS='Du erreichst die ISS in einer Dragon-Kapsel. Im All fliegst du mit W genau in Blickrichtung, mit A/D und R/F seitlich bzw. auf und ab; S rückwärts. Q/E rollen um deine Längsachse. Untersuche sechs Raumfahrzeuge: ausrichten, bis auf 13 m heranfliegen, anklicken. N führt zum nächsten Ziel, 1–6 wählen direkt. Kehre anschliessend zur Dragon zurück. Alle Informationen stehen im blauen Helm-HUD.';
export const PLACEHOLDER=false;
const dir='./assets/models/orbit/';
export const ORBIT_MODELS=Object.freeze([
 {name:'ISS',file:dir+'iss_stationary.glb',size:109,axis:'x',site:0,position:[0,0,-65]},
 {name:'SpaceX Dragon 2',file:dir+'spacex_-_dragon_2.glb',size:8.1,axis:'z',rotateX:-Math.PI/2,site:0,position:[0,0,15]},
 {name:'Hubble',file:dir+'telescopio_espacial_hubble.glb',size:13.2,axis:'x',site:1,position:[0,0,-35]},
 {name:'James Webb',file:dir+'jwst_james_webb_space_telescope.glb',size:21.2,axis:'z',site:2,position:[0,0,-43]},
 {name:'Satellit',file:dir+'satellite.glb',size:12,axis:'x',site:3,position:[0,0,-30]},
 {name:'Sputnik 1',file:dir+'sputnik_1.glb',size:3.4,axis:'x',site:4,position:[0,0,-9]},
 {name:'Voyager',file:dir+'voyager_space_satellite__draft.glb',size:13.5,axis:'x',site:5,position:[0,0,-32]}
]);
const facts=[
 'ISS · Forschung in Schwerelosigkeit · Umlaufbahn 51,6° gegen den Äquator.',
 'Dragon · transportiert Menschen und Fracht zur ISS.',
 'Hubble · beobachtet Licht aus dem Universum über der dichten Erdatmosphäre.',
 'James Webb · Infrarotteleskop in einer Umlaufbahn um den Sonne-Erde-Lagrangepunkt L2.',
 'Satellit · Solarpaneele liefern Strom; Antennen übertragen Daten. Beispielumlaufbahn.',
 'Sputnik 1 · erster künstlicher Erdsatellit (1957). Historische Rekonstruktion: Sputnik ist nicht mehr im Orbit.',
 'Voyager · Raumsonden zur Erforschung der äusseren Planeten und des interstellaren Raums. Modellansicht, keine aktuelle Telemetrie.'
];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const keys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','KeyR','KeyF','Space','KeyC','ShiftLeft','ShiftRight'];
const smooth=t=>t*t*(3-2*t);
function showHUD(){
 const style=document.createElement('style');style.textContent=`
 body.orbit-mode #taskBanner,body.orbit-mode #crosshair,body.orbit-mode #captureHint,body.orbit-mode #reachHint,body.orbit-mode #rotationHint{display:none!important}
 body.orbit-mode #reset,body.orbit-mode #masterReturn,body.orbit-mode #masterSkip{opacity:.65;}
 #orbitHUD{position:fixed;inset:0;z-index:2;pointer-events:none;color:#91dfff;font:600 clamp(11px,1.25vw,16px)/1.55 system-ui,sans-serif;text-shadow:0 1px 4px #001726,0 0 7px #003e66;letter-spacing:.025em;}
 #orbitHUD>div{position:absolute;max-width:42%;white-space:pre-line}
 #orbitTop{top:3.2%;left:50%;transform:translateX(-50%);text-align:center;max-width:65%!important;font-size:1.1em;}
 #orbitLeft{left:2.6%;top:22%;}#orbitRight{right:2.8%;top:27%;text-align:right;}
 #orbitBottom{bottom:3.4%;left:50%;transform:translateX(-50%);text-align:center;max-width:88%!important;}
 #orbitAim{position:absolute;top:50%;left:50%;width:28px;height:28px;transform:translate(-50%,-50%);border:1px solid #83d7ff;border-radius:50%;box-shadow:0 0 8px #226da3;}
 #orbitAim:before,#orbitAim:after{content:'';position:absolute;background:#91dfff;left:50%;top:50%;transform:translate(-50%,-50%);}
 #orbitAim:before{width:12px;height:1px;}#orbitAim:after{width:1px;height:12px;}
 #orbitTarget{top:calc(50% + 26px);left:50%;transform:translateX(-50%);text-align:center;max-width:55%!important;}
 #orbitMarker{transform:translate(-50%,-50%);font-size:1.15em;white-space:nowrap!important;text-align:center;}
 #orbitMarker:before{content:'◇';display:block;font-size:25px;line-height:1;}
 #orbitHUD .corners{position:absolute;width:40px;height:40px;border:solid #78caff;opacity:.45;}
 `;
 document.head.append(style);document.body.classList.add('orbit-mode');
 const veil=document.createElement('div');veil.style.cssText='position:fixed;inset:0;z-index:2;pointer-events:none;background:#020a13;opacity:0';document.body.append(veil);
 const el=document.createElement('section');el.id='orbitHUD';el.setAttribute('aria-label','Orbitales Helm-HUD');
 el.innerHTML='<div id="orbitTop"></div><div id="orbitLeft"></div><div id="orbitRight"></div><div id="orbitBottom"></div><div id="orbitAim"></div><div id="orbitTarget"></div><div id="orbitMarker"></div>';
 for(const [x,y] of [['left','top'],['right','top'],['left','bottom'],['right','bottom']]){
  const d=document.createElement('i');d.className='corners';Object.assign(d.style,{[x]:'1.4%',[y]:'2%',borderWidth:`${y==='top'?1:0}px ${x==='right'?1:0}px ${y==='bottom'?1:0}px ${x==='left'?1:0}px`});el.append(d);
 }
 document.body.append(el);const get=id=>el.querySelector('#orbit'+id);
 return {veil,top:get('Top'),left:get('Left'),right:get('Right'),bottom:get('Bottom'),aim:get('Aim'),target:get('Target'),marker:get('Marker'),dispose(){el.remove();veil.remove();style.remove();document.body.classList.remove('orbit-mode');}};
}
// Interior training reconstruction: uploaded Dragon exterior is retained; a
// separate pressure cabin is shown from inside because the GLB is a closed hull.
function makeCabin(root){
 const g=new THREE.Group();g.position.set(0,0,15);root.add(g);
 const mat=(c,extra={})=>new THREE.MeshStandardMaterial({color:c,roughness:.48,metalness:.25,...extra});
 const shell=mat(0xd4dde0,{side:THREE.BackSide}),dark=mat(0x222e38),trim=mat(0x657c8a),white=mat(0xe3e9eb);
 // Cylinder axis along flight direction, forward viewing port left open.
 const body=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.60,3.4,64,1,true),shell);body.rotation.x=Math.PI/2;g.add(body);
 const back=new THREE.Mesh(new THREE.CircleGeometry(1.6,64),shell);back.position.z=1.7;back.rotation.y=Math.PI;g.add(back);
 const rim=new THREE.Mesh(new THREE.RingGeometry(.63,1.45,64),mat(0xc8d2d8,{side:THREE.DoubleSide}));rim.position.z=-1.7;g.add(rim);
 const lip=new THREE.Mesh(new THREE.TorusGeometry(.65,.09,16,64),trim);lip.position.z=-1.69;g.add(lip);
 function box(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;}
 for(const x of [-.85,.85]){
  box(.50,.13,.62,dark,x,-.70,.55);box(.50,.80,.12,white,x,-.30,.87);
  box(.42,.67,.15,dark,x,-.30,.79);for(const dx of [-.16,.16])box(.045,.74,.045,trim,x+dx,-.33,.69);
  box(.52,.29,.12,dark,x,.59,-1.47);
  box(.46,.23,.02,new THREE.MeshBasicMaterial({color:0x4895b8}),x,.59,-1.40);
 }
 for(const x of [-1.28,1.28])for(const z of [-.8,.8])box(.055,.12,.6,trim,x,.5,z);
 for(const x of [-.75,.75])box(.12,.04,1.9,new THREE.MeshBasicMaterial({color:0xbceaff}),x,1.15,0);
 const l=new THREE.PointLight(0xd8efff,8,5,2);l.position.set(0,.75,.2);g.add(l);
 return g;
}
function fitOrbitModel(ex){
 // fitModel grounds the mesh; in orbit we use its true centre and original shape.
 const h=ex.modelHolder;const matrices=()=>{ex.pivot.updateWorldMatrix(true,true);ex.pivot.updateMatrixWorld(true);};matrices();
 const bounds=new THREE.Box3().setFromObject(h,true);
 const size=bounds.getSize(V());
 const k=ex.spec.size/size[ex.spec.axis];
 h.scale.multiplyScalar(k);
 matrices();
 const after=new THREE.Box3().setFromObject(h,true);h.position.sub(ex.pivot.worldToLocal(after.getCenter(V())));
 matrices();
 ex.bounds=new THREE.Box3().setFromObject(h,true);
 ex.collision=[];
 h.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.raycast=o.isSkinnedMesh?THREE.SkinnedMesh.prototype.raycast:THREE.Mesh.prototype.raycast;
  const b=new THREE.Box3().setFromObject(o);if(!b.isEmpty())ex.collision.push({mesh:o,box:b});}});
}
function boxDistance(ex,p){return ex.bounds?ex.bounds.distanceToPoint(p):Infinity;}
export function buildLevel(engine,{loadModels=startModelLoading}={}){
 engine.setPlanetariumMode(true);engine.setMainTableVisible(false);engine.portalParts.forEach(({object})=>object.visible=false);
 const scene=engine.scene,camera=engine.camera,old={environment:scene.environment,environmentIntensity:scene.environmentIntensity,bg:scene.background,fog:scene.fog,far:camera.far,near:camera.near,a:engine.ambientLight.intensity,m:engine.mainLight.intensity,f:engine.fillLight.intensity};
 scene.background=new THREE.Color(0);scene.fog=null;camera.near=.055;camera.far=2200;camera.updateProjectionMatrix();
 engine.ambientLight.intensity=engine.mainLight.intensity=engine.fillLight.intensity=0;
 const root=new THREE.Group();root.name='Orbitalmission';engine.add(root,{solid:false});
 const sky=createOrbitSky(root),hud=showHUD();
 // A low-intensity Earth-albedo reflection map, not a bright indoor HDRI.
 const envCanvas=document.createElement('canvas');envCanvas.width=512;envCanvas.height=256;const ctx=envCanvas.getContext('2d');
 const grad=ctx.createLinearGradient(0,0,0,256);grad.addColorStop(0,'#05070b');grad.addColorStop(.49,'#060b12');grad.addColorStop(.64,'#38577a');grad.addColorStop(1,'#6786a5');ctx.fillStyle=grad;ctx.fillRect(0,0,512,256);
 const env=new THREE.CanvasTexture(envCanvas);env.mapping=THREE.EquirectangularReflectionMapping;env.colorSpace=THREE.SRGBColorSpace;scene.environment=env;scene.environmentIntensity=.65;
 const sun=new THREE.DirectionalLight(0xfff8ee,4.5),earthshine=new THREE.DirectionalLight(0x8fb5df,.65),ambient=new THREE.AmbientLight(0xb5c7df,.16);
 earthshine.position.set(0,-1,0);root.add(sun,earthshine,ambient,sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:600});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00015;sun.shadow.normalBias=.025;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;let shadowClock=0;
 const sites=ORBITS.map(()=>{const g=new THREE.Group();root.add(g);return g;});
 let site=0,seconds=0,rate=1,inside=true,transit=null,notice='',noticeTime=0,ready=false,lastHud=0,frameData=null;
 const inspected=new Set(),cameraStart=V(0,.12,15.65);camera.position.copy(cameraStart);camera.quaternion.identity();camera.updateMatrixWorld(true);
 const cabin=makeCabin(sites[0]);
 const exhibits=ORBIT_MODELS.map((spec,index)=>{
   const pivot=new THREE.Group();pivot.position.fromArray(spec.position);sites[spec.site].add(pivot);
   if(index===1)pivot.visible=false;
   const ex={spec,index,pivot,meta:{name:spec.name,file:spec.file,lifeSize:true,fit:spec.axis==='y'?'height':'horizontal',size:spec.size,rotateX:spec.rotateX},status:{refresh(msg,failed){if(failed){ex.error=msg;console.error(msg);}}},onModelLoaded(){fitOrbitModel(ex);if(index===1&&inside)pivot.visible=false;}};
   return ex;
 });
 const loading=loadModels(exhibits,{concurrency:1,decoderWorkers:1});
 const objectives=[0,2,3,4,5,6],siteEx=n=>exhibits[objectives[n]];
 const completed=()=>objectives.every(i=>inspected.has(i));
 function alertText(s,seconds=5){notice=s;noticeTime=seconds;}
 function orientTo(p){camera.lookAt(p);camera.updateMatrixWorld(true);}
 function location(n){
  site=n;sites.forEach((g,i)=>g.visible=i===site);inside=false;cabin.visible=false;exhibits[1].pivot.visible=true;
  const focus=site===0&&ready?exhibits[1]:siteEx(site);
  camera.position.copy(focus.pivot.position).add(V(0,0,Math.max(12,site===0&&!ready?95:focus.spec.size*1.65)));orientTo(focus.pivot.position);
 }
 sites.forEach((g,i)=>g.visible=i===0);
 function goTo(n){
  if(inside){alertText('Verlasse zuerst die Dragon mit W.');return;}
  if(n===site||transit)return;
  transit={type:'site',to:n,t:0};engine.keys.clear();alertText('Zeitgeraffter Missionswechsel · Zielorbit wird geladen',4);
 }
 function nextDestination(){
  if(inside){leaveDragon();return;}if(transit)return;
  if(ready){if(site!==0)goTo(0);else{orientTo(exhibits[1].pivot.position);alertText('Dragon anvisieren, heranfliegen und anklicken.');}return;}
  if(!inspected.has(objectives[site])){orientTo(siteEx(site).pivot.position);alertText('Untersuche zuerst '+siteEx(site).spec.name+'.');return;}
  goTo(objectives.findIndex(i=>!inspected.has(i)));
 }
 function leaveDragon(){
  if(!inside||transit)return;
  if(!exhibits[0].loaded||!exhibits[1].loaded){alertText(exhibits[0].error||exhibits[1].error||'Die Raumfahrzeuge werden noch geladen.');return;}
  inspected.add(1);transit={type:'eva',t:0,from:camera.position.clone()};engine.keys.clear();
 }
 function finish(){if(engine.state!=='playing')return;engine.keys.clear();engine.state='transitioning';engine.transitionAt=performance.now();engine.releaseMouse();engine.onExit();}
 // Aiming and collision use original mesh geometry where close enough, not a
 // giant bounding sphere across the solar arrays or the empty docking spaces.
 const raycaster=new THREE.Raycaster(),boxRay=new THREE.Ray(),tmp=V(),direction=V();
 function aimed(){
  camera.getWorldDirection(direction);boxRay.set(camera.position,direction);
  let best=null,bestD=Infinity;
  for(const ex of exhibits){
   if(ex.spec.site!==site||!ex.loaded||!ex.pivot.visible||!ex.bounds)continue;
   const hit=boxRay.intersectBox(ex.bounds,tmp);if(!hit)continue;
   const d=camera.position.distanceTo(hit);if(d>=bestD)continue;
   // Refine with actual raycast on mesh bounds; otherwise empty ISS gaps count as aim.
   raycaster.set(camera.position,direction);raycaster.near=0;raycaster.far=Math.min(bestD,350);
   const candidates=ex.collision.filter(c=>boxRay.intersectsBox(c.box)).map(c=>c.mesh);
   const hits=raycaster.intersectObjects(candidates,false);
   if(hits.length&&hits[0].distance<bestD){best=ex;bestD=hits[0].distance;}
  }
  // A centred HUD target is also selectable at close range (thin antennas and open trusses).
  if(!best){const ex=site===0&&ready?exhibits[1]:siteEx(site);if(ex.loaded&&ex.bounds&&ex.pivot.visible){const rel=ex.bounds.getCenter(V()).sub(camera.position),d=boxDistance(ex,camera.position);if(d<=13&&rel.normalize().dot(direction)>Math.cos(Math.PI/45)){best=ex;bestD=d;}}}
  return best?{ex:best,distance:bestD}:null;
 }
 function blocked(from,to){
  const delta=to.clone().sub(from),len=delta.length();if(len<1e-8)return false;
  const d=delta.divideScalar(len);boxRay.set(from,d);
  for(const ex of exhibits){
   if(ex.spec.site!==site||!ex.loaded||!ex.pivot.visible||boxDistance(ex,from)>len+.55)continue;
   const list=ex.collision.filter(c=>c.box.distanceToPoint(from)<len+.55&&boxRay.intersectsBox(c.box)).map(c=>c.mesh);
   raycaster.set(from,d);raycaster.near=0;raycaster.far=len+.38;
   if(raycaster.intersectObjects(list,false).length)return true;
  }
  return false;
 }
 let target=null;
 engine.levelInput=e=>{
  if(e.button!==0)return true;
  if(inside){leaveDragon();return true;}
  if(transit)return true;
  const aim=aimed();if(!aim){alertText('Richte das Fadenkreuz auf ein Raumfahrzeug.');return true;}
  const {ex,distance}=aim;
  if(distance>13){alertText('Fliege näher heran.');return true;}
  if(ex.index===1&&ready){finish();return true;}
  inspected.add(ex.index);ready=completed();alertText(facts[ex.index],8);return true;
 };
 engine.spaceFlight={
  look(dx,dy){if(transit)return;camera.rotateY(-dx*.0022);camera.rotateX(-dy*.0022);camera.quaternion.normalize();camera.updateMatrixWorld(true);},
  keyDown(e){
   if(keys.includes(e.code)){engine.keys.add(e.code);return true;}
   if(e.code==='KeyN'){if(!e.repeat)nextDestination();return true;}
   if(/^Digit[1-6]$/.test(e.code)){if(!e.repeat)goTo(Number(e.code.slice(-1))-1);return true;}
   if(e.code==='KeyT'){if(!e.repeat)rate=rate===1?10:rate===10?60:1;return true;}return false;
  }
 };
 engine.surfaceMovement=dt=>{
  if(transit)return;const k=(...a)=>a.some(c=>engine.keys.has(c));
  const roll=Number(k('KeyQ'))-Number(k('KeyE'));if(roll){camera.rotateZ(roll*dt*1.25);camera.quaternion.normalize();}
  const f=Number(k('KeyW','ArrowUp'))-Number(k('KeyS','ArrowDown')),r=Number(k('KeyD','ArrowRight'))-Number(k('KeyA','ArrowLeft')),up=Number(k('KeyR','Space'))-Number(k('KeyF','KeyC'));
  if(inside){if(f>0){leaveDragon();}camera.updateMatrixWorld(true);return;}
  const motion=V(r,up,-f);if(motion.lengthSq()>0){
    const shift=k('ShiftLeft','ShiftRight');motion.normalize().applyQuaternion(camera.quaternion).multiplyScalar(dt*(shift?22:6));
    const next=camera.position.clone().add(motion);
    if(next.length()<650&&!blocked(camera.position,next))camera.position.copy(next);
  }
  camera.updateMatrixWorld(true);
 };
 engine.surfaceJump=()=>{};engine.surfaceAirborne=()=>false;
 engine.orbitAdminFinish=finish;
 function updateHUD(){
  const f=frameData;if(!f)return;
  const names=ORBITS.map((o,i)=>{const ex=siteEx(i);return `${i===site?'▶':' '}${i+1}  ${o.name}  ${inspected.has(ex.index)?'✓':ex.error?'!':ex.loaded?'○':'…'}`;});
  const focus=site===0&&ready?exhibits[1]:siteEx(site),o=ORBITS[site];
  const count=objectives.filter(i=>inspected.has(i)).length;
  let task=inside?'W · Dragon verlassen':transit?'Zeitgeraffter Transfer':ready?(site===0?'Dragon anvisieren, heranfliegen und anklicken':'N oder 1 · Zur Dragon zurückkehren'):inspected.has(focus.index)?'N · Nächstes Missionsziel':focus.error?'Modell fehlt · siehe Fehlermeldung':!focus.loaded?'Modell wird geladen …':focus.spec.name+' · Heranfliegen und anklicken';
  hud.top.textContent=(inside?'DRAGON 2 · ANKUNFT AN DER ISS':transit?'MISSIONSWECHSEL':o.name.toUpperCase()+' · '+(o.deepSpace?'FERNER WELTRAUM':o.historic?'HISTORISCHE ANSICHT 1957':o.solar?'SONNE–ERDE L2':'ERDORBIT'))+'\n'+task;
  hud.left.textContent=o.deepSpace?'Illustrative Entfernung: 150 AE\nKein Erdorbit\nBelichtung angepasst':o.solar?'Erde: ca. 1,5 Mio. km\nSonnenumlauf · L2\nKein Erdorbit':`Höhe  ${Math.round((f.distance-6371000)/1000)} km\nUmlauf  ${(f.period/60).toFixed(1)} min\nBahntempo  ${(f.speed/1000).toFixed(2)} km/s\nInklination  ${o.inclination.toFixed(1)}°`;
  hud.left.textContent+='\nZeitmodell  '+rate+'×'+(o.illustrative?'\nReferenzansicht':'');
  hud.right.textContent='MISSIONSZIELE '+count+'/6\n'+names.join('\n')+'\n'+(ready?'✓ Alle untersucht · zurück zur Dragon':'N · nächstes Ziel   1–6 · Zielwahl');
  const error=inside?(exhibits[0].error||exhibits[1].error):focus.error;
  hud.bottom.textContent=error?(focus.spec.name+' · '+error):noticeTime>0?notice:inside?'W · Ausstieg zur EVA   |   Maus · umsehen':transit?'Zeitgeraffter Wechsel zwischen getrennten Missionsorten':!engine.locked?'Klicke ins Bild, um die Maussteuerung zu aktivieren.':ready?'W/S · fliegen  |  Q/E · rollen  |  N · Rückkehr  |  Klick auf Dragon zum Abschluss':'W/S vor/zurück  ·  A/D seitlich  ·  R/F hoch/tief  ·  Q/E rollen  ·  Shift schneller  ·  N nächstes Ziel  ·  1–6 Zielwahl  ·  T Zeit';
  hud.target.textContent=target&&!inside&&!transit?target.ex.spec.name+'  '+Math.round(target.distance)+' m'+(target.distance<=13?'  ·  Klick: '+(ready&&target.ex.index===1?'zurückkehren':inspected.has(target.ex.index)?'bereits untersucht':'untersuchen'):'  ·  W: näher heran'):'';
  const p=focus.pivot.getWorldPosition(V());const rel=p.clone().sub(camera.position);
  const view=V();camera.getWorldDirection(view);
  p.project(camera);const behind=rel.dot(view)<0,local=rel.clone().applyQuaternion(camera.quaternion.clone().invert());const visible=!behind&&Math.abs(p.x)<.94&&Math.abs(p.y)<.84;
  hud.marker.hidden=inside||!!transit||target?.ex===focus||!focus.loaded;
  if(!hud.marker.hidden){
   let x=p.x,y=p.y;if(!visible){const dx=local.x,dy=local.y,edge=Math.max(Math.abs(dx)/.88,Math.abs(dy)/.72);x=edge>1e-6?dx/edge:0;y=edge>1e-6?dy/edge:-.72;}
   hud.marker.style.left=(50+50*x)+'%';hud.marker.style.top=(50-50*y)+'%';
   hud.marker.textContent=focus.spec.name+' · '+Math.round(rel.length())+' m'+(rel.dot(view)<0?' · hinter dir':'');
  }
 }
 engine.surfaceFrame=dt=>{
  if(!['playing','escaping'].includes(engine.state))return;
  seconds+=dt*rate;noticeTime=Math.max(0,noticeTime-dt);
  if(transit){transit.t+=dt;
   if(transit.type==='eva'){
    hud.veil.style.opacity=String(.85*Math.sin(Math.PI*Math.min(1,transit.t/2.2)));
    const t=Math.min(1,transit.t/2.2);camera.position.copy(transit.from).lerp(V(0,0,3),smooth(t));
    if(t>=.45){cabin.visible=false;exhibits[1].pivot.visible=true;}
    if(t===1){hud.veil.style.opacity='0';inside=false;transit=null;orientTo(exhibits[0].pivot.position);alertText('ISS · Inspektion: auf das Modell blicken, näher heranfliegen und anklicken.');}
   }else{
    hud.veil.style.opacity=String(Math.sin(Math.PI*Math.min(1,transit.t/2.8)));
    if(transit.t>=1.4&&!transit.switched){location(transit.to);transit.switched=true;}
    if(transit.t>=2.8){hud.veil.style.opacity='0';transit=null;noticeTime=0;}
   }
  }
  frameData=sky.update(ORBITS[site],seconds,camera);sun.target.position.copy(siteEx(site).pivot.position);sun.position.fromArray(frameData.sun).multiplyScalar(400).add(sun.target.position);
  shadowClock+=dt;if(shadowClock>=.5){sun.shadow.needsUpdate=true;shadowClock=0;}
  earthshine.intensity=ORBITS[site].deepSpace?0:ORBITS[site].solar?.015:.6*Math.max(0,-frameData.sun[1]*.65+.5);
  // Earth eclipses the Sun in the night section of the orbit.
  const earthAngle=angularEarthDiameter(frameData.distance)/2;
  sun.intensity= ORBITS[site].deepSpace?3.5:Math.acos(THREE.MathUtils.clamp(-frameData.sun[1],-1,1))<earthAngle?0:4.5;
  ready=completed();
  lastHud+=dt;if(lastHud>.13){target=inside||transit?null:aimed();updateHUD();lastHud=0;}
 };
 frameData=sky.update(ORBITS[0],0,camera);updateHUD();
 engine.setCleanup(()=>{loading.stop();sky.dispose();hud.dispose();engine.orbitAdminFinish=null;engine.spaceFlight=null;scene.environment=old.environment;scene.environmentIntensity=old.environmentIntensity;env.dispose();scene.background=old.bg;scene.fog=old.fog;camera.far=old.far;camera.near=old.near;camera.updateProjectionMatrix();engine.ambientLight.intensity=old.a;engine.mainLight.intensity=old.m;engine.fillLight.intensity=old.f;engine.portalParts.forEach(({object})=>object.visible=true);});
 return {get site(){return site;},get inside(){return inside;},get inspected(){return [...inspected];}};
}
