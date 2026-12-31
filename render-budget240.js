// Rendering tools strictly for Level 4. No changes to
// global engine, movement, collisions, camera, texts or task state.
import {THREE as T} from './engine.js?v=5.25';
import {createMoonLightDomains} from './moon-light-zones240.js';
const V=()=>new T.Vector3();
let nativeMerge;
try{({mergeGeometries:nativeMerge}=await import('three/addons/utils/BufferGeometryUtils.js'));}catch{/* exact local fallback for offline installations */}
export function freezeLocal(o){o.updateMatrix();o.matrixAutoUpdate=false;return o;}
export function freezeStaticTree(root){root.traverse(freezeLocal);return root;}
// World-space baking is never used for moving parts. UVs, normals, winding,
// material and index data are identical to the original draws.
export function mergeGeometries(geos){
 if(!geos.length)return null;
 if(nativeMerge){const merged=nativeMerge(geos,false);if(merged)return merged;}
 const a=geos[0],keys=Object.keys(a.attributes),n=geos.reduce((s,g)=>s+g.attributes.position.count,0),ni=geos.reduce((s,g)=>s+(g.index?.count??g.attributes.position.count),0);
 const out=new T.BufferGeometry(),arrays=keys.map(k=>new a.attributes[k].array.constructor(n*a.attributes[k].itemSize)),index=new Uint32Array(ni);let vo=0,io=0;
 for(const g of geos){for(let j=0;j<keys.length;j++){const k=keys[j],at=g.attributes[k];arrays[j].set(at.array,vo*at.itemSize);}const c=g.index?.count??g.attributes.position.count;for(let j=0;j<c;j++)index[io+j]=vo+(g.index?g.index.getX(j):j);vo+=g.attributes.position.count;io+=c;}
 keys.forEach((k,i)=>out.setAttribute(k,new T.BufferAttribute(arrays[i],a.attributes[k].itemSize,a.attributes[k].normalized)));out.setIndex(new T.BufferAttribute(index,1));return out;
}
// Compact unlike primitives sharing one material; retain high-count fabric
// bags/colour instances. Only baked, non-interactive ISS details use this.
export function compactISSBatches(group){
 const sets=new Map();
 for(const o of group.children){if(!o.isInstancedMesh||o.instanceColor||o.material.transparent)continue;const k=o.material.uuid+':'+o.userData.roomZone;let a=sets.get(k);if(!a)sets.set(k,a=[]);a.push(o);}
 const m=new T.Matrix4(),normal=new T.Matrix3(),v=new T.Vector3(),nv=new T.Vector3();
 for(const list of sets.values()){
  if(list.length<2)continue;const vs=list.reduce((n,o)=>n+o.count*o.geometry.attributes.position.count,0);
  if(vs>520000)continue; // keep larger groups instanced to avoid huge VRAM expansion
  const geos=[];
  for(const o of list){
   const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;if(!n||!uv){geos.length=0;break;}
   const vcount=p.count,ic=g.index?.count??vcount,pp=new Float32Array(o.count*vcount*3),nn=new Float32Array(pp.length),uu=new Float32Array(o.count*vcount*2),ix=new Uint32Array(o.count*ic);
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);normal.getNormalMatrix(m);const base=i*vcount;
    for(let j=0;j<vcount;j++){v.fromBufferAttribute(p,j).applyMatrix4(m).toArray(pp,(base+j)*3);nv.fromBufferAttribute(n,j).applyMatrix3(normal).normalize().toArray(nn,(base+j)*3);}
    uu.set(uv.array,base*2);for(let j=0;j<ic;j++)ix[i*ic+j]=base+(g.index?g.index.getX(j):j);
   }
   const baked=new T.BufferGeometry();baked.setAttribute('position',new T.BufferAttribute(pp,3));baked.setAttribute('normal',new T.BufferAttribute(nn,3));baked.setAttribute('uv',new T.BufferAttribute(uu,2));baked.setIndex(new T.BufferAttribute(ix,1));geos.push(baked);
  }
  if(geos.length!==list.length){geos.forEach(g=>g.dispose());continue;}
  const g=mergeGeometries(geos);geos.forEach(g=>g.dispose());if(!g)continue;
  g.computeBoundingSphere();g.computeBoundingBox();const o=new T.Mesh(g,list[0].material);o.name='ISS · zusammengefasste statische Geometrie';o.castShadow=o.receiveShadow=false;o.raycast=()=>{};o.userData={...list[0].userData};group.add(freezeLocal(o));for(const old of list){old.removeFromParent();old.dispose();}
 }
 return freezeStaticTree(group);
}
// Compatible indexed merge: every original vertex, normal, UV and triangle
// retained. Never merge animated objects, transparent surfaces or materials
// with different shaders. Same operation as mergeGeometries, avoiding a
// duplicate Three.js dependency in the GitHub Pages importmap.
export function mergeStaticMeshes(root,{min=3,exclude=new Set(),allowInteractive=false,local=false,detailsOnly=false}={}){
 root.updateWorldMatrix(true,true);
 const inv=new T.Matrix4().copy(root.matrixWorld).invert(),matrix=new T.Matrix4(),center=V(),groups=new Map(),protectedGeo=new Set();
 function visit(o){
  if(o!==root&&(exclude.has(o)||o.userData.lunarExterior||o.name==='Artemis · externe Hardware'||!o.visible))return;
  const g=o.geometry,m=o.material;
  if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&g?.attributes.position&&g.attributes.position.usage!==T.DynamicDrawUsage&&m&&!Array.isArray(m)&&!m.transparent&&!m.isShaderMaterial&&!m.transmission&&!o.morphTargetInfluences&&!o.userData.noCollider){
   center.setFromMatrixPosition(o.matrixWorld);const attrs=Object.keys(g.attributes).sort();const zone=local?'local':Math.floor((center.x+3.15)/6.3)+':'+Math.floor((center.z-20)/5.0);
   const key=[m.uuid,zone,o.castShadow,o.receiveShadow,o.renderOrder, o.raycast===T.Mesh.prototype.raycast?'ray':'custom',!!g.index,...attrs.map(k=>k+':'+g.attributes[k].itemSize+':'+g.attributes[k].array.constructor.name+':'+g.attributes[k].normalized)].join('/');
   if(!detailsOnly||g.attributes.position.count<1000){if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}
  }
  for(const child of o.children)visit(child);
 }
 visit(root);let removed=0,created=0;
 for(const list of groups.values()){
  if(list.length<min)continue;
  // First use true GPU instancing for byte-identical primitive geometry.
  const repeat=new Map();for(const o of list){const p=o.geometry.parameters;if(!p||!['BoxGeometry','CylinderGeometry','TorusGeometry','SphereGeometry'].includes(o.geometry.type))continue;const key=o.geometry.uuid; if(!repeat.has(key))repeat.set(key,[]);repeat.get(key).push(o);}
  const used=new Set();
  for(const q of repeat.values()){if(q.length<4)continue;const a=q[0],n=new T.InstancedMesh(a.geometry,a.material,q.length);q.forEach((o,i)=>{n.setMatrixAt(i,matrix.multiplyMatrices(inv,o.matrixWorld));used.add(o);o.removeFromParent();});n.instanceMatrix.needsUpdate=true;n.computeBoundingSphere();n.castShadow=a.castShadow;n.receiveShadow=a.receiveShadow;n.renderOrder=a.renderOrder;n.name='Instanced static details';if(a.raycast!==T.Mesh.prototype.raycast)n.raycast=()=>{};root.add(freezeLocal(n));removed+=q.length;created++;}
  const rest=list.filter(o=>!used.has(o));if(rest.length<min)continue;
  const a=rest[0],geos=rest.map(o=>o.geometry.clone().applyMatrix4(matrix.multiplyMatrices(inv,o.matrixWorld)));
  const g=mergeGeometries(geos);geos.forEach(g=>g.dispose());if(!g)continue;
  for(const o of rest){protectedGeo.add(o.geometry);o.removeFromParent();}
  g.computeBoundingBox();g.computeBoundingSphere();
  const n=new T.Mesh(g,a.material);n.castShadow=a.castShadow;n.receiveShadow=a.receiveShadow;n.renderOrder=a.renderOrder;n.name='Merged static details';if(a.raycast!==T.Mesh.prototype.raycast)n.raycast=()=>{};root.add(freezeLocal(n));removed+=rest.length;created++;

 }
 // A geometry may be shared by an exhibit or another room, so do not destroy
 // it until its owning level is cleared. Detached geometry is released here
 // only when uniquely owned by the merged mesh collection.
 root.traverse(o=>{if(o.geometry)protectedGeo.delete(o.geometry);});
 for(const g of protectedGeo)g.dispose();
 return {removed,created};
}
// Apply only to interior descendants; the existing pressure hull and outside
// geometry use the original materials and shadows.
// Only explicitly marked pressure hulls, floor slabs and main vehicles
// retain shadow work. Geometry, maps, and the original interaction roots stay.
const glassCache=new WeakMap();
export function auditInterior(root,{vehicle=false,terrain=null}={}){
 const size=V(),scale=V();
 function walk(o,ground=false){
  ground=ground||o===terrain||o.name==='Regolith · dauerhafte Höhenfelder';
  if(o.isMesh){
   if(o.isSkinnedMesh&&o.userData.lunarShadowPose!==undefined)o.frustumCulled=false;else o.frustumCulled=true;
   let largeVehicle=false;
   if(vehicle&&!o.isInstancedMesh&&o.geometry?.attributes.position){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();o.geometry.boundingBox.getSize(size);o.getWorldScale(scale);size.multiply(scale);largeVehicle=Math.max(size.x,size.y,size.z)>=.8;}
   const hull=!!o.userData.hullShadow,slab=!!o.userData.floorShadow,solid=!(Array.isArray(o.material)?o.material.every(m=>m.transparent):o.material?.transparent);
   o.castShadow=solid&&(ground||hull||largeVehicle);o.receiveShadow=solid&&(ground||hull||slab||largeVehicle);
   const mats=Array.isArray(o.material)?o.material:[o.material];
   if(mats.some(m=>m?.transmission>0)){
    const out=mats.map(m=>{if(!(m?.transmission>0))return m;if(!glassCache.has(m)){const glass=m.clone();glass.color.setHex(0xdff2ff);Object.assign(glass,{transmission:0,transparent:true,opacity:.22,roughness:.06,metalness:.1,clearcoat:1,clearcoatRoughness:.05,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});glass.needsUpdate=true;glassCache.set(m,glass);}return glassCache.get(m);});
    o.material=Array.isArray(o.material)?out:out[0];
   }
  }
  for(const c of o.children)walk(c,ground);
 }
 walk(root);
}
// Restore physically relevant outdoor shadow casters AFTER all render batches,
// original GLBs and their material replacements are installed. The cabin audit
// must not erase the shadow of an astronaut, an array or a lunar vehicle.
// No visibility, collider, geometry, material or animation state is changed.
export function restoreLunarExteriorShadows(level,zones){
 const size=V(),scale=V(),seen=new Set();
 const solid=o=>o.isMesh&&(o.layers.mask&1)&&o.geometry?.attributes?.position&&
  (Array.isArray(o.material)?o.material:[o.material]).some(m=>m&&m.visible!==false&&(!m.transparent||m.alphaTest>0&&m.opacity>=.9));
 function mark(root,{min=.35,actor=false,structure=false}={}){
  if(!root)return;
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
   if(!solid(o)||seen.has(o)||o.visible===false)return;
   if(o.isInstancedMesh){if(o.userData.lunarBoulderShadow){o.castShadow=o.receiveShadow=true;seen.add(o);}return;}
   if(structure){
    let outside=false;
    for(let n=o;n;n=n.parent){if(n.userData.lunarExterior||n.userData.hullShadow){outside=true;break;}if(n===root)break;}
    if(!outside)return;
   }
   const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
   g.boundingBox.getSize(size);o.getWorldScale(scale);size.multiply(scale);
   const extent=Math.max(size.x,size.y,size.z);
   const breadth=Math.max(Math.min(size.x,size.y),Math.min(size.x,size.z),Math.min(size.y,size.z));
   if(!actor&&(extent<min||structure&&breadth<.16))return;
   o.castShadow=o.receiveShadow=true;
   if(actor&&o.isSkinnedMesh)o.frustumCulled=false;
   seen.add(o);
  });
 }
 // An unlocked waving actor still uses the original skinned animation; only
 // its depth pass is restored. Do not unhide it before the original quiz.
 mark(level.farewell?.root,{actor:true});
 for(const u of level.solar?.units??[]){
  mark(u.root,{min:.32});mark(u.ex?.pivot,{min:.25});mark(u.good?.pivot,{min:.25});
 }
 for(const ex of level.objects??[]){
  if(ex===level.farewell?.entry||level.science?.includes(ex))continue;
  if(ex.meta?.name==='Apollo-Mondlandefähre'||ex.meta?.name==='Langer Marsch 5')mark(ex.pivot,{min:.25});
  else if(ex.pivot&&zones.exteriorLandmarkGroup){for(let p=ex.pivot;p;p=p.parent)if(p===zones.exteriorLandmarkGroup){mark(ex.pivot,{min:.35});break;}}
 }
 mark(level.base?.root,{min:.75,structure:true});
 mark(level.departure?.root,{min:.75,structure:true});
 mark(level.launchPad?.root,{min:.5});
 mark(level.swc?.root,{min:.4});
 for(const rock of zones.exteriorClutterGroup.children)if(rock.userData.lunarBoulderShadow)mark(rock);
 return seen.size;
}
// Static, direct children only. Retain source raycast geometry and registered
// ancestor identity on a non-rendered layer, while drawing exact triangles in
// material batches. Never bake a door leaf, sample, tool or animation track.
export function batchFixedChildren(root,engine,{exclude=new Set(),partition=true,collectTagged=false,accept=o=>o.matrixAutoUpdate===false}={}){
 root.updateWorldMatrix(true,true);
 const inverse=new T.Matrix4().copy(root.matrixWorld).invert(),transform=new T.Matrix4(),instanceMatrix=new T.Matrix4(),instanceTransform=new T.Matrix4(),bounds=new T.Box3(),groups=new Map(),sources=new Set(),created=[];
 const candidates=new Set(root.children);
 if(collectTagged)root.traverse(o=>{if(o.userData.staticRenderRoot)o.traverseVisible(c=>{if(c.isMesh)candidates.add(c);});});
 for(const o of candidates){
  if(!(o.layers.mask&1)||!o.isMesh||o.isSkinnedMesh||o.morphTargetInfluences||!o.visible||exclude.has(o)||engine?.objects?.has(o)||!accept(o))continue;
  const g=o.geometry,mats=Array.isArray(o.material)?o.material:[o.material];
  if(!g?.attributes.position||o.isInstancedMesh&&(!collectTagged||o.instanceColor||o.count*g.attributes.position.count>30000)||g.attributes.position.usage===T.DynamicDrawUsage||mats.some(m=>!m||m.transparent||m.isShaderMaterial||m.transmission>0))continue;
  if(!g.boundingBox)g.computeBoundingBox();if(o.isInstancedMesh){if(!o.boundingBox)o.computeBoundingBox();bounds.copy(o.boundingBox);}else bounds.copy(g.boundingBox);bounds.applyMatrix4(transform.multiplyMatrices(inverse,o.matrixWorld));
  const zone=!partition?0:bounds.max.x<=-3.14?-1:bounds.min.x>=3.14?1:bounds.min.x>=-3.16&&bounds.max.x<=3.16?0:null;
  const chunks=Array.isArray(o.material)?g.groups:[{start:0,count:g.index?.count??g.attributes.position.count,materialIndex:0}];
  if(!chunks.length)continue;
  const kind=Object.keys(g.attributes).sort().map(k=>k+':'+g.attributes[k].itemSize+':'+g.attributes[k].array.constructor.name).join(',');
  for(const chunk of chunks){
   const mat=mats[chunk.materialIndex],key=[mat.uuid,zone,o.castShadow,o.receiveShadow,o.renderOrder,kind].join('/');
   if(!groups.has(key))groups.set(key,{mat,zone,cast:o.castShadow,receive:o.receiveShadow,order:o.renderOrder,parts:[]});
   const count=o.isInstancedMesh?o.count:1;
   for(let i=0;i<count;i++){
    const geo=g.clone();geo.clearGroups();
    const indices=new Uint32Array(chunk.count);for(let j=0;j<chunk.count;j++)indices[j]=g.index?g.index.getX(chunk.start+j):chunk.start+j;
    geo.setIndex(new T.BufferAttribute(indices,1));
    transform.multiplyMatrices(inverse,o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(i,instanceMatrix);instanceTransform.multiplyMatrices(transform,instanceMatrix);geo.applyMatrix4(instanceTransform);}else geo.applyMatrix4(transform);
    groups.get(key).parts.push({o,geo});sources.add(o);
   }
  }
 }
 // All groups are built before switching the render layer: even single
 // material groups must be kept if another face of a multi-material wall merges.
 try{
  for(const {mat,zone,cast,receive,order,parts} of groups.values()){
   const geo=mergeGeometries(parts.map(p=>p.geo));if(!geo)throw Error('Incompatible static batch');
   geo.computeBoundingBox();geo.computeBoundingSphere();const mesh=new T.Mesh(geo,mat);
   mesh.name='Level 4 · statischer Materialbatch';mesh.userData.roomZone=zone;mesh.userData.noCollider=true;mesh.castShadow=cast;mesh.receiveShadow=receive;mesh.renderOrder=order;mesh.raycast=()=>{};created.push(freezeLocal(mesh));
  }
 }catch(error){created.forEach(m=>m.geometry.dispose());console.warn('Mondbasis: sichere Einzelmeshes bleiben erhalten',error);return {sources:0,batches:0};}
 finally{for(const g of groups.values())for(const p of g.parts)p.geo.dispose();}
 if(created.length>=sources.size&&[...sources].every(o=>!Array.isArray(o.material))){created.forEach(m=>m.geometry.dispose());return {sources:0,batches:0};}
 for(const o of sources){o.layers.disable(0);o.layers.enable(30);o.castShadow=false;o.receiveShadow=false;freezeLocal(o);}
 for(const o of created)root.add(o);engine?.ray?.layers.enable(30);
 return {sources:sources.size,batches:created.length};
}

