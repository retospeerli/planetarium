// Physical buttons, pressure wheel door, and pressure lever. Lunar only.
import {THREE,box} from './engine.js?v=5.25';
import {panel} from './astro-room.js?v=1.29';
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
export function buildPressureLever(engine,root,{floor,air,action}){
 const g=new THREE.Group();g.name='Druckhebel · Be- und Entlüftung';g.position.set(-1.19,floor+1.31,18.83);g.rotation.y=PI/2;root.add(g);
 const dark=mat(0x243239),steel=mat(0x909fa5,{metalness:.7}),red=mat(0x9b2422,{metalness:.12,roughness:.36});
 g.add(box(.40,.70,.095,dark,0,0,0),box(.30,.53,.045,steel,0,.005,.055));
 const guide=box(.07,.42,.04,dark,0,.015,.09);g.add(guide);
 const lever=new THREE.Group();lever.position.set(0,-.025,.125);g.add(lever);
 // Lever turns around horizontal axis. Large transverse red handle.
 const rod=box(.06,.30,.065,steel,0,.15,0);lever.add(rod);const grip=new THREE.Mesh(new THREE.CapsuleGeometry(.063,.20,8,20),red);grip.rotation.z=PI/2;grip.position.y=.305;lever.add(grip);
 plaque(g,.36,.10,'BELÜFTEN',0,.39,.065);plaque(g,.36,.10,'ENTLÜFTEN',0,-.39,.065);
 const status=plaque(g,.48,.16,['DRUCK','100 %'],0,-.55,.06);let old='';
 const beacon=new THREE.Group();beacon.name='Oranges Drehwarnlicht';beacon.position.set(-.95,floor+2.24,18.83);root.add(beacon);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.15,.17,.08,24),dark);beacon.add(base);
 const lens=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.21,40),mat(0xd68022,{transparent:true,opacity:.52,metalness:.1,roughness:.19}));lens.position.y=.14;beacon.add(lens);
 const rotor=new THREE.Group();rotor.position.y=.14;beacon.add(rotor);const lamp=mat(0xffb42b,{emissive:0xff8b1f,emissiveIntensity:0});rotor.add(box(.15,.12,.055,lamp,0,0,.045));const reflector=box(.19,.14,.04,steel,0,0,-.025);rotor.add(reflector);
 const light=new THREE.SpotLight(0xff980f,0,3,.58,.48,1.7);light.position.copy(V(0,0,.05));const target=new THREE.Object3D();target.position.set(0,-.19,1);rotor.add(light,target);light.target=target;
 engine.register(g,{solid:false,interactive:true,hoverHint:'Roter Hebel · Druckausgleich',onClick:action});
 let angle=-.65;
 return {root:g,beacon,update(dt){
  const cycle=air.cycle,venting=cycle?cycle.to===0:air.pressure<.5;angle=THREE.MathUtils.lerp(angle,venting?-2.35:-.65,1-Math.exp(-9*dt));lever.rotation.z=angle;
  if(cycle){rotor.rotation.y+=dt*5.2;lamp.emissiveIntensity=3.2;light.intensity=19;lens.material.emissive.setHex(0xf78a12);lens.material.emissiveIntensity=.55;}else{lamp.emissiveIntensity=0;light.intensity=0;lens.material.emissive.setHex(0x000000);lens.material.emissiveIntensity=0;}
  const text=cycle?(cycle.to===0?'ENTLÜFTEN …':'BELÜFTEN …'):air.pressure<.001?'VAKUUM':'KABINENDRUCK';const value=Math.round(air.pressure*100)+' %';const key=text+value;if(key!==old){old=key;status.refresh([text,value]);}
 }};
}
