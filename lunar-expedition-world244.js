import {aerospaceMaterials,label} from './moon-hardware225.js';
import {THREE,box} from './engine.js?v=5.25';
import {SOLAR_SITES,BONUS_CHEST} from './lunar-expedition.js?v=1.26';
import {showLocalVideo} from './local-video.js?v=1.33';
import {azimuthTurn,SOLAR_YAW_TIME,SOLAR_TRACK_TIME,SMALL_SERVICE_OFFSET} from './lunar-motion.js?v=1.33';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI;
const m=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.63,...extra});
const steel=m(0x8b9ca5,{metalness:.66,roughness:.43}),dark=m(0x28383e,{metalness:.18}),cream=m(0xd8d9d3),gold=m(0xb99552,{metalness:.65}),orange=m(0xb57734),black=m(0x161e21),rubber=m(0x414b4e,{roughness:.95});
const ease=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
function b(root,w,h,d,mat,x,y,z){const o=box(w,h,d,mat,x,y,z);root.add(o);return o;}
function cyl(root,r,h,mat,x,y,z,axis='y'){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,14),mat);o.position.set(x,y,z);if(axis==='x')o.rotation.z=PI/2;if(axis==='z')o.rotation.x=PI/2;o.castShadow=o.receiveShadow=true;root.add(o);return o;}
function rod(root,a,z,r,mat=steel){const d=z.clone().sub(a),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),mat);o.position.copy(a).lerp(z,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());o.castShadow=o.receiveShadow=true;root.add(o);return o;}
function pipe(root,points,r,mat){const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,r,8,false),q=new THREE.Mesh(g,mat);q.castShadow=q.receiveShadow=true;root.add(q);return q;}
function collision(engine,obj){obj.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(obj));}

// Flight-qualified-looking specimen case beside the LEM. The bonus rock
// remains the original GLB throughout the smooth transfer animation.
export function buildBonusCase(engine,world,{bag,wearingSuit,notice,pickup}){
 const root=new THREE.Group();root.name='LEM · Proben-Transportbehälter';root.position.set(BONUS_CHEST.x,world.height(BONUS_CHEST.x,BONUS_CHEST.z),BONUS_CHEST.z);world.root.add(root);
 const body=new THREE.Group();root.add(body);const a=aerospaceMaterials();
 b(body,1.12,.085,.75,a.metal,0,.12,0);b(body,1.08,.42,.075,a.metal,0,.35,-.35);b(body,1.08,.42,.075,a.metal,0,.35,.35);
 for(const x of [-.52,.52]){b(body,.08,.42,.75,a.metal,x,.35,0);b(body,.115,.065,.81,a.satin,x,.57,0);b(body,.13,.07,.82,a.dust,x,.07,0);}
 for(const x of [-.35,.35])for(const z of [-.30,.30])b(body,.15,.09,.15,a.rubber,x,.035,z);
 for(const z of [-.39,.39]){b(body,1.12,.035,.035,a.rubber,0,.57,z);for(const y of [.19,.49])b(body,1.12,.038,.055,a.satin,0,y,z);}
 for(const x of [-.54,.54])b(body,.035,.035,.78,a.rubber,x,.57,0);
 b(body,.94,.035,.60,a.rubber,0,.177,0);for(let i=0;i<9;i++)b(body,.024,.035,.55,a.dark,(i-4)*.102,.21,0);
 const lid=new THREE.Group();lid.position.set(0,.57,-.37);root.add(lid);b(lid,1.13,.075,.76,a.metal,0,.034,.38);b(lid,1.03,.022,.68,a.satin,0,.085,.38);
 for(let i=0;i<5;i++)b(lid,.92,.027,.038,a.satin,0,.104,.12+i*.13);
 for(const x of [-.51,.51])b(lid,.046,.022,.72,a.rubber,x,-.007,.38);
 for(const x of [-.43,.43])cyl(root,.045,.13,a.satin,x,.57,-.38,'x');
 for(const x of [-.32,.32]){b(body,.13,.15,.06,a.dark,x,.47,.406);rod(body,V(x,.43,.44),V(x,.55,.45),.022,a.satin);b(body,.10,.075,.055,a.satin,x,.49,.48);rod(body,V(x-.045,.42,.48),V(x+.045,.42,.48),.016,a.satin);}
 label(body,.54,.13,['APOLLO SAMPLE RETURN CONTAINER','VACUUM SEALED · ALSRC'],0,.34,.395);
 const handle=new THREE.Group();handle.position.set(0,.21,.41);root.add(handle);rod(handle,V(-.13,0,0),V(-.13,.035,.07),.018,a.satin);rod(handle,V(-.13,.035,.07),V(.13,.035,.07),.025,a.rubber);rod(handle,V(.13,.035,.07),V(.13,0,0),.018,a.satin);
 collision(engine,body);
 let pending=null,done=false,phase='idle',t=0,origin=null,end=null;
 function action(){
  if(done){notice('LEM','Bonusprobe sicher verstaut.');return;}
  if(!wearingSuit()){notice('LEM','Der Transportbehälter wird im Raumanzug bedient.');return;}
  if(pending||pickup?.busy)return;
  const ex=[...bag].find(e=>e.meta.bonus);
  if(!ex){notice('LEM','Bringe die entfernte Bonusprobe hierher.');return;}
  pending=ex;bag.delete(ex);ex.state='bonus-transfer';phase='opening';t=0;
  engine.camera.updateMatrixWorld(true,false);origin=engine.camera.localToWorld(V(.28,-.42,-.85));
  end=root.localToWorld(V(0,.22,0));notice('LEM','Transportbehälter wird geöffnet.');
 }
 engine.register(root,{solid:false,interactive:true,allowAfterComplete:true,hoverHint:'',onClick:action});
 function update(dt){
  if(!pending)return;t+=dt;
  if(phase==='opening'){lid.rotation.x=-1.7*ease(t/.65);if(t>=.65){phase='placing';t=0;pending.pivot.visible=true;pending.pivot.position.copy(pending.pivot.parent.worldToLocal(origin.clone()));}}
  else if(phase==='placing'){
   const u=ease(t/1.15),pos=origin.clone().lerp(end,u);pos.y+=.45*Math.sin(PI*u);pending.pivot.position.copy(pending.pivot.parent.worldToLocal(pos));
   if(t>=1.15){pending.pivot.position.copy(pending.pivot.parent.worldToLocal(end.clone()));phase='closing';t=0;}
  }else if(phase==='closing'){
   // Close the original lid smoothly after the specimen has reached the tray.
   lid.rotation.x=t>=.75?0:-1.7*(1-ease(t/.75));
   if(t>=.75){pending.pivot.visible=true;pending.state='bonus-delivered';pending=null;done=true;phase='done';notice('Bonusmission','Die vierte Probe ist im Transportbehälter beim LEM gesichert.');}
  }
 }
 return {root,lid,action,update,get phase(){return phase;},get complete(){return done;},get busy(){return !!pending;}};
}

