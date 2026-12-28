// Physical buttons, pressure wheel door, and pressure lever. Lunar only.
import {THREE,box} from './engine.js?v=5.25';
import {panel} from './astro-room.js?v=1.68';
import {airlockDisplay,cabinTemperature,marsExteriorTemperature} from './mission-displays199.js';
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.55,...extra});
const PI=Math.PI;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function cylinder(r,h,m){const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,40),m);q.rotation.x=PI/2;q.castShadow=q.receiveShadow=true;return q;}
function ring(r,t,m){const q=new THREE.Mesh(new THREE.TorusGeometry(r,t,12,80),m);q.castShadow=q.receiveShadow=true;return q;}
function plaque(root,w,h,text,x,y,z){const p=panel(w,h,text);p.mesh.position.set(x,y,z);root.add(p.mesh);return p;}
const smooth=t=>t*t*(3-2*t);
export function buildRoundPressureDoor(group,{steel,dark,foam}){
 const R=1.172,CY=1.205;
 const shape=new THREE.Shape();shape.moveTo(-1.31,0);shape.lineTo(1.31,0);shape.lineTo(1.31,2.45);shape.lineTo(-1.31,2.45);shape.closePath();
 const hole=new THREE.Path();hole.absarc(0,CY,R,0,2*PI,true);shape.holes.push(hole);
 const geo=new THREE.ExtrudeGeometry(shape,{depth:.23,bevelEnabled:false,curveSegments:64});geo.translate(0,0,-.115);
 const frame=new THREE.Mesh(geo,foam);frame.castShadow=frame.receiveShadow=true;group.add(frame);
 const seal=mat(0x172129),polished=mat(0xa4b4bc,{metalness:.86,roughness:.34});
 for(const s of [-1,1]){
  for(const [r,t,m,z] of [[R+.045,.055,steel,.13],[R-.012,.023,seal,.138]]){const o=ring(r,t,m);o.position.set(0,CY,z*s);group.add(o);}
  for(let j=0;j<20;j++){const a=j*2*PI/20,o=cylinder(.024,.036,polished);o.position.set(1.235*Math.cos(a),CY+1.185*Math.sin(a),s*.17);group.add(o);}
 }
 // Genuine circular swinging hatch, on a left-hand vertical hinge.
 const hinge=new THREE.Group();hinge.position.set(-R,CY,-.14);group.add(hinge);
 const leaf=new THREE.Group();leaf.position.x=R;hinge.add(leaf);
 const disk=cylinder(R-.028,.19,steel);leaf.add(disk);
 const skin=mat(0xc9d0d1,{metalness:.42,roughness:.44});
 for(const s of [-1,1]){
  const inset=cylinder(R-.125,.035,skin);inset.position.z=s*.11;leaf.add(inset);
  const gasket=ring(R-.074,.027,dark);gasket.position.z=s*.125;leaf.add(gasket);
  const hub=cylinder(.095,.15,dark);hub.position.set(0,0,s*.17);leaf.add(hub);
  const wheel=new THREE.Group();wheel.position.z=s*.25;leaf.add(wheel);
  const rim=ring(.34,.040,polished);wheel.add(rim);
  for(let j=0;j<5;j++){const a=j*2*PI/5,spoke=box(.045,.30,.037,polished,Math.sin(a)*.16,Math.cos(a)*.16,0);spoke.rotation.z=-a;wheel.add(spoke);}
  for(let j=0;j<8;j++){const a=j*PI/4,bolt=box(.11,.072,.075,dark,Math.cos(a)*1.02,Math.sin(a)*1.02,s*.146);bolt.rotation.z=a;leaf.add(bolt);}
  wheel.name='Handrad'; 
 }
 for(const y of [-.74,.74]){
  const pin=new THREE.Mesh(new THREE.CylinderGeometry(.079,.079,.28,24),polished);pin.position.y=y;hinge.add(pin);
 }
 return {hinge,leaf,update(open){const p=smooth(open);hinge.rotation.y=p*1.66;for(const wheel of leaf.children.filter(o=>o.name==='Handrad'))wheel.rotation.z=2*PI*Math.min(1,open/.22);}};
}
export function buildDoorButton(engine,root,{x,y,z,yaw,label,action,door,allowed}){
 const g=new THREE.Group();g.name=label;g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);
 const steel=mat(0x71838b,{metalness:.72}),black=mat(0x19282e),green=mat(0x4aa982,{emissive:0x175943,emissiveIntensity:.70});
 g.add(box(.25,.34,.072,black,0,0,0));
 const surround=ring(.086,.021,steel);surround.position.z=.05;g.add(surround);
 const cap=cylinder(.069,.052,green);cap.position.z=.075;g.add(cap);
 const mark=plaque(g,.22,.083,'TÜR',0,.128,.044);
 let pulse=0;
 engine.register(g,{solid:false,interactive:true,silentClick:true,hoverHint:label,onClick(){pulse=.30;action();}});
 return {root:g,update(dt){pulse=Math.max(0,pulse-dt);cap.position.z=.075-.037*Math.sin(Math.PI*pulse/.30);
  const busy=Math.abs(door.open-door.target)>.001,ok=allowed();green.color.setHex(busy?0xe6a640:ok?0x43ad7b:0xbf4e3c);green.emissive.setHex(busy?0xb8791a:ok?0x1f8353:0x7b231a);
 }};
}
export function buildPressureLever(engine,root,{floor,air,action,environment=null,mount={}}){
 const g=new THREE.Group();g.name='Druckhebel · Be- und Entlüftung';g.position.set(mount.leverX??-1.19,floor+1.31,mount.leverZ??18.83);g.rotation.y=PI/2;root.add(g);
 const dark=mat(0x243239,{metalness:.34}),steel=mat(0x909fa5,{metalness:.78,roughness:.32}),polished=mat(0xc3ccd1,{metalness:.87,roughness:.25}),red=mat(0xb51d20,{metalness:.12,roughness:.36}),black=mat(0x161b1d,{roughness:.86});
 // Recessed, bevelled steel faceplate with mounting screws and a
 // transverse, mechanically supported spindle. Motion is in the vertical
 // plane, directly out from the wall, not a sideways clock-hand rotation.
 const plateShape=new THREE.Shape(),w=.205,h=.415,r=.035;
 plateShape.moveTo(-w+r,-h);plateShape.lineTo(w-r,-h);plateShape.quadraticCurveTo(w,-h,w,-h+r);plateShape.lineTo(w,h-r);plateShape.quadraticCurveTo(w,h,w-r,h);plateShape.lineTo(-w+r,h);plateShape.quadraticCurveTo(-w,h,-w,h-r);plateShape.lineTo(-w,-h+r);plateShape.quadraticCurveTo(-w,-h,-w+r,-h);
 const bodyGeo=new THREE.ExtrudeGeometry(plateShape,{depth:.065,bevelEnabled:true,bevelSegments:3,bevelSize:.012,bevelThickness:.010,curveSegments:12});
 const body=new THREE.Mesh(bodyGeo,dark);body.position.z=-.015;body.castShadow=body.receiveShadow=true;g.add(body);
 const faceGeo=bodyGeo.clone();faceGeo.scale(.91,.94,.24);const face=new THREE.Mesh(faceGeo,steel);face.position.z=.062;face.castShadow=face.receiveShadow=true;g.add(face);
 for(const x of [-.16,.16])for(const y of [-.36,.36]){const bolt=cylinder(.014,.014,polished);bolt.position.set(x,y,.09);g.add(bolt);const slot=box(.018,.0025,.002,black,x,y,.098);slot.rotation.z=.55;g.add(slot);}
 const guide=box(.125,.58,.022,black,0,0,.09);g.add(guide);
 const axisZ=.183,axisY=0;
 // Fixed bearings at both ends of the horizontal shaft with round caps.
 for(const x of [-.089,.089]){
  const cheek=box(.047,.158,.130,steel,x,axisY,.128);g.add(cheek);
  const bearing=new THREE.Mesh(new THREE.CylinderGeometry(.060,.060,.048,32),polished);bearing.rotation.z=PI/2;bearing.position.set(x,axisY,axisZ);g.add(bearing);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,.012,24),black);cap.rotation.z=PI/2;cap.position.set(x+Math.sign(x)*.030,axisY,axisZ);g.add(cap);
 }
 const lever=new THREE.Group();lever.name='Vertikaler Druckhebel';lever.position.set(0,axisY,axisZ);g.add(lever);
 const spindle=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.142,32),polished);spindle.rotation.z=PI/2;lever.add(spindle);
 // Forked metal arm plus large textured red cross grip. All parts rotate
 // together about local X; handle is at the top or bottom in both detents.
 for(const x of [-.042,.042]){
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.015,.019,.270,16),polished);rod.position.set(x,.14,0);rod.castShadow=true;lever.add(rod);
 }
 const bridge=new THREE.Mesh(new THREE.CylinderGeometry(.019,.019,.21,24),polished);bridge.rotation.z=PI/2;bridge.position.y=.282;lever.add(bridge);
 const grip=new THREE.Mesh(new THREE.CapsuleGeometry(.041,.176,10,28),red);grip.name='Roter Handgriff';grip.rotation.z=PI/2;grip.position.y=.285;grip.castShadow=true;lever.add(grip);
 for(let j=0;j<7;j++){const o=new THREE.Mesh(new THREE.TorusGeometry(.040,.0017,8,28),mat(0x8c181b,{roughness:.76}));o.rotation.y=PI/2;o.position.set((j-3)*.021,.285,0);lever.add(o);}
 for(const y of [-.285,.285]){const stop=box(.105,.030,.073,black,0,y,.12);g.add(stop);}
 plaque(g,.36,.074,'BELÜFTEN',0,.383,.096);plaque(g,.36,.074,'ENTLÜFTEN',0,-.383,.096);
 const wallX=mount.wallX??-1.215,leverZ=mount.leverZ??18.83,ceiling=mount.ceiling??floor+2.405;
 const lcd=airlockDisplay(root,{x:wallX+.052,y:floor+1.54,z:mount.displayZ??leverZ-1.02,yaw:PI/2});
 const beacon=new THREE.Group();beacon.name='Oranges Drehwarnlicht';beacon.position.set(wallX+.235,ceiling-.27,mount.beaconZ??leverZ);root.add(beacon);
 // Vertical wall plate and load-bearing L bracket; lamp is below the ceiling.
 beacon.add(box(.045,.30,.30,steel,-.21,-.095,0),box(.24,.065,.19,dark,-.10,-.075,0));
 for(const z of [-.10,.10])for(const y of [-.19,.005]){const screw=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.012,16),polished);screw.rotation.z=PI/2;screw.position.set(-.18,y,z);beacon.add(screw);}
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.15,.17,.08,24),dark);beacon.add(base);
 const lens=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.21,40),mat(0xd68022,{transparent:true,opacity:.52,metalness:.1,roughness:.19}));lens.position.y=.14;beacon.add(lens);
 const rotor=new THREE.Group();rotor.position.y=.14;beacon.add(rotor);const lamp=mat(0xffb42b,{emissive:0xff8b1f,emissiveIntensity:0});rotor.add(box(.15,.12,.055,lamp,0,0,.045));const reflector=box(.19,.14,.04,steel,0,0,-.025);rotor.add(reflector);
 const light=new THREE.SpotLight(0xff980f,0,3,.58,.48,1.7);light.position.copy(V(0,0,.05));const target=new THREE.Object3D();target.position.set(0,-.19,1);rotor.add(light,target);light.target=target;
 engine.register(g,{solid:false,interactive:true,hoverHint:'Roter Hebel · Druckausgleich',onClick:action});
 // Targets follow only an accepted pressure cycle; an invalid click cannot
 // move the handle or bypass either door interlock.
 let angle=air.pressure<.5?PI:0,from=angle,to=angle,motion=1;
 lever.rotation.x=angle;
 return {root:g,beacon,lever,grip,update(dt){
  const cycle=air.cycle,venting=cycle?cycle.to===0:air.pressure<.5,targetAngle=venting?PI:0;
  if(targetAngle!==to){from=angle;to=targetAngle;motion=0;}
  motion=Math.min(1,motion+Math.max(0,dt)/.65);angle=THREE.MathUtils.lerp(from,to,smooth(motion));lever.rotation.x=angle;
  if(cycle){rotor.rotation.y+=dt*5.2;lamp.emissiveIntensity=3.2;light.intensity=19;lens.material.emissive.setHex(0xf78a12);lens.material.emissiveIntensity=.55;}else{lamp.emissiveIntensity=0;light.intensity=0;lens.material.emissive.setHex(0x000000);lens.material.emissiveIntensity=0;}
  const kpa=environment?Number.parseFloat(environment(air.pressure)):101.33*air.pressure;
  const temperature=environment?THREE.MathUtils.lerp(marsExteriorTemperature,cabinTemperature,air.pressure):cabinTemperature;
  lcd.update(air,kpa,temperature,!environment);
 }};
}
