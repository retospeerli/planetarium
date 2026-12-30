// Rendering tools strictly for Level 4. No changes to
// global engine, movement, collisions, camera, texts or task state.
import {THREE as T} from './engine.js?v=5.25';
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
  if(vs>260000)continue; // keep larger groups instanced to avoid huge VRAM expansion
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
export function auditInterior(root,{mark=false,skip=new Set()}={}){
 const size=V(),seen=new Map();
 function walk(o,external=false){
  if(skip.has(o))return;
  external=external||!!o.userData.lunarExterior||o.name==='Artemis · externe Hardware'||o.name?.startsWith('Probenluke ');
  if(!external){
   if(o.isLight)o.castShadow=false;
   if(o.isMesh){
    o.frustumCulled=true;
    if(!o.isInstancedMesh){o.geometry.computeBoundingBox();o.geometry.boundingBox.getSize(size);size.multiply(o.scale);}
    const big=!o.isInstancedMesh&&Math.max(size.x,size.y,size.z)>=.8&&[size.x,size.y,size.z].filter(v=>v>=.48).length>=2&&!o.material?.transparent&&!o.material?.isMeshBasicMaterial;
    if(!big)o.castShadow=o.receiveShadow=false;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    if(mats.some(m=>m?.transmission>0)){const out=mats.map(m=>{if(!(m?.transmission>0))return m;if(!seen.has(m)){const glass=m.clone();Object.assign(glass,{transmission:0,transparent:true,opacity:.22,roughness:.06,metalness:.1,clearcoat:.9,clearcoatRoughness:.05,depthWrite:false});glass.needsUpdate=true;seen.set(m,glass);}return seen.get(m);});o.material=Array.isArray(o.material)?out:out[0];}
   }
  }
  // Outer wall group includes inner window rings. Its external appearance is
  // left completely untouched; the much larger interior batches are audited.
  for(const c of o.children)walk(c,external);
 }
 walk(root);
}

