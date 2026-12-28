// Original Apollo LM GLB materials only. UVs, meshes, flags and inscriptions
// are never modified. Creases and panel details are generated in the browser.
import * as THREE from 'three';
const SIZE=1024;
function noise(x,y,seed){
 let h=Math.imul(x+seed,374761393)+Math.imul(y-seed,668265263);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
}
const mod=(i,n)=>((i%n)+n)%n;

// Seamless height field of irregular triangular facets; sharp changes of
// slope, not uniform noise, produce the characteristic folded foil highlights.
function facetField(out,grid,amplitude,seed){
 const n=SIZE,step=n/grid,point=(x,y)=>{
  const X=mod(x,grid),Y=mod(y,grid);
  return [(x+.48*(noise(X,Y,seed)-.5))*step,
   (y+.48*(noise(X,Y,seed+29)-.5))*step,
   amplitude*(2*noise(X,Y,seed+71)-1)];
 };
 function triangle(a,b,c){
  const ax=a[0],ay=a[1],bx=b[0]-ax,by=b[1]-ay,cx=c[0]-ax,cy=c[1]-ay;
  const inv=1/(bx*cy-by*cx),z1=b[2]-a[2],z2=c[2]-a[2];
  for(let y=Math.max(0,Math.floor(Math.min(ay,b[1],c[1])));y<Math.min(n,Math.ceil(Math.max(ay,b[1],c[1])));y++){
   for(let x=Math.max(0,Math.floor(Math.min(ax,b[0],c[0])));x<Math.min(n,Math.ceil(Math.max(ax,b[0],c[0])));x++){
    const dx=x+.5-ax,dy=y+.5-ay,u=(dx*cy-dy*cx)*inv,v=(bx*dy-by*dx)*inv;
    if(u>=0&&v>=0&&u+v<1)out[y*n+x]+=a[2]+u*z1+v*z2;
   }
  }
 }
 for(let y=-1;y<=grid;y++)for(let x=-1;x<=grid;x++){
  const a=point(x,y),b=point(x+1,y),c=point(x,y+1),d=point(x+1,y+1);
  if(noise(mod(x,grid),mod(y,grid),seed+127)>.5){triangle(a,b,d);triangle(a,d,c);}
  else{triangle(a,b,c);triangle(b,d,c);}
 }
}
function normalTexture(height,label,renderer){
 const n=SIZE,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(height[y*n+mod(x+1,n)]-height[y*n+mod(x-1,n)])*.5;
  const dy=(height[mod(y+1,n)*n+x]-height[mod(y-1,n)*n+x])*.5;
  const inv=1/Math.hypot(dx,dy,1),i=(y*n+x)*4;
  data[i]=Math.round(127.5*(1-dx*inv));
  data[i+1]=Math.round(127.5*(1-dy*inv));
  data[i+2]=Math.round(127.5*(1+inv));data[i+3]=255;
 }
 const map=new THREE.DataTexture(data,n,n,THREE.RGBAFormat,THREE.UnsignedByteType);
 map.name=label;map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;
 map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());map.needsUpdate=true;return map;
}
function makeMaps(renderer){
 const h=new Float32Array(SIZE*SIZE);
 facetField(h,9,31,67);facetField(h,27,3.1,117);facetField(h,75,.40,163);
 const foil=normalTexture(h,'LEM · scharfkantige Kapton-Falten 1024',renderer);
 const p=new Float32Array(h.length),pitch=SIZE/4;
 // Very fine seams, raised fastener heads and machining grain. No geometry
 // modification; the relief is visible exclusively in the reflected light.
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  const u=mod(x,pitch),v=mod(y,pitch),d=Math.min(u,pitch-u,v,pitch-v);
  const along=u<8||u>pitch-8?y:x;
  const da=Math.abs(mod(along+16,32)-16),db=Math.abs(d-7);
  const rivet=1.55*Math.exp(-(da*da+db*db)/2.3);
  const seam=-1.4*Math.exp(-d*d/2.6);
  p[y*SIZE+x]=seam+rivet+.08*(noise(x,y,212)-.5);
 }
 return {foil,panel:normalTexture(p,'LEM · Blechstösse und Nieten 1024',renderer)};
}
function physicalFrom(source){
 if(source.isMeshPhysicalMaterial)return source.clone();
 const m=new THREE.MeshPhysicalMaterial();
 THREE.MeshStandardMaterial.prototype.copy.call(m,source);
 m.defines={STANDARD:"",PHYSICAL:""};
 return m;
}
// The original meshes have inconsistent UV islands (and two are missing UVs).
// Triplanar shading samples the same normal map at a fixed physical scale in
// world space without touching those UVs. Only the original colour map uses UV.
function installDetail(m,{scale,mark=false}){
 m.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLemWorld; varying vec3 vLemWorldNormal;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvLemWorld=(modelMatrix*vec4(position,1.)).xyz;\nvLemWorldNormal=normalize(mat3(modelMatrix)*normal);');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLemWorld; varying vec3 vLemWorldNormal;');
  if(mark){
   // Mask ONLY the original ochre background in the flag/text colour maps.
   // Red, blue, white and black graphic texels remain as provided by NASA.
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 lemC=diffuseColor.rgb;
    float lemOchre=smoothstep(.075,.16,lemC.g)*(1.-smoothstep(.075,.17,lemC.b))
       *smoothstep(1.25,1.85,lemC.r/max(.001,lemC.g));
    diffuseColor.rgb=mix(lemC,vec3(.0056),lemOchre);`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.62,roughnessFactor,lemOchre);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=lemOchre;');
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   vec3 lemN=normal;
   vec3 lemW=pow(abs(normalize(vLemWorldNormal)),vec3(6.0));lemW/=max(dot(lemW,vec3(1.)),.00001);
   vec3 lemP=vLemWorld*${scale.toFixed(4)};
   vec2 lemX=lemP.zy,lemY=lemP.xz,lemZ=lemP.xy;
   vec3 nx=texture2D(normalMap,lemX).xyz*2.-1.;
   vec3 ny=texture2D(normalMap,lemY).xyz*2.-1.;
   vec3 nz=texture2D(normalMap,lemZ).xyz*2.-1.;
   vec2 lemStrength=normalScale${mark?'*mix(.045,1.,lemOchre)':''};
   nx.xy*=lemStrength;ny.xy*=lemStrength;nz.xy*=lemStrength;
   vec3 dx=getTangentFrame(-vViewPosition,lemN,lemX)*nx;
   vec3 dy=getTangentFrame(-vViewPosition,lemN,lemY)*ny;
   vec3 dz=getTangentFrame(-vViewPosition,lemN,lemZ)*nz;
   normal=normalize(dx*lemW.x+dy*lemW.y+dz*lemW.z);
  `);
  // A thin coat follows the same creases rather than looking like flat glass.
  shader.fragmentShader=shader.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\nclearcoatNormal=normal;\n#endif');
 };
 m.customProgramCacheKey=()=>`lem213-detail-${scale}-${mark}`;
}

