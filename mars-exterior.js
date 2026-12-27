import * as THREE from 'three';
// One shared world-scale weathering mask: peeling paint, scoring, dust wear.
// Exposed alloy is silver, never orange oxide. Original GLB maps are retained.
export function createExteriorFinish(){
 const mask=new THREE.TextureLoader().load('./assets/surface/mars-wear167.webp');
 mask.wrapS=mask.wrapT=THREE.RepeatWrapping;mask.colorSpace=THREE.NoColorSpace;mask.anisotropy=4;
 const cache=new WeakMap(),materials=new Set();
 function material(source,mode='auto'){
  if(!source)return source;if(Array.isArray(source))return source.map(m=>material(m,mode));
  if(source.userData.marsExterior167)return source;
  const c=source.color,white=c&&Math.min(c.r,c.g,c.b)>.26&&Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b)<.16;
  const paint=(mode==='paint'||mode==='mark'||mode==='selective'&&(white||source.map)||mode==='auto'&&white)&&source.isMeshStandardMaterial&&!source.transparent&&!source.transmission&&!(source.emissiveIntensity>0&&source.emissive?.getHex()!==0);
  // Keep mutable solar dust, lamps and existing atmospheric materials alive.
  if(!paint&&source.fog!==false)return source;
  let variants=cache.get(source);if(!variants){variants=new Map();cache.set(source,variants);}
  if(variants.has(mode))return variants.get(mode);
  const m=source.clone();variants.set(mode,m);materials.add(m);m.fog=true;m.userData.marsExterior167=true;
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
       vec3 mp=vMarsMetalPos*.104+vec3(sin(vMarsMetalPos.z*.11),sin(vMarsMetalPos.x*.14),sin(vMarsMetalPos.y*.19+vMarsMetalPos.x*.07))*.18;
       vec3 mw=texture2D(marsWearMap,mp.zy).rgb*mn.x+texture2D(marsWearMap,mp.xz).rgb*mn.y+texture2D(marsWearMap,mp.xy).rgb*mn.z;
       float wear=clamp(smoothstep(.31,.63,mw.r)+.27*smoothstep(.54,.86,mw.g),0.,1.);
       float dust=smoothstep(.32,.78,mw.b)*.83;
       float chalk=smoothstep(.52,.85,mw.g)*(1.-wear)*.62;
       ${mode==='selective'?'float mx=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),mi=min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b);wear*=smoothstep(.23,.50,mi)*(1.-smoothstep(.11,.24,mx-mi));':''}
       ${mode==='mark'?'float ink=1.-smoothstep(.08,.22,min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b));wear*=1.-.75*ink;dust*=1.-.52*ink;chalk*=1.-.70*ink;':''}
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.65,.60),chalk);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.44,.46),wear*.94);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.29,.19)*(1.15+.20*mw.b),dust);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(mix(roughnessFactor,.49,wear),.94,dust),.25,1.);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(mix(metalnessFactor,.82,wear),.02,dust);');
   };m.customProgramCacheKey=()=>source.customProgramCacheKey()+'|mars-wear167-'+mode;
  }
  return m;
 }
 function group(root,mode='auto'){
  function visit(o,inheritedMode){const current=o.userData.noMarsWeathering?'clean':inheritedMode;if(o.isMesh||o.isLine||o.isPoints)o.material=material(o.material,current);o.children.forEach(child=>visit(child,current));}
  if(root)visit(root,mode);
 }
 return {material,group,dispose(){mask.dispose();materials.forEach(m=>m.dispose());}};
}
