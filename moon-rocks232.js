// Replace only the five original decorative Moon rock instancers. The terrain,
// ground shader, height function, footprint system and collider list
// are read-only. The original instance positions, rotation, colour and scale
// are retained; only vertical position is raycast against the actual rendered
// CPU terrain triangles, including the Regolith sector meshes.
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
 if(!originals.length)return {count:0,omitted:0,seatSample(){},update(){},dispose(){}};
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
 // The terrain deliberately disables its normal interaction raycast.
 // Read-only proxy meshes share the exact terrain BufferGeometry and world
 // matrices; they are never added to the scene or to the collision registry.
 world.root.updateWorldMatrix(true,true);
 const raycaster=new THREE.Raycaster(new THREE.Vector3(0,500,0),new THREE.Vector3(0,-1,0),0,1000);
 const rayMat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
 const proxy=new THREE.Mesh(undefined,rayMat);proxy.matrixAutoUpdate=false;
 const tiles=world.regolith?.tiles??[],sector=tiles[0]?.mesh?.geometry.parameters.width??12;
 const tileMap=new Map(tiles.map(t=>[t.x+','+t.z,t])),tileRocks=new Map(),tileGeometry=new Map();
 const wp=new THREE.Vector3(),hitLocal=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0),hits=[],dirty=new Set();
 function findTile(x,z){
  return tileMap.get(Math.floor(x/sector)*sector+','+Math.floor(z/sector)*sector)??null;
 }
 function sample(x,z,tile){
  const surface=tile?.mesh??world.terrain;
  if(!surface?.geometry)return null;
  surface.updateWorldMatrix(true,false);proxy.geometry=surface.geometry;proxy.matrixWorld.copy(surface.matrixWorld);
  world.root.localToWorld(wp.set(x,0,z));raycaster.set(wp.set(wp.x,500,wp.z),down);
  hits.length=0;const hit=raycaster.intersectObject(proxy,false,hits)[0];
  if(!hit)return null;
  return world.root.worldToLocal(hitLocal.copy(hit.point)).y;
 }
 const sampleRocks=new Map();
 function seatSample(ex){
  if(ex.state!=='ground'||ex.pivot.parent!==world.root||!ex.modelBounds)return;
  const {x,z}=ex.pivot.position,tile=findTile(x,z),surface=tile?.mesh??world.terrain;
  const ground=sample(x,z,tile);
  const radius=(ex.modelBounds.max.y-ex.modelBounds.min.y)*ex.modelScale*.5;
  const existing=sampleRocks.get(ex);
  if(ground===null){if(!existing?.miss)ex.pivot.visible=false;}
  else{ex.pivot.position.y=ground-.30*radius;if(existing?.miss)ex.pivot.visible=true;ex.pivot.updateWorldMatrix(true,true);}
  sampleRocks.set(ex,{surface,geometry:surface?.geometry,miss:ground===null});
 }
 const newMeshes=[],states=[],m=new THREE.Matrix4(),color=new THREE.Color(),v=new THREE.Vector3(),origin=new THREE.Vector3();
 let total=0,omitted=0;
 for(const [i,old] of originals.entries()){
  const selections=[[],[],[]];
  for(let j=0;j<old.count;j++){old.getMatrixAt(j,m);const radius=Math.max(Math.hypot(m.elements[0],m.elements[1],m.elements[2]),Math.hypot(m.elements[8],m.elements[9],m.elements[10]));selections[radius>=.4?2:radius>.13?1:0].push(j);}
  states.push([old,old.visible]);old.visible=false;
  let detailedGeo=null;
  for(let k=0;k<3;k++){
   if(!selections[k].length)continue;
   // Exactly the existing 214 shape, rotation, scale and material.
   const geo=k?(detailedGeo??=stoneGeo(261+i*31,9)):stoneGeo(261+i*31,5),p=geo.attributes.position;
   const mesh=new THREE.InstancedMesh(geo,mat,selections[k].length);
   mesh.name='Mondgestein · '+(k===2?'Felsbrocken gross':k?'Felsbrocken':'Kleingestein')+' '+i;mesh.userData.lunarBoulderShadow=k===2;mesh.raycast=()=>{};mesh.castShadow=false;mesh.receiveShadow=false;
   const unique=[],seen=new Set();
   for(let n=0;n<p.count;n++){const key=p.getX(n).toFixed(5)+','+p.getY(n).toFixed(5)+','+p.getZ(n).toFixed(5);if(!seen.has(key)){seen.add(key);unique.push(n);}}
   let placed=0;
   for(const j of selections[k]){
    old.getMatrixAt(j,m);origin.setFromMatrixPosition(m);
    const tile=findTile(origin.x,origin.z);
    const ground=sample(origin.x,origin.z,tile);
    if(ground===null){omitted++;continue;} // never create a floating instance off terrain
    let low=Infinity,high=-Infinity;
    for(const n of unique){v.fromBufferAttribute(p,n).applyMatrix4(m);low=Math.min(low,v.y);high=Math.max(high,v.y);}
    // Actual vertical half-height after rotation and nonuniform scale.
    const radius=(high-low)*.5;
    const sink=radius*.30;
    m.elements[13]=ground-sink;
    const index=placed++;
    mesh.setMatrixAt(index,m);old.getColorAt(j,color);mesh.setColorAt(index,color);
    if(tile){let list=tileRocks.get(tile);if(!list){list=[];tileRocks.set(tile,list);tileGeometry.set(tile,tile.mesh.geometry);}
     list.push({mesh,index,x:origin.x,z:origin.z,sink});}
   }
   mesh.count=placed;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
   world.root.add(mesh);newMeshes.push(mesh);total+=mesh.count;
  }
 }
 function update(){
  // A Regolith tile can switch its triangulation when the player approaches.
  // Resample only affected rocks, never modify the terrain or its LOD.
  dirty.clear();
  for(const [ex,record] of sampleRocks){
   if(ex.state!=='ground'){sampleRocks.delete(ex);continue;}
   if(record.miss||record.geometry!==record.surface?.geometry)seatSample(ex);
  }
  for(const [tile,items] of tileRocks){
   if(tileGeometry.get(tile)===tile.mesh.geometry)continue;
   tileGeometry.set(tile,tile.mesh.geometry);
   for(const q of items){
    const y=sample(q.x,q.z,tile);if(y===null)continue;
    q.mesh.getMatrixAt(q.index,m);m.elements[13]=y-q.sink;
    q.mesh.setMatrixAt(q.index,m);dirty.add(q.mesh);
   }
  }
  for(const mesh of dirty){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();}
 }
 return {count:total,omitted,seatSample,update,dispose(){sampleRocks.clear();for(const [o,visible] of states)o.visible=visible;const geos=new Set();for(const m of newMeshes){m.removeFromParent();geos.add(m.geometry);m.dispose();}for(const g of geos)g.dispose();rayMat.dispose();mat.dispose();disposeMaps(maps);}};

}
