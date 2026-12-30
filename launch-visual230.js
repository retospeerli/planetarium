// Visual-only extras for the existing 32-second rocket sequence.
import {THREE} from './engine.js?v=5.25';
import {makeHullMaps,physicalHull} from './launch-metal196.js?v=1.96';
import {makeProceduralPBR} from './procedural-pbr193.js';
import {installCinematicRenderer} from './launch-render196.js?v=1.96';
const clamp=THREE.MathUtils.clamp,smooth=THREE.MathUtils.smoothstep;
export function prepareRocketMaterials(variant){
 const maps=makeProceduralPBR('frost',{seed:193715,size:384,repeat:3}),metal=makeProceduralPBR('metal',{seed:193716,size:384,repeat:2});
 const hull=variant==="starship"?makeHullMaps():null,tiles=variant==="starship"?makeHullMaps(true):null;
 function apply(gltf){
  const root=gltf.scene;root.updateWorldMatrix(true,true);const all=new THREE.Box3().setFromObject(root),size=all.getSize(new THREE.Vector3());
  const changed=new Map();
  root.traverse(o=>{
   if(!o.isMesh||!o.geometry?.attributes?.uv)return;
   const worldBox=new THREE.Box3().setFromObject(o),d=worldBox.getSize(new THREE.Vector3());
   const name=(o.name+' '+(Array.isArray(o.material)?o.material.map(m=>m.name).join(' '):o.material?.name)).toLowerCase();
   const isTile=/heat.?shield|thermal|tile|tps/.test(name);
   const structural=/hull|body|shell|steel|tank|booster|super.?heavy|starship|fuselage|fairing/.test(name);
   if(variant==='starship'&&(isTile||structural)&&!/window|glass|nozzle|engine|flame|text|decal|launchpad|launch_pad|gantry/.test(name)){
    const convert=m=>{if(!m?.isMeshStandardMaterial)return m;const tile=isTile||/heat.?shield|tile|tps/.test(m.name.toLowerCase());if(!tile&&m.color.r<.12&&m.color.g<.12&&m.color.b<.12)return m;
      const key=m.uuid+(tile?'tile':'hull');if(!changed.has(key))changed.set(key,physicalHull(m,tile?tiles:hull,tile));return changed.get(key);};
    o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);return;
   }
   if(/launchpad|launch_pad|tower|pad|gantry|wing|orbiter|window|glass|tile|nozzle|engine|flame|text|decal/.test(name))return;
   const tank=/tank|cryogen|booster|super.?heavy|stage.?1|first.?stage|external/.test(name)||
    (variant!=='shuttle'&&d.y>size.y*.20&&d.y>Math.max(d.x,d.z)*1.8);
   if(!tank&&!/metal|steel|pipe|aluminum|aluminium/.test(name))return;
   const convert=m=>{
    if(!m?.isMeshStandardMaterial)return m;
    const key=m.uuid+(tank?'frost':'metal');if(changed.has(key))return changed.get(key);
    const n=m.clone(),p=tank?maps:metal;
    // Original albedo, paint and decals are never replaced. Frost is a
    // restrained micro-surface treatment, not damage or a white overlay.
    if(!n.normalMap){n.normalMap=p.normalMap;n.normalScale.set(.16,.16);}
    if(!n.roughnessMap){n.roughnessMap=p.roughnessMap;n.roughness=tank?Math.max(.60,n.roughness):Math.max(.36,n.roughness);}
    n.needsUpdate=true;changed.set(key,n);return n;
   };
   o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);
  });
 }
 return {apply,dispose(){maps.dispose();metal.dispose();hull?.dispose();tiles?.dispose();}};
}
export function installLaunchVisuals(engine,root,{modern,mountY,variant,landscape}){
 const scene=engine.scene,camera=engine.camera,renderer=engine.renderer,originalFog=scene.fog,originalBG=scene.background;
 const shadowType=renderer.shadowMap.type;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const hdr=installCinematicRenderer(engine,{threshold:1.15,strength:.35,radius:.38,exposure:1.1});
 const nozzle=new THREE.Vector3(),projected=new THREE.Vector3(),heatCenter=new THREE.Vector2(),heatRadius=new THREE.Vector2();
 const dawn=new THREE.Color(0xb8cddd),night=new THREE.Color(0x04060c),sky=new THREE.Color();
 let reflector=null,disposed=false,active=false,frame=0;
 const waterGeo=new THREE.PlaneGeometry(variant==='starship'?28:23,variant==='starship'?24:18);
 const wetMat=new THREE.MeshStandardMaterial({color:0x4d565c,metalness:.73,roughness:.21,transparent:true,opacity:.80,depthWrite:false});
 const wet=new THREE.Mesh(waterGeo,wetMat);wet.name='Sound-Suppression · nasse Betonfläche';wet.rotation.x=-Math.PI/2;wet.position.set(0,.018,0);wet.visible=false;wet.raycast=()=>{};root.add(wet);
 if(modern){import('three/addons/objects/Reflector.js').then(({Reflector})=>{
  if(disposed)return;
  reflector=new Reflector(waterGeo.clone(),{textureWidth:512,textureHeight:384,color:0x62696f,clipBias:.003,multisample:0});
  reflector.name='Sound-Suppression · Echtzeitreflexion';reflector.rotation.x=-Math.PI/2;reflector.position.copy(wet.position);reflector.visible=active;reflector.raycast=()=>{};root.add(reflector);wet.visible=false;
  // Reflection is only active in the ignition part and is refreshed every
  // second frame to avoid a second full-size world render at 60 fps.
  const original=reflector.onBeforeRender;reflector.onBeforeRender=function(...args){if(args[2]===camera&&(frame++%2)===0)original.apply(this,args);};
 }).catch(e=>console.warn('Wasserreflexion: PBR-Ersatz aktiv.',e));}
 function update(t,state,plume){
  const a=smooth(state.height,38,390);
  sky.copy(dawn).lerp(night,a);if(scene.fog?.isFogExp2){scene.fog.color.copy(sky);scene.fog.density=THREE.MathUtils.lerp(.00078,.000022,a);}
  landscape?.setAscent?.(a);if(landscape?.horizon)sky.copy(landscape.horizon);if(scene.background?.isColor)scene.background.copy(sky);plume?.setAtmosphere(sky,scene.fog?.density??.00078);
  active=state.fire&&state.height<74;if(reflector)reflector.visible=active;wet.visible=active&&!reflector;
  hdr.setStrength(state.fire?.75:.35);
  if(state.fire&&plume){camera.updateMatrixWorld(true);nozzle.copy(plume.glow.position);nozzle.y-=5;
   projected.copy(nozzle).project(camera);const dist=Math.max(15,camera.position.distanceTo(nozzle)),r=THREE.MathUtils.clamp(15/dist,.018,.27);
   hdr.setHeat(heatCenter.set(.5+projected.x*.5,.5+projected.y*.5),heatRadius.set(r,r*1.45),state.thrust*(1-a),t);
  }else hdr.setHeat(heatCenter.set(0,0),heatRadius.set(1,1),0,t);
  // Small angular vibration only within the existing cinematic camera pose;
  // fresh lookAt each frame prevents accumulated shake or position drift.
  if(state.fire){const distance=camera.position.distanceTo(plume.glow.position),decay=clamp(160/(distance+70),0,1),amp=.0045*state.thrust*decay*(1-smooth(state.height,50,400));
   camera.rotateX(Math.sin(t*38.2)*amp+Math.sin(t*21.9)*amp*.4);camera.rotateZ(Math.sin(t*31.1)*amp*.42);}
 }
 return {hdr,update,dispose(){if(disposed)return;disposed=true;hdr.dispose();renderer.shadowMap.type=shadowType;reflector?.getRenderTarget()?.dispose();reflector?.geometry.dispose();reflector?.material.dispose();reflector?.removeFromParent();waterGeo.dispose();wetMat.dispose();wet.removeFromParent();}};
}
