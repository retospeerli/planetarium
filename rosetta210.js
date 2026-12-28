// Rosetta/Philae only: local nucleus, procedurally generated 3D plasma and dust.
// New surface and tail are generated in the browser, no external resources.
import {THREE,box} from './engine.js?v=5.25';
import {mat} from './astro-room.js?v=1.68';
const noise3=`
float roHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float roN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(roHash(i),roHash(i+vec3(1,0,0)),f.x),mix(roHash(i+vec3(0,1,0)),roHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(roHash(i+vec3(0,0,1)),roHash(i+vec3(1,0,1)),f.x),mix(roHash(i+vec3(0,1,1)),roHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float roF(vec3 p){return .54*roN(p)+.28*roN(p*2.03+12.8)+.125*roN(p*4.13-9.6)+.055*roN(p*8.22+7.);}
float roPebble(vec3 p){float n=roN(p*49.);return pow(smoothstep(.43,.87,n),2.3);}
float roHeight(vec3 p){return .0032*roF(p*34.)+.0045*roPebble(p)+.00075*roN(p*287.);}
`;
// The original GLB is untextured. Preserve every triangle, add only a
// nucleus-local granular material (no UVs, no images, no artificial emissive).
function nucleusMaterial(transform){
 const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.93,metalness:0,envMapIntensity:.18,side:THREE.DoubleSide});
 m.name='67P · dunkles Regolith, Gestein und Eis';m.customProgramCacheKey=()=> 'rosetta-nucleus210';
 m.onBeforeCompile=s=>{
  s.uniforms.roTransform={value:transform};
  s.vertexShader='uniform mat4 roTransform; varying vec3 roP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroP=(roTransform*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 roP;\n'+noise3+'\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float broad=roF(roP*4.2),slabs=roN(roP*22.+vec3(4,7,3)),sand=roF(roP*75.),grain=roN(roP*315.);
   float ice=pow(smoothstep(.72,.94,roF(roP*12.)*.62+roN(roP*45.)*.38),2.0);
   float v=.038+.052*broad+.047*slabs+.038*sand+.018*grain+.041*roPebble(roP);
   diffuseColor.rgb*=mix(vec3(v*1.05,v,v*.94),vec3(.24,.25,.26),ice*.40);
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float h=.0019*roF(roP*24.)+.0025*roPebble(roP)+.00037*roN(roP*315.);
   vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
   vec3 rx=cross(sy,normal),ry=cross(normal,sx);float det=dot(sx,rx);
   normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*rx+dFdy(h)*ry));
  `);
 };
 return m;
}
const TAU=2*Math.PI;
const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
const VERTEX=`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// Each visual volume is a genuine three-dimensional density field.
// View rays intersect a local bounding box, then integrate emission and
// extinction. No billboard planes, independent of the viewing direction.
const VOLUME=`
varying vec3 vP;
uniform vec3 uEye,uMin,uMax;
uniform mat4 uClip;
uniform float uTime,uLength,uRadius;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .62*noise(p)+.26*noise(p*2.07+7.6)+.12*noise(p*4.1-3.);}
vec4 density(vec3 p,vec3 viewRay){
#ifdef COMA
 float r=length(p)/uRadius;
 if(r>1.27)return vec4(0.);
 float shell=exp(-r*r*4.6)*(1.-smoothstep(.62,1.26,r));
 float coreClear=smoothstep(.18,.58,r);
 float turbulence=.36+.64*fbm(p*4.2+vec3(0.,-uTime*.13,0.));
 return vec4(vec3(.44,.71,1.00),shell*coreClear*turbulence*.53);
#else
 float t=p.y/uLength;if(t<=0.||t>=1.)return vec4(0.);
 float tip=(1.-smoothstep(.53,1.,t));
 #ifdef ION
  // Narrow straight plasma axis, internal filaments flowing anti-sunward.
  float w=mix(uRadius*.22,uRadius*1.55,pow(t,.64));
  vec2 q=p.xz/w;
  float r=length(q);
  if(r>1.1)return vec4(0.);
  float edge=exp(-r*r*3.8)*(1.-smoothstep(.73,1.08,r));
  // A gentle inverse-Fresnel at the plasma limb suppresses grazing
  // edges; Beer–Lambert integration provides the main soft falloff.
  float facing=abs(dot(normalize(q+vec2(1e-5)),normalize(viewRay.xz+vec2(1e-5))));
  edge*=mix(1.,.58+.42*pow(facing,.55),smoothstep(.35,1.,r));
  float z=t*10.-uTime*.72;
  vec2 warped=q+vec2(.12*sin(t*23.-uTime*1.7),.09*cos(t*19.-uTime*1.3))*t;
  float fil=fbm(vec3(warped*7.5,z*.67));
  float filament=.38+.62*noise(vec3(warped*21.+vec2(sin(t*21.-uTime*.7)*.38,cos(t*13.-uTime*.55)*.41),t*5.-uTime*.30));
  float str=pow(smoothstep(.20,.83,fil),1.65)*(.52+.48*filament);
  float knot=.64+.36*noise(vec3(warped*3.7,z*2.5));
  float f=smoothstep(.003,.036,t)*tip;
  return vec4(mix(vec3(.10,.31,1.00),vec3(.70,1.40,2.70),str),edge*f*(.17+1.08*str)*knot*.70);
 #else
  // Broader, curved dust envelope, clearly separated from the plasma.
  vec2 center=vec2(4.05*pow(t,1.56),-.70*t*t);
  float w=uRadius*.42+2.15*pow(t,.72);
  vec2 q=(p.xz-center)/vec2(w,w*.65);
  float r=length(q);if(r>1.10)return vec4(0.);
  float edge=exp(-r*r*3.75)*(1.-smoothstep(.64,1.09,r));
  float cloud=fbm(vec3(q*3.7,t*10.-uTime*.062));
  float band=fbm(vec3(q*6.8,t*5.-uTime*.045));
  float f=smoothstep(.002,.030,t)*tip;
  return vec4(mix(vec3(.60,.32,.12),vec3(1.42,1.13,.69),cloud),edge*f*(.11+.56*cloud+.24*band)*.24);
 #endif
#endif
}
void main(){
 vec3 rd=normalize(vP-uEye);
 vec3 invD=1./(sign(rd+vec3(1e-7))*max(abs(rd),vec3(1e-6)));
 vec3 t1=(uMin-uEye)*invD,t2=(uMax-uEye)*invD,lo=min(t1,t2),hi=max(t1,t2);
 float a=max(0.,max(lo.x,max(lo.y,lo.z))),b=min(hi.x,min(hi.y,hi.z));
 if(b<=a)discard;
 // Jitter the integration grid spatially rather than flicker every frame.
 // Allocate extra samples where the tail is narrow close to the
 // nucleus; otherwise a long oblique ray undersamples the outflow.
 float split=b;int countA=STEPS;
 #ifndef COMA
 if(abs(rd.y)>.00001){
  float candidate=(uLength*.17-uEye.y)/rd.y;
  if(candidate>a+.03&&candidate<b-.03){
   split=candidate;bool nearFirst=(uEye.y+rd.y*a)<uLength*.17;
   float wa=(split-a)*(nearFirst?4.:1.),wb=(b-split)*(nearFirst?1.:4.);
   countA=int(clamp(float(STEPS)*wa/(wa+wb),8.,float(STEPS)-8.));
  }
 }
 #endif
 float dsA=(split-a)/float(countA),dsB=countA<STEPS?(b-split)/float(STEPS-countA):0.;
 float jitter=.30+.40*hash(vec3(gl_FragCoord.xy,9.));
 vec3 c=vec3(0.);float opacity=0.,first=-1.;
 for(int i=0;i<STEPS;i++){
  bool partA=i<countA;float ds=partA?dsA:dsB;
  float d=partA?a+(float(i)+jitter)*ds:split+(float(i-countA)+jitter)*ds;
  vec3 p=uEye+rd*d;vec4 cell=density(p,rd);
  float alpha=1.-exp(-cell.a*ds);
  if(first<0.&&cell.a>.0015)first=d;
  c+=(1.-opacity)*cell.rgb*alpha;opacity+=(1.-opacity)*alpha;
  if(opacity>.97)break;
 }
 if(opacity<.0017||first<0.)discard;
 // Test against existing opaque geometry at first meaningful density.
 vec4 clip=uClip*vec4(uEye+rd*first,1.);
 gl_FragDepth=clamp(clip.z/clip.w*.5+.5,0.,1.);
 gl_FragColor=vec4(c/max(.0001,opacity),min(.96,opacity));
 #include <colorspace_fragment>
}`;
function volume(parent,{name,min,max,length,radius,kind,steps=36,order=4}){
 const dims=max.clone().sub(min),centre=min.clone().add(max).multiplyScalar(.5);
 const geo=new THREE.BoxGeometry(dims.x,dims.y,dims.z);geo.translate(centre.x,centre.y,centre.z);
 const eye={value:v3()},clip={value:new THREE.Matrix4()};
 const material=new THREE.ShaderMaterial({defines:{[kind]:1,STEPS:steps},uniforms:{uEye:eye,uClip:clip,uMin:{value:min},uMax:{value:max},uLength:{value:length},uRadius:{value:radius},uTime:{value:0}},vertexShader:VERTEX,fragmentShader:VOLUME,
  transparent:true,side:THREE.BackSide,depthTest:true,depthWrite:false,blending:kind==='ION'||kind==='COMA'?THREE.AdditiveBlending:THREE.NormalBlending,toneMapped:false});
 const mesh=new THREE.Mesh(geo,material);mesh.name=name;mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.renderOrder=order;
 const inv=new THREE.Matrix4(),cameraPoint=v3();
 mesh.onBeforeRender=(_r,_s,camera)=>{inv.copy(mesh.matrixWorld).invert();camera.getWorldPosition(cameraPoint);eye.value.copy(cameraPoint).applyMatrix4(inv);clip.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);};
 parent.add(mesh);return {mesh,material};
}
function radialTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.24,'rgba(255,255,255,.75)');g.addColorStop(.66,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);
 return new THREE.CanvasTexture(canvas);
}
function dustPoints(parent,length,radius,map){
 const count=10500,r=rng(210348),p=new Float32Array(count*3),seed=new Float32Array(count);
 for(let i=0;i<count;i++){const a=r()*TAU,rr=Math.sqrt(r())*.91;p.set([Math.cos(a)*rr,r(),Math.sin(a)*rr],i*3);seed[i]=r();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aSeed',new THREE.BufferAttribute(seed,1));
 const m=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uLength:{value:length},uRadius:{value:radius},uMap:{value:map}},transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending,
 vertexShader:`attribute float aSeed;uniform float uTime,uLength,uRadius;varying float vA,vWarm;
 void main(){
 float t=fract(position.y+uTime*(.007+.009*aSeed));float w=uRadius*.42+2.15*pow(t,.72);
 vec2 p=position.xz+w*.035*vec2(sin(t*27.+aSeed*23.+uTime*.19),cos(t*19.+aSeed*43.+uTime*.14));
 p=p*vec2(w,w*.65)+vec2(4.05*pow(t,1.56),-.70*t*t);
 vec4 mv=modelViewMatrix*vec4(p.x,t*uLength,p.y,1.);
 vA=smoothstep(0.,.022,t)*(1.-smoothstep(.53,1.,t))*(.018+.080*pow(aSeed,2.));vWarm=aSeed;
 gl_Position=projectionMatrix*mv;gl_PointSize=clamp((5.+14.*aSeed)/max(.6,-mv.z),1.,3.8);
 }`,fragmentShader:`uniform sampler2D uMap;varying float vA,vWarm;
 void main(){float a=texture2D(uMap,gl_PointCoord).a*vA;if(a<.002)discard;gl_FragColor=vec4(mix(vec3(.76,.52,.29),vec3(1.26,1.13,.85),vWarm),a);
 #include <colorspace_fragment>
 }`});
 const points=new THREE.Points(g,m);points.name='Rosetta · 10’500 driftende Staubpartikel';points.frustumCulled=false;points.renderOrder=6;points.raycast=()=>{};parent.add(points);return {points,material:m};
}
// Sample actual exposed surface points, so the jets originate on the
// topography and stay attached even while the exhibit is rotated.
function makeJets(pivot,scene,bound,map){
 const r=rng(21072),ray=new THREE.Raycaster(),center=bound.getCenter(v3()),size=bound.getSize(v3()),reach=size.length()*2;
 const origins=[],directions=[];pivot.updateWorldMatrix(true,true);
 const dirs=[v3(.90,.38,.09),v3(.45,.85,.24),v3(-.5,.78,.38),v3(.22,.76,-.61),v3(-.8,.40,-.28),v3(.20,.33,.94),v3(.32,.2,-.91),v3(-.18,.96,-.18)];
 for(const d of dirs){
  d.normalize();ray.set(center.clone().addScaledVector(d,reach),d.clone().negate());
  const hit=ray.intersectObject(scene,true)[0];if(!hit)continue;
  const point=pivot.worldToLocal(hit.point.clone());const out=pivot.worldToLocal(hit.point.clone().add(d)).sub(point).normalize();origins.push(point);directions.push(out);
 }
 if(!origins.length)return null;
 const count=origins.length*360,p=new Float32Array(count*3),vel=new Float32Array(count*3),data=new Float32Array(count*3);
 for(let j=0;j<origins.length;j++){const dir=directions[j],right=v3().crossVectors(dir,Math.abs(dir.y)>.9?v3(1,0,0):v3(0,1,0)).normalize(),up=v3().crossVectors(dir,right);
  for(let i=0;i<360;i++){const k=j*360+i,a=r()*TAU,w=.09*Math.sqrt(r()),bend=right.clone().multiplyScalar(Math.cos(a)*w).addScaledVector(up,Math.sin(a)*w),origin=origins[j].clone().addScaledVector(dir,.013).addScaledVector(bend,.24);
   p.set(origin.toArray(),k*3);vel.set(dir.clone().add(bend).normalize().toArray(),k*3);data.set([r(),.38+.72*r(),r()],k*3);
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aDir',new THREE.BufferAttribute(vel,3));g.setAttribute('aData',new THREE.BufferAttribute(data,3));
 const m=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uMap:{value:map}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
 vertexShader:`attribute vec3 aDir,aData;uniform float uTime;varying float vA;
 void main(){float t=fract(aData.x+uTime*(.58+.40*aData.z));vec3 p=position+aDir*(t*aData.y);vec4 mv=modelViewMatrix*vec4(p,1.);vA=(1.-t)*(1.-t)*(.055+.14*aData.z);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((5.+12.*aData.z)/max(.55,-mv.z),1.0,12.);}`,
 fragmentShader:`uniform sampler2D uMap;varying float vA;void main(){float a=texture2D(uMap,gl_PointCoord).a*vA;if(a<.003)discard;gl_FragColor=vec4(.70,.95,1.38,a);
 #include <colorspace_fragment>
 }`});
 const points=new THREE.Points(g,m);points.name='Rosetta · aktive Gas- und Staubjets an der Oberfläche';points.frustumCulled=false;points.renderOrder=8;points.raycast=()=>{};pivot.add(points);return {points,material:m,count:origins.length};
}
function createTail(engine,root,pivot,scene,bounds){
 const center=bounds.getCenter(v3()),size=bounds.getSize(v3()),radius=Math.max(.40,Math.max(size.x,size.y,size.z)*.57);
 // Far corner opposite the comet table, not just the adjacent wall.
 const x=engine.roomHalfX??15,target=v3(-x+.76,7.12,14.4-.80),dir=target.clone().sub(center),length=dir.length();dir.normalize();
 const tail=new THREE.Group();tail.name='Rosetta · diagonaler volumetrischer Doppelschweif';root.add(tail);
 const base=tail.worldToLocal(center.clone());tail.position.copy(base);tail.quaternion.setFromUnitVectors(v3(0,1,0),dir);
 const R=radius*1.9,vols=[
  volume(tail,{name:'Rosetta · kugelförmige Koma',min:v3(-R,-R,-R),max:v3(R,R,R),length,radius:radius*1.40,kind:'COMA',steps:32,order:7}),
  volume(tail,{name:'Rosetta · bläulicher Ionenschweif (Volumen)',min:v3(-radius*2.1,0,-radius*2.1),max:v3(radius*2.1,length,radius*2.1),length,radius,kind:'ION',steps:64,order:5}),
  volume(tail,{name:'Rosetta · gekrümmter goldener Staubschweif (Volumen)',min:v3(-2.8,0,-3),max:v3(7.1,length,3),length,radius,kind:'DUST',steps:56,order:4})
 ];
 // Curve coordinate x should move toward the room centre and not leave the
 // ceiling: choose a mostly horizontal side vector by aligning local z to up.
 const right=v3().crossVectors(dir,v3(0,1,0)).normalize().negate();
 // x positive curves toward the centre of the room (negative z at far end).
 if(right.z>0)right.negate();
 const zAxis=v3().crossVectors(right,dir).normalize();
 tail.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,dir,zAxis));
 const map=radialTexture(),dust=dustPoints(tail,length,radius,map),jets=makeJets(pivot,scene,bounds,map);
 let t=0;
 function visible(v){tail.visible=v;if(jets)jets.points.visible=v;}
 visible(false);
 return {tail,length,target,vols,dust,jets,visible,update(dt){if(!tail.visible)return;t+=Math.min(.12,Math.max(0,dt));for(const v of vols)v.material.uniforms.uTime.value=t;dust.material.uniforms.uTime.value=t;if(jets)jets.material.uniforms.uTime.value=t;},dispose(){tail.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});tail.removeFromParent();if(jets){jets.points.removeFromParent();jets.points.geometry.dispose();jets.material.dispose();}map.dispose();}};
}
// Front-edge control, separate from the rotating deck. The 2-mm inset
// display and physical switch both use the normal laboratory pick system.
function consoleControl(engine,group,w,d,h,toggle){
 const control=new THREE.Group();control.name='Rosetta · bündige Modus-Konsole';control.position.set(.08,h+.002,d/2-.145);group.add(control);
 const bezel=mat(0x29373e,{roughness:.37,metalness:.72}),trim=mat(0x597078,{roughness:.38,metalness:.83});
 const width=Math.min(w-.30,2.65),depth=.278;
 control.add(box(width,.018,depth,bezel,0,.009,0));
 control.add(box(width-.048,.004,depth-.036,trim,0,.020,0));
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=252;
 const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,engine.renderer.capabilities.getMaxAnisotropy());
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(width-.42,.241),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
 screen.rotation.x=-Math.PI/2;screen.position.set(-.164,.023,0);control.add(screen);
 const switchX=width/2-.18;
 const ring=new THREE.Mesh(new THREE.CylinderGeometry(.089,.089,.018,40),trim);ring.position.set(switchX,.029,0);control.add(ring);
 const ringLit=new THREE.Mesh(new THREE.TorusGeometry(.073,.006,10,48),new THREE.MeshBasicMaterial({color:0x82d6ec,toneMapped:false}));ringLit.rotation.x=-Math.PI/2;ringLit.position.set(switchX,.043,0);control.add(ringLit);
 const rocker=new THREE.Mesh(new THREE.BoxGeometry(.089,.024,.081),mat(0x11191b,{roughness:.48,metalness:.36}));rocker.position.set(switchX,.047,0);control.add(rocker);
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(.062,.004,.014),new THREE.MeshBasicMaterial({color:0x9bdded,toneMapped:false}));stripe.position.set(0,.015,-.014);rocker.add(stripe);
 function refresh(sun){
  const bg=ctx.createLinearGradient(0,0,0,252);bg.addColorStop(0,'#11232b');bg.addColorStop(1,'#071116');ctx.fillStyle=bg;ctx.fillRect(0,0,2048,252);
  ctx.strokeStyle=sun?'#d0a65d':'#47869a';ctx.lineWidth=5;ctx.strokeRect(5,5,2038,242);
  ctx.fillStyle=sun?'#ffdb9b':'#9de5f9';ctx.font='700 60px system-ui';ctx.textBaseline='top';ctx.fillText(sun?'MODUS: SONNENNÄHE (3D-SCHWEIF)':'MODUS: KERN-ANSICHT',35,17,1830);
  ctx.fillStyle='#e2ecf0';ctx.font='500 43px system-ui';ctx.fillText('Massstab: Kometenschweife können 10–100 Mio. km lang sein.',35,101,1940);
  ctx.fillStyle='#acc2c8';ctx.font='500 38px system-ui';ctx.fillText('Im Labor stark verkürzt  ·  Taster: Modus wechseln',35,160,1940);
  ctx.fillStyle=sun?'#ffcf71':'#8de3f7';ctx.beginPath();ctx.arc(1975,53,16,0,TAU);ctx.fill();texture.needsUpdate=true;
  const color=sun?0xffc36a:0x8de3f7;ringLit.material.color.setHex(color);stripe.material.color.setHex(color);rocker.rotation.x=sun?.37:-.37;
 }
 engine.register(control,{solid:false,interactive:true,hoverHint:'Rosetta · Kern / Sonnennähe umschalten',onClick:toggle,interactionReach:3.2});
 return {control,refresh,dispose(){control.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});texture.dispose();control.removeFromParent();}};
}
export function createRosettaSwitch(engine,group,pivot,w,d,h,tableMaterials=[]){
 const root=group.parent,scene=engine.scene;let sun=false,ready=false,tail=null,records=[],canPresent=()=>true;
 // Only the three private table/turntable materials are affected. Leave the
 // light sources, kernel, plasma, dust, other exhibits and console untouched.
 const suppressTable={value:0};
 for(const m of new Set(tableMaterials)){
  const prior=m.onBeforeCompile,cache=m.customProgramCacheKey();
  m.onBeforeCompile=function(s,r){prior.call(this,s,r);s.uniforms.rosettaLocalTable=suppressTable;
   s.fragmentShader='uniform float rosettaLocalTable;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float localTablePeak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
    outgoingLight*=mix(1.,min(1.,.035/max(.0001,localTablePeak)),rosettaLocalTable);
    #include <opaque_fragment>`);
  };m.customProgramCacheKey=()=>cache+'-rosetta-table211';m.needsUpdate=true;
 }

 // Leave the existing exhibition spotlight alone in kernel mode. The sun
 // demonstration has its own controlled low-intensity key and fill.
 const localLights=new THREE.Group();localLights.name='Rosetta · Licht für Koma und Kern';localLights.visible=false;root.add(localLights);
 const key=new THREE.SpotLight(0xffe5bf,22,9,.39,.55,2),fill=new THREE.PointLight(0xa7cfff,4.0,4,2);
 localLights.add(key,key.target,fill);
 function refresh(){ui.refresh(sun);}
 function setSun(value){sun=!!value;suppressTable.value=sun?1:0;tail?.visible(sun);localLights.visible=sun;refresh();}
 function toggle(){if(!ready){engine.showInteractionNotice('Das Rosetta-Modell wird noch geladen.');return;}if(!sun&&!canPresent()){engine.showInteractionNotice('Beende zuerst den laufenden Einschlagversuch.');return;}setSun(!sun);}
 const ui=consoleControl(engine,group,w,d,h,toggle);
 refresh();
 // A render-scoped lighting transaction is independent of the existing
 // impact controller. No lasting changes to other exhibits' PBR materials,
 // their intensity/visibility or the renderer/quiz/mission state.
 function renderWithLighting(render){
  if(!sun||!ready||!canPresent())return render();
  const lights=[],materials=new Map(),hidden=[],uniforms=new Map(),baseEnv=scene.environmentIntensity;
  try{
   scene.traverse(o=>{
    if(o.isLight&&!localLights.children.includes(o)){lights.push([o,o.intensity]);o.intensity*=.018;}
    if(!o.isMesh||o===key.target)return;
    if(o.name==='Sichtbarer Spotlight-Lichtkegel'){hidden.push([o,o.visible]);o.visible=false;}
    for(let p=o;p;p=p.parent)if(p===group||p===tail.tail||p===localLights)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!materials.has(m)){
     const color=m.isMeshBasicMaterial&&m.color?m.color.clone():null,emissive=m.emissiveIntensity;
     const exposure=m.userData?.lunarExposure195;if(exposure&&!uniforms.has(exposure)){uniforms.set(exposure,exposure.value);exposure.value*=.035;}
     if(color)m.color.multiplyScalar(.045);if(emissive!==undefined)m.emissiveIntensity*=.018;
     if(color||emissive!==undefined)materials.set(m,{color,emissive});
    }
   });
   scene.environmentIntensity=baseEnv*.025;return render();
  }finally{
   for(const [o,i] of lights)o.intensity=i;for(const [o,v] of hidden)o.visible=v;for(const [u,v] of uniforms)u.value=v;
   for(const [m,s] of materials){if(s.color)m.color.copy(s.color);if(s.emissive!==undefined)m.emissiveIntensity=s.emissive;}
   scene.environmentIntensity=baseEnv;
  }
 }
 return {control:ui.control,toggle,get sun(){return sun;},get ready(){return ready;},get tail(){return tail;},get localLights(){return localLights;},setAvailability(fn){canPresent=fn;},prepareFrame(){if(sun&&!canPresent())setSun(false);},renderWithLighting,
 attach(model){
  if(ready)return;group.updateWorldMatrix(true,true);pivot.updateWorldMatrix(true,true);const inv=pivot.matrixWorld.clone().invert();
  model.traverse(mesh=>{if(mesh.isMesh){const transform=inv.clone().multiply(mesh.matrixWorld),original=mesh.material,m=nucleusMaterial(transform);records.push({mesh,original,mat:m});mesh.material=Array.isArray(original)?original.map(()=>m):m;}});
  const bounds=new THREE.Box3().setFromObject(model);tail=createTail(engine,root,pivot,model,bounds);
  const center=bounds.getCenter(v3()),dir=tail.target.clone().sub(center).normalize();
  // Local sunlight comes from the anti-tail side above the nucleus, angled
  // so that recesses remain readable. The in-room light is not a visible lamp.
  key.position.copy(center).addScaledVector(dir,-1.15).add(v3(0,2.25,0));key.position.x=Math.min((engine.roomHalfX??15)-.2,key.position.x);key.target.position.copy(center);
  fill.position.copy(center).add(v3(-.95,.65,1.20));ready=true;setSun(false);
 },update(dt){tail?.update(dt);},dispose(){setSun(false);tail?.dispose();for(const r of records){r.mesh.material=r.original;r.mat.dispose();}records=[];ui.dispose();localLights.removeFromParent();}};
}
