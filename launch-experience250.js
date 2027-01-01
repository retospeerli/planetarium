import {createShuttleLaunchAudio,shuttleVisualTime,SHUTTLE_END} from './shuttle-launch229.js';
import {installRenderBudget} from './render-budget230.js';
import {createTransferFoley} from './launch-foley244.js';
// Non-persistent Apollo interlude. A spatial reconstruction of the 1969
// Kennedy Space Center launch pad, not a surveyed reproduction of Pad 39A.
// Metres throughout: uploaded Saturn V is 363 ft (110.6424 m) high, not a miniature.
import {THREE,EYE} from './engine.js?v=5.25';
import {startModelLoading} from './model-loader.js?v=1.15';
import {installPlanetPhysics} from './habitat-base230.js';
import {createKennedyNarration} from './moon-audio.js?v=1.53';
import {createMarsKit,V,PI} from './mars-render.js?v=1.62';
import {createKennedyMaterials,buildKennedyLandscape} from './kennedy-landscape201.js?v=2.12';
import {detailKennedyStructures,detailModernLaunchStructures,batchKennedyStatics} from './kennedy-structures206.js?v=2.06';
import {createLaunchPlume,launchStateAt,LAUNCH_END_SECONDS} from './launch-plume250.js';
import {prepareRocketMaterials,installLaunchVisuals} from './launch-visual230.js';
import {createTransferAudio,liftTimeline,LIFT_SPEED} from './launch-audio196.js?v=1.96';
import {colorShuttleExternalTank} from './shuttle-tank179.js?v=1.79';
import {createRecordedRocketStartSound,createArtemisLaunchSound} from './launch-sound250.js?v=2.50';
import {buildLaunchTower206,buildIndustrialLift206,buildCrewBridge206,detailSlsLauncher} from './launch-tower250.js?v=2.50';
export const RIDE_SECONDS=30, SATURN_HEIGHT=363*.3048, ROCKET_FILE='./assets/models/apollo/saturn_v_-_nasa.glb';
// NASA nominal height, including the launch escape system. One scene unit = 1 m.
// Reference body height is distinct from first-person eye height.
export const SATURN_SCALE_RATIO=63, SATURN_PLAYER_HEIGHT=SATURN_HEIGHT/SATURN_SCALE_RATIO, SATURN_EYE_HEIGHT=SATURN_PLAYER_HEIGHT-.12;
export const MARS_SLS_FILE='./assets/models/orbit/artemis-ii-sls249.glb',MARS_SLS_AUDIO='./assets/audio/artemis-original250.mp3';
export const MARS_SLS_IGNITION=0,MARS_SLS_LIFTOFF=15,MARS_SLS_HEIGHT=98;
// Original audio: ignition at 0 s, liftoff at 15 s. Only the visual
// pre-liftoff clock is remapped; the audio is never retimed.
export const marsSlsVisualTime=t=>t<MARS_SLS_LIFTOFF?8+7*Math.max(0,t)/MARS_SLS_LIFTOFF:t;
export const SLS_HEIGHT=98.2,SLS_FILE="./assets/models/orbit/nasa_artemis_ii_space_launch_system_sls.glb";
// Uploaded Starship Rocket by Space X (cgimoon, CC BY 4.0). Original textures and visible mesh retained.
// The uploaded model represents an earlier Starship/Super Heavy design.
// Use the nominal 120 m stacked configuration, not a current flight replica.
export const STARSHIP_HEIGHT=124.4,STARSHIP_FILE='./assets/models/starship/starship_rocket_by_space_x.glb';
export const SHUTTLE_HEIGHT=56.1,SHUTTLE_FILE='./assets/models/shuttle/space_shuttle.glb';
// The supplied combined model is split at original mesh boundaries, then normalised in metres.
export const FALCON_HEIGHT=70,FALCON_FILE='./assets/models/falcon9/falcon_9__launching_pad.glb',FALCON_MOUNT=3.7213862303831466;
const START=.20,PLATFORM=2.5;
const clamp=THREE.MathUtils.clamp;
export function ridePosition(t,target=V()){const f=clamp(t/RIDE_SECONDS,0,1),u=f*f*(3-2*f);return target.set(82*(1-u)+10*u,0,188*(1-u)+23*u);}
export function buildSaturnTransfer(engine,onBoard,{loadModels=startModelLoading,variant="saturn",destination="mars",createNarration=createKennedyNarration}={}){
 const marsSls=variant==="mars-sls",starship=variant==="starship",sls=variant==="sls"||marsSls,shuttle=variant==="shuttle",falcon=variant==="falcon",modern=starship||sls||shuttle||falcon;
 const rocketName=marsSls?"SLS Artemis":starship?"Starship / Super Heavy":sls?"SLS / Artemis II":shuttle?"Space Shuttle":falcon?"Falcon 9":"Saturn V",rocketFile=marsSls?MARS_SLS_FILE:starship?STARSHIP_FILE:sls?SLS_FILE:shuttle?SHUTTLE_FILE:falcon?FALCON_FILE:ROCKET_FILE,rocketHeight=marsSls?MARS_SLS_HEIGHT:starship?STARSHIP_HEIGHT:sls?SLS_HEIGHT:shuttle?SHUTTLE_HEIGHT:falcon?FALCON_HEIGHT:SATURN_HEIGHT;
 const mountY=starship?16:falcon?FALCON_MOUNT:PLATFORM+.18;
 const eyeHeight=modern?EYE:SATURN_EYE_HEIGHT,bodyHeight=modern?EYE+.12:SATURN_PLAYER_HEIGHT;
 const narration=modern?null:createNarration(engine.audio?.ctx);
 let audioWait=0;
 const towerModern=modern&&!marsSls;
 const LIFT_X=marsSls?14:starship?22:shuttle?20:falcon?21:modern?17:14,LIFT_Z=0,TOP=marsSls?86.35:starship?mountY+104*STARSHIP_HEIGHT/120:shuttle?34.0:falcon?mountY+60:modern?89.5:103.0;
 engine.setPlanetariumMode(true);engine.setMainTableVisible(false);engine.portalParts.forEach(({object})=>object.visible=false);engine.interactionReach=2.4;
 const scene=engine.scene,old={bg:scene.background,fog:scene.fog,far:engine.camera.far,a:engine.ambientLight.intensity,m:engine.mainLight.intensity,f:engine.fillLight.intensity};
 engine.camera.far=1800;engine.camera.updateProjectionMatrix();engine.ambientLight.intensity=engine.mainLight.intensity=engine.fillLight.intensity=0;
 scene.background=new THREE.Color(modern?0x8eb6d5:0xa4becf);scene.fog=new THREE.FogExp2(modern?0xb8cddd:0xa4becf,.00078);
 const root=new THREE.Group();root.name=(starship?'Starbase · Texas':'Kennedy Space Center')+' · '+rocketName;engine.add(root,{solid:false});
 const k=createMarsKit(engine,{root},{weathered:false}),{M,mat,b,slab,cyl,rod,group,mesh,bolt,screen,light}=k;
 const historical=createKennedyMaterials(engine);
 const red=towerModern?historical.galv:historical.red,redDark=towerModern?historical.dark:historical.redDark,galv=historical.galv,dark=historical.dark;
 const w=M(0xf2e9d5,{roughness:.69});
 const hemi=new THREE.HemisphereLight(0xdceeff,0x8e8870,1.12),sun=new THREE.DirectionalLight(0xfff4da,2.70);sun.position.set(-135,170,75);sun.target.position.set(0,40,0);root.add(hemi,sun,sun.target);
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-85,right:85,top:105,bottom:-85,near:1,far:430});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.045;sun.shadow.bias=-.00012;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
 const ride=(t,target=V())=>{if(!falcon)return ridePosition(t,target);const f=clamp(t/RIDE_SECONDS,0,1),u=f*f*(3-2*f);return target.set(82*(1-u)+20.5*u,0,188*(1-u)+16*u);};
 const start=ride(0),end=ride(RIDE_SECONDS);
 // The detailed material/terrain standard is shared by all three sites.
 // Each rocket retains its own tower and mount geometry.
 const landscape=buildKennedyLandscape(engine,root,sun,historical);
 // Starship's orbital launch mount is a raised, open ring supported by
 // heavy inclined steel legs, not the Saturn V mobile launcher.
 if(starship){
  const steel=galv,black=M(0x343b3d,{roughness:.67,metalness:.48}),foundation=historical.concrete;
  cyl(root,14.5,.26,foundation,0,.13,0);
  for(let i=0;i<6;i++){
   const a=i*PI/3+PI/6,c=Math.cos(a),q=Math.sin(a);
   const foot=V(c*10.6,.35,q*10.6),head=V(c*7.1,mountY-2,q*7.1);
   b(root,3.8,.58,3.8,foundation,foot.x,.29,foot.z);
   const leg=rod(root,foot,head,1.12,steel);leg.name='Starttisch · Stahlsäule';
   rod(root,V(c*11.5,.8,q*11.5),V(c*6.9,mountY-2.6,q*6.9),.36,black);
   const next=a+PI/3;rod(root,head,V(Math.cos(next)*7.1,mountY-2,Math.sin(next)*7.1),.48,black);
  }
  const deck=mesh(root,new THREE.RingGeometry(5.05,8.2,64),steel,0,mountY-.23,0);deck.rotation.x=-PI/2;
  const ring=(r,y,t,m)=>{const x=mesh(root,new THREE.TorusGeometry(r,t,12,80),m,0,y,0);x.rotation.x=PI/2;};
  ring(6.75,mountY-1.1,1.05,black);ring(7.9,mountY-.16,.32,steel);ring(7.8,mountY+.82,.045,steel);
  for(let i=0;i<36;i++){const a=i*PI/18,x=7.8*Math.cos(a),z=7.8*Math.sin(a);rod(root,V(x,mountY-.14,z),V(x,mountY+.82,z),.045,steel);}
  for(let i=0;i<20;i++){const a=i*PI/10;const g=group(root,6.15*Math.cos(a),mountY-.36,6.15*Math.sin(a),-a);b(g,.78,.60,1.35,black);cyl(g,.19,.58,steel,0,.38,0);}
  // Cryogenic feed lines and adjacent utility vessel bank.
  for(const s of [-1,1]){rod(root,V(7.5,1,s*5),V(7.5,13.8,s*5),.28,steel);rod(root,V(7.5,1,s*5),V(34,1,s*5),.24,steel);}
  for(let i=0;i<4;i++){const x=-31-i*5.4,z=-22;cyl(root,2.15,7.6,steel,x,4.25,z);mesh(root,new THREE.SphereGeometry(2.15,28,14),steel,x,7.9,z);b(root,4.5,.4,4.5,foundation,x,.2,z);rod(root,V(x,1,z),V(x,-.01,z+6),.18,black);}
 }else if(!falcon){
 // Mobile launcher: heavy steel deck, exhaust opening and supports.
 for(const x of [-9,9]){b(root,4.7,PLATFORM,18.6,dark,x,PLATFORM/2,0);b(root,5.1,.22,19.4,galv,x,PLATFORM+.09,0);}
 for(const z of [-9.2,9.2]){b(root,17.6,PLATFORM,3.5,dark,0,PLATFORM/2,z);b(root,18,.22,3.7,galv,0,PLATFORM+.09,z);}
 for(const x of [-7.4,7.4])for(const z of [-7.4,7.4]){b(root,1.3,2.45,1.8,galv,x,1.22,z);b(root,2.0,.18,2.1,dark,x,.12,z);}
 for(let x=-9;x<=9;x+=1.5){b(root,.08,.20,.12,red,x,PLATFORM+.2,10.8);}
 }
 const bridgeMin=marsSls?2.80:starship?5.0:shuttle?5.4:falcon?3.14:modern?2.55:2.25;
 const rocket=group(root,0,mountY,0),padAnchor=group(root);rocket.name=rocketName;padAnchor.name=marsSls?"SLS · Startplattform":"Originale Falcon-9-Startrampe";
 let phase='loading',error='',elapsed=0,disembarkT=0,disembarkFrom=null,liftHeight=START,liftFrom=START,liftTo=TOP,liftT=0,liftStamp=null;
 const rocketVisualMaterials=marsSls?{apply(){},dispose(){}}:prepareRocketMaterials(variant);
 // No auxiliary rocket entry hatch, door or surface decal. Earlier procedural
 // decals are not part of the original rocket models.
 function removeObsoleteHatches(root){
  const obsolete=[];
  root.traverse(o=>{if(o.name==='Bündige Einstiegsluke · Oberflächentextur')obsolete.push(o);});
  for(const o of obsolete)o.removeFromParent();
 }

 const ex={pivot:rocket,meta:{name:rocketName,file:rocketFile,lifeSize:true,fit:'height',size:rocketHeight,groundModel:true,rotateY:marsSls?PI/2:shuttle?-PI/2:0,...(falcon?{worldScale:1}:{})},status:{refresh(msg,failed){if(failed){error=msg;phase='error';}}},onModelLoaded(gltf){if(shuttle)colorShuttleExternalTank(gltf);rocketVisualMaterials.apply(gltf);removeObsoleteHatches(gltf.scene);if(falcon){const flight=gltf.scene.getObjectByName('Falcon9_Rocket'),pad=gltf.scene.getObjectByName('Falcon9_LaunchPad');if(!flight||!pad)throw Error('Falcon 9: getrennte Flug- und Rampengruppen fehlen');rocket.add(flight);flight.position.set(0,0,0);padAnchor.add(pad);ex.modelHolder.removeFromParent();}sun.shadow.needsUpdate=true;engine.renderer.shadowMap.needsUpdate=true;phase='ride';}};
 const loading=loadModels([ex]);
 // Single red launch umbilical tower, open steel sections, landings, ladder
 // rails, cable trays and articulated service arms based on the Apollo era.
 const tx=LIFT_X,tw=starship?9.0:falcon?3.8:7.1,td=starship?9.0:falcon?3.8:7.7,th=marsSls?104:starship?145:shuttle?68:falcon?TOP+3:modern?113:116;
 const tower=buildLaunchTower206(root,k,historical,{tx,tw,td,th,TOP,modern:towerModern,starship,shuttle,falcon,mountY,marsSls});
 const indicator=M(0x81ad80,{emissive:0x44c46d,emissiveIntensity:1.3});
 const {car,L,H,gates,gate,control,display}=buildIndustrialLift206(root,k,historical,{tx,START,rocketName,indicator});
 // Ground entrance from the east, bridge extends west to the capsule.
 const bridgeMax=tx-L/2+.35,bridgeHalf=1.12;
 const crewBridge=buildCrewBridge206(root,k,historical,{bridgeMin,bridgeMax,bridgeHalf,TOP,tx,tw,td,modern:towerModern});
 const transferAudio=createTransferAudio(engine),foley=createTransferFoley(engine);let liftStatus="Bereit";
 gate(gates[0],1);gate(gates[1],0);
 const inCar=(x,z)=>Math.abs(x-tx)<L/2-.20&&Math.abs(z)<L/2-.20;
 function beginLift(){if(phase!=='walk'||!inCar(engine.camera.position.x,engine.camera.position.z)||engine.airborne)return;foley.reset();phase='lift';liftFrom=liftHeight;liftTo=TOP;liftT=0;liftStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;gate(gates[0],1);gate(gates[1],0);}
 engine.register(control,{solid:false,interactive:true,hoverHint:'Aufzug starten',onClick:beginLift});
 // Open electric service vehicle, seats, sprung wheels, visible steering.
 const cart=group(root);cart.name='Offenes Besucherfahrzeug';const paint=M(0xe4e6e3,{metalness:.25,roughness:.37}),rubber=M(0x252b2c,{roughness:.84});slab(cart,1.7,.20,3.05,dark,0,.58,0,.09);slab(cart,1.52,.32,.92,paint,0,.83,-.89,.13);slab(cart,1.52,.20,.41,paint,0,.79,1.19,.08);
 const wheels=[];
 for(const x of [-.91,.91])for(const z of [-1.03,1.03]){const w=group(cart,x,.44,z);cyl(w,.43,.24,rubber,0,0,0,'x');cyl(w,.26,.26,galv,0,0,0,'x');for(let j=0;j<6;j++){const a=j*PI/3;bolt(w,Math.sign(x)*.147,.15*Math.sin(a),.15*Math.cos(a),'x',.027);}wheels.push(w);}
 for(const x of [-.50,.50]){slab(cart,.65,.14,.60,dark,x,1.04,.22,.08);const back=slab(cart,.65,.14,.60,dark,x,1.30,.57,.08);back.rotation.x=PI/2-.13;rod(cart,V(x-.33,.83,.52),V(x-.33,1.27,.52),.035,galv);}
 rod(cart,V(-.48,1.02,-.49),V(-.48,1.38,-.29),.035,galv);const sw=mesh(cart,new THREE.TorusGeometry(.18,.027,12,40),dark,-.48,1.40,-.28);sw.rotation.x=-.65;
 for(const x of [-.70,.70]){rod(cart,V(x,.79,.96),V(x,1.12,1.31),.035,galv);rod(cart,V(x,1.12,1.31),V(x,1.12,.75),.033,galv);}
 const direction=end.clone().sub(start),cartOld=V(),seatOffset=V(),rideAxis=V(0,1,0),aim=V();const facing=Math.atan2(-direction.x,-direction.z);
 cart.position.copy(start);cart.rotation.y=facing;
 engine.camera.position.copy(start).add(V(.28,1.82,.1));engine.yaw=facing;engine.pitch=.08;engine.applyView();
 if(towerModern&&!falcon)detailModernLaunchStructures(root,tower,k,historical,{tw,td,th,TOP,starship});
 else if(marsSls)detailSlsLauncher(root,k,historical);
 else if(!falcon)detailKennedyStructures(root,tower,k,historical,{tw,td,th,TOP});
 if(marsSls)for(const part of [crewBridge,...tower.userData.slsServiceArms])batchKennedyStatics(part,new Set());
 batchKennedyStatics(root,new Set([rocket,car,cart,padAnchor,...(marsSls?[crewBridge,...tower.userData.slsServiceArms]:[])]));
 const padFloor=(x,z)=>{
  if(inCar(x,z))return liftHeight;
  if(phase==='top'&&x>=bridgeMin-.12&&x<=bridgeMax+.18&&Math.abs(z)<bridgeHalf)return TOP;
  return 0;
 };
 const base={departure:true,floorAt:padFloor,ceilingAt:()=>Infinity,blocked(x,z,feet){
  if(phase==='top'||phase==='lift'){
   if(feet>20){return !(inCar(x,z)||x>=bridgeMin-.12&&x<=bridgeMax+.18&&Math.abs(z)<bridgeHalf-.20);}
  }
  if(Math.hypot(x,z)>29)return true;
  // The uploaded pad is fenced. Use the external visitor lift on the east
  // side rather than walking or driving through the original railings.
  if(falcon&&x<18&&x>-65&&z>-40&&z<25)return true;
  for(const sx of [-1,1])for(const sz of [-1,1])if(Math.abs(x-(tx+sx*tw/2))<.72&&Math.abs(z-sz*td/2)<.72)return true;
  // Actual rocket hull and raised support deck cannot be walked through.
  if(starship?Math.hypot(x,z)<12:falcon?Math.hypot(x,z)<3.6:Math.hypot(x,z)<(modern?10:7.8)||Math.abs(x)<11.6&&Math.abs(z)<10.9)return true;
  if(Math.abs(x-tx)<1.45&&Math.abs(z)>=L/2-.20&&Math.abs(z)<1.48)return true;
  // Ground entry is only the east side; the shaft remains closed elsewhere.
  if(Math.abs(z)<1.48&&x>tx-1.55&&x<tx-1.0)return true;
  return false;
 }};
 const physics=installPlanetPhysics(engine,{},base,{gravity:9.81,half:35,eyeHeight,bodyHeight}),walk=engine.surfaceMovement,jump=engine.surfaceJump,airborne=engine.surfaceAirborne;
 const footSurface=(x,z)=>{
  const feet=engine.camera.position.y-eyeHeight;
  if(inCar(x,z)&&Math.abs(feet-liftHeight)<.28)return 'plate';
  if(phase==='top'&&Math.abs(feet-TOP)<.28&&x>=bridgeMin-.12&&x<=bridgeMax+.18&&Math.abs(z)<bridgeHalf)return 'grate';
  return 'concrete';
 };
 engine.surfaceMovement=dt=>{
  if(phase!=='walk'&&phase!=='top'){foley.reset();return;}
  const p=engine.camera.position,x=p.x,z=p.z,ground=!airborne();
  walk(dt);
  if(ground&&!airborne())foley.walkSegment(x,z,p.x,p.z,footSurface);
  else foley.reset();
 };
 engine.surfaceJump=()=>{if(phase==='walk'||phase==='top')jump();};
 engine.surfaceAirborne=()=>['walk','top'].includes(phase)&&airborne();
 engine.setTaskProvider(()=>phase==='loading'?rocketName+' wird geladen …':phase==='error'?error:phase==='ride'?'Schau dich während der Fahrt zur '+rocketName+' um.':phase==='disembark'?'Steige aus dem Fahrzeug.':phase==='walk'?(falcon?'Gehe ausserhalb der Startrampe zum Aufzug. Betritt ihn von rechts.':'Gehe um die Triebwerke herum zum Aufzug im Startturm.'):phase==='lift'?'Schau während der Fahrt zur Raketenspitze hinaus.':phase==='top'?(!modern?'Gehe über den Steg in die Saturn V.':'Gehe über den Steg in die Rakete.'):phase==='launch'?(marsSls?'SLS Artemis · Start zur Marsmission.':starship?(destination==='finale'?'Starship-Start · Reise zu den Galaxien und zum Schwarzen Loch.':'Starship-Start von der Erde · anschliessend Marsmission.'):shuttle?'Space Shuttle · Start zur ISS.':falcon?'Falcon 9 · Start zur Marsmission.':'Artemis-Start (Orion) · Erdorbit.'):'');
 let launchT=0,launchStamp=null,soundDelay=0,launchAudioWait=0,launchStarted=false;
 const cinematicTime=t=>marsSls?marsSlsVisualTime(t):shuttle?shuttleVisualTime(t):t,endTime=shuttle?SHUTTLE_END:LAUNCH_END_SECONDS;const plume=modern?createLaunchPlume(root,rocket,{starship,shuttle,falcon,mountY,slsYaw:marsSls?PI/2:0}):null;
 const visuals=installLaunchVisuals(engine,root,{modern,mountY,variant,landscape});
 const budget=installRenderBudget(engine,{sun});let shadowClock=0,shadowPhase='';
 const launchSound=marsSls?createArtemisLaunchSound(engine,{recordingName:'Artemis I · Originalaufnahme',allowFallback:false,ignition:0,load:async ctx=>{
  const r=await fetch(MARS_SLS_AUDIO);if(!r.ok)throw Error('HTTP '+r.status);return ctx.decodeAudioData(await r.arrayBuffer());
 }}):shuttle?createShuttleLaunchAudio(engine):sls?createArtemisLaunchSound(engine):(starship||falcon)?createRecordedRocketStartSound(engine):null;
 engine.surfaceFrame=dt=>{
  if(engine.state!=='playing'){foley.wind(0);foley.reset();narration?.update(false,false);transferAudio.update(null);liftStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;launchStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;launchSound?.update(launchT,false);return;}
  shadowClock+=dt;if(phase!==shadowPhase||shadowClock>=1/12&&['ride','disembark','lift','launch'].includes(phase)){sun.shadow.needsUpdate=true;engine.renderer.shadowMap.needsUpdate=true;shadowClock=0;shadowPhase=phase;}
  landscape?.update(dt,phase==='launch'?launchStateAt(cinematicTime(launchT)):null);
  if(phase!=='ride'&&phase!=='lift')transferAudio.update(null);
  if(phase==='ride'){
   launchSound?.prepare();
   // Give the local 27-second speech a chance to decode before departing.
   // A missing or slow audio file must never block the 30-second ride.
   if(elapsed===0&&narration&&!narration.ready&&audioWait<4){audioWait+=dt;return;}
   narration?.update(true,true);transferAudio.update('buggy',elapsed,.24*Math.min(1,elapsed*2+.1,(RIDE_SECONDS-elapsed)*.55));
   cartOld.copy(cart.position);elapsed=Math.min(RIDE_SECONDS,elapsed+dt);ride(elapsed,cart.position);
   const d=cart.position.distanceTo(cartOld);for(const w of wheels)w.rotation.x-=d/.43;
   seatOffset.set(.28,1.82+.017*Math.sin(elapsed*10),.12).applyAxisAngle(rideAxis,facing);engine.camera.position.copy(cart.position).add(seatOffset);engine.applyView();
   if(elapsed===RIDE_SECONDS){narration?.update(false,false);phase='disembark';disembarkFrom=engine.camera.position.clone();disembarkT=0;transferAudio.update(null);gate(gates[1],0);gate(gates[0],1);}
  }
  if(phase==='disembark'){
   disembarkT=Math.min(1,disembarkT+dt/1.15);const u=disembarkT*disembarkT*(3-2*disembarkT);
   engine.camera.position.copy(disembarkFrom).lerp(aim.set(end.x+2.0,eyeHeight,end.z),u);
   engine.camera.position.y+=.08*Math.sin(disembarkT*PI*2);engine.applyView();
   if(disembarkT===1)phase='walk';
  }
  if(phase==='lift'){
   const ls=engine.lastFrame;const ld=liftStamp!==null&&Number.isFinite(ls)?Math.max(0,(ls-liftStamp)/1000):dt;liftStamp=Number.isFinite(ls)?ls:null;liftT+=ld;const lift=liftTimeline(liftTo-liftFrom,liftT),old=liftHeight;liftHeight=liftFrom+lift.distance;
   car.position.y=liftHeight;engine.camera.position.y+=liftHeight-old;engine.applyView();
   gate(gates[1],lift.closing);gate(gates[0],1-lift.opening);
   liftStatus=({close:'Tür schliesst',start:'Motor startet',travel:'Aufwärts · '+LIFT_SPEED+' m/s',brake:'Bremst',open:'Tür öffnet',done:'Angekommen'})[lift.phase];
   transferAudio.update(lift.phase==='done'?null:lift.phase,lift.offset,.46);
   if(lift.phase==='done'){phase='top';gate(gates[0],0);gate(gates[1],1);}
  }
  display.set(liftHeight,liftStatus);
  foley.wind(phase==='lift'||phase==='top'?Math.max(0,engine.camera.position.y-eyeHeight):0);
  if(phase==='top'&&engine.camera.position.x<bridgeMin+(modern?.18:.11)&&Math.abs(engine.camera.position.z)<.82){
   foley.wind(0);foley.reset();if(modern){phase='launch';launchT=0;launchStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;const viewX=shuttle?84:falcon||marsSls?76:96,viewZ=shuttle?112:falcon||marsSls?116:155;engine.camera.position.set(viewX*1.25,7,viewZ*1.25);soundDelay=Math.hypot(viewX,7-mountY,viewZ)/343;engine.camera.lookAt(0,mountY+rocketHeight*.50,0);engine.yaw=engine.camera.rotation.y;engine.pitch=engine.camera.rotation.x;if(marsSls){plume.update(cinematicTime(0),0,engine.camera);launchSound.update(0,true);}return;}
   else{phase='boarded';engine.surfaceMovement=null;onBoard();}
  }
  if(phase==='launch'){
   // Engine dt is capped at 50 ms for player physics. Use the actual frame
   // timestamp for this timed cinematic, so slow graphics do not delay the launch cue.
   const stamp=engine.lastFrame,delta=launchStamp!==null&&Number.isFinite(stamp)?Math.max(0,(stamp-launchStamp)/1000):dt;
   launchStamp=Number.isFinite(stamp)?stamp:null;
   // Shuttle only: give local audio a brief last chance to decode at the pad.
   // Normally both were fully loaded during the 30-second approach.
   if(shuttle&&!launchStarted){
    launchSound.prepare();launchAudioWait+=delta;
    if(!launchSound.settled&&engine.audio?.ctx?.state==='running'&&launchAudioWait<3.5)return;
    launchStarted=true;launchSound.update(0,true);return;
   }
   const previous=cinematicTime(launchT);launchT=Math.min(endTime,launchT+delta);
   const visualT=cinematicTime(launchT),state=launchStateAt(visualT);
   rocket.position.y=mountY+state.height;
   // Withdraw the access bridge and service arms while the rocket is still
   // on its pad. No change to player interaction or the launch duration.
   if(marsSls){
    const retraction=THREE.MathUtils.smoothstep(launchT,10,14.7);
    crewBridge.position.x=6.55*retraction;
    for(const arm of tower.userData.slsServiceArms)arm.rotation.y=-PI/2*retraction;
   }
   // Observe the pad at ignition, then follow the ascent on the original animation path.
   engine.camera.lookAt(0,mountY+rocketHeight*.46+state.height*.94,0);
   const startSim=Math.max(previous,visualT-2);let sim=startSim;
   while(sim<visualT-1e-9){const step=Math.min(.05,visualT-sim);sim+=step;plume.update(sim,step,engine.camera,sim>=visualT-1e-9);}
   if(sim===startSim)plume.update(visualT,0,engine.camera);
   visuals.update(visualT,state,plume);
   // No distance-based delay on the synchronised Shuttle recording.
   launchSound.update(marsSls||shuttle?launchT:Math.max(0,launchT-soundDelay),true);
   if(state.finished){launchSound.update(launchT,false);phase='boarded';engine.surfaceMovement=null;onBoard();}
  }
 };
 engine.setCleanup(()=>{budget.dispose();narration?.dispose();transferAudio.dispose();foley.dispose();launchSound?.dispose();plume?.dispose();visuals.dispose();rocketVisualMaterials.dispose();landscape?.dispose();loading.stop();scene.background=old.bg;scene.fog=old.fog;engine.camera.far=old.far;engine.camera.updateProjectionMatrix();engine.ambientLight.intensity=old.a;engine.mainLight.intensity=old.m;engine.fillLight.intensity=old.f;engine.portalParts.forEach(({object})=>object.visible=true);});
 return {get phase(){return phase;},get elapsed(){return elapsed;},get liftHeight(){return liftHeight;},get launchTime(){return launchT;},get launchState(){return launchStateAt(cinematicTime(launchT));}};
}

export function buildSlsTransfer(engine,onBoard,options={}){return buildSaturnTransfer(engine,onBoard,{...options,variant:"sls"});}

export function buildStarshipTransfer(engine,onBoard,options={}){return buildSaturnTransfer(engine,onBoard,{...options,variant:'starship'});}

export function buildShuttleTransfer(engine,onBoard,options={}){return buildSaturnTransfer(engine,onBoard,{...options,variant:'shuttle'});}

export function buildFalconTransfer(engine,onBoard,options={}){return buildSaturnTransfer(engine,onBoard,{...options,variant:'falcon'});}

// Only the Level 5 -> 6 interlude uses the newly submitted SLS.
export function buildMarsSlsTransfer(engine,onBoard,options={}){return buildSaturnTransfer(engine,onBoard,{...options,variant:"mars-sls"});}
