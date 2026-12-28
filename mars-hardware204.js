import * as THREE from 'three';
// Dedicated wear for the exposed radio telescope and lander. Original GLB
// colour maps, UVs, normal maps, markings and mechanical geometry are kept.
export function createMarsHardwareFinish(){
 const variants=new WeakMap(),owned=new Set();
 const noise=`
 varying vec3 vMHPos;
 float mhHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float mhNoise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(mhHash(i),mhHash(i+vec3(1,0,0)),f.x),mix(mhHash(i+vec3(0,1,0)),mhHash(i+vec3(1,1,0)),f.x),f.y),
   mix(mix(mhHash(i+vec3(0,0,1)),mhHash(i+vec3(1,0,1)),f.x),mix(mhHash(i+vec3(0,1,1)),mhHash(i+vec3(1,1,1)),f.x),f.y),f.z);
 }
 float mhFbm(vec3 p){return .55*mhNoise(p)+.28*mhNoise(p*2.07+10.1)+.12*mhNoise(p*4.19+23.4)+.05*mhNoise(p*8.13);}
 `;
 function material(source){
  if(!source)return source;
  if(Array.isArray(source))return source.map(material);
  if(source.userData.marsHardware204||source.transparent||source.transmission>.02||source.emissive?.getHex()>0&&source.emissiveIntensity>.2)return source;
  if(variants.has(source))return variants.get(source);
  let m;
  if(source.isMeshStandardMaterial)m=source.clone();
  else if(source.isMeshBasicMaterial||source.isMeshLambertMaterial||source.isMeshPhongMaterial){
   m=new THREE.MeshStandardMaterial({color:source.color,map:source.map,side:source.side,alphaMap:source.alphaMap,alphaTest:source.alphaTest,vertexColors:source.vertexColors,roughness:.68,metalness:.24,normalMap:source.normalMap??null});
  }else return source;
  m.name=source.name;m.userData={...source.userData};
  variants.set(source,m);owned.add(m);m.fog=true;
  // Mark as already exterior-finished so a generic pass cannot replace it.
  m.userData.marsHardware204=true;m.userData.marsExterior167=true;
  const prior=source.isMeshStandardMaterial?source.onBeforeCompile:()=>{};
  m.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer);
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMHPos;')
   .replace('#include <project_vertex>',`#include <project_vertex>
    vec3 mhScale=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
    vMHPos=transformed*mhScale;`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+noise)
   .replace('#include <map_fragment>',`#include <map_fragment>
    vec3 hp=vMHPos;
    float mhPatch=mhFbm(hp*.67+14.2);
    float grains=mhNoise(hp*105.);
    float streak=mhFbm(hp*vec3(3.5,.30,3.5)+vec3(mhPatch*1.4,0.,2.));
    float micro=mhNoise(hp*vec3(23.,130.,23.));
    float chipped=smoothstep(.55,.73,mhFbm(hp*6.4+mhPatch*2.))*smoothstep(.34,.63,mhPatch);
    float abrasion=smoothstep(.71,.88,micro)*smoothstep(.54,.77,streak);
    float dust=clamp(.07+.83*smoothstep(.34,.66,mhPatch)+.24*smoothstep(.43,.75,streak),0.,.88);
    dust*=.82+.18*grains;
    // Dust settles in irregular islands and streaks; never flatten the
    // manufacturer's existing colour or printed surface detail.
    float luminance=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    float wear=clamp(chipped*.83+abrasion*.22,0.,.75);
    vec3 metal=mix(vec3(.23,.25,.26),vec3(.53,.55,.55),clamp(luminance+.22,0.,1.));
    vec3 regolith=mix(vec3(.105,.039,.018),vec3(.44,.24,.12),clamp(grains*.33+mhPatch*.66,0.,1.));
    vec3 aged=mix(diffuseColor.rgb,metal,wear);
    diffuseColor.rgb=mix(aged,regolith,dust*.86);
    diffuseColor.rgb*=.92+.16*grains;
    float mhRelief=(grains-.5)*dust*.0013+chipped*.0019+abrasion*.0007;`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(mix(roughnessFactor,.43,wear),.91,dust),.24,1.);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=clamp(mix(mix(metalnessFactor,.83,wear),.025,dust),0.,1.);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 mhDx=dFdx(-vViewPosition),mhDy=dFdy(-vViewPosition);
    vec3 mhR1=cross(mhDy,normal),mhR2=cross(normal,mhDx);
    float mhDet=dot(mhDx,mhR1);
    if(abs(mhDet)>1.e-9){
     vec3 mhGradient=sign(mhDet)*(dFdx(mhRelief)*mhR1+dFdy(mhRelief)*mhR2);
     normal=normalize(abs(mhDet)*normal-mhGradient);
    }`);
  };
  m.customProgramCacheKey=()=>source.customProgramCacheKey()+'|mars-hardware204';
  return m;
 }
 return {group(root){root?.traverse(o=>{if(o.isMesh)o.material=material(o.material);});},dispose(){for(const m of owned)m.dispose();owned.clear();}};
}
