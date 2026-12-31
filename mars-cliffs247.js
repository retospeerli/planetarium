// Level 6 only. Real geometry, texture and bedding normal from Betty's Rock
// (Perseverance, Sol 498). The GLB contains the cropped exhibit plus two
// offline-decimated, UV-preserving versions; no synthesized cliff geometry.
import {THREE as T} from './engine.js?v=5.25';
import {SCAN_LODS} from './mars-scan-data247.js';
import {marsRoadDistance} from './mars-terrain247.js';
import {SOLAR_HILL,RADIO_SITE,ROCKS} from './mars-layout.js?v=1.67';

export const SEDIMENT_FILE='./assets/samples/bettys-rock-sediment247.glb';
export const EXHIBIT_SCALE=2.25/(2*1.1467485); // retain original physical scan scale
const TAU=Math.PI*2,rad=Math.PI/180;
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const distSegment=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);};
function hull(points){
 const sorted=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const lower=[],upper=[];
 for(const p of sorted){while(lower.length>=2&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}
 for(let i=sorted.length-1;i>=0;i--){const p=sorted[i];while(upper.length>=2&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}
 return lower.slice(0,-1).concat(upper.slice(0,-1));
}
const Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),zero=new T.Vector3();
function makeFormation(lod,x,z,w,thick,d,angle,dip, tint, solid){
 const src=SCAN_LODS[lod],bounds=src.bounds;
 const scale=new T.Vector3(w/(bounds[1][0]-bounds[0][0]),thick/(bounds[1][1]-bounds[0][1]),d/(bounds[1][2]-bounds[0][2]));
 // LOD vertices have already been rotated into the measured bedding frame.
 // Scaling precedes rotation, so the strata plane really has the stated dip.
 const rotation=new T.Quaternion().setFromAxisAngle(Y,angle).multiply(new T.Quaternion().setFromAxisAngle(Z,dip*rad));
 const matrix=new T.Matrix4().compose(zero,rotation,scale),v=new T.Vector3();
 const pts=src.hull.map(p=>v.fromArray(p).applyMatrix4(matrix).toArray());
 const base=src.base.map(p=>v.fromArray(p).applyMatrix4(matrix).toArray());
 const top=Math.max(...pts.map(p=>p[1])),cut=Math.max(...base.map(p=>p[1]));
 const radius=Math.max(...pts.map(p=>Math.hypot(p[0],p[2])));
 const poly=hull(pts.map(p=>[x+p[0],z+p[2]]));
 return {lod,x,z,w,thick,d,angle,dip,tint,solid,scale,rotation,pts,base,radius,poly,above:top-cut};
}
export function createMarsCliffLayout(half,zones){
 const random=rng(247498),near=[],far=[];
 function permitted(x,z,r){
  const habitat=Math.hypot(Math.max(-19-x,0,x-19),Math.max(5-z,0,z-36));
  if(habitat<r+3.25||marsRoadDistance(x,z)<r+3.2||Math.hypot(x,z)+r>half-2)return false;
  if(distSegment(x,z,[-36,-26],[-36,9])<r+4.2)return false;
  if(Math.hypot(x-SOLAR_HILL.x,z-SOLAR_HILL.z)<r+22||Math.hypot(x-RADIO_SITE.x,z-RADIO_SITE.z)<r+25)return false;
  if(zones.some(q=>Math.hypot(x-q.x,z-q.z)<r+q.r+3.1))return false;
  if(near.some(q=>Math.hypot(x-q.x,z-q.z)<r+q.radius+1.4))return false;
  return true;
 }
 // Irregular low tilted ledges and asymmetric outcrops; reserve the same
 // mission paths and all facilities, including doors and the radio approach.
 for(let i=0;i<12000&&near.length<18;i++){
  const a=random()*TAU,r=18+random()*65,x=Math.cos(a)*r,z=Math.sin(a)*r;
  const w=3.6+random()*7.5,thick=1.4+random()*2.6,d=2.4+random()*4.6;
  const dip=15+50*random(),angle=random()*TAU,tint=.88+.14*random();
  const f=makeFormation('near',x,z,w,thick,d,angle,dip,tint,true);
  if(f.above<.7||f.radius>8.6||marsRoadDistance(x,z)>f.radius+15||!permitted(x,z,f.radius))continue;
  near.push(f);
 }
 // Further low layered bedrock slabs: broad surface, actual scanned
 // fractured relief, not uniformly spaced pillars. Use the distant LOD.
 for(let i=0;i<4500&&near.length<35;i++){
  const a=random()*TAU,r=15+random()*65,x=Math.cos(a)*r,z=Math.sin(a)*r;
  const f=makeFormation('far',x,z,1.6+random()*2.7,.28+random()*.55,1.25+random()*1.3,random()*TAU,15+random()*14,.85+.15*random(),true);
  if(f.above<.18||!permitted(x,z,f.radius)||marsRoadDistance(x,z)>f.radius+15)continue;
  near.push(f);
 }
 // Two staggered, irregular, overlapping canyon chains. Wider than tall,
 // with broken angled ridges and valleys instead of identical towers.
 function chain(count,range,phase,low,high){
  for(let i=0;i<count;i++){
   const a=TAU*(i+phase+(random()-.5)*.67)/count,r=range[0]+random()*(range[1]-range[0]);
   const x=Math.cos(a)*r,z=Math.sin(a)*r,angle=-a-Math.PI/2+(random()-.5)*1.5;
   const dip=15+random()*50,w=36+random()*27,thick=12+random()*14,d=19+random()*16,tint=.83+random()*.17;
   let f=makeFormation('far',x,z,w,thick,d,angle,dip,tint,false);
   const target=low+random()*(high-low),s=clamp(target/Math.max(f.above,1),.45,1.55);
   f=makeFormation('far',x,z,w*s,thick*s,d*s,angle,dip,tint,false);
   if(f.radius>47){const k=47/f.radius;f=makeFormation('far',x,z,f.w*k,f.thick*k,f.d*k,angle,dip,tint,false);}
   // No hidden outside ridge may cross the playable circle.
   if(r-f.radius<half+2){const rr=half+2+f.radius;f=makeFormation('far',Math.cos(a)*rr,Math.sin(a)*rr,f.w,f.thick,f.d,angle,dip,tint,false);}
   far.push(f);
  }
 }
 chain(22,[125,145],0,9,31);chain(15,[171,194],.44,17,39);
 return {near,far,formations:[...near,...far]};
}

// A low sand apron at the reference scan, and at the foot of the new
// formations. The reference centre stays at its old elevation so burial
// is precisely 0.35 m relative to the terrain there.
export function createSedimentApron(layout){
 const sample=ROCKS.find(r=>r.terrainScan);
 return (x,z)=>{
  let h=0;
  if(sample){
   const d=Math.hypot(x-sample.x,z-sample.z);
   h=.30*smooth(.18,.62,d)*(1-smooth(.90,2.25,d));
  }
  for(const f of layout.near){
   const d=Math.hypot(x-f.x,z-f.z);
   if(d>f.radius+2.7)continue;
   const toe=.20*smooth(f.radius*.42,f.radius*.76,d)*(1-smooth(f.radius*.85,f.radius+2.6,d));
   h=Math.max(h,toe);
  }
  return h;
 };
}
function polygonContains(f,x,z,radius){
 const dx=x-f.x,dz=z-f.z,reach=f.radius+radius;if(dx*dx+dz*dz>reach*reach)return false;
 const poly=f.poly;let inside=true;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  if((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])<0)inside=false;
  if(radius>0&&distSegment(x,z,a,b)<radius)return true;
 }
 return inside;
}
export function addMarsCliffs(root,height,half,zones,renderer,layout=createMarsCliffLayout(half,zones)){
 const {near,far,formations}=layout,batches=[];let active=false;
 // Commit the placement using the measured base seam. All cut surfaces
 // are buried in the local sloping floor; no visible scan pedestal.
 for(const f of formations){
  let y=Infinity;
  for(const p of f.base)y=Math.min(y,height(f.x+p[0],f.z+p[2])-p[1]);
  f.y=y-.14;
  f.visibleHeight=Math.max(...f.pts.map(p=>p[1]))+f.y-height(f.x,f.z);
  // Only the part above the soil should be a player collider. Clip the
  // measured convex hull at the approximate ground plane, including edge
  // crossings, to avoid the much larger footprint of buried tilted rock.
  if(f.solid){
   const cut=height(f.x,f.z)-f.y-.15,visible=f.pts.filter(p=>p[1]>=cut);
   // Pairwise convex combinations produce points within the original
   // convex hull; their intersection with the horizontal cut yields the
   // same section extremities without constructing any frame-time mesh.
   for(const a of f.pts)if(a[1]>=cut)for(const b of f.pts)if(b[1]<cut){
    const t=(a[1]-cut)/(a[1]-b[1]);visible.push([a[0]+(b[0]-a[0])*t,cut,a[2]+(b[2]-a[2])*t]);
   }
   if(visible.length>=3)f.poly=hull(visible.map(p=>[f.x+p[0],f.z+p[2]]));
  }
 }
 function occupied(x,z,radius=0){return near.some(f=>polygonContains(f,x,z,radius));}
 function distance(x,z){
  let d=Infinity;
  for(const f of near){if(Math.hypot(x-f.x,z-f.z)-f.radius>=d)continue;for(let i=0;i<f.poly.length;i++)d=Math.min(d,distSegment(x,z,f.poly[i],f.poly[(i+1)%f.poly.length]));}
  return d;
 }
 function attach(ex){
  if(active)return;
  const holder=ex.modelHolder,byName={};holder.traverse(o=>{if(o.isMesh)byName[o.name]=o;});
  const exhibit=byName.BettysRock_Exhibit,nearMesh=byName.BettysRock_Near,farMesh=byName.BettysRock_Far;
  if(!exhibit||!nearMesh||!farMesh)throw new Error('Betty’s Rock: Detailstufen fehlen im GLB');
  const mat=exhibit.material;mat.roughness=.94;mat.metalness=.02;mat.envMapIntensity=.32;
  if(mat.map){mat.map.anisotropy=renderer.capabilities.getMaxAnisotropy();mat.map.needsUpdate=true;}
  // Remove the auxiliary mesh objects before the exhibit proxy is built.
  // Geometry/material ownership moves to the two static instance batches.
  nearMesh.removeFromParent();farMesh.removeFromParent();
  const transform=new T.Matrix4(),pos=new T.Vector3(),color=new T.Color();
  for(const [lod,src] of [['near',nearMesh],['far',farMesh]]){
   const rows=formations.filter(f=>f.lod===lod),mesh=new T.InstancedMesh(src.geometry,mat,rows.length);
   mesh.name='Sedimentfels · '+lod;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=true;mesh.raycast=()=>{};
   rows.forEach((f,i)=>{
    transform.compose(pos.set(f.x,f.y,f.z),f.rotation,f.scale);mesh.setMatrixAt(i,transform);
    mesh.setColorAt(i,color.setScalar(f.tint));
   });
   mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.updateMatrix();mesh.matrixAutoUpdate=false;
   root.add(mesh);batches.push(mesh);
  }
  active=true;
 }
 return {near,far,formations,batches,attach,occupied,distance,contains:(x,z,r=0)=>active&&occupied(x,z,r),get ready(){return active;}};
}