// Real GLB arrays, three physically located service units. Small arrays have
// a disconnected plug; the large array includes both original damaged and
// intact versions. A cover opens, the connector mates, and the damaged panel
// is replaced by the original intact GLB without inventing a different asset.
export function buildSolarMission(engine,world,{makeModel,wearingSuit,notice,monitor,onComplete}){
 const entries=[],units=[];let video=null,last='',powered=false;
 const refresh=()=>{const count=units.filter(u=>u.phase==='done').length,key=String(count);if(key===last)return;last=key;monitor?.refresh(['SOLARPANELE',count===units.length?'VIDEO ABSPIELEN':count+'/'+units.length+' REPARIERT']);};
 for(const [i,p] of SOLAR_SITES.entries()){
  const large=i===1,rotation=i===2?.4:0,meta={name:'Solarpanel '+(i+1),file:'./assets/models/lunar-base/'+(large?'large_solar_panel_array.glb':'solar_panels.glb'),
    x:p.x,z:p.z,size:p.size,lifeSize:true,fit:'horizontal',yaw:rotation,detailNode:large?11:4,collisionCore:large?[1.45,1.45]:[.9,.9]};
  // Both identical arrays, their service box and the cable sit on the same
  // azimuth turntable. The low foundation stays fixed on the lunar ground.
  // The box is outside the entire swept radius of the tilting solar surface.
  let turntable=null,boxBounds=null,carrierBounds=null,extension=null;
  if(!large){
   const footing=new THREE.Group();footing.position.set(p.x,world.height(p.x,p.z),p.z);world.root.add(footing);
   cyl(footing,1.64,.13,dark,0,.065,0);
   turntable=new THREE.Group();turntable.name='Horizontaler Drehkranz · Solarpanel '+(i+1);turntable.position.y=.23;footing.add(turntable);
   cyl(turntable,1.94,.10,steel,0,-.05,0);cyl(turntable,1.95,.035,cream,0,-.082,0);
   // Radial mounting arm and a low shelf under the displaced service box.
   extension=b(turntable,.81,.10,1.24,steel,0,-.05,-2.31);
   b(turntable,.77,.028,.68,dark,0,.014,-SMALL_SERVICE_OFFSET);
   collision(engine,footing.children[0]);collision(engine,turntable.children[0]);
   carrierBounds=new THREE.Box3().setFromObject(extension);engine.furniture.push(carrierBounds);
   for(let k=0;k<12;k++){const a=k*PI/6;cyl(turntable,.04,.018,dark,1.84*Math.cos(a),.01,1.84*Math.sin(a));}
  }
  const root=new THREE.Group();root.name='Servicegehäuse Solarpanel '+(i+1);
  if(large){root.position.set(p.x,world.height(p.x,p.z),p.z-2.3);world.root.add(root);}
  else{root.position.set(0,.028,-SMALL_SERVICE_OFFSET);turntable.add(root);}
  // Same recessed plug/cable geometry as the Mars solar stations. Scale
  // the cabinet only; the existing rotating foundation remains unchanged.
  const cabinet=new THREE.Group();cabinet.scale.setScalar(.72);root.add(cabinet);
  const base=new THREE.Group();cabinet.add(base);
  b(base,.94,.10,.72,dark,0,.12,0);b(base,.94,.80,.07,steel,0,.56,.325);
  for(const x of [-.435,.435])b(base,.07,.80,.65,steel,x,.56,0);
  b(base,.94,.09,.72,steel,0,.96,0);b(base,1.01,.055,.78,cream,0,1.025,0);
  const hatch=new THREE.Group();hatch.position.set(-.48,.56,-.38);cabinet.add(hatch);
  b(hatch,.96,.76,.055,cream,.48,0,0);rod(hatch,V(.78,-.10,-.06),V(.78,.12,-.06),.023);
  const led=m(0x9e3229,{emissive:0xb53121,emissiveIntensity:.7});cyl(base,.032,.024,led,.30,.963,-.37,'z');
  cyl(base,.075,.10,dark,-.14,.61,.20,'z');
  const connector=new THREE.Group();connector.position.set(-.14,.41,-.105);cabinet.add(connector);
  cyl(connector,.052,.15,steel,0,0,0,'z');
  const seal=new THREE.Mesh(new THREE.TorusGeometry(.054,.014,12,32),black);seal.position.z=-.04;connector.add(seal);
  const gland=V(.23,.22,.12);cyl(base,.046,.09,black,gland.x,gland.y,gland.z,'y');
  function cableCurve(){const tail=connector.position.clone().add(V(0,0,-.075));return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([gland.clone(),V(.23,.28,-.04),V(.07,.32,-.20),tail.clone().add(V(.05,-.055,-.025)),tail]),30,.023,10,false);}
  const cable=new THREE.Mesh(cableCurve(),black);cable.castShadow=cable.receiveShadow=true;cabinet.add(cable);cable.raycast=()=>{};
  pipe(root,[V(0,.16,.22),V(0,.09,.68),V(0,.09,large?1.95:SMALL_SERVICE_OFFSET-1.14)],.028,black);
  if(large)collision(engine,base);
  else{root.updateWorldMatrix(true,true);boxBounds=new THREE.Box3().setFromObject(base);engine.furniture.push(boxBounds);}
  const ex=makeModel(meta,{solid:large,onClick:repair,...(turntable?{parent:turntable,position:V()}: {})});entries.push(ex);
  let good=null;
  if(large){good=makeModel({...meta,name:'Solarpanel 2 · intakter Originalzustand',detailNode:3},{onClick:repair});good.pivot.visible=false;entries.push(good);}
  const unit={root,ex,good,hatch,connector,cable,cableCurve,led,turntable,boxBounds,carrierBounds,boxBody:base,extension,phase:'fault',time:0,tracking:null};units.push(unit);
  function repair(){
   if(!wearingSuit()){notice('Solarpanel','Die Aussenarbeiten erfolgen im Raumanzug.');return;}
   if(unit.phase==='done'){notice('Solarpanel','Dieses Panel liefert wieder Strom.');return;}
   if(unit.phase!=='fault')return;
   if(!ex.loaded||good&&!good.loaded){notice('Solarpanel','Das Originalmodell wird noch geladen.');return;}
   const p=engine.camera.position,c=root.getWorldPosition(V());
   if(p.distanceTo(c)>3.1){notice('Solarpanel','Gehe zum Servicegehäuse am Fuss der Anlage.');return;}
   unit.phase='repair';unit.time=0;notice('Solarpanel','Servicegehäuse offen: Verbindung prüfen und wiederherstellen.');
  }
  unit.repair=repair;
  engine.register(root,{solid:false,interactive:true,hoverHint:'',onClick:repair});
 }
 // The original GLBs contain explicitly separate articulated array nodes.
 // For the identical small units, follow the azimuth first, then the panel's
 // elevation hinge. The large array keeps its existing articulation.
 function tiltTarget(node,localNormal,sun){
  node.updateWorldMatrix(true,false);
  const worldQ=node.getWorldQuaternion(new THREE.Quaternion()),normal=localNormal.clone().applyQuaternion(worldQ).normalize();
  const desired=new THREE.Quaternion().setFromUnitVectors(normal,sun).multiply(worldQ);
  return node.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(desired);
 }
 function beginTracking(u){
  const ex=u.good??u.ex,node=ex.modelHolder.getObjectByName(u.good?'SolarPanelArray':'SolarPanel_Panel');
  if(!node){console.error('Solarpanel: Original-Drehknoten fehlt',ex.meta.file);return;}
  node.updateWorldMatrix(true,false);
  const localNormal=u.good?V(0,1,0):V(0,0,1),worldQ=node.getWorldQuaternion(new THREE.Quaternion()),sun=world.sunDirection.clone().normalize();
  const normal=localNormal.clone().applyQuaternion(worldQ).normalize();
  const yawStart=u.turntable?.rotation.y??0,yawEnd=yawStart+azimuthTurn(normal,sun);
  u.tracking={node,start:node.quaternion.clone(),target:u.turntable?null:tiltTarget(node,localNormal,sun),localNormal,sun,yawStart,yawEnd,time:0};
 }
 function update(dt,active){
  if(active)for(const u of units){
   if(u.tracking){
    const a=u.tracking;a.time+=dt;
    if(u.turntable){
     u.turntable.rotation.y=THREE.MathUtils.lerp(a.yawStart,a.yawEnd,ease(a.time/SOLAR_YAW_TIME));
     u.turntable.updateWorldMatrix(true,true);
     u.boxBounds.setFromObject(u.boxBody);u.carrierBounds.setFromObject(u.extension);
     if(a.time>=SOLAR_YAW_TIME){
      if(!a.target)a.target=tiltTarget(a.node,a.localNormal,a.sun);
      a.node.quaternion.slerpQuaternions(a.start,a.target,ease((a.time-SOLAR_YAW_TIME)/(SOLAR_TRACK_TIME-SOLAR_YAW_TIME)));
     }
    }else a.node.quaternion.slerpQuaternions(a.start,a.target,ease(a.time/SOLAR_TRACK_TIME));
    if(a.time>=SOLAR_TRACK_TIME)u.tracking=null;
   }
  }
  if(active)for(const u of units)if(u.phase==='repair'){
   u.time+=dt;const t=u.time;
   u.hatch.rotation.y=1.40*ease(t/.55)*(1-ease((t-2.65)/.70));
   const inserted=ease((t-.65)/1.4);
   u.connector.position.set(-.14,.41+.20*inserted,-.105+.180*inserted);
   if(t<=2.1||u.cable.userData.finished!==true){u.cable.geometry.dispose();u.cable.geometry=u.cableCurve();if(t>2.1)u.cable.userData.finished=true;}
   if(u.good&&t>=2.15&&!u.good.pivot.visible){
    // Original intact version swaps in after the service operation.
    u.ex.pivot.visible=false;u.good.pivot.visible=true;
   }
   if(t>=3.35){
    u.phase='done';beginTracking(u);u.hatch.rotation.y=0;u.led.color.setHex(0x3d9b66);u.led.emissive.setHex(0x3ba576);notice('Solarpanel','Stromversorgung wiederhergestellt ('+units.filter(v=>v.phase==='done').length+'/'+units.length+').');
    if(units.every(v=>v.phase==='done'))notice('Mondbasis','Alle Solarpanele sind repariert und richten sich zur Sonne aus.');
   }
  }
  if(!powered&&units.every(v=>v.phase==='done'&&!v.tracking)){powered=true;notice('Mondbasis','Alle Solarpanele sind zur Sonne ausgerichtet. Strom im Druckgang und am Startturm verfügbar.');onComplete?.();}
  refresh();
 }
 function openVideo(){
  if(video||engine.dialogOpen)return;
  engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
  video=showLocalVideo({src:'./assets/video4c.mp4',title:'Lernvideo · Solarenergie',fullscreen:true,onClose(){video=null;engine.dialogOpen=false;engine.syncHUD();if(engine.canMove)engine.captureMouse();}});
 }
 refresh();
 return {entries,units,update,openVideo,get repaired(){return units.filter(u=>u.phase==='done').length;},get complete(){return powered;},dispose(){if(video){video.dispose();video=null;engine.dialogOpen=false;}}};
}

