// Level 4 only: keep the real solar shadow map available through windows
// without letting the pressurised cabin's fill light brighten the Moon.
import {THREE as T} from './engine.js?v=5.25';
import {BASE} from './habitat-base232.js?v=2.37';
import {LAUNCH} from './lunar-expedition.js?v=1.26';

export const WINDOW_SHADOW_IRRADIANCE=1.1;
// The fallback is used only for shared/moving materials and double-sided
// pressure hulls. The terrain and the static cabin racks have fixed domains.
const F=BASE.floor,U=F+LAUNCH.riser*LAUNCH.steps,TOP=U+2.68;
const positionDomain=`
 vec3 l4p = cameraPosition + (-vViewPosition)*mat3(viewMatrix);
 l4p += (normal*mat3(viewMatrix))*.025;
 float l4bay=clamp(floor((l4p.x+9.45)/6.30),0.,2.)*6.30-6.30;
 float l4roof=${(F+2.45).toFixed(4)}+1.40*sqrt(max(0.,1.-pow((l4p.x-l4bay)/3.15,2.)));
 bool l4cabin=abs(l4p.x)<${BASE.half} && l4p.z>${BASE.front}.0 && l4p.z<${BASE.back}.0 && l4p.y>${(F-.025).toFixed(4)} && l4p.y<l4roof-.025;
 bool l4air=abs(l4p.x)<1.31 && l4p.z>${BASE.airlock}.0 && l4p.z<${BASE.front}.0 && l4p.y>${(F-.025).toFixed(4)} && l4p.y<${(F+2.45).toFixed(4)};
 bool l4suit=l4p.x>=1.31 && l4p.x<3.07 && l4p.z>16.68 && l4p.z<19.32 && l4p.y>${(F-.025).toFixed(4)} && l4p.y<${(F+2.45).toFixed(4)};
 bool l4stairs=abs(l4p.x)<${LAUNCH.halfWidth} && l4p.z>=34. && l4p.z<${LAUNCH.centerZ+LAUNCH.halfWidth} && l4p.y>${(F-.025).toFixed(4)} && l4p.y<${TOP.toFixed(4)};
 bool l4gallery=l4p.x>=0. && l4p.x<${LAUNCH.boardingEnd} && abs(l4p.z-${LAUNCH.centerZ})<${LAUNCH.halfWidth} && l4p.y>${(U-.025).toFixed(4)} && l4p.y<${TOP.toFixed(4)};
 bool l4Outside=!(l4cabin||l4air||l4suit||l4stairs||l4gallery);
`;

export function maskLunarLightChunk(source,mode){
 const tag=mode==='outside'?'bool l4Outside=true;':mode==='inside'?'bool l4Outside=false;':positionDomain;
 return source.replace('vec3 geometryPosition =',tag+'\nvec3 geometryPosition =')
  // Three r170 sorts the only shadow-casting directional light (Sun) first.
  // Suppress the unwanted light BEFORE the shadow sample and BRDF work.
  .replace('getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );
   if ((UNROLLED_LOOP_INDEX == 0) != l4Outside) { directLight.color=vec3(0.);directLight.visible=false; }`)
  // Skip the BRDF when a light was excluded. The custom regolith already
  // applies this same guard, so leave its guarded calls unchanged.
  .replace(/^(\s*)(RE_Direct\( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight \);)/gm,
   '$1if(directLight.visible && any(greaterThan(directLight.color,vec3(0.)))) $2')
  // The only outdoor hemisphere is lunar bounce: its sky colour is exactly
  // black. The cabin hemisphere remains nonzero in all three ECLSS modes.
  .replace('irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );',`
   if ((dot(hemisphereLights[ i ].skyColor,hemisphereLights[ i ].skyColor)<1e-8)==l4Outside)
    irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );`)
  .replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );',
   'vec3 irradiance = l4Outside ? getAmbientLightIrradiance(ambientLightColor+vec3(l4WindowFill)) : vec3(0.);');
}
export function createMoonLightDomains(level,zones){
 const windowFill={value:0},records=new Map(),modes=new Map(),movable=new Set((level.science??[]).map(e=>e.pivot));
 const outsideRoots=new Set([zones.exteriorLandmarkGroup,zones.exteriorClutterGroup,...(level.transfers??[]).map(t=>t.root)].filter(Boolean));
 const insideRoots=new Set([zones.interiorGroup,zones.airlockGroup,zones.corridorGroup].filter(Boolean));
 const eligible=m=>m?.isMeshStandardMaterial||m?.isMeshPhongMaterial||m?.isMeshLambertMaterial;
 function domain(o,i){
  let shell=false;
  for(let n=o;n;n=n.parent){
   if(movable.has(n))return 'auto';
   if(outsideRoots.has(n))return 'outside';
   if(insideRoots.has(n))return 'inside';
   const mark=n.userData.lunarExterior;
   if(mark===true||Array.isArray(mark)&&mark.includes(i)||n.userData.hullShadow)shell=true;
   if(n===level.base.root||n===level.departure.root)return shell?'auto':'inside';
  }
  // Outdoor equipment, moving experiment props and objects crossing a hatch
  // use their actual fragment position. No model or task is reparented.
  return 'auto';
 }
 function undo(m,record){
  m.onBeforeCompile=record.compile;m.customProgramCacheKey=record.key;m.needsUpdate=true;
 }
 function patch(m,mode){
  const prior=records.get(m);if(prior?.mode===mode)return;
  if(prior)undo(m,prior);
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey,cacheKey=key.call(m);
  records.set(m,{mode,compile,key});
  m.onBeforeCompile=function(shader,renderer){
   compile.call(this,shader,renderer);
   shader.uniforms.l4WindowFill=windowFill;
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float l4WindowFill;');
   // The regolith's custom shader already expands this chunk. Preserve its
   // normal/parallax and rough diffuse code; patch either form, never both.
   if(shader.fragmentShader.includes('#include <lights_fragment_begin>')){
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',maskLunarLightChunk(T.ShaderChunk.lights_fragment_begin,mode));
   }else shader.fragmentShader=maskLunarLightChunk(shader.fragmentShader,mode);
  };
  m.customProgramCacheKey=()=>cacheKey+'|lunar-light-domain-240|'+mode;
  m.needsUpdate=true;
 }
 return {
  sync(){
   modes.clear();
   level.world.root.traverse(o=>{
    if(!o.isMesh)return;
    const list=Array.isArray(o.material)?o.material:[o.material];
    for(let i=0;i<list.length;i++){
     const m=list[i];if(!eligible(m))continue;
     const d=domain(o,i),old=modes.get(m);
     modes.set(m,old&&old!==d?'auto':d);
    }
   });
   // Video and lab roots are already reparented into the cabin zone.
   for(const [m,mode] of modes)patch(m,mode);
  },
  setZone(zone){windowFill.value=zone==='inside'||zone==='departure'?WINDOW_SHADOW_IRRADIANCE:0;},
  dispose(){for(const [m,record] of records)undo(m,record);records.clear();modes.clear();}
 };
}
