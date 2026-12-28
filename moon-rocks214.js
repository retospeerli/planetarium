// Replace only the five original decorative Moon rock instancers. The terrain,
// ground shader, height function, footprint system, collider list and samples
// are read-only. The original instance positions, rotation, colour and scale
// are retained, apart from small vertical seating corrections for the new shape.
import * as THREE from 'three';
import {noise3,rockMaps,disposeMaps} from './moon-pbr214.js';
function stoneGeo(seed,detail){
 const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const n=(noise3(x*2.4,y*2.4,z*2.4,seed)-.5)*.42+(noise3(x*6.4,y*6.4,z*6.4,seed+19)-.5)*.20+(noise3(x*15,y*15,z*15,seed+37)-.5)*.075;
  const q=1+n,bed=y*q*.72;
  // weathered fracture face and asymmetric flattened sole
  const f=Math.max(-.49,bed<-.37?-.37+(bed+.37)*.30:bed);
  p.setXYZ(i,x*q*(.93+.08*Math.sin(seed)),f+.035*x,z*q*(.94+.09*Math.cos(seed)));
 }
 p.needsUpdate=true;g.computeVertexNormals();
 // Weld the normals of duplicated vertices without disturbing the sphere UV
 // seams or index layout; avoids the faceted low-poly shading.
 const normals=g.attributes.normal,keys=[],sums=new Map();
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(t=>Math.round(t*1e5)).join(',');keys.push(key);
  let s=sums.get(key);if(!s){s=new THREE.Vector3();sums.set(key,s);}
  s.x+=normals.getX(i);s.y+=normals.getY(i);s.z+=normals.getZ(i);
 }
 for(const s of sums.values())s.normalize();
 for(let i=0;i<p.count;i++){const s=sums.get(keys[i]);normals.setXYZ(i,s.x,s.y,s.z);}
 normals.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function upgradeMoonRocks(world,renderer){
 // addRocks() creates exactly five root-level IcosahedronGeometry instances
 // sharing a flat-shaded, unmapped MeshStandardMaterial. Never traverse terrain.
 const originals=world.root.children.filter(o=>o.isInstancedMesh&&o.geometry?.type==='IcosahedronGeometry'&&o.geometry.parameters?.detail===2&&o.material?.isMeshStandardMaterial&&o.material.flatShading&&!o.material.map);
 if(!originals.length)return {count:0,dispose(){}};
 const maps=rockMaps(renderer),mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0,...maps,normalScale:new THREE.Vector2(.85,.85)});
 mat.name='Mondgestein · Basalt/Brekzie und Regolith';
 mat.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vStoneUp;').replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 stoneN=normal;
   #ifdef USE_INSTANCING
   stoneN=mat3(instanceMatrix)*stoneN;
   #endif
   vStoneUp=normalize(mat3(modelMatrix)*stoneN).y;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vStoneUp;').replace('#include <color_fragment>',`#include <color_fragment>
   float dust=smoothstep(.12,.85,vStoneUp);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.27+vec3(.018,.017,.015),dust*.72);`);
 };
 mat.customProgramCacheKey=()=> 'moon214-stone-dust';
 const newMeshes=[],states=[],m=new THREE.Matrix4(),color=new THREE.Color(),v=new THREE.Vector3(),origin=new THREE.Vector3();
 let total=0;
 for(const [i,old] of originals.entries()){
  const selections=[[],[]];
  for(let j=0;j<old.count;j++){old.getMatrixAt(j,m);const radius=Math.max(Math.hypot(m.elements[0],m.elements[1],m.elements[2]),Math.hypot(m.elements[8],m.elements[9],m.elements[10]));selections[radius>.13?1:0].push(j);}
  states.push([old,old.visible]);old.visible=false;
  for(let k=0;k<2;k++){
   if(!selections[k].length)continue;
   // 720 triangles on tiny stones, 2000 on close-readable boulders.
   const geo=stoneGeo(261+i*31,k?9:5),p=geo.attributes.position;
   const mesh=new THREE.InstancedMesh(geo,mat,selections[k].length);
   mesh.name='Mondgestein · '+(k?'Felsbrocken':'Kleingestein')+' '+i;mesh.raycast=()=>{};mesh.castShadow=true;mesh.receiveShadow=true;
   // Get the bottom support vertex for the unchanged orientation; query the
   // existing ground height at that contact point and seat just below it.
   const unique=[],seen=new Set();
   for(let n=0;n<p.count;n++){const key=p.getX(n).toFixed(5)+','+p.getY(n).toFixed(5)+','+p.getZ(n).toFixed(5);if(!seen.has(key)){seen.add(key);unique.push(n);}}
   selections[k].forEach((j,index)=>{
    old.getMatrixAt(j,m);origin.setFromMatrixPosition(m);
    let low=Infinity,bx=origin.x,bz=origin.z;
    for(const n of unique){v.fromBufferAttribute(p,n).applyMatrix4(m);if(v.y<low){low=v.y;bx=v.x;bz=v.z;}}
    const ground=world.height(bx,bz);if(Number.isFinite(ground))m.elements[13]+=ground-low-.004;
    mesh.setMatrixAt(index,m);old.getColorAt(j,color);mesh.setColorAt(index,color);
   });
   mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
   world.root.add(mesh);newMeshes.push(mesh);total+=mesh.count;
  }
 }
 return {count:total,dispose(){for(const [o,visible] of states)o.visible=visible;for(const m of newMeshes){m.removeFromParent();m.geometry.dispose();m.dispose();}mat.dispose();disposeMaps(maps);}};
}
