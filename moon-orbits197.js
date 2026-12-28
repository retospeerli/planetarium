// A readable teaching model, NOT moon ephemerides or physical distance scale.
// Mean sidereal periods rounded from NASA/JPL Solar System Dynamics:
// https://ssd.jpl.nasa.gov/sats/elem/ ; https://science.nasa.gov/solar-system/moons/
import {THREE} from './engine.js?v=5.25';
import {litMaterial} from './astro-room.js?v=1.68';
const TAU=Math.PI*2,DAY=86400000;
// name, map id (null: rock/ice schematic), sidereal days, model orbital radius,
// visible body radius, simple neutral display colour, inclination to equator.
const sat=(name,id,period,orbit,radius,color=0xbfc2c2,inc=0)=>({name,id,period,orbit,radius,color,inc});
export const MOON_ORBITS=Object.freeze({
 Earth:[sat('Mond','earthMoon',27.3217,.36,.058,0xbab8b1,5.145)],
 Mars:[sat('Phobos','phobos',.31891,.26,.040,0x817568,1.1),sat('Deimos','deimos',1.26244,.43,.031,0x9a8e80,1.8)],
 Jupiter:[sat('Io','io',1.769,.54,.046),sat('Europa','europa',3.551,.68,.046),sat('Ganymed','ganymed',7.155,.84,.063),sat('Kallisto','kallisto',16.689,1.03,.055)],
 Saturn:[sat('Mimas','mimas',.942,.86,.026,0xc9c9c3,1.6),sat('Enceladus','enceladus',1.370,.95,.027),sat('Tethys','tethys',1.888,1.04,.029,0xc2c7c9,1.1),sat('Dione','dione',2.737,1.14,.031),sat('Rhea','rhea',4.518,1.24,.033),sat('Titan','titan',15.945,1.38,.058),sat('Iapetus','iapetus',79.322,1.58,.034,0xb9b5a9,15.5)],
 Uranus:[sat('Miranda',null,1.413,.36,.027,0x999b9b,4.3),sat('Ariel',null,2.520,.48,.041,0xc9cacc),sat('Umbriel',null,4.144,.60,.040,0x777b80),sat('Titania',null,8.706,.73,.046,0xb7b6b6),sat('Oberon',null,13.463,.87,.044,0x929091)],
 Neptune:[sat('Proteus',null,1.122,.36,.029,0x73767b),sat('Triton',null,-5.877,.53,.057,0xd0c2c1,23),sat('Nereid',null,360.14,.81,.029,0x99999a,7)]
});
// Common limit avoids apparent stroboscopic backward motion at 3650 days/s.
// Relative sidereal periods are retained; planet dates/orbits are unaffected.
export const MOON_CLOCK_LIMIT=.40;
export function advanceMoonClock(clock,dt,speed){return clock+dt*Math.min(Math.max(0,speed),MOON_CLOCK_LIMIT)*DAY;}
const deg=THREE.MathUtils.degToRad;
const obliquity={Earth:0,Mars:25.2,Jupiter:3.13,Saturn:26.7,Uranus:97.8,Neptune:28.3};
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
  // Fixed plane, independent of the planet's spinning body and model scale.
  // Earth's moon uses the ecliptic; all other regular moons approximate equators.
  const plane=new THREE.Group();plane.rotation.z=deg(obliquity[planet.key]||0);group.add(plane);
  const nodes=[];
  specs.forEach((spec,i)=>{
   const orbitalPlane=new THREE.Group();orbitalPlane.rotation.x=deg(spec.inc);plane.add(orbitalPlane);
   const points=Array.from({length:128},(_,j)=>pos(spec,TAU*j/128));
   const track=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x8cb8cf,transparent:true,opacity:.54,depthWrite:false}));track.name=spec.name+' · Umlaufbahn';track.raycast=()=>{};orbitalPlane.add(track);
   const pivot=new THREE.Group();pivot.name=spec.name;orbitalPlane.add(pivot);
   const isRock=['phobos','deimos'].includes(spec.id)||spec.name==='Proteus'||spec.name==='Nereid';
   const map=textures[spec.id];let material;
   if(map){material=litMaterial(map);material.uniforms.earthshine.value=.18;}
   else material=new THREE.MeshStandardMaterial({color:spec.color,roughness:.95,metalness:0,emissive:spec.color,emissiveIntensity:.11});
   const mesh=new THREE.Mesh(isRock?rocky(spec.radius,i+7):new THREE.SphereGeometry(spec.radius,28,20),material);pivot.add(mesh);
   const node={planet:planet.key,spec,group,plane:orbitalPlane,track,pivot,mesh,material,phase:(i*2.399963+spec.name.length*.57)%TAU};nodes.push(node);all.push(node);
  });systems.set(planet.key,{group,planet,nodes});
 }
 function setVisible(value){for(const s of systems.values())s.group.visible=value;}
 function update(clock,visible){
  const days=(clock-epoch)/DAY;setVisible(visible);if(!visible)return;
  for(const s of systems.values()){
   s.group.position.copy(s.planet.anchor.position);const sun=s.group.position.clone().negate().normalize();
   for(const node of s.nodes){
    const {spec,pivot,material}=node,a=node.phase+TAU*(days%Math.abs(spec.period))/spec.period;
    pivot.position.copy(pos(spec,a));pivot.rotation.y=a+Math.PI; // synchronous spin (schematic)
    if(material.uniforms?.sunDir)material.uniforms.sunDir.value.copy(sun);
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
  const holder=new THREE.Group();holder.add(clone);const scale=node.spec.radius*2/max,center=bounds.getCenter(new THREE.Vector3());holder.scale.setScalar(scale);holder.position.copy(center).multiplyScalar(-scale);
  node.mesh.geometry.dispose();node.mesh.material.dispose();node.mesh.removeFromParent();node.mesh=holder;node.pivot.add(holder);
 }
 function collisionBodies(){
  return all.filter(n=>n.group.visible).map(n=>({center:n.pivot.getWorldPosition(new THREE.Vector3()),r:n.spec.radius}));
 }
 return {systems,all,update,setVisible,useMarsModel,collisionBodies};
}
