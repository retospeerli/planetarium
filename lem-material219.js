// Scope: only Apollo LEM meshes; original transforms, positions, UV decals and lighting untouched.
import * as THREE from 'three';
import { createLemSurfaceMaps } from './lem-textures219.js';
function physicalFrom(source){
 if(source.isMeshPhysicalMaterial)return source.clone();
 const m=new THREE.MeshPhysicalMaterial();THREE.MeshStandardMaterial.prototype.copy.call(m,source);
 m.defines={STANDARD:'',PHYSICAL:''};return m;
}
function component(source,mesh){
 const raw=mesh.name.toLowerCase(),n=raw.replace(/[^a-z0-9]/g,''),m=source.name;
 // Both original material slots span the same four telescoping legs.
 if(/^group31_(?:15|16)(?:_\d+)?$/.test(raw))return 'leg';
 if(/^group31_(?:19|20)(?:_\d+)?$/.test(raw))return 'pad';
 if(/^blinn1SG/.test(m)){
  const b=mesh.geometry.boundingBox??new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position),d=b.getSize(new THREE.Vector3());
  if(d.x>2.9&&d.x<3.2&&d.z>2.9&&d.z<3.2&&b.min.y>1&&b.max.y<2.5)return 'gold';
 }
 if(/^blinn(?:8|12)SG/.test(m))return 'mark';
 if(/^group31/.test(n)||/^polysurfa1$/.test(n)||/^pcylinder2002/.test(n)||/^pcylinde11/.test(n))return 'aluminium';
 if(/^(pcube2|pcube27|polysurfac002|pcylinde10|pcylinder9)(?:_\d+)?$/.test(raw))return 'panel';
 if(/^blinn6SG/.test(m))return 'black';
 if(/^blinn(?:1|9)SG/.test(m))return 'aluminium';
 return 'hardware';
}
const common=`
 varying vec3 vLemP;
 varying vec3 vLemN;
 vec2 lemPlanar(float scale){
  vec3 geom=abs(cross(dFdx(vLemP),dFdy(vLemP)));
  if(geom.y>=max(geom.x,geom.z))return vLemP.xz*scale;
  return (geom.x>geom.z?vLemP.zy:vLemP.xy)*scale;
 }
 mat3 lemFrame(vec3 eye,vec3 n,vec2 uv){
  vec3 q0=dFdx(eye),q1=dFdy(eye);
  vec2 st0=dFdx(uv),st1=dFdy(uv);
  vec3 t=cross(q1,n)*st0.x+cross(n,q0)*st1.x;
  vec3 b=cross(q1,n)*st0.y+cross(n,q0)*st1.y;
  float det=max(dot(t,t),dot(b,b));
  float k=det>1e-12?inversesqrt(det):0.;
  return mat3(t*k,b*k,n);
 }
`;
function installDetail(m,kind,maps){
 const mark=kind==='mark',leg=kind==='leg',pad=kind==='pad';
 const detail=maps[mark?'black':kind];
 m.normalMap=detail.normal;m.roughnessMap=detail.rough;
 if(!mark)m.map=detail.color;
 m.onBeforeCompile=s=>{
  if(mark)s.uniforms.lemDetailMap={value:detail.color};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLemP;varying vec3 vLemN;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvLemP=position;vLemN=normal;');
  const getUV=kind==='gold'?`
    vec3 g=abs(cross(dFdx(vLemP),dFdy(vLemP)));
    vec2 lemUV=g.y>max(g.x,g.z)?vLemP.xz*.8:vec2(atan(vLemP.z,vLemP.x)*.63661977,(vLemP.y-1.06665)/1.35679);
  `:leg?`
    float radial=max(abs(vLemP.x),abs(vLemP.z));
    float transverse=abs(vLemP.x)>abs(vLemP.z)?vLemP.z:vLemP.x;
    float axisRadius=2.905-(vLemP.y-.147)*.465;
    vec2 lemUV=vec2(atan(transverse,radial-axisRadius)/6.2831853+.5,(vLemP.y-.88)/1.16);
    float lemUpper=smoothstep(.865,.885,vLemP.y);
  `:pad?`
    vec2 lemUV=lemPlanar(2.5);
    float lemDust=smoothstep(.10,.86,normalize(vLemN).y)*(.48+.40*texture2D(roughnessMap,lemUV).g);
  `:`vec2 lemUV=lemPlanar(${kind==='panel'?'0.90':'1.7'});`;
  const albedo=mark?`
    #include <map_fragment>
    vec3 lemC=diffuseColor.rgb;
    float lemMask=smoothstep(.075,.16,lemC.g)*(1.-smoothstep(.075,.17,lemC.b))*smoothstep(1.25,1.85,lemC.r/max(.001,lemC.g));
    // Both white lettering and the flag's blue/red/white pixels are excluded.
    diffuseColor.rgb=mix(lemC,texture2D(lemDetailMap,lemUV).rgb,lemMask);
  `:leg?`
    vec3 lemWrapped=texture2D(map,lemUV).rgb;
    diffuseColor.rgb*=mix(vec3(.687,.723,.791),lemWrapped,lemUpper);
  `:pad?`
    diffuseColor.rgb*=mix(texture2D(map,lemUV).rgb,vec3(.36,.35,.33),lemDust);
  `:`diffuseColor.rgb*=texture2D(map,lemUV).rgb;`;
  const rough=mark?`roughnessFactor=mix(.62,roughness*texture2D(roughnessMap,lemUV).g*1.35,lemMask);`
    :leg?`roughnessFactor=mix(.15,roughness*texture2D(roughnessMap,lemUV).g*1.35,lemUpper);`
    :pad?`roughnessFactor=mix(roughness*texture2D(roughnessMap,lemUV).g*1.35,.83,lemDust);`
    :`roughnessFactor=roughness*texture2D(roughnessMap,lemUV).g*1.35;`;
  let metal=mark?'metalnessFactor*=lemMask;':leg?'metalnessFactor=mix(.95,.92,lemUpper);':pad?'metalnessFactor=mix(.78,.16,lemDust);':'';
  const normalMask=mark?'lemMask':leg?'lemUpper':pad?'(1.-.55*lemDust)':'1.';
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+common+(mark?'\nuniform sampler2D lemDetailMap;':''))
   .replace('#include <map_fragment>',getUV+albedo)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough)
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+metal)
   .replace('#include <normal_fragment_maps>',`
    vec3 lemN=texture2D(normalMap,lemUV).xyz*2.-1.;
    lemN.xy*=normalScale*${normalMask};
    normal=normalize(lemFrame(-vViewPosition,normal,lemUV)*lemN);
   `);
  // Multiple internal reflections in the thin layered dielectric film retain
  // a little of the existing regolith bounce in the dark fold valleys.
  // This is local reflected radiance, not a light or emissive scene effect.
  if(kind==='gold'||leg)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    reflectedLight.indirectDiffuse += diffuseColor.rgb*.048*${leg?'lemUpper':'1.'};
  `);
  // Follow the same micro-normal on the coating, rather than a flat clearcoat highlight.
  if(m.clearcoat>0)s.fragmentShader=s.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>\nclearcoatNormal=normalize(lemFrame(-vViewPosition,clearcoatNormal,lemUV)*vec3(lemN.xy*.65,lemN.z));');
 };
 m.customProgramCacheKey=()=> 'lem219-'+kind;
}
export function createApolloLemMaterials(renderer,envMap){
 let maps=null,disposed=false;const originals=new Map(),generated=new Set(),cache=new Map();
 function make(source,mesh){
  if(!source?.isMeshStandardMaterial||generated.has(source))return source;
  const kind=component(source,mesh);
  let variants=cache.get(source);if(!variants){variants=new Map();cache.set(source,variants);}
  if(variants.has(kind))return variants.get(kind);
  const m=physicalFrom(source);m.envMap=envMap;m.envMapIntensity=1.20;
  m.normalMap=null;m.bumpMap=null;m.roughnessMap=null;m.metalnessMap=null;
  m.clearcoatNormalMap=null;m.clearcoat=0;m.sheen=0;m.emissiveIntensity=0;
  m.userData.lem219Part=kind;
  if(kind==='gold'||kind==='leg'){
   m.color.setHex(0xffffff);m.metalness=.92;m.roughness=.25;
   // Gold on descent shell and upper legs; lower legs are chrome in shader.
   m.clearcoat=kind==='gold'?.65:.38;m.clearcoatRoughness=.36;
   m.sheen=.4;m.sheenColor.setHex(0xffd27d);m.sheenRoughness=.42;
   m.normalScale.set(.62,.62);installDetail(m,kind,maps);
  }else if(kind==='aluminium'){
   m.map=null;m.color.setHex(0x9aa0a8);m.metalness=.78;m.roughness=.36;
  }else if(kind==='pad'){
   m.color.setHex(0xffffff);m.metalness=.78;m.roughness=.36;
   m.normalScale.set(.35,.35);installDetail(m,kind,maps);
  }else if(kind==='panel'){
   m.color.setHex(0xffffff);m.metalness=.45;m.roughness=.52;
   m.normalScale.set(.73,.73);installDetail(m,kind,maps);
  }else if(kind==='black'||kind==='mark'){
   m.color.setHex(0xffffff);m.metalness=.65;m.roughness=.28;
   m.normalScale.set(.48,.48);installDetail(m,kind,maps);
  }else{m.metalness=.45;m.roughness=.52;}
  m.needsUpdate=true;variants.set(kind,m);generated.add(m);return m;
 }
 return {attach(root){
  if(!root||disposed)return;maps??=createLemSurfaceMaps(renderer);
  root.traverse(o=>{
   if(!o.isMesh||originals.has(o))return;const before=o.material;
   const after=Array.isArray(before)?before.map(m=>make(m,o)):make(before,o);
   if(after===before)return;originals.set(o,before);o.material=after;
  });
 },dispose(){if(disposed)return;disposed=true;for(const [o,s] of originals)o.material=s;
  for(const m of generated)m.dispose();if(maps)for(const set of Object.values(maps))for(const t of Object.values(set))t.dispose();originals.clear();generated.clear();cache.clear();
 }};
}
