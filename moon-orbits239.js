// A readable teaching model, NOT moon ephemerides or physical distance scale.
// Mean sidereal periods rounded from NASA/JPL Solar System Dynamics:
// https://ssd.jpl.nasa.gov/sats/elem/ ; https://science.nasa.gov/solar-system/moons/
import {THREE} from './engine.js?v=5.25';
import {bodyMaterial,moonLightState,regolithMaterial,applyMoonModel} from './level3-light239.js';
import {shapeFactors} from './solar-mission.js?v=1.82';
const TAU=Math.PI*2,DAY=86400000;
// Nominal teaching-model inclinations in degrees relative to the stated
// reference plane (not JPL's local Laplace planes). Fixed nodes are illustrative.
// Earth's Moon additionally models the 18.6-year nodal regression.
const sat=(name,id,period,orbit,radius,color=0xbfc2c2,inc=0,node=0,ref='equator')=>({name,id,period,orbit,radius,color,inc,node,ref});
export const MOON_ORBITS=Object.freeze({
 Earth:[sat('Mond','earthMoon',27.3217,.36,.058,0xbab8b1,5.145,125.08,'ecliptic')],
 Mars:[sat('Phobos','phobos',.31891,.26,.040,0x817568,1.08),sat('Deimos','deimos',1.26244,.43,.031,0x9a8e80,1.79,40)],
 Jupiter:[sat('Io','io',1.769,.54,.046,0xbfc2c2,.04),sat('Europa','europa',3.551,.68,.046,0xbfc2c2,.47,30),sat('Ganymed','ganymed',7.155,.84,.063,0xbfc2c2,.195,60),sat('Kallisto','kallisto',16.689,1.03,.055,0xbfc2c2,.28,90)],
 Saturn:[sat('Mimas','mimas',.942,.86,.026,0xc9c9c3,1.6),sat('Enceladus','enceladus',1.370,.95,.027,0xbfc2c2,.02,25),sat('Tethys','tethys',1.888,1.04,.029,0xc2c7c9,1.09,50),sat('Dione','dione',2.737,1.14,.031,0xbfc2c2,.02,75),sat('Rhea','rhea',4.518,1.24,.033,0xbfc2c2,.35,100),sat('Titan','titan',15.945,1.38,.058,0xbfc2c2,.33,125),sat('Iapetus','iapetus',79.322,1.58,.034,0xb9b5a9,15.5,150)],
 Uranus:[sat('Miranda',null,1.413,.36,.027,0x999b9b,4.4),sat('Ariel',null,2.520,.48,.041,0xc9cacc,.04,30),sat('Umbriel',null,4.144,.60,.040,0x777b80,.1,60),sat('Titania',null,8.706,.73,.046,0xb7b6b6,.1,90),sat('Oberon',null,13.463,.87,.044,0x929091,.1,120)],
 // 156.9° already reverses the direction of motion relative to Neptune's
 // spin axis. Positive period prevents a second (incorrect) inversion.
 Neptune:[sat('Proteus',null,1.122,.36,.029,0x73767b,.6),sat('Triton','triton',5.877,.53,.057,0xd0c2c1,156.9,45),sat('Nereid',null,360.14,.81,.029,0x99999a,5.1,319.5,'ecliptic')]
});
// Common limit avoids apparent stroboscopic backward motion at 3650 days/s.
// Relative sidereal periods are retained; planet dates/orbits are unaffected.
export const MOON_CLOCK_LIMIT=.40;
export function advanceMoonClock(clock,dt,speed){return clock+dt*Math.min(Math.max(0,speed),MOON_CLOCK_LIMIT)*DAY;}
const deg=THREE.MathUtils.degToRad;
const equatorNorth=new THREE.Vector3(),equatorX=new THREE.Vector3(),equatorZ=new THREE.Vector3(),basis=new THREE.Matrix4();
const Y=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0),inclinationQ=new THREE.Quaternion();
function orientEquator(plane,planet){
 // The IAU north pole used by bodyBasis is opposite to Uranus' actual
 // spin-angular-momentum pole (negative rotation rate).
 equatorNorth.copy(Y).applyQuaternion(planet.body.quaternion).normalize();
 if(planet.key==='Uranus')equatorNorth.negate();
 // Stable axes, independent of the planet's daily spin.
 equatorX.copy(X).addScaledVector(equatorNorth,-equatorNorth.x);
 if(equatorX.lengthSq()<1e-8)equatorX.set(0,0,1).addScaledVector(equatorNorth,-equatorNorth.z);
 equatorX.normalize();equatorZ.crossVectors(equatorX,equatorNorth).normalize();
 plane.quaternion.setFromRotationMatrix(basis.makeBasis(equatorX,equatorNorth,equatorZ));
}
function orientMoonPlane(plane,spec,days=0){
 const node=spec.node-(spec.name==='Mond'?360*((days/(18.6*365.25))%1):0);
 plane.quaternion.setFromAxisAngle(Y,deg(node)).multiply(inclinationQ.setFromAxisAngle(X,deg(spec.inc)));
}
function rocky(radius,seed){
 const g=new THREE.IcosahedronGeometry(radius,2),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i)/radius,y=p.getY(i)/radius,z=p.getZ(i)/radius,k=1+.12*Math.sin(x*5+y*7+seed)*Math.cos(z*6-y*3)+.06*Math.sin(x*12+z*8);p.setXYZ(i,x*radius*k,y*radius*k*.81,z*radius*k*.91);}
 g.computeVertexNormals();return g;
}
function pos(spec,a){
 // Nereid is a highly eccentric satellite; compress its true eccentricity
 // for the small exhibit while retaining the clearly elongated orbit.
 const e=spec.name==='Nereid'?.42:spec.name==='Mond'?.055:0,b=spec.orbit*Math.sqrt(1-e*e);
 return new THREE.Vector3(spec.orbit*(Math.cos(a)-e),0,-b*Math.sin(a));
}
export function buildMoonOrbitSystems(parent,orbiters,textures){
 const systems=new Map(),all=[],epoch=Date.UTC(2000,0,1,12);
 for(const planet of orbiters){
  const specs=MOON_ORBITS[planet.key];if(!specs)continue;
  const group=new THREE.Group();group.name=planet.key+' · Mondumlaufbahnen';group.visible=false;parent.add(group);
  // Reference planes follow the actual rendered pole without body spin or scale.
  const equatorial=new THREE.Group(),ecliptic=new THREE.Group();group.add(equatorial,ecliptic);
  orientEquator(equatorial,planet);
  const nodes=[];
  specs.forEach((spec,i)=>{
   const orbitalPlane=new THREE.Group();orientMoonPlane(orbitalPlane,spec);(spec.ref==='ecliptic'?ecliptic:equatorial).add(orbitalPlane);
   const points=Array.from({length:128},(_,j)=>pos(spec,TAU*j/128));
   const track=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x8cb8cf,transparent:true,opacity:.54,depthWrite:false}));track.name=spec.name+' · Umlaufbahn';track.raycast=()=>{};orbitalPlane.add(track);
   const pivot=new THREE.Group();pivot.name=spec.name;orbitalPlane.add(pivot);
   const isRock=['phobos','deimos'].includes(spec.id)||spec.name==='Proteus'||spec.name==='Nereid';
   const map=textures[spec.id],lightState=moonLightState();let material;
   if(map)material=bodyMaterial(map,{key:spec.name,state:lightState});
   else{const source=new THREE.MeshStandardMaterial({color:spec.color,roughness:.95});material=regolithMaterial(source,lightState);source.dispose();}
   const mesh=new THREE.Mesh(isRock?rocky(spec.radius,i+7):new THREE.SphereGeometry(spec.radius,28,20),material);pivot.add(mesh);
   const node={planet:planet.key,spec,group,plane:orbitalPlane,track,pivot,mesh,material,lightState,phase:(i*2.399963+spec.name.length*.57)%TAU};nodes.push(node);all.push(node);
  });systems.set(planet.key,{group,planet,nodes,equatorial,ecliptic,sun:new THREE.Vector3(),center:new THREE.Vector3(),scale:new THREE.Vector3(),factor:shapeFactors(planet.key)[0]});
 }
 function setVisible(value){for(const s of systems.values())s.group.visible=value;}
 function update(clock,visible){
  const days=(clock-epoch)/DAY;setVisible(visible);if(!visible)return;
  for(const s of systems.values()){
   s.group.position.copy(s.planet.anchor.position);orientEquator(s.equatorial,s.planet);const sun=s.sun.copy(s.group.position).negate().normalize();s.planet.anchor.getWorldPosition(s.center);s.planet.anchor.getWorldScale(s.scale);
   for(const node of s.nodes){
    const {spec,pivot,material}=node,a=node.phase+TAU*(days%Math.abs(spec.period))/spec.period;
    if(spec.name==='Mond')orientMoonPlane(node.plane,spec,days);
    pivot.position.copy(pos(spec,a));pivot.rotation.y=a+Math.PI; // synchronous spin (schematic)
    node.lightState.sunDir.value.copy(sun);node.lightState.occCenter.value.copy(s.center);node.lightState.occRadius.value=s.planet.r*s.factor*s.scale.x;
   }
  }
 }
 // Reuse the genuine Mars GLB geometry and materials if the tabletop model
 // has loaded. Only the detached miniature changes; the original is untouched.
 function useMarsModel(name,source){
  const node=all.find(n=>n.spec.name===name);if(!node||!source)return;
  // Clone only the model hierarchy. The original fit-to-table scale is kept
  // inside the clone, then fit uniformly to this orbit's display diameter.
  const clone=source.clone(true);clone.updateWorldMatrix(true,true);const bounds=new THREE.Box3().setFromObject(clone),size=bounds.getSize(new THREE.Vector3()),max=Math.max(size.x,size.y,size.z);
  if(!Number.isFinite(max)||max<=0)return;
  applyMoonModel(clone,node.lightState);const holder=new THREE.Group();holder.add(clone);const scale=node.spec.radius*2/max,center=bounds.getCenter(new THREE.Vector3());holder.scale.setScalar(scale);holder.position.copy(center).multiplyScalar(-scale);
  node.mesh.geometry.dispose();node.mesh.material.dispose();node.mesh.removeFromParent();node.mesh=holder;node.pivot.add(holder);
 }
 function collisionBodies(){
  return all.filter(n=>n.group.visible).map(n=>({center:n.pivot.getWorldPosition(new THREE.Vector3()),r:n.spec.radius}));
 }
 return {systems,all,update,setVisible,useMarsModel,collisionBodies};
}
