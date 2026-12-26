import * as THREE from 'three';
// One shared world-scale weathering mask: peeling paint, scoring, dust wear.
// Exposed alloy is silver, never orange oxide. Original GLB maps are retained.
export function createExteriorFinish(){
 const mask=new THREE.TextureLoader().load('./assets/surface/mars-painted-steel161.webp');
 mask.wrapS=mask.wrapT=THREE.RepeatWrapping;mask.colorSpace=THREE.NoColorSpace;mask.anisotropy=4;
 const cache=new WeakMap(),materials=new Set();
 function material(source,mode='auto'){
  if(!source)return source;if(Array.isArray(source))return source.map(m=>material(m,mode));
  if(source.userData.marsExterior161)return source;
  const c=source.color,white=c&&Math.min(c.r,c.g,c.b)>.26&&Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b)<.16;
  const paint=(mode==='paint'||mode==='selective'&&(white||source.map)||mode==='auto'&&white)&&source.isMeshStandardMaterial&&!source.transparent&&!source.transmission&&!(source.emissiveIntensity>0&&source.emissive?.getHex()!==0);
  // Keep mutable solar dust, lamps and existing atmospheric materials alive.
  if(!paint&&source.fog!==false)return source;
  let variants=cache.get(source);if(!variants){variants=new Map();cache.set(source,variants);}
  if(variants.has(mode))return variants.get(mode);
  const m=source.clone();variants.set(mode,m);materials.add(m);m.fog=true;m.userData.marsExterior161=true;
  if(paint){
   const prior=source.onBeforeCompile;m.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);shader.uniforms.marsWearMap={value:mask};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMarsMetalPos;')
     .replace('#include <project_vertex>',`#include <project_vertex>
      vec4 marsP=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      marsP=instanceMatrix*marsP;
      #endif
      vMarsMetalPos=(modelMatrix*marsP).xyz;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D marsWearMap; varying vec3 vMarsMetalPos;')
      .replace('#include <map_fragment>',`#include <map_fragment>
       vec3 mn=abs(normalize(cross(dFdx(vMarsMetalPos),dFdy(vMarsMetalPos))));mn=pow(mn,vec3(8.));mn/=max(.0001,mn.x+mn.y+mn.z);
       vec3 mp=vMarsMetalPos*.92;
       vec3 mw=texture2D(marsWearMap,mp.zy).rgb*mn.x+texture2D(marsWearMap,mp.xz).rgb*mn.y+texture2D(marsWearMap,mp.xy).rgb*mn.z;
       float wear=clamp(smoothstep(.38,.75,mw.r)+.57*smoothstep(.34,.77,mw.g),0.,1.);
       ${mode==='selective'?'float mx=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),mi=min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b);wear*=smoothstep(.23,.50,mi)*(1.-smoothstep(.11,.24,mx-mi));':''}
       diffuseColor.rgb=mix(diffuseColor.rgb*(.89+.18*mw.b),vec3(.45,.47,.49),wear*.97);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(roughnessFactor+.12*mw.b,.48,wear),.25,1.);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.82,wear);');
   };m.customProgramCacheKey=()=>source.customProgramCacheKey()+'|mars-wear161-'+mode;
  }
  return m;
 }
 function group(root,mode='auto'){root?.traverse(o=>{if(o.isMesh||o.isLine||o.isPoints)o.material=material(o.material,mode);});}
 return {material,group,dispose(){mask.dispose();materials.forEach(m=>m.dispose());}};
}
