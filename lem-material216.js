// Apollo GLB only: seamless procedural height -> tangent-space normals.
// Original mesh geometry, UVs, diffuse graphic maps, and lighting are retained.
import * as THREE from 'three';
const SIZE=1024;
const wrap=(i,n)=>((i%n)+n)%n;
function hash(x,y,seed){
 let h=Math.imul(x+seed,374761393)+Math.imul(y-seed,668265263);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
}
function makeFoilHeight(){
 const n=SIZE,h=new Float32Array(n*n),prev=new Float32Array(n*n);prev.fill(1);
 let amplitude=1,sum=0;
 // Eight periodic, smoothly interpolated ridged multifractal octaves.
 // All wavelengths are small: 40 through 160 lattice cells per tile.
 for(let octave=0;octave<8;octave++){
  const f=Math.round(40*Math.pow(4,octave/7)),grid=new Float32Array(f*f);
  for(let y=0;y<f;y++)for(let x=0;x<f;x++)grid[y*f+x]=hash(x,y,1969+octave*271);
  const lo=new Uint16Array(n),hi=new Uint16Array(n),t=new Float32Array(n);
  for(let i=0;i<n;i++){const p=i*f/n,j=Math.floor(p),u=p-j;lo[i]=j;hi[i]=(j+1)%f;t[i]=u*u*u*(u*(u*6-15)+10);}
  for(let y=0;y<n;y++){
   const a=lo[y]*f,b=hi[y]*f,ty=t[y];
   for(let x=0;x<n;x++){
    const i=y*n+x,tx=t[x],l=lo[x],r=hi[x];
    const q0=grid[a+l]+(grid[a+r]-grid[a+l])*tx,q1=grid[b+l]+(grid[b+r]-grid[b+l])*tx;
    let ridge=1-Math.abs(2*(q0+(q1-q0)*ty)-1);ridge*=ridge;
    const weighted=ridge*(.40+.60*prev[i]);h[i]+=amplitude*weighted;prev[i]=Math.min(1,1.65*ridge);
   }
  }
  sum+=amplitude;amplitude*=.76;
 }
 for(let i=0;i<h.length;i++)h[i]/=sum;
 return h;
}
function makePanelHeight(){
 const n=SIZE,p=new Float32Array(n*n),pitch=n/4;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=wrap(x,pitch),v=wrap(y,pitch),du=Math.min(u,pitch-u),dv=Math.min(v,pitch-v),d=Math.min(du,dv);
  const along=du<dv?y:x,da=Math.abs(wrap(along+16,32)-16),db=d-6;
  // Narrow recessed seam and raised rivets, not broad grooves.
  p[y*n+x]=-.09*Math.exp(-d*d/2.9)+.12*Math.exp(-(da*da+db*db)/3.4)+.005*(hash(x,y,212)-.5);
 }
 return p;
}
function normalTexture(height,label,renderer,strength,repeat){
 const n=SIZE,canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(n,n),rgb=im.data;
 // Exact central height gradient, with wrapped boundary samples.
 for(let y=0;y<n;y++){
  const u=wrap(y-1,n)*n,d=wrap(y+1,n)*n,row=y*n;
  for(let x=0;x<n;x++){
   const dx=(height[row+wrap(x-1,n)]-height[row+wrap(x+1,n)])*strength,
         dy=(height[u+x]-height[d+x])*strength,inv=1/Math.hypot(dx,dy,1),i=(row+x)*4;
   rgb[i]=Math.round((dx*inv*.5+.5)*255);rgb[i+1]=Math.round((dy*inv*.5+.5)*255);
   rgb[i+2]=Math.round((inv*.5+.5)*255);rgb[i+3]=255;
  }
 }
 ctx.putImageData(im,0,0);
 const map=new THREE.CanvasTexture(canvas);map.name=label;map.colorSpace=THREE.NoColorSpace;
 map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(repeat,repeat);
 map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());map.needsUpdate=true;return map;
}
function physicalFrom(source){
 if(source.isMeshPhysicalMaterial)return source.clone();
 const m=new THREE.MeshPhysicalMaterial();THREE.MeshStandardMaterial.prototype.copy.call(m,source);
 m.defines={STANDARD:'',PHYSICAL:''};return m;
}
// A few original GLB surfaces have collapsed or missing UV islands.
// World-space triplanar *gradients* avoid their degenerate tangent frames.
// All original colour maps still use their unchanged, original UVs.
function installDetail(material,repeat){
 material.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLemWorld;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvLemWorld=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLemWorld;')
   .replace('#include <normal_fragment_maps>',`
    vec3 lemWorldN=inverseTransformDirection(normal,viewMatrix);
    vec3 lemW=pow(abs(lemWorldN),vec3(5.));lemW/=max(dot(lemW,vec3(1.)),1e-5);
    vec3 lemP=vLemWorld*${repeat.toFixed(3)};
    vec3 gx=texture2D(normalMap,lemP.zy).xyz*2.-1.;
    vec3 gy=texture2D(normalMap,lemP.xz).xyz*2.-1.;
    vec3 gz=texture2D(normalMap,lemP.xy).xyz*2.-1.;
    vec2 sx=gx.xy/max(.35,gx.z)*normalScale;
    vec2 sy=gy.xy/max(.35,gy.z)*normalScale;
    vec2 sz=gz.xy/max(.35,gz.z)*normalScale;
    vec3 gradient=vec3(0.,sx.y,sx.x)*lemW.x+vec3(sy.x,0.,sy.y)*lemW.y+vec3(sz.x,sz.y,0.)*lemW.z;
    gradient-=lemWorldN*dot(lemWorldN,gradient);
    normal=normalize(normal+mat3(viewMatrix)*gradient);
   `);
 };
 material.customProgramCacheKey=()=>`lem216-height-triplanar-${repeat}`;
}
// Keep the original US flag and lettering unchanged; only recolour the
// original ochre background around those marks, as before.
function installMark(m){
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 lemC=diffuseColor.rgb;
   float lemOchre=smoothstep(.075,.16,lemC.g)*(1.-smoothstep(.075,.17,lemC.b))
      *smoothstep(1.25,1.85,lemC.r/max(.001,lemC.g));
   diffuseColor.rgb=mix(lemC,vec3(.0056),lemOchre);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.62,roughnessFactor,lemOchre);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=lemOchre;');
 };
 m.customProgramCacheKey=()=> 'lem216-original-mark';
}
function component(source,mesh){
 const n=mesh.name.replace(/[^a-z0-9]/gi,'').toLowerCase(),raw=mesh.name.toLowerCase(),m=source.name;
 // Exact source GLB part identifiers: large descent cylinder / the four
 // main telescoping shock absorbers. No RCS nozzles, feet or truss members.
 if(/^blinn1SG/.test(m)){
  const b=mesh.geometry.boundingBox??new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position),d=b.getSize(new THREE.Vector3());
  const shell=d.x>2.9&&d.x<3.2&&d.z>2.9&&d.z<3.2&&b.min.y>1&&b.max.y<2.5;
  if(shell||/^group31_(?:15|16)(?:_\d+)?$/.test(raw))return 'gold';
 }
 if(/^blinn(?:8|12)SG/.test(m))return 'mark';
 // All of the landing gear's shared group31 primitives (including
 // diagonal struts, footpads) and the original ladder rods.
 if(/^group31/.test(n)||/^polysurfa1$/.test(n)||/^pcylinder2002/.test(n)||/^pcylinde11/.test(n))return 'aluminium';
 // Large cabin panels (including both original material slots of the shell).
 if(/^(pcube2|pcube27|polysurfac002|pcylinde10|pcylinder9)(?:_\d+)?$/.test(raw))return 'panel';
 // Other dark insulation and unmarked hardware retain separate materials.
 if(/^blinn6SG/.test(m))return 'black';
 if(/^blinn(?:1|9)SG/.test(m))return 'aluminium';
 return 'hardware';
}
export function createApolloLemMaterials(renderer,envMap){
 let maps=null,disposed=false;const originals=new Map(),generated=new Set(),cache=new Map();
 function make(source,mesh){
  if(!source?.isMeshStandardMaterial||generated.has(source))return source;
  const kind=component(source,mesh);
  let variants=cache.get(source);if(!variants){variants=new Map();cache.set(source,variants);}
  if(variants.has(kind))return variants.get(kind);
  const m=physicalFrom(source);m.envMap=envMap;m.envMapIntensity=1.20;
  // Uniform fine microfinish: no previous triangle normals, roughness maps,
  // clearcoat-normal maps, or excessively high mirror coefficients remain.
  m.normalMap=null;m.bumpMap=null;m.roughnessMap=null;m.metalnessMap=null;
  m.clearcoatNormalMap=null;m.clearcoat=0;m.sheen=0;m.emissiveIntensity=0;
  m.userData.lem216Part=kind;
  if(kind==='gold'){
   m.color.setHex(0xe69128);m.metalness=.88;m.roughness=.34;
   m.normalMap=maps.foil;m.normalScale.set(.85,.85);
   m.sheen=.4;m.sheenColor.setHex(0xffd27d);m.sheenRoughness=.4;
   installDetail(m,6);
  }else if(kind==='aluminium'){
   m.color.setHex(0xb8bcc2);m.metalness=.75;m.roughness=.38;
  }else if(kind==='panel'){
   m.color.setHex(0xc8ccd0);m.metalness=.45;m.roughness=.52;
   m.normalMap=maps.panel;m.normalScale.set(.28,.28);installDetail(m,1);
  }else if(kind==='black'||kind==='mark'){
   m.color.setHex(kind==='mark'?0xffffff:0x111111);m.metalness=.45;m.roughness=.48;
   if(kind==='mark')installMark(m);
  }else{m.metalness=.45;m.roughness=.52;}
  m.needsUpdate=true;variants.set(kind,m);generated.add(m);return m;
 }
 return {attach(root){
  if(!root||disposed)return;
  maps??={foil:normalTexture(makeFoilHeight(),'LEM · 8 Oktaven Ridged Normal 1024',renderer,6.5,6),
   panel:normalTexture(makePanelHeight(),'LEM · Blechstösse und Nieten 1024',renderer,3,1)};
  root.traverse(o=>{
   if(!o.isMesh||originals.has(o))return;const before=o.material;
   const after=Array.isArray(before)?before.map(m=>make(m,o)):make(before,o);
   if(after===before)return;originals.set(o,before);o.material=after;
  });
 },dispose(){if(disposed)return;disposed=true;for(const [o,s] of originals)o.material=s;
  for(const m of generated)m.dispose();maps?.foil.dispose();maps?.panel.dispose();originals.clear();generated.clear();cache.clear();
 }};
}
