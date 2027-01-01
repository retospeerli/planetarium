// Level 6 only. Real geometry, texture and bedding normal from Betty's Rock
// (Perseverance, Sol 498). The GLB contains the cropped exhibit plus two
// offline-decimated, UV-preserving versions for the unchanged near rocks.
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
 // Near formations are unchanged, including their seeded positions.
 // Large mountains are defined separately; no enlarged tilted scan meshes.
 far.push(
  {radius:148,base:6,relief:21,phase:.72,width:5.5},
  {radius:200,base:13,relief:23,phase:2.8,width:8.0}
 );
 return {near,far,formations:near};
}

// Heightfield cross-section: gently rounded crown, two rock scarps,
// a sediment bench and a long talus apron. No overhang is possible.
function ridgeSection(distance,h,width,scarp,talus){
 let d=Math.abs(distance),y=h;
 const segments=[
  [width,.045*h],
  [.255*h/Math.tan(scarp),.255*h],
  [2.3+.055*h,.055*h],
  [.235*h/Math.tan(scarp-.07),.235*h],
  [.41*h/Math.tan(talus),.41*h]
 ];
 for(const [run,drop] of segments){
  if(d<=run)return Math.max(0,y-drop*d/run);
  d-=run;y-=drop;
 }
 return 0;
}
function ridgeRelief(r,a,chain){
 const p=chain.phase;
 // Broad uneven plateaux separated by saddles; asymmetric eroded ends.
 const broad=.50+.28*Math.sin(5*a+p)+.16*Math.sin(9*a-1.6*p)+.08*Math.cos(13*a+p);
 const plateau=smooth(.18,.79,broad);
 const h=chain.base+chain.relief*plateau+
   1.35*Math.sin(17*a+2*p)+.65*Math.cos(29*a-p);
 const center=chain.radius+6*Math.sin(4*a+p)+3.4*Math.cos(7*a-p)+1.8*Math.sin(13*a+p);
 const width=chain.width*(.76+.30*plateau)+1.25*Math.sin(8*a+p);
 const scarp=(67+4*Math.sin(11*a+p))*rad;
 const talus=(34+5*Math.sin(6*a-p))*rad;
 const distance=(r-center)*(r<center?.93:1.12);
 return ridgeSection(distance,Math.max(2,h),Math.max(2,width),scarp,talus);
}
export function createMarsHorizonGeometry(half,height,ridges){
 // One welded annular heightfield instead of dozens of giant scan meshes.
 // 480 × 64 × 2 = 61,440 triangles, less than the previous distant scans.
 const A=480,R=64,stride=A+1,inner=half+8,outer=239;
 const positions=[],uv=[],colors=[],indices=[],base=[],relief=[];
 for(let j=0;j<=R;j++){
  const r=inner+(outer-inner)*j/R;
  for(let i=0;i<=A;i++){
   const a=i===A?0:TAU*i/A,x=r*Math.cos(a),z=r*Math.sin(a);
   const h0=height(x,z)-.22;
   const h1=ridgeRelief(r,a,ridges[0]),h2=ridgeRelief(r,a,ridges[1]);
   // Smoothly merge intersecting foothills, never overlay separate surfaces.
   const m=Math.max(h1,h2),q=Math.min(h1,h2);
   const blend=q>0?.45*smooth(0,1,q)*(1-smooth(0,1.8,m-q)):0;
   const edge=smooth(inner,inner+9,r)*(1-smooth(outer-12,outer,r));
   const h=(m+blend)*edge;
   positions.push(x,h0+h,z);base.push(h0);relief.push(h);
   // Horizontal layers use world height; no stretched scan atlas UV.
   uv.push(i/A*24,(h0+h)/7.5);
   const v=.965+.025*Math.sin(19*a+r*.087)+.018*Math.cos(31*a-r*.04);
   colors.push(v,v,v);
  }
 }
 for(let j=0;j<R;j++)for(let i=0;i<A;i++){
  const a=j*stride+i,b=a+1,c=a+stride,d=c+1;
  indices.push(a,b,c,b,d,c);
 }
 // Exact triangle gradients, not smoothed vertex normals. If sampling the
 // curved ridges creates an overly steep facet, lower only horizon relief.
 const maxSlope=Math.tan(75*rad);
 function gradient(a,b,c){
  const x1=positions[b*3]-positions[a*3],z1=positions[b*3+2]-positions[a*3+2],
        x2=positions[c*3]-positions[a*3],z2=positions[c*3+2]-positions[a*3+2],
        d=x1*z2-x2*z1;
  const y1=positions[b*3+1]-positions[a*3+1],y2=positions[c*3+1]-positions[a*3+1];
  return Math.hypot((y1*z2-y2*z1)/d,(x1*y2-x2*y1)/d);
 }
 // A small margin accounts for converting positions to Float32 afterwards.
 for(let pass=0;pass<12;pass++){
  let worst=0;
  for(let i=0;i<indices.length;i+=3)worst=Math.max(worst,gradient(indices[i],indices[i+1],indices[i+2]));
  if(worst<=maxSlope*.995)break;
  const f=maxSlope*.985/worst;
  for(let i=0;i<relief.length;i++){
   relief[i]*=f;positions[i*3+1]=base[i]+relief[i];uv[i*2+1]=positions[i*3+1]/7.5;
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();
 // Match normals across the duplicate UV seam at 0/360 degrees.
 const n=g.attributes.normal,v=new T.Vector3();
 for(let j=0;j<=R;j++){
  const a=j*stride,b=a+A;
  v.set(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();
  n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);
 }
 n.needsUpdate=true;g.computeBoundingSphere();return g;
}
function createHorizonSedimentMap(renderer){
 // A separate, periodic diffuse map affects only the far mountains.
 // Pale sediment with subdued, dark horizontal seams, not black stripes.
 const size=512,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(size,size),data=img.data;
 const light=[184,166,148],dark=[77,67,59],random=rng(24842);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=TAU*x/size,v=TAU*y/size;
  const wave=.34*Math.sin(2*u)+.12*Math.sin(7*u+2*v);
  const layer=18*y/size+wave*.20+.13*Math.sin(4*v);
  const s=layer-Math.floor(layer);
  const fine=1-smooth(.025,.14,Math.min(s,1-s));
  const broad=.5+.5*Math.sin(v*5+.12*Math.cos(3*u));
  const seam=fine*(.17+.32*broad);
  const shade=3*Math.sin(u*13+v*27)+2.8*(random()-.5);
  const i=(y*size+x)*4;
  for(let c=0;c<3;c++)data[i+c]=light[c]*(1-seam)+dark[c]*seam+shade;
  data[i+3]=255;
 }
 ctx.putImageData(img,0,0);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=renderer.capabilities.getMaxAnisotropy();
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;
 return map;
}
function addMarsHorizon(root,height,half,ridges,renderer,scanMaterial){
 const g=createMarsHorizonGeometry(half,height,ridges);
 const material=new T.MeshStandardMaterial({
  color:0xffffff,map:createHorizonSedimentMap(renderer),vertexColors:true,
  roughness:scanMaterial.roughness,metalness:scanMaterial.metalness,
  envMapIntensity:scanMaterial.envMapIntensity,flatShading:false
 });
 const mesh=new T.Mesh(g,material);mesh.name='Mars · gestufte Sediment-Bergrücken';
 // Distant scenery must not introduce long new shadows into the playable
 // valley under the existing low Mars sun. Near rocks retain their shadows.
 mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=true;
 mesh.raycast=()=>{};mesh.updateMatrix();mesh.matrixAutoUpdate=false;
 root.add(mesh);return mesh;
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
 const {near,far,formations}=layout,batches=[];let active=false,horizon=null;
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
  horizon=addMarsHorizon(root,height,half,far,renderer,mat);
  active=true;
 }
 return {near,far,formations,batches,attach,occupied,distance,contains:(x,z,r=0)=>active&&occupied(x,z,r),get horizon(){return horizon;},get ready(){return active;}};
}
