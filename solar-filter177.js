// A freestanding optical exhibit: the Sun's surface is textured only for
// sightlines crossing the actual rectangular aperture, not a global switch.
import {THREE,box} from './engine.js?v=5.25';
import {V,mat} from './astro-room.js?v=1.68';
export const FILTER=Object.freeze({x:3.75,y:1.25,z:-3.75,width:1.146,height:2.396,frameHeight:2.50,frameWidth:1.25,frameThickness:.052});
const center=V(FILTER.x,FILTER.y,FILTER.z), normal=V(1,0,-1).normalize(), right=V(-normal.z,0,normal.x);
export function crossesFilter(camera,target){
 const d=target.clone().sub(camera),den=d.dot(normal);
 if(Math.abs(den)<1e-7)return false;
 const t=center.clone().sub(camera).dot(normal)/den;
 if(t<=0||t>=1)return false;
 const hit=camera.clone().addScaledVector(d,t).sub(center);
 return Math.abs(hit.dot(right))<FILTER.width/2&&Math.abs(hit.y)<FILTER.height/2;
}
const uniforms=()=>({filterCenter:{value:center.clone()},filterNormal:{value:normal.clone()},filterRight:{value:right.clone()},filterHalf:{value:new THREE.Vector2(FILTER.width/2,FILTER.height/2)}});
const optic=`
 uniform vec3 filterCenter,filterNormal,filterRight;
 uniform vec2 filterHalf;
 bool throughFilter(vec3 p){
  vec3 ray=p-cameraPosition;float den=dot(ray,filterNormal);
  if(abs(den)<.000001)return false;
  float t=dot(filterCenter-cameraPosition,filterNormal)/den;
  if(t<=0.||t>=1.)return false;
  vec3 h=cameraPosition+t*ray-filterCenter;
  return abs(dot(h,filterRight))<filterHalf.x&&abs(h.y)<filterHalf.y;
 }`;
const vertexShader=`varying vec2 vUv;varying vec3 vWorld;void main(){vUv=uv;vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`;
export function buildStandingSolarFilter(root,engine,radius,sunPos,sunTex,onObserved){
 const solar=new THREE.Group();solar.name='Sonne · feste Lichtquelle';solar.position.copy(sunPos);root.add(solar);
 const surface=new THREE.Mesh(new THREE.SphereGeometry(radius,128,80),new THREE.ShaderMaterial({uniforms:{...uniforms(),surfaceMap:{value:sunTex}},vertexShader,fragmentShader:`varying vec2 vUv;varying vec3 vWorld;uniform sampler2D surfaceMap;${optic}
 void main(){vec3 c=throughFilter(vWorld)?texture2D(surfaceMap,vUv).rgb:vec3(1.);gl_FragColor=vec4(c,1.);#include <colorspace_fragment>}`.replace(';#include',';\n#include').replace('fragment>}', 'fragment>\n}'),toneMapped:false}));
 surface.name='Sonnenscheibe · Filteroptik';solar.add(surface);
 const glow=new THREE.Mesh(new THREE.PlaneGeometry(radius*4.4,radius*4.4),new THREE.ShaderMaterial({uniforms:uniforms(),vertexShader,fragmentShader:`varying vec2 vUv;varying vec3 vWorld;${optic}
 void main(){if(throughFilter(vWorld))discard;float r=length(vUv-.5)*2.;float a=(exp(-7.*r*r)*.33+exp(-20.*r*r)*.30)*(1.-smoothstep(.65,1.,r));gl_FragColor=vec4(1.,1.,.94,a);}`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));glow.name='Sonnenblendung';solar.add(glow);glow.renderOrder=3;glow.raycast=()=>{};
 const stand=new THREE.Group();stand.name='Freistehender Sonnenfilter · 2,50 × 1,25 m';stand.position.copy(center);stand.rotation.y=Math.atan2(normal.x,normal.z);root.add(stand);
 const metal=mat(0x37434b,{metalness:.58,roughness:.35}),dark=mat(0x1d252c,{roughness:.52});
 for(const x of [-FILTER.frameWidth/2+.026,FILTER.frameWidth/2-.026]){stand.add(box(.052,FILTER.frameHeight,.052,metal,x,0,0));stand.add(box(.15,.046,.47,dark,x-Math.sign(x)*.05,-1.227,0));}
 for(const y of [-1.224,1.224])stand.add(box(FILTER.frameWidth,.052,.052,metal,0,y,0));
 const pane=new THREE.Mesh(new THREE.PlaneGeometry(FILTER.width,FILTER.height),new THREE.MeshBasicMaterial({color:0x182638,side:THREE.DoubleSide,transparent:true,opacity:.16,depthWrite:false,toneMapped:false}));stand.add(pane);pane.renderOrder=4;
 // Glass is stationary and solid; ray test uses the same physical dimensions.
 stand.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(stand));
 const dir=V();
 function update(){glow.quaternion.copy(engine.camera.quaternion);engine.camera.getWorldDirection(dir);const eye=engine.camera.position,toSun=sunPos.clone().sub(eye).normalize();if(dir.dot(toSun)>.94&&crossesFilter(eye,sunPos))onObserved?.();}
 return {root:solar,stand,surface,glow,update};
}
