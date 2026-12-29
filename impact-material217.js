// All surface detail generated locally. No new network textures.
// Independent of the launch materials (procedural-pbr193.js).
import {THREE} from './engine.js?v=5.25';
import {smooth,clamp,IMPACT_R,FIELD_SIZE} from './impact-physics.js?v=1.88';
const mix=(a,b,t)=>a+(b-a)*t;
function hash(x,y,seed){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(seed|0,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
export function noise(x,y,seed=195){const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(ix,iy,seed),hash(ix+1,iy,seed),a),mix(hash(ix,iy+1,seed),hash(ix+1,iy+1,seed),a),b);}
export function fbm(x,z,seed=195){let s=0,w=.54;for(let i=0;i<5;i++){s+=w*noise(x,z,seed+i*89);x=x*2.07+19.5;z=z*2.07-13.4;w*=.49;}return s;}
export {frontRadius,frontArrival} from './impact-wave203.js';
export function regolithRay(x,z){
 // Nonperiodic, fragmented lobes. No regular angular sine waves.
 const r=Math.hypot(x,z),a=Math.atan2(z,x);
 const broad=noise(Math.cos(a)*7+fbm(x*1.2,z*1.2)*.8,Math.sin(a)*7,91);
 const fine=fbm(x*8.7,z*8.7,401);
 const scattered=smooth(.45,.77,broad*.57+fine*.43);
 return smooth(2.05,2.5,r)*(1-smooth(3.25,5.0,r))*scattered;
}
function tex(n,bytes,srgb=false){
 const c=document.createElement('canvas');c.width=c.height=n;const ctx=c.getContext('2d'),d=ctx.createImageData(n,n);d.data.set(bytes);ctx.putImageData(d,0,0);
 const t=new THREE.CanvasTexture(c);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;
}
export function surfaceMaps(kind,n=768,seed=195){
 const h=new Float32Array(n*n),color=new Uint8ClampedArray(n*n*4),normal=new Uint8ClampedArray(n*n*4),rough=new Uint8ClampedArray(n*n*4),bump=new Uint8ClampedArray(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n*FIELD_SIZE-FIELD_SIZE/2,z=j/n*FIELD_SIZE-FIELD_SIZE/2,k=j*n+i,p=k*4;
  const coarse=fbm(x*.47,z*.47,seed),mid=fbm(x*6.3,z*6.3,seed+18),fine=noise(x*52.1,z*52.1,seed+39),grain=hash(i,j,seed+11);
  const pebble=Math.pow(Math.max(0,(noise(x*23,z*23,seed+111)-.54)/.46),3),ash=noise(x*15.6,z*15.6,seed+31);
  let y=.37*mid+.25*fine+.09*grain+.48*pebble,v=.62+.23*coarse+.27*mid+.16*(grain-.5)+.20*pebble,r=.86+.16*mid;
  if(kind==='char'){v*=.80+.24*ash;y+=.25*ash;r=.72+.26*ash;}
  if(kind==='desert'){y+=.23*coarse;v*=1.03+.19*mid;r=.84+.15*grain;}
  if(kind==='moon'){
   // Fine overlapping regolith grains, irregular microcraters at two scales.
   let micro=0;
   for(const scale of [12,34]){const gx=x*scale,gz=z*scale,ix=Math.floor(gx),iz=Math.floor(gz);
    const cx=.26+.48*hash(ix,iz,seed+scale),cz=.26+.48*hash(ix,iz,seed+scale+83),radius=.13+.15*hash(ix,iz,seed+scale+3),d=Math.hypot(gx-ix-cx,gz-iz-cz)/radius;
    if(hash(ix,iz,seed+scale+99)>.45)micro+=(-.25*Math.max(0,1-d*d)+.09*Math.exp(-((d-1)**2)/.035))*(scale===12?1:.55);
   }
   y=.42+.14*mid+.17*fine+.09*grain+.10*pebble+micro*.42;
   v=.73+.10*coarse+.09*mid+.10*(grain-.5)+.045*pebble+micro*.13;r=.91+.08*grain;
  }
  h[k]=y;const B=clamp(y)*255;
  for(let c=0;c<3;c++){color[p+c]=clamp(v)*255;rough[p+c]=clamp(r)*255;bump[p+c]=B;}color[p+3]=rough[p+3]=bump[p+3]=255;
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=(j*n+i)*4,dx=(h[j*n+Math.min(n-1,i+1)]-h[j*n+Math.max(0,i-1)])*1.9,dy=(h[Math.min(n-1,j+1)*n+i]-h[Math.max(0,j-1)*n+i])*1.9,q=1/Math.hypot(dx,dy,1);
  normal[k]=((kind==='moon'?-dx:dx)*q*.5+.5)*255;normal[k+1]=((kind==='moon'?dy:-dy)*q*.5+.5)*255;normal[k+2]=(q*.5+.5)*255;normal[k+3]=255;
 }
 const map=tex(n,color,true),normalMap=tex(n,normal),roughnessMap=tex(n,rough),bumpMap=tex(n,bump);
 return {map,normalMap,roughnessMap,bumpMap,dispose(){for(const t of [map,normalMap,roughnessMap,bumpMap])t.dispose();}};
}
export function burnMaterial(material,scorch,desert,surfaceU){
 // Keep the Three.js standard PBR pipeline, replace only the texture reads.
 // The wave's mask is shared with the dynamic vertex colours and maps.
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{impactCharNormal:{value:scorch.normalMap},impactDesertNormal:{value:desert.normalMap},impactCharRough:{value:scorch.roughnessMap},impactDesertRough:{value:desert.roughnessMap},impactAge:surfaceU.uAge});
  shader.vertexShader='attribute float impactBurn; varying float vImpactBurn;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvImpactBurn=impactBurn;');
  shader.fragmentShader='varying float vImpactBurn; uniform sampler2D impactCharNormal,impactDesertNormal,impactCharRough,impactDesertRough; uniform float impactAge;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',THREE.ShaderChunk.roughnessmap_fragment.replace('roughnessFactor *= texelRoughness.g;', 'roughnessFactor *= mix(mix(texelRoughness.g, texture2D(impactCharRough,vRoughnessMapUv).g,vImpactBurn),texture2D(impactDesertRough,vRoughnessMapUv).g,impactAge);'));
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = mix(mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(impactCharNormal,vNormalMapUv).xyz,vImpactBurn),texture2D(impactDesertNormal,vNormalMapUv).xyz,impactAge)*2.0-1.0;'));
 };
 material.customProgramCacheKey=()=> 'earth-impact-map195';
}
// Moon materials share the low solar direction in the gallery and miniature.
// The museum's fill lights must not wash out the lunar crater. Preserve the
// PBR normal map and use the actual directional shadow map for illumination.
// Self-shadowing from the real displaced terrain via a dedicated, tightly
// framed directional depth pass. The laboratory cannot cast into this map.

