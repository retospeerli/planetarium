import {THREE} from './engine.js?v=5.25';
import {litMaterial} from './astro-room.js?v=2.27';

const atmosphere={Earth:[.15,.32,.60],Venus:[.42,.29,.12],Mars:[.32,.19,.12],Jupiter:[.27,.22,.18],Saturn:[.31,.26,.18],Uranus:[.18,.39,.45],Neptune:[.16,.25,.54],Titan:[.37,.23,.10]};
const inspection=new THREE.Vector3(.30,.48,1).normalize();
export function moonLightState(){
 return {sunDir:{value:inspection.clone()},occCenter:{value:new THREE.Vector3()},occRadius:{value:0}};
}
const eclipseGLSL=`
float l3Eclipse(vec3 p,vec3 L,vec3 center,float radius){
 if(radius<=0.)return 1.;
 vec3 q=p-center;float along=dot(q,L);
 if(along>=0.)return 1.;
 float d=length(q-along*L)/radius;
 float aa=clamp(fwidth(d),.002,.04);
 return mix(.04,1.,smoothstep(1.-aa,1.+aa,d));
}
float l3Regolith(float d,float v){
 float mu=max(d,0.);
 float ls=2.*mu/(mu+max(v,.025)+.035);
 return smoothstep(-.03,.06,d)*(.22+.78*clamp(.68*ls+.32*mu,0.,1.));
}
`;
export function createRingState(radius,factors,inner,outer,map){
 return {localSun:{value:inspection.clone()},radii:{value:new THREE.Vector3(...factors).multiplyScalar(radius)},inner:{value:inner},outer:{value:outer},map:{value:map}};
}
export function bodyMaterial(day,{key='Moon',night=null,cloud=null,earth=false,state=null,ringState=null}={}){
 const m=litMaterial(day,{night,cloud,earth});
 const u=m.uniforms;
 u.earthshine.value=.02;u.sunDir.value.copy(inspection);
 if(state)Object.assign(u,state);
 const air=atmosphere[key],tint=new THREE.Vector3(...(air||[0,0,0]));
 u.l3Tint={value:tint};
 if(ringState)Object.assign(u,{l3RingSun:ringState.localSun,l3RingInner:ringState.inner,l3RingOuter:ringState.outer,l3RingMap:ringState.map});
 m.vertexShader=m.vertexShader.replace('void main(){','varying vec3 vL3Local; void main(){vL3Local=position;');
 const start=m.fragmentShader.indexOf(' void main(){');
 if(start<0)throw new Error('Level 3: Planeten-Shader nicht gefunden');
 m.fragmentShader=m.fragmentShader.slice(0,start)+`
 varying vec3 vL3Local;
 uniform vec3 l3Tint;
 ${eclipseGLSL}
 ${ringState?`uniform vec3 l3RingSun;uniform float l3RingInner,l3RingOuter;uniform sampler2D l3RingMap;
 float l3RingShade(){
  float dy=l3RingSun.y;
  if(abs(dy)<.00001)return 1.;
  float t=-vL3Local.y/dy;
  if(t<=0.)return 1.;
  float r=length((vL3Local+t*l3RingSun).xz);
  if(r<l3RingInner||r>l3RingOuter)return 1.;
  float op=texture2D(l3RingMap,vec2((r-l3RingInner)/(l3RingOuter-l3RingInner),.5)).a;
  return mix(1.,.12,op);
 }`:'float l3RingShade(){return 1.;}'}
 void main(){
  vec3 N=normalize(nW),L=normalize(sunDir),V=normalize(cameraPosition-pW);
  float d=dot(N,L),nv=max(dot(N,V),0.);
  float vis=visibleSun();
  if(sunRadius<=0.)vis*=l3Eclipse(pW,L,occCenter,occRadius);
  vis*=l3RingShade();
  vec3 raw=texture2D(day,vUv).rgb;
  vec3 surface=${earth?'earthSurface(raw)':'raw'};
  ${earth&&cloud?`float coverage=smoothstep(.035,.95,texture2D(cloud,vUv).r)*.82;
  surface=mix(surface,vec3(.91,.94,.98),coverage);`:''}
  float light=${air?'smoothstep(-.18,.25,d)*(.42+.58*sqrt(max(d,0.)))':'l3Regolith(d,nv)'};
  vec3 nightC=surface*earthshine;
  if(hasNight>.5)nightC+=texture2D(night,vUv).rgb*.045;
  vec3 result=nightC+surface*(1.-earthshine)*light*vis;
  ${air?`float twilight=exp(-pow(d/.13,2.))*smoothstep(-.18,-.04,d);
  result+=l3Tint*twilight*(.22+.78*pow(1.-nv,1.5))*.12*vis;`:''}
  ${earth?`result+=vec3(.62,.70,.78)*earthWater(raw)*earthGlint(N,V,L)*.55*light*vis;`:''}
  gl_FragColor=vec4(mix(result,texture2D(mapImage,vUv).rgb,mapOn),alpha);
  #include <colorspace_fragment>
 }`;
 return m;
}
export function ringMaterial(map,state){
 const m=new THREE.MeshBasicMaterial({map,transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{l3RingSun:state.localSun,l3Radii:state.radii});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL3RingPos;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL3RingPos=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL3RingPos;uniform vec3 l3RingSun,l3Radii;')
   .replace('#include <opaque_fragment>',`
   vec3 p=vL3RingPos/l3Radii, ray=normalize(l3RingSun/l3Radii);
   float along=dot(p,ray);
   float d=length(p-along*ray);
   float aa=clamp(fwidth(d),.001,.035);
   if(along<0.)outgoingLight*=mix(.04,1.,smoothstep(1.-aa,1.+aa,d));
   #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>'level3-ring-shadow-239';
 return m;
}
export function regolithMaterial(source,state){
 const m=source.isMeshStandardMaterial?source.clone():new THREE.MeshStandardMaterial({color:source.color||0xffffff,map:source.map||null,transparent:source.transparent,opacity:source.opacity,alphaMap:source.alphaMap||null,alphaTest:source.alphaTest,side:source.side,normalMap:source.normalMap||null});
 m.roughness=.95;m.metalness=0;m.emissive.setHex(0);m.emissiveIntensity=0;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{l3Sun:state.sunDir,l3OccCenter:state.occCenter,l3OccRadius:state.occRadius});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL3MoonWorld;').replace('#include <project_vertex>','#include <project_vertex>\nvL3MoonWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vL3MoonWorld;uniform vec3 l3Sun,l3OccCenter;uniform float l3OccRadius;\n'+eclipseGLSL)
   .replace('#include <opaque_fragment>',`
   vec3 L=normalize(l3Sun);
   float d=dot(normal,normalize(mat3(viewMatrix)*L));
   float v=max(dot(normal,normalize(vViewPosition)),0.);
   float shadow=l3Eclipse(vL3MoonWorld,L,l3OccCenter,l3OccRadius);
   outgoingLight=diffuseColor.rgb*(.02+.98*l3Regolith(d,v)*shadow);
   #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>'level3-regolith-239';
 return m;
}
export function applyMoonModel(root,state){
 const cache=new Map();
 const convert=m=>{if(!cache.has(m))cache.set(m,regolithMaterial(m,state));return cache.get(m);};
 root.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);});
}
