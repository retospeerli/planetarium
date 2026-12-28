// Level 4 only. Lighting and local reflection environment; no access to terrain,
// its geometry, materials, maps, shader, or the regolith rendering pipeline.
import * as THREE from 'three';

const SUN_ELEVATION=25*Math.PI/180;
const SUN_INTENSITY=4.2;
const EXPOSURE=1.08;

export function buildLunarPMREM(renderer,sunDirection){
 const width=2048,height=1024,data=new Uint16Array(width*height*4);
 const toHalf=THREE.DataUtils.toHalfFloat;
 const ground=new THREE.Color(0x8a8a8a).r;
 const sx=sunDirection.x,sy=sunDirection.y,sz=sunDirection.z;
 const cosPhi=new Float32Array(width),sinPhi=new Float32Array(width);
 for(let x=0;x<width;x++){
  const phi=((x+.5)/width-.5)*2*Math.PI;
  cosPhi[x]=Math.cos(phi);sinPhi[x]=Math.sin(phi);
 }
 // HDR, physically small solar disc (0.533 degrees diameter). A half-texel
 // filter accounts for the finite sampling of an equirectangular image.
 const inner=Math.cos(.0028),outer=Math.cos(.0061),alpha=toHalf(1);
 let seed=19690416;
 for(let y=0;y<height;y++){
  const lat=((y+.5)/height-.5)*Math.PI,dy=Math.sin(lat),r=Math.cos(lat);
  for(let x=0;x<width;x++){
   const i=(y*width+x)*4;
   let v=0;
   if(dy<0){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=.82+.36*(seed/4294967296);
    const relief=.94+.06*Math.sin(x*.035+y*.071)*Math.sin(x*.011-y*.043);
    v=ground*grain*relief;
   }else{
    const d=r*(cosPhi[x]*sx+sinPhi[x]*sz)+dy*sy;
    const t=THREE.MathUtils.clamp((d-outer)/(inner-outer),0,1);
    v=70*t*t*(3-2*t);
   }
   const h=toHalf(v);data[i]=h;data[i+1]=h;data[i+2]=h;data[i+3]=alpha;
  }
 }
 const source=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.HalfFloatType);
 source.mapping=THREE.EquirectangularReflectionMapping;
 source.colorSpace=THREE.LinearSRGBColorSpace;
 source.minFilter=source.magFilter=THREE.LinearFilter;
 source.wrapS=THREE.RepeatWrapping;source.needsUpdate=true;
 const generator=new THREE.PMREMGenerator(renderer);
 try{
  const target=generator.fromEquirectangular(source);
  target.texture.name='LEM · Vakuum / Sonne / Regolith (HDR PMREM)';
  return target;
 }finally{source.dispose();generator.dispose();}
}

export function createMoonVacuumLighting(engine,level,BASE){
 const {world}=level,{sun,root,sunDirection}=world,renderer=engine.renderer;
 const old={tone:renderer.toneMapping,exposure:renderer.toneMappingExposure,shadowType:renderer.shadowMap.type};
 const oldSun={direction:sunDirection.clone(),intensity:sun.intensity,color:sun.color.clone(),bias:sun.shadow.bias,normalBias:sun.shadow.normalBias,radius:sun.shadow.radius};
 // Preserve the azimuth and all existing terrain, collision and shadow-cache
 // functions. Align the visible Sun/Earth with the same new light vector.
 sunDirection.y=Math.hypot(sunDirection.x,sunDirection.z)*Math.tan(SUN_ELEVATION);
 sunDirection.normalize();
 sun.position.copy(sunDirection).multiplyScalar(150).add(sun.target.position);
 sun.color.setHex(0xffffff);sun.intensity=SUN_INTENSITY;sun.castShadow=true;
 sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0002;
 sun.shadow.normalBias=.008;sun.shadow.radius=1;
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.needsUpdate=true;
 root.traverse(o=>{
  const u=o.material?.uniforms;
  if(u?.uMoon?.value===1&&u.uSun?.value?.isVector3)u.uSun.value.copy(sunDirection);
  if(o.name==='Erde am Mondhorizont'&&u?.sunDir?.value?.isVector3)u.sunDir.value.copy(sunDirection);
 });
 renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.needsUpdate=true;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 engine.scene.fog=null;
 // Black sky, reflected soil below. The tiny ambient floor prevents complete
 // loss of gameplay-critical samples in the deepest crater shadows.
 const bounce=new THREE.HemisphereLight(0x000000,0x777777,0);
 const floor=new THREE.AmbientLight(0xffffff,0);
 bounce.name='Mond · indirektes Regolithlicht';floor.name='Mond · minimale Schattenzeichnung';
 root.add(bounce,floor);
 const target=buildLunarPMREM(renderer,sunDirection);
 function isInside(p){
  if(level.lem&&level.lem.mode!=='ground')return true;
  const x=p.x,z=p.z;
  return Math.abs(x)<BASE.half&&z>=BASE.front&&z<=BASE.back ||
    Math.abs(x)<1.35&&z>=BASE.airlock&&z<=BASE.front ||
    x>=1.31&&x<3.07&&z>16.68&&z<19.32 ||
    !!level.departure?.contains(x,z);
 }
 let disposed=false;
 function update(p,dt){
  if(disposed)return;
  const inside=isInside(p),elapsed=Math.max(0,dt);
  bounce.intensity=THREE.MathUtils.damp(bounce.intensity,inside?0:.65,9,elapsed);
  floor.intensity=THREE.MathUtils.damp(floor.intensity,inside?0:.02,9,elapsed);
  renderer.toneMappingExposure=THREE.MathUtils.damp(renderer.toneMappingExposure,inside?old.exposure:EXPOSURE,9,elapsed);
 }
 function dispose(){
  if(disposed)return;disposed=true;
  bounce.removeFromParent();floor.removeFromParent();bounce.dispose?.();floor.dispose?.();
  renderer.toneMapping=old.tone;renderer.toneMappingExposure=old.exposure;
  renderer.shadowMap.type=old.shadowType;renderer.shadowMap.needsUpdate=true;
  sun.color.copy(oldSun.color);sun.intensity=oldSun.intensity;sunDirection.copy(oldSun.direction);
  Object.assign(sun.shadow,{bias:oldSun.bias,normalBias:oldSun.normalBias,radius:oldSun.radius});
  sun.position.copy(sunDirection).multiplyScalar(150).add(sun.target.position);
  sun.shadow.needsUpdate=true;target.dispose();
 }
 return {map:target.texture,bounce,floor,update,dispose};
}