// A pressure wall, floor, external skin, doors and transfer hatch are common
// to both zones. Only fixed furnishing is moved into real scene groups.
// Movable samples and Hammer/Feder stay in their original parents: their
// current state/position selects a render mask, not a new gameplay state.
export function createMoonZones(engine,level,BASE,videoRoots=[]){
 const Troot=level.world.root,base=level.base.root,departure=level.departure.root;
 const interiorGroup=new T.Group(),airlockGroup=new T.Group(),exteriorLandmarkGroup=new T.Group(),exteriorClutterGroup=new T.Group(),corridorGroup=new T.Group();
 interiorGroup.name='Level 4 · Innenraum-Details';airlockGroup.name='Level 4 · Schleusenkammer-Details';exteriorLandmarkGroup.name='Level 4 · Aussen-Landmarken';exteriorClutterGroup.name='Level 4 · Aussen-Kleindetails';corridorGroup.name='Level 4 · Druckgang-Details';
 base.add(freezeLocal(interiorGroup),freezeLocal(airlockGroup));Troot.add(freezeLocal(exteriorLandmarkGroup),freezeLocal(exteriorClutterGroup));departure.add(freezeLocal(corridorGroup));
 const common=o=>o.userData.lunarExterior||o.userData.zoneCommon||o.name==='Artemis · externe Hardware'||o.name?.startsWith('Probenluke ')||o===interiorGroup||o===airlockGroup||o===corridorGroup;
 // Airlock controls may be used from either side, and all actual doors,
 // structural components and floor slabs are retained in both render zones.
 const fixedCommon=new Set(level.base.airGates.flatMap(g=>[g.group,...g.buttons.map(b=>b.root)]));
 for(const o of [...base.children])if(!common(o)&&!fixedCommon.has(o)){
  (o.userData.airlockDetail?airlockGroup:interiorGroup).add(o);
 }
 // Keep the corridor shell and reachable entrance controls, hide only its
 // inner lining and luminaires from the lunar surface.
 for(const o of [...departure.children])if(!common(o)&&!o.userData.floorShadow&&!o.userData.hullShadow)corridorGroup.add(o);
 for(const o of [...departure.children,...corridorGroup.children])if(o.isMesh&&!engine.objects.has(o)&&!o.isInstancedMesh)freezeLocal(o);
 batchFixedChildren(corridorGroup,engine,{partition:false});batchFixedChildren(departure,engine,{partition:false});
 const indoorExhibits=[],outsideModels=[],movable=new Set(level.science.map(e=>e.pivot));
 for(const e of level.objects){const o=e.pivot;if(!o||movable.has(o)||o.parent!==Troot)continue;
  if(e!==level.farewell.entry&&e.meta?.x>=-BASE.half&&e.meta.x<=BASE.half&&e.meta.z>=BASE.front&&e.meta.z<=BASE.back)indoorExhibits.push(o);
  else outsideModels.push(o);
 }
 for(const o of indoorExhibits)interiorGroup.add(o);
 for(const o of videoRoots)if(o.parent){interiorGroup.add(o);}
 // Terrain and its displaced footprint fields remain one intact surface.
 // Large exhibits, horizon, sky and sun disk are visible through portholes.
 // Lights are intentionally not reparented: the existing light switch remains.
 const landmarks=new Set([level.world.terrain,level.world.regolith?.root,level.launchPad.root,level.swc?.root,level.farewell.root,...outsideModels,...level.solar.units.map(u=>u.root)]);
 const clutter=new Set([level.bonusCase.root,level.flag.root]);
 for(const o of Troot.children){
  if(o.isInstancedMesh&&o.name.startsWith('Mondgestein ·'))clutter.add(o);
  if(o.isPoints||o.name==='Planetarischer Himmel'||o.name==='Erde am Mondhorizont'||o.name.startsWith('Mond · '))landmarks.add(o);
 }
 for(const o of landmarks)if(o?.parent===Troot)exteriorLandmarkGroup.add(o);
 for(const o of clutter)if(o?.parent===Troot)exteriorClutterGroup.add(o);
 // The isolated solar bloom may arrive asynchronously before startup.
 function collectLateLandmarks(){for(const o of [...Troot.children])if(o.name.startsWith('Mond · '))exteriorLandmarkGroup.add(o);}
 batchFixedChildren(interiorGroup,engine,{collectTagged:true});batchFixedChildren(airlockGroup,engine,{partition:false});batchFixedChildren(base,engine,{exclude:fixedCommon,accept:o=>o.matrixAutoUpdate===false});
 for(const o of base.children)if(o.isGroup&&o.children.some(c=>c.userData.hullShadow)){freezeStaticTree(o);batchFixedChildren(o,engine,{partition:false});}
 // The individual objects whose state changes own their original visibility.
 // All masking occurs only during drawing and is unwound before a click,
 // collision, asynchronous model load or gameplay update.
 const hidden=[],maskedPrints=[],view=new T.Frustum(),clip=new T.Matrix4();
 const leftDoor=new T.Box3(new T.Vector3(-3.5,BASE.floor,25.45),new T.Vector3(-2.8,BASE.floor+2.55,28.55));
 const rightDoor=new T.Box3(new T.Vector3(2.8,BASE.floor,25.45),new T.Vector3(3.5,BASE.floor+2.55,28.55));
 const room= p=>p.x<-3.15?-1:p.x>3.15?1:0;
 const roomBatches=[];interiorGroup.traverse(o=>{if(o.userData.roomZone!=null&&(o.isMesh||o.isInstancedMesh)&&(o.parent?.name==='ISS · gebatchte Innenausstattung'||o.name==='Level 4 · statischer Materialbatch'))roomBatches.push(o);});
 // Independently anchored laboratory and cinema furniture is confined to a
 // wing. Culling its drawables behind an out-of-view doorway is safe, but
 // retain all of its lights (same lighting and shader programs inside).
 const wingDrawables=[];
 for(const o of interiorGroup.children){
  if(!o.isGroup||Math.abs(o.position.x)<3.4||Math.abs(o.position.x)>BASE.half||o.position.z<BASE.front||o.position.z>BASE.back)continue;
  const side=Math.sign(o.position.x),items=[];let light=false;
  o.traverse(n=>{if(n.isLight)light=true;});
  // Mask only entire groups without lights. Light-bearing stations stay
  // visible as groups; skip their meshes individually without altering IK.
  if(light){o.traverse(n=>{if(n.isMesh||n.isPoints||n.isSprite)items.push(n);});}else items.push(o);
  wingDrawables.push({side,items});
 }

 const chamber=level.base.renderAirlock;
 const cabin=p=>Math.abs(p.x)<BASE.half&&p.z>=BASE.front&&p.z<=BASE.back&&level.lem.mode==='ground';
 // The optional fallback also lets the zone helper be used with a base-only
 // scene fixture, without creating a second airlock state machine.
 const zone=p=>level.renderZone?level.renderZone(p):
  level.lem.mode==='ground'&&chamber.contains(p)?'airlock':
  level.departure.contains(p.x,p.z,p.y-1.65)?'departure':cabin(p)?'inside':'outside';
 const inside=p=>zone(p)!=='outside';
 const exteriorActive=p=>zone(p)!=='inside';
 function mask(o){if(o?.visible){o.visible=false;hidden.push(o);}}
 function restore(){
  for(let i=hidden.length-1;i>=0;i--)hidden[i].visible=true;hidden.length=0;
  // The original footstep heightfields are part of the terrain shader, not
  // separate instances. Restore their render uniforms without touching the
  // stored print data, geometry, collision, or world height.
  for(const u of maskedPrints)u.value=1;maskedPrints.length=0;
 }
 function apply(camera,activeZone=zone(camera.position)){
  restore();const p=camera.position;
  if(activeZone==='inside'){
   mask(exteriorClutterGroup);for(const t of level.transfers)mask(t.root);
   // Render-only footprint masking: the terrain itself stays visible.
   for(const tile of level.world.regolith?.tiles??[]){const u=tile.u?.lEnabled;if(u?.value===1){u.value=0;maskedPrints.push(u);}}
   for(const e of level.science)if(e.state==='ground')mask(e.pivot);
   if(cabin(p)&&p.z>BASE.front+.15&&p.z<BASE.back-.15&&Math.abs(p.x)<BASE.half-.1){
    camera.updateMatrixWorld(true);view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const r=room(p),l=view.intersectsBox(leftDoor),rr=view.intersectsBox(rightDoor);
    for(const o of roomBatches){const q=o.userData.roomZone;if((q===-1&&r>=0&&!l)||(q===1&&r<=0&&!rr)||(q===0&&r===-1&&!l)||(q===0&&r===1&&!rr))mask(o);}
    for(const {side,items} of wingDrawables)if((side<0&&r>=0&&!l)||(side>0&&r<=0&&!rr))for(const o of items)mask(o);
   }
  }else if(activeZone!=='departure'){
   // No external mask anywhere in the chamber, including both thresholds.
   // Keep the cabin in view while its inner door is open/closing/opening.
   if(activeZone==='outside'||!chamber.innerExposed){mask(interiorGroup);mask(corridorGroup);}
   // The actual chamber, suit, staging shelf and pressure lever survive the
   // cabin mask. They are also visible from the outside through an open hatch.
   if(activeZone==='outside'&&!chamber.outerExposed)mask(airlockGroup);
  }
  // Departure/quiz corridor: glass windows look over the entire lunar site.
  // Do not mask any exterior object, lights, rock, sample, or farewell root.
  // Only render visibility is masked: pick/collision and quest state remain
  // unchanged, including when standing exactly at a threshold.
  return activeZone;
 }
 return {interiorGroup,airlockGroup,exteriorLandmarkGroup,exteriorClutterGroup,exteriorDetailGroup:exteriorClutterGroup,corridorGroup,inside,zone,exteriorActive,apply,restore,collectLateLandmarks};
}

