// The one-minute cinematic has compressed distances and time. No mission
// trajectory or relativistic speed claim is made.
import {THREE} from './engine.js?v=5.25';
import {texture,litMaterial,V} from './astro-room.js?v=1.68';
import {createEarthTextures,preloadEarthImages} from './earth-textures-v168.js';
export {preloadEarthImages as preloadLevel};
export const FLIGHT_SECONDS=60, GALAXY_REVEAL=44, GALAXY_OFFSET=44000;
export const FLYBYS=Object.freeze([
 {name:'Erde',key:'Earth',r:420,p:[0,0,0],at:0,until:4},
 {name:'Mond',key:'Moon',r:115,p:[320,28,2700],at:6,until:8},
 {name:'Mars',key:'Mars',r:223,p:[-535,-75,5200],at:10,until:12},
 {name:'Jupiter',key:'Jupiter',r:970,p:[1800,190,8500],at:14.5,until:16},
 {name:'Saturn',key:'Saturn',r:780,p:[-2480,-150,12500],at:19,until:21}
]);
const clamp=THREE.MathUtils.clamp,sm=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
const keys=[[0,720],[3,1500],[6,2700],[10,5200],[14.5,8500],[19,12500],[20,14800],[28,24200],[32,29800],[36,35000],[40,41700],[44,47000],[49,48100],[60,45700]];
// Continuous monotone Hermite segments prevent braking at every planet.
function zAt(t){
 let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;
 const [a,x]=keys[i],[b,y]=keys[i+1],p=keys[Math.max(0,i-1)],n=keys[Math.min(keys.length-1,i+2)],dt=b-a,u=clamp((t-a)/dt,0,1),v=(y-x)/dt;
 const slope=(from,to)=>{const w=(to[1]-from[1])/(to[0]-from[0]);return Number.isFinite(w)&&w*v>0?Math.sign(v)*Math.min(Math.abs(w),Math.abs(v)*2):0;};
 const m0=i===0?v:slope(p,keys[i+1]),m1=i===keys.length-2?0:slope(keys[i],n);
 return (2*u**3-3*u*u+1)*x+(u**3-2*u*u+u)*dt*m0+(-2*u**3+3*u*u)*y+(u**3-u*u)*dt*m1;
}
export function cinematicPose(t){
 t=clamp(t,0,FLIGHT_SECONDS);
 return V(0,120+660*sm(37,60,t),zAt(t));
}
function ring(r,map){
 const g=new THREE.RingGeometry(r*1.25,r*2.28,160,8),p=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,(Math.hypot(p.getX(i),p.getY(i))-r*1.25)/(r*1.03),.5);
 uv.needsUpdate=true;g.rotateX(-Math.PI/2);return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
}
const files={Moon:'./assets/level1/lroc_color_poles_2k.webp',Mars:'./assets/mars.webp',Jupiter:'./assets/jupiter.webp',Saturn:'./assets/saturn.webp'};
export function buildCinematic(root,engine,sprite){
 const group=new THREE.Group();group.name='Reise aus dem Sonnensystem';root.add(group);
 const earth=createEarthTextures({renderer:engine.renderer,initialDate:new Date()}),maps=[],bodies=[];
 const light=V(-.65,.36,.8).normalize();
 for(const v of FLYBYS){
  const map=v.key==='Earth'?earth.get():texture(files[v.key]);if(v.key!=='Earth')maps.push(map);
  const m=litMaterial(map,v.key==='Earth'?{earth:true,cloud:earth.clouds()}:{});m.uniforms.sunDir.value.copy(light);m.uniforms.earthshine.value=.035;
  const anchor=new THREE.Group();anchor.name=v.name;anchor.position.set(...v.p);group.add(anchor);
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(v.r,96,64),m);mesh.rotation.y=v.key==='Earth'?1.4:.6;anchor.add(mesh);
  if(v.key==='Jupiter'||v.key==='Saturn')mesh.scale.y=.91;
  if(v.key==='Saturn'){const rt=texture('./assets/saturn_ring.webp');maps.push(rt);const r=ring(v.r,rt);r.rotation.z=.32;r.rotation.x=.12;anchor.add(r);}
  bodies.push({v,anchor});
 }
 // Blue-white star: distant, compact photosphere and a soft glare, not a giant
 // billboard which fills the view during the flyby.
 const star=new THREE.Group();star.name='Ferner blauweisser Stern';star.position.set(630,250,31350);group.add(star);
 star.add(new THREE.Mesh(new THREE.SphereGeometry(12,32,20),new THREE.MeshBasicMaterial({color:0xe5f6ff,toneMapped:false})));
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:sprite,color:0x87d2ff,opacity:.94,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));glow.scale.set(165,165,1);star.add(glow);
 let rnd=177;const random=()=>((rnd=(Math.imul(rnd,1664525)+1013904223)>>>0)/4294967296),count=13500,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const a=random()*Math.PI*2,r=Math.sqrt(random())*5300,z=31000+random()*13700,k=i*3;
  positions[k]=Math.cos(a)*r;positions[k+1]=Math.sin(a)*r*.45;positions[k+2]=z;
  const b=.38+random()*.62;colors[k]=b*(.78+random()*.22);colors[k+1]=b*(.83+random()*.17);colors[k+2]=b;
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
 const stars=new THREE.Points(geo,new THREE.PointsMaterial({map:sprite,vertexColors:true,color:0xffffff,size:1.65,sizeAttenuation:false,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));stars.name='Sterne beim Verlassen der Galaxie';stars.frustumCulled=false;group.add(stars);
 const camera=engine.camera,look=new THREE.PerspectiveCamera(),qForward=new THREE.Quaternion(),qTarget=new THREE.Quaternion(),target=V();
 function aim(q,tgt){look.position.copy(camera.position);look.up.set(0,1,0);look.lookAt(tgt);q.copy(look.quaternion);}
 function update(t){
  camera.position.copy(cinematicPose(t));target.copy(camera.position).add(V(0,0,1));aim(qForward,target);camera.quaternion.copy(qForward);
  if(t<4.8){aim(qTarget,V(0,0,0));camera.quaternion.slerp(qTarget,1-sm(2.4,4.6,t));}
  else if(t<21){for(const {v,anchor} of bodies.slice(1)){const weight=sm(v.at-3.3,v.at-1.15,t)*(1-sm(v.at-.55,v.at+1.8,t));if(weight>0){aim(qTarget,anchor.position);camera.quaternion.slerp(qTarget,weight*.88);}}}
  if(t>=28&&t<35){aim(qTarget,star.position);camera.quaternion.slerp(qTarget,sm(28,30.8,t)*(1-sm(32,34.3,t))*.82);}
  if(t>=GALAXY_REVEAL){aim(qTarget,V(0,0,GALAXY_OFFSET));camera.quaternion.slerp(qTarget,sm(GALAXY_REVEAL,55,t));}
  camera.updateMatrixWorld(true);
  for(const {v,anchor} of bodies)anchor.visible=t<=v.until&&t>=Math.max(0,v.at-7);
  star.visible=t>=26&&t<35;stars.visible=t>=30&&t<47;stars.material.opacity=.85*sm(30,34,t)*(1-sm(43,47,t));
  return t<4?'Abflug von der Erde':t<8?'Vorbei am Mond':t<12?'Vorbei am Mars':t<16?'Vorbei an Jupiter':t<20?'Vorbei an Saturn':t<30?'Interstellarer Raum':t<35?'Ein ferner blauweisser Stern':t<44?'Wir verlassen die Galaxie':'Blick zurück auf die Galaxie';
 }
 return {group,update,dispose(){earth.dispose();maps.forEach(t=>t.dispose());}};
}
