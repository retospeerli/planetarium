// Moon only. All exterior PBR objects share the LEM's lower-hemisphere
// regolith radiance. No scene environment, ambient/hemisphere light or
// alteration of the terrain/shadow map. Per-mesh clones isolate cabin materials.
import {createLemGroundMap} from './lunar-lem-light.js?v=1.66';

export function createLunarExteriorReflection(world){
 const map=createLemGroundMap(world.sunDirection,world.sun.intensity);
 map.name='Mond · reflektiertes Regolithlicht (Aussenobjekte)';
 const originals=new Map(),clones=new Map(),generated=new Set();let disposed=false;
 function materialFor(m){
  if(!m?.isMeshStandardMaterial||generated.has(m))return m;
  let c=clones.get(m);
  if(!c){
   c=m.clone();c.envMap=map;c.envMapIntensity=1;
   // Preserve the original PBR inputs and the live status/indicator colours.
   c.color=m.color;c.emissive=m.emissive;
   c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;
   clones.set(m,c);generated.add(c);
  }
  return c;
 }
 function attach(root,{marked=false}={}){
  if(disposed||!root)return;
  root.traverse(o=>{
   if(!o.isMesh)return;
   let mark=true;
   if(marked){
    mark=o.userData.lunarExterior;
    for(let p=o.parent;!mark&&p;p=p.parent){if(p.userData.lunarExterior===true)mark=true;if(p===root)break;}
   }
   if(!mark)return;
   const old=o.material;
   const next=Array.isArray(old)?old.map((m,i)=>mark===true||mark.includes(i)?materialFor(m):m):mark===true?materialFor(old):old;
   if(Array.isArray(old)?next.every((m,i)=>m===old[i]):next===old)return;
   if(!originals.has(o))originals.set(o,old);
   o.material=next;
  });
 }
 function update(){
  if(disposed)return;
  // The few moving panel/airlock status LEDs change intensity in the original
  // materials. Keep those values live without cloning or recompiling per frame.
  for(const [m,c] of clones){
   c.emissiveIntensity=m.emissiveIntensity;c.opacity=m.opacity;c.visible=m.visible;
   c.roughness=m.roughness;c.metalness=m.metalness;
  }
 }
 function dispose(){
  if(disposed)return;disposed=true;
  for(const [o,m] of originals)o.material=m;
  generated.forEach(m=>m.dispose());map.dispose();originals.clear();clones.clear();generated.clear();
 }
 return {map,attach,update,dispose};
}