export function lunarSurfaceMaterial(material,terrain=null){
 const exposure={value:1};material.userData.lunarExposure195=exposure;
 const shadow=terrain?{
  lunarShadowMap:{value:null},lunarShadowMatrix:{value:new THREE.Matrix4()},
  lunarShadowSize:{value:new THREE.Vector2(1,1)},lunarShadowReady:{value:0},
  lunarShadowBias:{value:-.0003},lunarShadowNormalBias:{value:.02}
 }:null;
 if(shadow)material.userData.lunarShadow217=shadow;
 material.onBeforeCompile=shader=>{
  shader.uniforms.lunarExposure195=exposure;
  shader.fragmentShader='uniform float lunarExposure195;\n'+shader.fragmentShader;
  if(terrain){
   Object.assign(shader.uniforms,terrain,shadow);
   shader.vertexShader='varying vec3 lunarWorld; varying vec3 lunarGeomNormal;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 lunarP=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      lunarP=instanceMatrix*lunarP;
    #endif
    lunarWorld=(modelMatrix*lunarP).xyz;
    lunarGeomNormal=normalize(mat3(modelMatrix)*normal);`);
   shader.fragmentShader='varying vec3 lunarWorld,lunarGeomNormal;uniform sampler2D lunarHeights,lunarShadowMap;uniform vec3 lunarOrigin;uniform mat4 lunarShadowMatrix;uniform vec2 lunarShadowSize;uniform float lunarShadowReady,lunarShadowBias,lunarShadowNormalBias;\n'+shader.fragmentShader;
   // Same weighted 4x4 / nine-tap PCF-soft kernel as Three r170. Apply it to
   // the isolated solar depth map, not the gallery's lighting/shadow mask.
   shader.fragmentShader=shader.fragmentShader.replace('#include <packing>',`#include <packing>
    float lunarSoftShadow(vec3 worldP,vec3 geomN){
     vec4 sc=lunarShadowMatrix*vec4(worldP+normalize(geomN)*lunarShadowNormalBias,1.);
     vec3 q=sc.xyz/sc.w;q.z+=lunarShadowBias;
     if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 1.;
     vec2 texel=1./lunarShadowSize,grid=q.xy*lunarShadowSize-.5,base=floor(grid),f=fract(grid);
     float sum=0.;
     for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){
      float wx=i==-1?1.-f.x:i==2?f.x:1.;
      float wy=j==-1?1.-f.y:j==2?f.y:1.;
      float z=unpackRGBAToDepth(texture2D(lunarShadowMap,(base+vec2(float(i),float(j))+.5)*texel));
      sum+=wx*wy*step(q.z,z);
     }
     return sum/9.;
    }`);
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 dir=normalize(vec3(-5.5,6.2,13.5));
   vec3 localSun=normalize((viewMatrix*vec4(dir,0.)).xyz);
   float solarVisibility=1.;
   ${terrain?`if(lunarShadowReady>.5){solarVisibility=lunarSoftShadow(lunarWorld,lunarGeomNormal);}
   else {
   // Existing heightfield fallback until the first depth pass is available.
   vec3 p=lunarWorld-lunarOrigin;
   for(int i=1;i<=36;i++){
    float travel=float(i)*.19;
    vec3 q=p+dir*travel;
    vec2 coord=q.xz/9.6+.5;
    if(any(lessThan(coord,vec2(0.)))||any(greaterThan(coord,vec2(1.))))break;
    float h=texture2D(lunarHeights,coord).r;
    solarVisibility=min(solarVisibility,1.-smoothstep(.018,.065,h-q.y));
   }}`:''}
   float lambert=max(0.,dot(normalize(normal),localSun));
   outgoingLight=min(vec3(.94),diffuseColor.rgb*(.18+2.48*lambert*solarVisibility))*lunarExposure195;
   #include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=> terrain?'lunar-pcf217':'lunar-regolith198';
}
