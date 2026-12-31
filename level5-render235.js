// Level 5 only. No modifications of shared engine methods or room layout.
import * as THREE from 'three';
let mergeGeometries;
try{({mergeGeometries}=await import('three/addons/utils/BufferGeometryUtils.js'));}catch{}
export function batchLaborDetails(parent,objects){
 const groups=new Map();
 for(const o of objects){
  if(o.parent!==parent||!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||!o.geometry?.attributes.position||o.material.transparent)continue;
  const key=o.material.uuid+'/'+Number(o.castShadow)+'/'+Number(o.receiveShadow)+'/'+o.renderOrder+'/'+Object.keys(o.geometry.attributes).sort().join(',');
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
 }
 for(const list of groups.values()){
  if(list.length<2)continue;
  const first=list[0];
  // For identical primitives, use a single geometry + instanced transforms.
  const same=list.every(o=>o.geometry.type===first.geometry.type&&JSON.stringify(o.geometry.parameters)===JSON.stringify(first.geometry.parameters));
  let batch;
  if(same){
   batch=new THREE.InstancedMesh(first.geometry,first.material,list.length);
   list.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);});
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();
  }else if(mergeGeometries){
   const geos=list.map(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);return g;});
   const g=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());
   if(!g)continue;
   batch=new THREE.Mesh(g,first.material);g.computeBoundingBox();g.computeBoundingSphere();
  }else continue;
  batch.name='Statische Labordetails · '+list.length+' Bauteile';
  batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.renderOrder=first.renderOrder;batch.frustumCulled=true;
  batch.updateMatrix();batch.matrixAutoUpdate=false;
  // These selected meshes have no interaction handlers or colliders of their
  // own. The original table group and its separately registered Box3 remain.
  parent.add(batch);
  const keep=batch.geometry;
  for(const o of list){o.removeFromParent();if(o.geometry!==keep)o.geometry.dispose();}
 }
}
export function optimizeLaborFrame(group){
 // The worktop itself remains untouched; only the original tubes, feet and
 // bracing are batched. Same geometry, positions, normals and material.
 const details=group.children.slice(1);
 for(const o of details)o.castShadow=false;
 batchLaborDetails(group,details);
}
export function applyLevel5RenderBudget(engine,root){
 const renderer=engine.renderer,oldRatio=renderer.getPixelRatio(),oldMainShadow=engine.mainLight.castShadow,oldType=renderer.shadowMap.type;
 renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.25));
 renderer.shadowMap.type=THREE.PCFShadowMap;
 // The two existing dedicated field lights carry the meaningful shadows.
 // The general gallery light remains fully lit, but no longer makes a third
 // shadow pass. The independent lunar terrain-depth pass stays intact.
 engine.mainLight.castShadow=false;
 const active=[];
 root.traverse(o=>{if(o.isLight&&o.castShadow)active.push(o);});
 const saved=active.map(o=>[o,o.castShadow]);
 active.sort((a,b)=>Number(!!b.userData.impactField)-Number(!!a.userData.impactField));
 active.slice(2).forEach(o=>{o.castShadow=false;});
 return ()=>{
  renderer.setPixelRatio(oldRatio);renderer.shadowMap.type=oldType;
  engine.mainLight.castShadow=oldMainShadow;for(const [o,value] of saved)o.castShadow=value;
 };
}
