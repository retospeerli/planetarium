// A single calm spacecraft flight. Distances and times are deliberately
// compressed for the educational sequence; the camera never tracks a planet.
import {THREE} from './engine.js?v=5.25';
import {texture,litMaterial,V} from './astro-room.js?v=1.68';
import {createEarthTextures,preloadEarthImages} from './earth-textures-v168.js';
export {preloadEarthImages as preloadLevel};
export const FLIGHT_SECONDS=60,GALAXY_REVEAL=43,TURN_START=37,TURN_END=53;
const clamp=THREE.MathUtils.clamp,sm=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
const outbound=t=>48*t+t*t*t;
const v36=48+3*36*36;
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
const flyby=(name,key,r,x,y,start,end,pass)=>({name,key,r,p:[x,y,outbound(pass)],start,until:end});
export const FLYBYS=Object.freeze([
 {name:'Erde',key:'Earth',r:103,p:[0,-158,230],start:0,until:4.1},
 flyby('Mond','Moon',103*1737.4/6371,125,23,0,8.5,7.65),
 flyby('Mars','Mars',70,-190,-100,8.5,12.5,11.65),
 flyby('Jupiter','Jupiter',155,400,235,12.5,16.5,15.62),
 flyby('Saturn','Saturn',116,-410,-265,16.5,20.8,19.88),
 flyby('Uranus','Uranus',78,235,155,20.8,24.5,23.8),
 flyby('Neptun','Neptune',75,-235,-150,24.5,28.5,27.75)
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
const neptuneDeep=new THREE.Color(0x416ac5);
const pointColors={Mars:0xff8365,Jupiter:0xffffff,Saturn:0xffffff,Uranus:0xbbeeff,Neptune:0xa9dfff};
const earthMoonDistance=103*384400/6371;
const initialMoon=V(...FLYBYS[0].p).add(V(.13,.10,1).normalize().multiplyScalar(earthMoonDistance));
export function moonPosition(t){
 // The true average Earth–Moon separation at the start is compressed
 // continuously into the established cinematic flyby, not cut or teleported.
 return initialMoon.clone().lerp(V(...FLYBYS[1].p),sm(1.1,6.8,t));
}

export const SUN_DIRECTION=V(-.80,.32,-.53).normalize();
function ring(r,map){
 const g=new THREE.RingGeometry(r*1.25,r*2.28,160,8),p=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,(Math.hypot(p.getX(i),p.getY(i))-r*1.25)/(r*1.03),.5);
 uv.needsUpdate=true;g.rotateX(-Math.PI/2);
 const m=new THREE.ShaderMaterial({uniforms:{image:{value:map},sun:{value:SUN_DIRECTION},planetRadius:{value:r},fade:{value:1},center:{value:V()}},
 vertexShader:`varying vec2 vUv;varying vec3 world;void main(){vUv=uv;world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`uniform sampler2D image;uniform vec3 sun,center;uniform float planetRadius,fade;varying vec2 vUv;varying vec3 world;void main(){vec4 c=texture2D(image,vUv);vec3 q=world-center;float t=-dot(q,sun);float d=length(q+max(t,0.)*sun);float l=t>0.?mix(.09,1.,smoothstep(planetRadius*.97,planetRadius*1.035,d)):1.;gl_FragColor=vec4(c.rgb*l*.80,c.a*fade);
 #include <colorspace_fragment>
 }`,transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
 return new THREE.Mesh(g,m);
}
const files={Moon:'./assets/level1/lroc_color_poles_2k.webp',Mars:'./assets/mars.webp',Jupiter:'./assets/jupiter.webp',Saturn:'./assets/saturn.webp',Uranus:'./assets/uranus.webp',Neptune:'./assets/neptune.webp'};
export function buildCinematic(root,engine,sprite){
 const group=new THREE.Group();group.name='Reise aus dem Sonnensystem';root.add(group);
 const earth=createEarthTextures({renderer:engine.renderer,initialDate:new Date()}),maps=[],bodies=[];
 for(const v of FLYBYS){
  const map=v.key==='Earth'?earth.get():texture(files[v.key]);if(v.key!=='Earth')maps.push(map);
  const m=litMaterial(map,v.key==='Earth'?{earth:true,cloud:earth.clouds()}:{});m.uniforms.sunDir.value.copy(SUN_DIRECTION);m.uniforms.earthshine.value=.012;
  const anchor=new THREE.Group();anchor.name=v.name;anchor.position.set(...v.p);group.add(anchor);
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(v.r,96,64),m);mesh.rotation.y=v.key==='Earth'?1.4:.6;anchor.add(mesh);
  if(v.key==='Jupiter'||v.key==='Saturn')mesh.scale.y=.91;
  let rings=null;if(v.key==='Saturn'){const rt=texture('./assets/saturn_ring.webp');maps.push(rt);const r=ring(v.r,rt);r.rotation.z=.32;r.rotation.x=.12;r.material.uniforms.center.value.copy(anchor.position);anchor.add(r);rings=r;}
  const point=new THREE.Sprite(new THREE.SpriteMaterial({map:sprite,color:pointColors[v.key]??0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));point.name=v.name+' · ferner Lichtpunkt';anchor.add(point);
  m.transparent=true;m.depthWrite=true;
  bodies.push({v,anchor,mesh,point,rings});
 }
 const star=new THREE.Group();star.name='Proxima Centauri';star.position.set(1750,960,outbound(33.9));group.add(star);
 const starCore=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:0xffc58c,transparent:true,depthWrite:false,toneMapped:false}));star.add(starCore);
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:sprite,color:0xff9250,opacity:.93,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));star.add(glow);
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
 const camera=engine.camera,starView=new THREE.Vector3();
 function update(t){
  camera.position.copy(cinematicPose(t));camera.quaternion.copy(cinematicOrientation(t));camera.updateMatrixWorld(true);
  const active=visibleFlyby(t);
  const h=Math.max(1,engine.renderer.domElement.clientHeight||engine.renderer.domElement.height||720);
  const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))/camera.zoom;
  for(const {v,anchor,mesh,point,rings} of bodies){
   const moon=v.key==='Moon',earthBody=v.key==='Earth',local=t-v.start,span=v.until-v.start;
   anchor.visible=moon?t>=0&&t<v.until:active===v;if(!anchor.visible){mesh.visible=point.visible=false;if(rings)rings.visible=false;continue;}
   if(moon)anchor.position.copy(moonPosition(t));
   const distance=Math.max(v.r,camera.position.distanceTo(anchor.position));
   const w=earthBody||moon?1:sm(0,.25,local);
   const endFade=earthBody?1:1-sm(v.until-.25,v.until,t);
   if(earthBody||moon){
    mesh.scale.setScalar(1);mesh.visible=true;mesh.material.uniforms.alpha.value=endFade;mesh.material.depthWrite=true;
    point.visible=false;
   }else{
    // Start at sub-pixel size. The textured sphere is introduced at exactly
    // the same centre and angular size as the twinkling light, then grows.
    // Never turn on a pre-sized model in a single frame.
    const transition=sm(.8,1.45,local);
    const dotPx=.75+2.25*sm(0,.8,local);
    const joinRadius=distance*tan*dotPx/h;
    const maximumRadius=Math.min(v.r,distance*tan*(v.key==='Saturn'?.095:.18));
    const growth=sm(1.1,span-.50,local);
    const radius=THREE.MathUtils.lerp(joinRadius,Math.max(joinRadius,maximumRadius),growth);
    const scale=radius/v.r;
    mesh.scale.set(scale,(v.key==='Jupiter'||v.key==='Saturn')?scale*.91:scale,scale);
    mesh.material.uniforms.alpha.value=transition*w*endFade;mesh.material.depthWrite=transition>.97;mesh.visible=transition*w*endFade>.001;
    if(rings){rings.scale.setScalar(scale);rings.material.uniforms.planetRadius.value=radius;rings.material.uniforms.fade.value=transition*w*endFade*sm(1.35,2.5,local);rings.visible=mesh.visible;}
    const spriteDiameter=distance*2*tan*(dotPx*2.1)/h;
    point.scale.set(spriteDiameter,spriteDiameter,1);
    if(v.key==='Neptune')point.material.color.set(0xa9dfff).lerp(neptuneDeep,sm(.18,1.32,local));
    const twinkle=.82+.18*Math.sin(t*20+v.r)*Math.sin(t*33+v.p[0]);
    point.material.opacity=(1-transition)*w*endFade*twinkle;point.visible=point.material.opacity>.001;
   }
   if(earthBody)mesh.rotation.y=1.4+t*.18;else mesh.rotation.y=.6+t*.045;
  }
  star.visible=t>=28.5&&t<35.1;
  if(star.visible){
   const distance=Math.max(1,-starView.copy(star.position).applyMatrix4(camera.matrixWorldInverse).z),u=sm(28.5,33.4,t),fade=sm(28.5,28.8,t)*(1-sm(34.84,35.1,t));
   // A red dwarf: angular diameter grows continuously fivefold while it approaches.
   const corePx=.9*(1+4*u),r=distance*tan*corePx/h;
   starCore.scale.setScalar(r);starCore.material.opacity=fade;glow.scale.setScalar(r*8);glow.material.opacity=fade*.85*(.91+.09*Math.sin(t*21));
  }
  stars.visible=t>=21&&t<60;stars.position.copy(camera.position).multiplyScalar(.994);
  stars.material.opacity=.7*sm(21,29,t)*(1-.68*sm(32,38,t))*(1-sm(54,60,t));
  return active?(active.key==='Earth'?'Abflug von der Erde':'Vorbei am '+active.name):t<28.5?'Interstellarer Raum':t<35.1?'Vorbei an Proxima Centauri':t<TURN_START?'Wir verlassen die Galaxie':t<50?'Im intergalaktischen Raum':'Rückkehr zur Galaxie';
 }
 return {group,update,bodies,star,dispose(){earth.dispose();maps.forEach(t=>t.dispose());}};
}
