import {THREE,box} from './engine.js?v=5.25';
import {panel} from './astro-room.js?v=1.15';
import {pairTrial,FALL_HEIGHT,EARTH_G} from './fall-physics.js?v=1.22';
import {showLocalVideo,DROP_VIDEO} from './local-video.js?v=1.22';
const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const mat=(color,more={})=>new THREE.MeshStandardMaterial({color,roughness:.62,...more});
function cyl(r,h,m,x=0,y=0,z=0,r2=r){const o=new THREE.Mesh(new THREE.CylinderGeometry(r2,r,h,18),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o;}
function label(root,w,h,text,x,y,z,yaw=0){const p=panel(w,h,text);p.mesh.position.set(x,y,z);p.mesh.rotation.y=yaw;root.add(p.mesh);return p;}
function collider(engine,o){o.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(o));}

// Geological hammer, 33 cm, and an organic 29 cm feather. The mesh origin is
// at the lowest point of the object, so all trials use the same release height.
export function makeDropPair(parent){
 const hammer=new THREE.Group();hammer.name='Geologenhammer';
 const steel=mat(0x929ca0,{metalness:.78,roughness:.27}),rubber=mat(0x24323a),shaft=mat(0x70818a,{metalness:.6});
 hammer.add(cyl(.022,.23,shaft,0,.145,0),cyl(.028,.145,rubber,0,.073,0));
 for(let i=0;i<6;i++)hammer.add(cyl(.029,.006,rubber,0,.02+i*.021,0));
 const head=new THREE.Group();head.position.y=.280;head.add(box(.18,.056,.055,steel,-.015,0,0),box(.072,.096,.078,steel,-.10,0,0));
 const pick=new THREE.Mesh(new THREE.ConeGeometry(.028,.135,5),steel);pick.rotation.z=-Math.PI/2;pick.position.x=.11;head.add(pick);hammer.add(head);
 const feather=new THREE.Group();feather.name='Feder';
 const rachis=mat(0xcab391),featherMat=mat(0xd4c6ae,{side:THREE.DoubleSide,roughness:.95});
 feather.add(cyl(.0024,.285,rachis,0,.146,0,.0009));
 // Curved vane with individual barbs (rather than a rectangular sprite).
 const positions=[],colors=[];const c1=new THREE.Color(0xd9c9ad),c2=new THREE.Color(0x9b8870);
 for(const sign of [-1,1])for(let i=0;i<46;i++){
  const t=i/46,y=.048+t*.223,width=(sign===1?.039:.033)*Math.sin(Math.PI*(.11+t*.89))**.72;
  const outerY=Math.min(.284,y+.024*(1-t)+.005);const color=c1.clone().lerp(c2,.25+.45*(i%5===0));
  const a=v(0,y,0),b=v(sign*width*.58,y+.016,.003*Math.sin(t*Math.PI)),c=v(sign*width,outerY,.008*Math.sin(t*Math.PI));
  const a2=a.clone().add(v(0,.0047,0)),c2v=c.clone().add(v(0,.002,0));
  for(const q of [a,b,c,a,a2,b,b,a2,c2v,b,c2v,c]){positions.push(q.x,q.y,q.z);colors.push(color.r,color.g,color.b);}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();featherMat.vertexColors=true;const vane=new THREE.Mesh(geo,featherMat);vane.castShadow=true;feather.add(vane);
 parent.add(hammer,feather);hammer.traverse(o=>{if(o.isMesh)o.castShadow=true;});feather.traverse(o=>{if(o.isMesh)o.castShadow=true;});
 return {hammer,feather};
}
const names=['hammer','feather'];
function movePair(pair,positions,yaw=0){names.forEach((k,i)=>{pair[k].position.copy(positions[i]);pair[k].rotation.set(0,yaw,0);});}
function pickable(pair,on){for(const k of names)pair[k].traverse(o=>{if(o.isMesh)o.raycast=on?THREE.Mesh.prototype.raycast:()=>{};});}

// Level 3: Earth laboratory, one sealed transparent tube. First release
// under ambient pressure, then evacuate the tube with the physical pump.
// Gravity and release height remain identical throughout the experiment.
export function buildDropChambers(engine,parent,{x=-3.9,z=-17.55,lockedMessage='Beantworte zuerst die Frage am Ausgang.',onComplete}){
 const g=new THREE.Group();g.name='Fallröhre und Vakuumpumpe';g.position.set(x,0,z);parent.add(g);
 const steel=mat(0x80939e,{metalness:.55}),dark=mat(0x24343d),glass=mat(0x9bcade,{side:THREE.DoubleSide,transparent:true,opacity:.08,depthWrite:false}),lamp=mat(0xb1d8e5,{emissive:0x6baabb,emissiveIntensity:.8});
 const podium=box(2.76,.24,1.20,dark,0,.12,0);g.add(podium);collider(engine,podium);
 const tube=new THREE.Group();tube.name='Fallröhre · Hammer und Feder';tube.position.set(-.56,.24,0);g.add(tube);
 tube.add(cyl(.70,.10,steel,0,.05),cyl(.70,.10,steel,0,1.99),cyl(.62,.045,dark,0,.10));
 const shell=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,1.85,80,1,true),glass);shell.position.y=1.03;shell.castShadow=false;tube.add(shell);
 for(const y of [.13,1.94]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.025,10,80),steel);ring.rotation.x=Math.PI/2;ring.position.y=y;tube.add(ring);}
 for(const xx of [-.66,.66])tube.add(cyl(.023,1.9,steel,xx,1.04,-.12));
 tube.add(box(1.12,.035,.10,lamp,0,1.91,0));
 const pair=makeDropPair(tube),base=.125;
 const title=label(tube,1.40,.24,['FALLRÖHRE','g = 9,81 m/s²'],0,2.18,.35);
 const data=label(tube,1.44,.25,'GESPERRT',0,.22,.69);
 const pump=new THREE.Group();pump.name='Vakuumpumpe';pump.position.set(.82,.24,0);g.add(pump);
 pump.add(box(.86,.14,.86,dark,0,.07),box(.72,.52,.65,steel,0,.40),cyl(.24,.56,dark,0,.65,0));
 for(let i=0;i<5;i++)pump.add(box(.52,.035,.045,dark,0,.30+i*.08,.35));
 const hose=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-.35,.53,-.14),v(-.49,.72,-.35),v(-.69,.73,-.48),v(-.92,.45,-.45)]),24,.035,10,false),dark);pump.add(hose);
 const pressure=label(pump,.87,.28,['DRUCK','1013 hPa'],0,1.20,.31);
 const switchBase=box(.37,.16,.12,dark,0,.90,.32),switchButton=box(.25,.12,.09,mat(0xb83d2c,{emissive:0x803020,emissiveIntensity:.12}),0,.90,.40);pump.add(switchBase,switchButton);
 const pumpLabel=label(pump,.88,.16,'PUMPE EINSCHALTEN',0,.75,.38);
 const state={enabled:false,air:false,vacuum:false,evacuating:false,evacuated:false,pressure:1013};
 let t=0,pumpTime=0,nextHum=0,running=false,hit=false,notified=false,trial=null,lastLabel='GESPERRT',lastPressure=1013;
 const ready=()=>movePair(pair,[v(-.32,base+FALL_HEIGHT,0),v(.32,base+FALL_HEIGHT,0)]);
 function readyLabel(){return !state.enabled?'GESPERRT':!state.air?'ANKLICKEN · MIT LUFT':!state.evacuated?'PUMPE EINSCHALTEN':'ANKLICKEN · VAKUUM';}
 const setData=(next)=>{data.refresh(next);lastLabel=Array.isArray(next)?next.join('|'):next;};
 ready();
 function begin(){
  if(!state.enabled){engine.showInteractionNotice(lockedMessage);return;}
  if(running||state.evacuating)return;
  if(state.air&&!state.evacuated){engine.showInteractionNotice('Evakuiere die Fallröhre mit der Vakuumpumpe.');return;}
  if(state.vacuum)return;
  trial=pairTrial({air:!state.evacuated,g:EARTH_G});t=0;running=true;hit=false;ready();setData('FALLVERSUCH LÄUFT');
 }
 function evacuate(){
  if(!state.enabled||!state.air||running){engine.showInteractionNotice('Führe zuerst den Fallversuch mit Luft durch.');return;}
  if(state.evacuated||state.evacuating)return;
  pumpTime=0;nextHum=.4;state.evacuating=true;switchButton.material.color.setHex(0x279a55);switchButton.material.emissive.setHex(0x186a36);pumpLabel.refresh('PUMPE LÄUFT');setData('EVAKUIEREN …');
  engine.audio.tone(110,80,.40,.075,'triangle');
 }
 engine.register(tube,{solid:false,interactive:true,hoverHint:'Hammer und Feder fallen lassen',onClick:begin});
 engine.register(pump,{solid:false,interactive:true,hoverHint:'Vakuumpumpe einschalten',onClick:evacuate});
 collider(engine,tube);collider(engine,pump);
 return {root:g,state,tube,pump,pair,begin,evacuate,enable(){state.enabled=true;},update(dt){
  if(state.evacuating){
   pumpTime+=dt;if(pumpTime>=nextHum&&pumpTime<4){nextHum+=.4;engine.audio.tone(100,95,.39,.045,'triangle');}state.pressure=pumpTime>=4?0:Math.round(1013*Math.exp(-2.1*pumpTime));
   if(state.pressure!==lastPressure){lastPressure=state.pressure;pressure.refresh(['DRUCK',state.pressure===0?'≈ 0 hPa':state.pressure+' hPa']);}
   if(pumpTime>=4){state.evacuating=false;state.evacuated=true;pumpLabel.refresh('VAKUUM BEREIT');ready();setData('ANKLICKEN · VAKUUM');}return;
  }
  if(!running){if(state.enabled&&!state.air&&lastLabel!==readyLabel())setData(readyLabel());return;}
  t+=dt;for(const k of names){pair[k].position.y=base+trial.at(t,k);if(!state.evacuated&&k==='feather'&&t<trial.times.feather){pair[k].rotation.y=.55*Math.sin(t*7);pair[k].rotation.z=.25*Math.sin(t*5);pair[k].position.x=.32+.045*Math.sin(t*5);}else if(k==='feather'){pair[k].rotation.y=0;pair[k].rotation.z=0;pair[k].position.x=.32;}}
  if(!hit&&t>=trial.times.hammer){hit=true;if(!state.evacuated)engine.audio.play('drop');}
  if(trial.complete(t)){running=false;state[state.evacuated?'vacuum':'air']=true;setData(['Hammer '+trial.times.hammer.toFixed(2)+' s','Feder '+trial.times.feather.toFixed(2)+' s']);if(state.vacuum&&!notified){notified=true;onComplete();}}
 }};
}