function noRay(o){
 if(o.raycast===T.Mesh.prototype.raycast||o.isSkinnedMesh)return false;
 const s=Function.prototype.toString.call(o.raycast).replace(/\s/g,'');return s==='()=>{}'||s==='function(){}'||s==='functionraycast(){}';
}
function visible(o){for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;}
export function installRenderBudget(engine,{sun,zones,shadowTracker,level,outsideLights=[],originalRayMask=engine.ray.layers.mask}){
 const renderer=engine.renderer,shadow=sun.shadow,old={ratio:renderer.getPixelRatio?.()??1,info:renderer.info.autoReset,frame:engine.frame,render:renderer.render,aim:engine.aimTarget,hover:engine.updateCrosshair,register:engine.register,shadowAuto:renderer.shadowMap.autoUpdate,shadowType:renderer.shadowMap.type,shadowEnabled:renderer.shadowMap.enabled,sunAuto:shadow.autoUpdate,sunShadowIntensity:shadow.intensity,rayMask:originalRayMask};
 renderer.setPixelRatio(Math.min(globalThis.window?.devicePixelRatio||1,1.25));renderer.info.autoReset=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;shadow.autoUpdate=false;shadow.intensity=1;
 engine.ray.layers.enable(30);
 const insideLights=new Set(level.base.interiorLights??[]),outsideSet=new Set([sun,...outsideLights]),lightStates=new Map();
 const lightDomains=createMoonLightDomains(level,zones);
 const interactiveObjects=[],candidates=[],hits=[];let invalid=true,hovering=false,now=0,lastScan=-Infinity,frameCount=0,baseTime=null,lastText='',frameNo=0,lastHoverFrame=-3,lastShadowFrame=-6,exteriorBefore=null,shadowZoneBefore=null,startupReleased=false,startupWarmed=false,warmRestore=null,lastShadowX=Infinity,lastShadowY=Infinity,lastShadowZ=Infinity,disposed=false;
 let calls=0,tris=0;
 const diag=document.createElement('div');diag.setAttribute('aria-hidden','true');diag.style.cssText='position:fixed;z-index:15;left:8px;top:4px;font:10px/1.1 monospace;color:#c9e2d2;background:rgba(9,19,25,.65);padding:2px 4px;border-radius:2px;pointer-events:none';diag.textContent='FPS: … | Calls: … | Tris: …';document.body.append(diag);
 engine.register=function(...a){invalid=true;return old.register.apply(this,a);};
 function rebuild(){
  interactiveObjects.length=0;
  engine.scene.traverse(o=>{if(o.isMesh&&!noRay(o))interactiveObjects.push(o);if(o.isLight&&!lightStates.has(o))lightStates.set(o,{visible:o.visible,castShadow:o.castShadow});});
  lightDomains.sync();invalid=false;lastScan=now;
 }
 function switchLights(zone){
  const indoor=zone!=='outside',outdoor=zone==='outside'||zone==='airlock';
  for(const l of lightStates.keys()){l.visible=l===sun||indoor&&insideLights.has(l)||outdoor&&outsideSet.has(l);l.castShadow=l===sun;}
  // The cabin's windows must always see the actual solar shadow map.
  sun.visible=true;sun.castShadow=true;lightDomains.setZone(zone);
 }
 async function prewarmStartup(report=()=>{}){
  if(disposed)return false;
  if(startupWarmed)return true;
  const scene=engine.scene,camera=engine.camera;
  const previousTarget=renderer.getRenderTarget?.()??null;
  const previousFace=renderer.getActiveCubeFace?.()??0,previousMip=renderer.getActiveMipmapLevel?.()??0;
  zones.restore();zones.collectLateLandmarks?.();rebuild();
  const culling=[],visibility=[],textures=new Set();
  const add=t=>{if(t?.isTexture&&!t.isVideoTexture&&!t.isRenderTargetTexture&&!t.isFramebufferTexture&&t.source?.data)textures.add(t);};
  const inspect=m=>{if(!m)return;for(const key of Object.keys(m))add(m[key]);if(m.uniforms)for(const u of Object.values(m.uniforms))add(u.value);};
  const priorShadow=renderer.shadowMap.needsUpdate;
  const priorSunShadow=shadow.needsUpdate;
  const worldRoot=engine.levelRoot??level.world.root;
  // Warm even initially hidden mission meshes, but not intentionally disabled
  // legacy rock batches or invisible raycast proxies. Restore every flag.
  worldRoot.traverse(o=>{
   if(o.isMesh||o.isPoints||o.isSprite){
    culling.push([o,o.frustumCulled]);o.frustumCulled=false;
    for(const m of Array.isArray(o.material)?o.material:[o.material])inspect(m);
    inspect(o.customDepthMaterial);inspect(o.customDistanceMaterial);
   }
  });
  for(const u of Object.values(level.world.regolith?.shared??{}))add(u.value);
  // Mission roots are normally invisible until unlocked. Do not leave them visible.
  for(const o of [level.farewell?.root,level.farewell?.entry?.pivot,level.flag?.root,level.swc?.root]){
   if(o&&!o.visible){visibility.push(o);o.visible=true;}
  }
  let restored=false;
  const restoreWarm=()=>{if(restored)return;restored=true;
   for(const [o,value] of culling)o.frustumCulled=value;
   for(const o of visibility)o.visible=false;
   renderer.setRenderTarget?.(previousTarget,previousFace,previousMip);
   renderer.shadowMap.needsUpdate=priorShadow;shadow.needsUpdate=priorSunShadow;
   zones.restore();switchLights(zones.zone(camera.position));warmRestore=null;
  };
  warmRestore=restoreWarm;
  const pause=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  try{
   renderer.setRenderTarget?.(null);
   report(85,'Texturen werden in den Grafikspeicher geladen …');await pause();
   if(disposed)return false;
   for(const t of textures)renderer.initTexture?.(t);
   const outdoorCamera=camera.clone();outdoorCamera.position.set(0,camera.position.y,level.base.airGates[0].z-.65);outdoorCamera.lookAt(0,1,0);outdoorCamera.updateMatrixWorld(true);
   // Compile against the real default framebuffer: offscreen targets may use
   // different colour-space and tone-mapping shader variants.
   for(const [zone,eye,percent] of [['inside',camera,88],['airlock',outdoorCamera,92],['outside',outdoorCamera,95]]){
    if(disposed)return false;
    switchLights(zone);
    report(percent,'GPU-Shader werden kompiliert · '+({inside:'Mondbasis',airlock:'Luftschleuse',outside:'Mondoberfläche'}[zone])+' …');
    await pause();if(disposed)return false;
    if(renderer.compileAsync)await renderer.compileAsync(scene,eye);
    else renderer.compile(scene,eye);
    if(disposed)return false;
    // Both groups are unmasked. Bypass the regular render wrapper.
    shadowTracker.update(eye.position,false,eye,zone);renderer.shadowMap.needsUpdate=shadow.needsUpdate=true;
    old.render.call(renderer,scene,eye);
   }
   report(98,'Grafikspeicher und Schatten werden geprüft …');
   await pause();if(disposed)return false;
   // Put the first real player view in the framebuffer before the 100% bar
   // disappears. The previous pass was rendered from the temporary outside eye.
   restoreWarm();
   renderer.setRenderTarget?.(null);
   const startZone=zones.zone(camera.position);
   shadowTracker.update(camera.position,false,camera,startZone);
   renderer.shadowMap.needsUpdate=shadow.needsUpdate=true;
   zones.apply(camera,startZone);
   try{old.render.call(renderer,scene,camera);}finally{zones.restore();renderer.setRenderTarget?.(previousTarget,previousFace,previousMip);}
   renderer.getContext?.()?.finish?.();
   startupWarmed=true;return true;
  }finally{restoreWarm();}
 }
 engine.aimTarget=function(){
  engine.camera.updateMatrixWorld(true);if(!hovering)engine.scene.updateMatrixWorld(true);
  if(invalid||!hovering||now-lastScan>=1000)rebuild();
  engine.ray.setFromCamera(engine.pointer,engine.camera);candidates.length=0;hits.length=0;
  for(const o of interactiveObjects)if(o.parent&&visible(o))candidates.push(o);
  // Include opaque blockers in the flat list, so a wall cannot be clicked through.
  engine.ray.intersectObjects(candidates,false,hits);
  for(const h of hits){let n=h.object;while(n){if(engine.rideTargets.has(n))return {object:n,distance:h.distance,point:h.point.clone(),ride:engine.rideTargets.get(n)};if(engine.objects.has(n)){const e=engine.objects.get(n);return e.draggable||e.interactive||e.rotatable?{object:n,distance:h.distance}:null;}n=n.parent;}return null;}return null;
 };
 engine.updateCrosshair=function(...args){if(frameNo-lastHoverFrame<3)return;lastHoverFrame=frameNo;hovering=true;try{return old.hover.apply(this,args);}finally{hovering=false;}};
 engine.frame=function(stamp){now=stamp;frameNo++;if(baseTime===null)baseTime=stamp;frameCount++;
  const result=old.frame.call(engine,stamp);
  if(stamp-baseTime>=1000){const fps=Math.round((frameCount-1)*1000/(stamp-baseTime)),t='FPS: '+fps+' | Calls: '+calls+' | Tris: '+tris;if(t!==lastText){diag.textContent=t;lastText=t;}baseTime=stamp;frameCount=1;}
  return result;
 };
 renderer.render=function(scene,camera){
  if(scene!==engine.scene||camera!==engine.camera){
   const wanted=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;
   try{return old.render.call(renderer,scene,camera);}finally{renderer.shadowMap.needsUpdate=wanted;}
  }
  if(!startupReleased)return;
  if(invalid)rebuild();
  const p=camera.position,zone=zones.zone(p),outdoor=zone!=='inside',changedExterior=outdoor!==exteriorBefore;
  const moved2=(p.x-lastShadowX)**2+(p.y-lastShadowY)**2+(p.z-lastShadowZ)**2;
  const refresh=changedExterior||zone!==shadowZoneBefore||!shadow.map||outdoor&&moved2>.25||frameNo-lastShadowFrame>=(zone==='inside'?24:6);
  exteriorBefore=outdoor;shadowZoneBefore=zone;
  if(refresh){lastShadowFrame=frameNo;lastShadowX=p.x;lastShadowY=p.y;lastShadowZ=p.z;shadowTracker.update(p,false,camera,zone);}
  switchLights(zone);
  renderer.shadowMap.needsUpdate=shadow.needsUpdate=refresh;
  renderer.info.reset();zones.apply(camera,zone);
  try{return old.render.call(renderer,scene,camera);}finally{calls=renderer.info.render.calls;tris=renderer.info.render.triangles??0;zones.restore();}
 };
 return {prewarmStartup,releaseStartup(){if(!startupWarmed||disposed)return false;startupReleased=true;baseTime=null;frameCount=0;return true;},invalidate(){invalid=true;},invalidateShadow(){/* exterior map updates on the fixed schedule */},dispose(){if(disposed)return;disposed=true;warmRestore?.();zones.restore();diag.remove();renderer.render=old.render;engine.frame=old.frame;engine.register=old.register;engine.aimTarget=old.aim;engine.updateCrosshair=old.hover;renderer.info.autoReset=old.info;renderer.setPixelRatio(old.ratio);renderer.shadowMap.autoUpdate=old.shadowAuto;renderer.shadowMap.enabled=old.shadowEnabled;renderer.shadowMap.type=old.shadowType;shadow.autoUpdate=old.sunAuto;shadow.intensity=old.sunShadowIntensity;shadow.needsUpdate=true;lightDomains.dispose();renderer.shadowMap.needsUpdate=true;for(const [l,state] of lightStates)Object.assign(l,state);engine.ray.layers.mask=old.rayMask;interactiveObjects.length=candidates.length=hits.length=0;}};
}
// Outdoors keep the original 36 m-wide, 4096px shadow frustum.
// Cabin and airlock share a fixed 72 m window frustum; the gallery uses a
// view-directed 72 m frustum, always with the same shadow texture.
// The shadow camera stays aligned to the original solar azimuth and elevation.
export function createThrottledMoonShadows(engine,level){
 const sun=level.world.sun,shadow=sun.shadow,c=shadow.camera,r=engine.renderer,direction=level.world.sunDirection.clone().normalize(),right=new T.Vector3(0,1,0).cross(direction).normalize(),up=direction.clone().cross(right).normalize(),q=new T.Vector3(),focus=new T.Vector3(),viewDir=new T.Vector3();
 const old={left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,bias:shadow.bias,normalBias:shadow.normalBias,position:sun.position.clone(),target:sun.target.position.clone(),size:shadow.mapSize.clone()};
 Object.assign(c,{left:-18,right:18,top:18,bottom:-18,near:1,far:120});shadow.bias=-.0002;shadow.normalBias=.015;shadow.mapSize.set(4096,4096);c.updateProjectionMatrix();
 let span=18,step=36/4096;
 const snap=v=>Math.round(v/step)*step;
 function update(p,inside,camera=null,zone='outside'){
  if(inside)return;
  const panorama=zone==='departure'&&camera,window=zone==='inside'||zone==='airlock';
  const half=panorama||window?36:18;
  if(half!==span){span=half;step=2*span/4096;Object.assign(c,{left:-span,right:span,top:span,bottom:-span});c.updateProjectionMatrix();}
  focus.copy(p);
  if(window){focus.set(6,level.world.height(6,20),20);}
  if(panorama){
   camera.getWorldDirection(viewDir);
   const horizontal=Math.hypot(viewDir.x,viewDir.z);
   // A ray just below the horizon sees the LEM/solar field (up to ~50m)
   // as well as the waving astronaut a few metres below the windows.
   const ground=level.world.height(p.x,p.z);
   const rayDistance=Math.max(0,p.y-ground)/Math.max(.12,-viewDir.y);
   const ahead=T.MathUtils.clamp(14+.55*rayDistance,19,32);
   if(horizontal>.001){focus.x+=viewDir.x/horizontal*ahead;focus.z+=viewDir.z/horizontal*ahead;}
   focus.y=level.world.height(focus.x,focus.z);
  }
  q.copy(right).multiplyScalar(snap(focus.dot(right))).addScaledVector(up,snap(focus.dot(up))).addScaledVector(direction,snap(focus.dot(direction)));
  sun.target.position.copy(q);sun.position.copy(q).addScaledVector(direction,60);
  sun.target.updateMatrixWorld(true);sun.updateMatrixWorld(true);
 }
 return {update,dispose(){Object.assign(c,{left:old.left,right:old.right,top:old.top,bottom:old.bottom,near:old.near,far:old.far});c.updateProjectionMatrix();shadow.bias=old.bias;shadow.normalBias=old.normalBias;shadow.mapSize.copy(old.size);sun.position.copy(old.position);sun.target.position.copy(old.target);r.shadowMap.needsUpdate=true;}};
}