// A pressure wall, floor, external skin, doors and transfer hatch are common
// to both zones. Only fixed furnishing is moved into real scene groups.
// Movable samples and Hammer/Feder stay in their original parents: their
// current state/position selects a render mask, not a new gameplay state.
export function createMoonZones(engine,level,BASE,videoRoots=[]){
 const Troot=level.world.root,base=level.base.root,departure=level.departure.root;
 const interiorGroup=new T.Group(),exteriorDetailGroup=new T.Group(),corridorGroup=new T.Group();
 interiorGroup.name='Level 4 · Innenraum-Details';exteriorDetailGroup.name='Level 4 · Aussen-Details';corridorGroup.name='Level 4 · Druckgang-Details';
 base.add(freezeLocal(interiorGroup));Troot.add(freezeLocal(exteriorDetailGroup));departure.add(freezeLocal(corridorGroup));
 const common=o=>o.userData.lunarExterior||o.userData.zoneCommon||o.name==='Artemis · externe Hardware'||o.name?.startsWith('Probenluke ')||o===interiorGroup||o===corridorGroup;
 // Airlock controls may be used from either side, and all actual doors,
 // structural components and floor slabs are retained in both render zones.
 const fixedCommon=new Set(level.base.airGates.flatMap(g=>[g.group,...g.buttons.map(b=>b.root)]));
 for(const o of [...base.children])if(!common(o)&&!fixedCommon.has(o))interiorGroup.add(o);
 // Keep the corridor shell and reachable entrance controls, hide only its
 // inner lining and luminaires from the lunar surface.
 for(const o of [...departure.children])if(!common(o)&&(o.isLight||o.name.startsWith('ISS ·')))corridorGroup.add(o);
 const indoorExhibits=[],outsideModels=[],movable=new Set(level.science.map(e=>e.pivot));
 for(const e of level.objects){const o=e.pivot;if(!o||movable.has(o)||o.parent!==Troot)continue;
  if(e!==level.farewell.entry&&e.meta?.x>=-BASE.half&&e.meta.x<=BASE.half&&e.meta.z>=BASE.front&&e.meta.z<=BASE.back)indoorExhibits.push(o);
  else outsideModels.push(o);
 }
 for(const o of indoorExhibits)interiorGroup.add(o);
 for(const o of videoRoots)if(o.parent){interiorGroup.add(o);}
 // Only explicitly classified outdoor roots. Do not include the ground,
 // regolith sectors, sun, stars, Earth, hull, doors, or pressure corridor.
 const ext=new Set([level.bonusCase.root,level.flag.root,level.swc?.root,level.farewell.root,...outsideModels,...level.solar.units.map(u=>u.root)]);
 for(const o of Troot.children)if(o.isInstancedMesh&&o.name.startsWith('Mondgestein ·'))ext.add(o);
 for(const o of ext)if(o?.parent===Troot)exteriorDetailGroup.add(o);
 // The individual objects whose state changes own their original visibility.
 // All masking occurs only during drawing and is unwound before a click,
 // collision, asynchronous model load or gameplay update.
 const hidden=[],view=new T.Frustum(),clip=new T.Matrix4();
 const leftDoor=new T.Box3(new T.Vector3(-3.5,BASE.floor,25.45),new T.Vector3(-2.8,BASE.floor+2.55,28.55));
 const rightDoor=new T.Box3(new T.Vector3(2.8,BASE.floor,25.45),new T.Vector3(3.5,BASE.floor+2.55,28.55));
 const room= p=>p.x<-3.15?-1:p.x>3.15?1:0;
 const roomBatches=[];interiorGroup.traverse(o=>{if(o.userData.roomZone!=null&&(o.isMesh||o.isInstancedMesh)&&o.parent?.name==='ISS · gebatchte Innenausstattung')roomBatches.push(o);});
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

 const cabin=p=>((Math.abs(p.x)<BASE.half&&p.z>=BASE.front&&p.z<=BASE.back)||(p.x>=-1.35&&p.x<=3.07&&p.z>=BASE.airlock&&p.z<=BASE.front))&&level.lem.mode==='ground';
 const inside=p=>cabin(p)||level.departure.contains(p.x,p.z,p.y-1.65);
 function mask(o){if(o?.visible){o.visible=false;hidden.push(o);}}
 function restore(){for(let i=hidden.length-1;i>=0;i--)hidden[i].visible=true;hidden.length=0;}
 function apply(camera){
  hidden.length=0;const p=camera.position,indoor=inside(p);
  // Keep BOTH sides of a real open entrance for the brief threshold crossing.
  // This avoids a black doorway and disappearing controls at x≈0,z≈16.
  const nearEntrance=Math.abs(p.x)<1.6&&Math.abs(p.z-BASE.airlock)<.85&&level.base.air.doors[0].open>.10;
  if(cabin(p)&&!nearEntrance){
   mask(exteriorDetailGroup);mask(level.launchPad.root);for(const t of level.transfers)mask(t.root);
   for(const e of level.science)if(e.state==='ground')mask(e.pivot);
   // No cabin light is removed from an occupied room. Culling is restricted
   // to decor across a closed/overhead partition outside the portal frustum.
   if(p.z>BASE.front+.15&&p.z<BASE.back-.15&&Math.abs(p.x)<BASE.half-.1){
    camera.updateMatrixWorld(true);view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const r=room(p),l=view.intersectsBox(leftDoor),rr=view.intersectsBox(rightDoor);
    for(const o of roomBatches){const q=o.userData.roomZone;if((q===-1&&r>=0&&!l)||(q===1&&r<=0&&!rr)||(q===0&&r===-1&&!l)||(q===0&&r===1&&!rr))mask(o);}
    for(const {side,items} of wingDrawables)if((side<0&&r>=0&&!l)||(side>0&&r<=0&&!rr))for(const o of items)mask(o);
   }
  }else if(!nearEntrance){
   // The stairs connect directly to the cabin; retain the view through the doorway.
   if(!indoor||p.z>35.5||p.x>BASE.half)mask(interiorGroup);
   if(!indoor)mask(corridorGroup);
  }
  // Preserve shader light counts during an experiment; zone masks alone change them.
  return indoor;
 }
 return {interiorGroup,exteriorDetailGroup,corridorGroup,inside,apply,restore};
}