// Level 4: actual portable objects, interior drop, vacuum-safe staging in
// the existing airlock, then a second release on the real lunar ground.
export function buildLunarDrop(engine,world,base,{inCabin,inAirlock,isVacuum,wearingSuit,notice,onComplete,impact,canPlace}){
 const parent=base.root,F=base.floorAt(0,25),steel=mat(0x84949c,{metalness:.48}),dark=mat(0x273b44),white=mat(0xe0e5e5);
 const desk=new THREE.Group();desk.name='Fallversuch · Labor';desk.position.set(-8.45,F,28.65);desk.rotation.y=Math.PI/2;parent.add(desk);
 const bench=box(1.80,.78,.92,white,0,.39,0);desk.add(bench,box(1.86,.07,.96,steel,0,.815,0));collider(engine,bench);
 const computer=new THREE.Group();computer.name='Video · Hammer und Feder';computer.position.set(0,1.30,-.30);desk.add(computer);computer.add(box(1.25,.68,.08,dark),box(.12,.16,.08,steel,0,-.40,0));const screen=label(computer,1.19,.62,['VOR DEM VERSUCH','VIDEO ANSEHEN'],0,0,.05);
 const tray=new THREE.Group();tray.position.set(0,.86,.15);desk.add(tray);tray.add(box(1.36,.045,.47,dark,0,.022,0));
 const pair=makeDropPair(world.root);const p0=tray.localToWorld(v(-.34,.052,0)),p1=tray.localToWorld(v(.34,.052,0));movePair(pair,[p0,p1],Math.PI/2);
 // Narrow staging shelf on the opposite side to the suit niche, inside lock.
 const shelf=new THREE.Group();shelf.name='Ablage · Schleuse';shelf.position.set(-.98,F,18.05);parent.add(shelf);const cupboard=box(.43,.73,.94,dark,0,.365,0);shelf.add(cupboard,box(.48,.055,.96,steel,0,.75,0));collider(engine,cupboard);
 const pulseMaterial=new THREE.MeshBasicMaterial({color:0x82d9f5,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
 const shelfPulse=new THREE.Mesh(new THREE.PlaneGeometry(.44,.91),pulseMaterial);
 shelfPulse.rotation.x=-Math.PI/2;shelfPulse.position.y=.781;shelfPulse.visible=false;shelf.add(shelfPulse);
 let pulseTime=0;
 const stagingPositions=[shelf.localToWorld(v(0,.785,-.26)),shelf.localToWorld(v(0,.785,.26))];
 let stage='table',watched=false,insideDone=false,outsideDone=false,stagedForSuit=false,trial=null,elapsed=0,landed=false,video=null,origins=null,dropYaw=0;
 const hint=document.createElement('aside');hint.style.cssText='position:fixed;left:18px;bottom:22px;z-index:12;max-width:min(430px,46vw);background:rgba(12,25,34,.9);color:#eef6fa;border:1px solid #698594;border-radius:8px;padding:9px 12px;font:14px/1.4 system-ui;pointer-events:none;display:none';document.body.append(hint);
 function openVideo(){
  if(engine.dialogOpen||video)return;engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
  video=showLocalVideo({src:DROP_VIDEO,title:'Hammer und Feder · Lernvideo',requireWatched:true,onWatched(){watched=true;screen.refresh(['VIDEO ANGESEHEN','HAMMER UND FEDER']);},onClose(){video=null;engine.dialogOpen=false;engine.syncHUD();if(engine.canMove)engine.captureMouse();}});
 }
 engine.register(computer,{solid:false,interactive:true,hoverHint:'Lernvideo Hammer und Feder',onClick:openVideo});
 function pick(){
  if(stage==='falling'||stage==='held'||stage==='staged'||outsideDone)return;
  if(!watched){notice('Fallversuch','Schau zuerst das Video am Laborcomputer an.');return;}
  if(wearingSuit()&&!insideDone){notice('Fallversuch','Führe den ersten Versuch in der Basis ohne Raumanzug durch.');return;}
  if(stage==='table'&&!inCabin()||stage==='floor'&&!insideDone)return;
  stage='held';pickable(pair,false);engine.select(null);syncShelf();notice('Fallversuch','Hammer und Feder aufgenommen.');
 }
 for(const k of names)engine.register(pair[k],{solid:false,interactive:true,hoverHint:'Hammer und Feder aufnehmen',onClick:pick});
 function stash(){
  if(!needsStaging()||!inAirlock())return;
  stage='staged';stagedForSuit=false;movePair(pair,stagingPositions,Math.PI/2);pickable(pair,true);syncShelf();notice('Fallversuch','Hammer und Feder abgelegt. Ziehe jetzt den Raumanzug an.');
 }
 function needsStaging(){return stage==='held'&&insideDone&&!stagedForSuit&&!outsideDone&&!wearingSuit();}
 engine.register(shelf,{solid:false,interactive:false,hoverHint:'',onClick:stash});
 function syncShelf(active=engine.canMove){
  const needed=needsStaging();
  shelfPulse.visible=needed&&active;
  engine.objects.get(shelf).interactive=needed;
  pulseMaterial.opacity=shelfPulse.visible?.25+.22*(1+Math.sin(pulseTime*4))/2:0;
 }
 function onEquip(value){if(value&&stage==='staged'){stagedForSuit=true;stage='held';pickable(pair,false);engine.select(null);syncShelf();} }
 function allowEquip(value){if(value&&stage==='held'&&!stagedForSuit&&!outsideDone){notice('Fallversuch','Lege Hammer und Feder zuerst auf die Ablage in der Luftschleuse.');return false;}return true;}
 function allowOutside(){if(stage==='held'&&!stagedForSuit){notice('Fallversuch','Lege Hammer und Feder zuerst in der Schleuse ab und ziehe den Raumanzug an.');return false;}return true;}
 function points(distance){
  const p=engine.camera.position,yaw=engine.yaw,forward=v(-Math.sin(yaw),0,-Math.cos(yaw)),right=v(Math.cos(yaw),0,-Math.sin(yaw));
  return [-.34,.34].map(s=>p.clone().addScaledVector(forward,distance).addScaledVector(right,s));
 }
 function release(){
  if(stage!=='held')return false;
  const air=inCabin()&&!wearingSuit(),vacuum=isVacuum()&&wearingSuit()&&stagedForSuit&&insideDone;
  if(!air&&!vacuum){notice('Fallversuch','Lass beide Gegenstände in der Basis oder draussen auf dem Mond gleichzeitig fallen.');return true;}
  const pos=points(1.48);
  if(!pos.every(p=>canPlace(p,air))||Math.abs(base.floorAt(pos[0].x,pos[0].z)-base.floorAt(pos[1].x,pos[1].z))>.04){notice('Fallversuch','Suche eine freie Stelle mit ausreichend Platz vor dir.');return true;}
  if(!air&&outsideDone)return true;
  dropYaw=engine.yaw;origins=pos.map(p=>{p.y=base.floorAt(p.x,p.z);return p;});
  trial=pairTrial({air});elapsed=0;landed=false;stage='falling';pickable(pair,false);
  movePair(pair,origins.map(p=>p.clone().add(v(0,FALL_HEIGHT,0))),dropYaw);engine.pitch=-.46;engine.applyView();return true;
 }
 const oldInput=engine.levelInput;engine.levelInput=e=>stage==='held'&&e.button===2?release():oldInput?.(e)===true;
 function update(dt,active){ 
  pulseTime+=dt;syncShelf(active);
  hint.style.display=stage==='held'&&active&&!engine.dialogOpen&&!engine.labWork?'block':'none';
  if(stage==='held'&&active){
   const poses=points(.98);for(const p of poses)p.y=engine.camera.position.y-.55;movePair(pair,poses,engine.yaw);hint.textContent=insideDone&&!stagedForSuit?'Hammer und Feder · In die Schleuse legen': 'Hammer und Feder · Rechtsklick: fallen lassen';
  }
  if(stage!=='falling'||!active)return;elapsed+=dt;
  names.forEach((k,i)=>{const p=pair[k];p.position.copy(origins[i]);p.position.y+=trial.at(elapsed,k);if(k==='feather'&&trial.times.feather>trial.times.hammer+.1&&elapsed<trial.times.feather){p.position.x+=.035*Math.sin(elapsed*3);p.rotation.y=dropYaw+.55*Math.sin(elapsed*5);p.rotation.z=.25*Math.sin(elapsed*4);}else{p.rotation.y=dropYaw;p.rotation.z=0;}});
  const air=trial.times.feather>trial.times.hammer+.1;
  if(!landed&&elapsed>=trial.times.hammer){landed=true;if(air)impact();}
  if(trial.complete(elapsed)){
   stage='floor';pickable(pair,true);
   if(air){insideDone=true;stagedForSuit=false;notice('Fallversuch','Innenversuch beendet. Hebe beide Gegenstände wieder auf und lege sie in die Schleuse.');}
   else{outsideDone=true;notice('Fallversuch','Aussenversuch beendet. Kehre zur Mondbasis zurück.');onComplete();}
  }
 }
 return {root:desk,pair,shelf,shelfPulse,computer,openVideo,pick,stash,release,onEquip,allowEquip,allowOutside,update,get watched(){return watched;},get insideDone(){return insideDone;},get complete(){return outsideDone;},get stage(){return stage;},
 dispose(){if(video){video.dispose();video=null;engine.dialogOpen=false;}hint.remove();if(engine.levelInput)engine.levelInput=oldInput;}};
}