// Interior detail: visible rivet rows and welded panel edges, fabric cargo
// packs in restraint straps, ventilation ducts, small mission equipment.
// Keep all existing traversable aisles, window holes and controls clear.
export function detailMoonHabitat(world,base){
 const root=new THREE.Group();root.name='Innenausbau · technische Details';base.root.add(root);const F=.36;
 const rivetPoints=[],metal=m(0xa8b4b6,{metalness:.72}),seam=m(0x9ca9ab,{metalness:.44,roughness:.84}),wall=m(0xd4d8d6),fabric=m(0xb5beb7,{roughness:1}),strap=m(0x6d7a74,{roughness:.94});
 // Panel seams along the lower and upper rails, clear of round windows.
 for(const x of [-9.31,-3.01,3.01,9.31]){
  for(const y of [F+.20,F+2.27]){
   b(root,.027,.025,13.55,seam,x,y,27);
   for(let z=20.38;z<33.8;z+=.24)rivetPoints.push(V(x+(x<0?.019:-.019),y,z));
  }
 }
 for(const z of [20.13,33.87])for(const cx of [-6.3,6.3]){
  for(const y of [F+.19,F+2.28]){b(root,5.9,.025,.025,seam,cx,y,z);for(let x=cx-2.8;x<cx+2.8;x+=.24)rivetPoints.push(V(x,y,z+(z<27?.02:-.02)));}
 }
 // Instanced small rivet heads with actual highlights, not decorative dots.
 const inst=new THREE.InstancedMesh(new THREE.SphereGeometry(.019,8,5),metal,rivetPoints.length),matrix=new THREE.Matrix4();
 rivetPoints.forEach((p,i)=>inst.setMatrixAt(i,matrix.makeTranslation(p.x,p.y,p.z)));inst.instanceMatrix.needsUpdate=true;root.add(inst);
 for(const x of [-2.80,2.80]){
  rod(root,V(x,F+2.63,20.4),V(x,F+2.63,33.7),.055,steel);
  rod(root,V(x+(x<0?.15:-.15),F+2.67,20.4),V(x+(x<0?.15:-.15),F+2.67,33.7),.032,gold);
  for(let z=21;z<34;z+=2.1)b(root,.23,.095,.105,metal,x,F+2.66,z);
 }
 // Stowed equipment soft bags, restraint straps, recessed wall rack.
 for(const [x,z,side] of [[-3.05,24.1,1],[3.05,30.8,-1],[3.05,31.9,-1]]){
  const rack=new THREE.Group();rack.position.set(x,F+1.73,z);rack.rotation.y=side*PI/2;root.add(rack);
  b(rack,1.02,.70,.10,dark,0,0,0);
  for(let j=0;j<2;j++){
   const bag=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),fabric);bag.scale.set(.23,.23,.14);bag.position.set((j-.5)*.49,0,.13);bag.castShadow=true;rack.add(bag);
   for(const xx of [-.13,.13])b(rack,.050,.39,.285,strap,(j-.5)*.49+xx,0,.11);
   rod(rack,V((j-.5)*.49-.08,.24,.14),V((j-.5)*.49+.08,.24,.14),.024,strap);
  }
 }
 // Air-treatment vents and cabin equipment, positioned high above furniture.
 for(const [x,z] of [[-9.25,26.6],[9.25,26.5],[-3.03,32.6],[3.03,22.8]]){
  const g=new THREE.Group();g.position.set(x,F+2.05,z);g.rotation.y=x<0?PI/2:-PI/2;root.add(g);b(g,.72,.32,.14,wall,0,0,0);b(g,.61,.24,.04,dark,0,0,.09);
  for(let j=0;j<7;j++)b(g,.52,.014,.055,metal,0,-.095+j*.031,.12);
 }
 // Weld bead geometry along lower shell join, visible under grazing light.
 for(const x of [-9.29,9.29]){const points=Array.from({length:125},(_,i)=>V(x,F+.115+.006*Math.sin(i*2.4),20.45+i*.106));pipe(root,points,.012,seam);}
 return root;
}
