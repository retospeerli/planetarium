// Scoped rendering tools for Level 4 and launch interludes only. No changes to
// global engine, movement, collisions, camera, texts or task state.
import {THREE as T} from './engine.js?v=5.25';
const V=()=>new T.Vector3();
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
  if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&g?.index&&g.attributes.position&&g.attributes.position.usage!==T.DynamicDrawUsage&&m&&!Array.isArray(m)&&!m.transparent&&!m.isShaderMaterial&&!m.transmission&&!o.morphTargetInfluences&&!o.userData.noCollider){
   center.setFromMatrixPosition(o.matrixWorld);const attrs=Object.keys(g.attributes).sort();const zone=local?'local':Math.floor((center.x+3.15)/6.3)+':'+Math.floor((center.z-20)/5.0);
   const key=[m.uuid,zone,o.castShadow,o.receiveShadow,o.renderOrder, o.raycast===T.Mesh.prototype.raycast?'ray':'custom',...attrs.map(k=>k+':'+g.attributes[k].itemSize+':'+g.attributes[k].array.constructor.name+':'+g.attributes[k].normalized)].join('/');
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
  for(const q of repeat.values()){if(q.length<4)continue;const a=q[0],n=new T.InstancedMesh(a.geometry,a.material,q.length);q.forEach((o,i)=>{n.setMatrixAt(i,matrix.multiplyMatrices(inv,o.matrixWorld));used.add(o);o.removeFromParent();});n.instanceMatrix.needsUpdate=true;n.computeBoundingSphere();n.castShadow=a.castShadow;n.receiveShadow=a.receiveShadow;n.renderOrder=a.renderOrder;n.name='Instanced static details';if(a.raycast!==T.Mesh.prototype.raycast)n.raycast=()=>{};root.add(n);removed+=q.length;created++;}
  const rest=list.filter(o=>!used.has(o));if(rest.length<min)continue;
  const a=rest[0],attrs=Object.keys(a.geometry.attributes),count=rest.reduce((n,o)=>n+o.geometry.attributes.position.count,0),indexCount=rest.reduce((n,o)=>n+o.geometry.index.count,0);
  const arrays=Object.fromEntries(attrs.map(k=>[k,new a.geometry.attributes[k].array.constructor(count*a.geometry.attributes[k].itemSize)])),idx=new Uint32Array(indexCount);let nv=0,ni=0;
  for(const o of rest){const g=o.geometry.clone().applyMatrix4(matrix.multiplyMatrices(inv,o.matrixWorld));for(const k of attrs)arrays[k].set(g.attributes[k].array,nv*g.attributes[k].itemSize);for(let i=0;i<g.index.count;i++)idx[ni+i]=nv+g.index.getX(i);nv+=g.attributes.position.count;ni+=g.index.count;g.dispose();protectedGeo.add(o.geometry);o.removeFromParent();}
  const g=new T.BufferGeometry();for(const k of attrs)g.setAttribute(k,new T.BufferAttribute(arrays[k],a.geometry.attributes[k].itemSize,a.geometry.attributes[k].normalized));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingBox();g.computeBoundingSphere();
  const n=new T.Mesh(g,a.material);n.castShadow=a.castShadow;n.receiveShadow=a.receiveShadow;n.renderOrder=a.renderOrder;n.name='Merged static details';if(a.raycast!==T.Mesh.prototype.raycast)n.raycast=()=>{};root.add(n);removed+=rest.length;created++;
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
    if(mats.some(m=>m?.transmission>0)){const out=mats.map(m=>{if(!(m?.transmission>0))return m;if(!seen.has(m)){const glass=m.clone();Object.assign(glass,{transmission:0,transparent:true,opacity:.22,roughness:.06,metalness:.1,clearcoat:1,clearcoatRoughness:.05,depthWrite:false});glass.needsUpdate=true;seen.set(m,glass);}return seen.get(m);});o.material=Array.isArray(o.material)?out:out[0];}
   }
  }
  // Outer wall group includes inner window rings. Its external appearance is
  // left completely untouched; the much larger interior batches are audited.
  for(const c of o.children)walk(c,external);
 }
 walk(root);
}
function meshList(scene,out){out.length=0;scene.traverse(o=>{if(o.isMesh)out.push(o);});}
function hoverAim(engine,leaves,hits){
 engine.setRay();hits.length=0;
 engine.ray.intersectObjects(leaves,false,hits);
 for(const h of hits){let n=h.object,visible=true;for(let p=n;p;p=p.parent)if(!p.visible){visible=false;break;}if(!visible)continue;while(n){if(engine.rideTargets.has(n))return {object:n,distance:h.distance,point:h.point.clone(),ride:engine.rideTargets.get(n)};if(engine.objects.has(n)){const o=engine.objects.get(n);return o.draggable||o.interactive||o.rotatable?{object:n,distance:h.distance}:null;}n=n.parent;}return null;}
 return null;
}
export function installRenderBudget(engine,{sun=null,inside=null,occlusion=null}={}){
 const renderer=engine.renderer,priorInfoReset=renderer.info?.autoReset,priorRatio=renderer.getPixelRatio?.()??1,priorFrame=engine.frame,priorHover=engine.updateCrosshair,priorRender=renderer.render,priorShadowAuto=renderer.shadowMap?.autoUpdate;
 const targetRatio=Math.min(globalThis.window?.devicePixelRatio||1,1.5);renderer.setPixelRatio?.(targetRatio);if(renderer.info)renderer.info.autoReset=false;if(renderer.shadowMap&&sun){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;}
 const leaves=[],hits=[];let count=0,lastScan=-Infinity,lastHover=-Infinity,now=0,frameCount=0,baseTime=0,lastText='',disposed=false;
 const diag=document.createElement('div');diag.setAttribute('aria-hidden','true');diag.style.cssText='position:fixed;z-index:15;left:8px;top:4px;font:10px/1.1 monospace;color:#c9e2d2;background:rgba(9,19,25,.65);padding:2px 4px;border-radius:2px;pointer-events:none';diag.textContent='FPS: … · DrawCalls: …';document.body.append(diag);
 if(priorHover)engine.updateCrosshair=function(...args){
  // Actual click handling (pick/aimTarget), collision and lab cursor remain
  // synchronous. Only the passive crosshair ray is reduced to 20 Hz.
  if(now-lastHover<48)return;lastHover=now;
  if(now-lastScan>400||count!==engine.objects.size){lastScan=now;count=engine.objects.size;meshList(engine.scene,leaves);}
  const aim=engine.aimTarget;engine.aimTarget=()=>hoverAim(engine,leaves,hits);
  try{return priorHover.apply(engine,args);}finally{engine.aimTarget=aim;}
 };
 let wasInside=null,oldSize=sun?.shadow?.mapSize.clone(),shadow=sun?.shadow;
 function resizeShadow(active){if(!shadow||!inside||active===wasInside)return;wasInside=active;const size=active?2048:oldSize.x;if(shadow.mapSize.x===size&&(!shadow.map||(shadow.map.width===size&&shadow.map.height===size)))return;shadow.mapSize.set(size,size);if(shadow.map){shadow.map.dispose();shadow.map=null;}if(shadow.mapPass){shadow.mapPass.dispose();shadow.mapPass=null;}shadow.needsUpdate=true;if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;}
 if(priorFrame)engine.frame=function(stamp){
  now=stamp;renderer.info?.reset?.();if(!baseTime)baseTime=stamp;frameCount++;
  const result=priorFrame.call(engine,stamp);
  if(stamp-baseTime>=550){const fps=Math.round(frameCount*1000/(stamp-baseTime)),calls=renderer.info.render.calls,text='FPS: '+fps+' · DrawCalls: '+calls;if(text!==lastText){diag.textContent=text;lastText=text;}baseTime=stamp;frameCount=0;}
  return result;
 };
 if(priorRender&&(inside||occlusion))renderer.render=function(scene,camera){
  if(scene!==engine.scene||camera!==engine.camera)return priorRender.call(renderer,scene,camera);
  const active=inside?.(camera.position)??false;resizeShadow(active);if(sun?.shadow?.needsUpdate&&renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
  // Cull only fully occluded decorative batches. Their visibility is restored
  // immediately after rendering; collision and raycasting never see the mask.
  let hidden=null;if(occlusion)hidden=occlusion(camera,active,!!(shadow?.needsUpdate||renderer.shadowMap?.needsUpdate));
  try{return priorRender.call(renderer,scene,camera);}finally{if(hidden)for(const o of hidden)o.visible=true;}
 };
 return {dispose(){if(disposed)return;disposed=true;diag.remove();engine.frame=priorFrame;engine.updateCrosshair=priorHover;if(inside||occlusion)renderer.render=priorRender;if(renderer.info)renderer.info.autoReset=priorInfoReset;renderer.setPixelRatio?.(priorRatio);if(renderer.shadowMap)renderer.shadowMap.autoUpdate=priorShadowAuto;if(shadow&&oldSize){shadow.mapSize.copy(oldSize);shadow.needsUpdate=true;}leaves.length=hits.length=0;}};
}
// Conservative frustum/aperture culling for the three-room lunar cabin.
// A batch behind an opaque compartment wall is discarded only when the
// camera frustum cannot see ANY opening into that compartment. No terrain or
// exterior object is hidden when a window/door can be in the view.
export function createCabinOcclusion(level,BASE){
 const root=level.base.root,view=new T.Frustum(),m=new T.Matrix4(),tmp=new T.Box3(),v=V(),hidden=[];
 const doors=[new T.Box3(new T.Vector3(-3.32,BASE.floor,25.55),new T.Vector3(-2.98,BASE.floor+2.45,28.45)),new T.Box3(new T.Vector3(2.98,BASE.floor,25.55),new T.Vector3(3.32,BASE.floor+2.45,28.45))];
 const apertures=[];root.updateWorldMatrix(true,true);root.traverse(o=>{if(o.name==='Rundes Sichtfenster'){tmp.setFromObject(o).expandByScalar(.10);apertures.push(tmp.clone());}});
 apertures.push(new T.Box3(new T.Vector3(-1.5,BASE.floor,15.65),new T.Vector3(1.5,BASE.floor+2.7,16.35)),new T.Box3(new T.Vector3(-1.4,BASE.floor,19.6),new T.Vector3(1.4,BASE.floor+2.7,20.4)),new T.Box3(new T.Vector3(-1.4,BASE.floor,33.6),new T.Vector3(1.4,BASE.floor+2.7,34.4)));
 const exterior=[];for(const o of level.world.root.children)if(o.name?.startsWith('Mondgestein ·')||o===level.swc?.root)exterior.push(o);
 const batches=[];root.traverse(o=>{if(o.isInstancedMesh&&o.parent.name.startsWith('ISS ·')&&o.userData.roomZone!=null)batches.push(o);});
 return (camera,inside,shadowDirty)=>{
  hidden.length=0;if(shadowDirty)return hidden;
  camera.updateMatrixWorld(true);view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const p=camera.position,room=p.x<-3.15?-1:p.x>3.15?1:0;
  const central=p.z>BASE.front+.2&&p.z<BASE.back-.2&&Math.abs(p.x)<BASE.half-.1;
  if(inside&&central){
   const openL=view.intersectsBox(doors[0]),openR=view.intersectsBox(doors[1]);
   if(!apertures.some(a=>view.intersectsBox(a)))for(const o of exterior)if(o.visible){o.visible=false;hidden.push(o);}
   for(const o of batches){const r=o.userData.roomZone;if((r===-1&&room>=0&&!openL)||(r===1&&room<=0&&!openR)||(r===0&&room===-1&&!openL)||(r===0&&room===1&&!openR)){if(o.visible){o.visible=false;hidden.push(o);}}}
  }else if(!inside){
   // Keep all details if even one exterior aperture could be visible.
   if(!apertures.some(a=>view.intersectsBox(a)))for(const o of batches)if(o.visible){o.visible=false;hidden.push(o);}
  }
  return hidden;
 };
}
