// A transparent, view-independent participating volume, not an image on a plane.
// The real 67P nucleus shares its original GLB with the meteorite laboratory.
// Broad, curved, warm dust tail + straight, finer blue ion tail.
import {THREE} from './engine.js?v=5.25';
import {startModelLoading} from './model-loader.js?v=1.54';
export const COMET_FILE='./assets/models/meteorites/67pchuryumovgerasimenko.glb';
export const ROSETTA_FILE='./assets/models/meteorites/esa_rosetta_comet_and_philaes_landing_site.glb';
export const TAIL_BOUNDS=Object.freeze({min:[-.33,-.52,-.48],max:[2.14,.66,.48]});
export const TAIL_DIMENSIONS=Object.freeze([112,56,52]);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
function hash(x,y,z){
 let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;
}
function noise(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
 let a=x-i,b=y-j,c=z-k;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 const mix=(p,q,t)=>p+(q-p)*t;
 return mix(mix(mix(hash(i,j,k),hash(i+1,j,k),a),mix(hash(i,j+1,k),hash(i+1,j+1,k),a),b),
  mix(mix(hash(i,j,k+1),hash(i+1,j,k+1),a),mix(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a),b),c);
}
// Field in real XYZ coordinates. Colour is applied during the ray integration,
// so the same gas and dust are visible correctly from above and from either end.
export function cometDensity(x,y,z){
 const r2=x*x+y*y+z*z;
 const coma=1.1*Math.exp(-(x*x*.68+y*y+z*z)/.010)+.36*Math.exp(-r2/.033)+.035*Math.exp(-r2/.095);
 const u=clamp(x/2.01),gate=smooth(-.09,.12,x),end=1-smooth(1.56,2.08,x);
 const cy=.025+.085*u+.32*u*u,cz=.06*u+.07*u*u;
 const dy=(y-cy)/(.065+.255*u),dz=(z-cz)/(.070+.174*u);
 const dustRad=Math.exp(-1.65*(dy*dy+dz*dz));
 // Anisotropic turbulence and fans of dust that expand away from the nucleus.
 const n=noise(x*3.2+13,y*23+7,z*24+3),fine=noise(x*6.5,y*55,z*47+31);
 const fan=.65+.35*Math.pow(.5+.5*Math.sin((dy*2.1+dz*2.8)*6.3+.9*Math.sin(x*3)),2)+.25*n;
 const filament=noise(x*1.5+92,dy*10.5+25,dz*9.5+46);
 const dust=coma+gate*end*1.02*Math.exp(-1.16*u)*dustRad*fan*(.31+.44*n+.18*fine+.66*filament);
 // Ion tail is swept directly by the solar wind; the thin braided streamers
 // follow one nearly straight axis, with small transverse undulations.
 const iy=y+.10*u,iz=z+.06*u;
 const w=.024+.070*u,d=.030+.053*u;
 const warp=.011*Math.sin(x*11.0)+.012*u*Math.sin(x*19.0);
 const rA=((iy-warp)/w)**2+(iz/d)**2;
 const rB=((iy+.035*u+warp*.65)/(w*.47))**2+((iz-.04*u)/(d*.72))**2;
 const rC=((iy-.031*u-warp*.36)/(w*.42))**2+((iz+.031*u)/(d*.56))**2;
 const ion=(.29*Math.exp(-rA*1.2)+.26*Math.exp(-rB*1.25)+.19*Math.exp(-rC*1.6))*
   gate*(1-smooth(1.77,2.12,x))*Math.exp(-.72*u)*(.50+.40*noise(x*4.5,iy*73,iz*62+51)+.65*noise(x*1.7,iy*95,iz*95+19));
 const edge=smooth(-.33,-.24,x)*(1-smooth(.56,.66,y))*smooth(-.52,-.40,y)*(1-smooth(.36,.48,z))*smooth(-.48,-.36,z);
 return [clamp(dust*edge),clamp(ion*edge)];
}
export function createCometDensityTexture(){
 const [nx,ny,nz]=TAIL_DIMENSIONS,[x0,y0,z0]=TAIL_BOUNDS.min,[x1,y1,z1]=TAIL_BOUNDS.max;
 const bytes=new Uint8Array(nx*ny*nz*2);
 let i=0;for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const [a,b]=cometDensity(x0+(x1-x0)*x/(nx-1),y0+(y1-y0)*y/(ny-1),z0+(z1-z0)*z/(nz-1));
  bytes[i++]=Math.round(a*255);bytes[i++]=Math.round(b*255);
 }
 const tex=new THREE.Data3DTexture(bytes,nx,ny,nz);tex.name='Komet · räumliche Staub- und Ionendichten';
 tex.format=THREE.RGFormat;tex.type=THREE.UnsignedByteType;tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=false;tex.unpackAlignment=1;tex.needsUpdate=true;return tex;
}
export const COMET_VOLUME_VERTEX=`
out vec3 vLocal;
void main(){vLocal=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
export const COMET_VOLUME_FRAGMENT=`
precision highp sampler3D;
uniform sampler3D uDensity;
uniform vec3 uEye,uMin,uMax;
uniform float uTime;
in vec3 vLocal;
out vec4 outColor;
void main(){
 vec3 dir=normalize(vLocal-uEye);
 vec3 safe=vec3(abs(dir.x)<0.00001?0.00001:dir.x,abs(dir.y)<0.00001?0.00001:dir.y,abs(dir.z)<0.00001?0.00001:dir.z);
 vec3 a=(uMin-uEye)/safe,b=(uMax-uEye)/safe;
 vec3 lo=min(a,b),hi=max(a,b);
 float nearT=max(0.0,max(max(lo.x,lo.y),lo.z)),farT=min(min(hi.x,hi.y),hi.z);
 if(farT<=nearT)discard;
 // Fixed maximum work per fragment. Front-to-back Beer-Lambert integration.
 const int STEPS=64;
 float stepSize=(farT-nearT)/float(STEPS);
 float optical=0.0;
 vec3 sum=vec3(0.0);
 for(int i=0;i<STEPS;i++){
  vec3 p=uEye+dir*(nearT+(float(i)+0.5)*stepSize);
  vec3 q=(p-uMin)/(uMax-uMin);
  // Very slow flow along the tail; the comet head stays fixed.
  float flow=smoothstep(0.16,0.55,p.x);
  q.y+=flow*0.007*sin(uTime*0.8-p.x*7.0);
  q.z+=flow*0.005*sin(uTime*0.6-p.x*9.0);
  vec2 den=texture(uDensity,clamp(q,0.0,1.0)).rg;
  float dust=den.r*6.3,ion=den.g*5.6,ext=dust+ion;
  if(ext>0.001){
   vec3 color=(dust*vec3(1.0,0.94,0.82)+ion*vec3(0.27,0.60,1.0))/ext;
   float alpha=1.0-exp(-ext*stepSize);
   sum+=(1.0-optical)*alpha*color;
   optical+=(1.0-optical)*alpha;
  }
  if(optical>0.985)break;
 }
 if(optical<0.005)discard;
 // Straight alpha, allowing the room and the model behind it to show through.
 outColor=vec4(sum/max(optical,0.0001),optical);
}
`;
export function buildCometExhibit(engine,table,{loadModels=startModelLoading}={}){
 const group=new THREE.Group();group.name='Komet · 67P-Kern, Staubschweif und Ionenschweif';group.position.set(-1.06,2.13,.04);group.rotation.z=.10;table.add(group);
 const min=new THREE.Vector3(...TAIL_BOUNDS.min),max=new THREE.Vector3(...TAIL_BOUNDS.max),size=max.clone().sub(min),center=min.clone().add(max).multiplyScalar(.5);
 const geometry=new THREE.BoxGeometry(size.x,size.y,size.z);geometry.translate(center.x,center.y,center.z);
 const density=createCometDensityTexture();
 const material=new THREE.ShaderMaterial({name:'Komet · transparentes 3D-Volumen',glslVersion:THREE.GLSL3,vertexShader:COMET_VOLUME_VERTEX,fragmentShader:COMET_VOLUME_FRAGMENT,
  uniforms:{uDensity:{value:density},uMin:{value:min},uMax:{value:max},uEye:{value:new THREE.Vector3()},uTime:{value:0}},
  side:THREE.BackSide,transparent:true,depthTest:true,depthWrite:false,toneMapped:false});
 const volume=new THREE.Mesh(geometry,material);volume.name='Kometenschweif · transparentes Raymarch-Volumen';volume.raycast=()=>{};volume.renderOrder=4;group.add(volume);
 const pivot=new THREE.Group();pivot.name='67P · Original-Kometenkern';group.add(pivot);
 const key=new THREE.SpotLight(0xfff0ce,6,2.1,.34,.55,2);key.position.set(-.6,.75,.5);key.target.position.set(0,0,0);group.add(key,key.target);
 let alive=true;
 const ex={pivot,meta:{name:'67P/Churyumov–Gerasimenko',file:COMET_FILE,size:.235,miniature:true,lifeSize:true,credit:'Bruno · CC BY 4.0',groundModel:false},status:{refresh(message,error){if(error)console.error('Kometenkern:',message);}},
  onModelLoaded(){const b=ex.modelBounds.getSize(new THREE.Vector3());ex.modelHolder.position.y-=b.y*ex.modelScale/2;}};
 const pending=loadModels([ex],{concurrency:1,decoderWorkers:1});
 let time=0;
 function update(dt){if(!alive)return;time+=dt;material.uniforms.uTime.value=time;group.updateWorldMatrix(true,false);engine.camera.getWorldPosition(material.uniforms.uEye.value);group.worldToLocal(material.uniforms.uEye.value);pivot.rotation.y+=dt*.10;}
 // onBeforeRender keeps the ray origin correct even when a player turns/flys
 // between update ticks, without allocating a second camera vector.
 volume.onBeforeRender=(renderer,scene,camera)=>{material.uniforms.uEye.value.copy(camera.getWorldPosition(material.uniforms.uEye.value));group.worldToLocal(material.uniforms.uEye.value);};
 update(0);
 return {group,pivot,volume,ex,update,dispose(){alive=false;pending?.stop();density.dispose();geometry.dispose();material.dispose();}};
}