export function createApolloLemMaterials(renderer,envMap){
 let maps=null,disposed=false;
 const originals=new Map(),generated=new Set(),cache=new Map();
 function forMaterial(source,mesh){
  if(!source?.isMeshStandardMaterial||generated.has(source))return source;
  // These are the exact identifiers from the supplied 12-material Apollo GLB.
  const name=source.name;
  let kind='hardware',tint=0;
  if(/^blinn1SG|^blinn9SG/.test(name))kind='gold';
  else if(/^blinn6SG/.test(name))kind='black';
  else if(/^blinn8SG|^blinn12SG/.test(name))kind='mark';
  else if(/^blinn3SG|^blinn7SG|^blinn2SG/.test(name)){
   // Original shell panels, not every tiny rod or fitting.
   const box=mesh.geometry.boundingBox??new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
   if(box&&box.max.y>2.5&&box.max.y-box.min.y>.34){kind='panel';tint=/^blinn2SG/.test(name)?0x606660:/^blinn7SG/.test(name)?0xa2aaa0:0x92988d;}
  }
  let byKind=cache.get(source);if(!byKind){byKind=new Map();cache.set(source,byKind);}
  const key=kind+':'+tint;
  if(byKind.has(key))return byKind.get(key);
  const m=physicalFrom(source);m.envMap=envMap;m.envMapIntensity=1.20;
  // Existing colour maps are retained by identity, including markings.
  m.emissiveIntensity=0;
  if(kind==='gold'){
   m.color.setHex(/^blinn9SG/.test(name)?0xd97b16:0xe88d1e);
   m.metalness=.98;m.roughness=.18;m.clearcoat=.8;m.clearcoatRoughness=.16;
   m.normalMap=maps.foil;m.normalScale.set(2.2,2.2);installDetail(m,{scale:.80});
  }else if(kind==='black'||kind==='mark'){
   if(kind==='black')m.color.setHex(0x111111);
   else m.color.setHex(0xffffff);
   m.metalness=.70;m.roughness=.25;m.clearcoat=kind==='mark'?0:.22;m.clearcoatRoughness=.24;
   m.normalMap=maps.foil;m.normalScale.set(.56,.56);installDetail(m,{scale:1.65,mark:kind==='mark'});
  }else if(kind==='panel'){
   m.color.setHex(tint);m.metalness=.65;m.roughness=.42;m.clearcoat=.04;
   m.normalMap=maps.panel;m.normalScale.set(.42,.42);installDetail(m,{scale:.54});
  }else{
   m.metalness=.50;m.roughness=.44;
   // Keep original colour, diffuse textures and all existing normal maps.
  }
  m.needsUpdate=true;byKind.set(key,m);generated.add(m);return m;
 }
 return {attach(root){
  if(!root||disposed)return;
  maps??=makeMaps(renderer);
  root.traverse(o=>{
   if(!o.isMesh||originals.has(o))return;
   const source=o.material,next=Array.isArray(source)?source.map(m=>forMaterial(m,o)):forMaterial(source,o);
   if(next===source)return;originals.set(o,source);o.material=next;
  });
 },dispose(){
  if(disposed)return;disposed=true;
  for(const [o,source] of originals)o.material=source;
  for(const m of generated)m.dispose();maps?.foil.dispose();maps?.panel.dispose();
  originals.clear();generated.clear();cache.clear();
 }};
}
