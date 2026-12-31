import {THREE} from './engine.js?v=5.25';
// A batch for each actually compatible GLB material/vertex format. Preserve
// source geometry, UVs, normals, colours, tangents and every material map.
// Variant geometry (e.g. potatoes) is never replaced by a generic plant.
function splitPrimitive(mesh,origin){
 const g=mesh.geometry,src=g.index,attrs=g.attributes;
 const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 const groups=Array.isArray(mesh.material)?g.groups:[{start:0,count:src?.count??attrs.position.count,materialIndex:0}];
 const count=src?.count??attrs.position.count,parts=[],transform=new THREE.Matrix4().multiplyMatrices(origin,mesh.matrixWorld);
 const startDraw=g.drawRange.start,endDraw=Math.min(count,startDraw+g.drawRange.count);
 for(const group of groups){
  const start=Math.max(startDraw,group.start),end=Math.min(endDraw,group.start+group.count);
  const n=end-start,material=materials[group.materialIndex];if(!material||n<=0)continue;
  const out=new THREE.BufferGeometry(),map=new Map(),indices=new Uint32Array(n),order=[];
  for(let i=0;i<n;i++){
   const original=src?src.getX(start+i):start+i;let next=map.get(original);
   if(next===undefined){next=order.length;map.set(original,next);order.push(original);}indices[i]=next;
  }
  for(const [name,attr] of Object.entries(attrs)){
   if(name==='skinIndex'||name==='skinWeight')continue;
   // Quantised GLB attributes must become floats before applying world
   // transforms; otherwise metre-scale positions can overflow an Int16.
   const transformed=name==='position'||name==='normal'||name==='tangent';
   const C=transformed?Float32Array:(attr.isInterleavedBufferAttribute?attr.data.array:attr.array).constructor;
   const array=new C(order.length*attr.itemSize);
   for(let i=0;i<order.length;i++)for(let j=0;j<attr.itemSize;j++){
    const k=order[i];array[i*attr.itemSize+j]=transformed?attr[['getX','getY','getZ','getW'][j]](k):attr.isInterleavedBufferAttribute?attr.data.array[k*attr.data.stride+attr.offset+j]:attr.array[k*attr.itemSize+j];
   }
   out.setAttribute(name,new THREE.BufferAttribute(array,attr.itemSize,transformed?false:attr.normalized));
  }
  // Source GLBs are static; if an uploaded plant includes morph targets or
  // skinning, bake its displayed position instead of discarding the pose.
  if(mesh.isSkinnedMesh||mesh.morphTargetInfluences?.some(v=>v!==0)){
   const v=new THREE.Vector3(),pos=out.attributes.position;
   for(let i=0;i<order.length;i++){mesh.getVertexPosition(order[i],v);pos.setXYZ(i,v.x,v.y,v.z);}
   out.setIndex(new THREE.BufferAttribute(indices,1));out.computeVertexNormals();
  }else out.setIndex(new THREE.BufferAttribute(indices,1));
  out.applyMatrix4(transform);
  if(transform.determinant()<0){const index=out.index.array;for(let i=0;i<index.length;i+=3){const a=index[i+1];index[i+1]=index[i+2];index[i+2]=a;}const t=out.attributes.tangent;if(t)for(let i=0;i<t.count;i++)t.setW(i,-t.getW(i));}
  parts.push({material,geo:out});
 }
 return parts;
}
function signature(g){return Object.keys(g.attributes).sort().map(k=>{const a=g.attributes[k];return k+':'+a.itemSize+':'+a.array.constructor.name+':'+a.normalized;}).join('|');}
function merge(parts){
 if(parts.length===1)return parts[0];
 const geo=new THREE.BufferGeometry(),total=parts.reduce((n,g)=>n+g.attributes.position.count,0),ni=parts.reduce((n,g)=>n+g.index.count,0);
 for(const [name,attr] of Object.entries(parts[0].attributes)){
  const a=new attr.array.constructor(total*attr.itemSize);let at=0;
  for(const p of parts){const b=p.attributes[name].array;a.set(b,at);at+=b.length;}
  geo.setAttribute(name,new THREE.BufferAttribute(a,attr.itemSize,attr.normalized));
 }
 const idx=total>65535?new Uint32Array(ni):new Uint16Array(ni);let off=0,start=0;
 for(const p of parts){for(let i=0;i<p.index.count;i++)idx[start++]=p.index.getX(i)+off;off+=p.attributes.position.count;p.dispose();}
 geo.setIndex(new THREE.BufferAttribute(idx,1));return geo;
}
export function instancePlantModel(ex,model,targets,root){
 ex.pivot.updateWorldMatrix(true,true);
 const names=model==='potato'?['Potato_01','Potato_02','Potato_03','Potato_04']:model==='pottedset'?['Pot','Pot_9','Pot_3','Pot_12','Pot_4','Pot_1']:null;
 const variants=names?.map(n=>ex.modelHolder.getObjectByName(n)).filter(Boolean)??[];
 if(!variants.length)variants.push(ex.modelHolder);
 const yAxis=new THREE.Vector3(0,1,0),q=new THREE.Quaternion(),T=new THREE.Matrix4(),scale=new THREE.Vector3(),batches=[];
 for(let v=0;v<variants.length;v++){
  const variant=variants[v],selected=targets.filter((_,i)=>i%variants.length===v);if(!selected.length)continue;
  const bounds=new THREE.Box3().setFromObject(variant),dim=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),origin=new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z);
  const groups=new Map();
  variant.traverse(o=>{if(!o.isMesh)return;for(const part of splitPrimitive(o,origin)){
   if(!groups.has(part.material))groups.set(part.material,new Map());const byFormat=groups.get(part.material),sig=signature(part.geo);
   if(!byFormat.has(sig))byFormat.set(sig,[]);byFormat.get(sig).push(part.geo);
  }});
  for(const [material,formats] of groups)for(const parts of formats.values()){
   const geometry=merge(parts),instances=new THREE.InstancedMesh(geometry,material,selected.length);
   instances.name='Pflanzen · '+model;instances.castShadow=false;instances.receiveShadow=false;instances.frustumCulled=true;instances.raycast=()=>{};
   selected.forEach((t,i)=>{
    const f=t.size/(t.fit==='horizontal'?Math.max(dim.x,dim.z):dim.y);
    if(!Number.isFinite(f)||f<=0)throw new Error('Ungültiger Pflanzenmassstab: '+model);
    q.setFromAxisAngle(yAxis,t.yaw??0);T.compose(t.position,q,scale.setScalar(f));instances.setMatrixAt(i,T);
   });
   instances.instanceMatrix.needsUpdate=true;instances.computeBoundingBox();instances.computeBoundingSphere();root.add(instances);batches.push(instances);
  }
 }
 if(!batches.length)throw new Error('Pflanzen-GLB ohne sichtbare Geometrie: '+model);
 ex.pivot.visible=false;return batches;
}
