// Original 3D-density-rendered smoke sprites. One sorted instanced draw call;
// no hundreds of independent meshes and no expensive real-time volume march.
import {THREE} from './engine.js?v=5.25';
import {makeDensityAtlas} from './procedural-pbr193.js';
export const IGNITION_SECONDS=8,LIFTOFF_SECONDS=15,LAUNCH_END_SECONDS=32;
export function launchStateAt(t){
 const fire=t>=IGNITION_SECONDS,airborne=t>=LIFTOFF_SECONDS,flight=Math.max(0,t-LIFTOFF_SECONDS);
 return {fire,airborne,height:1.4*flight*flight,finished:t>=LAUNCH_END_SECONDS,
  thrust:fire?Math.min(1,.32+(t-IGNITION_SECONDS)*.10):0};
}
const maxParticles=3200,TAU=Math.PI*2;
export function createLaunchPlume(root,rocket,{starship=false,shuttle=false,falcon=false,mountY=2.68,slsYaw=0}={}){
 const atlas=makeDensityAtlas(193162);
 const geom=new THREE.PlaneGeometry(1,1),attrs={};
 for(const [key,size] of Object.entries({aTile:1,aAlpha:1,aHeat:1,aDust:1,aLamp:3})){
  const a=new THREE.InstancedBufferAttribute(new Float32Array(maxParticles*size),size);a.setUsage(THREE.DynamicDrawUsage);geom.setAttribute(key,a);attrs[key]=a;
 }
 const smokeMat=new THREE.ShaderMaterial({uniforms:{uAtlas:{value:atlas},uHaze:{value:new THREE.Color(0xb8cddd)},uFogDensity:{value:.00078}},transparent:true,depthWrite:false,depthTest:true,
 vertexShader:`
 attribute float aTile,aAlpha,aHeat,aDust;attribute vec3 aLamp;varying vec2 vUV;varying float vTile,vAlpha,vHeat,vDist,vDust;varying vec3 vLamp,vSun;
 void main(){vUV=uv;vTile=aTile;vAlpha=aAlpha;vHeat=aHeat;vDust=aDust;vLamp=normalize(mat3(viewMatrix)*aLamp);vSun=normalize(mat3(viewMatrix)*vec3(-.55,.65,.31));
 vec4 p=viewMatrix*modelMatrix*instanceMatrix[3];
 p.xy+=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*(uv-.5);
 vDist=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`
 uniform sampler2D uAtlas;uniform vec3 uHaze;uniform float uFogDensity;varying vec2 vUV;varying float vTile,vAlpha,vHeat,vDist,vDust;varying vec3 vLamp,vSun;
 void main(){vec2 cell=vec2(mod(vTile,4.),3.-floor(vTile/4.));
 vec4 cloud=texture2D(uAtlas,(cell+clamp(vUV,.006,.994))/4.);
 // Double the optical depth, preserving soft sprite edges and lifetime fade.
 float tr=1.-clamp(cloud.a*vAlpha,0.,1.);float alpha=1.-tr*tr;if(alpha<.006)discard;
 vec2 q=vUV*2.-1.;float z=sqrt(max(.02,1.-dot(q,q)*.62));
 vec2 ac=(cell+clamp(vUV,.015,.985))/4.;float dx=texture2D(uAtlas,ac+vec2(.0028,0.)).a-texture2D(uAtlas,ac-vec2(.0028,0.)).a;float dy=texture2D(uAtlas,ac+vec2(0.,.0028)).a-texture2D(uAtlas,ac-vec2(0.,.0028)).a;
 vec3 N=normalize(vec3(q.x-dx*2.,q.y-dy*2.,z));float sun=max(0.,dot(N,vSun));
 vec3 shadow=mix(vec3(.036,.043,.051),vec3(.050,.031,.020),vDust);vec3 bright=mix(vec3(.72,.75,.78),vec3(.51,.36,.22),vDust);
 vec3 col=mix(shadow,bright,.14+.86*sun)*(.65+.35*cloud.r);
 float interior=pow(max(0.,dot(N,vLamp)),1.6)*.85+.15*cloud.r;
 col+=vHeat*interior*vec3(3.6,1.35,.30);col+=pow(vHeat,2.)*.12*vec3(3.,2.3,1.15);
 
 col=mix(col,uHaze,1.-exp(-pow(vDist*uFogDensity,2.)));
 gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const smoke=new THREE.InstancedMesh(geom,smokeMat,maxParticles);smoke.count=0;smoke.instanceMatrix.setUsage(THREE.DynamicDrawUsage);smoke.name='InstancedMesh · prozeduraler Wasserdampf und Abgas';smoke.frustumCulled=true;smoke.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,400,0),850);smoke.renderOrder=4;root.add(smoke);
 const fire=new THREE.Group();fire.name='Dynamischer Abgasstrahl';rocket.add(fire);fire.rotation.y=slsYaw;fire.visible=false;
 // A real three-dimensional open exhaust volume; shock cells remain
 // stationary relative to the nozzle, while gas turbulence advects through.
 const flameMaterial=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uPower:{value:0},uExpansion:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,
 vertexShader:`varying vec2 vUV;varying vec3 n,v;uniform float uTime,uPower,uExpansion;
 void main(){vUV=uv;float y=1.-uv.y;float cell=.5+.5*cos(y*37.6991);float pulse=.055*sin(y*111.-uTime*38.+uv.x*15.)+.021*sin(uTime*67.+uv.x*42.);float envelope=(.58+.22*sin(y*3.14159))*(1.-smoothstep(.45,1.,y)*.80);envelope*=.76+.24*cell;envelope+=uExpansion*y*y*1.55;vec3 pos=position;pos.xz*=max(.035,envelope+pulse);vec4 mv=modelViewMatrix*vec4(pos,1.);n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying vec2 vUV;varying vec3 n,v;uniform float uTime,uPower,uExpansion;
 void main(){float y=1.-vUV.y;float cell=pow(.5+.5*cos(y*37.6991),4.5);float core=pow(abs(dot(normalize(n),normalize(v))),1.45);float turbulent=.80+.20*sin(y*100.-uTime*53.+vUV.x*22.);float envelope=smoothstep(-.025,.05,y)*(1.-smoothstep(.52,1.,y));float cold=smoothstep(.10,.85,y);vec3 inner=mix(vec3(12.,9.3,5.4),vec3(5.4,2.1,.48),cold);vec3 outer=mix(vec3(2.8,.74,.11),vec3(1.13,1.32,2.7),uExpansion);vec3 radiance=mix(outer,inner,core)*(.55+1.15*cell)*(1.-.45*uExpansion);float alpha=envelope*(.12+.60*core)*turbulent*uPower;gl_FragColor=vec4(radiance,alpha);
 #include <colorspace_fragment>
 }`});
 const addJet=(x,z,width,len)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(width*.5,width*.5,len,32,36,true),flameMaterial);m.position.set(x,-len*.5,z);m.renderOrder=3;fire.add(m);};
 if(starship){addJet(0,0,11.8,30);for(let i=0;i<7;i++){const a=i*TAU/7;addJet(3.1*Math.cos(a),3.1*Math.sin(a),4.4,22+3*Math.sin(i*2));}}
 else if(falcon){addJet(0,0,4.8,20);for(let i=0;i<8;i++){const a=i*TAU/8;addJet(1.45*Math.cos(a),1.45*Math.sin(a),1.7,13+2*Math.sin(i*2));}}
 else if(shuttle){addJet(-7.1,-7.8,5.0,27);addJet(-7.1,7.8,5.0,27);addJet(5.6,0,4.1,21);}
 else {addJet(-6.1,0,7.2,26);addJet(0,0,8.0,22);addJet(6.1,0,7.2,26);}
 const glow=new THREE.PointLight(0xffae62,0,160,2);root.add(glow);
 const iceGeo=new THREE.BoxGeometry(1,1,1),iceMat=new THREE.MeshStandardMaterial({color:0xd2e7ee,roughness:.51,metalness:.13});
 const ice=new THREE.InstancedMesh(iceGeo,iceMat,240);ice.name='Abplatzende Eisplättchen';ice.instanceMatrix.setUsage(THREE.DynamicDrawUsage);ice.frustumCulled=true;ice.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,mountY+40,0),120);ice.visible=false;root.add(ice);
 const iceItems=[];for(let i=0;i<ice.count;i++){const a=(i*2.3999632297)%TAU,r=starship?4.5:shuttle?4.1:falcon?1.83:4.2,fract=(Math.sin(i*97.3)*43758.5453)%1;iceItems.push({x:Math.cos(a)*r,z:Math.sin(a)*r,y:mountY+5+Math.abs(fract)*(starship?70:shuttle?39:falcon?48:56),a,lag:Math.abs(Math.sin(i*8.9))*2.4,s:.11+.26*Math.abs(Math.sin(i*4.31))});}
 const dummy=new THREE.Object3D(),viewDirection=new THREE.Vector3();

 const particles=[],pool=Array.from({length:maxParticles},()=>({}));
 const compareDepth=(a,b)=>b.depth-a.depth;
 let seed=0x162beef,budgetGround=0,budgetTrail=0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function puff(kind,height,thrust){
  if(particles.length>=maxParticles)return;
  const trail=kind==='trail',a=rand()*TAU,r=rand(),s=rand()<.5?-1:1;
  let x,y,z,vx,vy,vz,size;
  if(trail){
   const nozzle=starship?4.7:shuttle?8.3:falcon?2.1:6.4;
   x=Math.cos(a)*r*nozzle;z=Math.sin(a)*r*(starship?4.7:shuttle?8.2:falcon?2.1:2.8);
   if(slsYaw){const px=x,c=Math.cos(slsYaw),s=Math.sin(slsYaw);x=c*px+s*z;z=-s*px+c*z;}
   y=Math.max(2.2,mountY+height-(starship?16:13)-rand()*5);
   vx=(rand()-.42)*4;vy=-4-rand()*10;vz=(rand()-.5)*3;size=5.5+rand()*3.5;
  }else{
   // Deluge steam and exhaust run sideways from the flame trench, then rise.
   x=s*(4+rand()*9);z=(rand()-.50)*14;y=2+rand()*2.6;
   const angle=a*.65+(s<0?Math.PI:0),pressure=12+rand()*20;vx=Math.cos(angle)*pressure;vz=Math.sin(angle)*pressure*.72;vy=1.5+rand()*5;size=4+rand()*6;
  }
  const p=pool.pop();p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.size=size;p.grow=trail?.62+rand()*.46:1.45+rand()*.85;
  p.age=0;p.life=trail?21+rand()*12:17+rand()*13;p.angle=(rand()-.5)*1.1;p.spin=(rand()-.5)*.10;
  p.tile=Math.floor(rand()*16);p.ratio=.78+rand()*.42;p.alpha=(.54+rand()*.34)*(.6+.4*thrust);p.trail=trail;p.dust=trail?.14:rand()*.75+.22;p.heat=trail?.95:1;
  particles.push(p);
 }
 function update(t,dt,camera,flush=true){
  const state=launchStateAt(t),{fire:lit,height,thrust}=state;
  fire.visible=lit;flameMaterial.uniforms.uTime.value=t;flameMaterial.uniforms.uPower.value=thrust;
  fire.scale.y=.80+.20*thrust+.035*Math.sin(t*43);
  glow.position.set(0,mountY+height-3,0);const expansion=THREE.MathUtils.smoothstep(height,55,350);flameMaterial.uniforms.uExpansion.value=expansion;
  glow.intensity=lit?20500*thrust*(.86+.14*Math.sin(t*44.1)):0;
  ice.visible=lit&&t<IGNITION_SECONDS+7.5;
  if(flush&&ice.visible){for(let i=0;i<iceItems.length;i++){const p=iceItems[i],s=t-IGNITION_SECONDS-p.lag,y=p.y-4.9*s*s;dummy.position.set(p.x+Math.cos(p.a)*s*1.8,y,p.z+Math.sin(p.a)*s*1.8);dummy.rotation.set(s*3,p.a+s*1.7,s*2.3);dummy.scale.setScalar(s>=0&&y>0?p.s*Math.max(0,1-s*.07):0);dummy.scale.y*=.15;dummy.updateMatrix();ice.setMatrixAt(i,dummy.matrix);}ice.instanceMatrix.needsUpdate=true;}

  if(lit){
   const step=Math.max(0,Math.min(dt,t-IGNITION_SECONDS,.12));
   const groundRate=195*Math.max(0,1-height/90);
   const trailRate=height>9?115+Math.min(26,height*.08):0;
   budgetGround+=step*groundRate;budgetTrail+=step*trailRate;
   while(budgetGround>=1){puff('ground',height,thrust);budgetGround--;}
   while(budgetTrail>=1){puff('trail',height,thrust);budgetTrail--;}
  }
  const step=Math.min(dt,.12);
  let write=0;
  for(let i=0;i<particles.length;i++){
   const p=particles[i];p.age+=step;if(p.age>=p.life){pool.push(p);continue;}
   p.vx+=(1.1-p.vx)*step*.20;p.vz+=(.55-p.vz)*step*.20;
   p.vy+=((p.trail?.52:3.15)-p.vy)*step*.28;
   p.x+=(p.vx+Math.sin(p.z*.09+p.age*1.9+p.tile)*2.1)*step;
   p.z+=(p.vz-Math.cos(p.x*.09+p.age*1.6+p.tile)*2.1)*step;
   p.size+=p.grow*step/(1+p.age*.085);p.y=Math.max(p.size*.30,p.y+p.vy*step);
   p.angle+=p.spin*step;p.heat*=Math.exp(-step*.72);particles[write++]=p;
  }
  particles.length=write;
  // Correct transparent compositing from the current camera, all sprites in
  // one draw call. Projected depth rather than distance for broad clouds.
  if(!flush)return state;camera.getWorldDirection(viewDirection);
  for(const p of particles)p.depth=p.x*viewDirection.x+p.y*viewDirection.y+p.z*viewDirection.z;
  particles.sort(compareDepth);
  for(let i=0;i<particles.length;i++){
   const p=particles[i],alpha=Math.min(1,p.age*4)*(1-THREE.MathUtils.smoothstep(p.age,p.life*.58,p.life))*p.alpha;
   dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,0,p.angle);dummy.scale.set(p.size,p.size*p.ratio,1);dummy.updateMatrix();smoke.setMatrixAt(i,dummy.matrix);
   attrs.aTile.setX(i,p.tile);attrs.aAlpha.setX(i,alpha);attrs.aHeat.setX(i,p.heat);attrs.aDust.setX(i,p.dust);attrs.aLamp.setXYZ(i,-p.x,glow.position.y-p.y,-p.z);
  }
  smoke.count=particles.length;smoke.instanceMatrix.needsUpdate=true;for(const a of Object.values(attrs))a.needsUpdate=true;
  return state;
 }
 function dispose(){particles.length=0;pool.length=0;smoke.count=0;ice.geometry.dispose();ice.material.dispose();ice.removeFromParent();atlas.dispose();smokeMat.dispose();geom.dispose();flameMaterial.dispose();fire.traverse(o=>o.geometry?.dispose());smoke.removeFromParent();fire.removeFromParent();glow.removeFromParent();}
 return {update,dispose,setAtmosphere(color,density){smokeMat.uniforms.uHaze.value.copy(color);smokeMat.uniforms.uFogDensity.value=density;},get count(){return particles.length;},fire,smoke,glow,ice};
}