function noRay(o){
 if(o.raycast===T.Mesh.prototype.raycast||o.isSkinnedMesh)return false;
 const s=Function.prototype.toString.call(o.raycast).replace(/\s/g,'');return s==='()=>{}'||s==='function(){}'||s==='functionraycast(){}';
}
function visible(o){for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;}
export function installRenderBudget(engine,{sun,zones,shadowTracker,level}){
 const renderer=engine.renderer,shadow=sun.shadow,old={ratio:renderer.getPixelRatio?.()??1,info:renderer.info.autoReset,frame:engine.frame,render:renderer.render,aim:engine.aimTarget,hover:engine.updateCrosshair,register:engine.register,shadowAuto:renderer.shadowMap.autoUpdate,sunAuto:shadow.autoUpdate};
 renderer.setPixelRatio(Math.min(globalThis.window?.devicePixelRatio||1,1.5));renderer.info.autoReset=false;renderer.shadowMap.autoUpdate=false;shadow.autoUpdate=false;
 const interactiveObjects=[],candidates=[],hits=[];let invalid=true,hovering=false,now=0,lastScan=-Infinity,lastHover=-Infinity,frameCount=0,baseTime=0,lastText='',frameNo=0,lastShadowFrame=-5,urgentShadow=false,insideBefore=null,lastShadowX=Infinity,lastShadowY=Infinity,lastShadowZ=Infinity,disposed=false;
 const diag=document.createElement('div');diag.setAttribute('aria-hidden','true');diag.style.cssText='position:fixed;z-index:15;left:8px;top:4px;font:10px/1.1 monospace;color:#c9e2d2;background:rgba(9,19,25,.65);padding:2px 4px;border-radius:2px;pointer-events:none';diag.textContent='FPS: … · DrawCalls: …';document.body.append(diag);
 engine.register=function(...a){invalid=true;return old.register.apply(this,a);};
 function rebuild(){interactiveObjects.length=0;engine.scene.traverse(o=>{if(o.isMesh&&!noRay(o))interactiveObjects.push(o);});invalid=false;lastScan=now;}
 engine.aimTarget=function(){
  // On a click immediately update actual transforms. Passive hover uses the
  // last rendered matrices and the new camera, not 3 scene-wide force-updates.
  engine.camera.updateMatrixWorld(true);if(!hovering)engine.scene.updateMatrixWorld(true);
  if(invalid||now-lastScan>350||!hovering)rebuild();
  engine.ray.setFromCamera(engine.pointer,engine.camera);candidates.length=0;hits.length=0;
  for(const o of interactiveObjects)if(o.parent&&visible(o))candidates.push(o);
  engine.ray.intersectObjects(candidates,false,hits);
  for(const h of hits){let n=h.object;while(n){if(engine.rideTargets.has(n))return {object:n,distance:h.distance,point:h.point.clone(),ride:engine.rideTargets.get(n)};if(engine.objects.has(n)){const e=engine.objects.get(n);return e.draggable||e.interactive||e.rotatable?{object:n,distance:h.distance}:null;}n=n.parent;}return null;}return null;
 };
 engine.updateCrosshair=function(...args){if(now-lastHover<50)return;lastHover=now;hovering=true;try{return old.hover.apply(this,args);}finally{hovering=false;}};
 engine.frame=function(stamp){now=stamp;frameNo++;renderer.info.reset();if(!baseTime)baseTime=stamp;frameCount++;
  const result=old.frame.call(engine,stamp);
  if(stamp-baseTime>=550){const fps=Math.round(frameCount*1000/(stamp-baseTime)),calls=renderer.info.render.calls,t='FPS: '+fps+' · DrawCalls: '+calls;if(t!==lastText){diag.textContent=t;lastText=t;}baseTime=stamp;frameCount=0;}
  return result;
 };
 renderer.render=function(scene,camera){
  if(scene!==engine.scene||camera!==engine.camera){
   // Heightfield brushes & offscreen HDR preparation must not consume the
   // main scene's scheduled shadow refresh.
   const wanted=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;
   try{return old.render.call(renderer,scene,camera);}finally{renderer.shadowMap.needsUpdate=wanted;}
  }
  const p=camera.position,indoor=zones.inside(p),shadowIndoor=indoor||level.lem.mode!=='ground',changedZone=shadowIndoor!==insideBefore;
  const moved2=(p.x-lastShadowX)**2+(p.y-lastShadowY)**2+(p.z-lastShadowZ)**2;
  const period=frameNo-lastShadowFrame>=5;
  // Even while stationary refresh every fifth frame: this includes animated
  // experiment props and lights without requiring a scene-wide dirty scan.
  const refresh=changedZone||!shadow.map||moved2>.25||urgentShadow||period;
  if(refresh){
   insideBefore=shadowIndoor;lastShadowFrame=frameNo;lastShadowX=p.x;lastShadowY=p.y;lastShadowZ=p.z;urgentShadow=false;
   shadowTracker.update(p,shadowIndoor);renderer.shadowMap.needsUpdate=true;shadow.needsUpdate=true;
  }else{renderer.shadowMap.needsUpdate=false;shadow.needsUpdate=false;}
  zones.apply(camera);try{return old.render.call(renderer,scene,camera);}finally{zones.restore();}
 };
 return {invalidate(){invalid=true;},invalidateShadow(immediate=false){urgentShadow=urgentShadow||immediate;},dispose(){if(disposed)return;disposed=true;zones.restore();diag.remove();renderer.render=old.render;engine.frame=old.frame;engine.register=old.register;engine.aimTarget=old.aim;engine.updateCrosshair=old.hover;renderer.info.autoReset=old.info;renderer.setPixelRatio(old.ratio);renderer.shadowMap.autoUpdate=old.shadowAuto;shadow.autoUpdate=old.sunAuto;shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;interactiveObjects.length=candidates.length=hits.length=0;}};
}

