// A human arm is two fixed-length bones with one elbow and one wrist.
// Rubber is only the covering: the segments do not stretch or snake.
import {THREE} from './engine.js?v=5.25';
import {ARM_LENGTHS} from './arm-kinematics.js?v=1.27';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
// Same 72-position, fixed-length elbow solver as the original arm-kinematics
// module. Scalar scratch storage removes hundreds of allocations per IK pose.
// The shared solver remains unchanged for every other level.
const ANGLE_COS=Float64Array.from({length:72},(_,k)=>Math.cos((k>36?k-72:k)*Math.PI/36));
const ANGLE_SIN=Float64Array.from({length:72},(_,k)=>Math.sin((k>36?k-72:k)*Math.PI/36));
export function createArmSolver(){
 const axis=V(),pole=V(),perp=V(),center=V(),u=V(),v=V(),delta=V(),wrist=V(),elbow=V();
 const {upper,forearm}=ARM_LENGTHS,min=Math.sqrt(upper*upper+forearm*forearm+2*upper*forearm*Math.cos(150*Math.PI/180)),max=upper+forearm-.008;
 const result={wrist,elbow,upper,forearm};
 return (shoulder,wanted,side)=>{
  delta.copy(wanted).sub(shoulder);const d=Math.hypot(delta.x,delta.y,delta.z);
  if(d>1e-8)axis.copy(delta).multiplyScalar(1/d);else axis.set(0,0,-1);
  const distance=Math.max(min,Math.min(max,d));wrist.copy(shoulder).addScaledVector(axis,distance);
  pole.set(side,-.28,-.22);perp.copy(pole).addScaledVector(axis,-pole.dot(axis));
  if(Math.hypot(perp.x,perp.y,perp.z)<1e-5){pole.set(side,0,-1);perp.copy(pole).addScaledVector(axis,-pole.dot(axis));}
  if(Math.hypot(perp.x,perp.y,perp.z)<1e-5)perp.set(0,1,0).addScaledVector(axis,-axis.y);
  const a=(upper*upper-forearm*forearm+distance*distance)/(2*distance),h=Math.sqrt(Math.max(0,upper*upper-a*a));
  center.copy(shoulder).addScaledVector(axis,a);u.copy(perp).multiplyScalar(1/(Math.hypot(perp.x,perp.y,perp.z)||1));v.crossVectors(axis,u);v.multiplyScalar(1/(Math.hypot(v.x,v.y,v.z)||1));
  let best=Infinity;
  for(let k=0;k<72;k++){const c=ANGLE_COS[k],s=ANGLE_SIN[k],x=center.x+(u.x*c+v.x*s)*h,y=center.y+(u.y*c+v.y*s)*h,z=center.z+(u.z*c+v.z*s)*h;
   const penalty=Math.max(0,z-.425)**2+Math.max(0,.08-y)**2+Math.max(0,y-.67)**2+Math.max(0,Math.abs(x)-.745)**2,score=1-c+penalty*1600;
   if(score<best){best=score;elbow.set(x,y,z);}
  }
  return result;
 };
}
function meshSkin(parent,material,rings,sides=24){
 const geo=new THREE.BufferGeometry(),positions=new Float32Array((rings*sides+2)*3),uv=new Float32Array((rings*sides+2)*2),index=[];
 for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){uv[2*(i*sides+j)]=j/sides;uv[2*(i*sides+j)+1]=i/(rings-1);}geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 for(let i=0;i<rings-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;index.push(a,b,c,b,d,c);}
 // Seal both ends of every skin with consistently wound triangle fans.
 const start=rings*sides,end=start+1;
 for(let j=0;j<sides;j++){const k=(j+1)%sides,a=(rings-1)*sides+j,b=(rings-1)*sides+k;index.push(start,k,j,end,a,b);}
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geo.setIndex(index);
 const mesh=new THREE.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=false;mesh.frustumCulled=true;parent.add(mesh);
 const tangent=V(),normal=V(),prior=V(),binormal=V(),cos=Float64Array.from({length:sides},(_,j)=>Math.cos(TAU*j/sides)),sin=Float64Array.from({length:sides},(_,j)=>Math.sin(TAU*j/sides));
 return {mesh,update(points,radii,width=.96){
  for(let i=0;i<points.length;i++){
   const t=tangent.copy(points[Math.min(i+1,points.length-1)]).sub(points[Math.max(i-1,0)]).normalize();
   // Parallel transport of the section plane across the single elbow hinge.
   const n=i?normal.copy(prior).addScaledVector(t,-prior.dot(t)):normal.set(0,1,0).addScaledVector(t,-t.y);
   if(n.lengthSq()<1e-6)n.set(1,0,0).addScaledVector(t,-t.x);n.normalize();prior.copy(n);
   const b=binormal.copy(t).cross(n).normalize(),r=radii[i];
   for(let j=0;j<sides;j++){const k=(i*sides+j)*3,cu=cos[j]*r,sv=sin[j]*r*(Array.isArray(width)?width[i]:width);positions[k]=points[i].x+n.x*cu+b.x*sv;positions[k+1]=points[i].y+n.y*cu+b.y*sv;positions[k+2]=points[i].z+n.z*cu+b.z*sv;}
  }
  points[0].toArray(positions,start*3);points.at(-1).toArray(positions,end*3);
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
 }};
}
function sphere(root,mat,scale,position){const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),mat);m.scale.copy(scale);m.position.copy(position);m.castShadow=false;m.receiveShadow=false;root.add(m);return m;}
const SEGMENT_FRACTIONS=[0,.12,.50,.88],FINGER_LENGTHS=[.43,.33,.24],FINGER_BENDS=[.82,.90,.51];
function fillSegmentPoints(points,out){for(let i=0;i<3;i++)for(let j=0;j<4;j++)out[4*i+j].copy(points[i]).lerp(points[i+1],SEGMENT_FRACTIONS[j]);out[12].copy(points[3]);return out;}
// Upload the five independently modeled digits, palm and knuckles together.
// The source meshes remain CPU-side for the exact original IK articulation.
// Only flex changes rewrite the combined GPU vertex buffer.
function handBatch(hand,material){
 const parts=hand.children.filter(o=>o.isMesh),counts=parts.map(o=>o.geometry.attributes.position.count),n=counts.reduce((a,b)=>a+b,0),ic=parts.reduce((a,o)=>a+o.geometry.index.count,0);
 const positions=new Float32Array(n*3),normals=new Float32Array(n*3),uv=new Float32Array(n*2),indices=new Uint32Array(ic),geo=new THREE.BufferGeometry(),v=V(),normal=V(),nm=new THREE.Matrix3();
 let offset=0,k=0;for(const o of parts){const g=o.geometry;for(let i=0;i<g.index.count;i++)indices[k++]=offset+g.index.getX(i);uv.set(g.attributes.uv.array,offset*2);offset+=g.attributes.position.count;o.removeFromParent();}
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('normal',new THREE.BufferAttribute(normals,3).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(indices,1));
 const mesh=new THREE.Mesh(geo,material);mesh.name='Butylhandschuh · Handfläche und fünf einzeln artikulierte Finger';mesh.castShadow=mesh.receiveShadow=false;hand.add(mesh);
 function update(){let off=0;for(const o of parts){o.updateMatrix();nm.getNormalMatrix(o.matrix);const a=o.geometry.attributes.position,b=o.geometry.attributes.normal;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrix).toArray(positions,off*3);normal.fromBufferAttribute(b,i).applyMatrix3(nm).normalize().toArray(normals,off*3);off++;}}geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true;geo.computeBoundingSphere();}
 return {mesh,update,dispose(){for(const o of parts)o.geometry.dispose();}};
}
export function createSoftGlove(root,material,port,side){
 const sleeve=meshSkin(root,material,33,24),hand=new THREE.Group();hand.name=side===1?'Rechter menschlicher Arbeitshandschuh':'Linker menschlicher Arbeitshandschuh';root.add(hand);
 // Continuous palm, including the tapered heel of the hand and knuckles.
 const palm=meshSkin(hand,material,11,24);
 const zs=[.116,.105,.090,.075,.060,.045,.030,.015,0,-.012,-.022];
 palm.update(zs.map((z,i)=>V(0,-.009*(1-i/10),z)),
  [.028,.030,.029,.029,.027,.026,.025,.024,.023,.021,.016],
  [1,1.04,1.23,1.48,1.75,1.96,2.12,2.30,2.42,2.55,3.05]);
 // Overlapping sealed rubber transitions at the palm heel and the knuckles.
 // Their centres and the original IK pose do not change.
 sphere(hand,material,V(.034,.031,.024),V(0,-.009,.106));
 for(let i=0;i<4;i++)sphere(hand,material,V(.016,.018,.021),V((i-1.5)*.026,0,-.013));
 sphere(hand,material,V(.022,.023,.030),V(-side*.034,-.002,.057));
 // The flange closes the annular gap between port and flexible sleeve.
 const flange=new THREE.Mesh(new THREE.TorusGeometry(.107,.015,10,36),material);flange.position.copy(port);flange.position.z+=.022;root.add(flange);
 const lengths=side===1?[.073,.087,.081,.063]:[.063,.081,.087,.073];
 const fingers=Array.from({length:4},(_,i)=>({mesh:meshSkin(hand,material,13,12),tip:sphere(hand,material,V(.010,.010,.011),V()),x:(i-1.5)*.026,length:lengths[i]}));
 const thumb={mesh:meshSkin(hand,material,13,12),tip:sphere(hand,material,V(.013,.013,.014),V())};
 fingers.forEach((f,i)=>f.mesh.mesh.name='Butyl-Finger '+(i+1));thumb.mesh.mesh.name='Butyl-Daumen';
 const tipLocal=V(),lastTarget=V(Infinity,Infinity,Infinity);let grip=.12,lastPose=null,lastTwist=NaN,lastFlex=NaN;
 const digitPoints=Array.from({length:5},()=>Array.from({length:4},()=>V())),digitRings=Array.from({length:5},()=>Array.from({length:13},()=>V())),fingerRadii=Array.from({length:13},(_,n)=>.0138-.0039*n/12+(n%4===0?-.0017:n%4===1?.0008:0)),thumbRadii=Array.from({length:13},(_,i)=>.017-.005*i/12+(i%4===0?-.0017:0));
 function fingersAt(flex){
  for(let i=0;i<4;i++){
   const f=fingers[i],points=digitPoints[i],splay=(i-1.5)*.045*(1-flex);let bend=.10;
   points[0].set(f.x,0,-.013);
   for(let j=0;j<3;j++){bend+=FINGER_BENDS[j]*flex;const l=f.length*FINGER_LENGTHS[j],a=points[j];points[j+1].set(a.x+Math.sin(splay)*l,a.y-Math.sin(bend)*l,a.z-Math.cos(bend)*l);}
   f.mesh.update(fillSegmentPoints(points,digitRings[i]),fingerRadii,.94);f.tip.position.copy(points[3]);
   if(i===(side===1?0:3))tipLocal.copy(f.tip.position);
  }
  const s=-side,[a,b,c,d]=digitPoints[4];a.set(s*.034,-.002,.057);b.set(a.x+s*.030,a.y-.012,a.z-.021);c.set(b.x+s*(.013-.027*flex),b.y-.012-.012*flex,b.z-.027);d.set(c.x+s*(-.003-.020*flex),c.y-.010-.011*flex,c.z-.023);
  thumb.mesh.update(fillSegmentPoints(digitPoints[4],digitRings[4]),thumbRadii,.91);thumb.tip.position.copy(d);
 }
 fingersAt(.10);const combined=handBatch(hand,material);combined.update();
 const wristLocal=V(0,-.009,.105),offset=V(),wristOffset=V(),wrist=V(),elbow=V(),fore=V(),wanted=V(),tip=V(),solveArm=createArmSolver();
 const points=Array.from({length:33},()=>V()),radii=points.map((_,i)=>{const f=i/32,base=f<.5?THREE.MathUtils.lerp(.099,.051,f*2):THREE.MathUtils.lerp(.051,.027,(f-.5)*2);const fold=(f<.16||Math.abs(f-.5)<.15||f>.83)?(.0045*Math.cos(i*Math.PI)):.0017*Math.cos(i*2.1);return base+fold;});
 let isGloveboxOpen=true;
 function pose(tipWanted,{flex=.10,dt=.016,twist=0}={}){
  if(!isGloveboxOpen)return lastPose;
  if(lastPose&&lastTarget.distanceToSquared(tipWanted)<1e-12&&flex===lastFlex&&twist===lastTwist)return lastPose;lastTarget.copy(tipWanted);lastTwist=twist;grip=flex;if(flex!==lastFlex){fingersAt(grip);combined.update();lastFlex=flex;}
  // Aim the hand towards the task but prevent the wrist from twisting
  // sideways through an implausible angle relative to the forearm.
  let result;
  let yaw=twist;
  for(let i=0;i<3;i++){
   hand.rotation.set(.06+.11*grip,yaw,side*.035);
   offset.copy(tipLocal).applyQuaternion(hand.quaternion);wristOffset.copy(wristLocal).applyQuaternion(hand.quaternion);
   result=solveArm(port,wanted.copy(tipWanted).sub(offset).add(wristOffset),side);
   elbow.copy(result.elbow);wrist.copy(result.wrist);
   if(i<2){fore.copy(wrist).sub(elbow);const along=Math.atan2(-fore.x,-fore.z),delta=Math.atan2(Math.sin(along-twist),Math.cos(along-twist));yaw=twist+Math.sign(delta)*Math.max(0,Math.abs(delta)-.88);}
  }
  hand.position.copy(wrist).sub(wristOffset);hand.updateMatrix();
  // Straight upper arm and straight forearm. Only the rubber at the elbow
  // compresses locally, with a rounded joint cross-section.
  for(let i=0;i<=16;i++)points[i].copy(port).lerp(elbow,i/16);
  for(let i=17;i<33;i++)points[i].copy(elbow).lerp(wrist,(i-16)/16);
  sleeve.update(points,radii,.94);if(!lastPose)lastPose={shoulder:[0,0,0],elbow:[0,0,0],wrist:[0,0,0],upper:result.upper,forearm:result.forearm,tip:[0,0,0]};port.toArray(lastPose.shoulder);elbow.toArray(lastPose.elbow);wrist.toArray(lastPose.wrist);tip.copy(hand.position).add(offset).toArray(lastPose.tip);
  return lastPose;
 }
 pose(V(port.x,.30,.08),{dt:1});isGloveboxOpen=false;
 return {hand,sleeve,tipLocal,pose,setActive(value){isGloveboxOpen=!!value;},digits:5,dispose(){combined.dispose();},get armPose(){return lastPose;},get tipWorld(){return hand.localToWorld(tipLocal.clone());}};
}
