// 67P only. Independent visual layer; no changes to nucleus, controls,
// room lights, exhibits, geometry/materials, interaction or collision state.
import * as THREE from 'three';

const TAU=2*Math.PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
// One-AU teaching model. A common time/distance compression for both
// particle species (the nucleus itself is an enlarged exhibit).
const MU=1.32712440018e20,AU=149597870700;
const G=MU/(AU*AU),OMEGA=Math.sqrt(MU/(AU*AU*AU)),TIME_SCALE=180000;
const MODEL_G=3.5,SPACE_SCALE=MODEL_G/(G*TIME_SCALE*TIME_SCALE);
const VELOCITY_SCALE=SPACE_SCALE*TIME_SCALE,MODEL_OMEGA=OMEGA*TIME_SCALE;
// Ion pickup is represented by an effective anti-solar acceleration; not an
// MHD integration of the solar-wind electric/magnetic fields.
const ION_ACCEL=4.7,MEAN_DUST_ACCEL=MODEL_G*.56;

const NOISE=`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+10.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
// Three-dimensional simplex gradient noise, in local physical coordinates.
float snoise(vec3 v){
 const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
 vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
 vec3 g=step(x0.yzx,x0.xyz),l=1.-g,i1=min(g,l.zxy),i2=max(g,l.zxy);
 vec3 x1=x0-i1+C.xxx,x2=x0-i2+C.yyy,x3=x0-D.yyy;
 i=mod289(i);
 vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
 float n_=1./7.;vec3 ns=n_*D.wyz-D.xzx;
 vec4 j=p-49.*floor(p*ns.z*ns.z);
 vec4 x_=floor(j*ns.z),y_=floor(j-7.*x_);
 vec4 x=x_*ns.x+ns.yyyy,y=y_*ns.x+ns.yyyy,h=1.-abs(x)-abs(y);
 vec4 b0=vec4(x.xy,y.xy),b1=vec4(x.zw,y.zw);
 vec4 s0=floor(b0)*2.+1.,s1=floor(b1)*2.+1.,sh=-step(h,vec4(0.));
 vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy,a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);
 vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
 p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
 vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m*=m;
 return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float n01(vec3 p){return .5+.5*snoise(p);}
float fbm(vec3 p){return .56*n01(p)+.28*n01(p*2.07+11.3)+.16*n01(p*4.16-7.);}
float hsh(vec2 p){return fract(43758.5453*sin(dot(p,vec2(12.9898,78.233))));}
`;
const ROOM=`
float roomMask(vec3 p){
 vec3 q=(modelMatrix*vec4(p,1.)).xyz;
 // Soft loss only at the physical room boundary (not at an arbitrary plane
 // through the jet). No changes to the wall or its material.
 float d=min(min(q.x+14.92,14.92-q.x),min(q.z+16.71,14.31-q.z));
 d=min(d,min(q.y,7.70-q.y));
 return smoothstep(0.,.16,d);
}
`;
const VERTEX=`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const VOLUME=`
varying vec3 vP;
uniform vec3 uEye,uMin,uMax;uniform mat4 uClip,modelMatrix;
uniform float uTime,uLength,uRadius,uOmega,uDustA;
uniform vec3 uBlue,uPale,uWarm;
${NOISE}
${ROOM}
float tailEnd(float s){return 1.-smoothstep(.48,1.,s);}
float paraboloid(float y){
 // Closed bow at -1.4 R. The nose opens smoothly into the ion envelope,
 // and its distal cap tapers in density to zero at the opposite room corner.
 return uRadius*min(2.65,1.56*sqrt(max(0.,(y/uRadius+1.4)/1.4)));
}
float limb(vec3 normalLocal,vec3 ray){
 // dot(n_view,(0,0,1)) equals dot(n_local,-ray_local). The true
 // volumetric falloff is dominant; this only softens the outer limb.
 return pow(abs(dot(normalize(normalLocal),-ray)),2.8);
}
vec4 sampleMatter(vec3 p,vec3 ray){
 float R=uRadius,y=p.y,s=y/uLength,r=length(p),room=roomMask(p);
 if(room<=0.)return vec4(0.);
 #ifdef COMA
  if(y<=-1.4*R||r>3.15*R)return vec4(0.);
  float envelope=paraboloid(y),q=length(p.xz)/max(envelope,.0001);
  if(q>=1.||envelope<.0001)return vec4(0.);
  // Soft-core Haser parent-coma approximation: inverse-square falloff
  // for a spherical steady outflow, regularized at the nucleus.
  float core=.62*R,haser=(core*core)/(r*r+core*core);
  float shell=(1.-smoothstep(.70,1.,q))*(1.-smoothstep(2.05*R,3.13*R,r));
  vec3 surf=vec3(p.x,-1.56*1.56*R/2.8,p.z);
  shell*=mix(1.,.18+.82*limb(surf,ray),smoothstep(.48,1.,q));
  float cloud=.62+.38*fbm(p/(R*.31)+vec3(0.,-uTime*.15,0.));
  float front=smoothstep(-1.4*R,-1.18*R,y);
  // Low optical depth allows the real nucleus and landing site to read clearly.
  return vec4(mix(uPale,uWarm,.29),room*front*shell*haser*cloud*.25/R);
 #elif defined(ION)
  if(y<-.15*R||s>=1.)return vec4(0.);
  float t=max(0.,s);
  // The wide, faint coma feeds the straight, narrower plasma tail; no
  // detached cone apex and no bright straight central laser stripe.
  float w=R*(.91+1.13*pow(t,.64));
  // Slow, asymmetric changes of the outer plasma boundary, rather than
  // a constant circular searchlight beam.
  float irregular=.92+.17*n01(vec3(p.xz/(R*.85),y/(R*3.4)-uTime*.10));
  float q=length(p.xz)/(w*irregular);
  if(q>=1.19)return vec4(0.);
  float taper=tailEnd(t),start=smoothstep(-.15*R,1.0*R,y);
  vec2 xz=p.xz/w;
  float travel=y/(R*3.4)-uTime*.92;
  // Advected Alfvén-like travelling perturbations, transversely fine
  // simplex filaments, long coherence along the anti-solar axis.
  vec2 warp=xz+vec2(.13*snoise(vec3(xz*1.20,travel*.53)),.11*snoise(vec3(xz*1.05,travel*.63+19.)))*(.35+.65*t);
  warp+=.042*vec2(sin(travel*3.4+q*8.),cos(travel*2.7+q*11.));
  float str=fbm(vec3(warp*8.0,travel*.46));
  float threads=pow(smoothstep(.27,.81,str),2.6);
  float folds=pow(smoothstep(.18,.80,n01(vec3(warp*3.05,travel*.13+15.))),1.6);
  float waves=.50+.50*fbm(vec3(warp*4.8,travel*1.35+9.));
  float breakup=.45+.55*n01(vec3(warp*3.5,t*6.5-uTime*.16));
  float edge=(1.-smoothstep(.57,1.19,q))*exp(-1.75*q*q);
  vec3 grad=vec3(p.x,-w*.035,p.z);
  edge*=mix(1.,.19+.81*limb(grad,ray),smoothstep(.55,1.19,q));
  float rho=room*start*taper*edge*(.032+.54*folds*(.29+.71*threads)+.058*waves)*breakup*(.84-.38*t)/R;
  rho*=1.-.60*pow(abs(ray.y),4.);
  return vec4(mix(uBlue,uPale,clamp(.07+threads*.56+waves*.09,0.,1.)),rho);
 #else
  if(y<-.15*R||s>=1.)return vec4(0.);
  float t=max(s,0.),travel=sqrt(max(0.,2.*y/uDustA));
  // Leading local Kepler/Coriolis expansion for radiation-pressure
  // release: trailing offset = Omega * a * tau^3 / 3.
  float curve=uOmega*uDustA*travel*travel*travel/3.;
  float width=R*(.86+4.2*pow(t,.69))+.49*curve;
  vec2 q=(p.xz-vec2(curve,-.05*curve))/vec2(width,width*.63);
  float rr=length(q)/(.85+.24*fbm(vec3(q*2.8,t*6.-uTime*.06)));if(rr>=1.10)return vec4(0.);
  float edge=(1.-smoothstep(.57,1.10,rr))*exp(-1.9*rr*rr);
  float streak=fbm(vec3(q*4.8,t*8.-uTime*.10));
  float veil=.37+.63*fbm(vec3(q*2.1,t*4.6-uTime*.04+7.));
  float density=room*smoothstep(-.15*R,1.6*R,y)*tailEnd(t)*edge*(.043+.23*streak)*veil*(.84-.48*t)/R;
  density*=1.-.55*pow(abs(ray.y),4.);
  return vec4(uWarm*vec3(1.,.87+.10*streak,.72+.20*streak),density);
 #endif
}
void main(){
 vec3 ray=normalize(vP-uEye),inv=1./(sign(ray+vec3(1.e-7))*max(abs(ray),vec3(1.e-6)));
 vec3 lo=min((uMin-uEye)*inv,(uMax-uEye)*inv),hi=max((uMin-uEye)*inv,(uMax-uEye)*inv);
 float a=max(0.,max(lo.x,max(lo.y,lo.z))),b=min(hi.x,min(hi.y,hi.z));
 if(b<=a)discard;
 float split=b;int countA=STEPS;
 #ifndef COMA
 // Finer coverage where the beam transitions from the inner coma.
 if(abs(ray.y)>1.e-5){
  float plane=(uRadius*3.3-uEye.y)/ray.y;
  if(plane>a+.03&&plane<b-.03){
   split=plane;bool nearFirst=(uEye.y+ray.y*a)<uRadius*3.3;
   float wa=(split-a)*(nearFirst?3.5:1.),wb=(b-split)*(nearFirst?1.:3.5);
   countA=int(clamp(float(STEPS)*wa/(wa+wb),8.,float(STEPS)-8.));
  }
 }
 #endif
 float dsA=(split-a)/float(countA),dsB=countA<STEPS?(b-split)/float(STEPS-countA):0.;
 float jitter=.24+.52*hsh(gl_FragCoord.xy),op=0.,first=-1.;
 vec3 c=vec3(0.);
 for(int i=0;i<STEPS;i++){
  bool near=i<countA;float ds=near?dsA:dsB;
  float d=near?a+(float(i)+jitter)*ds:split+(float(i-countA)+jitter)*ds;
  vec4 cell=sampleMatter(uEye+ray*d,ray);
  if(cell.a<.00015)continue;
  if(first<0.)first=d;
  float alpha=1.-exp(-cell.a*ds);
  c+=(1.-op)*cell.rgb*alpha;op+=(1.-op)*alpha;
  if(op>.94)break;
 }
 if(first<0.||op<.0018)discard;
 vec4 clip=uClip*vec4(uEye+ray*first,1.);
 gl_FragDepth=clamp(clip.z/clip.w*.5+.5,0.,1.);
 // Keep optical depth in the exhibit's photographic range. In particular,
 // an end-on view must still reveal the true 67P topography.
 float closest=length(uEye+ray*max(0.,-dot(uEye,ray)));
 float nucleusSight=1.-smoothstep(.57*uRadius,1.06*uRadius,closest);
 #ifdef COMA
 float limit=mix(.19,.085,nucleusSight);
 #elif defined(ION)
 float limit=mix(mix(.52,.20,pow(abs(ray.y),3.)),.065,nucleusSight);
 #else
 float limit=mix(mix(.33,.16,pow(abs(ray.y),3.)),.047,nucleusSight);
 #endif
 // Continuous optical-depth compression; prevents hard saturated edges.
 float displayAlpha=limit*(1.-exp(-op/max(limit,.001)));
 gl_FragColor=vec4(c/max(op,.0001),displayAlpha);
 #include <colorspace_fragment>
}`;

function volume(parent,{name,min,max,length,radius,kind,steps,order}){
 const size=max.clone().sub(min),center=min.clone().add(max).multiplyScalar(.5);
 // Closed bounding volume for the implicit rotational paraboloid density.
 const geo=new THREE.BoxGeometry(size.x,size.y,size.z);geo.translate(center.x,center.y,center.z);
 const material=new THREE.ShaderMaterial({defines:{[kind]:1,STEPS:steps},uniforms:{
  uEye:{value:V()},uClip:{value:new THREE.Matrix4()},uMin:{value:min},uMax:{value:max},
  uLength:{value:length},uRadius:{value:radius},uTime:{value:0},
  uOmega:{value:MODEL_OMEGA},uDustA:{value:MEAN_DUST_ACCEL},
  uBlue:{value:new THREE.Color(0x4da6ff)},uPale:{value:new THREE.Color(0xcce6ff)},uWarm:{value:new THREE.Color(0xfff2d6)}},
  vertexShader:VERTEX,fragmentShader:VOLUME,side:THREE.BackSide,transparent:true,depthWrite:false,depthTest:true,
  blending:kind==='DUST'?THREE.NormalBlending:THREE.AdditiveBlending,toneMapped:false});
 const mesh=new THREE.Mesh(geo,material);mesh.name=name;mesh.renderOrder=order;mesh.frustumCulled=false;mesh.raycast=()=>{};
 const inv=new THREE.Matrix4(),eye=V();
 mesh.onBeforeRender=(_r,_s,camera)=>{inv.copy(mesh.matrixWorld).invert();camera.getWorldPosition(eye);material.uniforms.uEye.value.copy(eye).applyMatrix4(inv);
  material.uniforms.uClip.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);};
 parent.add(mesh);return {mesh,material};
}

function radialMap(){
 const c=document.createElement('canvas');c.width=c.height=64;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.74)');
 g.addColorStop(.64,'rgba(255,255,255,.20)');g.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);
}

// Face centroids, exact barycentric surface samples and geometric normals
// from the original high-poly 67P GLB; model is read-only. Area-weighted
// subsampling limits the work once at attach, not every frame.
function surfaceCandidates(pivot,model,localCenter,localRadius){
 pivot.updateWorldMatrix(true,true);
 const inv=pivot.matrixWorld.clone().invert(),A=V(),B=V(),C=V(),ab=V(),ac=V(),c=V(),n=V(),radial=V();
 const bound=new THREE.Box3(),list=[],faces=[];
 model.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position){const g=o.geometry,p=g.attributes.position;
  faces.push({o,g,p,count:Math.floor((g.index?.count??p.count)/3)});
  g.computeBoundingBox();bound.union(g.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));
 }});
 const size=bound.getSize(V()),axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z';
 const total=faces.reduce((s,f)=>s+f.count,0),stride=Math.max(1,Math.floor(total/22000)),random=rng(21567);
 for(const {o,g,p,count} of faces){
  const m=inv.clone().multiply(o.matrixWorld),normalMatrix=new THREE.Matrix3().getNormalMatrix(m),normal=g.attributes.normal;
  for(let f=0;f<count;f+=stride){
   const j=Math.min(count-1,f+Math.floor(random()*stride))*3,idx=k=>g.index?g.index.getX(j+k):j+k;
   const i0=idx(0),i1=idx(1),i2=idx(2);
   A.fromBufferAttribute(p,i0).applyMatrix4(m);B.fromBufferAttribute(p,i1).applyMatrix4(m);C.fromBufferAttribute(p,i2).applyMatrix4(m);
   ab.subVectors(B,A);ac.subVectors(C,A);n.crossVectors(ab,ac);const area=n.length()*.5;if(area<1.e-11)continue;n.normalize();
   if(normal){const outward=V().fromBufferAttribute(normal,i0).applyMatrix3(normalMatrix);if(n.dot(outward)<0)n.negate();}
   // Concavity proxy: low radial height near the long-axis midpoint,
   // and inward-facing or tangential terrain recesses along the neck.
   c.copy(A).add(B).add(C).multiplyScalar(1/3);radial.subVectors(c,localCenter);
   const along=Math.abs(radial[axis])/(Math.max(.001,size[axis])*.5);
   radial[axis]=0;const radialLength=radial.length()/Math.max(localRadius,.001);
   const recess=radial.lengthSq()>.00001?1-clamp(Math.abs(n.dot(radial.normalize())),0,1):.6;
   const neck=Math.exp(-Math.pow(along/.43,2))*clamp(1.34-1.25*radialLength,.15,1.0);
   list.push({a:A.clone(),b:B.clone(),c:C.clone(),normal:n.clone(),center:c.clone(),weight:area*(1+4.6*neck+1.1*recess),neck});
  }
 }
 return list;
}
const PARTICLE_VS=`
attribute vec3 aVelocity;
attribute vec4 aLife; // birth, max age, anti-solar acceleration, random seed
uniform float uTime,uOmega,uPx,uRadius,uLength;uniform vec3 uEye;
varying float vAlpha,vHot,vAge;
${ROOM}
void main(){
 float elapsed=max(0.,uTime-aLife.x),age=elapsed/aLife.y,accel=aLife.z;
 // Continuous, analytic solution. No path strips, turn-around teleport,
 // reset at a fixed plane, or abrupt truncation at the jet/coma transition.
 vec3 p=position+aVelocity*elapsed+vec3(0.,.5*accel*elapsed*elapsed,0.);
 #ifdef DUST
  // Leading-order in Omega*t of the relative Kepler trajectory in a
  // local co-rotating orbital frame. Anti-solar radial motion above is
  // the explicit constant-radiation-pressure solution.
  p.x+=uOmega*(aVelocity.y*elapsed*elapsed+accel*elapsed*elapsed*elapsed/3.);
  p.z-=.05*uOmega*accel*elapsed*elapsed*elapsed/3.;
 #endif
 float fade=smoothstep(0.,.10,age)*(1.-smoothstep(.70,1.,age));
 float near=1.-smoothstep(1.0*uRadius,3.4*uRadius,length(p));
 #ifdef DUST
  vAlpha=fade*(.021+.043*aLife.w)*(.65+.35*near);
  float size=.008+.024*aLife.w*aLife.w;
 #else
  // Fine, diffuse gas emission, becoming blue as the stream is ionized.
  // Lower the scattered-particle opacity away from the core, never kill
  // a particle at the transition: the volume and particles overlap.
  vAlpha=fade*(.014+.064*aLife.w)*(.27+.73*near);
  float size=.010+.027*aLife.w*aLife.w;
 #endif
 vec3 viewRay=normalize(p-uEye);
 float closest=length(uEye+viewRay*max(0.,-dot(uEye,viewRay)));
 vAlpha*=roomMask(p)*mix(.28,1.,smoothstep(.55*uRadius,1.05*uRadius,closest));
 vHot=near;vAge=age;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(size*uPx/max(.45,-mv.z),1.,12.);
}`;
const PARTICLE_FS=`
uniform sampler2D uMap;uniform vec3 uBlue,uPale,uWarm;
varying float vAlpha,vHot,vAge;
void main(){
 float a=texture2D(uMap,gl_PointCoord).a*vAlpha;if(a<.0012)discard;
 #ifdef DUST
 vec3 color=uWarm;
 #else
 vec3 color=mix(mix(uBlue,uPale,.43),uPale,vHot*.78);
 #endif
 gl_FragColor=vec4(color,a);
 #include <colorspace_fragment>
}`;
function emittedPoints(tail,{name,count,kind,map,radius,length,random,sample}){
 const origins=new Float32Array(count*3),velocities=new Float32Array(count*3),life=new Float32Array(count*4);
 const geometry=new THREE.BufferGeometry();
 const attributes=[
  ['position',origins,3],['aVelocity',velocities,3],['aLife',life,4]
 ].map(([key,arr,n])=>{const a=new THREE.BufferAttribute(arr,n).setUsage(THREE.DynamicDrawUsage);geometry.setAttribute(key,a);return a;});
 const uniforms={uTime:{value:0},uOmega:{value:MODEL_OMEGA},uPx:{value:700},uRadius:{value:radius},uLength:{value:length},uMap:{value:map},uEye:{value:V()},
  uBlue:{value:new THREE.Color(0x4da6ff)},uPale:{value:new THREE.Color(0xcce6ff)},uWarm:{value:new THREE.Color(0xfff2d6)}};
 const material=new THREE.ShaderMaterial({defines:{[kind]:1},uniforms,vertexShader:PARTICLE_VS,fragmentShader:PARTICLE_FS,transparent:true,toneMapped:false,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending});
 const points=new THREE.Points(geometry,material);points.name=name;points.frustumCulled=false;points.raycast=()=>{};points.renderOrder=kind==='DUST'?6:8;tail.add(points);
 const viewport=new THREE.Vector2(),eye=V(),inv=new THREE.Matrix4();points.onBeforeRender=(renderer,_s,camera)=>{renderer.getDrawingBufferSize(viewport);uniforms.uPx.value=.5*viewport.y*camera.projectionMatrix.elements[5];camera.getWorldPosition(eye);uniforms.uEye.value.copy(eye).applyMatrix4(inv.copy(points.matrixWorld).invert());};
 const P=V(),N=V(),U=V(),W=V(),D=V();
 function seed(i,clock,prewarm){
  sample(P,N,random);
  // Normal-directed launch, with a small isotropic thermal angular spread.
  U.crossVectors(N,Math.abs(N.y)>.9?V(1,0,0):V(0,1,0)).normalize();W.crossVectors(N,U);
  const phi=random()*TAU,spread=(kind==='DUST'?.23:.145)*Math.sqrt(random());
  D.copy(N).addScaledVector(U,Math.cos(phi)*spread).addScaledVector(W,Math.sin(phi)*spread).normalize();
  const speed=(kind==='DUST'?(120+170*random()):(410+205*random()))*VELOCITY_SCALE;
  D.multiplyScalar(speed);
  // beta = F_rad/F_grav; a=beta*GM_sun/r^2 in physical units.
  const beta=.24+.72*Math.pow(random(),.83);
  const a=kind==='DUST'?MODEL_G*beta:ION_ACCEL*(.91+.19*random());
  // Root of y(t)=y0+vy*t+0.5*a*t^2 at the end of the room.
  // The final 30% fades gradually, so no particle hits a hard end plane.
  const end=length*(.92+.075*random());
  const age=(-D.y+Math.sqrt(D.y*D.y+2*a*Math.max(.01,end-P.y)))/a;
  origins.set(P.toArray(),3*i);velocities.set(D.toArray(),3*i);
  life.set([clock-(prewarm?random()*age:0),age,a,random()],4*i);
 }
 function reset(clock){for(let i=0;i<count;i++)seed(i,clock,true);attributes.forEach(a=>a.needsUpdate=true);uniforms.uTime.value=clock;}
 function update(clock){
  uniforms.uTime.value=clock;
  let first=count,last=-1;
  for(let i=0;i<count;i++)if(clock>=life[i*4]+life[i*4+1]){seed(i,clock,false);first=Math.min(first,i);last=Math.max(last,i);}
  if(last>=first)for(const a of attributes){a.clearUpdateRanges();a.addUpdateRange(first*a.itemSize,(last-first+1)*a.itemSize);a.needsUpdate=true;}
 }
 return {points,material,reset,update};
}

export function createTail(engine,root,pivot,model,bounds){
 const center=bounds.getCenter(V()),size=bounds.getSize(V()),R=Math.max(.38,Math.max(size.x,size.y,size.z)*.57);
 // Interior boundaries of the actual Level 5 room. Pick the maximally
 // distant upper corner; the anti-solar direction is its unit vector.
 const corners=[];for(const x of [-14.92,14.92])for(const z of [-16.71,14.31])corners.push(V(x,7.70,z));
 corners.sort((a,b)=>b.distanceToSquared(center)-a.distanceToSquared(center));
 const target=corners[0],dir=target.clone().sub(center).normalize(),length=target.distanceTo(center);
 const sun=dir.clone().negate(),tail=new THREE.Group();tail.name='Rosetta · physikalische Koma und Doppelschweif 215';root.add(tail);
 const worldRight=V().crossVectors(dir,V(0,1,0)).normalize().negate();
 // The orbital trailing direction is chosen towards the room interior.
 if(worldRight.z>0)worldRight.negate();
 const zAxis=V().crossVectors(worldRight,dir).normalize(),worldQ=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(worldRight,dir,zAxis));
 root.updateWorldMatrix(true,false);tail.position.copy(root.worldToLocal(center.clone()));
 tail.quaternion.copy(root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(worldQ));tail.updateWorldMatrix(true,false);
 const curveEnd=MODEL_OMEGA*MEAN_DUST_ACCEL*Math.pow(Math.sqrt(2*length/MEAN_DUST_ACCEL),3)/3;
 const vols=[
  volume(tail,{name:'67P · Haser-Koma / Rotationsparaboloid',min:V(-3.2*R,-1.4*R,-3.2*R),max:V(3.2*R,3.2*R,3.2*R),length,radius:R,kind:'COMA',steps:38,order:7}),
  volume(tail,{name:'67P · gerader Ionenschweif mit advectierten Filamenten',min:V(-2.9*R,-.15*R,-2.9*R),max:V(2.9*R,length,2.9*R),length,radius:R,kind:'ION',steps:60,order:5}),
  volume(tail,{name:'67P · beta-abhängiger Staubschweif',min:V(-5.5*R,-.15*R,-5.3*R),max:V(curveEnd*1.8+6.7*R,length,5.3*R),length,radius:R,kind:'DUST',steps:48,order:4})
 ];
 const localCenter=pivot.worldToLocal(center.clone()),worldScale=pivot.getWorldScale(V()),localR=R/Math.max(.0001,worldScale.x);
 const candidates=surfaceCandidates(pivot,model,localCenter,localR);
 const map=radialMap(),random=rng(21519),sites=[],matrix=new THREE.Matrix4(),normMatrix=new THREE.Matrix3(),relQ=new THREE.Quaternion(),lastQ=new THREE.Quaternion();
 const n=V(),p=V(),sunLocal=V(),active=[],cdf=[];
 let total=0,clock=0,initialized=false;
 function chooseSites(){
  // Surface normals are transformed to the independent tail frame.
  // Sun = local -Y (anti-solar +Y). Re-evaluate when the exhibit rotates;
  // already emitted particles keep their original world-oriented trajectory.
  pivot.updateWorldMatrix(true,false);tail.updateWorldMatrix(true,false);
  matrix.copy(tail.matrixWorld).invert().multiply(pivot.matrixWorld);normMatrix.getNormalMatrix(matrix);
  relQ.setFromRotationMatrix(new THREE.Matrix4().extractRotation(matrix));lastQ.copy(relQ);
  sunLocal.set(0,-1,0);
  active.length=cdf.length=0;total=0;
  for(const f of candidates){
   n.copy(f.normal).applyMatrix3(normMatrix).normalize();
   const facing=n.dot(sunLocal);
   if(facing<=.15)continue;
   // Area, solar flux and concave/neck preference.
   total+=f.weight*(.12+facing*facing*1.7);active.push(f);cdf.push(total);
  }
  sites.length=0;
  const find=()=>{const k=random()*total;let a=0,b=cdf.length-1;while(a<b){const m=(a+b)>>1;if(cdf[m]<k)a=m+1;else b=m;}return active[a];};
  for(let i=0;i<22&&active.length;i++){
   let f=null;
   for(let attempt=0;attempt<16;attempt++){f=find();if(sites.every(s=>s.center.distanceToSquared(f.center)>(localR*.12)**2))break;}
   sites.push(f);
  }
 }
 function sample(P,N,r){
  // Fallback only for a malformed/empty GLB: no invented outward jets.
  if(!sites.length){P.set(0,0,0);N.set(0,-1,0);return;}
  const f=sites[Math.floor(r()*sites.length)];
  const a=1-Math.sqrt(r()),b=(1-a)*r(),c=1-a-b;
  // Strictly on the selected real mesh triangle; no radial offset.
  P.copy(f.a).multiplyScalar(a).addScaledVector(f.b,b).addScaledVector(f.c,c).applyMatrix4(matrix);
  N.copy(f.normal).applyMatrix3(normMatrix).normalize();
  if(N.y>=-.15){ // Rotation since the site cache was built: select a currently illuminated face.
   const f2=active.find(f=>n.copy(f.normal).applyMatrix3(normMatrix).normalize().y<-.15);
   if(f2){P.copy(f2.center).applyMatrix4(matrix);N.copy(f2.normal).applyMatrix3(normMatrix).normalize();}
  }
 }
 chooseSites();
 const dust=emittedPoints(tail,{name:'67P · 14’000 beta-abhängige Staubkörner',count:14000,kind:'DUST',map,radius:R,length,random,sample});
 const jets=emittedPoints(tail,{name:'67P · 7’200 Tagseiten-Jetpartikel mit kontinuierlicher Umlenkung',count:7200,kind:'GAS',map,radius:R,length,random,sample});
 Object.defineProperty(jets,'count',{get:()=>sites.length});
 function visible(v){
  tail.visible=v;
  if(v){chooseSites();if(!initialized){dust.reset(clock);jets.reset(clock);initialized=true;}}
  dust.points.visible=jets.points.visible=v&&sites.length>0;
 }
 visible(false);
 return {tail,target,length,dir,sun,vols,dust,jets,
  // Read-only diagnostics for regression/physics tests.
  get diagnostics(){return {radius:R,sites:sites.length,candidates:candidates.length,active:active.length,
   antiSun:dir.toArray(),sun:sun.toArray(),scale:{time:TIME_SCALE,distance:SPACE_SCALE,omega:MODEL_OMEGA},
   minFacing:sites.length?Math.min(...sites.map(f=>-n.copy(f.normal).applyMatrix3(normMatrix).normalize().y)):null};},
  visible,update(dt){
   if(!tail.visible)return;
   clock+=Math.max(0,Math.min(.2,dt));
   pivot.updateWorldMatrix(true,false);matrix.copy(tail.matrixWorld).invert().multiply(pivot.matrixWorld);normMatrix.getNormalMatrix(matrix);
   relQ.setFromRotationMatrix(new THREE.Matrix4().extractRotation(matrix));
   if(relQ.angleTo(lastQ)>.12||sites.some(f=>n.copy(f.normal).applyMatrix3(normMatrix).normalize().y>=-.15))chooseSites();
   for(const v of vols)v.material.uniforms.uTime.value=clock;
   dust.update(clock);jets.update(clock);
  },
  dispose(){tail.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});tail.removeFromParent();map.dispose();sites.length=active.length=candidates.length=0;}
 };
}
