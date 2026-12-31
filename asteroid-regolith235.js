// Level 5: UV-independent geological albedo and actual surface concavity.
// All coordinates are normalized in the loaded GLB root's coordinate system,
// so neither the tabletop scale nor rotation moves the geological features.
import * as THREE from 'three';
const N=40, CELLS=N*N*N;
const clamp=THREE.MathUtils.clamp;
const index=(x,y,z)=>x+N*(y+N*z);
const cell=v=>clamp(Math.floor((v+.5)*N),0,N-1);
const palette={dark:new THREE.Color(0x3b3a38),mid:new THREE.Color(0x6e6c68),light:new THREE.Color(0x8c8982)};

export function applyAsteroidRegolith(root){
 root.updateWorldMatrix(true,true);
 const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),bounds=new THREE.Box3(),entries=[];
 root.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return;
  const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
  const transform=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);
  bounds.union(g.boundingBox.clone().applyMatrix4(transform));
  entries.push({mesh:o,transform});
 });
 if(!entries.length||bounds.isEmpty())return;
 const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 const factor=1/Math.max(size.x,size.y,size.z,1e-12);
 const normalization=new THREE.Matrix4().makeScale(factor,factor,factor).multiply(new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z));
 // Surface samples in a coarse object-space voxel grid, not a sand/noise
 // texture. The signed normal displacement towards neighbouring patches
 // measures concave floors (+) and convex crater rims (-).
 const sum=new Float64Array(CELLS*6),counts=new Uint32Array(CELLS),occupied=[];
 const p=new THREE.Vector3(),n=new THREE.Vector3();
 for(const e of entries){
  e.transform.premultiply(normalization);e.normal=new THREE.Matrix3().getNormalMatrix(e.transform);
  const g=e.mesh.geometry,pos=g.attributes.position,norm=g.attributes.normal;
  if(!norm)continue;
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(e.transform);
   n.fromBufferAttribute(norm,i).applyMatrix3(e.normal).normalize();
   const k=index(cell(p.x),cell(p.y),cell(p.z)),a=k*6;
   if(!counts[k]++)occupied.push(k);
   sum[a]+=p.x;sum[a+1]+=p.y;sum[a+2]+=p.z;
   sum[a+3]+=n.x;sum[a+4]+=n.y;sum[a+5]+=n.z;
  }
 }
 for(const k of occupied){
  const a=k*6,c=counts[k];for(let i=0;i<3;i++)sum[a+i]/=c;
  const d=Math.hypot(sum[a+3],sum[a+4],sum[a+5])||1;
  for(let i=3;i<6;i++)sum[a+i]/=d;
 }
 const scores=new Float32Array(CELLS);
 for(const k of occupied){
  const x=k%N,y=Math.floor(k/N)%N,z=Math.floor(k/(N*N)),a=k*6;
  let accum=0,weight=0;
  for(let dz=-2;dz<=2;dz++)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   if(!(dx||dy||dz)||x+dx<0||x+dx>=N||y+dy<0||y+dy>=N||z+dz<0||z+dz>=N)continue;
   const j=index(x+dx,y+dy,z+dz);if(!counts[j])continue;
   const b=j*6,px=sum[b]-sum[a],py=sum[b+1]-sum[a+1],pz=sum[b+2]-sum[a+2],len=Math.hypot(px,py,pz);
   if(len<.008||len>.075)continue;
   const nn=sum[a+3]*sum[b+3]+sum[a+4]*sum[b+4]+sum[a+5]*sum[b+5];
   if(nn<-.12)continue; // do not sample opposite faces of a thin surface
   const w=1-len/.075;
   accum+=w*(px*sum[a+3]+py*sum[a+4]+pz*sum[a+5])/len;weight+=w;
  }
  scores[k]=weight>0?clamp(accum/weight*2.5,-1,1):0;
 }
 function sample(p){
  const fx=clamp((p.x+.5)*N-.5,0,N-1),fy=clamp((p.y+.5)*N-.5,0,N-1),fz=clamp((p.z+.5)*N-.5,0,N-1);
  const x=Math.floor(fx),y=Math.floor(fy),z=Math.floor(fz);let v=0,w=0;
  for(let dz=0;dz<=1;dz++)for(let dy=0;dy<=1;dy++)for(let dx=0;dx<=1;dx++){
   const k=index(Math.min(N-1,x+dx),Math.min(N-1,y+dy),Math.min(N-1,z+dz));
   if(!counts[k])continue;
   const q=(dx?fx-x:1-fx+x)*(dy?fy-y:1-fy+y)*(dz?fz-z:1-fz+z);
   v+=scores[k]*q;w+=q;
  }
  return w>1e-7?v/w:scores[index(cell(p.x),cell(p.y),cell(p.z))];
 }
 const oldMaterials=new Set(),used=new Set();
 for(const e of entries){
  const o=e.mesh;
  // A shared GLB geometry may occur with different node transforms.
  // Preserve all position, normal, UV and index values in either case.
  if(used.has(o.geometry))o.geometry=o.geometry.clone();
  used.add(o.geometry);
  const g=o.geometry,pos=g.attributes.position,cavity=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++)cavity[i]=sample(p.fromBufferAttribute(pos,i).applyMatrix4(e.transform));
  g.setAttribute('regolithCavity',new THREE.BufferAttribute(cavity,1));
  for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)oldMaterials.add(m);
  const sides=Array.isArray(o.material)?o.material:[o.material];
  const side=sides.some(m=>m?.side===THREE.DoubleSide)?THREE.DoubleSide:(sides[0]?.side??THREE.FrontSide);
  const material=new THREE.MeshStandardMaterial({color:0x6e6c68,roughness:.94,metalness:.04,envMapIntensity:.48,side});
  material.name='Asteroid · silikatisches Regolith, makroskopische Geologie';
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{regolithTransform:{value:e.transform},regolithNormalTransform:{value:e.normal},regolithDark:{value:palette.dark},regolithMid:{value:palette.mid},regolithLight:{value:palette.light}});
   shader.vertexShader='uniform mat4 regolithTransform; uniform mat3 regolithNormalTransform; attribute float regolithCavity; varying vec3 vObjPos,vObjNormal; varying float vRegolithCavity;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos=(regolithTransform*vec4(position,1.0)).xyz; vObjNormal=normalize(regolithNormalTransform*normal); vRegolithCavity=regolithCavity;');
   shader.fragmentShader=GEOLOGY+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=vObjPos;
    // Broad basins and slow heterogeneity: 2 to 8 features across the body.
    float broad=regolithNoise(p*2.35+vec3(13.1,7.8,8.7));
    float region=regolithNoise(p*4.7+vec3(4.6,2.1,11.3));
    float deposits=regolithNoise(p*7.5+vec3(7.0,17.0,2.0));
    float geology=broad*.62+region*.28+deposits*.10;
    // Elongated, interrupted geological lineaments; never grain noise.
    vec3 q=vec3(dot(p,vec3(.81,.58,.07)),dot(p,vec3(-.56,.79,.25)),dot(p,vec3(.09,-.25,.96)));
    float line=regolithNoise(q*vec3(2.2,8.0,3.0)+vec3(9.2,1.8,2.3));
    float band=smoothstep(.62,.82,line)*smoothstep(.37,.65,region);
    float cavity=smoothstep(.04,.67,vRegolithCavity);
    float rim=smoothstep(.05,.70,-vRegolithCavity);
    float normalDetail=abs(dot(normalize(vObjNormal),vec3(.39,.86,.33)));
    vec3 regolith=mix(regolithDark,regolithMid,smoothstep(.18,.60,geology));
    regolith=mix(regolith,regolithLight,.62*smoothstep(.55,.83,geology));
    regolith=mix(regolith,regolithDark,.26*band+.22*cavity);
    regolith=mix(regolith,regolithLight,.14*rim*(.88+.12*normalDetail));
    // Preserve existing gallery dimming / light modes via material.color.
    diffuseColor.rgb*=regolith/regolithMid;
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(.85,.98,clamp(.68*geology+.23*cavity+.09*(1.0-rim),0.0,1.0));
   `);
  };
  material.customProgramCacheKey=()=> 'asteroid-regolith235-object-space';
  o.material=material;o.frustumCulled=true;
 }
 // Only materials abandoned by these untextured exhibits; textures may
 // be referenced by another model or loader, so leave their ownership intact.
 oldMaterials.forEach(m=>m.dispose());
}
const GEOLOGY=`
uniform vec3 regolithDark,regolithMid,regolithLight;
varying vec3 vObjPos,vObjNormal;
varying float vRegolithCavity;
float regolithHash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float regolithNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(regolithHash(i),regolithHash(i+vec3(1,0,0)),f.x),
                mix(regolithHash(i+vec3(0,1,0)),regolithHash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(regolithHash(i+vec3(0,0,1)),regolithHash(i+vec3(1,0,1)),f.x),
                mix(regolithHash(i+vec3(0,1,1)),regolithHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`;