// Exact original sun angle and texel snapping; only the scheduling changes.
// A cached shadow matrix is NEVER moved without rendering its texture.
export function createThrottledMoonShadows(engine,level){
 const sun=level.world.sun,shadow=sun.shadow,c=shadow.camera,r=engine.renderer,direction=level.world.sunDirection.clone().normalize(),right=new T.Vector3(0,1,0).cross(direction).normalize(),up=direction.clone().cross(right).normalize(),q=new T.Vector3();
 const old={type:r.shadowMap.type,left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,bias:shadow.bias,normalBias:shadow.normalBias,position:sun.position.clone(),target:sun.target.position.clone(),size:shadow.mapSize.clone()};
 let prior=null;
 function size(n){if(shadow.mapSize.x===n&&(!shadow.map||shadow.map.width===n))return;shadow.mapSize.set(n,n);if(shadow.map){shadow.map.dispose();shadow.map=null;}if(shadow.mapPass){shadow.mapPass.dispose();shadow.mapPass=null;}}
 function update(p,inside){
  if(inside!==prior){prior=inside;if(inside){Object.assign(c,{left:old.left,right:old.right,top:old.top,bottom:old.bottom,near:old.near,far:old.far});shadow.bias=old.bias;shadow.normalBias=old.normalBias;sun.position.copy(old.position);sun.target.position.copy(old.target);r.shadowMap.type=old.type;size(2048);}else{Object.assign(c,{left:-18,right:18,top:18,bottom:-18,near:1,far:120});shadow.bias=-.0002;shadow.normalBias=.015;r.shadowMap.type=T.PCFSoftShadowMap;size(4096);}c.updateProjectionMatrix();}
  if(!inside){const step=36/4096,snap=v=>Math.round(v/step)*step;q.copy(right).multiplyScalar(snap(p.dot(right))).addScaledVector(up,snap(p.dot(up))).addScaledVector(direction,snap(p.dot(direction)));sun.target.position.copy(q);sun.position.copy(q).addScaledVector(direction,60);}
  sun.target.updateMatrixWorld(true);sun.updateMatrixWorld(true);
 }
 return {update,dispose(){r.shadowMap.type=old.type;size(old.size.x);r.shadowMap.needsUpdate=true;}};
}
