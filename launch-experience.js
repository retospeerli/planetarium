// Non-persistent Apollo interlude. A spatial reconstruction of the 1969
// Kennedy Space Center launch pad, not a surveyed reproduction of Pad 39A.
// Metres throughout: uploaded Saturn V is 363 ft (110.6424 m) high, not a miniature.
import {THREE,EYE} from './engine.js?v=5.25';
import {startModelLoading} from './model-loader.js?v=1.15';
import {installPlanetPhysics} from './habitat-base.js?v=1.68';
import {createKennedyNarration} from './moon-audio.js?v=1.53';
import {createMarsKit,V,PI} from './mars-render.js?v=1.62';
import {createKennedyMaterials,buildKennedyLandscape} from './kennedy-landscape201.js?v=2.01';
import {detailKennedyStructures,detailModernLaunchStructures,batchKennedyStatics} from './kennedy-structures.js?v=1.62';
import {createLaunchPlume,launchStateAt,LAUNCH_END_SECONDS} from './launch-plume.js?v=1.96';
import {prepareRocketMaterials,installLaunchVisuals} from './launch-visual201.js?v=2.01';
import {createTransferAudio,liftTimeline,LIFT_SPEED,makeLiftDisplay} from './launch-audio196.js?v=1.96';
import {colorShuttleExternalTank} from './shuttle-tank179.js?v=1.79';
import {createRecordedRocketStartSound,createArtemisLaunchSound} from './launch-sound.js?v=1.79';
export const RIDE_SECONDS=30, SATURN_HEIGHT=363*.3048, ROCKET_FILE='./assets/models/apollo/saturn_v_-_nasa.glb';
// NASA nominal height, including the launch escape system. One scene unit = 1 m.
// Reference body height is distinct from first-person eye height.
export const SATURN_SCALE_RATIO=63, SATURN_PLAYER_HEIGHT=SATURN_HEIGHT/SATURN_SCALE_RATIO, SATURN_EYE_HEIGHT=SATURN_PLAYER_HEIGHT-.12;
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
export function ridePosition(t){const f=clamp(t/RIDE_SECONDS,0,1),u=f*f*(3-2*f);return V(82*(1-u)+10*u,0,188*(1-u)+23*u);}
export function buildSaturnTransfer(engine,onBoard,{loadModels=startModelLoading,variant="saturn",destination="mars",createNarration=createKennedyNarration}={}){
 const starship=variant==="starship",sls=variant==="sls",shuttle=variant==="shuttle",falcon=variant==="falcon",modern=starship||sls||shuttle||falcon;
 const rocketName=starship?"Starship / Super Heavy":sls?"SLS / Artemis II":shuttle?"Space Shuttle":falcon?"Falcon 9":"Saturn V",rocketFile=starship?STARSHIP_FILE:sls?SLS_FILE:shuttle?SHUTTLE_FILE:falcon?FALCON_FILE:ROCKET_FILE,rocketHeight=starship?STARSHIP_HEIGHT:sls?SLS_HEIGHT:shuttle?SHUTTLE_HEIGHT:falcon?FALCON_HEIGHT:SATURN_HEIGHT;
 const mountY=starship?16:falcon?FALCON_MOUNT:PLATFORM+.18;
 const eyeHeight=modern?EYE:SATURN_EYE_HEIGHT,bodyHeight=modern?EYE+.12:SATURN_PLAYER_HEIGHT;
 const narration=modern?null:createNarration(engine.audio?.ctx);
 let audioWait=0;
 const LIFT_X=starship?22:shuttle?20:falcon?21:modern?17:14,LIFT_Z=0,TOP=starship?mountY+104*STARSHIP_HEIGHT/120:shuttle?34.0:falcon?mountY+60:modern?89.5:103.0;
 engine.setPlanetariumMode(true);engine.setMainTableVisible(false);engine.portalParts.forEach(({object})=>object.visible=false);engine.interactionReach=2.4;
 const scene=engine.scene,old={bg:scene.background,fog:scene.fog,far:engine.camera.far,a:engine.ambientLight.intensity,m:engine.mainLight.intensity,f:engine.fillLight.intensity};
 engine.camera.far=1800;engine.camera.updateProjectionMatrix();engine.ambientLight.intensity=engine.mainLight.intensity=engine.fillLight.intensity=0;
 scene.background=new THREE.Color(modern?0x8eb6d5:0xa4becf);scene.fog=new THREE.FogExp2(modern?0xb8cddd:0xa4becf,.00078);
 const root=new THREE.Group();root.name=(starship?'Starbase · Texas':'Kennedy Space Center')+' · '+rocketName;engine.add(root,{solid:false});
 const k=createMarsKit(engine,{root},{weathered:false}),{M,mat,b,slab,cyl,rod,group,mesh,bolt,screen,light}=k;
 const historical=createKennedyMaterials(engine);
 const red=modern?historical.galv:historical.red,redDark=modern?historical.dark:historical.redDark,galv=historical.galv,dark=historical.dark;
 const w=M(0xf2e9d5,{roughness:.69});
 const hemi=new THREE.HemisphereLight(0xdceeff,0x8e8870,1.12),sun=new THREE.DirectionalLight(0xfff4da,2.70);sun.position.set(-135,170,75);sun.target.position.set(0,40,0);root.add(hemi,sun,sun.target);
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-85,right:85,top:105,bottom:-85,near:1,far:430});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.045;sun.shadow.bias=-.00012;
 const ride=t=>{if(!falcon)return ridePosition(t);const f=clamp(t/RIDE_SECONDS,0,1),u=f*f*(3-2*f);return V(82*(1-u)+20.5*u,0,188*(1-u)+16*u);};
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
 const rocket=group(root,0,mountY,0),padAnchor=group(root);rocket.name=rocketName;padAnchor.name="Originale Falcon-9-Startrampe";
 let phase='loading',error='',elapsed=0,disembarkT=0,disembarkFrom=null,liftHeight=START,liftFrom=START,liftTo=TOP,liftT=0,liftStamp=null;
 const rocketVisualMaterials=prepareRocketMaterials(variant);
 const ex={pivot:rocket,meta:{name:rocketName,file:rocketFile,lifeSize:true,fit:'height',size:rocketHeight,groundModel:true,rotateY:shuttle?-PI/2:0,...(falcon?{worldScale:1}:{})},status:{refresh(msg,failed){if(failed){error=msg;phase='error';}}},onModelLoaded(gltf){if(shuttle)colorShuttleExternalTank(gltf);rocketVisualMaterials.apply(gltf);if(falcon){const flight=gltf.scene.getObjectByName('Falcon9_Rocket'),pad=gltf.scene.getObjectByName('Falcon9_LaunchPad');if(!flight||!pad)throw Error('Falcon 9: getrennte Flug- und Rampengruppen fehlen');rocket.add(flight);flight.position.set(0,0,0);padAnchor.add(pad);ex.modelHolder.removeFromParent();}phase='ride';}};
 const loading=loadModels([ex]);
 // Single red launch umbilical tower, open steel sections, landings, ladder
 // rails, cable trays and articulated service arms based on the Apollo era.
 const tx=LIFT_X,tw=starship?9.0:falcon?3.8:7.1,td=starship?9.0:falcon?3.8:7.7,th=starship?145:shuttle?68:falcon?TOP+3:modern?113:116;
 const tower=group(root,tx,0,LIFT_Z);
 for(const x of [-tw/2,tw/2])for(const z of [-td/2,td/2]){
  b(tower,.46,th,.46,red,x,th/2,z);b(tower,1.2,.25,1.2,galv,x,.13,z);
  for(const dx of [-.40,.40])for(const dz of [-.40,.40])bolt(tower,x+dx,.28,z+dz,'y',.07);
 }
 for(let y=4;y<th;y+=4){
  for(const s of [-1,1]){
   b(tower,tw+.44,.33,.31,red,0,y,s*td/2);if(!(s===-1&&y>TOP-1&&y<TOP+2.7))b(tower,.31,.33,td+.44,red,s*tw/2,y,0);
   if(y+4<th){
    for(const q of [-1,1]){rod(tower,V(q*tw/2,y,s*td/2),V(-q*tw/2,y+4,s*td/2),.10,redDark);if(!(s===-1&&y>TOP-4.1&&y<TOP+2.7))rod(tower,V(s*tw/2,y,q*td/2),V(s*tw/2,y+4,-q*td/2),.095,redDark);}
   }
   b(tower,.60,.55,.60,redDark,s*tw/2,y,td/2);
  }
  if(!falcon&&y%12===4){
   // Ring-shaped floor around the central elevator shaft.
   for(const z of [-2.8,2.8])b(tower,tw+.4,.16,1.7,galv,0,y,z);
   for(const x of [-2.8,2.8])b(tower,1.65,.16,4.0,galv,x,y,0);
   for(const x of [-tw/2,tw/2]){rod(tower,V(x,y+1.06,-td/2),V(x,y+1.06,td/2),.035,galv);for(let z=-td/2;z<=td/2;z+=.8)rod(tower,V(x,y,z),V(x,y+1.06,z),.027,galv);}
   const lm=M(0xf7ecd1,{emissive:0xffe5b7,emissiveIntensity:.8});b(tower,.28,.13,.15,lm,-tw/2+.28,y+.18,td/2-.25);
  }
 }
 for(const y of starship||falcon?[]:shuttle?[13,48]:modern?[18,34,52,69,81]:[19,34,49,66,82,94]){
  const len=modern?(y<52?7.2:12.3):(y<66?7.8:10.5);const a=group(tower,-tw/2+.05,y,-.24);
  b(a,len,.35,1.16,red,-len/2,0,0);
  for(const z of [-.55,.55]){rod(a,V(0,-1.28,z),V(-len,0,z),.075,redDark);rod(a,V(0,.95,z),V(-len,.95,z),.033,galv);for(let x=0;x>-len;x-=.9)rod(a,V(x,0,z),V(x,.95,z),.028,galv);}
 }
 for(const z of [-1.8,1.8]){rod(tower,V(tw/2+.20,0,z),V(tw/2+.20,th,z),.17,galv);}
 if(starship){
  // The real Starbase tower has paired horizontal catch/stacking arms on
  // a vertically guided carriage. This reconstruction stays parked clear
  // of the flight path; it is not a duplicate Apollo umbilical arm array.
  const carriage=group(tower,-tw/2-.85,mountY+62,0);
  b(carriage,1.9,6.2,tw+1.1,galv);
  for(const side of [-1,1]){
   const arm=group(carriage,-.45,0,side*5.5);arm.rotation.y=side*.14;
   b(arm,15.2,.85,1.2,galv,-7.6,.32,0);
   b(arm,15.2,.58,1.0,redDark,-7.6,-1.5,0);
   for(let x=-.7;x>-14.5;x-=1.65){
    for(const z of [-.53,.53])rod(arm,V(x,-1.5,z),V(x-1.55,.32,z),.11,galv);
    b(arm,.17,1.8,1.18,galv,x,-.55,0);
   }
   b(arm,4.3,.44,1.18,redDark,-12.5,.97,0);
   rod(carriage,V(.2,-2.5,side*3.2),V(-4.3,-.7,side*5.5),.26,galv);
  }
  for(const z of [-3.05,3.05])rod(tower,V(-tw/2-.30,0,z),V(-tw/2-.30,th,z),.23,galv);
  const feed=group(tower,-tw/2,mountY+68,-3.2);
  b(feed,12,.92,1.35,redDark,-6,0,0);rod(feed,V(0,-2.4,0),V(-12,0,0),.21,galv);
  b(feed,1.6,1.6,1.65,galv,-12.0,0,0);
  // Narrow access bridge at the crew-entry level; no fictitious Apollo
  // access arms across the lower booster.
 }else if(!falcon){
 // Mast crane on the top of the launch tower.
 b(tower,1.5,5,1.5,redDark,0,th+2.5,0);rod(tower,V(0,th+4,0),V(-15,th+4,0),.17,red);rod(tower,V(0,th+7,0),V(-15,th+4,0),.065,galv);rod(tower,V(-14.5,th+4,0),V(-14.5,th-2,0),.026,dark);
 }
 // Windowed car with actual rails. Doorways on opposite sides line up
 // with the ground entrance and the elevated bridge to the capsule.
 const car=group(root,tx,START,0),L=2.45,H=2.45;
 slab(car,L,.16,L,galv,0,-.08,0,.04);
 const glass=new THREE.MeshPhysicalMaterial({color:0xe8f7ff,transmission:.92,roughness:.05,thickness:.025,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});
 for(const z of [-L/2+.05,L/2-.05]){
  b(car,L,.44,.08,galv,0,.22,z);b(car,L,.21,.08,galv,0,H-.105,z);b(car,L-.14,H-.68,.035,glass,0,1.35,z);
  for(const x of [-L/2+.06,L/2-.06])b(car,.085,H,.085,redDark,x,H/2,z);
  rod(car,V(-L/2+.08,1.0,z),V(L/2-.08,1.0,z),.030,galv);
 }
 b(car,L,.11,L,galv,0,H,0);
 const gates=[-1,1].map(s=>{const g=group(car,s*L/2,0,0);for(const yy of [.34,1.08,2.11])rod(g,V(0,yy,-L/2+.05),V(0,yy,L/2-.05),.035,galv);return g;});
 for(const x of [-1.43,1.43])for(const z of [-1.43,1.43])b(tower,.10,TOP+3,.10,galv,x,(TOP+3)/2,z);
 // Ground entrance from the east, bridge extends west to the capsule.
 const bridgeMin=starship?5.0:shuttle?5.4:falcon?3.14:modern?2.55:2.25,bridgeMax=tx-L/2+.35,bridgeHalf=1.12;
 b(root,bridgeMax-bridgeMin,.17,2*bridgeHalf,galv,(bridgeMin+bridgeMax)/2,TOP-.085,0);
 for(const z of [-bridgeHalf,bridgeHalf]){rod(root,V(bridgeMin,TOP+1.05,z),V(bridgeMax,TOP+1.05,z),.049,galv);for(let x=bridgeMin;x<bridgeMax;x+=.62)rod(root,V(x,TOP,z),V(x,TOP+1.05,z),.035,galv);rod(root,V(bridgeMin,TOP-.35,z),V(bridgeMax,TOP-.35,z),.10,red);}
 const entry=group(root,bridgeMin+.10,TOP,0,PI/2);
 b(entry,2.25,.13,.20,galv,0,2.29,0);
 for(const x of [-1.05,1.05])b(entry,.14,2.3,.20,galv,x,1.15,0);
 const hatch=group(entry,-.94,0,0);slab(hatch,1.88,2.16,.10,w,.94,1.08,0,.06);
 const indicator=M(0x81ad80,{emissive:0x44c46d,emissiveIntensity:1.3});cyl(entry,.085,.058,indicator,.81,1.22,.14,'z');
 const control=group(car,.66,1.18,-1.10);b(control,.22,.32,.09,dark);cyl(control,.073,.06,indicator,0,.035,.074,'z');
 const display=makeLiftDisplay(car,rocketName),transferAudio=createTransferAudio(engine);let liftStatus="Bereit";
 function gate(o,closed){o.visible=closed>.005;o.scale.y=Math.max(.005,closed);o.position.y=H*(1-closed);}
 gate(gates[0],1);gate(gates[1],0);
 const inCar=(x,z)=>Math.abs(x-tx)<L/2-.20&&Math.abs(z)<L/2-.20;
 function beginLift(){if(phase!=='walk'||!inCar(engine.camera.position.x,engine.camera.position.z)||engine.airborne)return;phase='lift';liftFrom=liftHeight;liftTo=TOP;liftT=0;liftStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;gate(gates[0],1);gate(gates[1],0);}
 engine.register(control,{solid:false,interactive:true,hoverHint:'Aufzug starten',onClick:beginLift});
 const requiresHatch=sls;
 let hatchOpen=!requiresHatch,doorProgress=requiresHatch?0:1;
 entry.visible=requiresHatch;
 if(requiresHatch)engine.register(entry,{solid:false,interactive:true,hoverHint:'In die '+rocketName+' einsteigen',onClick(){if(phase==='top')hatchOpen=true;}});
 // Open electric service vehicle, seats, sprung wheels, visible steering.
 const cart=group(root);cart.name='Offenes Besucherfahrzeug';const paint=M(0xe4e6e3,{metalness:.25,roughness:.37}),rubber=M(0x252b2c,{roughness:.84});slab(cart,1.7,.20,3.05,dark,0,.58,0,.09);slab(cart,1.52,.32,.92,paint,0,.83,-.89,.13);slab(cart,1.52,.20,.41,paint,0,.79,1.19,.08);
 const wheels=[];
 for(const x of [-.91,.91])for(const z of [-1.03,1.03]){const w=group(cart,x,.44,z);cyl(w,.43,.24,rubber,0,0,0,'x');cyl(w,.26,.26,galv,0,0,0,'x');for(let j=0;j<6;j++){const a=j*PI/3;bolt(w,Math.sign(x)*.147,.15*Math.sin(a),.15*Math.cos(a),'x',.027);}wheels.push(w);}
 for(const x of [-.50,.50]){slab(cart,.65,.14,.60,dark,x,1.04,.22,.08);const back=slab(cart,.65,.14,.60,dark,x,1.30,.57,.08);back.rotation.x=PI/2-.13;rod(cart,V(x-.33,.83,.52),V(x-.33,1.27,.52),.035,galv);}
 rod(cart,V(-.48,1.02,-.49),V(-.48,1.38,-.29),.035,galv);const sw=mesh(cart,new THREE.TorusGeometry(.18,.027,12,40),dark,-.48,1.40,-.28);sw.rotation.x=-.65;
 for(const x of [-.70,.70]){rod(cart,V(x,.79,.96),V(x,1.12,1.31),.035,galv);rod(cart,V(x,1.12,1.31),V(x,1.12,.75),.033,galv);}
 const direction=end.clone().sub(start);const facing=Math.atan2(-direction.x,-direction.z);
 cart.position.copy(start);cart.rotation.y=facing;
 engine.camera.position.copy(start).add(V(.28,1.82,.1));engine.yaw=facing;engine.pitch=.08;engine.applyView();
 if(modern&&!falcon)detailModernLaunchStructures(root,tower,k,historical,{tw,td,th,TOP,starship});
 else if(!falcon)detailKennedyStructures(root,tower,k,historical,{tw,td,th,TOP});
 batchKennedyStatics(root,new Set([rocket,car,cart,entry,padAnchor]));
 const padFloor=(x,z)=>{
  if(inCar(x,z))return liftHeight;
  if(phase==='top'&&x>=bridgeMin-.12&&x<=bridgeMax+.18&&Math.abs(z)<bridgeHalf)return TOP;
  return 0;
 };
 const base={departure:true,floorAt:padFloor,ceilingAt:()=>Infinity,blocked(x,z,feet){
  if(phase==='top'||phase==='lift'){
   if(feet>20){if(requiresHatch&&x<bridgeMin+.36&&(!hatchOpen||doorProgress<.95))return true;return !(inCar(x,z)||x>=bridgeMin-.12&&x<=bridgeMax+.18&&Math.abs(z)<bridgeHalf-.20);}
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
 engine.surfaceMovement=dt=>{if(phase==='walk'||phase==='top')walk(dt);};
 engine.surfaceJump=()=>{if(phase==='walk'||phase==='top')jump();};
 engine.surfaceAirborne=()=>['walk','top'].includes(phase)&&airborne();
 engine.setTaskProvider(()=>phase==='loading'?rocketName+' wird geladen …':phase==='error'?error:phase==='ride'?'Schau dich während der Fahrt zur '+rocketName+' um.':phase==='disembark'?'Steige aus dem Fahrzeug.':phase==='walk'?(falcon?'Gehe ausserhalb der Startrampe zum Aufzug. Betritt ihn von rechts.':'Gehe um die Triebwerke herum zum Aufzug im Startturm.'):phase==='lift'?'Schau während der Fahrt zur Raketenspitze hinaus.':phase==='top'?(!modern?'Gehe über den Steg in die Saturn V.':hatchOpen?'Gehe über den Steg in die Rakete.':'Gehe über den Steg. Schau dir die Aussicht an und klicke auf die Einstiegstür.'):phase==='launch'?(starship?(destination==='finale'?'Starship-Start · Reise zu den Galaxien und zum Schwarzen Loch.':'Starship-Start von der Erde · anschliessend Marsmission.'):shuttle?'Space Shuttle · Start zur ISS.':falcon?'Falcon 9 · Start zur Marsmission.':'Artemis-Start (Orion) · Erdorbit.'):'');
 let launchT=0,launchStamp=null,soundDelay=0;const plume=modern?createLaunchPlume(root,rocket,{starship,shuttle,falcon,mountY}):null;
 const visuals=installLaunchVisuals(engine,root,{modern,mountY,variant,landscape});
 const launchSound=sls?createArtemisLaunchSound(engine):(starship||shuttle||falcon)?createRecordedRocketStartSound(engine):null;
 engine.surfaceFrame=dt=>{
  if(engine.state!=='playing'){narration?.update(false,false);transferAudio.update(null);liftStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;launchStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;launchSound?.update(launchT,false);return;}
  landscape?.update(dt,phase==='launch'?launchStateAt(launchT):null);
  if(phase!=='ride'&&phase!=='lift')transferAudio.update(null);
  if(phase==='ride'){
   launchSound?.prepare();
   // Give the local 27-second speech a chance to decode before departing.
   // A missing or slow audio file must never block the 30-second ride.
   if(elapsed===0&&narration&&!narration.ready&&audioWait<4){audioWait+=dt;return;}
   narration?.update(true,true);transferAudio.update('buggy',elapsed,.24*Math.min(1,elapsed*2+.1,(RIDE_SECONDS-elapsed)*.55));
   const old=cart.position.clone();elapsed=Math.min(RIDE_SECONDS,elapsed+dt);cart.position.copy(ride(elapsed));
   const d=cart.position.distanceTo(old);for(const w of wheels)w.rotation.x-=d/.43;
   const seat=V(.28,1.82+.017*Math.sin(elapsed*10),.12).applyAxisAngle(V(0,1,0),facing);engine.camera.position.copy(cart.position).add(seat);engine.applyView();
   if(elapsed===RIDE_SECONDS){narration?.update(false,false);phase='disembark';disembarkFrom=engine.camera.position.clone();disembarkT=0;transferAudio.update(null);gate(gates[1],0);gate(gates[0],1);}
  }
  if(phase==='disembark'){
   disembarkT=Math.min(1,disembarkT+dt/1.15);const u=disembarkT*disembarkT*(3-2*disembarkT);
   engine.camera.position.copy(disembarkFrom).lerp(V(end.x+2.0,eyeHeight,end.z),u);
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
  if(hatchOpen){doorProgress=Math.min(1,doorProgress+dt*.9);hatch.rotation.y=-PI/2*doorProgress;}
  if(phase==='top'&&(!requiresHatch||(hatchOpen&&doorProgress>.92))&&engine.camera.position.x<bridgeMin+(modern?.18:.11)&&Math.abs(engine.camera.position.z)<.82){
   if(modern){phase='launch';launchT=0;launchStamp=Number.isFinite(engine.lastFrame)?engine.lastFrame:null;engine.camera.position.set(shuttle?84:falcon?76:96,7,shuttle?112:falcon?116:155);soundDelay=engine.camera.position.distanceTo(V(0,mountY,0))/343;engine.camera.lookAt(0,mountY+rocketHeight*.50,0);engine.yaw=engine.camera.rotation.y;engine.pitch=engine.camera.rotation.x;return;}
   else{phase='boarded';engine.surfaceMovement=null;onBoard();}
  }
  if(phase==='launch'){
   // Engine dt is capped at 50 ms for player physics. Use the actual frame
   // timestamp for this timed cinematic, so slow graphics do not delay T+8/T+15.
   const stamp=engine.lastFrame,delta=launchStamp!==null&&Number.isFinite(stamp)?Math.max(0,(stamp-launchStamp)/1000):dt;
   launchStamp=Number.isFinite(stamp)?stamp:null;
   const previous=launchT;launchT=Math.min(LAUNCH_END_SECONDS,launchT+delta);const state=launchStateAt(launchT);
   rocket.position.y=mountY+state.height;
   // Observe the pad at ignition and follow the ascent only after T+15 s.
   engine.camera.lookAt(0,mountY+rocketHeight*.46+state.height*.94,0);
   const startSim=Math.max(previous,launchT-2);let sim=startSim;
   while(sim<launchT-1e-9){const step=Math.min(.05,launchT-sim);sim+=step;plume.update(sim,step,engine.camera,sim>=launchT-1e-9);}
   if(sim===startSim)plume.update(launchT,0,engine.camera);
   visuals.update(launchT,state,plume);
   launchSound.update(Math.max(0,launchT-soundDelay),true);
   if(state.finished){launchSound.update(launchT,false);phase='boarded';engine.surfaceMovement=null;onBoard();}
  }
 };
 engine.setCleanup(()=>{narration?.dispose();transferAudio.dispose();launchSound?.dispose();plume?.dispose();visuals.dispose();rocketVisualMaterials.dispose();landscape?.dispose();loading.stop();scene.background=old.bg;scene.fog=old.fog;engine.camera.far=old.far;engine.camera.updateProjectionMatrix();engine.ambientLight.intensity=old.a;engine.mainLight.intensity=old.m;engine.fillLight.intensity=old.f;engine.portalParts.forEach(({object})=>object.visible=true);});
 return {get phase(){return phase;},get elapsed(){return elapsed;},get liftHeight(){return liftHeight;},get launchTime(){return launchT;},get launchState(){return launchStateAt(launchT);}};
}

export function buildSlsTransfer(engine,onBoard,options={}){return buildSaturnTransfer(engine,onBoard,{...options,variant:"sls"});}

export function buildStarshipTransfer(engine,onBoard,options={}){return buildSaturnTransfer(engine,onBoard,{...options,variant:'starship'});}

export function buildShuttleTransfer(engine,onBoard,options={}){return buildSaturnTransfer(engine,onBoard,{...options,variant:'shuttle'});}

export function buildFalconTransfer(engine,onBoard,options={}){return buildSaturnTransfer(engine,onBoard,{...options,variant:'falcon'});}
