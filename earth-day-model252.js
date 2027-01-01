import {THREE,box} from './engine.js?v=5.25';
import {V,mat} from './astro-room.js?v=1.68';
import {bodyMaterial} from './level3-light239.js';
import {earthDayState,earthPose,woz,EARTH_DAY_MARKS,EARTH_AXIS_AZIMUTH,EARTH_OBLIQUITY,EARTH_ORBIT_STEP,earthTrack,swissNormal,MODEL_EARTH_DIAMETER} from './earth-day-physics.js?v=1.34';
import {EARTH_TRACK_X,EARTH_TRACK_Y,EARTH_TRACK_Z} from './level3-layout.js?v=1.87';

// One freely moving 10 cm globe. Neither a tabletop nor a compressed orbit.
// True circular mean orbit: the unseen Sun is more than 1 km away in this scale.
export function buildEarthDayModel(root,images,{x=EARTH_TRACK_X,y=EARTH_TRACK_Y,z=EARTH_TRACK_Z,yaw=0}={}){
 const group=new THREE.Group();group.name='Erdtag · Bahn im Massstab';group.position.set(x,y,z);group.rotation.y=yaw;root.add(group);
 // The lighting shader uses world-space normals. Rotate only its light vector;
 // the reference rays, ghosts, trajectory and Earth spin remain in local space.
 const worldSun=dir=>dir.clone().applyAxisAngle(V(0,1,0),yaw);
 const r=MODEL_EARTH_DIAMETER/2,earth=new THREE.Group();earth.name='Erde · Ø 10 cm';group.add(earth);
 const tilt=new THREE.Group();tilt.quaternion.setFromAxisAngle(V(0,1,0),EARTH_AXIS_AZIMUTH).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),EARTH_OBLIQUITY));earth.add(tilt);
 const spin=new THREE.Group();tilt.add(spin);
 // Set the complete orientation, not a single Euler component: after cloning
 // Three.js may represent the same rotation with non-zero Euler X and Z.
 const spinAxis=V(0,1,0);
 const setSpinPose=(target,angle)=>target.quaternion.setFromAxisAngle(spinAxis,angle);
 const material=bodyMaterial(images.day,{key:'Earth',cloud:images.cloud,earth:true});
 const globe=new THREE.Mesh(new THREE.SphereGeometry(r,64,48),material);spin.add(globe);
 // Coordinates use the equirectangular texture and Three.js SphereGeometry UVs.
 const normal=V(...swissNormal());normal.y=0;normal.normalize();
 const pin=new THREE.Group();pin.position.copy(normal.clone().multiplyScalar(r));pin.quaternion.setFromUnitVectors(V(0,1,0),normal);spin.add(pin);
 const pinMat=new THREE.MeshBasicMaterial({color:0xff4e37,toneMapped:false});
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.0015,.0015,.012,12),pinMat);shaft.position.y=.006;
 const tip=new THREE.Mesh(new THREE.SphereGeometry(.0045,20,12),new THREE.MeshBasicMaterial({color:0xff6d45,toneMapped:false}));tip.position.y=.014;pin.add(shaft,tip);
 // Red reference ray: at the initial noon it points towards the Sun (+X),
 // opposite the incoming yellow arrows. Store that direction in the pin's
 // local frame ONCE; it must subsequently turn rigidly with Earth's spin.
 const referenceRay=new THREE.Group();referenceRay.name='Roter Sonnenrichtungsstrahl';
 referenceRay.position.set(0,0,0);
 const initialOrientation=tilt.quaternion.clone()
  .multiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),earthPose(0).spinAngle))
  .multiply(pin.quaternion);
 const initialDirection=V(1,0,0).applyQuaternion(initialOrientation.invert());
 referenceRay.quaternion.setFromUnitVectors(V(0,1,0),initialDirection);
 pin.add(referenceRay);
 const redMaterial=new THREE.MeshBasicMaterial({color:0xff2525,toneMapped:false});
 const rayLength=1.0,headLength=.018;
 const redShaft=new THREE.Mesh(new THREE.CylinderGeometry(.0013,.0013,rayLength-headLength,10),redMaterial);
 redShaft.position.y=(rayLength-headLength)/2;
 const redHead=new THREE.Mesh(new THREE.ConeGeometry(.0045,headLength,12),redMaterial);
 redHead.position.y=rayLength-headLength/2;
 referenceRay.add(redShaft,redHead);referenceRay.traverse(o=>{o.raycast=()=>{};});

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
 // Snapshots remain at the exact positions and orientations where each local
 // hour occurred. No accumulated interpolation or frame-dependent spacing.
 const ghosts=new THREE.Group();ghosts.name='Stundenbilder · WOZ';group.add(ghosts);
 const snapshots=[];let nextMark=0;
 function clockLabel(mark){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=mark.kind==='hour'?176:256;
  const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';
  const accent=mark.kind==='sidereal'?'#ffdb92':mark.kind==='solar'?'#a5ffe0':'#e9f5ff';
  ctx.lineJoin='round';ctx.strokeStyle='#111c25';ctx.lineWidth=13;
  ctx.font='bold 126px monospace';ctx.strokeText(mark.clock,256,mark.kind==='hour'?88:75);ctx.fillStyle=accent;ctx.fillText(mark.clock,256,mark.kind==='hour'?88:75);
  if(mark.kind!=='hour'){ctx.font='bold 54px system-ui';const caption=mark.kind==='sidereal'?'1 Eigendrehung':'Sonnentag';ctx.strokeText(caption,256,187);ctx.fillText(caption,256,187);}
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
  label.scale.set(mark.kind==='hour'?.26:.36,mark.kind==='hour'?.0894:.18,1);label.name=mark.clock+' WOZ';label.raycast=()=>{};
  return label;
 }
 function addSnapshot(mark){
  const pose=earthPose(mark.seconds),p=earthTrack(pose.orbit),sun=V(Math.cos(pose.orbit),0,-Math.sin(pose.orbit));
  const holder=new THREE.Group();holder.name=mark.clock+' WOZ · '+mark.kind;holder.position.set(p.x,0,p.z);ghosts.add(holder);
  let ghost=null;
  // At 24 h the opaque moving Earth remains visible as the last position.
  // Its clock is still recorded. All earlier positions are translucent.
  if(mark.kind!=='solar'){
   ghost=earth.clone(true);ghost.position.set(0,0,0);ghost.name='Erdgeist';
   // Keep only the moving Earth's reference beam: the hourly ghosts must
   // not leave a fan of red rays obscuring the angular comparison.
   ghost.getObjectByName(referenceRay.name)?.removeFromParent();
   const ghostTilt=ghost.children[0],ghostSpin=ghostTilt.children[0];
   setSpinPose(ghostSpin,pose.spinAngle);
   // Capture the exact hour as an immutable local transform of the whole
   // globe and pin. No subsequent live-Earth rotation can affect this copy.
   ghost.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;});
   ghost.traverse(o=>{o.raycast=()=>{};if(!o.isMesh)return;
    if(o.geometry===globe.geometry){o.material=bodyMaterial(images.day,{key:'Earth',cloud:images.cloud,earth:true});o.material.transparent=true;o.material.depthWrite=false;o.material.uniforms.alpha.value=.53;o.material.uniforms.sunDir.value.copy(worldSun(sun));}
    else{ o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.78;o.material.depthWrite=false; }
   });
   holder.add(ghost);
  }
  const label=clockLabel(mark),offset=mark.kind==='sidereal'?-.22:mark.kind==='solar'?.22:0;
  label.position.set(0,mark.kind==='hour'?.16:.235,offset);holder.add(label);
  if(mark.kind!=='hour'){
   const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0,.066,0),V(0,.122,offset)]),new THREE.LineBasicMaterial({color:mark.kind==='sidereal'?0xffdb92:0xa5ffe0,transparent:true,opacity:.84}));
   l.raycast=()=>{};holder.add(l);
  }
  snapshots.push({kind:mark.kind,seconds:mark.seconds,clock:mark.clock,holder,ghost,label});
 }
 function resetSnapshots(){
  for(const s of snapshots){
   s.holder.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose();}else if(o.isLine){o.geometry.dispose();o.material.dispose();}else if(o.isMesh)o.material.dispose();});
   s.holder.removeFromParent();
  }
  snapshots.length=0;nextMark=0;
 }
 // Noon remains visible during the introduction; the first ghost is recorded at the start cue.
 const initialClock=clockLabel(EARTH_DAY_MARKS[0]);initialClock.position.set(0,.16,0);group.add(initialClock);
 let elapsed=0,phase='idle',started=false;
 function sync(){
  const st=earthDayState(elapsed),p=earthTrack(st.orbit),sunDirection=V(Math.cos(st.orbit),0,-Math.sin(st.orbit));earth.position.set(p.x,0,p.z);
  setSpinPose(spin,st.spinAngle);material.uniforms.sunDir.value.copy(worldSun(sunDirection));
  const side=V(Math.sin(st.orbit),0,Math.cos(st.orbit)),up=V(0,1,0),a=earth.position;let i=0;
  const put=v=>{arr[i++]=v.x;arr[i++]=v.y;arr[i++]=v.z;};
  for(const h of offsets)for(const w of offsets){
   const hit=Math.sqrt(Math.max(0,r*r-w*w-h*h)),offset=up.clone().multiplyScalar(h).addScaledVector(side,w);
   // Extend only the central yellow ray to the reference length, so
   // the small directional mismatch can be compared over a full metre.
   const end=a.clone().add(offset).addScaledVector(sunDirection,hit+.009),start=a.clone().add(offset).addScaledVector(sunDirection,h===0&&w===0?hit+.009+rayLength:.45);
   const head=end.clone().addScaledVector(sunDirection,.018);put(start);put(end);
   put(end);put(head.clone().addScaledVector(side,.006));put(end);put(head.clone().addScaledVector(side,-.006));
  }
  rayGeo.attributes.position.needsUpdate=true;rayGeo.computeBoundingSphere();
 }
 function record(){const seconds=earthDayState(elapsed).seconds;while(nextMark<EARTH_DAY_MARKS.length&&EARTH_DAY_MARKS[nextMark].seconds<=seconds+1e-7)addSnapshot(EARTH_DAY_MARKS[nextMark++]);}
 sync();return {group,earth,globe,pin,rays,referenceRay,track,ghosts,snapshots,
  start(){resetSnapshots();elapsed=0;started=true;phase='waiting';initialClock.visible=true;sync();},
  update(cue){
   if(!started||!cue)return;
   phase=cue.phase;
   if(!cue.record)return;
   initialClock.visible=false;
   // The controller supplies the same model clock as before. Freeze the
   // actual geometry (not merely its caption) for the narration pauses.
   if(elapsed!==cue.elapsed||nextMark===0){elapsed=cue.elapsed;sync();record();}
  },
  dispose(){resetSnapshots();},
  get running(){return phase==='rotating'||phase==='rest';},get waiting(){return phase==='waiting';},get phase(){return phase;},get started(){return started;},get elapsed(){return elapsed;},
  get info(){if(phase==='waiting')return '12:00 Uhr WOZ';const s=earthDayState(elapsed),d=earthTrack(s.orbit).distance;return woz(s.seconds)+' Uhr WOZ · '+s.phase+' · '+d.toFixed(2)+' m auf der Erdbahn';}
 };
}
