import {THREE} from './engine.js?v=5.25';
import {makeGalleryLayout} from './planet-gallery-layout.js?v=1.31';

// Real open steelwork rather than a solid terrain mesh. Instancing keeps
// thousands of individual load-bearing grating bars cheap to render.
export function buildPlanetPodium(engine,root,planets){
 const group=new THREE.Group();group.name='Zwei begehbare Stahlgalerien';root.add(group);
 const model=makeGalleryLayout(planets.map(p=>{
  p.anchor.updateWorldMatrix(true,true);
  const b=new THREE.Box3().setFromObject(p.mesh,true);
  return {key:p.key,center:p.anchor.position.y,top:b.max.y};
 }));
 const material=(color,metalness,roughness)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 const frame=material(0x81939f,.26,.53),grating=material(0xb1c0c9,.35,.47),cross=material(0x82949f,.30,.54),railMat=material(0xd5e1e5,.42,.33),joint=material(0x9babb3,.31,.43),nose=material(0xb9c5bd,.30,.62);
 const cube=new THREE.BoxGeometry(1,1,1),tube=new THREE.CylinderGeometry(1,1,1,12,1),boltGeo=new THREE.CylinderGeometry(1,1,1,6),data=new Map(),up=new THREE.Vector3(0,1,0);
 const batch=(geo,mat)=>{const key=geo.uuid+mat.uuid;if(!data.has(key))data.set(key,{geo,mat,matrices:[]});return data.get(key).matrices;};
 const v=(x,y,z)=>new THREE.Vector3(x,y,z);
 function instance(geo,mat,pos,scale,quat=new THREE.Quaternion()){batch(geo,mat).push(new THREE.Matrix4().compose(pos,quat,scale));}
 function box(x,y,z,w,h,d,mat=frame){if(w>0&&h>0&&d>0)instance(cube,mat,v(x,y,z),v(w,h,d));}
 function rod(a,b,r,mat=railMat,geometry=tube){
  const d=b.clone().sub(a);if(d.lengthSq()<1e-8)return;
  instance(geometry,mat,a.clone().add(b).multiplyScalar(.5),v(r,d.length(),r),new THREE.Quaternion().setFromUnitVectors(up,d.normalize()));
 }
 function beam(a,b,w=.075,d=.075,mat=frame){
  const delta=b.clone().sub(a);if(delta.lengthSq()<1e-8)return;
  instance(cube,mat,a.clone().add(b).multiplyScalar(.5),v(w,delta.length(),d),new THREE.Quaternion().setFromUnitVectors(up,delta.normalize()));
 }
 function bolts(x,y,z,sx=.059,sz=.059){for(const i of [-1,1])for(const j of [-1,1])instance(boltGeo,joint,v(x+i*sx,y,z+j*sz),v(.013,.022,.013));}
 function leg(x,z,h){
  if(h<.25){box(x,h/2-.025,z,.09,Math.max(.035,h-.055),.09);return;}
  box(x,.019,z,.20,.038,.20,joint);bolts(x,.043,z);
  box(x,(h-.12)/2,z,.086,h-.12,.086);box(x,h-.13,z,.18,.032,.18,joint);bolts(x,h-.108,z);
 }
 // Load-bearing I-section stringers and side beams (flanges, thin web).
 function iBeam(a,b,height=.12){
  beam(a,b,.045,.052,frame);
  const horiz=b.clone().sub(a).normalize(),side=new THREE.Vector3().crossVectors(up,horiz).normalize();
  for(const sign of [-1,1]){
   const offset=up.clone().multiplyScalar(sign*height*.43);
   const p=a.clone().add(offset),q=b.clone().add(offset);
   // Flanges are oriented along the span and remain thin horizontally.
   const d=q.clone().sub(p),mid=p.clone().add(q).multiplyScalar(.5);
   const rot=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side,up,horiz));
   if(Math.abs(horiz.y)<.01)instance(cube,frame,mid,v(.095,.022,d.length()),rot);
   else beam(p,q,.062,.055,frame);
  }
 }
 function grid(s){
  const w=s.x1-s.x0,d=s.z1-s.z0,cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2,y=s.h;
  // Authentic open grating: longitudinal load bars crossed by slim rods.
  const n=Math.max(1,Math.ceil(w/.067)),m=Math.max(1,Math.ceil(d/.105));
  for(let j=0;j<n;j++)box(s.x0+(j+.5)*w/n,y-.022,cz,.024,.044,d-.025,grating);
  for(let j=0;j<m;j++)box(cx,y-.017,s.z0+(j+.5)*d/m,w-.025,.030,.017,cross);
  // A narrow perimeter band, no massive slab or closed riser.
  for(const z of [s.z0+.019,s.z1-.019])box(cx,y-.026,z,w,.052,.038,joint);
  for(const x of [s.x0+.019,s.x1-.019])box(x,y-.026,cz,.038,.052,d,joint);
  if(s.kind==='step'){
   const f=s.flight,edge=(f.b>f.a?f.from<f.to:f.from>f.to);
   if(f.axis==='x')box(edge?s.x0+.024:s.x1-.024,y+.001,cz,.048,.008,d-.045,nose);
   else box(cx,y+.001,edge?s.z0+.024:s.z1-.024,w-.045,.008,.048,nose);
   return;
  }
  // Perimeter support with a proper frame and repeated cross-beams.
  for(const z of [s.z0+.07,s.z1-.07])iBeam(v(s.x0,y-.10,z),v(s.x1,y-.10,z));
  for(const x of [s.x0+.07,s.x1-.07])iBeam(v(x,y-.10,s.z0),v(x,y-.10,s.z1));
  const long=w>=d,N=Math.max(1,Math.ceil((long?w:d)/2.15)),prev=[];
  for(let j=0;j<=N;j++){
   const x=long?s.x0+.12+(w-.24)*j/N:cx,z=long?cz:s.z0+.12+(d-.24)*j/N;
   const pair=long?[v(x,y-.14,s.z0+.12),v(x,y-.14,s.z1-.12)]:[v(s.x0+.12,y-.14,z),v(s.x1-.12,y-.14,z)];
   for(const p of pair)leg(p.x,p.z,y);
   beam(pair[0],pair[1],.075,.09);
   if(y>.72){
    for(let k=0;k<2;k++)if(prev[k]){const a=prev[k],b=pair[k],base=Math.max(.13,y*.13);beam(v(a.x,base,a.z),v(b.x,y-.19,b.z),.039,.045);beam(v(b.x,base,b.z),v(a.x,y-.19,a.z),.039,.045);}
    if(j%2===0)beam(v(pair[0].x,.17,pair[0].z),v(pair[1].x,y-.19,pair[1].z),.040,.043);
   }
   prev.splice(0,2,...pair);
  }
 }
 model.surfaces.forEach(grid);
 // Continuous sloping steel stringers and handrails at flights.
 const post=(x,y,z)=>{box(x,y+.035,z,.12,.032,.12,joint);rod(v(x,y+.05,z),v(x,y+1.02,z),.025);};
 function guard(a,b,{posts=true}={}){
  const n=Math.max(1,Math.ceil(a.distanceTo(b)/1.05));
  if(posts)for(let j=0;j<=n;j++){const p=a.clone().lerp(b,j/n);post(p.x,p.y,p.z);}
  for(const [h,r] of [[1.02,.031],[.53,.021]]){
   const A=a.clone().add(v(0,h,0)),B=b.clone().add(v(0,h,0));rod(A,B,r);
  }
 }
 for(const f of model.flights){
  const xyz=(u,h,l)=>f.axis==='x'?v(u,h,l):v(l,h,u);
  const n=Math.max(1,Math.ceil(Math.abs(f.to-f.from)/2.4));
  for(const l of [f.lo+.075,f.hi-.075]){
   const a=xyz(f.from,Math.max(.06,f.a-.10),l),b=xyz(f.to,Math.max(.06,f.b-.10),l);
   beam(a,b,.105,.14);
   beam(a.clone().add(v(0,-.069,0)),b.clone().add(v(0,-.069,0)),.085,.06,joint);
   for(let j=0;j<=n;j++){const p=a.clone().lerp(b,j/n);leg(p.x,p.z,p.y+.10);}
  }
  for(const l of [f.lo,f.hi])guard(xyz(f.from,f.a,l),xyz(f.to,f.b,l));
 }
 // Deck rails are driven directly by the collision boundary. Shared landing
 // edges and stair entrances stay open, with no rail across a walking route.
 const rails=model.rails.filter(a=>a.s.kind==='deck').sort((a,b)=>a.route-b.route||a.axis.localeCompare(b.axis)||a.coord-b.coord||a.h-b.h||a.lo-b.lo),merged=[];
 for(const a of rails){const last=merged.at(-1);if(last&&last.route===a.route&&last.axis===a.axis&&Math.abs(last.coord-a.coord)<1e-6&&Math.abs(last.h-a.h)<1e-6&&Math.abs(last.hi-a.lo)<1e-6)last.hi=a.hi;else merged.push({...a});}
 for(const a of merged){
  const at=u=>a.axis==='x'?v(a.coord,a.h,u):v(u,a.h,a.coord);
  guard(at(a.lo),at(a.hi));
 }
 for(const {geo,mat,matrices} of data.values()){
  const mesh=new THREE.InstancedMesh(geo,mat,matrices.length);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;
  // All gallery hits are handled by the same exact tread/rail plan; the
  // interaction ray need not test thousands of non-interactive grating bars.
  mesh.raycast=()=>{};group.add(mesh);
 }
 engine.groundHeight=model.height;
 engine.walkBlocker=model.blocked;
 return {mesh:group,...model};
}
