import {THREE} from './engine.js?v=5.25';
import {V,litMaterial,mat} from './astro-room.js?v=1.29';
import {earthDayState,EARTH_ORBIT_STEP,EARTH_DAY_DURATION,narrationTime} from './earth-day-physics.js';
export function buildEarthDayModel(desk,images,sunTexture){
 const group=new THREE.Group();group.position.set(-.70,.83,-.10);desk.add(group);
 const sun=new THREE.Mesh(new THREE.SphereGeometry(.19,40,28),new THREE.MeshBasicMaterial({map:sunTexture,toneMapped:false}));sun.position.set(-.62,.26,0);group.add(sun);
 const guideMat=new THREE.LineBasicMaterial({color:0x91cbe0}),yellow=new THREE.LineBasicMaterial({color:0xffcf61});
 const orbitRadius=1.25,origin=V(-.62,.26,0),earth=new THREE.Group();group.add(earth);
 const spin=new THREE.Group();earth.add(spin);const globe=new THREE.Mesh(new THREE.SphereGeometry(.235,48,32),new THREE.MeshBasicMaterial({map:images.day,toneMapped:false}));spin.add(globe);
 // Mark the same equatorial observer and show the incoming sunlight direction.
 const pin=new THREE.Mesh(new THREE.SphereGeometry(.019,16,12),new THREE.MeshBasicMaterial({color:0x64f0ee}));pin.position.set(-.249,0,0);spin.add(pin);
 const starDir=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(),V()]),guideMat),sunDir=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(),V()]),yellow);group.add(starDir,sunDir);
 const arc=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:64},(_,i)=>origin.clone().add(V(orbitRadius*Math.cos(i*.12/63),0,-orbitRadius*Math.sin(i*.12/63))))),guideMat);group.add(arc);
 // Magnified inset visualizes the small orbit advance (actual model uses the correct angle).
 const inset=new THREE.Group();inset.position.set(.1,.03,.42);group.add(inset);
 const p0=V(-.25,0,0),p1=V(.25,0,0);inset.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p0,p1]),guideMat));const dot=new THREE.Mesh(new THREE.SphereGeometry(.022,16,12),new THREE.MeshBasicMaterial({color:0xffcf61}));inset.add(dot);
 let elapsed=0,running=false,started=false;
 function lineSet(line,a,b){const p=line.geometry.attributes.position;p.setXYZ(0,a.x,a.y,a.z);p.setXYZ(1,b.x,b.y,b.z);p.needsUpdate=true;line.geometry.computeBoundingSphere();}
 function sync(){const st=earthDayState(elapsed);earth.position.copy(origin).add(V(orbitRadius*Math.cos(st.orbit),0,-orbitRadius*Math.sin(st.orbit)));spin.rotation.y=st.spin;lineSet(starDir,earth.position,earth.position.clone().add(V(-.43,0,0)));lineSet(sunDir,earth.position,earth.position.clone().add(origin.clone().sub(earth.position).normalize().multiplyScalar(.43)));dot.position.lerpVectors(p0,p1,st.orbit/EARTH_ORBIT_STEP);}
 sync();return {group,start(){elapsed=0;started=true;running=true;sync();},update(dt,progress=null,paused=false){if(running&&!paused){elapsed=progress===null?Math.min(EARTH_DAY_DURATION,elapsed+dt):narrationTime(progress);if(elapsed>EARTH_DAY_DURATION-1e-6)elapsed=EARTH_DAY_DURATION;sync();if(elapsed===EARTH_DAY_DURATION)running=false;}},get running(){return running;},get started(){return started;},get info(){const s=earthDayState(elapsed),h=s.seconds/3600;return s.phase+' · '+h.toFixed(2)+' h · Erdbahn '+(s.orbit*180/Math.PI).toFixed(3)+'° · '+Math.round(s.seconds*29.78).toLocaleString('de-CH')+' km (Linien-Inset vergrössert)';}};
}
