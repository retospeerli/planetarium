// Thermal visualisation only. The approved terrain, textures, forest, impact
// clock and geological weathering remain owned by impact-world.js.
import {THREE} from './engine.js?v=5.25';
import {IMPACT_R,FIELD_SIZE,scaledGravity,ballistic,random,smooth,clamp} from './impact-physics.js?v=1.88';
import {ejectaAngle,boundedRange,travelLimit,launchVelocity,flightVelocity,apexTime,descendingContact} from './impact-motion205.js';
import {onMoonField,lunarRange,lunarLaunch,lunarGround,offFieldLife} from './lunar-ejecta208.js?v=2.09';
const TAU=Math.PI*2,H=FIELD_SIZE/2,PROFILE=96,RINGS=14;
export const MELT_BURST=0.78;
const SHARDS=3600;
const mix=(a,b,t)=>a+(b-a)*t;
const GLSL=`
float tmHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float tmNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tmHash(i),tmHash(i+vec2(1,0)),f.x),mix(tmHash(i+vec2(0,1)),tmHash(i+1.),f.x),f.y);}
float tmFbm(vec2 p){return .56*tmNoise(p)+.28*tmNoise(p*2.07+9.7)+.12*tmNoise(p*4.1-22.);}
float tmCracks(vec2 p){
 vec2 a=floor(p),f=fract(p);float d1=8.,d2=8.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 g=vec2(float(i),float(j));vec2 v=g+vec2(tmHash(a+g),tmHash(a+g+41.7))-f;float d=dot(v,v);if(d<d1){d2=d1;d1=d;}else d2=min(d2,d);}
 return 1.-smoothstep(.025,.075,sqrt(d2)-sqrt(d1));
}`;
// Approximation to incandescent blackbody chromaticity in linear RGB.
// Emission intensity separately follows a monotonic radiative cooling curve.
const BLACKBODY=[
 [800,1,.003,.0002],[1100,1,.014,.0005],[1500,1,.066,.002],
 [1900,1,.17,.009],[2400,1,.32,.05],[3000,1,.49,.15],
 [3800,1,.68,.36],[4600,1,.83,.63]
];
function emission(T,intensity,out){
 let lo=BLACKBODY[0],hi=BLACKBODY.at(-1);
 for(let j=1;j<BLACKBODY.length;j++){if(T<=BLACKBODY[j][0]){lo=BLACKBODY[j-1];hi=BLACKBODY[j];break;}}
 const t=clamp((T-lo[0])/(hi[0]-lo[0]));
 out.setRGB(mix(lo[1],hi[1],t)*intensity,mix(lo[2],hi[2],t)*intensity,mix(lo[3],hi[3],t)*intensity);return out;
}
function makeProfile(){
 const buf=new Float32Array(PROFILE*4);
 const texture=new THREE.DataTexture(buf,PROFILE,1,THREE.RGBAFormat,THREE.FloatType);
 texture.minFilter=texture.magFilter=THREE.NearestFilter;texture.wrapS=THREE.RepeatWrapping;texture.generateMipmaps=false;texture.needsUpdate=true;
 return {buf,texture,mean:0,bottom:0};
}
function sampleRim(profile,height,formation,radius=IMPACT_R){
 const rad=radius*(.13+.87*smooth(0,1,formation));let sum=0,low=height(0,0);
 for(let i=0;i<PROFILE;i++){
  const a=TAU*i/PROFILE,c=Math.cos(a),s=Math.sin(a);let best=-Infinity,rr=rad;
  // Search the surveyed or simulated crest, not a guessed spherical bowl.
  for(let j=0;j<=24;j++){const r=rad*(.78+.40*j/24),y=height(c*r,s*r);if(y>best){best=y;rr=r;}}
  const k=i*4;profile.buf[k]=rr;profile.buf[k+1]=best;profile.buf[k+2]=0;profile.buf[k+3]=1;sum+=best;
  low=Math.min(low,height(c*rr*.25,s*rr*.25),height(c*rr*.5,s*rr*.5));
 }
 profile.mean=sum/PROFILE;profile.bottom=low;profile.texture.needsUpdate=true;
}
function rimAt(profile,a){
 const t=((a/TAU%1+1)%1)*PROFILE,i=Math.floor(t),j=(i+1)%PROFILE,f=t-i;
 return {r:mix(profile.buf[i*4],profile.buf[j*4],f),y:mix(profile.buf[i*4+1],profile.buf[j*4+1],f)};
}
function poolY(profile,rim,u,t){return mix(profile.mean+.032,rim.y+.014,smooth(.65,1,u))+.030*(1-u*u)+.012*Math.sin(u*17+t*20)*Math.sin(u*23-t*13)*(1-u);}
function makePool(field,profile){
 const xyz=new Float32Array((RINGS+1)*(PROFILE+1)*3),ix=[];
 for(let j=0;j<RINGS;j++)for(let i=0;i<PROFILE;i++){
  const a=j*(PROFILE+1)+i,b=a+PROFILE+1;ix.push(a,b,a+1,a+1,b,b+1);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(xyz,3).setUsage(THREE.DynamicDrawUsage));g.setIndex(ix);
 const time={value:0},mat=new THREE.MeshStandardMaterial({color:0xe9a94c,emissive:new THREE.Color(1,.75,.39),emissiveIntensity:6.8,roughness:.36,metalness:.05,side:THREE.DoubleSide});
 mat.customProgramCacheKey=()=> 'white-hot-crater-filling202';
 mat.onBeforeCompile=s=>{
  s.uniforms.tmTime=time;
  s.vertexShader='varying vec2 tmXY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntmXY=position.xz;');
  s.fragmentShader='varying vec2 tmXY;uniform float tmTime;\n'+GLSL+'\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   vec2 q=tmXY*5.3;float n=tmFbm(q+vec2(tmTime*.35,-tmTime*.26));float cells=tmNoise(q*2.4+vec2(n*2.4,-n*2.));
   float edge=smoothstep(${(IMPACT_R*.65).toFixed(3)},${(IMPACT_R*1.06).toFixed(3)},length(tmXY));
   totalEmissiveRadiance*=mix(vec3(.34,.24,.10),vec3(.85,.81,.67),smoothstep(.22,.76,n*.6+cells*.4))*mix(1.,.56,edge);
  `);
 };
 const mesh=new THREE.Mesh(g,mat);mesh.name='202 · Weissglühende Kraterfüllung';mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};field.add(mesh);
 function update(t){
  time.value=t;
  for(let j=0;j<=RINGS;j++)for(let i=0;i<=PROFILE;i++){
   const a=TAU*(i%PROFILE)/PROFILE,u=j/RINGS,rim={r:profile.buf[(i%PROFILE)*4],y:profile.buf[(i%PROFILE)*4+1]},r=rim.r*u*.997;
   const k=(j*(PROFILE+1)+i)*3;xyz[k]=Math.cos(a)*r;xyz[k+1]=poolY(profile,rim,u,t);xyz[k+2]=Math.sin(a)*r;
  }
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();
 }
 return {mesh,update,dispose(){mesh.removeFromParent();g.dispose();mat.dispose();}};
}
function makeWallGlow(field,groundGeo,profile){
 const uniforms={tmProfile:{value:profile.texture},tmBottom:{value:0},tmAge:{value:0},tmActive:{value:0}};
 const material=new THREE.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4,blending:THREE.AdditiveBlending,toneMapped:false,
  vertexShader:`varying vec3 tp;void main(){tp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tmProfile;uniform float tmBottom,tmAge,tmActive;varying vec3 tp;${GLSL}
  void main(){
   float a=fract(atan(tp.z,tp.x)/6.283185307+1.)*${PROFILE.toFixed(1)};
   float i=floor(a),f=fract(a);
   vec2 crest=mix(texture2D(tmProfile,vec2((i+.5)/${PROFILE.toFixed(1)},.5)).rg,texture2D(tmProfile,vec2((mod(i+1.,${PROFILE.toFixed(1)})+.5)/${PROFILE.toFixed(1)},.5)).rg,f);
   float r=length(tp.xz)/max(.01,crest.x);
   float inside=1.-smoothstep(.982,1.008,r);
   if(inside<.001)discard;
   float depth=clamp((crest.y-tp.y)/max(.08,crest.y-tmBottom),0.,1.);
   // A depth-dependent cooling front: exposed crest first, then walls,
   // then the insulated lowest floor. Time is illustrative model time.
   float begin=mix(5.,16.,depth),end=mix(42.,67.,depth);
   float heat=1.-smoothstep(begin,end,tmAge);
   if(heat<.003)discard;
   vec2 p=tp.xz*8.8+vec2(tp.y*3.1,-tp.y*2.7);
   vec2 warp=vec2(tmFbm(p*.46+19.),tmFbm(p*.51-13.));
   float crack=tmCracks(p+warp*2.2)*(.65+.35*tmNoise(p*3.1));
   float fine=tmCracks(p*2.4+warp*3.)*.32;
   float m=tmFbm(tp.xz*7.1+vec2(tp.y*4.,15.));
   float energy=pow(heat,1.25)*(.42+.28*m+2.1*crack+.45*fine);
   vec3 col=vec3(1.,mix(.018,.24,pow(heat,.72)),mix(.0005,.017,heat));
   col+=crack*heat*vec3(.19,.12,.027);
   gl_FragColor=vec4(col*energy,inside*tmActive);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 });
 const mesh=new THREE.Mesh(groundGeo,material);mesh.name='202 · Thermische Glut der gesamten Kraterinnenwand';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=1;mesh.raycast=()=>{};field.add(mesh);
 return {mesh,update(t){mesh.visible=t>=0&&t<67;uniforms.tmBottom.value=profile.bottom;uniforms.tmAge.value=Math.max(0,t);uniforms.tmActive.value=mesh.visible?1:0;},dispose(){mesh.removeFromParent();material.dispose();}};
}
function makeShards(field,kind,profile,height,{bounds,floorY,onLunarLanding=()=>{}}={}){
 const earth=kind==='earth',g=scaledGravity(kind),drag=earth?.10:0,r=random(202831);
 const geometry=new THREE.IcosahedronGeometry(1,0),p=geometry.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.19*Math.sin(x*17+y*11+z*13);p.setXYZ(i,x*n,y*n*.72,z*n);}
 geometry.computeVertexNormals();
 const heatAttr=new THREE.InstancedBufferAttribute(new Float32Array(SHARDS*3),3).setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('tmHeat',heatAttr);
 const mat=new THREE.MeshStandardMaterial({color:0x33251f,emissive:0xffffff,emissiveIntensity:8.0,roughness:.86,metalness:.07,flatShading:true});
 mat.customProgramCacheKey=()=> 'molten-ejecta202';
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 tmHeat;varying vec3 vTmHeat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTmHeat=tmHeat;');
  s.fragmentShader='varying vec3 vTmHeat;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vTmHeat;');
 };
 const mesh=new THREE.InstancedMesh(geometry,mat,SHARDS);mesh.name='202 · 3600 ballistische Lavafetzen und Schweissfunken';mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.visible=false;mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.count=0;field.add(mesh);
 // A separate soft radial spark layer on the Moon. The rough 3D fragments
 // are still visible underneath; no square points or hard billboard edges.
 const sparkGeo=new THREE.BufferGeometry();
 const sparkXYZ=new Float32Array(SHARDS*3),sparkHeat=new Float32Array(SHARDS*3),sparkSize=new Float32Array(SHARDS);
 let sparks=null;
 {
  for(const [name,arr,n] of [['position',sparkXYZ,3],['sparkHeat',sparkHeat,3],['sparkSize',sparkSize,1]])sparkGeo.setAttribute(name,new THREE.BufferAttribute(arr,n).setUsage(THREE.DynamicDrawUsage));
  const sparkMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:false,
   uniforms:{viewport:{value:720}},
   vertexShader:`attribute vec3 sparkHeat;attribute float sparkSize;uniform float viewport;varying vec3 heat;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);heat=sparkHeat;gl_Position=projectionMatrix*mv;gl_PointSize=clamp(sparkSize*viewport*projectionMatrix[1][1]/max(.035,-mv.z),2.,64.);}`,
   fragmentShader:`varying vec3 heat;void main(){vec2 p=gl_PointCoord*2.-1.;float r2=dot(p,p);if(r2>=1.)discard;float a=(exp(-r2*5.5)-exp(-5.5))*(1.-smoothstep(.72,1.,r2));gl_FragColor=vec4(heat,a); #include <colorspace_fragment>
}`.replace('; #include',';\n#include')
  });
  sparks=new THREE.Points(sparkGeo,sparkMat);sparks.name='209 · Rund auslaufende Schmelzfunken';sparks.frustumCulled=false;sparks.raycast=()=>{};sparks.visible=false;sparks.renderOrder=8;
  sparks.onBeforeRender=renderer=>{sparkMat.uniforms.viewport.value=renderer.getDrawingBufferSize(new THREE.Vector2()).y;};
  field.add(sparks);
 }
 const seeds=Array.from({length:SHARDS},()=>({a:r()*TAU,u:Math.sqrt(r())*.965,dir:(r()-.5)*1.55,distance:r(),angle:ejectaAngle(r(),.64),delay:r()*.038,size:.003+Math.pow(r(),2.55)*.018,stretch:2.0+r()*3.6,spin:r()*13,yaw:r()*TAU,cool:(earth?7:13)+(earth?12:15)*r(),temp:3650+850*r()}));
 const shards=[],obj=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),vel=new THREE.Vector3(),col=new THREE.Color();
 let prepared=false,lastT=-1,allLandedAt=0,allColdAt=0,stats={airborne:0,landed:0,glowingLanded:0,visible:0,maxHeat:0};
 function prepare(){
  shards.length=0;allLandedAt=0;allColdAt=0;
  for(const q of seeds){
   const rim=rimAt(profile,q.a),rr=rim.r*q.u*.997;
   const start={x:Math.cos(q.a)*rr,y:poolY(profile,rim,q.u,MELT_BURST)+.013,z:Math.sin(q.a)*rr};
   const dir=q.a+q.dir,c=Math.cos(dir),s=Math.sin(dir),d=lunarRange(start,c,s,bounds,q.angle,q.distance,.7);
   const tx=start.x+c*d,tz=start.z+s*d,ty=lunarGround(tx,tz,q.size*.55,height,floorY);
   let flight=earth?Math.sqrt(2*Math.max(.04,d*Math.tan(q.angle)-(ty-start.y))/g):Math.sqrt(2*d*Math.tan(q.angle)/g);
   const velocity=earth?launchVelocity(kind,start,{x:tx,y:ty,z:tz},flight,drag):lunarLaunch(start,c,s,d,q.angle,ty);
   if(!earth)flight=d/Math.hypot(velocity.x,velocity.z);
   // Determine first ground contact on the descending branch of the
   // arc; a fragment never teleports to the floor while still rising.
  let land=flight,point={x:tx,y:ty,z:tz};
   const apex=apexTime(kind,velocity.y,drag),floor=(x,z)=>lunarGround(x,z,q.size*.55,height,floorY);
   let prior=apex;
   for(let n=1;n<=48;n++){
    const time=apex+(flight-apex)*n/48,hit=descendingContact(kind,start,velocity,drag,prior,time,floor);
    if(hit){land=hit.time;point=hit.point;break;}
    prior=time;
   }
   const outside=!onMoonField(point.x,point.z);
   shards.push({...q,start,velocity,land,point,outside,marked:false});allLandedAt=Math.max(allLandedAt,land+q.delay);allColdAt=Math.max(allColdAt,land+q.delay+q.cool);
  }
  prepared=true;
 }
 function reset(){prepared=false;lastT=-1;shards.length=0;mesh.count=0;mesh.visible=false;if(sparks){sparkGeo.setDrawRange(0,0);sparks.visible=false;}stats={airborne:0,landed:0,glowingLanded:0,visible:0,maxHeat:0};}
 function update(t,outsideOnly=false){
  if(t<0){mesh.visible=false;if(sparks)sparks.visible=false;return;}
  if(!prepared)prepare();
  if(lastT>=allColdAt&&t>=lastT&&!outsideOnly)return;
  if(outsideOnly&&t>=allLandedAt+9.01){
   mesh.count=0;mesh.visible=false;if(sparks){sparkGeo.setDrawRange(0,0);sparks.visible=false;}return;
  }
  const matrices=true;let count=0,airborne=0,landed=0,glowingLanded=0,maxHeat=0;
  for(const q of shards){
   const age=t-q.delay;if(age<0)continue;
   const flying=age<q.land,restAge=Math.max(0,age-q.land);
   if(q.consumed||(outsideOnly&&!q.outside))continue;
   const floorLife=q.outside&&!flying?offFieldLife(restAge,3.5,5.5):1;
   if(floorLife<=0)continue;
   if(!flying&&!q.outside&&!q.marked){
    q.marked=true;if(q.size>=.014&&q.yaw<1.7&&onLunarLanding(q.point,q.size,q.yaw)){q.consumed=true;continue;}
   }
   if(flying)airborne++;else landed++;
   const cool=flying?0:1-Math.exp(-3.8*restAge/q.cool);
   const life=flying?1:1-smooth(q.cool*.66,q.cool,restAge);
   const arrival=mix(q.temp,earth?2420:2640,clamp(age/q.land));
   const temp=flying?arrival:mix(earth?2420:2640,800,cool);
   // The same initial radiance and particle count in both environments.
   const intensity=flying?mix(1.55,.48,smooth(0,1,age/q.land)):Math.pow(clamp((temp-800)/1840),1.65)*.52*life;
   emission(temp,intensity*floorLife,col);
   // Keep the true molten colour in flight, but move most of the airborne
   // brightness to the round spark shader rather than a sharp tiny mesh.
   const solidGlow=flying?.34:1;
   heatAttr.setXYZ(count,col.r*solidGlow,col.g*solidGlow,col.b*solidGlow);
   maxHeat=Math.max(maxHeat,col.r*mat.emissiveIntensity);
   if(!flying&&intensity>.002)glowingLanded++;
   if(matrices){
    const p=flying?ballistic(kind,age,q.start,q.velocity,{airDrag:drag}):q.point;
    obj.position.set(p.x,!flying&&!q.outside?height(p.x,p.z)+q.size*.55:p.y,p.z);
    if(sparks){
     sparkXYZ.set([obj.position.x,obj.position.y,obj.position.z],count*3);
     const bright=flying?4.5:1.6;
     sparkHeat.set([col.r*bright,col.g*bright,col.b*bright],count*3);
     sparkSize[count]=(q.size*(flying?5.1:3.2)+.011)*floorLife;
    }
    if(flying){
     const v=flightVelocity(kind,age,q.velocity,drag);vel.set(v.x,v.y,v.z);
     // Luminous streak length follows actual speed: short at the apex,
     // longer during acceleration on the way down.
     const ratio=clamp(vel.length()/Math.max(.001,Math.hypot(q.velocity.x,q.velocity.y,q.velocity.z)),0,1.2);
     obj.quaternion.setFromUnitVectors(up,vel.normalize());obj.scale.set(q.size,q.size*(1+q.stretch*Math.pow(ratio,1.45)),q.size);
    }
    else{obj.rotation.set(.16+q.spin*.073,q.yaw,q.spin*.2);obj.scale.set(q.size*1.06,q.size*.62,q.size*.94);}
    obj.scale.multiplyScalar(floorLife);obj.updateMatrix();mesh.setMatrixAt(count,obj.matrix);
   }
   count++;
  }
  mesh.count=count;mesh.visible=count>0;heatAttr.needsUpdate=true;
  if(sparks){sparkGeo.setDrawRange(0,count);sparks.visible=count>0;for(const id of ['position','sparkHeat','sparkSize'])sparkGeo.attributes[id].needsUpdate=true;}if(matrices)mesh.instanceMatrix.needsUpdate=true;
  lastT=t;stats={airborne,landed,glowingLanded,visible:count,maxHeat,allLandedAt,allColdAt,...{consumed:shards.filter(q=>q.consumed).length,outside:shards.filter(q=>q.outside).length,outsideVisible:shards.filter(q=>q.outside&&t>=q.delay&&(t-q.delay<q.land||offFieldLife(Math.max(0,t-q.delay-q.land),3.5,5.5)>0)).length,floorError:Math.max(0,...shards.filter(q=>q.outside).map(q=>Math.abs(q.point.y-floorY-q.size*.55)))}};
 }
 return {mesh,update,reset,hide(){mesh.visible=false;if(sparks)sparks.visible=false;},get stats(){return stats;},dispose(){mesh.removeFromParent();geometry.dispose();mat.dispose();if(sparks){sparks.removeFromParent();sparkGeo.dispose();sparks.material.dispose();}}};
}
export function makeImpactThermal(field,kind,groundGeo,height,options={}){
 const profile=makeProfile(),pool=makePool(field,profile),walls=makeWallGlow(field,groundGeo,profile),shards=makeShards(field,kind,profile,height,options);
 const light=new THREE.PointLight(0xff8533,0,5.3,2);light.position.set(0,.08,0);light.name='202 · Thermisches Glutlicht';field.add(light);
 let lastForm=-1,stats={};
 const heatMaterials=[pool.mesh.material,shards.mesh.material].filter(m=>m.emissive);
 const savedHeat=heatMaterials.map(m=>({color:m.emissive.clone(),intensity:m.emissiveIntensity}));
 function quench(){reset();heatMaterials.forEach(m=>{m.emissive.setHex(0x000000);m.emissiveIntensity=0;});}

 function reset(){heatMaterials.forEach((m,i)=>{m.emissive.copy(savedHeat[i].color);m.emissiveIntensity=savedHeat[i].intensity;});pool.mesh.visible=walls.mesh.visible=false;shards.reset();light.intensity=0;lastForm=-1;stats={};}
 function update(t,forming){
  if(t<0){reset();return;}
  if(forming>.045&&lastForm!==forming){sampleRim(profile,height,forming,options.rimRadius?.());lastForm=forming;}
  const filled=forming>.045&&t<MELT_BURST;
  pool.mesh.visible=filled;if(filled)pool.update(t);
  if(t>=MELT_BURST){if(lastForm<1){sampleRim(profile,height,1,options.rimRadius?.());lastForm=1;}const elapsed=t-MELT_BURST;shards.update(elapsed);walls.update(elapsed);}
  else walls.mesh.visible=false;
  const elapsed=t-MELT_BURST,after=elapsed>=0?1-smooth(4,44,elapsed):0;
  light.intensity=filled?6.5:after*3.5+(elapsed>=0&&elapsed<.33?6*(1-smooth(0,.33,elapsed)):0);
  stats={filled,wallGlowing:walls.mesh.visible,elapsed,...shards.stats};
 }
 return {reset,quench,update,updateOutside(t){shards.update(t-MELT_BURST,true);},hide(){pool.mesh.visible=walls.mesh.visible=false;shards.hide();light.intensity=0;},get stats(){return stats;},dispose(){pool.dispose();walls.dispose();shards.dispose();profile.texture.dispose();light.removeFromParent();}};
}
