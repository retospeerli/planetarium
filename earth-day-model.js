import {THREE,box} from './engine.js?v=5.25';
import {V,litMaterial,mat} from './astro-room.js?v=1.29';
import {earthDayState,EARTH_ORBIT_STEP,EARTH_DAY_DURATION,narrationTime,earthTrack,swissNormal,SWISS_LON,MODEL_EARTH_DIAMETER,MODEL_ORBIT_LENGTH} from './earth-day-physics.js?v=1.32';
import {EARTH_TRACK_X,EARTH_TRACK_Y,EARTH_TRACK_Z} from './level3-layout.js?v=1.32';

// One freely moving 10 cm globe. Neither a tabletop nor a compressed orbit.
// True circular mean orbit: the unseen Sun is more than 1 km away in this scale.
export function buildEarthDayModel(root,images){
 const group=new THREE.Group();group.name='Erdtag · Bahn im Massstab';group.position.set(EARTH_TRACK_X,EARTH_TRACK_Y,EARTH_TRACK_Z);root.add(group);
 const r=MODEL_EARTH_DIAMETER/2,earth=new THREE.Group();earth.name='Erde · Ø 10 cm';group.add(earth);
 const tilt=new THREE.Group();tilt.rotation.x=THREE.MathUtils.degToRad(23.439);earth.add(tilt);
 const spin=new THREE.Group();tilt.add(spin);
 const material=litMaterial(images.day,{night:images.night});
 const globe=new THREE.Mesh(new THREE.SphereGeometry(r,64,48),material);spin.add(globe);
 // Coordinates use the equirectangular texture and Three.js SphereGeometry UVs.
 const normal=V(...swissNormal());
 const pin=new THREE.Group();pin.position.copy(normal.clone().multiplyScalar(r));pin.quaternion.setFromUnitVectors(V(0,1,0),normal);spin.add(pin);
 const pinMat=new THREE.MeshBasicMaterial({color:0xff4e37,toneMapped:false});
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.0015,.0015,.012,12),pinMat);shaft.position.y=.006;
 const tip=new THREE.Mesh(new THREE.SphereGeometry(.0045,20,12),new THREE.MeshBasicMaterial({color:0xff6d45,toneMapped:false}));tip.position.y=.014;pin.add(shaft,tip);
 // Thin continuous true arc directly below the moving Earth, with discreet
 // wall-mounted supports. No false shortened track and no inset.
 const pts=Array.from({length:257},(_,i)=>{const p=earthTrack(EARTH_ORBIT_STEP*i/256);return V(p.x,-.058,p.z);});
 const track=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),256,.004,8,false),mat(0x8bc5d7,{emissive:0x3c7f94,emissiveIntensity:.65,metalness:.28}));group.add(track);
 const metal=mat(0x586773,{metalness:.55,roughness:.4});
 for(let j=0;j<=20;j++){const p=earthTrack(EARTH_ORBIT_STEP*j/20),x=(-.48+p.x)/2;group.add(box(p.x+.48,.014,.025,metal,x,-.075,p.z),box(.025,.09,.06,metal,-.48,-.075,p.z));}
 // Nine fine ray arrows, always parallel locally; their direction changes
 // with the true orbital angle. They stop at the illuminated sphere, never
 // project through it. The beam translates with the Earth.
 const rayGeo=new THREE.BufferGeometry(),rays=new THREE.LineSegments(rayGeo,new THREE.LineBasicMaterial({color:0xffde87,toneMapped:false,transparent:true,opacity:.94}));rays.name='Einfallende Sonnenstrahlen';rays.raycast=()=>{};group.add(rays);
 const offsets=[-.032,0,.032],arr=new Float32Array(9*3*2*3);rayGeo.setAttribute('position',new THREE.BufferAttribute(arr,3));
 let elapsed=0,running=false,started=false;
 function sync(){
  const st=earthDayState(elapsed),p=earthTrack(st.orbit),sunDirection=V(Math.cos(st.orbit),0,-Math.sin(st.orbit));earth.position.set(p.x,0,p.z);
  spin.rotation.y=st.spin-SWISS_LON;material.uniforms.sunDir.value.copy(sunDirection);
  const side=V(Math.sin(st.orbit),0,Math.cos(st.orbit)),up=V(0,1,0),a=earth.position;let i=0;
  const put=v=>{arr[i++]=v.x;arr[i++]=v.y;arr[i++]=v.z;};
  for(const h of offsets)for(const w of offsets){
   const hit=Math.sqrt(Math.max(0,r*r-w*w-h*h)),offset=up.clone().multiplyScalar(h).addScaledVector(side,w);
   const end=a.clone().add(offset).addScaledVector(sunDirection,hit+.009),start=a.clone().add(offset).addScaledVector(sunDirection,.45);
   const head=end.clone().addScaledVector(sunDirection,.018);put(start);put(end);
   put(end);put(head.clone().addScaledVector(side,.006));put(end);put(head.clone().addScaledVector(side,-.006));
  }
  rayGeo.attributes.position.needsUpdate=true;rayGeo.computeBoundingSphere();
 }
 sync();return {group,earth,globe,pin,rays,track,start(){elapsed=0;started=true;running=true;sync();},update(dt,progress=null,paused=false){if(running&&!paused){elapsed=progress===null?Math.min(EARTH_DAY_DURATION,elapsed+dt):narrationTime(progress);if(elapsed>EARTH_DAY_DURATION-1e-6)elapsed=EARTH_DAY_DURATION;sync();if(elapsed===EARTH_DAY_DURATION)running=false;}},get running(){return running;},get started(){return started;},get elapsed(){return elapsed;},get info(){const s=earthDayState(elapsed),h=s.seconds/3600,d=earthTrack(s.orbit).distance;return s.phase+' · '+h.toFixed(2)+' h · '+d.toFixed(2)+' m auf der Erdbahn · '+(d/MODEL_EARTH_DIAMETER).toFixed(0)+' Erddurchmesser';}};
}
