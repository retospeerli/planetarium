// Deformable rubber sleeves and articulated human gloves. Continuous mesh
// skin follows a curved arm path; no telescoping rods or mechanical joints.
import {THREE} from './engine.js?v=5.25';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2;
function skin(parent,material,segments,sides){
 const geo=new THREE.BufferGeometry(),positions=new Float32Array((segments+1)*sides*3),index=[];
 for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;index.push(a,b,c,b,d,c);}
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geo.setIndex(index);
 const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;parent.add(mesh);
 return {mesh,update(points,radius,width=1){
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal');const frames=curve.computeFrenetFrames(segments,false);
  for(let i=0;i<=segments;i++){
   const t=i/segments,c=curve.getPointAt(t),n=frames.normals[i],b=frames.binormals[i],r=radius(t);
   for(let j=0;j<sides;j++){
    const a=j*TAU/sides,k=(i*sides+j)*3,cu=Math.cos(a)*r,sv=Math.sin(a)*r*width;
    positions[k]=c.x+n.x*cu+b.x*sv;positions[k+1]=c.y+n.y*cu+b.y*sv;positions[k+2]=c.z+n.z*cu+b.z*sv;
   }
  }
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
 }};
}
function sphere(root,mat,scale,position){const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),mat);m.scale.copy(scale);m.position.copy(position);m.castShadow=true;m.receiveShadow=true;root.add(m);return m;}
export function createSoftGlove(root,material,port,side){
 const sleeve=skin(root,material,24,20),hand=new THREE.Group();hand.name=side===1?'Rechter menschlicher Arbeitshandschuh':'Linker menschlicher Arbeitshandschuh';root.add(hand);
 sphere(hand,material,V(.059,.028,.074),V(0,0,.034));
 sphere(hand,material,V(.044,.024,.044),V(side===1?-.013:.013,-.005,.078));
 const fingers=Array.from({length:4},(_,i)=>({mesh:skin(hand,material,10,12),tip:sphere(hand,material,V(.012,.012,.013),V()),x:(i-1.5)*.027,length:[.072,.092,.086,.065][i]}));
 const thumb={mesh:skin(hand,material,10,12),tip:sphere(hand,material,V(.015,.015,.016),V())};
 const tipLocal=V();let grip=.12;
 function fingersAt(flex){
  for(const [i,f] of fingers.entries()){
   const spread=(i-1.5)*.0045*(1-flex),x=f.x,z=-.010,L=f.length;
   const pts=[V(x,0,z),V(x+spread,-.006-flex*.013,z-L*.36),V(x+spread*1.5,-.013-flex*.040,z-L*(.72-.12*flex)),V(x+spread*1.9,-.012-flex*.064,z-L*(1-.39*flex))];
   f.mesh.update(pts,t=>.015-.0045*t,.91);f.tip.position.copy(pts.at(-1));f.tip.scale.set(.0116,.0116,.013);
   if(i===1)tipLocal.copy(f.tip.position);
  }
  // Thumb curves naturally towards the index finger and closes around a grip.
  const s=side===1?-1:1;
  const pts=[V(s*.042,-.003,.057),V(s*.078,-.012,.031),V(s*(.086-.025*flex),-.023-.014*flex,-.005),V(s*(.080-.049*flex),-.033-.026*flex,-.032-.012*flex)];
  thumb.mesh.update(pts,t=>.019-.005*t,.91);thumb.tip.position.copy(pts.at(-1));
 }
 function pose(tipWanted,{flex=.10,dt=.016,twist=0}={}){
  grip=THREE.MathUtils.lerp(grip,flex,1-Math.exp(-12*dt));fingersAt(grip);
  hand.rotation.set(.06+.11*grip,twist,side*.035);
  hand.updateMatrix();
  const offset=tipLocal.clone().applyQuaternion(hand.quaternion);hand.position.copy(tipWanted).sub(offset);
  hand.updateMatrix();
  const wrist=V(0,-.009,.105).applyMatrix4(hand.matrix);
  // Elbow and wrist are connected by one supple sleeve. The curved centre
  // line and small compressed folds change as the human arm bends.
  const d=wrist.clone().sub(port),elbow=port.clone().lerp(wrist,.48);elbow.y-=.115+Math.abs(d.x)*.055;elbow.x+=side*.070;
  const a=port.clone(),b=port.clone().add(V(side*.014,-.045,-.14)),c=elbow,e=wrist.clone().add(V(side*.026,-.055,.087));
  sleeve.update([a,b,c,e,wrist],t=>{
   const base=.035+.058*(1-t)**1.2+.016*Math.exp(-22*t),fold=(.0050*Math.sin(t*TAU*5.5+Math.abs(d.x)*7))*(1-t)**1.5;
   return base+fold;
  },.94);
 }
 pose(V(port.x,.30,.08),{dt:1});
 return {hand,sleeve,tipLocal,pose,get tipWorld(){return hand.localToWorld(tipLocal.clone());}};
}
