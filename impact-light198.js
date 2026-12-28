import {THREE} from './engine.js?v=5.25';
// Level 5 exclusively: dark gallery for the experiment, restore the exact
// original lighting after the simulation and on every level exit.
export function installImpactModes(engine,root,worlds,mini){
 const scene=engine.scene,baseFog=scene.fog,baseBG=scene.background,baseEnv=scene.environmentIntensity;
 const fog=new THREE.FogExp2(0x655247,.035);
 const sun=new THREE.DirectionalLight(0xfffaf1,3.1);sun.name='Mond · hartes Sonnenlicht';
 sun.position.copy(worlds[1].root.position).add(new THREE.Vector3(-5.5,6.2,13.5));sun.target.position.copy(worlds[1].root.position);
 root.add(sun,sun.target);sun.visible=true;sun.intensity=.001;sun.castShadow=false;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
 Object.assign(sun.shadow.camera,{left:-7.6,right:7.6,top:7.6,bottom:-7.6,near:.1,far:40});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.0016;sun.shadow.bias=-.00006;sun.shadow.radius=1;
 const bounce=new THREE.HemisphereLight(0xddd8cd,0x77736c,.12);bounce.visible=false;root.add(bounce);
 let mode=null,saved=null,manualDark=false,lastLunarVersion=-1;
 const worldMaterials=new Set();for(const w of worlds)w.root.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)worldMaterials.add(m);});
 function lunarExposure(v){for(const m of worldMaterials)if(m.userData.lunarExposure195)m.userData.lunarExposure195.value=v;}
 function restore(){
  lunarExposure(1);
  if(saved){for(const [o,v] of saved.visibility)o.visible=v;for(const [o,intensity] of saved.lights)o.intensity=intensity;
   for(const [m,b] of saved.materials){if(b.color)m.color.copy(b.color);if(b.emissive!==undefined)m.emissiveIntensity=b.emissive;}
   saved=null;
  }
  sun.visible=true;sun.intensity=.001;sun.shadow.needsUpdate=true;bounce.visible=false;worlds[1].horizon.group.visible=false;scene.background=baseBG;scene.fog=baseFog;scene.environmentIntensity=baseEnv;
 }
 function dimMaterial(o,factor,basicFactor){
  if(!o.isMesh)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m||worldMaterials.has(m)||saved.materials.has(m))continue;
   const b={color:m.color?.clone(),emissive:m.emissiveIntensity};saved.materials.set(m,b);
   if(m.color)m.color.multiplyScalar(m.isMeshBasicMaterial?basicFactor:factor);
   if(b.emissive!==undefined)m.emissiveIntensity*=.08;
  }
 }
 function focus(next){
  const moon=next.includes('moon'),isMini=next.startsWith('mini');
  saved={visibility:new Map(),lights:new Map(),materials:new Map()};
  const hide=o=>{if(!saved.visibility.has(o))saved.visibility.set(o,o.visible);o.visible=false;};
  // Preserve scene groups, interaction meshes, colliders and all input.
  // In the established walkable lunar miniature only, the room is hidden.
  const selected=moon?worlds[1]:worlds[0],other=moon?worlds[0]:worlds[1];
  for(const child of root.children){
   if(child===sun||child===sun.target||child===bounce||child===selected.root||child===selected.c)continue;
   if(moon&&isMini){hide(child);continue;}
   child.traverse(o=>{
    if(o.isLight){const key=o.userData.impactField;if(!key||key!==(moon?'moon':'earth')||moon)hide(o);}
    else dimMaterial(o,moon?.095:.73,.20);
   });
  }
  // Field lights are direct children of root. Keep the daylight key on the
  // Earth simulation, including when the player is in miniature mode.
  for(const l of [engine.ambientLight,engine.mainLight,engine.fillLight]){saved.lights.set(l,l.intensity);l.intensity=0;}
  // The inactive world must not contribute its own post-impact glow.
  other.root.traverse(o=>{if(o.isLight)hide(o);});
  scene.environmentIntensity=moon?0:.10;
  if(moon){sun.visible=bounce.visible=true;sun.intensity=3.1;sun.shadow.needsUpdate=true;worlds[1].horizon.group.visible=isMini;scene.background=new THREE.Color(0x000000);scene.fog=null;}
  else {scene.fog=fog;lunarExposure(.12);}
 }
 function update(){
  const active=mini.active;if(worlds.some(w=>w.busy))manualDark=false;
  const next=active===worlds[1]?'mini-moon':active===worlds[0]?'mini-earth':worlds[0].busy&&worlds[0].phase!=='countdown'?'earth':worlds[1].busy&&worlds[1].phase!=='countdown'?'moon':manualDark?'earth':null;
  if(next!==mode){restore();mode=next;if(mode)focus(mode);}
  const lunarVersion=worlds[1].ground.geometry.attributes.position.version;if(lunarVersion!==lastLunarVersion){lastLunarVersion=lunarVersion;sun.shadow.needsUpdate=true;}
  if(mode?.includes('earth')){fog.density=mode==='mini-earth'?.015+worlds[0].dustDensity*.17:.005+worlds[0].dustDensity*.021;fog.color.set(worlds[0].phase==='weather'?0x706765:0x655247);}
  // Models can finish loading during an experiment. Dim them as well without
  // changing their load queue, material assignments or interactive targets.
  if(saved&&mode!=='mini-moon')for(const child of root.children){if(child===sun||child===sun.target||child===bounce||child===(mode.includes('moon')?worlds[1].root:worlds[0].root)||child===(mode.includes('moon')?worlds[1].c:worlds[0].c))continue;child.traverse(o=>dimMaterial(o,mode.includes('moon')?.095:.73,.20));}
 }
 return {update,toggleRoomLight(){if(worlds.some(w=>w.busy)||mini.active){engine.showInteractionNotice('Während des Versuchs bleibt das Labor abgedunkelt.');return;}manualDark=!manualDark;update();},get mode(){return mode;},dispose(){restore();sun.shadow.map?.dispose();sun.removeFromParent();sun.target.removeFromParent();bounce.removeFromParent();}};
}
