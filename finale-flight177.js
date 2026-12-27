// A single calm spacecraft flight. Distances and times are deliberately
// compressed for the educational sequence; the camera never tracks a planet.
import {THREE} from './engine.js?v=5.25';
import {texture,litMaterial,V} from './astro-room.js?v=1.68';
import {createEarthTextures,preloadEarthImages} from './earth-textures-v168.js';
export {preloadEarthImages as preloadLevel};
export const FLIGHT_SECONDS=60,GALAXY_REVEAL=43,TURN_START=37,TURN_END=53;
const clamp=THREE.MathUtils.clamp,sm=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
const outbound=t=>160*t+.9*t*t*t;
const v36=160+2.7*36*36;
const integralSmooth=u=>u*u*u-.5*u*u*u*u; // integral of 3u²-2u³
const apex=outbound(36)+v36*3;
const returnFast=2000,returnEnd=120;
const returnDistance=3*returnFast+6*(returnFast+returnEnd);
export const GALAXY_START_DISTANCE=1850,GALAXY_OFFSET=apex-returnDistance-GALAXY_START_DISTANCE;
function zAt(t){
 if(t<=36)return outbound(t);
 if(t<=42){const u=(t-36)/6;return outbound(36)+v36*6*(u-integralSmooth(u));}
 if(t<=48){const u=(t-42)/6;return apex-returnFast*6*integralSmooth(u);}
 const u=clamp((t-48)/12,0,1);return apex-3*returnFast-12*(returnFast*u+(returnEnd-returnFast)*integralSmooth(u));
}
// Each planet is in a disjoint time interval. By the end of its interval it
// has passed well outside the vertical viewport; no close-up or whip pan.
const flyby=(name,key,r,x,y,end,start,extra)=>({name,key,r,p:[x,y,outbound(end)+extra],start,until:end});
export const FLYBYS=Object.freeze([
 {name:'Erde',key:'Earth',r:31,p:[0,-260,590],start:0,until:3.3},
 flyby('Mond','Moon',12,125,190,7,3.3,130),
 flyby('Mars','Mars',19,-180,-320,11.2,7,210),
 flyby('Jupiter','Jupiter',42,370,565,15.6,11.2,390),
 flyby('Saturn','Saturn',31,-410,-820,20.5,15.6,550)
]);
export function cinematicPose(t){
 t=clamp(t,0,FLIGHT_SECONDS);
 return V(0,700*sm(36,59,t),zAt(t));
}
export function cinematicOrientation(t){
 // Fixed heading throughout all planetary flybys. The only manoeuvre is an
 // eased, roll-free U-turn in empty space, well after the last planet.
 const p=cinematicPose(t),turn=sm(TURN_START,TURN_END,t);
 const yaw=Math.PI*(1-turn);
 const pitch=-Math.atan2(p.y,Math.max(GALAXY_START_DISTANCE,p.z-GALAXY_OFFSET))*sm(47,53,t);
 return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));
}
export function visibleFlyby(t){return FLYBYS.find(b=>t>=b.start&&t<b.until);}
export const SUN_DIRECTION=V(-.80,.32,-.53).normalize();
function ring(r,map){
 const g=new THREE.RingGeometry(r*1.25,r*2.28,160,8),p=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,(Math.hypot(p.getX(i),p.getY(i))-r*1.25)/(r*1.03),.5);
 uv.needsUpdate=true;g.rotateX(-Math.PI/2);
 const m=new THREE.ShaderMaterial({uniforms:{image:{value:map},sun:{value:SUN_DIRECTION},planetRadius:{value:r},center:{value:V()}},
 vertexShader:`varying vec2 vUv;varying vec3 world;void main(){vUv=uv;world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`uniform sampler2D image;uniform vec3 sun,center;uniform float planetRadius;varying vec2 vUv;varying vec3 world;void main(){vec4 c=texture2D(image,vUv);vec3 q=world-center;float t=-dot(q,sun);float d=length(q+max(t,0.)*sun);float l=t>0.?mix(.09,1.,smoothstep(planetRadius*.97,planetRadius*1.035,d)):1.;gl_FragColor=vec4(c.rgb*l*.80,c.a);
 #include <colorspace_fragment>
 }`,transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
 return new THREE.Mesh(g,m);
}
const files={Moon:'./assets/level1/lroc_color_poles_2k.webp',Mars:'./assets/mars.webp',Jupiter:'./assets/jupiter.webp',Saturn:'./assets/saturn.webp'};
export function buildCinematic(root,engine,sprite){
 const group=new THREE.Group();group.name='Reise aus dem Sonnensystem';root.add(group);
 const earth=createEarthTextures({renderer:engine.renderer,initialDate:new Date()}),maps=[],bodies=[];
 for(const v of FLYBYS){
  const map=v.key==='Earth'?earth.get():texture(files[v.key]);if(v.key!=='Earth')maps.push(map);
  const m=litMaterial(map,v.key==='Earth'?{earth:true,cloud:earth.clouds()}:{});m.uniforms.sunDir.value.copy(SUN_DIRECTION);m.uniforms.earthshine.value=.012;
  const anchor=new THREE.Group();anchor.name=v.name;anchor.position.set(...v.p);group.add(anchor);
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(v.r,96,64),m);mesh.rotation.y=v.key==='Earth'?1.4:.6;anchor.add(mesh);
  if(v.key==='Jupiter'||v.key==='Saturn')mesh.scale.y=.91;
  if(v.key==='Saturn'){const rt=texture('./assets/saturn_ring.webp');maps.push(rt);const r=ring(v.r,rt);r.rotation.z=.32;r.rotation.x=.12;r.material.uniforms.center.value.copy(anchor.position);anchor.add(r);}
  bodies.push({v,anchor,mesh});
 }
 const star=new THREE.Group();star.name='Ferner blauweisser Stern';star.position.set(2650,1800,outbound(34)+2200);group.add(star);
 star.add(new THREE.Mesh(new THREE.SphereGeometry(9,24,16),new THREE.MeshBasicMaterial({color:0xe8f8ff,toneMapped:false})));
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:sprite,color:0x91daff,opacity:.93,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));glow.scale.set(92,92,1);star.add(glow);
 // Very distant star parallax, rather than a tunnel or streaks. Distance is
 // compressed independently from the flight: even as acceleration grows,
 // only a tiny, continuous angular shift is seen across the black space.
 let rnd=181;const random=()=>((rnd=(Math.imul(rnd,1664525)+1013904223)>>>0)/4294967296),count=2600,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const y=random()*2-1,a=random()*Math.PI*2,r=14000+random()*14000,h=Math.sqrt(1-y*y),k=i*3;
  positions[k]=Math.cos(a)*r*h;positions[k+1]=r*y;positions[k+2]=Math.sin(a)*r*h;
  const b=.30+random()*.70;colors[k]=b*(.84+random()*.16);colors[k+1]=b*(.87+random()*.13);colors[k+2]=b;
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
 const stars=new THREE.Points(geo,new THREE.PointsMaterial({map:sprite,vertexColors:true,color:0xffffff,size:1.65,sizeAttenuation:false,transparent:true,opacity:.65,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));stars.name='Intergalaktische Sterne · langsame Parallaxe';stars.frustumCulled=false;group.add(stars);
 const camera=engine.camera;
 function update(t){
  camera.position.copy(cinematicPose(t));camera.quaternion.copy(cinematicOrientation(t));camera.updateMatrixWorld(true);
  const active=visibleFlyby(t);
  for(const {v,anchor,mesh} of bodies){anchor.visible=active===v;if(v.key==='Earth')mesh.rotation.y=1.4+t*.18;}
  star.visible=t>=27&&t<34.6;
  stars.visible=t>=21&&t<60;stars.position.copy(camera.position).multiplyScalar(.994);
  stars.material.opacity=.7*sm(21,29,t)*(1-.68*sm(32,38,t))*(1-sm(54,60,t));
  return active?(active.key==='Earth'?'Abflug von der Erde':'Vorbei am '+active.name):t<27?'Interstellarer Raum':t<35?'Ein ferner blauweisser Stern':t<TURN_START?'Wir verlassen die Galaxie':t<50?'Im intergalaktischen Raum':'Rückkehr zur Galaxie';
 }
 return {group,update,dispose(){earth.dispose();maps.forEach(t=>t.dispose());}};
}
