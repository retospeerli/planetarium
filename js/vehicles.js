import * as T from '../vendor/three.module.js';
import {clamp} from './geo.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
const paint=new T.MeshStandardMaterial({color:'#e8e8e3',metalness:.26,roughness:.32});
const teal=new T.MeshStandardMaterial({color:'#1b7c83',metalness:.35,roughness:.35});
const black=new T.MeshStandardMaterial({color:'#202326',roughness:.94});
const chrome=new T.MeshStandardMaterial({color:'#b6bdc1',metalness:.85,roughness:.3});
const glass=new T.MeshStandardMaterial({color:'#264c60',metalness:.48,roughness:.18});
const white=new T.MeshStandardMaterial({color:'#e8eef0',emissive:'#26313a',roughness:.3});
const red=new T.MeshStandardMaterial({color:'#ac2e26',emissive:'#44120b',roughness:.35});
function mesh(g,m,parent,x=0,y=0,z=0){const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=true;parent.add(a);return a}
function box(p,m,w,h,l,x,y,z){return mesh(new T.BoxGeometry(w,h,l),m,p,x,y,z)}
function ell(p,m,w,h,l,x,y,z){const a=mesh(new T.SphereGeometry(1,20,12),m,p,x,y,z);a.scale.set(w,h,l);return a}
function tube(p,m,r,a,b){let v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v);let m0=mesh(new T.CylinderGeometry(r,r,d.length(),10),m,p);m0.position.copy(v).addScaledVector(d,.5);m0.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m0}
function wheel(p,x,y,z,r,w,steer){const pivot=new T.Group();pivot.position.set(x,y,z);p.add(pivot);const spin=new T.Group();pivot.add(spin);const t=mesh(new T.CylinderGeometry(r,r,w,24),black,spin);t.rotation.z=Math.PI/2;const h=mesh(new T.CylinderGeometry(r*.64,r*.64,w+.015,16),chrome,spin);h.rotation.z=Math.PI/2;const hub=mesh(new T.CylinderGeometry(r*.23,r*.23,w+.03,12),black,spin);hub.rotation.z=Math.PI/2;return {pivot,spin,r,steer}}
function van(){const root=new T.Group(),body=new T.Group();root.add(body);const wheels=[];
 // 6.0 × 2.05 × 2.6 m long-wheelbase panel van.
 box(body,black,1.9,.2,5.6,0,.54,0);box(body,paint,2.03,1.9,3.65,0,1.48,-.96);
 box(body,paint,2.03,1.62,1.65,0,1.4,1.54);box(body,paint,2.0,.55,.85,0,.95,2.54);
 box(body,paint,1.98,.22,5.13,0,2.48,-.22);
 const windshield=box(body,glass,1.85,.78,.055,0,1.94,2.15);windshield.rotation.x=-.20;
 for(const s of [-1,1]){box(body,glass,.045,.7,1.08,s*1.03,1.94,1.65);box(body,black,.07,.035,1.38,s*1.04,1.29,1.25);box(body,chrome,.07,.06,.24,s*1.04,1.36,1.12);box(body,black,.23,.25,.17,s*1.18,1.75,2.09);tube(body,black,.035,[s*1.01,1.7,2],[s*1.23,1.7,2]);box(body,white,.48,.20,.055,s*.69,1.05,2.982);box(body,red,.16,.52,.055,s*.88,1.03,-2.81);box(body,black,.04,.92,.025,s*.01,1.4,-2.825);wheels.push(wheel(root,s*.82,.38,1.87,.38,.235,true));wheels.push(wheel(root,s*.82,.38,-1.83,.38,.235,false))}
 box(body,black,2.06,.22,.29,0,.55,2.83);box(body,black,2.06,.22,.22,0,.55,-2.82);box(body,black,.86,.34,.065,0,.95,2.99);for(let i=0;i<4;i++)box(body,chrome,.78,.025,.075,0,.83+i*.075,3.03);
 box(body,white,.46,.12,.04,0,.63,3.0);box(body,black,.035,1.76,.041,0,1.48,-2.815);box(body,black,.14,.06,.05,.13,1.30,-2.84);box(body,black,1.85,.06,.05,0,.57,-2.85);box(body,chrome,.52,.16,.055,0,.78,-2.85);
 return {root,body,wheels,type:'van',max:23,acc:2.8,turn:.50,cost:.64,range:12,camH:5}
}
function scooter(){let root=new T.Group(),body=new T.Group();root.add(body);let wheels=[wheel(root,0,.28,-.68,.28,.115,false),wheel(root,0,.28,.68,.28,.105,true)];
 ell(body,teal,.33,.40,.69,0,.72,-.31);box(body,teal,.46,.11,.68,0,.4,.10);ell(body,teal,.255,.48,.16,0,.85,.48);ell(body,black,.28,.10,.53,0,1.0,-.28);ell(body,red,.14,.10,.065,0,.81,-.93);
 let steering=new T.Group();steering.position.set(0,.28,.68);root.add(steering);tube(steering,chrome,.055,[0,0,0],[0,.94,-.16]);tube(steering,chrome,.038,[-.32,.94,-.16],[.32,.94,-.16]);
 for(let s of [-1,1]){tube(steering,black,.055,[s*.22,.94,-.16],[s*.36,.94,-.16]);tube(steering,chrome,.012,[s*.22,.96,-.16],[s*.34,1.24,-.20]);ell(steering,chrome,.095,.052,.035,s*.34,1.24,-.20)}
 ell(steering,white,.15,.13,.11,0,.95,-.06);ell(steering,teal,.16,.12,.31,0,.21,.05);
 // Simple seated rider, with helmet and articulated-looking posture.
 const jacket=new T.MeshStandardMaterial({color:'#343b43',roughness:.9});ell(body,jacket,.24,.36,.17,0,1.30,-.23);ell(body,black,.155,.18,.16,0,1.76,-.19);ell(body,glass,.127,.075,.11,0,1.78,-.10);
 for(const s of [-1,1]){tube(body,jacket,.075,[s*.18,1.43,-.20],[s*.30,1.22,.40]);tube(body,jacket,.095,[s*.14,1.03,-.23],[s*.20,.73,.24]);tube(body,black,.075,[s*.20,.73,.24],[s*.20,.46,.12])}
 return {root,body,wheels,steering,type:'scooter',max:14,acc:3.5,turn:1.05,cost:.27,range:6,camH:3}
}
function helicopter(){const root=new T.Group(),body=new T.Group();root.add(body);const shell=new T.MeshStandardMaterial({color:'#e4e5dd',metalness:.32,roughness:.38});ell(body,shell,1.15,1.25,2.2,0,1.75,.2);ell(body,glass,1.04,.9,1.09,0,2.05,1.28);ell(body,teal,1.15,.30,1.96,0,1.23,.22);
 tube(body,shell,.26,[0,1.9,-1.1],[0,2.22,-5.15]);box(body,teal,.16,1.37,.55,0,2.87,-4.8);box(body,shell,2.0,.12,.55,0,2.23,-3.9);
 for(let s of [-1,1]){tube(body,chrome,.07,[s*.94,.28,-1.9],[s*.94,.28,2.01]);tube(body,chrome,.07,[s*.94,.28,2.01],[s*.91,.49,2.34]);tube(body,chrome,.075,[s*.94,.28,-1.16],[s*.58,1.1,-1.16]);tube(body,chrome,.075,[s*.94,.28,1.18],[s*.58,1.1,1.18]);box(body,glass,.055,.68,1.05,s*1.055,1.94,-.18)}
 ell(body,shell,.52,.35,.85,0,2.93,-.38);tube(body,chrome,.1,[0,3,0],[0,3.5,0]);const rotor=new T.Group();rotor.position.set(0,3.50,0);body.add(rotor);ell(rotor,chrome,.24,.13,.24,0,0,0);
 for(let i=0;i<3;i++){const hinge=new T.Group();hinge.rotation.y=i*Math.PI*2/3;rotor.add(hinge);box(hinge,black,.27,.046,5.2,0,0,2.75);box(hinge,white,.27,.048,.54,0,0,5.0)}
 const tail=new T.Group();tail.position.set(.28,2.64,-4.91);body.add(tail);for(let i=0;i<2;i++){const blade=box(tail,black,.07,.13,1.32,0,0,0);blade.rotation.x=i*Math.PI/2}ell(tail,red,.12,.12,.12,0,0,0);
 return {root,body,wheels:[],rotor,tail,type:'heli',max:53,acc:5,turn:.72,cost:7.2,range:18,camH:8,rpm:0,airborne:false}
}
function batchStatic(parent){parent.updateMatrixWorld(true);const groups=new Map();for(const child of [...parent.children]){if(!child.isMesh)continue;child.updateMatrix();const g=child.geometry.clone().applyMatrix4(child.matrix);const group=groups.get(child.material)||[];group.push(g);groups.set(child.material,group);parent.remove(child);child.geometry.dispose()}for(const [m,geoms] of groups){let g=mergeGeometries(geoms,false);if(g){const mesh=new T.Mesh(g,m);mesh.castShadow=true;parent.add(mesh)}for(const a of geoms)a.dispose()}}
export function createVehicle(type,scene){const v=type==='heli'?helicopter():type==='scooter'?scooter():van();batchStatic(v.body);for(const w of v.wheels)batchStatic(w.spin);if(v.steering)batchStatic(v.steering);v.speed=0;v.heading=0;v.steer=0;v.distance=0;v.power=false;v.vertical=0;v.root.rotation.order='YXZ';scene.add(v.root);return v}
export function disposeVehicle(v,scene){scene.remove(v.root);v.root.traverse(o=>{if(o.isMesh)o.geometry.dispose()})}
export function move(v,keys,dt,height,bounds){
 const p=v.root.position,oldX=p.x,oldZ=p.z,throttle=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0),steer=(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)-(keys.has('KeyD')||keys.has('ArrowRight')?1:0);
 const prevY=p.y,h0=height(p.x,p.z);v.steer+=(steer-v.steer)*Math.min(1,dt*7);
 if(v.type==='heli'){
  v.rpm+=( (v.power?1:0)-v.rpm)*Math.min(1,dt*.45);v.rotor.rotation.y+=v.rpm*dt*29;v.tail.rotation.x+=v.rpm*dt*58;
  const lift=(keys.has('Space')?1:0)-(keys.has('ShiftLeft')||keys.has('ShiftRight')?1:0);
  const goal=v.rpm>.78?lift*7:Math.min(0,-(p.y-h0)*.6);v.vertical+=(goal-v.vertical)*Math.min(1,dt*2);
  p.y=Math.max(h0,p.y+v.vertical*dt);v.airborne=p.y-h0>1.1;
  v.speed+=( (v.airborne?throttle*v.max*.76:0)-v.speed)*Math.min(1,dt*.65);v.heading+=v.steer*v.turn*dt;
  v.body.rotation.x+=(throttle*.12-v.body.rotation.x)*dt*3;v.body.rotation.z+=( -v.steer*.12-v.body.rotation.z)*dt*3;
 }else{
  const target=throttle>0?v.max:throttle<0?-v.max*.35:0,change=clamp(target-v.speed,-v.acc*dt*2,v.acc*dt);v.speed+=change;if(keys.has('Space'))v.speed*=Math.max(0,1-dt*6);
  v.heading+=v.steer*v.turn*dt*clamp(v.speed/4,-1,1);
  for(const w of v.wheels){w.spin.rotation.x+=v.speed*dt/w.r;if(w.steer)w.pivot.rotation.y=v.steer*.55}
  if(v.steering)v.steering.rotation.y=v.steer*.48;
 }
 p.x=clamp(p.x+Math.sin(v.heading)*v.speed*dt,bounds[0]+2,bounds[2]-2);p.z=clamp(p.z+Math.cos(v.heading)*v.speed*dt,bounds[1]+2,bounds[3]-2);
 if(v.type!=='heli'){p.y=height(p.x,p.z)+.15;const f=height(p.x+Math.sin(v.heading)*1.5,p.z+Math.cos(v.heading)*1.5),b=height(p.x-Math.sin(v.heading)*1.5,p.z-Math.cos(v.heading)*1.5);v.root.rotation.x=-Math.atan2(f-b,3);v.body.rotation.z=v.type==='scooter'?v.steer*.16*clamp(Math.abs(v.speed)/6,0,1):v.steer*.025}
 else p.y=Math.max(p.y,height(p.x,p.z));
 v.root.rotation.y=v.heading;v.distance+=Math.hypot(p.x-oldX,p.z-oldZ,v.type==='heli'?p.y-prevY:0);
}
